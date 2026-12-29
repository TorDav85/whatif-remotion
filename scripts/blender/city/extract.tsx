import React from 'react';
import {createRoot, extend, useThree} from '@react-three/fiber';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {ASSETS, ASSET_BY_TYPE, CATEGORIES} from '../../../src/assets/city/registry';
import {ApartmentInterior} from '../../../src/assets/city/reference/ApartmentInterior';
import {PLACES} from '../../../src/assets/city/reference/places';
import {LayoutSurroundings} from '../../../src/assets/city/LayoutScene';

const dir = '.cache/ville-blender/';
const models = [], library = [], keys = new Map(), materials = [], shapes = [];
const flat = PLACES['appartement-marc'];
function register(def, values, suffix = null) {
  const implicit = {bench:{backrest:true},bicycle:{basket:true},barge:{plants:true},cafe:{umbrella:true},sign:{kind:'parking'},'traffic-light-simple':{state:'red'}};
  const props = {...implicit[def.type], ...def.defaults, ...(def.lit ? {lit:0} : {}), ...values};
  const key = def.type + JSON.stringify(props, Object.keys(props).sort());
  if (!keys.has(key)) {
    const id = models.length;
    keys.set(key, id);
    models.push({type:def.type, category:def.category, label:def.label, props, suffix, parts:[]});
    if (suffix !== null) library.push(id);
  }
  return keys.get(key);
}
for (const def of ASSETS) {
  register(def, {}, '');
  for (const p of def.params ?? []) {
    const choices = p.type === 'select' ? p.options : p.type === 'bool' ? [false,true] : [];
    for (const value of choices) register(def, {[p.key]:value}, p.label+' '+(typeof value==='boolean'?value?'oui':'non':value));
  }
  if (def.lit) register(def, {lit:1}, 'Nuit');
}
register({type:'appartement-marc',category:'Intérieur',label:'Appartement de Marc'}, {}, '');
const layouts = fs.readdirSync('public/city-layouts').filter(f=>f.endsWith('.json')).map(f=>{
  const data = JSON.parse(fs.readFileSync('public/city-layouts/'+f,'utf8'));
  for (const item of data.items) {
    const def = ASSET_BY_TYPE[item.type];
    if (!def) throw Error('Type inconnu '+ item.type);
    item.model = register(def, {...item.props, ...(def.lit?{lit:data.sky==='nuit'?1:0}:{})});
  }
  return {...data, file:f.slice(0,-5)};
});
for(const layout of layouts) {
  const other=layouts.find(l=>l.backdrop!==undefined && JSON.stringify(l.items)===JSON.stringify(layout.items));
  layout.backdrop=other?.backdrop??register({type:'backdrop',label:'Horizon',category:'Décor'}, {file:layout.file});
}
const byObject = new WeakMap(), unique = new Map();
function intern(array, object, build) {
  if (byObject.has(object)) return byObject.get(object);
  const data = build(), key = createHash('sha256').update(JSON.stringify(data)).digest('hex');
  if (!unique.has(key)) unique.set(key, array.push(data)-1);
  byObject.set(object,unique.get(key));
  return unique.get(key);
}
function getMaterial(m) {
  return intern(materials,m,()=>{
    let texture = null;
    if (m.map) {
      const buf = m.map.image.toBuffer('image/png');
      texture = createHash('sha256').update(buf).digest('hex').slice(0,16)+'.png';
      fs.writeFileSync(dir+texture,buf);
    }
    if (m.vertexColors) throw Error('vertex colors');
    return {color:m.color.toArray(),alpha:m.transparent?m.opacity:1,rough:m.roughness??0.6,metal:m.metalness??0,
      glow:m.emissive?.toArray()??[0,0,0],strength:m.emissiveIntensity??0,texture};
  });
}
function getShape(g) {
  return intern(shapes,g,()=>{
    const pos=g.attributes.position, uv=g.attributes.uv, verts=[], coords=[], faces=[], ids=new Map(), indices=[];
    for (let i=0;i<pos.count;i++) {
      const p=[pos.getX(i),pos.getY(i),pos.getZ(i)];
      const key=p.map(v=>Math.round(v*1e6)).join(',');
      if (!ids.has(key)) {
        ids.set(key,verts.length);
        verts.push(p);
        if(uv) coords.push([uv.getX(i),uv.getY(i)]);
      }
      indices.push(ids.get(key));
    }
    const idx=g.index?Array.from(g.index.array,i=>indices[i]):indices;
    for(let i=0;i<idx.length;i+=3) {
      const a=idx[i], b=idx[i+1], c=idx[i+2];
      if(a!==b && a!==c && b!==c) faces.push([a,b,c]);
    }
    return {verts,faces,coords};
  });
}
function capture(group,model) {
  if(model.type==='appartement-marc') {
    group.children[0].position.set(0,0,0);
    group.children[0].rotation.set(0,0,0);
  }
  group.updateMatrixWorld(true);
  group.traverseVisible(obj=>{
    if (!obj.isMesh) {
      if(obj.geometry) throw Error('Type '+obj.type);
      return;
    }
    if(Array.isArray(obj.material)) throw Error('Matériau multiple '+model.type);
    const geo=getShape(obj.geometry);
    let mat=getMaterial(obj.material);
    const matrix=new T.Matrix4();
    for(let i=0;i<(obj.isInstancedMesh?obj.count:1);i++) {
      if(obj.isInstancedMesh) {
        if(obj.instanceColor) {
          const color=new T.Color();
          obj.getColorAt(i,color);
          color.multiply(obj.material.color);
          // Limit the palette of the distant skyline to keep the Blender material list small.
          if(model.type==='backdrop') color.setRGB(...color.toArray().map(c=>Math.round(c*32)/32));
          mat=getMaterial({...obj.material,color});
        }
        obj.getMatrixAt(i,matrix);
        matrix.premultiply(obj.matrixWorld);
      } else matrix.copy(obj.matrixWorld);
      if(!matrix.elements.every(Number.isFinite)) throw Error('Matrice '+model.type);
      if(shapes[geo].faces.length && matrix.determinant()!==0) model.parts.push([geo,mat,...matrix.elements]);
    }
  });
  if(!model.parts.length) throw Error('Vide '+model.type);
}
function Batch({list,done}) {
  const scene=useThree(s=>s.scene);
  React.useLayoutEffect(()=>done(scene));
  return <>{list.map((m,i)=><group key={i} name={'model-'+i}>
    {m.type==='appartement-marc'?<ApartmentInterior place={flat}/>:m.type==='backdrop'?<LayoutSurroundings layout={layouts.find(l=>l.file===m.props.file)}/>:ASSET_BY_TYPE[m.type].render(m.props)}
  </group>)}</>;
}
async function run() {
  extend(T);
  globalThis.document={createElement:()=>createCanvas(1,1)};
  globalThis.requestAnimationFrame=cb=>setTimeout(cb,16);
  const canvas={width:512,height:512,addEventListener(){},removeEventListener(){},style:{}};
  const root=createRoot(canvas);
  await root.configure({gl:{render(){},domElement:canvas,setSize(){},setPixelRatio(){},getPixelRatio(){return 1},shadowMap:{},
    xr:{addEventListener(){},removeEventListener(){},isPresenting:false}},frameloop:'never',size:{width:512,height:512,left:0,top:0}});
  console.log(ASSETS.length,'types',library.length,'assets',models.length,'modèles');
  for(let i=0;i<models.length;i+=10) {
    const list=models.slice(i,i+10);
    const scene=await new Promise(resolve=>root.render(<Batch key={i} list={list} done={resolve}/>));
    list.forEach((m,j)=>capture(scene.getObjectByName('model-'+j),m));
    if(i%200===0) console.log(i,list[0].label,shapes.length,'géométries');
  }
  console.log('pièces',models.reduce((n,m)=>n+m.parts.length,0),'matériaux',materials.length);
  fs.writeFileSync(dir+'city.json',JSON.stringify({flat:flat.interior,types:ASSETS.map(d=>d.type),categories:CATEGORIES,library,layouts,models,shapes,materials}));
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1)});

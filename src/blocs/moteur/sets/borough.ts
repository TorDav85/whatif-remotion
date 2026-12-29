import * as T from 'three';
import {Avatar} from '../avatar/build';
import type {CharacterDef} from '../../schema/cast';
const material=(color:string)=>new T.MeshStandardMaterial({color,roughness:.76});
function artwork(w:number,h:number,paint:(g:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d')!);
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m;
}
export function paper(kind:string){
 return artwork(768,440,g=>{
 g.fillStyle='#ffe5ad';g.fillRect(0,0,768,440);g.strokeStyle='#9c3823';g.lineWidth=9;g.strokeRect(14,14,740,412);
 g.fillStyle='#16323c';g.fillRect(30,30,708,86);g.fillStyle='#fff2ca';g.font='900 48px Arial';g.textAlign='center';
 g.fillText(kind==='rule'?'NO WAVING':kind==='photo'?'TWO TOWNS • ONE STOP':'MIDNIGHT EXPRESS',384,91);
 if(kind==='photo'){
 for(const x of [225,543]){
 g.fillStyle='#bb212c';g.fillRect(x-112,304,224,100);g.fillStyle='#502719';g.beginPath();g.roundRect(x-100,135,200,180,64);g.fill();
 g.fillStyle='#ffcf97';g.beginPath();g.roundRect(x-75,183,150,125,40);g.fill();
 g.fillStyle='#2d1c26';for(const a of [-32,32]){g.beginPath();g.ellipse(x+a,238,8,14,0,0,7);g.fill()}
 g.beginPath();g.arc(x,260,23,0,Math.PI);g.fill();g.fillStyle='#fff';g.fillRect(x-14,260,10,8);g.fillRect(x+4,260,10,8);
 g.fillStyle='#ffbd37';g.fillRect(x-85,304,170,29)}
 }else if(kind==='rule'){
 g.fillStyle='#162b34';g.beginPath();g.roundRect(315,206,143,125,52);g.fill();
 for(let i=0;i<4;i++){g.beginPath();g.roundRect(315+i*37,134+Math.abs(i-1)*18,30,127,16);g.fill()}
 g.strokeStyle='#db3825';g.lineWidth=24;g.beginPath();g.arc(384,262,132,0,7);g.stroke();g.beginPath();g.moveTo(290,170);g.lineTo(480,354);g.stroke();
 }else{
 for(const x of [243,525]){g.strokeStyle='#19383e';g.lineWidth=12;g.strokeRect(x-65,151,130,130);
 if(kind==='cross'){g.strokeStyle='#bf2623';g.lineWidth=20;g.beginPath();g.moveTo(x-82,144);g.lineTo(x+72,301);g.moveTo(x-70,297);g.lineTo(x+75,137);g.stroke()}}
 g.fillStyle='#8c3526';g.font='bold 49px Georgia';g.fillText('ONE WAY   •   00:00',384,373)}
 });
}
export function borough(scene:T.Scene,p:any){
 const wood='#552722',brass='#d18e39',mint='#164645',cream='#ffe3aa',snow='#e5edfa',ink='#162035';
 const root=new T.Group();scene.add(root);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string|T.Material,parent:T.Object3D=root)=>{
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),typeof color==='string'?material(color):color);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m};
 function panel(x:number,y:number,z:number,w:number,h:number,map:T.Texture,parent:T.Object3D=root){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);parent.add(m);return m}
 const glow=(color:string)=>new T.MeshBasicMaterial({color});
 const wall=(x:number,y:number,z:number,w:number,h:number,c:string,planks=false)=>{
 const map=artwork(512,512,g=>{g.fillStyle=c;g.fillRect(0,0,512,512);
 for(let i=0;i<16;i++)for(let j=-1;j<5;j++){
 const a=(j*128+(i%2)*64),b=i*32;
 g.fillStyle='rgba(12,6,20,.28)';g.fillRect(a,b,128,32);
 g.fillStyle=c;g.fillRect(a+1,b+1,planks?130:125,29);
 g.fillStyle='rgba(255,214,164,'+(.095*(1+Math.sin(i*13+j*41)))+')';g.fillRect(a+2,b+2,124,28);
 g.fillStyle='#ffebc222';g.fillRect(a+2,b+2,123,2)}
 for(let i=0;i<22000;i++){g.fillStyle=i%2?'#ffffff18':'#00000018';g.fillRect((i*913.47)%512,(i*i*.169)%512,planks?7:2,1)}});
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(w/10,h/9);box(x,y,z,w,h,.5,new T.MeshStandardMaterial({map}))};
 const label=(s:string)=>artwork(768,150,g=>{g.fillStyle='#112d31';g.fillRect(0,0,768,150);g.strokeStyle='#e2ad55';g.lineWidth=6;g.strokeRect(6,6,756,138);g.fillStyle='#ffe6a4';g.textAlign='center';g.font='bold 75px Georgia';g.fillText(s,384,103,710)});
 const lamp=(x:number,y:number,z:number)=>{
 box(x,y,z,.62,1,.53,glow('#ffdda0'));for(const j of [-1,1]){box(x,y+j*.57,z,.89,.17,.8,ink);box(x+j*.31,y,z+.29,.082,1.2,.1,ink)}
 const l=new T.PointLight(0xff9b39,13,6);l.position.set(x,y,z+.81);root.add(l)};
 const clock=(x:number,y:number,z:number)=>{
 const map=artwork(512,512,g=>{g.fillStyle='#124538';g.fillRect(0,0,512,512);g.fillStyle='#ffe9b7';g.beginPath();g.arc(256,256,225,0,7);g.fill();g.strokeStyle='#b58033';g.lineWidth=20;g.stroke();
 g.fillStyle='#29201d';g.font='bold 52px Georgia';g.textAlign='center';for(let i=1;i<=12;i++)g.fillText(String(i),256+165*Math.sin(i*Math.PI/6),274-165*Math.cos(i*Math.PI/6));g.fillRect(247,128,18,141);g.fillStyle='#b32924';g.fillRect(251,85,8,193)});
 box(x,y,z,2.9,3,.4,mint);panel(x,y,z+.25,2.87,2.87,map)};
 const win=(x:number,y:number,z:number,light:string)=>{
 box(x,y,z,3.9,4.65,.3,wood);box(x,y,z+.2,3.5,4.15,.16,glow(light));for(let j=-1;j<=1;j++)box(x+j*1.1,y,z+.28,.112,4.3,.17,mint);
 for(const j of [-1,1]){box(x,y+j*.79,z+.33,3.69,.14,.16,mint);box(x,y+j*2.26,z+.34,4.3,.22,.55,cream)}};
 if(p.room){
 wall(0,6,-5,38,14,'#925139',true);
 box(0,-.23,2,50,.44,40,'#714435');
 for(let i=-8;i<=8;i++)box(0,.003,1.5*i,42,.009,.018,wood);
 box(0,.02,0,15,.02,7,'#86373f');for(const j of [-1,1])box(0,.038,j*3,15,.02,.085,brass);
 for(const y of [.4,2.2,8.6])box(0,y,-4.6,37,.23,.52,wood);
 win(-3.9,5,-4.35,'#b3d3e2');clock(1,6,-4.24);lamp(3.4,5.9,-4);
 for(const x of [-6.1,-1.69])for(let j=0;j<4;j++)box(x+j*.17,4.93,-3.72+.03*(j%2),.17,5.8,.3,j%2?'#903335':'#ac4846');
 box(.5,1.31,-3.81,5,2.58,1.25,wood);
 for(let j=0;j<3;j++){box(.5,1+j*.64,-3.14,4.65,.54,.12,'#a5603b');for(const x of [-.75,1.75])box(x,1+j*.64,-3,.17,.14,.16,brass)}
 for(let j=0;j<5;j++)box(-.74+j*.28,3,-3.7,.25,.8+.2*Math.sin(j),.48,[mint,brass,'#95282a'][j%3]);
 if(!p.noCoat){
 box(5.45,4.95,-4,2.94,.25,.42,wood);box(5.45,3.68,-3.72,1.46,2.17,.36,'#bc182d');
 for(const j of [-1,1])box(5.45+j,3.87,-3.7,.53,1.7,.39,'#d52b39').rotation.z=j*.26;
 for(let j=0;j<3;j++)box(5.45,3+j*.49,-3.49,.14,.14,.08,brass);box(5.45,4.72,-3.46,1.55,.25,.32,'#ffb637')}
 }else{
 box(0,-.21,0,100,.4,70,snow);
 for(let i=-2;i<=2;i++){
 const x=i*11;wall(x,8,-10,10.96,17,['#95462f','#65343c','#783629','#2b5955','#814139'][i+2]);
 for(const j of [-1,1]){win(x+j*2.51,11.1,-9.56,'#f9af5c');win(x+j*2.52,3.34,-9.52,'#ffcf7d')}
 box(x,7.82,-9,11,.41,2.4,snow);box(x,7.32,-9.23,11,.59,1.53,mint);
 panel(x,6.14,-8.8,7.21,1.25,label(['THE INN','CLOCKS','BAKERY','POST OFFICE','BOOKS'][i+2]));
 for(let j=-5;j<=5;j++)box(x+j*.91,5.22,-8.55,.91,.36,2,j%2?'#a02d33':cream).rotation.x=.24;
 for(const j of [-1,1])box(x+j*5,4,-9,.4,8,.75,wood);
 }
 for(const x of [-7,7]){box(x,3.6,-3,.28,7.3,.28,ink);lamp(x,7.6,-3)}
 for(let i=0;i<18;i++)box((i-9)*2,.06,-2.9,1.98,.13,.8,'#99a0ad');
 if(p.rule){box(0,2.94,-1.25,.32,5.88,.26,wood);box(0,4.6,-1,5.1,3.14,.23,wood);panel(0,4.6,-.85,4.9,2.91,paper('rule'))}
 }
 if(!p.room){
   const geo=new T.BufferGeometry(),pts=[];
   for(let i=0;i<590;i++)pts.push(34*Math.sin(i*74.19),15*((i*.618)%1),-9+16*((i*.347)%1));
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
   const snowflakes=new T.Points(geo,new T.PointsMaterial({color:0xfffaff,size:.054,transparent:true,opacity:.73,depthWrite:false}));
   scene.add(snowflakes);
   scene.userData.flakes=snowflakes;
   const rim=new T.DirectionalLight(0x9bc1ff,p.night?2.15:.72);rim.position.set(2,4,-6);scene.add(rim);
 }
 if(p.bus){
 const b=new T.Group();root.add(b);b.position.set(0,0,p.window?0:-3.9);
 const red='#9b1e27';
 box(0,2.08,-1.5,26,2.75,3,red,b);box(0,5.3,-2.94,26,4,.24,'#162336',b);
 box(0,7.29,-1.54,26,.64,3.23,red,b);box(0,7.72,-1.54,26.3,.32,3.36,snow,b);
 for(const y of [1.35,3.21,7.12])box(0,y,.05,26,.11,.12,brass,b);
 for(let i=-3;i<=3;i++)box(4*i+2,5.2,-.14,.25,3.66,.35,red,b);
 for(const x of [-9,9]){
 for(const [r,c,z] of [[1.18,ink,.1],[.67,'#827574',.3],[.31,brass,.43]] as const){
 const wheel=new T.Mesh(new T.CylinderGeometry(r,r,.38,24),material(c));wheel.position.set(x,1.18,z);wheel.rotation.x=Math.PI/2;b.add(wheel)}}
 panel(0,2.2,.12,5.77,1.15,label('Nº 12   •   LAST BUS'),b);
 for(const x of [-11.4,11.4])box(x,2.31,.14,.72,.61,.12,glow('#ffdb81'),b);
 if(p.riders)for(let j=0;j<=1;j++)for(let i=-2;i<=2;i++){
 const av=new Avatar(p.riders as CharacterDef,(i+j)%2?'blank':'stunned');av.root.scale.setScalar(.89);av.root.position.set(i*4+j*1.7-.85,1.28,-1.35+j*.3);av.root.rotation.y=-.12*i;b.add(av.root)}
 if(p.window){
 const glass=new T.MeshPhysicalMaterial({color:0x92cbff,transparent:true,opacity:.086,roughness:.1,depthWrite:false});
 box(0,5.2,.01,3.76,3.48,.025,glass,b);
 for(let i=0;i<2;i++)box(1.12+.21*i,5.94,.06,.064+i*.085,1.72,.02,new T.MeshBasicMaterial({color:0xeaefff,transparent:true,opacity:.23}),b).rotation.z=-.46;
 }
 if(p.drive)return [{object:root,update:(f:number)=>{b.position.x=Math.max(0,22-f*.53)}}]
 }
 if(p.insert){
 const m=panel(0,4.55,1,4.6,2.64,paper(p.insert));m.rotation.z=-.09;
 return [{object:root,update:(f:number)=>{m.rotation.z=-.1+.045*Math.sin(f*.1);m.position.y=4.5+.07*Math.sin(f*.14)}}]}
 return [];
}

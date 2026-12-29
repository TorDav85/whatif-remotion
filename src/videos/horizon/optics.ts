// Distances in this pass are measured in screen widths.
export const optics = `
uniform sampler2D plate;
uniform float time, radius, space, flare, speed;
uniform vec2 pivot;
varying vec2 uv0;
float hash(vec2 p) {return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 sky(vec2 uv) {
  if(space>.5) {
    vec2 p=uv*vec2(1.,1.778);
    vec2 s=p*350.+vec2(time*1.6,time*.3);
    float h=hash(floor(s));
    float star=smoothstep(.984,1.,h)*exp(-23.*dot(fract(s)-.5,fract(s)-.5));
    float neb=exp(-6.*abs(p.x+.42*p.y-.56));
    return vec3(.004,.008,.024)+vec3(.025,.065,.115)*neb+star;
  }
  vec3 tint=mix(vec3(1.,.72,.46),vec3(.105,.5,.75),smoothstep(.45,1.08,uv.y));
  return tint+vec3(.7,.44,.17)*exp(-9.*length(uv-vec2(.79,.74)));
}
vec3 sampleScene(vec2 uv) {
  vec4 v=texture2D(plate,clamp(uv,.001,.999));
  return mix(sky(uv),pow(max(vec3(.0),v.rgb),vec3(.455)),v.a);
}
void main() {
  vec2 ratio=vec2(1.,1.777778), d=(uv0-pivot)*ratio;
  float r=max(length(d),.00001), q=r/max(.000001,radius);
  float a=atan(d.y,d.x);
  float l=radius*radius/(r*r+.00000001);
  vec2 bend=d/ratio*(1.-2.12*l);
  vec2 uv=pivot+bend;
  vec3 col=sampleScene(uv);
  if(speed>.0) {
    for(int i=1;i<=5;i++) col+=sampleScene(uv-bend*float(i)*.041*speed);
    col/=6.;
  }
  if(radius>.00001) {
    vec3 gold=vec3(1.,.48,.135);
    float gas=.61+.22*sin(59.*q+4.*sin(3.*a+time*2.)-time*6.)+.17*sin(120.*q+13.*a+time*3.);
    float falloff=max(0.,q-1.);
    float crescent=.68+.45*cos(a-1.05+time*.38);
    float halo=exp(-falloff*4.)*crescent;
    col=col*(1.-.6*halo)+gold*halo*(.5+.7*gas);
    col+=vec3(1.,.83,.56)*exp(-90.*abs(q-1.015))*1.6+gold*exp(-48.*abs(q-1.065))*.46;
    col=mix(vec3(.008,.005,.014),col,smoothstep(.984,1.003,q));
    col+=gold*.33*exp(-80.*abs(d.y))*exp(-5.*abs(d.x))*smoothstep(1.,1.15,q);
  }
  if(space>.5) {
    float edge=length(d)-.404;
    col+=vec3(.14,.6,1.)*exp(-52.*abs(edge))*.72*(.72+d.y)*smoothstep(8.35,8.65,time)*(1.-smoothstep(11.,11.25,time));
  } else {
    col=mix(col,col*vec3(1.1,.94,.88),.45);
    col+=vec3(.21,.12,.038)*exp(-5.*length(uv0-vec2(.92,.74)));
  }
  col=(col-.42)*1.09+.42;
  col*=1.-.37*dot(uv0-.5,uv0-.5);
  col+=flare*vec3(1.,.86,.64);
  col+=(hash(gl_FragCoord.xy+floor(time*30.))-.5)*.021;
  gl_FragColor=vec4(col,1.);
}`;

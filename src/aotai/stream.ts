import * as THREE from 'three';
import {clamp,mix,type Relief} from './relief.ts';
import {Course} from './course.ts';
import type {Walker} from './walk.ts';
import {localIllumination} from './lighting.ts';
import {skyLight} from './sky.ts';
import type {Meadow} from './meadow.ts';

const waterVertex=`
attribute vec4 current;
varying vec3 wp,n;
varying vec4 flow;
void main(){
 flow=current;
 wp=(modelMatrix*vec4(position,1.)).xyz;
 n=normal;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`;

// 纵坐标是从上游累计的弧长，跨过转弯和分块仍向下游流。近岸按水深混合石底、反射和碎沫。
// 两层法线采用不同流速、尺度和横向扰动，静止取景时与场景时钟一起暂停。
const waterFragment=`
${skyLight}
${localIllumination}
uniform sampler2D rockMap,earthNormal,soilMap;
uniform vec2 soilCenter;
uniform float riverTime;
uniform vec4 waveOrigins[6];
uniform vec2 waveVectors[6];
varying vec3 wp,n;
varying vec4 flow;
void main(){
 vec3 eye=cameraPosition-wp;
 float dist=length(eye);
 eye=normalize(eye);
 vec2 uv=flow.xy;
 float depth=max(0.,flow.z),shoal=1.-smoothstep(.01,.32,depth);
 float time=riverTime*(1.+rain*.24);
 vec2 a=uv*vec2(.23,.154)-vec2(0.,time*.31);
 vec2 b=uv*vec2(.64,.455)+vec2(.13*sin(uv.y*.84+time),-time*1.13);
 vec2 swell=texture2D(earthNormal,a).xy-.5;
 vec2 riffle=texture2D(earthNormal,b+.21*swell).xy-.5;
 vec2 rip=vec2(sin(uv.y*5.84-3.5*time+4.2*swell.y+sin(uv.x*9.)),cos(uv.y*9.42-6.*time+.73*sin(uv.x*11.+uv.y*3.)+3.7*riffle.x));
 // 弱化远处过小的碎波，避免沿谷飞越时出现与画面像素同频的横向白纹。
 float fine=1.-smoothstep(.008,.048,dist);
 vec2 wave=clamp(swell*1.27+riffle*1.37+.053*rip*fine,-.85,.85);
 wave+=vec2(sin(uv.y*.97+2.64*swell.x),cos(uv.x*1.614+.67*uv.y))*.052*(1.-fine);
 vec2 local=(wp.xz-soilCenter)/.096;
 float rocks=(1.-texture2D(soilMap,local+.5+wave*.006).a)*(1.-smoothstep(.37,.5,max(abs(local.x),abs(local.y))));
 // 着地圆波随水漂向下游。涟漪中心取世界坐标，转动镜头和摄影移轴时不会改变位置。
 float splash=0.;
 if(dist<.018)for(int j=0;j<6;j++){
  vec4 source=waveOrigins[j];
  float age=riverTime-source.z;
  if(age<0.||age>1.38||source.w<=0.)continue;
  vec2 delta=(wp.xz-source.xy)*1000.-age*waveVectors[j];
  float len=length(delta);
  float d=len-(.043+age*(1.19-.25*age))+.079*wave.x+.025*sin(7.*delta.x+4.*delta.y+age*3.7);
  float envelope=source.w*(1.-smoothstep(.13,1.38,age))*(1.-smoothstep(.023,.314,abs(d)));
  wave+=delta/max(.019,len)*envelope*.41*sin(37.*d);
  splash+=envelope*(.17+.21*cos(39.*d))+.31*max(0.,1.-age*2.46)*(1.-smoothstep(.046,.33,len));
 }
 float turbulence=clamp(flow.w+shoal*.55+rain*.21+.93*rocks,0.,1.);
 vec3 normal=normalize(mix(vec3(0.,1.,0.),normalize(n)*sign(n.y),.49)
       +vec3(wave.x,.0,wave.y)*(.49+turbulence*.38));
 vec3 r=reflect(-eye,normal);
 float grazing=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
 vec3 stone=texture2D(rockMap,wp.xz*970.+wave*.15).rgb;
 vec3 green=mix(vec3(.06,.178,.145),vec3(.135,.34,.275),clamp(.58+wave.x+stone.r*.34,0.,1.));
 vec3 mirror=mix(skylit(green),skyEdge(r),smoothstep(.08,.54,r.y+.1*sin(r.x*29.)));
 vec3 clear=mix(stone*vec3(.49,.71,.66),vec3(.058,.332,.346),smoothstep(0.,.55,depth));
 vec3 water=skylit(clear)*(.78+.25*normal.y+.20*swell.y+.31*riffle.x);
 water=mix(water,mirror,clamp(.18+.56*grazing+.33*wave.y,.04,.76));
 float glint=pow(max(0.,dot(r,sun)),191.);
 float scatter=pow(max(0.,dot(r,sun)),21.);
 water+=directTint()*(1.-weather*.91)*(glint*(.17+1.13*fine)+.094*scatter);
 float chop=texture2D(rockMap,b*vec2(.43,.86)+swell*.29).g;
 float thread=texture2D(rockMap,a*vec2(2.,1.2)+wave*.22).g;
 float riff=smoothstep(.46,.84,.85*chop+1.07*thread+.53*abs(riffle.x)+.28*wave.y);
 float foam=smoothstep(.21,.71,riff+.27*wave.y+.28*turbulence);
 float edge=1.-smoothstep(.006,.078,depth);
 if(depth<.031&&depth<.026*wave.y+.014*riffle.y+.004)discard;
 vec3 white=skylit(vec3(.82,.91,.90))*.93;
 water=mix(water,white,clamp((.21+.81*turbulence)*foam+edge*(.13+.52*riff)+splash+rocks*(.29+1.12*riff+.42*wave.y),.0,.93));
 water+=skylit(vec3(.155,.216,.239))*smoothstep(.08,.34,abs(wave.y)+abs(wave.x));
 water=water*(.67+.33*shadeAtWorld(wp))+headlight(clear,wp);
 water*=mix(vec3(1.),vec3(.61,.79,.73),smoothstep(.06,.29,dist));
 water=mix(water,skyEdge(-eye),smoothstep(.09,.84,dist)*(.20+fogBank*.58));
 gl_FragColor=vec4(water,1.);
}`;

// 岸线和高程由真实三角面决定。水面只抬起浅层水深，在两侧收束回地面以下，
// 遇到分辨率不足的横坡时逐渐跟随当地高程，不能把一条水平带架在峡谷上方。
export function waterReach(field:Relief,river:Course,start:number,end:number){
 const points=river.nodes,origin=points[start];
 const positions:number[]=[],flows:number[]=[],indices:number[]=[];
 const width=18;
 let rows=0;
 function perpendicular(j:number){
  const a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)];
  return new THREE.Vector2(a.z-b.z,b.x-a.x).normalize();
 }
 for(let j=start;j<end;j++){
  const a=points[j],b=points[j+1];
  const across=perpendicular(j),next=perpendicular(j+1);
  const len=river.length[j+1]-river.length[j];
  const count=Math.ceil(len/1.17),grade=(a.y-b.y)*1000/len;
  for(let step=0;step<count+(j===end-1?1:0);step++){
   const t=step/count,d=river.length[j]+len*t;
   const dir=across.clone().lerp(next,t).normalize();
   const cx=mix(a.x,b.x,t),cz=mix(a.z,b.z,t),cy=field.height(cx,cz);
   for(let k=0;k<=width;k++){
    const fraction=2*k/width-1;
    const off=fraction*river.width(d,Math.sign(fraction));
    const x=cx+off*.001*dir.x,z=cz+off*.001*dir.y;
    const ground=field.height(x,z);
    const depth=river.section(d,fraction,(ground-cy)*1000);
    const y=ground+depth*.001;
    const turbulence=clamp(.16+grade*2.07+.13*Math.sin(d*.58+off*.47)+.095*Math.sin(d*1.79+off));
    positions.push((x-origin.x)*1000,(y-origin.y)*1000,(z-origin.z)*1000);
    flows.push(off,d,depth,turbulence);
    const i=rows*(width+1)+k;
    if(k&&rows)indices.push(i-width-2,i-1,i,i-width-2,i,i-width-1);
   }
   rows++;
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('current',new THREE.Float32BufferAttribute(flows,4));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 return g;
}

export class Stream{
 readonly group=new THREE.Group();
 private shader:THREE.ShaderMaterial;
 private sections=new Map<number,THREE.Mesh>();
 private time={value:0};
 private readonly waves=Array.from({length:6},()=>new THREE.Vector4(0,0,0,0));
 private readonly vectors=this.waves.map(()=>new THREE.Vector2());
 private visitor?:Walker;
 private last=0;
 private river:Course;
 private field:Relief;
 constructor(field:Relief,river:Course,material:Meadow['uniforms']){
  this.river=river;this.field=field;
  this.shader=new THREE.ShaderMaterial({uniforms:{...material,riverTime:this.time,
   waveOrigins:{value:this.waves},waveVectors:{value:this.vectors}},vertexShader:waterVertex,
   fragmentShader:waterFragment,side:THREE.DoubleSide});
 }
 private footprint(body:Walker,seconds:number){
  if(body!==this.visitor){
   this.visitor=body;this.last=body.steps;
   for(const v of this.waves)v.w=0;
  }
  if(body.steps===this.last||this.time.value===seconds)return;
  this.last=body.steps;
  const p=body.foot,bank=this.river.near(p.x,p.z);
  if(!bank||this.river.depth(p,bank)<.025)return;
  // 只复用六个最近脚印，快走时足以覆盖一个波纹周期。停步和定格时不追加波纹。
  const k=body.steps%this.waves.length,side=body.steps%2?.112:-.112;
  const s=Math.sin(body.facing),c=Math.cos(body.facing),advance=body.strideLength*.32;
  this.waves[k].set(p.x+.001*(side*c+advance*s),p.z+.001*(side*s-advance*c),seconds,.47+.4*body.immersion);
  this.vectors[k].set(.51*Math.sin(bank.direction),-.51*Math.cos(bank.direction));
 }
 show(p:THREE.Vector3,seconds:number,body?:Walker){
  if(body)this.footprint(body,seconds);
  this.time.value=seconds;
  this.group.visible=true;
  const nodes=this.river.nodes;
  // 一次只保留镜头附近的若干河段，穿出谷地及时释放实例。原始节点和里程始终保留。
  for(let i=0;i<nodes.length-1;i+=5){
   const end=Math.min(nodes.length-1,i+5),mid=nodes[(i+end)>>1];
   const old=this.sections.get(i);
   const d=(p.x-mid.x)**2+(p.z-mid.z)**2;
   const reach=body?.53:1.23;
   if(old&&d>(reach+.15)**2){this.group.remove(old);old.geometry.dispose();this.sections.delete(i);}
   if(d>reach*reach||old)continue;
   const m=new THREE.Mesh(waterReach(this.field,this.river,i,end),this.shader);
   m.position.copy(nodes[i]);m.scale.setScalar(.001);
   this.group.add(m);this.sections.set(i,m);
  }
 }
 dispose(){
  for(const m of this.sections.values())m.geometry.dispose();
  this.sections.clear();this.shader.dispose();
 }
}

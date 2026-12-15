import * as THREE from 'three';
import {sunlight} from './sky.ts';
import type {SunUniforms} from './daylight.ts';
import {clamp,ease,mix} from './relief.ts';
import type {Wingsuit} from './wingsuit.ts';

const amber=0xef782c,light=0xffb654,dark=0x202d38,ink=0x14212c,ivory=0xffedc5;
const tau=Math.PI*2;
type Sample=(u:number,v:number)=>[number,number,number,number];

// 两种视角共用曲面网格构造，按材质与运动关节合并织物，不为每个指节或伞绳单独提交绘制命令。
export class Fabric {
 private positions:number[]=[];
 private colors:number[]=[];
 private faces:number[]=[];
 patch(w:number,h:number,sample:Sample){
  const base=this.positions.length/3;
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const [x,y,z,c]=sample(i/w,j/h);
   this.positions.push(x,y,z);
   this.colors.push((c>>16&255)/255,(c>>8&255)/255,(c&255)/255);
   const k=base+j*(w+1)+i;
   if(i<w&&j<h)this.faces.push(k,k+1,k+w+1,k+1,k+w+2,k+w+1);
  }
 }
 build(){
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
  mesh.setIndex(this.faces);mesh.computeVertexNormals();
  return mesh;
 }
}
export const rib=(x:number)=>Math.sqrt(Math.max(0,Math.sin(Math.PI*clamp(x))));
function arm(){
 const cloth=new Fabric();
 // 翼下的充气隔仓从腕部收向躯干。两道浅色缝带在侧倾时帮助辨别哪一边压低。
 for(let k=0;k<8;k++)cloth.patch(14,9,(u,v)=>{
  const s=(k+v)/8;
  const x=-.072-u*1.24+s*.55*u;
  const y=-.045-s*(.017+u*1.51);
  const z=-.046-u*s*.11+rib(v)*.042*u;
  return [x,y,z,v===0?ink:k===1?light:k===2?ivory:k<5?amber:dark];
 });
 const bands:[number,number,number][]=[
  [-1.15,-.5,dark],[-.5,-.466,ivory],[-.466,-.447,ink],[-.447,-.22,amber],
  [-.22,-.211,light],[-.211,-.127,amber],[-.127,-.098,ink],[-.098,-.084,ivory],
  [-.084,-.064,dark],[-.064,-.047,amber],[-.047,-.01,ink],[-.01,.019,dark]
 ];
 for(const [a,b,color] of bands)cloth.patch(Math.max(3,Math.ceil((b-a)*100)),32,(u,v)=>{
  const x=mix(a,b,u),t=tau*v;
  const wrinkle=.003*Math.sin(x*94+Math.sin(t*3)*2.4)+.0017*Math.sin(x*151+t*3);
  const r=.083-.106*x+(x<-.125?wrinkle:.0016*Math.sin(319*x))+(x<-.01&&x>-.067?.006:0);
  const panel=v>.18&&v<.38&&x<-.127;
  return [x,r*Math.sin(t),r*Math.cos(t),panel?dark:color];
 });
 // 手掌有宽窄变化，四指和拇指分别沿关节弧线收拢；腕口、指节的深色护垫接在袖口前方。
 cloth.patch(20,36,(u,v)=>{
  const r=.076+.018*Math.sin(u*2.45)-.036*u**9;
  return [.17*u,.006*u+r*Math.sin(tau*v),(.062-.024*u+.007*Math.sin(4*u))*Math.cos(tau*v),v<.19&&u>.36&&u<.72?0x394858:dark];
 });
 const sizes=[.117,.14,.15,.132];
 for(let i=0;i<4;i++)cloth.patch(24,12,(u,v)=>{
  const r=(i===0?.019:.023)*(.97+.09*Math.cos(u*11)-.11*Math.sin(u*7)**10)*Math.sqrt(1-u**10);
  const y=(i-1.5)*(.042+.009*u)+.004;
  return [.125+sizes[i]*u,y+r*Math.sin(v*tau),.008+r*Math.cos(v*tau)-.035*u*u,
   v<.25&&u>.16&&u<.48?0x465464:u>.54&&u<.61?0x344553:ink];
 });
 cloth.patch(20,16,(u,v)=>{
  const r=(.037-.012*u)*Math.sqrt(1-u**9);
  return [.038+.153*u,.045+.063*Math.sin(u*1.6)+r*Math.sin(tau*v),-.028-.026*u+r*Math.cos(tau*v),v<.22?dark:ink];
 });
 return cloth.build();
}

function chute(){
 const rig=new Fabric();
 const arc=(x:number)=>1.065-x*x*.222;
 for(let k=0;k<16;k++){
  const tone=[ink,dark,amber,light,ivory,amber,amber,amber,amber,amber,amber,ivory,light,amber,dark,ink][k];
  rig.patch(12,10,(u,v)=>{
   const x=((k+u)/8-1)*1.12,bulge=rib(u);
   const z=1.04-.032*bulge+.19*v;
   return [x*z,(arc(x)+.38*v-.027*bulge)*z,-z,v===0||u===0?dark:v<.11?light:tone];
  });
 }
 // 伞绳向两侧汇聚到肩带，中心视野保持通透。绳组和织带与伞衣共用同一个展开变换。
 for(const side of [-1,1]){
  for(let k=0;k<7;k++){
   const x=.14*(k+1);
   rig.patch(1,8,(u,v)=>{
    const z=.53+.52*v;
    return [side*(mix(.835,x,v)+.003*(u-.5))*z,mix(.27,arc(x)+.006,v)*z,-z,k===4?amber:dark];
   });
  }
  for(const [s,w,tone] of [[0,.025,ink],[-.013,.005,amber],[.01,.004,0x657280],[-.041,.005,light]]){
   rig.patch(2,32,(u,v)=>{
    const z=.535-.29*v;
    return [side*(.835+.24*v+s+w*(u-.5))*z,(.31-v*1.49)*z,-z,v===0||v===.09375?0x96a1aa:tone];
   });
  }
 }
 return rig.build();
}

// 用与山谷一致的太阳方向照亮贴身装备，航向和滚转改变时受光面随之移动。
export function suitMaterial(){
 return new THREE.ShaderMaterial({
  side:THREE.DoubleSide,vertexColors:true,forceSinglePass:true,transparent:true,uniforms:{fade:{value:1}},
  vertexShader:`
  varying vec3 fabric,n,p;
  void main(){
   fabric=color;n=normalMatrix*normal;p=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
  ${sunlight}
  uniform float fade;
  varying vec3 fabric,n,p;
  void main(){
   vec3 key=mat3(viewMatrix)*sun;
   vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
   float glow=max(0.,dot(normal,key))*solar.y;
   vec3 light=vec3(.68,.75,.83)+vec3(.58,.41,.23)*glow;
   float weave=sin(693.*p.x)*sin(627.*p.y)*.038*(1.-smoothstep(.002,.006,fwidth(p.x)+fwidth(p.y)));
   float sheen=pow(1.-abs(normal.z),3.);
   vec3 result=fabric*(light+weave)+.125*sheen+.07*pow(glow,10.);
   // 夜航保持装备轮廓的辨识度，仍然跟随全局色温与日照变化。
   gl_FragColor=vec4(mix(skylit(result),result,.37),fade);
  }`
 });
}
export class Pilot {
 readonly group=new THREE.Group();
 private readonly material=suitMaterial();
 private readonly sleeve=arm();
 private readonly canopy=new THREE.Mesh(chute(),this.material);
 private readonly hands=[new THREE.Mesh(this.sleeve,this.material),new THREE.Mesh(this.sleeve,this.material)];
 constructor(day:SunUniforms){
  Object.assign(this.material.uniforms,day);
  this.group.add(...this.hands,this.canopy);
  this.group.visible=false;
 }
 pose(f:Wingsuit,camera:THREE.PerspectiveCamera,steady:boolean,chase:number){
  this.group.visible=f.airborne&&chase<.58;
  if(!this.group.visible)return;
  this.material.uniforms.fade.value=1-ease(clamp(chase/.58));
  // 让袖口落在视野两侧，手机上按短边缩小手套，防止遮住接近的山坡。
  const a=camera.aspect,scale=Math.tan(camera.fov*Math.PI/360);
  this.group.scale.set(scale,scale,1).multiplyScalar(.00052);
  const size=Math.min(.98,a*.72),portrait=clamp((1.25-a)/.7);
  const open=f.inflation;
  const spread=(f.launch==='cloud'?1:ease(clamp((f.elapsed-.13)/1.14)))*(1-ease(clamp(open*2.2)));
  const time=f.elapsed;
  const drift=steady?0:.014*Math.sin(time*3.5)+.003*Math.sin(time*31);
  for(const [i,mesh] of this.hands.entries()){
   const side=i?1:-1;
   mesh.visible=spread>.005;
   mesh.scale.set(side*size,size,size);
   const bend=side*f.bank;
   mesh.position.set(side*(.91*a-.145*size-.14*size*(1-spread)),
    -.53-.045*portrait-(1-spread)*.94+drift-.085*bend+.06*f.pitch,-1);
   mesh.rotation.set(-.14+.2*bend,.075*side,side*(.36+.43*portrait+.26*(1-spread)-.1*bend),'YXZ');
  }
  const canopy=this.canopy;
  canopy.visible=open>.12;
  if(canopy.visible){
   const inflate=ease(clamp((open-.12)/.88));
   canopy.scale.set(a*mix(1.54,1,inflate),1,1);
   canopy.position.set(0,(1-inflate)*.91-(steady?0:.14*Math.sin(inflate*Math.PI)+drift),0);
   canopy.rotation.z=(steady?.016:.064)*f.bank;
  }
 }
 dispose(){
  this.material.dispose();this.sleeve.dispose();this.canopy.geometry.dispose();
 }
}

import * as THREE from 'three';
import type {SunUniforms} from './daylight.ts';
import {Fabric,rib,suitMaterial} from './pilot.ts';
import {clamp,ease,mix} from './relief.ts';
import type {AirView} from './wings.ts';

const gold=0xffb222,orange=0xff6217,rust=0xbe3b16,white=0xfff5de,jet=0x11202f,navy=0x20364a,steel=0x587180;
const tau=2*Math.PI;

// 局部单位是米，头朝 -Z，背朝 +Y。身体随俯仰和侧倾变化，展开的伞独立悬在肩上方。
// 连续截面用来塑造头盔、背包与四肢的体积，色带随曲面转动，近处切换视角仍有厚度。
function body(){
 const f=new Fabric();
 f.patch(44,44,(u,v)=>{
  const z=mix(-.66,.228,u),t=v*tau;
  const taper=1-.27*ease(clamp((u-.25)*2));
  const r=Math.sqrt(1-(2*u-1)**8);
  const x=.238*taper*r*Math.cos(t);
  return [x,.125*r*Math.sin(t),z,Math.abs(x)<.14?navy:u>.45&&u<.51?white:orange];
 });
 // 下缘贴着腰，顶部向肩带收口，两侧有浅色包边与橙色标记。
 f.patch(46,48,(u,v)=>{
  const t=v*tau;
  const r=(1-(2*u-1)**10)**.28;
  const curve=(x:number)=>Math.sign(x)*Math.abs(x)**.55;
  const x=.161*r*curve(Math.cos(t))*(1-.15*u);
  const z=mix(-.53,.105,u);
  const y=.126+.093*r*curve(Math.sin(t));
  const line=Math.abs(x);
  const band=Math.abs(u-.38-line*1.44);
  const color=line>.144?jet:line>.13?gold:line>.115?navy:band<.04?white:band<.11?orange:u<.15||u>.86?navy:jet;
  return [x,y,z,color];
 });
 // 头盔保留浅色中脊、深色风镜、通风槽和耳侧护面。
 f.patch(42,56,(u,v)=>{
  const t=v*tau,r=Math.sqrt(1-(u*2-1)**2);
  const x=.147*r*Math.cos(t),z=-.722+.177*(u*2-1),y=.061+.156*r*Math.sin(t);
  const stripe=Math.abs(x);
  const c=y<.055&&u<.69?jet:u>.84?navy:stripe<.019?orange:stripe<.031?jet:stripe>.121?navy:white;
  return [x,y,z,c];
 });
 for(const s of [-1,1]){
  // 腿翼的气室从两腿之间向靴子展开，中央深色收边让两条腿的轮廓可读。
  for(let k=0;k<5;k++)f.patch(6,28,(u,v)=>{
   const edge=(k+u)/5;
   const x=(.122+.215*v)*edge;
   const z=.045+.914*v-.062*(1-edge*edge)*v;
   const y=-.012+v**3*.106+.04*rib(u)*v;
   const c=u===0?rust:k===0?navy:v>.90?jet:v>.805?white:k===3?gold:orange;
   return [s*x,y,z,c];
  });
  f.patch(54,28,(u,v)=>{
   const t=v*tau,r=(.103-.038*u)*(1+.035*Math.sin(u*68+t*2));
   const x=.095+.27*u+.014*Math.sin(Math.PI*u);
   const y=.014+.119*u**4;
   const z=.048+.964*u;
   const trim=u-.25*Math.cos(t)*.08;
   const color=trim>.85?jet:trim>.801?white:trim>.63?orange:Math.cos(t)>.27?jet:Math.cos(t)>.04?white:navy;
   return [s*(x+r*Math.cos(t)),y+r*Math.sin(t),z,color];
  });
  f.patch(26,28,(u,v)=>{
   const r=Math.sqrt(1-(u*2-1)**6),t=v*tau;
   return [s*(.362+.068*r*Math.cos(t)),.174-.25*u,.966+.114*r*Math.sin(t),u>.9?steel:v>.09&&v<.36?jet:navy];
  });
 }
 return f.build();
}

// 手腕与腋侧翼面共享肩关节原点。翼面按手臂至外侧小腿的弧线放样，开伞时从翼尖内收。
function wing(){
 const f=new Fabric();
 for(let k=0;k<12;k++)f.patch(8,36,(u,v)=>{
  const s=(k+u)/12;
  const z=.303*s+v*(1.28-.23*s);
  const x=mix(.697*s,.125+.175*s,v)+Math.sin(v*Math.PI)*mix(-.057,.035,s);
  const y=.014-.028*s+.021*rib(u)+.087*v**4+.035*Math.sin(v*Math.PI);
  const graphic=s+.48*v;
  const c=u===0?rust:graphic>1.17?jet:graphic>1.08?white:graphic>.97?gold:graphic>.44?orange:graphic>.35?white:navy;
  return [x,y,z,c];
 });
 f.patch(64,30,(u,v)=>{
  const t=v*tau;
  const r=(.099-.054*u)*(.985+.032*Math.cos(60*u+2*t));
  const x=mix(-.039,.7,u);
  const y=.002+.012*Math.sin(Math.PI*u);
  const z=.31*u-.034*Math.sin(Math.PI*u);
  return [x,y+r*Math.sin(t),z+r*Math.cos(t),u>.91?jet:u>.84?white:u>.76?navy:u<.16?gold:orange];
 });
 f.patch(22,20,(u,v)=>{
  const t=v*tau,r=Math.sqrt(1-(2*u-1)**6);
  return [.667+.166*u,-.02*u+.037*r*Math.sin(t),.301+.077*u+.057*r*Math.cos(t),u<.2?jet:u<.35?orange:navy];
 });
 return f.build();
}

function parachute(){
 const f=new Fabric();
 const arch=(x:number)=>5.42-.134*x*x;
 const tones=[jet,navy,white,gold,orange,orange,orange,white,white,orange,orange,orange,gold,white,navy,jet];
 for(const [i,tone] of tones.entries()){
  f.patch(9,28,(u,v)=>{
   const x=(i+u-8)*.43;
   const z=-1.57+2.12*v+.06*x*x;
   const y=arch(x)+.127*rib(u)+.26*rib(v)-.19*v;
   return [x,y,z,u===0||v===1?jet:v<.1?gold:tone];
  });
  f.patch(8,3,(u,v)=>{
   const x=(i+u-8)*.43;
   return [x,arch(x)+.127*rib(u)-.18-.24*v,.55+.06*x*x-.24*v,v>.17?jet:tone];
  });
 }
 for(const s of [-1,1])for(let i=0;i<8;i++)f.patch(1,1,(u,v)=>{
  const x=i*.43+.22,z=.015*x*x+(i%2===0?.22:-.78);
  return [s*(mix(.32,x,v)+.009*(u-.5)),mix(.68,arch(x)+.15,v),mix(-.122,z,v),i===7?gold:navy];
 });
 return f.build();
}

export class Flyer {
 readonly group=new THREE.Group();
 private readonly spine=new THREE.Group();
 private readonly cloth=suitMaterial();
 private readonly torso=new THREE.Mesh(body(),this.cloth);
 private readonly sleeve=wing();
 private readonly arms=[new THREE.Mesh(this.sleeve,this.cloth),new THREE.Mesh(this.sleeve,this.cloth)];
 private readonly canopy=new THREE.Mesh(parachute(),this.cloth);
 constructor(day?:SunUniforms){
  Object.assign(this.cloth.uniforms,day);
  this.spine.add(this.torso,...this.arms);
  this.group.add(this.spine,this.canopy);
  this.group.scale.setScalar(.001);
  this.group.visible=false;
 }
 pose(v:AirView,weight:number,steady:boolean){
  this.group.visible=weight>.38;
  if(!this.group.visible)return;
  const f=v.flight,sail=f.inflation;
  this.cloth.uniforms.fade.value=ease(clamp((weight-.38)/.49));
  this.group.position.copy(f.position);
  this.group.position.y+=.00092;
  this.group.rotation.y=-f.heading-v.look;
  const flex=steady?0:Math.sin(f.elapsed*4.1)*.018;
  this.spine.rotation.set(mix(-.183-.25*f.pitch+flex,1.48,sail),0,-f.bank*mix(.82,.22,sail),'ZXY');
  for(const [i,arm] of this.arms.entries()){
   const s=i?1:-1;
   arm.position.set(s*.175,0,-.462);
   arm.scale.set(s,1,1-.87*sail);
   arm.rotation.set(0,s*1.27*sail,s*(.037+flex)-f.bank*.16,'ZXY');
  }
  // 展伞先拉开纵向距离，再充满最外层的气室，机身在下方逐步摆正。
  this.canopy.visible=sail>.03;
  if(this.canopy.visible){
   this.canopy.scale.set(sail**1.35,Math.sqrt(sail),sail);
   this.canopy.rotation.z=-.14*f.bank;
  }
 }
 dispose(){
  this.cloth.dispose();this.torso.geometry.dispose();this.canopy.geometry.dispose();this.sleeve.dispose();
 }
}

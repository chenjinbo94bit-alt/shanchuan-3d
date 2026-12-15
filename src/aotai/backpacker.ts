import * as THREE from 'three';
import {clamp,ease,mix} from './relief.ts';
import {solidLayer,localIllumination,type LocalSun} from './lighting.ts';
import {sunlight} from './sky.ts';
import type {SunUniforms} from './daylight.ts';
import type {Stitch} from './stitch.ts';
import type {Walker} from './walk.ts';
import * as kit from './kit.ts';

const v=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const down=v(0,-1,0);

// 同一束日光同时照亮人物和群山。保留背光的布料反射与边缘高光，防水层在雨中更暗、更光滑。
const jacketVertex=`
varying vec3 p,n,albedo,local;
void main(){
 vec4 point=modelMatrix*vec4(position,1.);
 p=point.xyz;
 local=position;
 n=mat3(modelMatrix)*normal*1000.;
 albedo=color;
 // 在视空间完成相对定位后再投影，避免千米级世界坐标吃掉绑带之间的毫米级深度。
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`;
const jacketFragment=`
${sunlight}
${localIllumination}
varying vec3 p,n,albedo,local;
uniform float weather,rain,snow;
void main(){
 vec3 normal=normalize(n),view=normalize(cameraPosition-p);
 if(dot(view,normal)<0.)normal=-normal;
 float sky=clamp(.62+.37*normal.y,.17,1.);
 float lit=max(0.,dot(normal,sun));
 float rim=pow(1.-clamp(dot(normal,view),0.,1.),3.);
 vec3 light=mix(vec3(.75,.696,.65),vec3(.98,1.08,1.19),sky);
 float fibers=sin(731.*local.x+293.*local.z)*sin(827.*local.y+501.*local.z);
 float grain=fract(sin(dot(floor(local*720.),vec3(.754,1.851,6.259)))*748.37);
 vec3 cloth=albedo*(1.+.034*fibers+.069*(grain-.5));
 cloth*=1.-rain*.15;
 cloth=mix(cloth,vec3(.73,.775,.8),snow*.58*smoothstep(.69,.99,normal.y+.14*grain));
 vec3 fill=skylit(cloth*light*(.49+.42*sky))+.08*cloth;
 vec3 key=directTint()*(1.-.75*weather)*shadeAtWorld(p+normal*.000058);
 float glint=pow(max(0.,dot(normal,normalize(view+sun))),23.+rain*47.);
 vec3 rgb=fill+key*((cloth*.52+.064)*lit+(.08+rain*.24)*glint);
 rgb+=rim*(.085+.19*max(0.,dot(-view,sun)))*mix(vec3(.28,.43,.59),vec3(1.,.93,.75),solar.x);
 vec3 emitter=vec3(1.,.91,.69)*smoothstep(.86,.96,albedo.r)*lamp.w*step(local.z,-.145)*step(.1,local.y)*step(local.y,.18);
 gl_FragColor=vec4(rgb+emitter,1.);
}`;

// 两根等长骨骼的交点位于中垂面。膝盖朝前、肘部向后，两端点由躯干和地面分别给定。
// 当陡坡导致步幅超限时略伸展护腿，优先保持脚底落在真实三角面上。
function joint(a:THREE.Vector3,b:THREE.Vector3,hint:THREE.Vector3,length:number){
 const axis=b.clone().sub(a),half=axis.length()*.5;
 axis.normalize();hint.addScaledVector(axis,-hint.dot(axis)).normalize();
 return a.clone().lerp(b,.5).addScaledVector(hint,Math.sqrt(Math.max(.0004,length*length-half*half)));
}
function bone(m:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3,length:number){
 const axis=b.clone().sub(a);
 m.position.copy(a);m.scale.y=axis.length()/length;
 m.quaternion.setFromUnitVectors(down,axis.normalize());
}

export class Backpacker{
 readonly group=new THREE.Group();
 private readonly torso=new THREE.Group();
 private readonly shell:THREE.ShaderMaterial;
 private readonly pack;
 private readonly head;
 private readonly limbs;
 constructor(day:SunUniforms&LocalSun['uniforms']){
  this.shell=new THREE.ShaderMaterial({vertexShader:jacketVertex,fragmentShader:jacketFragment,
   uniforms:{...day,weather:{value:0},rain:{value:0},snow:{value:0}},vertexColors:true,side:THREE.DoubleSide});
  this.group.scale.setScalar(.001);this.group.add(this.torso);
  const part=(item:Stitch,parent=this.group)=>{
   const m=new THREE.Mesh(item.build(),this.shell);
   m.layers.enable(solidLayer);parent.add(m);return m;
  };
  part(kit.jacket(),this.torso);
  this.pack=part(kit.pack(),this.torso);
  this.pack.scale.set(.96,.846,.92);
  this.head=part(kit.head(),this.torso);
  this.limbs=[-1,1].map(s=>({
   s,thigh:part(kit.limb(false,true,s)),shin:part(kit.limb(false,false,s)),boot:part(kit.boot(s)),
   upper:part(kit.limb(true,true,s)),arm:part(kit.limb(true,false,s)),hand:part(kit.grip(s)),pole:part(kit.pole())
  }));
 }
 pose(body:Walker,seconds:number,weather:{cover:number,rain:number,snow:number}){
  const mat=this.shell.uniforms;
  mat.weather.value=weather.cover;mat.rain.value=weather.rain;mat.snow.value=weather.snow;
  const foot=body.foot,yaw=body.facing,c=Math.cos(yaw),s=Math.sin(yaw);
  const ground=(x:number,z:number)=>(body.path.field.height(foot.x+.001*(x*c-z*s),foot.z+.001*(z*c+x*s))-foot.y)*1000;
  this.group.position.copy(foot);this.group.rotation.y=-yaw;
  const w=body.effort,wet=body.immersion,run=clamp((Math.abs(body.velocity)-1.86)/3),phase=body.phase;
  const pace=Math.sin(phase),load=Math.cos(phase*2),roll=w*.037*Math.cos(phase),hill=clamp(body.grade,-.75,.75)*w;
  const breath=(1-w)*Math.sin(seconds*2.23);
  this.torso.position.set(-.027*w*pace,.927-w*(.021+.028*run+.024*load)-Math.abs(hill)*.072+.004*breath,.006);
  this.torso.rotation.set(-.127-.165*run-.27*hill+.015*w*load+.009*breath,.105*w*pace,-roll,'YXZ');
  this.torso.updateMatrix();
  this.pack.position.set(roll*.12,.016-.009*load*w,.021+.003*breath);
  this.pack.rotation.set(0,-.039*w*Math.cos(phase),roll*.44);
  // 停步可以绕人一周。只让视线在自然颈部转角内略微跟随，避免回头时头部翻转。
  const look=body.path.heading+body.look-yaw;
  this.head.position.set(0,.667,-.078);
  this.head.rotation.set(.086+.16*hill+.17*clamp(body.tilt,-.73,.52),-.49*Math.sin(look)+.055*Math.cos(seconds*.7),.008*breath);
  for(const {s:side,thigh,shin,boot,upper,arm,hand,pole} of this.limbs){
   // 触地时脚相对髋部向后移动的速度等于地面速度。摆动期抬脚越过地形，左右脚相差半周期。
   const cycle=(phase/(Math.PI*2)+(side<0?.25:.75))%1;
   const support=.548-.146*run,r=body.strideLength;
   const t=clamp((cycle-support)/(1-support));
   const swing=Math.sin(t*Math.PI)*w;
   const step=w*r*(cycle<=support?2*cycle-support:support*(1-2*ease(t)));
   const x=side*(.107+.017*swing),z=step+.046;
   const pitch=clamp(Math.atan2(ground(x,z-.16)-ground(x,z+.08),.24),-.57,.57)-swing*(.31+.38*run)*Math.cos(t*Math.PI);
   const ankle=v(x,ground(x,z)+.105+swing*(.158+.164*run+.075*Math.abs(hill)+.071*wet),z);
   const hip=v(.102*side,0,0).applyMatrix4(this.torso.matrix);
   const knee=joint(hip,ankle,v(.13*side,0,-1),.434);
   bone(thigh,hip,knee,.424);bone(shin,knee,ankle,.424);
   boot.rotation.set(pitch,-side*.085,clamp(Math.atan2(ground(x+.07,z)-ground(x-.07,z),.14),-.4,.4));
   boot.position.copy(v(0,-.105,0).applyQuaternion(boot.quaternion).add(ankle));
   // 手臂和同侧脚反相。杖尖触地时随位置等速后移，迈步离地时和抓握点分别求解。
   const shoulder=v(.218*side,.471,-.013).applyMatrix4(this.torso.matrix);
   const grip=v(side*(.337+.012*pace),1.008+.043*breath+.04*w*load+.064*hill+.038*wet,-.31-step*.63);
   const elbow=joint(shoulder,grip,v(.37*side,.14,1),.312);
   bone(upper,shoulder,elbow,.307);bone(arm,elbow,grip,.306);
   hand.position.copy(grip);
   const at=v(grip.x,grip.y,grip.z-.031);
   const tx=.403*side,tz=.058-step;
   const tip=v(tx,ground(tx,tz)+Math.max(0,Math.sin(cycle*2*Math.PI))*w*.156,tz);
   bone(pole,at,tip,1);
  }
 }
 dispose(){
  this.group.traverse(child=>{if(child instanceof THREE.Mesh)child.geometry.dispose();});
  this.shell.dispose();
 }
}

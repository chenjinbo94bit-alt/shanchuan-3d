import * as THREE from 'three';
import {animalLight,eagleParts,takinParts} from './animals.ts';
import {solidLayer,type LocalSun} from './lighting.ts';
import type {Framing} from './framing.ts';
import type {Obstacles} from './habitat.ts';
import {Encounter,pastures,type Pasture} from './grazing.ts';
import {clamp,ease,mix} from './relief.ts';
import {cloudHeight,type Wingsuit} from './wingsuit.ts';
import type {Clearing} from './walk.ts';
import type {MountainWeather} from './weather.ts';

const down=new THREE.Vector3(0,-1,0);
function bone(part:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3,dir:THREE.Vector3){
 dir.subVectors(b,a);
 part.position.copy(a);
 part.scale.y=dir.length();
 part.quaternion.setFromUnitVectors(down,dir.normalize());
}

function takin(parts:ReturnType<typeof takinParts>,material:THREE.ShaderMaterial){
 const root=new THREE.Group(),body=new THREE.Mesh(parts.body,material);
 const head=new THREE.Mesh(parts.head,material),tail=new THREE.Mesh(parts.tail,material);
 root.add(body);body.add(head,tail);
 head.position.set(.39,.144,0);tail.position.set(-.772,.14,0);
 const legs=Array.from({length:4},()=>{
  const upper=new THREE.Mesh(parts.upper,material),lower=new THREE.Mesh(parts.lower,material),foot=new THREE.Mesh(parts.foot,material);
  root.add(upper,lower,foot);return {upper,lower,foot};
 });
 const encounter=new Encounter();
 const hip=new THREE.Vector3(),knee=new THREE.Vector3(),ankle=new THREE.Vector3(),dir=new THREE.Vector3();
 function pose(path:Clearing,a:Pasture,time:number,eye:THREE.Vector3,shade:THREE.Vector4,obstacles?:Obstacles){
  const {p,watch:near}=encounter.sample(path,a,time,eye,obstacles),t=p.cycle;
  root.position.copy(p.center);
  root.rotation.y=-p.yaw;root.scale.setScalar(p.unit);
  const bob=.014*Math.cos(4*Math.PI*p.gait)+.008*Math.sin(t*1.94);
  body.position.y=.937+bob;
  body.rotation.z=.85*Math.atan(p.slope);
  body.rotation.x=-.21*Math.atan(p.across);
  // 接近时抬头向步道张望。头颈相对肩峰旋转，觅食时用前方地面约束口鼻最低处。
  const feeding=p.feeding*(1-near);
  const low=-1.095+clamp(p.ground(1.05,0)-p.slope*.85,-.09,.12);
  const side=(p.center.z-eye.z)*Math.cos(p.yaw)-(p.center.x-eye.x)*Math.sin(p.yaw);
  head.rotation.set(0,.084*Math.cos(t*1.52)+.46*near*clamp(side*350,-1,1),
   mix(.158,low,feeding)+.038*Math.cos(t*2.62),'ZYX');
  tail.rotation.x=.16*Math.cos(t*2.7)+.58*Math.sin(t*7.2)*Math.pow(.5+.5*Math.cos(t*1.38),8);
  for(let i=0;i<4;i++){
   const {upper,lower,foot}=legs[i],q=encounter.planted(p,a.radius/a.size,i);
   hip.set(q.hip,.84+bob+q.hip*p.slope*.82+q.width*p.across*.21,q.width);
   ankle.set(q.x,q.y+.084,q.z);
   knee.lerpVectors(hip,ankle,.53);
   knee.x+=(i<2?.047:-.127)-q.lift*.91;
   bone(upper,hip,knee,dir);bone(lower,knee,ankle,dir);
   foot.position.set(q.x,q.y,q.z);foot.rotation.z=Math.atan(p.slope);
   foot.rotation.x=-Math.atan(p.across);
  }
  shade.set(p.center.x,p.center.z,Math.cos(p.yaw)/p.unit,Math.sin(p.yaw)/p.unit);
 }
 return {root,pose};
}

// 每只金雕绕固定的世界位置盘旋。起飞后玩家可以从它身旁掠过，转头或加速都不会把鸟拖回镜头前。
export function eaglePose(path:Clearing,flight:Wingsuit|undefined,time:number,index:number,anchor?:{x:number,z:number}){
 const site=flight?.start??anchor??path.center;
 const heading=flight?.start.heading??path.heading;
 // 一只金雕从起点后上方俯冲，随后抬翼向左掠出山脊。轨迹只依赖起点与经过的时间，
 // 加速能超越它，开伞之后它会继续远去。侧向空间让常速直飞时也不会穿过飞行员。
 if(index===2&&flight){
  const t=flight.elapsed;
  const along=51*t-13.5,lift=Math.max(0,t-4.5),veer=clamp((t-2.6)/2.7);
  const across=5.15-1.35*Math.sin(1.13*t)-13*ease(veer)-Math.max(0,t-5.3)*3;
  const x=site.x+.001*(Math.sin(heading)*along+Math.cos(heading)*across);
  const z=site.z+.001*(-Math.cos(heading)*along+Math.sin(heading)*across);
  const altitude=path.field.height(site.x,site.z)+.001*(cloudHeight+6.5-18.5*t+17*(lift+Math.exp(-lift)-1));
  const y=Math.max(path.field.height(x,z)+.017,altitude);
  return {x,y,z,yaw:heading-.14*Math.sin(veer*Math.PI)-.031*Math.cos(1.13*t),
   roll:.27*Math.sin(t*1.54),pitch:-.35+.32*(1-Math.exp(-lift))};
 }
 const air=flight?.launch==='cloud'&&!path.landing;
 const high=air&&index<2;
 const home=path.landing?path.center:site;
 const course=path.landing?path.heading:heading;
 // 前两处盘旋在云端起点和前方航线上，低处的盘旋以山坡为基准，避免把海拔与相对净空重复相加。
 const d=high?(index?70:17):index?71:35;
 const lateral=high?(index?9:-6):index?9:-13;
 const radius=high?(index?17:10.8):index?33:17.3;
 const sign=index%2?-1:1;
 const spin=sign*(high?(index?.59:.81):index?.34:.54);
 const angle=(high?2.47:2.3)+index*2.63+spin*time;
 const along=(d+Math.cos(angle)*radius)*.001,across=(lateral+Math.sin(angle)*radius)*.001;
 const x=home.x+Math.sin(course)*along+Math.cos(course)*across;
 const z=home.z-Math.cos(course)*along+Math.sin(course)*across;
 const level=path.field.height(home.x,home.z);
 const height=high?cloudHeight-(index?29:9):index?23:6.8;
 // 在山林上方留出树冠高度，低处俯冲随谷坡抬升。原有翼装的近距离伴飞轨迹独立保留。
 const ground=path.field.height(x,z),canopy=flight?0:.013*clamp((3.2-ground)*4.5);
 const y=Math.max(ground+.006+canopy,level+canopy+.001*(height+1.54*Math.sin(angle+.91)+.63*Math.sin(time*1.21+index)));
 const yaw=course+angle+sign*Math.PI/2;
 const roll=-sign*Math.atan(spin*spin*radius/9.81)*.8+.052*Math.cos(angle*3.18);
 return {x,y,z,yaw,roll,pitch:.042+.055*Math.sin(.59*time)};
}

function eagle(parts:ReturnType<typeof eagleParts>,material:THREE.ShaderMaterial){
 const root=new THREE.Group(),tail=new THREE.Mesh(parts.tail,material);
 root.scale.setScalar(.001);
 tail.position.z=.182;
 root.add(new THREE.Mesh(parts.body,material),tail);
 const wings=[-1,1].map(side=>{
  const arm=new THREE.Mesh(parts.arm,material),hand=new THREE.Mesh(parts.hand,material);
  arm.position.set(.042*side,.017,-.054);
  arm.scale.x=side;hand.position.set(.535,0,-.068);
  arm.add(hand);root.add(arm);return {arm,hand,side};
 });
 let site:Clearing|undefined,home:{x:number,z:number}|undefined;
 function pose(path:Clearing,flight:Wingsuit|undefined,time:number,index:number,visitor:THREE.Vector3){
  // 离开几百米后才切换到另一片固定巡飞区，两只鸟的区域边缘错开，不会同时消失。
  if(site!==path){site=path;home=path.center;}
  if(!flight&&home&&Math.hypot(home.x-visitor.x,home.z-visitor.z)>.46+index*.085){
   const nearest=(x:number)=>Math.round((x-index*.203)/.41)*.41+index*.203;
   home={x:nearest(visitor.x),z:nearest(visitor.z)};
  }
  const p=eaglePose(path,flight,time,index,home),t=time+index*4.26;
  root.position.set(p.x,p.y,p.z);
  root.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ');
  const flap=index===2?.05:ease(clamp((Math.cos(t*.84)-.41)*2.1));
  const beat=t*14;
  for(const {arm,hand,side} of wings){
   // 翼尖略迟于肩部发力，滑翔时保留微小上反角，不以固定频率不停拍翅。
   arm.rotation.z=side*(.162+.037*Math.sin(t*2.22)+.64*flap*Math.sin(beat))-.069*p.roll;
   hand.rotation.z=-.105+.36*flap*Math.sin(beat-.84)+.073*side*p.roll;
   arm.rotation.x=.061*Math.sin(beat-.74)*flap;
   hand.rotation.y=-.061-.19*flap*(1-Math.cos(beat));
  }
  tail.scale.x=1+.29*Math.abs(p.roll)+.22*flap;
  tail.rotation.x=.094+.062*Math.cos(t*1.29);tail.rotation.z=-.4*p.roll;
 }
 return {root,pose};
}

export class Wildlife{
 readonly group=new THREE.Group();
 private readonly light:THREE.ShaderMaterial;
 private readonly mammal=takinParts();
 private readonly bird=eagleParts();
 private readonly herd;
 private readonly birds;
 private readonly shadows:THREE.Vector4[];
 constructor(weather:MountainWeather,shadows:THREE.Vector4[],pattern:THREE.Texture,lighting?:LocalSun){
  this.light=animalLight(weather,pattern,lighting);this.shadows=shadows;
  this.herd=shadows.map(()=>takin(this.mammal,this.light));
  this.birds=Array.from({length:3},()=>eagle(this.bird,this.light));
  for(const animal of [...this.herd,...this.birds])this.group.add(animal.root);
  this.group.traverse(child=>{if(child instanceof THREE.Mesh)child.layers.enable(solidLayer);});
 }
 show(path:Clearing,flight:Wingsuit|undefined,eye:THREE.Vector3,weather:MountainWeather,time:number,light:boolean,obstacles?:Obstacles,spots=pastures[path.index]){
  this.group.visible=weather.wildlife;
  this.light.uniforms.cloud.value=weather.state.cover;
  this.light.uniforms.damp.value=weather.state.rain;
  for(let i=0;i<this.herd.length;i++){
   const animal=this.herd[i],spot=spots[i],shade=this.shadows[i];
   animal.root.visible=!!(weather.wildlife&&!flight&&spot&&(!light||i<2));
   if(animal.root.visible)animal.pose(path,spot,time,eye,shade,obstacles);
   else shade.set(0,0,0,0);
  }
  for(let i=0;i<this.birds.length;i++){
   const bird=this.birds[i];
   const diving=flight?.launch==='cloud'&&flight.airborne&&flight.elapsed<22;
   bird.root.visible=weather.wildlife&&(i===2?diving:!light||!i);
   if(bird.root.visible)bird.pose(path,flight,time,i,eye);
  }
 }
 subjects(view:Framing,eye:THREE.Vector3,aspect:number){
  if(!this.group.visible)return;
  const closest=(pack:{root:THREE.Group}[])=>pack.filter(a=>a.root.visible)
   .sort((a,b)=>a.root.position.distanceToSquared(eye)-b.root.position.distanceToSquared(eye))[0]?.root;
  const takin=closest(this.herd),eagle=closest(this.birds);
  if(takin&&takin.position.distanceTo(eye)<.074)
   view.subject('羚牛',takin,[1.46,1.28,3.34],[.2,.83,0],36,aspect);
  if(eagle&&eagle.position.distanceTo(eye)<.19)
   view.subject('金雕',eagle,[1.73,1.03,-2.81],[0,0,0],29,aspect);
 }
 dispose(){
  for(const geometry of [...Object.values(this.mammal),...Object.values(this.bird)])geometry.dispose();
  this.light.dispose();
 }
}

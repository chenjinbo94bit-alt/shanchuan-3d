import {Vector3} from 'three';
import {riverPoint,type Course} from './course.ts';
import type {Obstacles} from './habitat.ts';
import {angle,type Journey} from './journey.ts';
import {clamp,mix,type Relief} from './relief.ts';

// 每处景观设一个落脚点和一小段自动导览。自由徒步只受原始高程网格的范围限制，
// 也不沿跨越深谷的航拍曲线行走。地形、相机和近景统一从同一个高程三角面取样。
export const places=[
 {name:'鳌山草甸',east:-340,south:-820,bearing:85,length:48,stone:.12,mist:.10},
 {name:'风口',east:92,south:-256,bearing:262,length:49,stone:.25,mist:.45},
 {name:'云谷',east:224,south:260,bearing:106,length:42,stone:.21,mist:.83},
 {name:'石海',east:236,south:152,bearing:70,length:46,stone:.88,mist:.28},
 {name:'拔仙台',east:-145,south:-10,bearing:190,length:45,stone:.68,mist:.04}
];
// 两个谷地入口共享同一条真实高程上的河段。偏移只用于选择画面机位，不能当作实地路线。
const valleys=[
 {name:'峡谷林下',east:-17.4,south:18,bearing:151,length:23,stone:.23,mist:.34,node:67,drift:0},
 {name:'溪流石滩',east:7.2,south:9,bearing:193,length:38,stone:.38,mist:.18,node:119,drift:-.23}
];
export const walkPlaces=[...places,...valleys];

// 预先在世界坐标中求出两段镜头的行走中心线，给脚步和登山杖留出净空。
// 近景的散布与从哪个入口走来无关。这里只筛选模拟道具，不改动地形、水面或玩家的运动方向。
export function valleyClearance(nodes:Vector3[]){
 const axes=valleys.map(({node,east,south,bearing,length,drift})=>{
  const s=Math.sin(bearing*angle),c=Math.cos(bearing*angle);
  const dx=length*(s+c*drift),dz=length*(-c+s*drift);
  return {x:nodes[node].x*1000+east,z:nodes[node].z*1000+south,dx,dz,length2:dx*dx+dz*dz};
 });
 return (x:number,z:number,radius:number)=>{
  for(const a of axes){
   const u=x*1000-a.x,v=z*1000-a.z;
   if(Math.abs(u)>50||Math.abs(v)>50)continue;
   const t=clamp((u*a.dx+v*a.dz)/a.length2);
   if((u-t*a.dx)**2+(v-t*a.dz)**2<(radius+.67)**2||u*u+v*v<(radius+1.3)**2)return true;
  }
  return false;
 };
}
export const eyeLevel=1.65;
export class Clearing {
 readonly index:number;
 get valley(){return this.index>=places.length;}
 get chapter(){return this.valley?3:this.index;}
 readonly place:typeof places[number];
 readonly center:Vector3;
 readonly field:Relief;
 readonly x:number;
 readonly z:number;
 readonly heading:number;
 readonly ledge:boolean;
 readonly landing:boolean;
 constructor(index:number,journey:Journey,field:Relief,spot?:{x:number,z:number,heading:number,landing?:boolean}){
  this.index=index;
  this.field=field;
  this.place=walkPlaces[index];
  const {bearing,east,south}=this.place;
  // 飞行的起落点共享近景材质，但不能挪动原有步道或给山坡添加人工平台。
  this.ledge=!!spot;
  this.landing=!!spot?.landing;
  const origin=this.valley?riverPoint(field,valleys[index-places.length].node):journey.at(journey.scenes[index].t);
  this.center=spot?new Vector3(spot.x,0,spot.z):origin.add(new Vector3(east*.001,0,south*.001));
  this.center.y=field.height(this.center.x,this.center.z);
  this.heading=spot?.heading??bearing*angle;
  this.x=Math.sin(this.heading);this.z=-Math.cos(this.heading);
 }
 // 只让脚下的草丛与落脚空间弯曲，绝不以这条局部曲线插值或更改高程网格。
 bend(d:number){
  if(this.valley)return valleys[this.index-places.length].drift*d;
  const k=this.index*2.1;
  return .74*Math.sin(d*.32+k)+1.24*Math.sin(d*.156-k)+.19*Math.sin(d*.69-k);
 }
 ground(d:number,side=this.bend(d)){
  const x=this.center.x+(this.x*d-this.z*side)*.001;
  const z=this.center.z+(this.z*d+this.x*side)*.001;
  return new Vector3(x,this.field.height(x,z),z);
 }
 grade(d:number){
  return (this.ground(d+1).y-this.ground(d-1).y)*500;
 }
}

export class Walker {
 path:Clearing;
 distance=0;
 velocity=0;
 steps=0;
 look=0;
 tilt=0;
 private point?:Vector3;
 private weight=0;
 third=true;
 lamp=false;
 range=5.25;
 facing:number;
 grade=0;
 edge=false;
 travelled=0;
 ascent=0;
 strideLength=.71;
 get phase(){return this.cadence*Math.PI;}
 get effort(){return this.weight;}
 private cadence=0;
 private readonly river?:Course;
 get immersion(){return clamp(((this.river?.depth(this.foot)??0)-.016)/.415);}
 constructor(path:Clearing,river?:Course){
  this.river=river;
  this.path=path;
  this.facing=path.heading;
 }
 stop(){
  this.velocity=0;this.weight=0;this.grade=0;
 }
 // 从导览接管时只取一次脚下位置。之后位移在水平世界坐标中积分，摆头、摆臂均不再改变脚下坐标。
 get foot(){return this.point??this.path.ground(this.distance);}
 free(){
  if(!this.point)this.point=this.path.ground(this.distance);
  return this.point;
 }
 wander(seconds:number,forward:number,right:number,brisk=false,obstacles?:Obstacles){
  const p=this.free(),field=this.path.field;
  const dt=clamp(seconds,0,.1),mag=Math.hypot(forward,right);
  if(!dt)return false;
  const yaw=this.path.heading+this.look;
  const target=mag?yaw+Math.atan2(right,forward):this.facing;
  // W 始终沿镜头水平投影走，角色朝向单独跟随位移，人物调头的惯性不会拖歪轨迹。
  const delta=target-this.facing;
  this.facing+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*15));
  const vx=Math.sin(target),vz=-Math.cos(target);
  const grade=(field.height(p.x+.00075*vx,p.z+.00075*vz)-p.y)/.00075;
  this.grade=mix(this.grade,mag?grade:0,1-Math.exp(-dt*7));
  // 河水越深步幅越小，高速前进也会逐渐收速；河沿从不设不可穿越的边界。
  const wet=this.immersion;
  const speed=mix(brisk?5.25:1.68,brisk?1.96:.98,wet)/(1+Math.max(0,grade)*1.55+Math.abs(grade)*.68);
  this.velocity=mix(this.velocity,mag?speed:0,1-Math.exp(-dt*(mag?10:16)));
  if(!mag&&this.velocity<.022)this.velocity=0;
  const length=this.velocity*dt/Math.hypot(1,grade);
  const n=Math.max(1,Math.ceil(length/.14)),dx=vx*length/n,dz=vz*length/n;
  const x=p.x,y=p.y,z=p.z;
  this.edge=false;
  for(let i=0;i<n&&length;i++){
   p.x+=dx*.001;p.z+=dz*.001;
   obstacles?.slide(p,dx,dz);
   // 只在真实数据边缘留出镜头转身的余量。不能让 height 的边界钳制制造无限延伸的平地。
   const px=clamp(p.x,field.x[0]+.002,field.x.at(-1)!-.002);
   const pz=clamp(p.z,field.z[0]+.002,field.z.at(-1)!-.002);
   this.edge=this.edge||px!==p.x||pz!==p.z;
   p.set(px,field.height(px,pz),pz);
  }
  const step=Math.hypot(p.x-x,p.z-z,p.y-y)*1000;
  this.travelled+=step;this.ascent+=Math.max(0,p.y-y)*1000;
  this.weight=mix(this.weight,Math.min(1,step/dt),1-Math.exp(-dt*15));
  if(this.weight<.005)this.weight=0;
  this.strideLength=.735+.31*clamp((this.velocity-1.8)/3.3)-.24*clamp(Math.abs(grade))-.128*wet;
  this.cadence+=step/this.strideLength;
  const count=Math.floor(this.cadence+.5);
  const contact=count!==this.steps;
  this.steps=count;
  return contact;
 }
 // 运动积分以秒为单位。步频由实际走过的距离决定，爬坡与石海缩小步幅，
 // 无论刷新率和播放速度如何，声音和视点都由同一次着地触发。
 tick(seconds:number,direction:number,brisk=false){
  const dt=clamp(seconds,0,.08),slope=this.path.grade(this.distance)*direction;
  const stone=this.path.place.stone;
  const speed=(brisk?1.94:1.32)*(1-stone*.21)*(1-.27*this.immersion)/(1+Math.max(0,slope)*2.8+Math.abs(slope)*.66);
  this.velocity=mix(this.velocity,direction*speed,1-Math.exp(-dt*(direction?6:14)));
  if(!direction&&Math.abs(this.velocity)<.016)this.velocity=0;
  const was=this.distance;
  const curve=(this.path.bend(was+.1)-this.path.bend(was-.1))*5;
  this.distance=clamp(was+this.velocity*dt/Math.hypot(1,curve,slope),0,this.path.place.length);
  const length=Math.abs(this.distance-was)*Math.hypot(1,curve,slope);
  this.travelled+=length;this.ascent+=Math.max(0,slope*(this.distance-was)*direction);
  this.grade=slope;
  this.facing=this.path.heading+Math.atan2(curve,1);
  this.weight=this.velocity===0?0:mix(this.weight,Math.min(1,length/Math.max(.001,dt)),1-Math.exp(-dt*12));
  this.cadence+=length/(.715-.095*stone-.22*Math.min(.45,Math.abs(slope)));
  const count=Math.floor(this.cadence+.57);
  const contact=count!==this.steps;
  this.steps=count;
  return contact;
 }
 pose(steady:boolean){
  const p=this.path,d=this.distance;
  const phase=this.cadence*Math.PI,w=steady?0:this.weight;
  const sway=.026*w*Math.sin(phase);
  const foot=this.point??p.ground(d,p.bend(d)+sway);
  const height=eyeLevel-w*(.023*Math.cos(2*phase+.43*Math.PI)+.005*Math.cos(phase));
  const position=foot.clone();position.y+=height*.001;
  const yaw=p.heading+this.look+(steady||this.point?0:.44*Math.atan2(p.bend(d+5)-p.bend(d-1),6)+.003*w*Math.sin(phase));
  if(this.point){position.x+=sway*.001*Math.cos(yaw);position.z+=sway*.001*Math.sin(yaw);}
  const slope=this.point?0:(p.ground(d+5).y-p.ground(d-2).y)*1000/7;
  const pitch=clamp(-.142+this.tilt+Math.atan(slope)*.62+.002*w*Math.sin(phase*2),-1.46,1.28);
  return {position,yaw,pitch,roll:.004*w*Math.cos(phase),foot,stride:this.weight*Math.sin(phase)};
 }
}

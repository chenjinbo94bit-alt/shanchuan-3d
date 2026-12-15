import type {Vector3} from 'three';
import type {Obstacles} from './habitat.ts';
import type {Course} from './course.ts';
import {clamp,ease} from './relief.ts';
import type {Clearing} from './walk.ts';

// 入口附近的觅食地相对各自的画面布置。距离、横向偏移和绕行半径都用米，不能当作动物观测坐标。
export type Pasture={d:number,side:number,radius:number,size:number,angle:number,delay:number};
export const pastures:Pasture[][]=[
 [
  {d:13.7,side:4.05,radius:1.46,size:1.03,angle:2.77,delay:0},
  {d:18.9,side:8.02,radius:1.17,size:.69,angle:2.85,delay:6.2},
  {d:22.6,side:-5.5,radius:1.66,size:.95,angle:5.4,delay:10.5}
 ],
 [{d:16,side:-5.9,radius:1.5,size:.94,angle:.62,delay:3}],
 [
  {d:16.4,side:2.45,radius:1.28,size:.98,angle:2.65,delay:5.3},
  {d:22.7,side:-5.9,radius:1.41,size:.79,angle:.35,delay:9.2}
 ],
 [],[],
 [
  {d:27.2,side:-13.9,radius:1.12,size:1.01,angle:4.65,delay:2.5},
  {d:32.6,side:-11.5,radius:1.03,size:.76,angle:2.36,delay:7.8}
 ],
 [{d:18.6,side:10.63,radius:1.13,size:.97,angle:.31,delay:3.2}]
];

// 世界格子里筛选坡度温和、远离河心的觅食空地。固定种子只影响动物的布景，
// 玩家改变朝向不会移动栖息地；区域更新后从不同方向走回仍会遇到同一组动物。
export class PastureRange{
 private areas:{x:number,z:number,herd:Pasture[]}[]=[];
 private reserved:{x:number,z:number,r:number}[]=[];
 private col=Infinity;
 private row=Infinity;
 private site?:Clearing;
 private active?:{x:number,z:number,herd:Pasture[]};
 herd:Pasture[]=[];
 update(path:Clearing,eye:Vector3,river:Course){
  const stride=.158;
  const i=Math.floor(eye.x/stride),j=Math.floor(eye.z/stride);
  if(this.site!==path||this.col!==i||this.row!==j){
   this.col=i;this.row=j;
   if(this.site!==path)this.active=undefined;
   this.site=path;this.areas=[];this.reserved=[];
   const add=(x:number,z:number,herd:Pasture[])=>{
    // 跨格子时保留当前个体的步态和避让状态。只淘汰已离开周边九格的区域。
    this.areas.push(this.active?.x===x&&this.active.z===z?this.active:{x,z,herd});
    for(const a of herd){
     const p=path.ground(a.d,a.side);
     this.reserved.push({x:p.x,z:p.z,r:a.radius+1.27*a.size});
    }
   };
   const origin=path.center;
   if(pastures[path.index].length)add(origin.x,origin.z,pastures[path.index]);
   for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    let seed=Math.imul(u,612437)^Math.imul(v,93763)^0xac419c35;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    if(rand()<.49)continue;
    const x=(u+.38+.24*rand())*stride,z=(v+.38+.24*rand())*stride;
    const h=path.field.height(x,z),dx=(x-origin.x)*1000,dz=(z-origin.z)*1000;
    if(Math.hypot(dx,dz)<142||h<1.98||h>3.54||(river.near(x,z)?.distance??Infinity)<15)continue;
    const slope=Math.hypot(path.field.height(x+.003,z)-h,path.field.height(x,z+.003)-h)/.003;
    if(slope>.46)continue;
    const d=dx*path.x+dz*path.z,side=dz*path.x-dx*path.z;
    const herd=[{d,side,radius:1.38,size:.91+.14*rand(),angle:rand()*6.28-path.heading,delay:rand()*8}];
    if(rand()<.54)herd.push({d:d+4.32,side:side-3.4,radius:1.04,size:.7,angle:rand()*6.28-path.heading,delay:rand()*8});
    add(x,z,herd);
   }
  }
  // 短暂跨过两处的等距线不会闪换动物。入口的活动范围比野外稍大，覆盖导览全程。
  const distance=(a:{x:number,z:number})=>(a.x-eye.x)**2+(a.z-eye.z)**2;
  if(!this.active||distance(this.active)>.092**2){
   let best=.082**2;
   this.active=undefined;
   for(const a of this.areas)if(distance(a)<best){best=distance(a);this.active=a;}
  }
  this.herd=this.active?.herd??[];
 }
 occupied(x:number,z:number,r:number){
  return this.reserved.some(p=>((p.x-x)*1000)**2+((p.z-z)*1000)**2<(p.r+r)**2);
 }
}

export function grazingSpot(path:Clearing,d:number,side:number,r:number){
 return !path.ledge&&pastures[path.index].some(a=>Math.hypot(a.d-d,a.side-side)<a.radius+1.37*a.size+r*1.65);
}

// 觅食、抬头、移步交替出现。每段路以完整步态结束，停下时四只蹄都要着地。
export function grazingPose(path:Clearing,a:Pasture,seconds:number){
 // 时间余量从同一个整数周期推导。浮点取余在 36.3 秒等边界可能多出一整段位移。
 const period=12.1+a.delay*.23,t=seconds+a.delay,cycles=Math.floor(t/period),local=t-cycles*period;
 const turn=ease(clamp((local-period+5.4)/5.4));
 const gait=4*(cycles+turn);
 const angle=a.angle+gait*Math.PI/8;
 const yaw=path.heading+angle;
 const d=a.d+a.radius*Math.cos(angle),side=a.side+a.radius*Math.sin(angle);
 const feeding=ease(clamp((local-.6)/1.4))*ease(clamp((period-4.3-local)/1.1));
 return poseAt(path,path.ground(d,side),yaw,.001*a.size,gait,feeding,t);
}
function poseAt(path:Clearing,center:Vector3,yaw:number,unit:number,gait:number,feeding:number,t:number){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const ground=(x:number,z:number)=>(path.field.height(center.x+(c*x-s*z)*unit,center.z+(s*x+c*z)*unit)-center.y)/unit;
 const slope=ground(.5,0)-ground(-.5,0),across=ground(0,.5)-ground(0,-.5);
 return {center,yaw,unit,ground,slope,across,gait,feeding,cycle:t};
}

export type GrazingPose=ReturnType<typeof grazingPose>;
// 蹄子支撑时取该步的固定世界位置，转弯内侧的步幅自然比外侧短。
// 只有摆动期跨到下一个落点，沿途重新读取真实三角面的高度，避免内插斜坡时悬空。
export function hoof(p:GrazingPose,radius:number,index:number){
 const front=index<2,side=index%2?1:-1;
 const hip=front?.44:-.485,width=.197*side;
 const offset=[.5,0,.25,.75][index];
 const phase=p.gait+offset,fraction=phase-Math.floor(phase);
 const swing=clamp((fraction-.75)*4);
 const delta=(ease(swing)-fraction+.375)*Math.PI/8;
 const c=Math.cos(delta),s=Math.sin(delta);
 const x=hip*c+(radius-width)*s,z=radius*(1-c)+width*c+hip*s;
 const lift=.093*Math.sin(Math.PI*swing);
 return {hip,width,x,z,y:p.ground(x,z)+lift,lift};
}

// 以徒步者的脚下位置触发警觉。相机臂、摄影长焦、停帧和反复重绘不能改变动物的世界位置。
// 干扰前沿原草场觅食，干扰后独立积分转身和步长。避让距离留有回差，防止在临界点来回掉头。
export class Encounter{
 private site?:Clearing;
 private pose?:GrazingPose;
 private spot?:Pasture;
 private last=0;
 private escaping=false;
 private retreat=0;
 private targets=new Map<number,{x:number,z:number,phase:number}>();
 sample(path:Clearing,spot:Pasture,time:number,visitor:Vector3,obstacles?:Obstacles){
  if(this.site!==path||this.spot!==spot||time<this.last){
   this.site=path;this.spot=spot;this.pose=undefined;this.escaping=false;this.retreat=0;
   this.last=time;this.targets.clear();
  }
  const dt=clamp(time-this.last,0,.1);
  this.last=time;
  const p=this.pose??grazingPose(path,spot,time);
  const dx=p.center.x-visitor.x,dz=p.center.z-visitor.z;
  const distance=Math.hypot(dx,dz)*1000;
  const watch=1-ease(clamp((distance-4.9)/3.7));
  if(distance<4.9)this.escaping=true;
  if(distance>7.2)this.escaping=false;
  if(!this.pose&&!this.escaping)return {p,watch};
  // 转身时先朝侧方让开；人已走远就慢慢转回觅食，不在两段动画间瞬移或闪回初始坐标。
  const target=Math.atan2(dz,dx),delta=target-p.yaw;
  const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
  const rotation=this.escaping?clamp(turn,-2.18*dt,2.18*dt):0;
  const yaw=p.yaw+rotation;
  const speed=this.escaping?(.78+1.66*clamp((5-distance)/3.5))*clamp(1.48-Math.abs(turn)*.41,.27,1):0;
  this.retreat+=(speed-this.retreat)*(1-Math.exp(-dt*7.8));
  if(this.retreat<.015)this.retreat=0;
  const step=dt*this.retreat,x=step*Math.cos(yaw),z=step*Math.sin(yaw);
  const point=p.center.clone();
  if(step>0){
   point.x+=x*.001;point.z+=z*.001;obstacles?.slide(point,x,z);
   point.y=path.field.height(point.x,point.z);
  }
  const gait=p.gait+(step+.4*Math.abs(rotation))/(.71*spot.size);
  const feed=!this.escaping&&this.retreat<.1?(1-watch)*(.53+.47*Math.sin(time*.83+spot.delay)):0;
  this.pose=poseAt(path,point,yaw,p.unit,gait,feed,time+spot.delay);
  return {p:this.pose,watch};
 }
 planted(p:GrazingPose,radius:number,index:number){
  if(!this.pose)return hoof(p,radius,index);
  const hip=index<2?.44:-.485,width=index%2?.197:-.197;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),u=p.unit;
  const step=p.gait+[.5,0,.25,.75][index],phase=step-Math.floor(step);
  const leg=this.targets.get(index);
  const landing=(lead:number)=>({x:p.center.x+((hip+lead)*c-width*s)*u,z:p.center.z+((hip+lead)*s+width*c)*u,phase});
  // 把支撑蹄锁在世界坐标；只在摆动或紧急转身过度拉伸时换落点，并始终向同一 DEM 采高。
  const swing=clamp((phase-.59)/.41);
  const next=landing(.207),rest=landing(0);
  if(!leg||phase<leg.phase||Math.hypot(leg.x-rest.x,leg.z-rest.z)>.52*u||this.retreat===0)
   this.targets.set(index,this.retreat?next:rest);
  const anchor=this.targets.get(index)!;
  anchor.phase=phase;
  const t=ease(swing);
  const ox=(anchor.x+(next.x-anchor.x)*t-p.center.x)/u,oz=(anchor.z+(next.z-anchor.z)*t-p.center.z)/u;
  const lift=this.retreat?.107*Math.sin(swing*Math.PI):0;
  const x=ox*c+oz*s,z=-ox*s+oz*c;
  return {hip,width,x,z,y:p.ground(x,z)+lift,lift};
 }
}

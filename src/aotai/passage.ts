import type {Vector3} from 'three';
import {clamp,ease,mix,type Relief} from './relief.ts';
import type {Course} from './course.ts';
import type {Sky} from './weather.ts';

// 各段仅描述虚拟旅程的光线和落脚舞台。分段之间有实际里程差，单独做一次可跳过的飞越，
// 不把镜头路程、候场时间和玩家真正走出的距离合并计算。
export const chapters:{place:number,title:string,from:number,to:number,sky:Sky}[]=[
 {place:0,title:'日出草甸',from:6.06,to:7.35,sky:'clear'},
 {place:1,title:'风过山脊',from:8.1,to:9.45,sky:'cloud'},
 {place:2,title:'云隙',from:10.05,to:11.36,sky:'mist'},
 {place:5,title:'林间午光',from:11.9,to:13.52,sky:'clear'},
 {place:6,title:'溪石听水',from:14.2,to:15.7,sky:'clear'},
 {place:3,title:'石海落日',from:17.18,to:18.12,sky:'clear'},
 {place:4,title:'星河之下',from:18.78,to:22.36,sky:'clear'}
];

export class Crossing{
 readonly from:Vector3;
 readonly to:Vector3;
 readonly direction:number;
 readonly height:number;
 readonly duration:number;
 readonly valley?:{stream:Course,start:number,end:number};
 progress=0;
 constructor(field:Relief,from:Vector3,to:Vector3,river?:Course){
  this.from=from.clone();this.to=to.clone();
  const dx=to.x-from.x,dz=to.z-from.z;
  this.direction=Math.atan2(dx,-dz);
  const range=Math.hypot(dx,dz);
  const start=river?.near(from.x,from.z),end=river?.near(to.x,to.z);
  if(river&&start&&end&&end.along-start.along>500&&Math.max(start.distance,end.distance)<26){
   this.valley={stream:river,start:start.along,end:end.along};
   this.duration=9;this.height=.062;return;
  }
  this.duration=clamp(3.2+range*.31,4,7.5);
  // 横越真实谷脊之前采一遍视线路径，选择能越过最高遮挡的弧顶；
  // 最后一层逐帧安全余量应对折面边缘与数据抽稀。
  let top=.55+range*.093;
  const n=Math.ceil(range/.025);
  for(let i=1;i<n;i++){
   const t=i/n,h=field.height(from.x+dx*t,from.z+dz*t);
   top=Math.max(top,(h-mix(from.y,to.y,t))/Math.sin(Math.PI*t)+.12);
  }
  this.height=Math.min(top,3.5);
 }
 camera(field:Relief){
  const t=ease(this.progress),p=this.from.clone().lerp(this.to,t);
  if(this.valley){
   // 林下与石滩之间有可追溯的同一段溪流。提前观察下游弯道，滤掉单个 DEM 网格造成的折角。
   const {stream,start,end}=this.valley;
   const at=mix(start,end,t),crest=Math.sin(Math.PI*t);
   const smooth=(d:number)=>{
    const q=stream.at(d).multiplyScalar(4);
    for(const s of [-1,1])q.addScaledVector(stream.at(d+s*46),2).add(stream.at(d+s*94));
    return q.multiplyScalar(.1);
   };
   const trace=smooth(at);
   p.lerp(trace,ease(clamp(crest*3.1)));
   p.y=Math.max(trace.y+this.height*crest,field.height(p.x,p.z))+.032;
   const next=smooth(at+128),last=smooth(at-74);
   return {p,yaw:Math.atan2(next.x-last.x,last.z-next.z),pitch:-.342-.18*crest-.07*t};
  }
  p.y=Math.max(field.height(p.x,p.z),p.y+Math.sin(Math.PI*t)*this.height)+.025;
  return {p,yaw:this.direction,pitch:-.224-.25*Math.sin(Math.PI*t)-.31*t*t};
 }
}

export class Passage{
 index=0;
 paused=false;
 complete=false;
 walked=0;
 ascent=0;
 crossing?:Crossing;
 get chapter(){return chapters[this.index];}
 get next(){return chapters[this.index+1];}
 hour(progress:number){
  if(this.crossing&&this.next)return mix(this.chapter.to,this.next.from,ease(this.crossing.progress));
  return mix(this.chapter.from,this.chapter.to,clamp(progress));
 }
}

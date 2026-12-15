import {Vector3} from 'three';
import {clamp,ease,mix,type Relief} from './relief.ts';
import channel from './stream-data.json' with {type:'json'};

export const streamId=channel.hydroRiversId;
export function riverPoint(field:Relief,index:number){
 const [i,j]=channel.vertices[index];
 const {x,z}=field.fromRaster(i,j);
 return new Vector3(x,field.height(x,z),z);
}

export type Bank={x:number,z:number,distance:number,along:number,direction:number,side:number};

// 水面、岸石、林木留空和环境声共用这一条折线。水平距离按米计算，返回的世界坐标仍以千米计。
// 网格间距约 32 米，横断面的宽度、微小波纹和石滩都是画面模拟，不更改原始高程。
export class Course{
 readonly nodes:Vector3[];
 readonly length=[0];
 private readonly bins=new Map<number,number[]>();
 private readonly low:number;
 private readonly high:number;
 private readonly field:Relief;
 constructor(field:Relief){
  this.field=field;
  this.nodes=channel.vertices.map((_,i)=>riverPoint(field,i));
  this.low=Math.min(...this.nodes.map(p=>p.x))-.12;
  this.high=Math.max(...this.nodes.map(p=>p.x))+.12;
  for(let i=1;i<this.nodes.length;i++){
   const a=this.nodes[i-1],b=this.nodes[i];
   this.length.push(this.length[i-1]+Math.hypot(a.x-b.x,a.z-b.z)*1000);
   const lo=Math.floor(Math.min(a.z,b.z)*25),hi=Math.floor(Math.max(a.z,b.z)*25);
   for(let j=lo-3;j<=hi+3;j++){
    const items=this.bins.get(j);
    if(items)items.push(i-1);else this.bins.set(j,[i-1]);
   }
  }
 }
 // 脚步、涉水音效与水面网格共用一份横断面。弯道处按最近河段估计水深，仅用于游戏。
 depth(p:Vector3,point=this.near(p.x,p.z)){
  if(!point||point.distance>7)return 0;
  const {along,side,x,z}=point;
  const width=this.width(along,side);
  if(point.distance>=width)return 0;
  return Math.max(0,this.section(along,point.distance/width,(p.y-this.field.height(x,z))*1000));
 }
 private taper(d:number){return clamp(Math.min(d,this.length.at(-1)!-d)/35);}
 width(d:number,side:number){return bankWidth(d,side)*(.25+.75*this.taper(d));}
 section(d:number,fraction:number,rise:number){
  const stage=(.495+.046*Math.sin(d*.17)+.032*Math.sin(d*.75))*this.taper(d);
  const edge=ease(clamp((Math.abs(fraction)-.57)/.43));
  return mix(clamp(stage-rise,.075,stage+.04),-.08,edge);
 }
 // 距离沿水平折线累计。沿河运镜只对相机轨迹做窗口平均，水面始终取原始节点。
 at(d:number){
  d=clamp(d,0,this.length.at(-1)!);
  let i=1;
  while(this.length[i]<d)i++;
  const a=this.length[i-1],b=this.length[i];
  return this.nodes[i-1].clone().lerp(this.nodes[i],(d-a)/(b-a));
 }
 near(x:number,z:number):Bank|undefined{
  if(x<this.low||x>this.high)return;
  const options=this.bins.get(Math.floor(z*25));
  if(!options)return;
  let best=.12**2,index=-1,t=0,bx=0,bz=0;
  for(const i of options){
   const a=this.nodes[i],b=this.nodes[i+1],dx=b.x-a.x,dz=b.z-a.z;
   const f=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
   const xx=a.x+dx*f,zz=a.z+dz*f,dist=(x-xx)**2+(z-zz)**2;
   if(dist<best){index=i;best=dist;t=f;bx=xx;bz=zz;}
  }
  if(index<0)return;
  const a=this.nodes[index],b=this.nodes[index+1];
  return {x:bx,z:bz,distance:Math.sqrt(best)*1000,along:mix(this.length[index],this.length[index+1],t),
   direction:Math.atan2(b.x-a.x,a.z-b.z),side:Math.sign((b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x))};
 }
}

export function bankWidth(d:number,side:number){
 return 4.56+.72*Math.sin(d*.083+side*2)+.51*Math.sin(.321*d+side)+.31*Math.sin(d*.807+side*3.78);
}

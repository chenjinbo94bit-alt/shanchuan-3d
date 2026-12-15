import {Vector3,type PerspectiveCamera} from 'three';
import {clamp,ease} from './relief.ts';
import type {Obstacles} from './habitat.ts';
import type {Walker} from './walk.ts';

export class WalkCamera{
 private reach=0;
 private subject?:Walker;
 private aim=new Vector3();
 private end=new Vector3();
 private drop=0;
 private side=.183;
 private ahead=new Vector3();
 private aheadEnd=new Vector3();
 frame(cam:PerspectiveCamera,walker:Walker,steady:boolean,dt:number,obstacles?:Obstacles){
  const {position,foot,yaw,pitch,roll}=walker.pose(steady);
  cam.clearViewOffset();
  cam.near=walker.third?.00024:.000069;
  cam.fov=walker.third?49:62;
  cam.updateProjectionMatrix();
  if(!walker.third){
   this.subject=undefined;
   cam.position.copy(position);
   cam.rotation.set(pitch,-yaw,roll,'YXZ');cam.updateMatrixWorld();
   return false;
  }
  const field=walker.path.field,r=walker.range*.001;
  const fx=Math.sin(yaw),fz=-Math.cos(yaw);
  // 跟随臂以肩高为原点，轻微偏到右侧给远景留出视线。通过抬高瞄点让脚步也落在画幅里。
  const aim=this.aim.copy(foot);
  aim.y+=.00118;
  // 下陡坡时背后是高处。沿身后的坡面转动俯仰，优先抬高机位保留完整背影。
  // 手动抬头看天空时交还俯仰，水平方向始终和 W 使用同一角度。
  const newView=this.subject!==walker;
  const span=Math.min(r,.0047);
  const floor=field.height(aim.x-fx*span,aim.z-fz*span);
  const slope=Math.atan2(floor+.00039-aim.y,span);
  const target=clamp(pitch+slope-.021,0,.83)*(1-ease(clamp((pitch+.06)/.23)));
  if(newView||steady)this.drop=target;
  else this.drop+=(target-this.drop)*(1-Math.exp(-dt*(target>this.drop?13:5)));
  const angle=clamp(pitch-this.drop,-1.46,1.28),cp=Math.cos(angle),sp=Math.sin(angle);
  // 近处树干挡住一侧时先尝试居中或换肩。代价同时约束偏移量和切换幅度，
  // 仅当前机位确实受阻才试探其他方向，转回无遮挡区域后缓慢放回默认肩位。
  const boom=(side:number)=>{
   this.end.set(aim.x+r*(-fx*cp-fz*side),aim.y-r*sp+r*.049,aim.z+r*(-fz*cp+fx*side));
   return obstacles?.clearance(aim,this.end)??1;
  };
  if(newView)this.side=.183;
  const lead=clamp(Math.abs(walker.velocity)*.29,0,1.25)*.001;
  const ax=Math.sin(walker.facing)*lead,az=-Math.cos(walker.facing)*lead;
  this.ahead.set(aim.x+ax,aim.y,aim.z+az);
  this.ahead.y=field.height(this.ahead.x,this.ahead.z)+.00118;
  const score=(side:number)=>{
   const now=boom(side);
   let future=now;
   // 快走时略早移动肩位。预测段只负责偏好，不直接缩短镜头，避免尚未走到树下就忽然拉近。
   if(lead>.00018&&obstacles){
    this.aheadEnd.copy(this.end).sub(aim).add(this.ahead);
    future=obstacles.clearance(this.ahead,this.aheadEnd);
   }
   return now*.73+future*.27-.29*Math.abs(side-.183)-.33*Math.abs(side-this.side);
  };
  let shoulder=.183,best=score(shoulder);
  if(best<.962&&obstacles){
   for(const candidate of [this.side,.088,0,.282,-.12,.35,-.25,-.45,.45]){
    const value=score(candidate);
    if(value>best+.027){shoulder=candidate;best=value;}
   }
  }
  const free=boom(shoulder);
  this.side+=(shoulder-this.side)*(newView?1:1-Math.exp(-dt*(shoulder===.183?5.3:15)));
  let t=boom(this.side);
  if(t<.58&&free>t+.11){
   // 很近的柱状物可能在两次积分间突然切入视线。只跨过刚好可见的侧向边缘，
   // 第二棵树可能约束远端。以当下最佳的可用距离为界，在两棵树之间也能先侧移再收臂。
   let lo=this.side,hi=shoulder;
   const minimum=Math.min(.68,free-.025);
   for(let j=0;j<5;j++){
    const mid=(lo+hi)*.5;
    if(boom(mid)>minimum)hi=mid;else lo=mid;
   }
   this.side=hi;t=boom(hi);
  }
  const dx=this.end.x-aim.x,dy=this.end.y-aim.y,dz=this.end.z-aim.z;
  // 从人物向后逐点检查视线；接近山壁时立即收臂，离开后缓慢复原，避免贴坡切换抖动。
  const n=Math.ceil(r/.00019);
  for(let i=1;i<=n&&i/n<=t;i++){
   const s=i/n,x=aim.x+s*dx,z=aim.z+s*dz;
   if(x<field.x[0]||x>field.x.at(-1)!||z<field.z[0]||z>field.z.at(-1)!||
     field.height(x,z)+.00027>aim.y+s*dy){
    t=(i-1)/n;break;
   }
  }
  const max=r*t;
  if(newView||this.reach>=max||steady)this.reach=max;
  else this.reach+=(max-this.reach)*(1-Math.exp(-dt*8));
  this.subject=walker;
  const visible=this.reach>.00098;
  if(visible)cam.position.lerpVectors(aim,this.end,this.reach/r);
  else cam.position.copy(position);
  cam.rotation.set(visible?angle:pitch,-yaw,0,'YXZ');cam.updateMatrixWorld();
  return visible;
 }
}

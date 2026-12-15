import {Vector3} from 'three';

export type Obstacle={x:number,z:number,r:number,base:number,top:number};

// 场景以千米计，碰撞半径以米计。障碍只来自实际绘制的树干和大块岩石。
// 每次更新近景才重建索引，人在原地转头时只需检查脚边几个格子。
export class Obstacles {
 private cells=new Map<number,Obstacle[]>();
 private key(x:number,z:number){return Math.floor(x/.006)*65536+Math.floor(z/.006);}
 clear(){this.cells.clear();}
 add(o:Obstacle){
  const k=this.key(o.x,o.z);
  const list=this.cells.get(k);
  if(list)list.push(o);else this.cells.set(k,[o]);
 }
 // 大块道具落位之前先检查邻居。两个碰撞圆之间预留人物直径和至少两次积分步长，
 // 让持续前进时的切线绕行有出口，避免先投影到一块岩面再被另一块推回原点。
 place(o:Obstacle){
  const k=this.key(o.x,o.z);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const list=this.cells.get(k+a*65536+b);
   if(!list)continue;
   for(const other of list){
    const dx=(other.x-o.x)*1000,dz=(other.z-o.z)*1000;
    if(dx*dx+dz*dz<(o.r+other.r+.85)**2)return false;
   }
  }
  this.add(o);
  return true;
 }
 // 每步最多 14 厘米。把插入圆内的分量推回切面，保留切向速度；
 // 正对岩石时给一个极小的绕行偏置，避免持续按 W 原地打滑。
 slide(p:Vector3,dx:number,dz:number){
  const k=this.key(p.x,p.z);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const list=this.cells.get(k+a*65536+b);
   if(!list)continue;
   for(const o of list){
    const r=o.r+.24;
    let x=(p.x-o.x)*1000,z=(p.z-o.z)*1000;
    if(x*x+z*z>=r*r)continue;
    const cross=z*dx-x*dz;
    const slip=Math.hypot(dx,dz)*.26*(cross<0?-1:1)/r;
    const ox=x;x+=slip*z;z-=slip*ox;
    const f=r/Math.hypot(x||.00001,z);
    p.x=o.x+(x||.00001)*f*.001;p.z=o.z+z*f*.001;
   }
  }
 }
 // 沿相机臂取最近交点。只缩短视距，不把穿入地面的相机推到另一侧。
 clearance(from:Vector3,to:Vector3){
  const dx=(to.x-from.x)*1000,dz=(to.z-from.z)*1000;
  const len2=dx*dx+dz*dz,k=this.key(from.x,from.z);
  const dy=to.y-from.y;
  let limit=1;
  const n=Math.ceil((Math.sqrt(len2)+3)/6);
  for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){
   const list=this.cells.get(k+a*65536+b);
   if(!list)continue;
   for(const o of list){
    const x=(o.x-from.x)*1000,z=(o.z-from.z)*1000,r=o.r+.18;
    // 先求直线穿过水平圆盘的完整区间，再与垂直高度区间、镜头线段相交。
    // 若先把最近点限制到线段，镜头停在半块石头内时会错误地缩短或放大可用距离。
    let lo=0,hi=limit;
    if(len2<1e-12){
     if(x*x+z*z>=r*r)continue;
    }else{
     const offset=x*dz-z*dx;
     const span=r*r*len2-offset*offset;
     if(span<=0)continue;
     const mid=x*dx+z*dz,half=Math.sqrt(span);
     lo=Math.max(0,(mid-half)/len2);
     hi=Math.min(limit,(mid+half)/len2);
     if(lo>=hi)continue;
    }
    const a=o.base-.00018-from.y,b=o.top+.00018-from.y;
    if(Math.abs(dy)<1e-10){
     if(a>=0||b<=0)continue;
    }else{
     lo=Math.max(lo,(dy>0?a:b)/dy);
     hi=Math.min(hi,(dy>0?b:a)/dy);
    }
    if(lo<hi)limit=lo;
   }
  }
  return limit;
 }
}

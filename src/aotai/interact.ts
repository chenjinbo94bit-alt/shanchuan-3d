import {clamp} from './relief.ts';
import {angle,type Shot} from './journey.ts';
import {byId} from './profile.ts';

type Point={x:number,z:number};

// 鼠标、触摸和触控板最终都修改同一套相机参数。保持正仰角和有界半径，双指松开后以剩余手指的位置继续旋转。
export function controls(canvas:HTMLCanvasElement,take:()=>Shot,move:(shot:Shot,smooth?:boolean)=>void,maxRange:()=>number,walking:()=>boolean){
 const fingers=new Map<number,Point>();
 const distance=()=>{
  const [a,b]=[...fingers.values()];
  return a&&b?Math.hypot(a.x-b.x,a.z-b.z):0;
 };
 const zoom=(scale:number,smooth=false)=>{
  const shot=take();
  move({...shot,range:clamp(shot.range*scale,.46,maxRange())},smooth);
 };
 const stop=(e:Event)=>{if(e.cancelable)e.preventDefault();};
 canvas.addEventListener('contextmenu',stop);
 canvas.addEventListener('pointerdown',e=>{
  if(walking())return;
  if(e.pointerType==='mouse'&&e.button!==0&&e.button!==2)return;
  stop(e);
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,{x:e.clientX,z:e.clientY});
 });
 canvas.addEventListener('pointermove',e=>{
  const prev=fingers.get(e.pointerId);
  if(!prev||walking())return;
  const before=distance(),dx=e.clientX-prev.x,dy=e.clientY-prev.z;
  prev.x=e.clientX;prev.z=e.clientY;
  if(!dx&&!dy)return;
  if(fingers.size===1){
   const shot=take();
   move({...shot,yaw:shot.yaw-dx*.005,pitch:clamp(shot.pitch+dy*.004,6*angle,85*angle)});
  }else if(fingers.size===2&&before>8)zoom(clamp(before/Math.max(distance(),8),.75,1.33));
 });
 const release=(e:PointerEvent)=>fingers.delete(e.pointerId);
 canvas.addEventListener('pointercancel',release);
 canvas.addEventListener('pointerup',release);
 canvas.addEventListener('lostpointercapture',release);
 // Chromium 把触控板捏合发成 ctrl+wheel。监听器必须非被动且在捕获阶段同步拦截，普通滚轮仍按地图缩放。
 let inGesture=false,previousScale=1;
 const surface=byId('view');
 surface.addEventListener('wheel',e=>{
  stop(e);
  if(walking())return;
  if((inGesture||fingers.size>=2)&&(e.ctrlKey||e.metaKey))return;
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?window.innerHeight:1);
  if(pixels!==0)zoom(Math.exp(clamp(pixels*((e.ctrlKey||e.metaKey) ? .009 : .0016),-.45,.45)));
 },{passive:false,capture:true});
 // Safari 的手势为累计倍率。只处理画布内的事件，不干扰说明页里的辅助阅读。

 for(const event of ['gesturestart','gesturechange','gestureend']){
  surface.addEventListener(event,e=>{
   stop(e);
   if(walking())return;
   // 部分 WebKit 会把一次捏合同时发送为原生手势和 Ctrl 滚轮，按一次连续手势只选其中一条路径。
   inGesture=event!=='gestureend';
   const scale=(e as Event&{scale:number}).scale||1;
   if(event==='gesturechange'&&fingers.size<2)zoom(previousScale/scale);
   previousScale=event==='gestureend'?1:scale;
  },{passive:false,capture:true});
 }
 window.addEventListener('blur',()=>{inGesture=false;previousScale=1;fingers.clear();});
 byId('plus').onclick=()=>zoom(.72,true);
 byId('minus').onclick=()=>zoom(1.39,true);
 byId('north').onclick=()=>move({...take(),yaw:0},true);
}

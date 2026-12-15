import {byId as $} from './profile.ts';
import {Clearing,walkPlaces,type Walker} from './walk.ts';
import type {Course} from './course.ts';
import type {Journey} from './journey.ts';
import {clamp,ease,mix,type Relief} from './relief.ts';
import type {MountainWeather,Setting} from './weather.ts';
import {chapters,Crossing,Passage} from './passage.ts';
import {vista} from './daylight.ts';

export function guide(field:Relief,journey:Journey,weather:MountainWeather,body:()=>Walker,arrive:(i:number)=>void,
  stop:()=>void,awaken:()=>void,redraw:()=>void,notice:(message:string)=>void,river?:Course){
 let tour:Passage|undefined;
 let before:{flow:boolean,setting:Setting}|undefined;
 let directing=true,last=-1;
 const title=$('chapter-title'),panel=$('journey-bar'),launch=$('passage'),pause=$('chapter-toggle'),next=$('chapter-skip');
 const progress=$('chapter-progress'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function reflect(){
  const crossing=tour?.crossing;
  document.body.classList.toggle('guided',!!tour);
  document.body.classList.toggle('crossing',!!crossing);
  panel.hidden=!tour;
  if(!tour)return;
  pause.textContent=tour.complete?'再走一次':tour.paused?'继续':'暂停';
  next.textContent=crossing?'跳过飞越':tour.next?'下一幕':'抵达终点';
  next.hidden=tour.complete;
  title.textContent=tour.complete?'一昼夜 · 拔仙台':crossing?'飞越至 '+walkPlaces[tour.next!.place].name:
    String(tour.index+1).padStart(2,'0')+' / 07　'+tour.chapter.title;
  last=-1;redraw();
 }
 function enter(){
  if(!tour)return;
  // 大跨度空间切换时压低第一帧的亮度，背包视角与高空机位交接时减轻突跳。
  if(tour.crossing&&!reduced.matches)$('dissolve').animate([{opacity:.89},{opacity:0}],{duration:520,easing:'ease-out'});
  directing=true;
  tour.crossing=undefined;
  const ch=tour.chapter;
  weather.choose(ch.sky,true);weather.day.seek(ch.from);
  arrive(ch.place);
  reflect();
 }
 function begin(){
  stop();awaken();
  before??={flow:weather.day.flowing,setting:weather.mode};
  tour=new Passage();
  enter();notice('按空格暂停旅程，WASD 随时接管');
 }
 function arriveNext(){
  if(!tour||!tour.next)return;
  tour.walked+=body().travelled;tour.ascent+=body().ascent;
  tour.index++;enter();
 }
 function advance(skip=false){
  if(!tour)return;
  if(!tour.next){
   const w=body();
   // 直接抵达终幕只换位置，不虚增步行里程。
   w.distance=w.path.place.length;w.stop();
   weather.day.seek(tour.chapter.to);
   tour.complete=true;tour.paused=true;
   document.body.classList.remove('quiet');
   if(directing&&!reduced.matches){w.look=Math.PI-.52-w.path.heading;w.tilt=.425;}
   progress.style.transform='scaleX(1)';
   reflect();notice('已到拔仙台，可按 G 拍照或打开相册');return;
  }
  if(reduced.matches||skip||tour.crossing){arriveNext();return;}
  const destination=new Clearing(tour.next.place,journey,field);
  $('dissolve').animate([{opacity:.85},{opacity:0}],{duration:460,easing:'ease-out'});
  tour.crossing=new Crossing(field,body().foot,destination.ground(0),river);
  reflect();
 }
 // 从旅程切回自由行走，精确保留脚下坐标与当前时刻；飞越中接管则先落到下一幕的站立点。
 function release(){
  if(!tour)return;
  if(tour.crossing)arriveNext();
  const w=body(),pose=w.pose(true);
  w.free();w.stop();w.look=pose.yaw-w.path.heading;w.tilt=pose.pitch+.142;
  w.travelled+=tour.walked;w.ascent+=tour.ascent;
  tour=undefined;
  if(before){
   weather.choose(before.setting,reduced.matches);
   weather.day.setFlow(before.flow&&!reduced.matches);
   before=undefined;
  }
  reflect();redraw();
 }
 function suspend(hold:boolean){
  if(!tour||tour.complete)return;
  tour.paused=hold;reflect();
 }
 function toggle(){
  if(!tour||tour.complete){begin();return;}
  suspend(!tour.paused);
 }
 launch.onclick=begin;
 next.onclick=()=>advance(true);
 pause.onclick=toggle;
 $('chapter-exit').onclick=release;
 // 用户手选时间或天气后立即交还时钟控制，避免第二帧被旅程预设改回。
 $('nature-menu').addEventListener('click',e=>{
  if((e.target as Element).closest('#day-seek,#time-run,[data-time],[data-sky]'))release();
 },true);
 $('day-seek').addEventListener('input',release,true);
 function tick(dt:number,brisk:boolean){
  if(!tour)return false;
  const w=body();
  let contact=false,fraction=1;
  if(tour.crossing){
   const c=tour.crossing;
   if(!tour.paused)c.progress=clamp(c.progress+clamp(dt,0,.1)/c.duration);
   if(c.progress>=1){arriveNext();return false;}
  }else{
   if(!tour.paused)contact=w.tick(dt,1,brisk);
   fraction=w.distance/w.path.place.length;
   if(directing&&!reduced.matches){
    // 只有未手动转头的镜头在黄昏和夜幕自动让出天际线。自由环顾不夺回鼠标。
    const dusk=tour.chapter.place===3,night=tour.chapter.place===4;
    if(dusk||night){
     const p=vista(night?'stars':'dusk',tour.hour(fraction))!;
     const a=p.yaw-w.path.heading,k=ease(clamp((fraction-.13)/.53));
     w.look=Math.atan2(Math.sin(a),Math.cos(a))*k-(night?.44*k:0);
     w.tilt=mix(0,night?.425:.156,k);
    }
   }
   if(!tour.paused&&fraction===1){advance();return contact;}
  }
  weather.day.seek(tour.hour(fraction));
  const reached=Math.floor(1000*(tour.index+fraction)/chapters.length);
  if(last!==reached){
   progress.style.transform='scaleX('+reached/1000+')';last=reached;
  }
  return contact;
 }
 return {get state(){return tour;},suspend,toggle,release,tick,takeCamera(){directing=false;},begin};
}

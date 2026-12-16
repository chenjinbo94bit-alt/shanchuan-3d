import {fromWorld,toWorld} from './scene-geo.ts';
import {reaches,riverPath,RiverCamera,summitView,type Journey,type Viewpoint} from './passage.ts';
import type {AtlasMap} from './map.ts';

const $=(id:string)=>document.getElementById(id)!;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const min=toWorld(61,61),max=toWorld(144,-1);
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');

// 只负责相机轨迹、操作和时间，不复制地形场景。退出时由原来的地图直接接管最后的观察位。
export class Director {
 private route:Journey;
 private river?:RiverCamera;
 private peak:[number,number];
 private view:Viewpoint;
 private progress=0;
 private last=0;
 private playing=false;
 private intent=new Set<string>();
 private dirty=true;
 private abort=new AbortController();
 private scrub=$('air-scrub') as HTMLInputElement;
 private drag?:{x:number;y:number};
 private lastHud=0;
 constructor(private map:AtlasMap,route:Journey,private exit:()=>void){
  this.peak=map.style.summit;
  this.view={x:map.controls.target.x,z:map.controls.target.z,radius:clamp(map.distance(),8,115),pitch:64,yaw:map.bearing()};
  if(route==='yangtze'){
   const lines=map.style.vectors.filter(v=>v.id==='yangtze'&&v.kind==='rivers').flatMap(v=>v.points);
   this.river=new RiverCamera(riverPath(lines,import.meta.env.MODE==='pages'?'pages':'local'));
  }
  this.route=route;
  this.playing=route!=='free'&&!reduced.matches;
  this.configure();
  $('passage').hidden=false;document.body.classList.add('airborne');
  this.events();map.setFlight(time=>this.tick(time),route!=='free');
 }
 private configure(){
  const free=this.route==='free';
  $('air-free').hidden=free;$('air-timeline').hidden=free;$('air-help').hidden=!free;
  $('air-title').textContent=({free:'自由飞行',yangtze:'长江入海',everest:'俯冲珠峰'})[this.route];
  $('air-position').textContent='';
  $('air-marks').replaceChildren();
  this.scrub.value=String(this.progress*1000);
  const marks=this.route==='yangtze'?[0,2,3,6,10].map(i=>reaches[i]):
    [{t:0,label:'全国'},{t:.38,label:'青藏高原'},{t:.64,label:'喜马拉雅'},{t:1,label:'珠峰'}];
  for(const m of marks){
   const b=document.createElement('button');b.textContent=m.label;
   b.onclick=()=>this.seek(m.t);$('air-marks').append(b);
  }
  this.controls();
 }
 private controls(){
  $('air-auto').textContent=this.route==='free'?(this.playing?'停飞':'巡航'):this.playing?'暂停':this.progress>=1?'重播':'继续';
 }
 private seek(value:number){
  // 拖动进度、跳章和重播直接切镜，不沿用上一个地区的高度和速度。
  this.map.resetFlightHeight();
  // 直接点珠峰时会跳过自然飞行中逐级加载的山体，需提前准备终点网格。
  if(this.route==='everest'&&value===1)void this.map.prepareSummit();
  this.progress=value;this.playing=false;this.dirty=true;this.lastHud=0;
  this.controls();this.scrub.value=String(value*1000);
 }
 private toggle(){
  if(this.progress>=1&&this.route!=='free')this.seek(0);
  this.playing=!this.playing;this.controls();this.last=0;this.dirty=true;
 }
 private takeOver(){
  if(this.route==='free')return;
  this.playing=false;this.dirty=true;this.lastHud=0;this.last=0;
  // 接管后沿用当前机位，后续高程随用户移动，不再锁在最后一处河段。
  this.view.channel=undefined;
  this.route='free';this.configure();
 }
 private tick(time:number):Viewpoint|undefined{
  const dt=this.last?clamp((time-this.last)/1000,0,.068):0;
  this.last=time;
  if(document.hidden||(!this.playing&&!this.intent.size&&!this.dirty))return;
  this.dirty=false;
  let caption='';
  if(this.route==='free'){
   const v=this.view,held=(key:string)=>Number(this.intent.has(key));
   v.yaw+=(held('KeyA')-held('KeyD'))*dt*55;
   v.radius=clamp(v.radius*Math.exp((held('KeyE')-held('KeyQ'))*dt*.7),6,14000);
   const radians=v.yaw*Math.PI/180;
   const speed=held('KeyW')-held('KeyS')||(this.playing?1:0);
   const step=speed*dt*v.radius*((held('ShiftLeft')||held('ShiftRight')) ? .86 : .20);
   v.x=clamp(v.x-Math.sin(radians)*step,min[0],max[0]);
   v.z=clamp(v.z-Math.cos(radians)*step,min[1],max[1]);
   const [lon,lat]=fromWorld(v.x,v.z);
   caption=lon.toFixed(2)+'°E　'+Math.abs(lat).toFixed(2)+'°'+(lat<0?'S':'N');
  }else{
   if(this.playing)this.progress=Math.min(1,this.progress+dt/(this.route==='everest'?19:132));
   const next=this.route==='everest'?summitView(this.progress,this.peak):this.river!.view(this.progress);
   this.view=next;caption=next.caption;
   this.scrub.value=String(Math.round(this.progress*1000));
   if(this.progress===1&&this.playing){this.playing=false;this.controls();}
  }
  if(time-this.lastHud>105||!this.playing){
   $('air-position').textContent=caption;this.lastHud=time;
  }
  return this.view;
 }
 private events(){
  const signal=this.abort.signal,canvas=this.map.renderer.domElement;
  $('air-exit').addEventListener('click',()=>this.exit(),{signal});
  $('air-free').addEventListener('click',()=>this.takeOver(),{signal});
  $('air-auto').addEventListener('click',()=>this.toggle(),{signal});
  this.scrub.addEventListener('input',()=>this.seek(Number(this.scrub.value)/1000),{signal});
  const release=()=>{this.intent.clear();this.drag=undefined;this.playing=false;this.last=0;this.controls();};
  window.addEventListener('blur',release,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();},{signal});
  window.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='Escape'){e.preventDefault();this.exit();return;}
   if(e.code==='Space'){
    e.preventDefault();if(!e.repeat)this.toggle();return;
   }
   if(!['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code))return;
   e.preventDefault();
   if(!e.code.startsWith('Shift'))this.takeOver();
   this.intent.add(e.code);
  },{signal});
  window.addEventListener('keyup',e=>this.intent.delete(e.code),{signal});
  canvas.addEventListener('pointerdown',e=>{
   this.drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  },{signal});
  canvas.addEventListener('pointermove',e=>{
   if(!this.drag)return;
   const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;
   if(!dx&&!dy)return;
   this.takeOver();this.view.yaw-=dx*.2;this.view.pitch=clamp(this.view.pitch+dy*.17,15,this.map.polarLimit());
   this.drag={x:e.clientX,y:e.clientY};this.dirty=true;
  },{signal});
  for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,()=>{this.drag=undefined;},{signal});
  canvas.addEventListener('wheel',e=>{
   e.preventDefault();this.takeOver();
   this.view.radius=clamp(this.view.radius*Math.exp(clamp(e.deltaY*.0012,-.6,.6)),6,14000);this.dirty=true;
  },{signal,passive:false});
 }
 dispose(){
  this.abort.abort();this.map.setFlight(undefined);this.intent.clear();
  $('air-marks').replaceChildren();$('passage').hidden=true;document.body.classList.remove('airborne');
 }
}

import {Clearing,Walker,walkPlaces} from './walk.ts';
import type {Course} from './course.ts';
import type {Obstacles} from './habitat.ts';
import {angle,type Journey} from './journey.ts';
import {clamp,ease,mix,type Relief} from './relief.ts';
import {byId as $} from './profile.ts';
import {guide} from './guide.ts';
import type {MountainWeather} from './weather.ts';
import {MountainSound} from './sound.ts';

const motionKeys=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];

export function hike(canvas:HTMLCanvasElement,field:Relief,journey:Journey,redraw:()=>void,notice:(text:string)=>void,obstacles?:Obstacles,river?:Course,weather?:MountainWeather){
 const sound=new MountainSound();
 const menu=$('clearings'),current=$('location'),walk=$('walk'),audio=$('ambient'),veil=$('dissolve');
 const wind=$<HTMLInputElement>('wind');
 wind.onchange=()=>sound.setWind(wind.checked);
 sound.setWind(wind.checked);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let steady=reduced.matches,automatic=false,enabled=false,muted=false,held=false,flying=false;
 let body:Walker,edgeAlert=false;
 let third=true,range=5.25;
 let lampOverride:boolean|undefined;
 const lamp=$('headlamp');
 function headlight(){
  const on=lampOverride??((weather?.day.uniforms.solar.value.x??1)<.39&&!trip?.state?.complete);
  if(lamp.getAttribute('aria-pressed')!==String(on)){
   lamp.setAttribute('aria-pressed',String(on));
   lamp.title=(on?'关掉':'打开')+'头灯（L）';
  }
  body.lamp=on;
 }
 lamp.onclick=()=>{lampOverride=!body.lamp;headlight();redraw();};
 const camera=$('walk-camera'),distance=$('travelled'),climbed=$('climbed');
 let drag:{id:number,x:number,y:number,motion:number}|undefined;
 let glance:{yaw:number,pitch:number,toYaw:number,toPitch:number,age:number}|undefined;
 let press=0,pressedId=-1,cover=0,fade=0;
 const keys=new Set<string>();
 const heldKey=(a:string,b:string)=>keys.has(a)||keys.has(b);
 const forward=()=>held||heldKey('KeyW','ArrowUp');
 const reverse=()=>heldKey('KeyS','ArrowDown');
 const heading=()=>+keys.has('ArrowRight')-+keys.has('ArrowLeft');
 const strafe=()=>+keys.has('KeyD')-+keys.has('KeyA');
 const move=()=>reverse()?-1:automatic||forward()?1:0;
 const toggleMenu=(open:boolean)=>{
  current.setAttribute('aria-expanded',String(open));menu.hidden=!open;
 };
 function reflect(){
  const walking=!!(move()||strafe());
  camera.setAttribute('aria-pressed',String(third));
  $('camera-name').textContent=third?'第三人称':'第一人称';
  document.body.classList.toggle('moving',walking);
  walk.setAttribute('aria-pressed',String(walking));
  $('motion').textContent=walking?'停下脚步':'自动行走';
 }
 function stop(){
  glance=undefined;
  keys.clear();automatic=held=false;press=0;drag=undefined;body?.stop();
  reflect();redraw();
 }
 function awaken(){
  if(muted||!enabled)return;
  try{sound.enable(true);}catch{
   muted=true;audio.hidden=true;wind.disabled=true;notice('设备无法播放环境声，仍可继续徒步');
  }
 }
 function reset(){
  trip?.takeCamera();glance=undefined;body.look=body.facing-body.path.heading;body.tilt=0;redraw();
 }
 function observe(target:{yaw:number,pitch:number}|undefined,instant:boolean){
  // 换取景只转眼位。先站定再用最短角度转头，保留已走的里程，手动转头随时接管。
  stop();toggleMenu(false);
  const pose=body.pose(steady);
  const delta=target?target.yaw-pose.yaw:-body.look;
  const yaw=body.look+Math.atan2(Math.sin(delta),Math.cos(delta));
  const tilt=target?clamp(body.tilt+target.pitch-pose.pitch,-1.28,1.37):0;
  if(instant||steady){body.look=yaw;body.tilt=tilt;}
  else glance={yaw:body.look,pitch:body.tilt,toYaw:yaw,toPitch:tilt,age:0};
  redraw();
 }
 function location(i:number,guided=false){
  body=new Walker(new Clearing(i,journey,field),river);
  if(!guided)body.free();
  body.third=third;body.range=range;edgeAlert=false;
  $('landmark').textContent=body.path.place.name;
  Array.from(menu.children).forEach(el=>el.setAttribute('aria-current',String(String(i)===el.getAttribute('data-place'))));
  reflect();redraw();
 }
 const trip=weather?guide(field,journey,weather,()=>body,i=>location(i,true),()=>{
  stop();toggleMenu(false);clearTimeout(cover);clearTimeout(fade);cover=0;veil.classList.remove('cover');
 },awaken,redraw,notice,river):undefined;
 // 场景切换只在遮幕覆盖时换地面与相机，避免把两个不连续的山坡飞速连在一起。
 // 失焦和暂停会清掉按键状态，自动行走仅在没有被用户中断的情况下继续。
 function change(i:number){
  trip?.release();
  toggleMenu(false);drag=undefined;
  if(reduced.matches){location(i);return;}
  veil.classList.add('cover');
  clearTimeout(cover);clearTimeout(fade);
  cover=window.setTimeout(()=>{
   cover=0;location(i);
   fade=window.setTimeout(()=>veil.classList.remove('cover'),90);
  },410);
 }
 for(const i of [0,1,2,5,6,3,4]){
  const p=walkPlaces[i];
  const item=document.createElement('button');
  item.dataset.place=String(i);
  item.textContent=p.name;item.onclick=()=>{stop();change(i);};
  menu.append(item);
 }
 const toggle=()=>{
  awaken();toggleMenu(false);
  if(move()||strafe()){stop();return;}
  automatic=true;
  reflect();redraw();
 };
 // 同一个按钮既能点按自动走，也能按住寸进。释放和取消必须分开，否则触屏滑出会误触发自动播放。
 walk.onpointerdown=e=>{
  if(e.button!==0||press||cover)return;
  pressedId=e.pointerId;walk.setPointerCapture(e.pointerId);press=performance.now();
  held=true;awaken();reflect();redraw();
 };
 walk.oncontextmenu=e=>e.preventDefault();
 walk.onpointerup=e=>{
  if(!press||e.pointerId!==pressedId)return;
  const tap=performance.now()-press<265;
  press=0;held=false;
  if(tap)toggle();else{automatic=false;reflect();redraw();}
 };
 walk.onlostpointercapture=e=>{if(press&&pressedId===e.pointerId)stop();};
 walk.onclick=e=>{if(e.detail===0)toggle();};
 function setSound(){
  muted=!muted;
  if(muted)sound.enable(false);else awaken();
  audio.setAttribute('aria-pressed',String(!muted));
  const text=muted?'开启环境声':'关闭环境声';
  audio.setAttribute('aria-label',text);audio.title=text+'（M）';
 }
 audio.onclick=setSound;
 const stability=$('steady');
 const setSteady=(v:boolean)=>{
  steady=v;stability.setAttribute('aria-pressed',String(v));redraw();
 };
 stability.setAttribute('aria-pressed',String(steady));
 stability.onclick=()=>{setSteady(!steady);notice(steady?'平稳视角已开启':'已恢复自然步伐');};
 reduced.addEventListener('change',()=>setSteady(reduced.matches));
 $('ahead').onclick=reset;
 camera.onclick=()=>{third=body.third=!third;reflect();redraw();};
 const unlock=()=>{if(document.pointerLockElement===canvas)document.exitPointerLock();};
 function capture(){
  if(document.pointerLockElement===canvas){unlock();return;}
  if(!canvas.requestPointerLock){notice('此浏览器可按住鼠标左键环顾');return;}
  const request=canvas.requestPointerLock();
  request?.catch(()=>notice('鼠标锁定不可用，可按住左键环顾'));
 }
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){
   toggleMenu(false);drag=undefined;notice('移动鼠标转向　·　按 Esc 释放鼠标');
  }else if(enabled&&!flying)stop();
 });
 current.onclick=()=>{
  unlock();stop();document.body.classList.remove('quiet');
  if(trip?.state)trip.suspend(true);
  toggleMenu(!!menu.hidden);
 };
 document.addEventListener('pointerdown',e=>{
  if(!menu.hidden&&!(e.target as Element).closest('.place'))toggleMenu(false);
 });
 canvas.addEventListener('pointerdown',e=>{
  if(!enabled||flying||!menu.hidden||drag||e.button!==0||document.pointerLockElement)return;
  glance=undefined;canvas.setPointerCapture(e.pointerId);awaken();drag={id:e.pointerId,x:e.clientX,y:e.clientY,motion:0};
 });
 function turn(dx:number,dy:number,speed:number){
  trip?.takeCamera();glance=undefined;body.look+=dx*speed;
  body.tilt=clamp(body.tilt-dy*speed,-1.25,1.39);
  redraw();
 }
 canvas.addEventListener('pointermove',e=>{
  if(!enabled||drag?.id!==e.pointerId||document.pointerLockElement)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.motion+=Math.hypot(dx,dy);
  turn(dx,dy,Math.min(.006,3.38/Math.min(innerWidth,innerHeight)));
  drag.x=e.clientX;drag.y=e.clientY;
 });
 document.addEventListener('mousemove',e=>{
  if(enabled&&!flying&&document.pointerLockElement===canvas)turn(e.movementX,e.movementY,.0023);
 });
 canvas.addEventListener('wheel',e=>{
  if(!enabled||flying)return;
  e.preventDefault();
  const delta=clamp(e.deltaY*(e.deltaMode===1?18:1)*(e.ctrlKey?.009:.0012),-.82,.82);
  range=body.range=clamp(range*Math.exp(delta),2.16,10);
  if(!third&&delta>0)camera.click();
  redraw();
 },{passive:false});
 // 短按清屏，拖动转向；拖过一小段距离后再松手不改变界面。
 canvas.addEventListener('pointerup',e=>{
  if(enabled&&drag?.id===e.pointerId&&drag.motion<6&&!held)document.body.classList.toggle('quiet');
 });
 canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=undefined;});
 function key(e:KeyboardEvent){
  if(e.key==='Escape'){
   trip?.release();toggleMenu(false);document.body.classList.remove('quiet');stop();return;
  }
  if(e.code==='Space'&&trip?.state){
   e.preventDefault();if(!e.repeat)trip.toggle();return;
  }
  if(e.code==='KeyJ'){
   e.preventDefault();if(!e.repeat){if(trip?.state)trip.release();else trip?.begin();}return;
  }
  if(e.code==='Space'&&document.activeElement?.matches('button:focus-visible')&&document.activeElement!==walk)return;
  if(!motionKeys.includes(e.code)&&!['KeyR','KeyH','KeyM','KeyC','KeyF','KeyL','KeyV','Space'].includes(e.code))return;
  e.preventDefault();if(e.repeat)return;
  if(e.code==='KeyH'){document.body.classList.toggle('quiet');toggleMenu(false);}
  else if(e.code==='KeyR')reset();
  else if(e.code==='KeyM')setSound();
  else if(e.code==='KeyC')camera.click();
  else if(e.code==='KeyF')capture();
  else if(e.code==='KeyV'&&!trip?.state?.crossing)current.click();
  else if(e.code==='KeyL')lamp.click();
  else if(e.code==='Space')toggle();
  else{
   keys.add(e.code);
   if(heading())trip?.takeCamera();
   if(forward()||reverse()||strafe()){
    trip?.release();automatic=false;toggleMenu(false);awaken();reflect();
   }
   redraw();
  }
 }
 window.addEventListener('keyup',e=>{if(keys.delete(e.code)){reflect();redraw();}});
 function pause(){unlock();stop();trip?.suspend(true);sound.show(false);}
 function restoreAudio(){
  // 飞行暂停由玩家主动解除。若只是从后台或说明弹窗返回，不应抢先打开声音。
  const waiting=flying&&$('wings').dataset.phase==='paused';
  sound.show(enabled&&!waiting&&!document.hidden&&!$('info').matches('[open]')&&!!$('studio').hidden);
 }
 window.addEventListener('blur',()=>{if(enabled)pause();});
 window.addEventListener('focus',restoreAudio);
 document.addEventListener('visibilitychange',()=>{
  if(!enabled)return;
  if(document.hidden)pause();else restoreAudio();
 });
 $('info').addEventListener('close',restoreAudio);
 return {
  get active(){return enabled;},
  get tour(){return trip?.state;},
  get walker(){return body;},
  get steady(){return steady;},
  key,pause,sound,awaken,observe,
  freeze(){
   // 清除在摄影期间可能丢失抬起事件的输入，保留当前步态，以便拍到走动瞬间。
   unlock();keys.clear();automatic=held=false;press=0;drag=undefined;toggleMenu(false);reflect();
   sound.show(false);
  },
  restoreAudio,
  // 保留徒步人物和已走距离，只移交画布、键盘与声音的控制。退出后不从头走，也不续播旧步伐。
  fly(on:boolean){
   trip?.release();unlock();stop();toggleMenu(false);flying=on;
   if(on&&body.path.valley)notice('河谷从邻近的石海起飞，返回徒步时回到原地');
   clearTimeout(cover);clearTimeout(fade);cover=0;veil.classList.remove('cover');
   document.body.classList.remove('quiet');
   document.body.classList.toggle('soaring',on);
   $('hike').hidden=on;
   sound.show(!document.hidden);
   if(!on)sound.airflow(0,0);else sound.water(Infinity,0);
  },
  set(on:boolean,index:number){
   trip?.release();unlock();stop();toggleMenu(false);
   enabled=on;document.body.classList.toggle('walking',on);
   document.body.classList.remove('quiet');
   sound.show(on);$('hike').hidden=!on;
   clearTimeout(cover);clearTimeout(fade);veil.classList.remove('cover');cover=0;
   if(on&&body?.path.chapter!==index)location(index);
   const label=on?'空中全景':'回到徒步';
   $('perspective').title=label;$('perspective').setAttribute('aria-label',label);
   $('perspective').querySelector('span')!.textContent=on?'全景':'徒步';
  },
  tick(dt:number){
   headlight();if(cover)return false;
   const turn=heading();
   if(turn||move()||strafe())glance=undefined;
   if(glance){
    glance.age+=Math.min(dt,.1);
    const k=ease(clamp(glance.age/1.45));
    body.look=mix(glance.yaw,glance.toYaw,k);body.tilt=mix(glance.pitch,glance.toPitch,k);
    if(k===1)glance=undefined;
    return !!glance;
   }
   body.look+=Math.min(.08,dt)*turn*74*angle;
   const direction=move(),side=strafe();
   const brisk=heldKey('ShiftLeft','ShiftRight');
   const step=trip?.state?trip.tick(dt,brisk):body.wander(dt,direction,side,brisk,obstacles);
   if(trip?.state?.crossing){sound.water(Infinity,0);return !trip.state.paused;}
   const p=body.foot,water=river?.near(p.x,p.z),yaw=body.path.heading+body.look;
   const pan=water?((water.x-p.x)*Math.cos(yaw)+(water.z-p.z)*Math.sin(yaw))*1000/Math.max(water.distance,3):0;
   sound.water(water?.distance??Infinity,pan);
   if(step)sound.contact(body.steps,body.path.place.stone,Math.abs(body.velocity),body.immersion>.04);
   if(body.edge&&!edgeAlert)notice('已到高程数据边缘，请转身或换一处风景');
   edgeAlert=body.edge;
   const walked=body.travelled+(trip?.state?.walked??0);
   const meters=walked<1000?Math.floor(walked)+' m':(walked/1000).toFixed(2)+' km';
   if(distance.textContent!==meters)distance.textContent=meters;
   const rise=Math.floor(body.ascent+(trip?.state?.ascent??0))+' m';
   if(climbed.textContent!==rise)climbed.textContent=rise;
   if(trip?.state)return !trip.state.paused||!!turn;
   return !!(turn||direction||side||body.velocity||body.effort);
  },
  dispose(){
   clearTimeout(cover);clearTimeout(fade);sound.dispose();
  }
 };
}

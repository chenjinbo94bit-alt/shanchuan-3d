import {byId as $} from './profile.ts';
import {Clearing} from './walk.ts';
import {type Launch,Wingsuit,maxSpeedScale} from './wingsuit.ts';
import {chaseWeight,previewSky,stepPreview,type SkyPreview} from './wing-camera.ts';
import {clamp,type Relief} from './relief.ts';
import type {Journey} from './journey.ts';
import type {hike} from './hike.ts';

export type AirView={
 flight:Wingsuit,site:Clearing,look:number,tilt:number,settle:number,chase:number,preview?:SkyPreview
};

const directions=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
const text=(node:HTMLElement,s:string)=>{if(node.textContent!==s)node.textContent=s;};

export function wings(canvas:HTMLCanvasElement,field:Relief,journey:Journey,trail:ReturnType<typeof hike>,redraw:()=>void){
 const originalTitle=document.title;
 const panel=$('wings'),action=$<HTMLButtonElement>('air-action'),label=$('air-label'),pauseKey=$('suit-pause');
 const title=$('air-title'),result=$('air-result'),stage=$('air-stage'),tip=$('air-tip');
 const speed=$('air-speed'),height=$('air-height'),stick=$('stick');
 const boost=$<HTMLButtonElement>('air-boost'),boostLabel=$('boost-label');
 const knob=stick.firstElementChild as HTMLElement,restart=$('air-reset');
 const origin=$('air-origin'),lens=$('air-lens'),chase=$('air-chase'),eyes=$('air-eyes');
 const keyboard=new Set<string>();
 const coarse=matchMedia('(pointer:coarse), (max-width:720px)');
 let view:AirView|undefined;
 let launch:Launch='cloud',overhead=true;
 let paused=false,fast=false;
 let boostPointer:number|undefined;
 let drag:{id:number,x:number,y:number}|undefined;
 let steer=0,tilt=0;
 let audioDelay=0;
 const down=(a:string,b:string)=>Number(keyboard.has(a)||keyboard.has(b));
 function camera(enabled:boolean){
  if(!view||lens.hidden)return;
  previewSky(view,undefined,trail.steady);
  overhead=enabled;
  chase.setAttribute('aria-pressed',String(enabled));
  eyes.setAttribute('aria-pressed',String(!enabled));
  redraw();
 }
 // 摇杆与加速键可各占一个触点。暂停、开伞或重置时释放加速的捕获，不中断仍在使用的转向触点。
 function releaseBoost(){
  if(boostPointer!==undefined&&boost.hasPointerCapture(boostPointer))boost.releasePointerCapture(boostPointer);
  boostPointer=undefined;
  for(const code of ['ShiftLeft','ShiftRight','Enter','Space'])keyboard.delete(code);
  boost.setAttribute('aria-pressed','false');text(boostLabel,'按住加速');
 }
 function release(){
  releaseBoost();
  keyboard.clear();steer=tilt=0;
  if(drag&&canvas.hasPointerCapture(drag.id))canvas.releasePointerCapture(drag.id);
  drag=undefined;stick.hidden=true;
 }
 function refresh(){
  if(!view)return;
  const f=view.flight,ready=f.phase==='ready',done=!ready&&!f.airborne;
  const mode=paused?'paused':f.phase;
  panel.dataset.phase=mode;
  // 更换起点时画面状态在本次事件内就已改变。同步切换跟拍布局，避免山脊首帧短暂沿用高空构图。
  panel.classList.toggle('following',chaseWeight(view)>.25);
  if(mode==='opening')releaseBoost();
  boost.hidden=mode!=='glide';
  origin.hidden=!ready;
  lens.hidden=done;
  text($('air-chase-label'),launch==='ridge'&&(ready||f.phase==='leap')?'升空后俯瞰':'俯瞰');
  panel.classList.toggle('in-air',f.airborne&&!paused);
  pauseKey.hidden=!f.airborne||paused;
  restart.hidden=!paused;
  title.hidden=f.airborne&&!paused;
  result.hidden=!done;
  action.disabled=!paused&&(f.phase==='leap'||f.phase==='opening');
  action.removeAttribute('aria-pressed');
  const name=view.site.place.name;
  const help=coarse.matches?'左右转向　上推俯冲　长按加速至 '+maxSpeedScale+'×':'A / D 转向　W 俯冲　S 抬头　长按 Shift 加速至 '+maxSpeedScale+'×　空格开伞';
  if(paused){
   text(stage,name+'　/　翼装飞行');text(title,'飞行暂停');
   text(label,'继续飞行');text(tip,'返回徒步可结束本次飞行');
  }else if(ready){
   const cloud=launch==='cloud';
   text(stage,name+'　/　'+(cloud?'离地 '+f.clearance.toLocaleString('zh-CN')+' m':'山脊起跳'));
   text(title,'翼装飞行');text(label,cloud?'云端起飞':'跃出山脊');
   text($('origin-label'),cloud?'换到山脊':'换到云端');
   text(speed,'0');text(height,String(f.clearance));
   text(tip,coarse.matches?'拖动选择方向　·　飞行中拖动转向和俯仰':'拖动选向　·　空格起飞　·　W A S D 操控　·　C 切换视角');
  }else if(done){
   text(stage,name+'　/　'+(f.reason?'飞行结束':f.assisted?'辅助开伞':'手动开伞'));
   text(title,f.reason||'平稳着陆');text(label,'再飞一次');
   text(result,'飞行 '+Math.round(f.distance).toLocaleString('zh-CN')+' 米　·　用时 '+f.elapsed.toFixed(1)+' 秒');
   text(tip,f.reason?'再试一次，寻找较缓的坡面':'拖动环顾落点　·　右上角返回徒步');
  }else if(f.phase==='leap'){
   text(stage,'跃出山脊');text(label,'展翼中');text(tip,coarse.matches?'在画面任意位置拖动即可操控':'可用键盘或按住画面拖动');
  }else if(f.phase==='glide'){
   text(stage,'翼装滑翔');text(label,'开伞');text(tip,help);
  }else if(f.phase==='opening'){
   text(stage,f.assisted?'接近地面　·　辅助开伞':'手动开伞');text(label,'开伞中');text(tip,'减速中，仍可左右转向');
  }else{
   text(stage,f.assisted?'伞降　·　辅助开伞':'伞降');
   text(label,fast?'正常下降':'加速下降');action.setAttribute('aria-pressed',String(fast));
   text(tip,coarse.matches?'左右转向　下拉减速　近地自动缓降':'A / D 转向　S 减速　近地自动缓降');
  }
 }
 function reset(){
  release();fast=paused=false;
  // 河谷没有原版的起跳参数。使用最近的石海起跳点，退出飞行后原样恢复谷底的徒步位置。
  const saved=trail.walker.path;
  const path=saved.valley?new Clearing(saved.chapter,journey,field):saved;
  const flight=new Wingsuit(path,launch);
  view={flight,site:new Clearing(path.index,journey,field,flight.start),look:0,tilt:0,settle:1,chase:Number(overhead)};
  trail.sound.airflow(0,0);trail.sound.show(!document.hidden);
  audioDelay=0;refresh();redraw();
 }
 function enter(){
  if(view||!trail.active)return;
  document.title='鳌太线 · 翼装飞行 | 中国山川';
  trail.fly(true);panel.hidden=false;reset();
 }
 function leave(){
  if(!view)return;
  document.title=originalTitle;
  release();view=undefined;panel.hidden=pauseKey.hidden=true;
  // 退出直达模式后去掉片段，避免刷新又回到飞行、再次访问同一链接却没有变化。
  if(location.hash==='#wingsuit')history.replaceState(history.state,'',location.href.split('#')[0]);
  trail.fly(false);redraw();
 }
 // 切到后台、打开说明或丢掉键盘焦点时冻结飞行，回到页面后必须主动继续。
 // 防止相机无人控制时撞山，也避免丢失 keyup 后出现持续转弯。
 function pause(){
  if(!view)return;
  release();trail.sound.airflow(0,0);
  if(!view.flight.airborne||paused)return;
  paused=true;trail.sound.show(false);refresh();redraw();
 }
 function resume(){
  paused=false;trail.awaken();trail.sound.show(true);refresh();redraw();
 }
 function act(){
  if(!view)return;
  if(paused){resume();return;}
  trail.awaken();
  if(!view.flight.airborne&&view.flight.phase!=='ready')reset();
  const f=view.flight;
  if(f.phase==='ready'){
   previewSky(view,undefined,trail.steady);
   release();f.jump(view.look);view.look=0;
  }else if(f.phase==='glide'){
   f.deploy();trail.sound.unfold();
  }else if(f.phase==='canopy')fast=!fast;
  refresh();redraw();
 }
 $('wingsuit').onclick=enter;
 $('suit-back').onclick=leave;
 pauseKey.onclick=pause;
 restart.onclick=reset;
 action.onclick=act;
 origin.onclick=()=>{
  if(view?.flight.phase!=='ready')return;
  launch=launch==='cloud'?'ridge':'cloud';reset();
 };
 chase.onclick=()=>camera(true);
 eyes.onclick=()=>camera(false);
 // 采用按住生效的输入，手指滑出按钮仍能收到松手或系统取消事件，不把一次点击锁成持续加速。
 boost.addEventListener('pointerdown',e=>{
  if(boost.hidden||e.button!==0||boostPointer!==undefined)return;
  e.preventDefault();boost.setPointerCapture(e.pointerId);boostPointer=e.pointerId;
 });
 const endBoost=(e:PointerEvent)=>{if(e.pointerId===boostPointer)boostPointer=undefined;};
 boost.addEventListener('pointerup',endBoost);
 boost.addEventListener('pointercancel',endBoost);
 boost.addEventListener('lostpointercapture',endBoost);
 boost.addEventListener('contextmenu',e=>e.preventDefault());
 boost.addEventListener('blur',()=>{keyboard.delete('Space');keyboard.delete('Enter');});
 function key(e:KeyboardEvent){
  if(!view)return;
  if(e.code==='KeyM'){trail.key(e);return;}
  // 山脊腾空时可以提前按住 Shift，翼装展开后才产生加速。伞下仍用独立的下降控制。
  if(!paused&&(view.flight.phase==='leap'||view.flight.phase==='glide')&&
     (e.code==='ShiftLeft'||e.code==='ShiftRight'||(e.target===boost&&(e.code==='Enter'||e.code==='Space')))){
   e.preventDefault();
   if(!e.repeat)keyboard.add(e.code);
   return;
  }
  if(!directions.includes(e.code)&&!['KeyC','KeyP','KeyR','Escape','Space'].includes(e.code))return;
  if(e.code==='Space'&&document.activeElement?.matches('button:focus-visible')&&document.activeElement!==action&&(!view.flight.airborne||paused))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Space')act();
  else if(e.code==='KeyC')camera(!overhead);
  else if(e.code==='KeyR')reset();
  else if(e.code==='Escape'||e.code==='KeyP'){
   if(paused)resume();else if(view.flight.airborne)pause();else if(e.code==='Escape')leave();
  }else if(!paused){keyboard.add(e.code);redraw();}
 }
 window.addEventListener('keyup',e=>keyboard.delete(e.code));
 window.addEventListener('blur',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 coarse.addEventListener('change',refresh);

 function aim(yaw:number,pitch:number){
  if(!view)return;
  if(yaw||pitch)previewSky(view,undefined,trail.steady);
  const ready=view.flight.phase==='ready';
  const look=view.look+yaw,limit=view.flight.aimLimit;
  view.look=!ready?look:view.flight.launch==='cloud'?Math.atan2(Math.sin(look),Math.cos(look)):clamp(look,-limit,limit);
  view.tilt=clamp(view.tilt+pitch,ready?-.62:-1.05,ready?.64:1.15);
 }

 // 飞行时以触点为摇杆原点，限制半径并设死区，松手收回输入而保留新航向。
 // 地面拖动只转动视线，不能趁起跳前移动脚下位置。第二根手指仍可点开伞。
 canvas.addEventListener('pointerdown',e=>{
  if(!view||paused||drag||e.button!==0)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 canvas.addEventListener('pointermove',e=>{
  if(!view||!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!view.flight.airborne){
   const k=Math.min(.008,3.5/Math.min(innerWidth,innerHeight));
   aim((view.flight.phase==='ready'?dx:-dx)*k,(view.flight.phase==='ready'?-dy:dy)*k);
   drag.x=e.clientX;drag.y=e.clientY;
  }else{
   const length=Math.hypot(dx,dy),radius=coarse.matches?47:74;
   const strength=clamp((length-4)/(radius-4))/Math.max(1,length);
   steer=dx*strength;tilt=-dy*strength;
   stick.hidden=length<4;
   stick.style.left=drag.x+'px';stick.style.top=drag.y+'px';
   knob.style.transform='translate('+steer*32+'px,'+-tilt*32+'px)';
  }
  redraw();
 });
 const up=(e:PointerEvent)=>{
  if(e.pointerId===drag?.id){drag=undefined;steer=tilt=0;stick.hidden=true;}
 };
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
 function tick(dt:number){
  if(!view)return false;
  // 镜头偏好与飞行分开推进。暂停时也能看同一瞬间的两种构图，切回后不会补算物理时间。
  const target=Number(overhead);
  const amount=trail.steady?1:dt/.48;
  view.chase+=clamp(target-view.chase,-amount,amount);
  panel.classList.toggle('following',chaseWeight(view)>.25);
  const changing=stepPreview(view,dt,trail.steady)||view.chase!==target;
  if(paused)return changing;
  const f=view.flight;
  const turn=steer+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
  const pitch=tilt+down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
  if(!f.airborne){
   aim(turn*dt*1.3,-pitch*dt);
   view.settle=Math.min(1,view.settle+dt*1.75);
   return !!(changing||turn||pitch||view.settle<1);
  }
  const phase=f.phase;
  const accelerating=boostPointer!==undefined||!!down('ShiftLeft','ShiftRight')||!!down('Enter','Space');
  f.tick(dt,turn,fast&&pitch===0?1:pitch,accelerating);
  // 伞下接近地面时预置草石，把细节从远到近逐渐带入。仅在确实飞离局部地块时重建，
  // 避免每帧移动草根或让任意落点突然出现一条模拟步道。
  if((f.open&&f.clearance<14)||!f.airborne){
   const {x,z}=f.position;
   if(!view.site.landing||Math.hypot(x-view.site.center.x,z-view.site.center.z)>.029){
    view.site=new Clearing(view.site.index,journey,field,{x,z,heading:f.heading,landing:true});
   }
  }
  if(f.phase!==phase){
   if(f.assisted&&f.phase==='opening')trail.sound.unfold();
   if(!f.airborne){
    release();trail.sound.airflow(0,0);
    if(!f.reason)trail.sound.contact(0,view.site.place.stone,1.8);
    view.settle=0;view.tilt=0;
   }
   refresh();
  }
  audioDelay-=dt;
  if(audioDelay<=0||phase!==f.phase){
   audioDelay=.065;
   trail.sound.airflow(Math.hypot(f.speed,f.sink),f.bank);
   text(speed,String(Math.round(Math.hypot(f.speed,f.sink)*3.6)));
   text(height,String(Math.round(f.clearance)));
   if(f.phase==='glide'){
    // 按压态来自输入，倍率来自物理模拟。临近山脊时即使按住也只显示实际可用倍率。
    if(boost.getAttribute('aria-pressed')!==String(accelerating))boost.setAttribute('aria-pressed',String(accelerating));
    const scale=f.speedScale;
    const full=scale===maxSpeedScale;
    const multiplier=full?String(scale):Math.min(maxSpeedScale-.1,scale).toFixed(1);
    text(boostLabel,accelerating?multiplier+'×':'按住加速');
    const status=full?'极速滑翔':f.terrainLimited?'近地限速':'加速滑翔';
    text(stage,accelerating?status:'翼装滑翔');
   }else if(f.phase==='canopy'){
    const caution=f.clearance<23&&f.steep;
    text(stage,caution?'下方坡面较陡':f.clearance<10?'近地缓降':f.assisted?'伞降　·　辅助开伞':'伞降');
   }
  }
  return true;
 }
 return {get view(){return view;},get paused(){return paused&&!!view;},enter,leave,key,pause,tick};
}

import './styles.css';
import './hike.css';
import './wings.css';
import './nature.css';
import './pc.css';
import {photo} from './photo.ts';
import {previewSky} from './wing-camera.ts';
import {vista} from './daylight.ts';
import {natureControls} from './nature-controls.ts';
import {loadMaterials} from './meadow.ts';
import {hike} from './hike.ts';
import {wings} from './wings.ts';
import license from '../../node_modules/three/LICENSE?raw';
import {clamp,loadRelief,type Relief} from './relief.ts';
import {Journey,angle,blendShot,duration,type Mode,type Shot} from './journey.ts';
import {FlightScene} from './scene.ts';
import {byId as $,setupProfile} from './profile.ts';
import {controls} from './interact.ts';

const canvas=$<HTMLCanvasElement>('flight'),info=$<HTMLDialogElement>('info');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const modes=[...document.querySelectorAll<HTMLButtonElement>('[data-mode]')];
let timeout=0;
function notice(text:string){
 const el=$('notice');el.textContent=text;el.hidden=false;
 clearTimeout(timeout);
 timeout=window.setTimeout(()=>{el.hidden=true;},2800);
}

function presentation(){
 $('license').textContent=license;
 $('close').onclick=()=>info.close();
 $('about').onclick=()=>info.showModal();
 info.addEventListener('click',e=>{
  if(e.target!==info)return;
  const r=info.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)info.close();
 });
 const expand=$('expand'),icon=document.getElementById('expand-path')!,initial=icon.getAttribute('d')!;
 expand.hidden=!document.fullscreenEnabled;
 expand.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
  }catch{
   // 内嵌窗口可能声明支持全屏，却在实际调用时拒绝。只在真实三维视图可用时退到精简布局。
   if(!document.fullscreenElement&&!$('hud').hidden&&!document.body.matches('.flat,.failed')){
    expand.hidden=true;
    if(document.body.matches('.walking')){notice('当前窗口不支持系统全屏');return;}
    $('cinema').click();
    notice('此窗口不支持系统全屏，已收起解说。点右上角眼睛恢复。');
   }else notice('当前窗口无法切换全屏');
  }
 };
 document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement;
  icon.setAttribute('d',full?'M10 4v6H4m10-6v6h6m0 4h-6v6M4 14h6v6':initial);
  expand.title=full?'退出全屏':'全屏';expand.setAttribute('aria-label',expand.title);
 });
 $('retry').onclick=()=>location.reload();
}

function start(field:Relief,textures:Awaited<ReturnType<typeof loadMaterials>>|undefined){
 const journey=new Journey(field);
 let scene:FlightScene|undefined;
 try{
  scene=new FlightScene(canvas,field,journey,textures);
 }catch(error){
  if(!(error instanceof Error&&/webgl/i.test(error.message)))throw error;
  // 数据仍然可用。无 WebGL 的浏览器保留可拖动的真实剖面和章节，而不把平面图伪装成立体地图。
  document.body.classList.add('flat');
  $('message').textContent='当前设备未启用 WebGL 2，已切换到真实高程剖面。启用硬件加速后可重试三维模式。';
  $('progress').hidden=true;$('retry').hidden=false;
  $('tip').textContent='拖动剖面定位　空格播放或暂停';
 }
 let width=innerWidth,height=innerHeight,t=location.hash==='#summit'?1:0,gain=1.6,mode:Mode='follow',playing=false,rate=1;
 const home=()=>journey.follow(t,gain,width/height);
 let current:Shot=home(),free=current;
 let transit:{start:number,from:Shot,ms:number}|undefined;
 let frame=0,previous=0,slow=0,lastProgress=-1;
 const trail=hike(canvas,field,journey,drawSoon,notice,scene?.obstacles,scene?.river,scene?.weather);
 const air=wings(canvas,field,journey,trail,drawSoon);
 const studio=scene&&textures?photo(scene,()=>{
  previous=0;$('notice').hidden=true;
  trail.freeze();air.pause();
  if(!$('nature-menu').hidden)$('nature-toggle').click();
  return air.view?'翼装飞行':trail.tour?.crossing?'飞越山谷':trail.walker.path.place.name;
 },()=>{
  previous=0;trail.restoreAudio();canvas.focus({preventScroll:true});
  if(air.paused)notice('飞行已暂停，按空格继续');
 },drawSoon,notice):undefined;
 const nature=scene&&textures?natureControls(scene.weather,trail.sound,drawSoon,trail.awaken,()=>air.paused,(view,instant)=>{
  const eye=air.view?.flight.position.clone()??trail.walker.pose(trail.steady).position;
  if(air.view)eye.y+=.00165;
  const time=scene!.watchHour(view,eye);
  scene!.weather.day.seek(time,!instant);
  // 观景不把太阳方位写入飞行输入。特别是翼装起跳前，拖动选择的航向必须保持。
  const target=vista(view,time,air.view?.flight.launch==='cloud'&&air.view.chase>.5);
  if(air.view)previewSky(air.view,target,instant||trail.steady);
  else trail.observe(target,instant);
 }):undefined;
 const updatePanel=setupProfile(journey,seek);
 updatePanel(t);lastProgress=t;
 const pinLayer=$('anchors'),cursor=$('cursor');
 const pins=journey.scenes.map(s=>{
  const button=document.createElement('button');
  button.hidden=true;button.className='pin';button.innerHTML=`<span>${s.name}</span>`;
  button.setAttribute('aria-label','观察'+s.name);button.onclick=()=>seek(s.t,true);
  pinLayer.append(button);
  return {button,point:journey.at(s.t),t:s.t};
 });
 let cinema=false;
 let limits={top:100,bottom:height-220,summary:height-260,right:width-100,near:0,far:height};
 function resize(){
  width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
  scene?.resize(width,height);
  layout();
  transit=undefined;drawSoon();
 }
 function layout(){
  // 面板在手机与横屏占用的空间不同，只在尺寸变化时读取布局，绘制循环不强制同步排版。
  const buttons=document.querySelector('.camera')!.getBoundingClientRect();
  limits={top:document.querySelector('header')!.getBoundingClientRect().bottom+6,
   bottom:document.querySelector('.console')!.getBoundingClientRect().top-8,
   summary:document.querySelector('.summary')!.getBoundingClientRect().top,
   right:buttons.left-6,near:buttons.top-6,far:buttons.bottom+6};
 }
 // 收起文字时不重置机位或进度。保留播放、真实剖面和保护区提示，避免演示时打断飞越。
 $('cinema').onclick=()=>{
  cinema=!cinema;document.body.classList.toggle('cinema',cinema);
  const action=cinema?'展开解说':'收起解说';
  $('cinema').setAttribute('aria-label',action);$('cinema').setAttribute('aria-pressed',String(cinema));
  $('cinema').title=action+'（H）';
  $('cinema-gain').textContent='　·　起伏 '+gain+'×';
  layout();drawSoon();
 };

 function labels(){
  if(!scene)return;
  const c=scene.project(journey.at(t));
  cursor.hidden=!c||c.y>limits.bottom||c.y<limits.top;
  if(c)cursor.style.transform=`translate3d(${c.x}px,${c.y}px,0)`;
  if(cinema)return;
  const occupied:{x:number,y:number}[]=[];
  const compact=width<720||height<521;
  const focus=journey.chapter(t);
  // 先放当前对象与两端。竖屏全景在脊线左右交替排字，短横屏优先留出光点和说明区域。
  const order=[focus,0,pins.length-1,...pins.keys()];
  for(const index of new Set(order)){
   const p=pins[index],xy=scene.project(p.point);
   if(!xy||xy.x<7||xy.x>width-7||xy.y<limits.top||xy.y>limits.bottom){
    p.button.hidden=true;continue;
   }
   const on=Math.abs(p.t-t)<.003;
   const side=width/height<.92&&current.range>19;
   const offsets=side?[[xy.x<width*.45?58:-58,0],[0,-38],[0,38],[59,0],[-59,0]]:[[0,compact?-38:-51]];
   const half=compact?35:45;
   const fit=offsets.find(([dx,dy])=>{
    const x=xy.x+dx,y=xy.y+dy;
    return x>half+4&&x<width-half-4&&y>limits.top+15&&
     y<limits.summary-16&&!(x+half>limits.right&&y>limits.near-17&&y<limits.far+17)&&
     !occupied.some(b=>Math.abs(x-b.x)<half*2+7&&Math.abs(y-b.y)<38)&&
     !(c&&Math.abs(x-c.x)<half+12&&Math.abs(y-c.y)<23);
   });
   if(!fit){p.button.hidden=true;continue;}
   const [dx,dy]=fit;
   occupied.push({x:xy.x+dx,y:xy.y+dy});p.button.hidden=false;
   p.button.classList.toggle('chosen',on);
   p.button.style.setProperty('--px',dx+'px');p.button.style.setProperty('--py',dy+'px');
   p.button.style.setProperty('--stem',Math.hypot(dx,dy)+'px');
   p.button.style.setProperty('--direction',Math.atan2(dy,dx)+'rad');
   p.button.style.transform=`translate3d(${xy.x}px,${xy.y}px,0)`;
  }
  $('dial').style.transform=`rotate(${-current.yaw/angle}deg)`;
 }

 let idle=0;
 function drawSoon(){
  clearTimeout(idle);
  if(!frame&&!document.hidden&&!document.body.classList.contains('failed'))frame=requestAnimationFrame(paint);
 }
 function adapt(dt:number){
  if(!scene||scene.light||!dt)return;
  slow=dt>48?slow+1:Math.max(0,slow-1);
  if(slow>=22){
   scene.light=true;scene.resize(width,height);notice('已降低远景绘制密度，保留真实高程');
  }
 }
 function paint(now:number){
  frame=0;
  const dt=previous?Math.max(0,now-previous):0;
  previous=now;
  if(studio?.active){nature?.(now,false);studio.draw();previous=0;return;}
  const active=trail.active&&!trail.tour?.paused&&!air.paused&&!info.open&&!document.hidden;
  const seconds=nature?.(now,active)??0;
  // 站定和起跳前也能观察风雨和动物；暂停及后台始终休眠。低频重绘不能给飞行物理补帧。
  const idleRedraw=()=>{
   previous=0;
   if(active&&(!reduced.matches||scene?.weather.day.flowing))idle=window.setTimeout(drawSoon,scene?.light?94:34);
  };
  // 翼装独占同一帧的输入、地形与渲染器，不让步行或预设航拍镜头在飞行时继续积分。
  if(air.view&&scene){
   const moving=air.tick(Math.min(dt,100)/1000);
   scene.drawWings(air.view,trail.steady,seconds);
   if(moving){adapt(dt);drawSoon();}else idleRedraw();
   return;
  }
  if(trail.active&&scene){
   const moving=trail.tick(dt/1000);
   if(trail.tour?.crossing)scene.drawCrossing(trail.tour.crossing,seconds);
   else scene.drawWalk(trail.walker,trail.steady,seconds,Math.min(.1,dt/1000||.034));
   if(moving){adapt(dt);drawSoon();}
   else idleRedraw();
   return;
  }
  if(playing){
   // 窗口切换和卡顿不应把观众直接送到结尾。恢复后只消耗当前帧允许的播放时间。
   t=clamp(t+Math.min(dt,125)*rate/(1000*duration));
   // 控件以毫秒为最小单位。进度舍入到最后一毫秒的同一帧切换重播，避免显示已结束却仍响应为暂停。
   if(Math.round(t*duration*1000)===duration*1000){t=1;setPlaying(false);}
   adapt(dt);
  }
  const target=mode==='follow'?home():mode==='overview'?journey.overview(gain,width/height):free;
  if(transit){
   const progress=(now-transit.start)/transit.ms;
   current=blendShot(transit.from,target,progress);
   if(progress>=1)transit=undefined;
  }else current=target;
  if(t!==lastProgress){updatePanel(t);lastProgress=t;}
  scene?.draw(current,gain);labels();
  if(playing||transit)drawSoon();else previous=0;
 }

 function setPlaying(next:boolean){
  playing=next;
  if(next){
   if(t>=1){t=0;transit=undefined;}
   if(mode==='orbit')setMode('follow',true);
   previous=0;
  }
  const button=$('play');
  button.title=(playing?'暂停飞越':t>=1?'重新播放':'播放飞越')+'（空格）';
  button.setAttribute('aria-label',button.title.split('（')[0]);
  $('play-path').setAttribute('d',playing?'M6 5h4v14H6zM14 5h4v14h-4z':'M7 4 20 12 7 20Z');
  drawSoon();
 }

 function transition(ms:number){
  transit=reduced.matches||!scene?undefined:{from:current,start:performance.now(),ms};
  drawSoon();
 }
 function setMode(next:Mode,smooth:boolean){
  if(next==='orbit'){
   setPlaying(false);free=current;
  }
  mode=next;
  $('tip').textContent=next==='orbit'?'自由观察　拖动旋转　按 Esc 回到跟随':'拖动旋转　滚轮缩放　拖动剖面定位';
  modes.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===mode)));
  if(smooth)transition(840);else{transit=undefined;drawSoon();}
 }
 function seek(progress:number,animate=false){
  t=clamp(progress);setPlaying(false);
  if(mode==='orbit')setMode('follow',false);
  if(animate&&mode!=='overview')transition(780);else{transit=undefined;drawSoon();}
 }
 function step(sign:number){
  const pages=journey.scenes.map(s=>s.t);
  const to=sign>0?pages.find(u=>u>t+.0001):pages.reverse().find(u=>u<t-.0001);
  seek(to??(sign>0?1:0),true);
 }

 for(const button of modes)button.onclick=()=>setMode(button.dataset.mode as Mode,true);
 $('play').onclick=()=>setPlaying(!playing);
 $('speed').onclick=()=>{
  const speeds=[.5,1,1.5,2,4];
  rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];
  $('speed').textContent=rate+'×';
 };
 $('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 $('relief').onclick=()=>{
  const last=gain;gain=gain===1.6?1:1.6;
  $('gain').textContent=gain+'×';
  // 倍率变化即时转换当前镜头和自由相机。若同一帧紧接着切回跟随，过渡的起点也必须在新的高度坐标中。
  current={...current,y:current.y*gain/last};
  if(mode==='orbit')free={...free,y:free.y*gain/last};
  transit=undefined;drawSoon();
 };
 controls(canvas,()=>mode==='orbit'&&!transit?free:current,(s,smooth=false)=>{
  if(mode!=='orbit')setMode('orbit',false);
  free=s;
  if(smooth)transition(360);else{transit=undefined;drawSoon();}
 },()=>Math.max(34,journey.overview(gain,width/height).range),()=>trail.active);

 // 同一套高程与渲染上下文供两种视角共用。仅在切换时关联相邻地貌，保留原地停步位置。
 $('perspective').onclick=()=>{
  setPlaying(false);
  if(cinema)$('cinema').click();
  if(trail.active){
   const index=trail.walker.path.chapter;
   trail.set(false,index);seek(journey.scenes[index].t);setMode('overview',false);
  }else trail.set(true,journey.chapter(t));
  layout();drawSoon();
 };

 document.addEventListener('keydown',e=>{
  if(info.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(studio?.active){
   studio.key(e);return;
  }
  if(e.code==='KeyG'&&trail.active){
   e.preventDefault();if(!e.repeat)$('photo').click();return;
  }
  if(air.view){air.key(e);return;}
  if(trail.active){trail.key(e);return;}
  if(e.code==='KeyH'||(cinema&&e.key==='Escape')){
   e.preventDefault();if(!e.repeat)$('cinema').click();
  }else if(e.code==='Space'){
   if(document.activeElement?.matches('button:focus-visible')&&document.activeElement!==$('play')&&!document.activeElement.closest('.console')&&document.activeElement!==$('cinema'))return;
   e.preventDefault();if(!e.repeat)setPlaying(!playing);
  }else if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
   e.preventDefault();
   seek(e.key==='Home'?0:e.key==='End'?1:t+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?10:2)/duration);
  }else if(e.key==='Escape'&&mode==='orbit')setMode('follow',true);
 });
 $('about').onclick=()=>{setPlaying(false);trail.pause();air.pause();info.showModal();};
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){setPlaying(false);clearTimeout(idle);nature?.(0,false);}
  else drawSoon();
 });
 info.addEventListener('close',drawSoon);
 reduced.addEventListener('change',drawSoon);
 window.addEventListener('pagehide',e=>{
  setPlaying(false);
  // 页面进入往返缓存时保留相机。真正离开才销毁 GPU 对象，避免后退得到失效画布。
  if(!e.persisted){sizeObserver.disconnect();clearTimeout(idle);cancelAnimationFrame(frame);frame=0;studio?.dispose();trail.dispose();scene?.dispose();}
 });
 window.addEventListener('resize',resize);
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();studio?.end();trail.pause();air.pause();setPlaying(false);fail('三维画面已中断，请重新加载以恢复。');
 });
 $('hud').hidden=false;setPlaying(false);
 trail.set(!!scene&&!!textures&&location.hash!=='#flight',journey.chapter(t));
 // 同一标签从徒步或全景跳到翼装链接时浏览器只更新片段，入口脚本不会重跑。
 // 与首次打开共用切换逻辑；材质缺失时保留原有重试界面，不触发整页刷新。
 function followWingLink(){
  if(!scene||!textures)return;
  studio?.end();
  if(location.hash==='#wingsuit'){
   if(!trail.active)$('perspective').click();
   air.enter();
  }else if(air.view)air.leave();
 }
 // 单文件只指定首次进入的画面，显式片段优先。返回徒步后不会再次被默认入口拉回空中。
 if(!location.hash&&document.body.dataset.start==='wingsuit')air.enter();
 else followWingLink();
 window.addEventListener('hashchange',followWingLink);
 // 窄屏下解说可能多占一行，按实际高度更新一次避让区域，镜头运动期间不逐帧查询布局。
 const sizeObserver=new ResizeObserver(()=>{layout();drawSoon();});
 sizeObserver.observe($('hud'));
 resize();
 if(scene)$('loading').hidden=true;
 if(!textures&&scene){
  // 航拍不依赖徒步材质。原位保留重试按钮，提示消失后也能恢复，避免切到缺材质的贴地视角。
  const retry=$('perspective');
  retry.title='重试加载徒步材质';retry.setAttribute('aria-label',retry.title);
  retry.querySelector('span')!.textContent='重试';
  retry.onclick=()=>location.reload();
  notice('近景材质未能加载，已保留空中视角。可点右上角重试。');
 }
}

function fail(reason:string){
 $('loading').hidden=false;$('message').textContent=reason;
 $('progress').hidden=true;$('retry').hidden=false;
 document.body.classList.add('failed');
}

async function boot(){
 presentation();
 const update=(name:string,n:number)=>{
  $('message').textContent=name;$<HTMLProgressElement>('progress').value=n;
 };
 try{
  // 远山与步行材质独立加载，近景资源损坏时仍能浏览原来的真实地形。
  const [relief,textures]=await Promise.all([loadRelief(update),loadMaterials().catch(()=>undefined)]);

  update('构建三维山脊与高程剖面',.9);
  await new Promise(requestAnimationFrame);
  start(relief,textures);
 }catch(e){
  console.error(e);
  fail((e instanceof Error?e.message:'地形加载中断')+'。请检查本地文件或网络连接后重试。');
 }
}
void boot();

import {readAsset,portable} from './assets.ts';
import './styles.css';
import './atlas.css';
import {TerrainProfile} from './profile.ts';
import {Director} from './director.ts';
import type {Journey} from './passage.ts';
import {Survey} from './survey.ts';
import type {MapMode} from './types.ts';
import {AtlasMap} from './map.ts';
import {searchFeatures,lonLatToTile} from './geo.ts';
import {kindNames,type Place,type Kind,type TerrainManifest} from './types.ts';

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const isPages=import.meta.env.MODE==='pages';
let atlas:AtlasMap|undefined,places:Place[]=[],manifest:TerrainManifest|undefined;
let selected:Place|undefined,booting=false,ready=false,statusQueued=false;
let flight:Director|undefined;
let survey:Survey|undefined,mode:MapMode='elevation';
let densityNoticeTimer=0;
let profile:TerrainProfile|undefined,teachingOpen=false,automaticScale=true,manualFactor=60;
const search=$<HTMLInputElement>('search'),results=$('search-results'),dialog=$<HTMLDialogElement>('info-dialog');
const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

let overviewAbort:AbortController|undefined;
let mutedFailure=false;
function notice(message:string){$('notice-text').textContent=message;$('notice').hidden=false;}
function updateStatus(){
 if(statusQueued)return;statusQueued=true;
 setTimeout(()=>{
  statusQueued=false;
  if(!atlas||(!ready&&!booting))return;
  const s=atlas.terrain.status,el=$('load-state');
  const area=atlas.everest;
  const textured=area.active&&area.status==='ready';
  // 岩雪影像启用时换掉可能被误读为雪线的高程图例，仍保留倍率。遥感模式继续显示自己的 GIBS 来源。
  document.body.classList.toggle('summit-detail',textured);
  $('legend-heading').textContent=textured?'珠峰 · 岩雪':legendTitles[mode];
  const pending=area.active&&area.status==='loading',missing=area.active&&area.status==='failed';
  $('photo-source').hidden=mode!=='satellite'&&!pending&&!missing;
  if(pending||missing){
   $('photo-state').textContent=pending?'正在读取珠峰岩雪影像…':'珠峰影像加载失败，已保留真实高程设色';
   $('photo-retry').hidden=!missing;
  }
  if(mode==='satellite'){
   const images=atlas.surface.imagery.status;
   const sources=[images.blue?'蓝色星球 2004':'',images.landsat?'Landsat 2000–01':''].filter(Boolean).join(' / ');
   const hint=images.pending?' · 正在细化':images.failed?' · 部分回退':s.offline?' · 随包概览':'';
   $('photo-state').textContent='NASA GIBS · '+(sources||(images.pending?'读取中':'暂无可用影像'))+hint+(images.missing&&!images.pending?' · 缺图处为地形设色':'');
   $('photo-retry').hidden=!images.failed;
  }
  const hintTime=atlas.reducedDetailSince?atlas.reducedDetailSince+6500-performance.now():0;
  if(hintTime>0&&!densityNoticeTimer)densityNoticeTimer=window.setTimeout(()=>{densityNoticeTimer=0;updateStatus();},hintTime);
  el.classList.toggle('done',ready&&s.pending===0&&!atlas.isLoading()&&s.fallback===0&&hintTime<=0);
  el.classList.toggle('fallback',s.fallback>0);
  el.classList.toggle('subtle',ready);
  let message=!ready?`正在构建地形 · 已读取 ${s.loaded} 块`:atlas.isLoading()?'正在更新地形细节…':s.pending?`载入地形 · ${s.pending} 块处理中`:'真实地形已就绪';
  const moving=atlas.surface.travelling;
  $('lod-retry').hidden=!ready||!s.fallback||s.offline||s.failed>0||s.pending>0||moving||atlas.isLoading();
  if(s.fallback)message=moving&&!s.offline?'使用随包地形 · 停稳后细化':`局部使用较粗高程 · ${s.fallback} 块`;
  else if(s.offline)message=s.pending?'正在读取本地地形…':'本地数据模式 · 全国与样区可用';
  if(hintTime>0)message='帧率较低，已降低绘制密度'+(s.fallback?' · 局部使用较粗高程':'');
  $('load-message').textContent=message;
  if(!s.failed)mutedFailure=false;
  if(s.failed&&ready&&!mutedFailure)notice(portable?'部分地形文件读取失败，请检查解压后的数据目录并重试。':'部分地形未能读取。已加载内容仍可探索，请检查连接后重试。');
 },250);
}

async function json<T>(url:string):Promise<T>{
 const response=await readAsset(url,AbortSignal.timeout(30000));
 if(!response.ok)throw new Error(`无法读取 ${url}（${response.status}）`);
 return response.json();
}

// 索引或 WebGL 启动失败时，仅显示随包 NASA 历史影像，不请求公网、不伪造高程。
// 单独的二维画布不依赖 Three.js。重试后立即取消旧批次，避免异步结果干扰新地图。
async function flatOverview(parent:HTMLElement){
 const signal=(overviewAbort=new AbortController()).signal;
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const [left,top]=lonLatToTile(70,56,5),[right,bottom]=lonLatToTile(138,3,5);
 const cols=right-left+1,rows=bottom-top+1;
 canvas.width=256*cols;canvas.height=256*rows;canvas.className='flat-overview';
 canvas.setAttribute('aria-label','NASA 蓝色星球 2004 年二维历史影像');
 let cursor=0,count=0;
 await Promise.all(Array.from({length:5},async()=>{
  while(!signal.aborted&&cursor<rows*cols){
   const i=cursor++,x=i%cols,y=Math.floor(i/cols);
   try{
    const res=await readAsset('/imagery/5/'+(left+x)+'/'+(top+y)+'.jpg',AbortSignal.any([signal,AbortSignal.timeout(6500)]));
    if(!res.ok)continue;
    const img=await createImageBitmap(await res.blob());
    try{if(!signal.aborted){ctx.drawImage(img,x*256,y*256);count++;}}finally{img.close();}
   }catch{if(signal.aborted)return;}
  }
 }));
 if(!count||signal.aborted||!parent.isConnected)return;
 const credit=document.createElement('p');
 credit.textContent='二维概览 · NASA GIBS 2004'+(count===rows*cols?'':' · 部分影像缺失');
 parent.before(canvas);parent.prepend(credit);
}

async function boot(){
 if(booting)return;booting=true;ready=false;$('notice').hidden=true;
 overviewAbort?.abort();document.body.classList.remove('unavailable','is-ready');
 stopFlight();profile?.dispose();profile=undefined;
 if(atlas){atlas.dispose();atlas=undefined;}
 $('map').replaceChildren();
 $('lod-retry').hidden=true;
 $('load-state').classList.remove('done','fallback','subtle');$('load-message').textContent='读取地理目录与高程索引…';
 try{
  // 目录先独立保存；高程索引失败时仍可查询资料，不能由 Promise.all 一并丢弃成功结果。
  places=await json<Place[]>('/data/catalog.json');
  document.querySelector<HTMLElement>('.count-label')!.textContent=`${places.length} 个条目`;
  manifest=await json<TerrainManifest>('/terrain/manifest.json');
  atlas=new AtlasMap(places,manifest,p=>selectPlace(p),updateStatus,(error)=>{
   // 图形上下文丢失时需要重建渲染器，重试普通瓦片请求无法恢复画布。
   if(/WebGL/i.test(error)){ready=false;notice('三维画布连接中断，请重试以重新加载地图。');return;}
   if(!/AbortError|aborted|The operation was aborted/i.test(error))notice('部分地图数据读取失败，已加载的真实地形仍可使用。');
  },!selected&&location.hash==='#everest');
  await Promise.race([atlas.ready,new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error('地图加载超时，请重试')),45000))]);
  ready=true;document.body.classList.add('is-ready');
  survey=new Survey(atlas);
  atlas.onViewChange=()=>{
   survey?.update();
   const [lng,lat]=atlas!.center();$('coordinates').textContent=`${lng.toFixed(2)}°E · ${Math.abs(lat).toFixed(2)}°${lat<0?'S':'N'}`;
   $('compass-arrow').style.transform=`rotate(${atlas!.bearing()}deg)`;
  };
  atlas.onViewChange();
  document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach(input=>atlas!.setLayer(input.dataset.layer as Kind|'provinces',input.checked));
  atlas.onScaleChange=updateScale;
  automaticScale?atlas.autoExaggerate():atlas.exaggerate(manualFactor);
  atlas.setTeaching(teachingOpen);
  profile=new TerrainProfile($('terrain-profile'),p=>atlas?.probe(p),p=>{if(ready)atlas?.visit([p.lon,p.lat],7);});profile.setVisible(teachingOpen);
  atlas.surface.light.clouds=$('atmosphere').getAttribute('aria-pressed')==='true';
  setMapMode(mode);
  if(selected){atlas.select(selected);atlas.setDetail(true);atlas.locate(selected);}
  updateStatus();void makeInset();
 }catch(error){
  const message=error instanceof Error?error.message:'地图初始化失败';
  document.body.classList.add('unavailable');
  $('load-message').textContent='地图加载遇到问题';
  $('load-state').classList.add('done');notice(`${message}。${places.length?'可重试，或先搜索山川资料。':'请检查资料文件后重试。'}`);
  if(!atlas||!atlas.surface.meshes().length){
   const context=/webgl|context/i.test(message);
   const fallback=document.createElement('div');fallback.className='fallback-message';
   fallback.innerHTML=`<h2>${context?'当前无法启动三维地图':'地形数据暂未载入'}</h2><p>${context?'请使用支持 WebGL 2 的现代浏览器，并启用硬件加速。':'请检查本地数据文件或连接后重试。'}</p>${places.length?'<p>仍可搜索山川并阅读地理资料。</p>':''}`;
   $('map').append(fallback);
   void flatOverview(fallback);
  }
 }finally{booting=false;}
}

// 独立页面按需加载秦岭场景，全国图首屏不下载飞越用的网格，也不并行维持两套相机和画布。
function flyToQinling(summit=false){
 window.location.assign('./aotai.html'+(summit?'#summit':''));
}
$('aotai').onclick=()=>flyToQinling();

function hideResults(){results.hidden=true;search.setAttribute('aria-expanded','false');}
function renderResults(){
 const query=search.value.trim();
 const matches=query?searchFeatures(places,query):places.filter(p=>['himalaya','yangtze','everest','taishan','huangshan','wudangshan'].includes(p.id));
 const aliases=['鳌太线','鳌太穿越','鳌山','太白山','拔仙台','云上穿越','秦岭','鳌太线穿越','鳌太线云上穿越','徒步','山间徒步','鳌太线徒步','赛博穿越','鳌太线赛博穿越','重装徒步'];
 const keyword=query.replace(/[·\s]/g,'');
 const tour=keyword.length>0&&aliases.some(name=>name.includes(keyword));
 const count=matches.length+Number(tour);
 results.replaceChildren();const heading=document.createElement('div');heading.className='results-heading';heading.textContent=query?`${count} 个结果`:'从这些山川开始';results.append(heading);
 if(!count){const empty=document.createElement('p');empty.className='no-results';empty.textContent=query?'没有找到相应山川。试试“昆仑”“珠峰”或“长江”。':'地理目录仍在加载，请稍后重试。';results.append(empty);}
 for(const place of matches){const button=document.createElement('button');button.className='search-result';button.innerHTML=`<span>${escape(place.name)}</span><small>${kindNames[place.kind]}</small>`;button.onclick=()=>{selectPlace(place,true);hideResults();search.blur();};results.append(button);}
 if(tour){
  const button=document.createElement('button');
  button.className='search-result tour-result';
  button.innerHTML='<span>鳌太线 · 鳌山至太白山拔仙台</span><small>虚拟徒步</small>';
  button.onclick=()=>flyToQinling(keyword.length>=2&&('太白山'.includes(keyword)||'拔仙台'.includes(keyword)));
  results.append(button);
 }
 results.hidden=false;search.setAttribute('aria-expanded','true');
}
search.addEventListener('input',renderResults);
search.addEventListener('focus',()=>{showLayers(false);search.select();renderResults();});
document.querySelectorAll<HTMLButtonElement>('[data-search]').forEach(button=>button.onclick=()=>{
 showLayers(false);search.value=button.dataset.search!;search.focus();renderResults();
});
search.addEventListener('keydown',event=>{
 // 输入法确认候选词时也会发送回车，不能提前选中上一轮搜索结果。
 if(event.isComposing||event.keyCode===229)return;
 if(event.key==='Escape')hideResults();
 if(event.key==='ArrowDown'){event.preventDefault();results.querySelector<HTMLButtonElement>('button')?.focus();}
 if(event.key==='Enter'&&!results.hidden)results.querySelector<HTMLButtonElement>('button')?.click();
});
results.addEventListener('keydown',event=>{
 const buttons=[...results.querySelectorAll<HTMLButtonElement>('button')],i=buttons.indexOf(document.activeElement as HTMLButtonElement);
 if(event.key==='ArrowDown'){event.preventDefault();buttons[(i+1)%buttons.length]?.focus();}
 if(event.key==='ArrowUp'){event.preventDefault();if(i<=0)search.focus();else buttons[i-1].focus();}
 if(event.key==='Escape'){event.stopPropagation();search.focus();hideResults();}
});
document.addEventListener('pointerdown',event=>{if(!(event.target as Element).closest('.search-wrap'))hideResults();});
document.addEventListener('keydown',event=>{
 if(flight)return;
 if(event.key==='/'&&!(event.target instanceof HTMLInputElement)&&!dialog.open){event.preventDefault();showLayers(false);if(teachingOpen)setTeaching(false);search.focus();}
 if(event.key==='Escape'&&!dialog.open){
  if(!$('flight-menu').hidden)toggleMenu(false);
  else if(!results.hidden||event.target===search){hideResults();search.blur();}
  else if(teachingOpen)setTeaching(false);
  else if(!$('explore-panel').hidden)showLayers(false);
  else closeDetail();
 }
});

function selectPlace(place:Place,locate=false){
 toggleMenu(false);selected=place;hideResults();showLayers(false);setTeaching(false);clearVisits();
 $('detail').scrollTop=0;
 const checkbox=document.querySelector<HTMLInputElement>(`[data-layer="${place.kind}"]`);
 if(checkbox&&!checkbox.checked){checkbox.checked=true;atlas?.setLayer(place.kind,true);}
 atlas?.select(place);
 $('detail').hidden=false;document.body.classList.add('detail-open');atlas?.setDetail(true);
 $('detail').innerHTML=`<div class="detail-top"><span class="detail-kind">${kindNames[place.kind]}</span><button class="detail-close" aria-label="关闭详情">×</button></div>
 <h2>${escape(place.name)}</h2>${place.schematic?'<span class="schematic">'+(place.kind==='range'?'山脉走向示意':'地貌标签 · 非精确边界')+'</span>':''}
 ${place.elevation!==undefined?`<div class="detail-elevation"><strong>${place.elevation.toLocaleString('zh-CN',{maximumFractionDigits:2})}</strong><span>米 · 真实海拔</span></div>`:''}
 <button class="locate-button">定位，观察地形</button>
 ${place.id==='qinling'?'<button class="tour-detail">进入鳌太线 · 赛博穿越　▸</button>':''}
 <p class="summary">${escape(place.summary)}</p><dl>${place.facts.map(f=>`<div><dt>${escape(f.label)}</dt><dd>${escape(f.value)}</dd></div>`).join('')}</dl>
 ${place.id==='everest'?'<p class="river-note">这里标注的是公布的雪面高程。科考模式读取当地约 34 米间距的高程网格，峰顶附近的网格估值会偏低。</p>':''}
 ${place.kind==='river'?'<p class="river-note">'+(place.id==='yangtze'?'宜宾至入海口采用 OpenStreetMap 真实河道，上游采用 '+(isPages?'Natural Earth 概略线形。':'HydroRIVERS。'):isPages?'采用 Natural Earth 1∶1000 万概略河道。':'主要采用 HydroRIVERS 约 500 米源网格派生河网。')+'数据可能与局部河谷有偏差，覆盖限制见来源说明。</p>':''}
 <details class="detail-sources"><summary>查看条目来源与说明</summary>${place.sources.map(s=>`<a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${escape(s.title)}</a>`).join('')}</details>
 <button class="back-layers">返回图层与探索</button>`;
 const flight=$('detail').querySelector<HTMLButtonElement>('.tour-detail');
 if(flight)flight.onclick=()=>flyToQinling();

 $('detail').querySelector<HTMLButtonElement>('.detail-close')!.onclick=closeDetail;
 $('detail').querySelector<HTMLButtonElement>('.back-layers')!.onclick=()=>showLayers(true);
 $('detail').querySelector<HTMLButtonElement>('.locate-button')!.onclick=()=>{if(ready)atlas?.locate(place);else notice('地图尚未就绪，待地形加载完成后可定位。');};
 if(locate&&ready)atlas?.locate(place);
}
function closeDetail(){
 selected=undefined;atlas?.select();$('detail').hidden=true;document.body.classList.remove('detail-open');atlas?.setDetail(false);
}
function showLayers(open:boolean){
 if(open){closeDetail();setTeaching(false);hideResults();}
 $('explore-panel').hidden=!open;document.body.classList.toggle('layers-open',open);
 $('panel-toggle').setAttribute('aria-expanded',String(open));atlas?.requestLayout();
}
function clearVisits(){
 document.querySelectorAll('[data-visit],[data-step]').forEach(el=>el.classList.remove('active'));
}

function toggleMenu(show:boolean){
 if(show){hideResults();showLayers(false);closeDetail();setTeaching(false);}
 $('flight-menu').hidden=!show;
 $('fly-open').setAttribute('aria-expanded',String(show));
 document.body.classList.toggle('routes-open',show);
 atlas?.requestLayout();
}
function stopFlight(){
 if(!flight)return;
 flight.dispose();flight=undefined;
 if(!automaticScale)atlas?.exaggerate(manualFactor);
 atlas?.select();atlas?.requestLayout();
}
$('fly-open').onclick=()=>toggleMenu(!!$('flight-menu').hidden);
$('fly-close').onclick=()=>toggleMenu(false);
document.addEventListener('pointerdown',e=>{
 if(!$('flight-menu').hidden&&!(e.target as HTMLElement).closest('#fly-open,#flight-menu'))toggleMenu(false);
});
document.querySelectorAll<HTMLButtonElement>('[data-route]').forEach(button=>button.onclick=()=>useMap(a=>{
 const route=button.dataset.route as Journey;
 toggleMenu(false);clearVisits();hideResults();closeDetail();setTeaching(false);
 if(mode==='science')setMapMode('elevation');
 if(route==='yangtze'){
  document.querySelector<HTMLInputElement>('[data-layer=river]')!.checked=true;a.setLayer('river',true);
 }
 if(route==='everest'){
  document.querySelector<HTMLInputElement>('[data-layer=peak]')!.checked=true;a.setLayer('peak',true);
  a.select(places.find(p=>p.id==='everest'));
 }
 try{
  flight=new Director(a,route,stopFlight);
  a.autoExaggerate();
  a.renderer.domElement.focus({preventScroll:true});
 }catch{notice('导览数据未能完整连接，请重试或改用自由飞行。');}
}));
function useMap(action:(map:AtlasMap)=>void){if(ready&&atlas)action(atlas);else notice('真实地图正在准备中，请稍后重试。');}
$('home').onclick=()=>{
 stopFlight();toggleMenu(false);closeDetail();showLayers(false);setTeaching(false);clearVisits();search.value='';hideResults();useMap(a=>a.home());
};
document.querySelector<HTMLButtonElement>('.brand')!.onclick=()=>$('home').click();
$('top-view').onclick=()=>useMap(a=>a.view('top'));
$('tilt-view').onclick=()=>useMap(a=>a.view('tilt'));
$('north-view').onclick=()=>useMap(a=>a.view('north'));
$('zoom-in').onclick=()=>useMap(a=>a.zoomBy(1));
$('zoom-out').onclick=()=>useMap(a=>a.zoomBy(-1));
$('islands').onclick=()=>{closeDetail();clearVisits();showLayers(false);setTeaching(false);useMap(a=>a.visit([114,12],4.8,24));};
$('panel-toggle').onclick=()=>showLayers(!!$('explore-panel').hidden);
$('panel-close').onclick=()=>showLayers(false);
document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach(input=>input.onchange=()=>atlas?.setLayer(input.dataset.layer as Kind|'provinces',input.checked));
const legendTitles:Record<MapMode,string>={elevation:'海拔 / m',natural:'自然地形',satellite:'历史影像',science:'地形等高线'};
function setMapMode(value:MapMode){
 mode=value;
 document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>{
  const active=b.dataset.mode===mode;
  b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
  document.body.classList.toggle(b.dataset.mode!,active);
 });
 $('photo-source').hidden=mode!=='satellite';
 $('survey').hidden=mode!=='science';
 $('atmosphere').hidden=mode==='science';
 $('legend-heading').textContent=legendTitles[mode];
 atlas?.color(mode);survey?.clear();atlas?.requestLayout();updateStatus();
}
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>button.onclick=()=>setMapMode(button.dataset.mode as MapMode));
$('lod-retry').onclick=()=>atlas?.surface.retryDetails();
$('photo-retry').onclick=()=>{
 if(mode==='satellite')atlas?.surface.retryImages();
 else atlas?.everest.retry();
 updateStatus();
};
$('atmosphere').onclick=()=>useMap(a=>{
 a.surface.light.clouds=!a.surface.light.clouds;
 $('atmosphere').setAttribute('aria-pressed',String(a.surface.light.clouds));a.requestLayout();
});
function updateScale(value:number,automatic:boolean){
 const label=`${Number(value.toFixed(1))}×`;$('exaggeration-value').textContent=label;$('current-exaggeration').textContent=`垂直夸张 ${label}`;
 $<HTMLInputElement>('exaggeration').value=String(value);$('auto-scale').textContent=`随缩放调整：${automatic?'开启':'关闭'}`;$('auto-scale').setAttribute('aria-pressed',String(automatic));
 $('scale-status').textContent=`垂直夸张 ${label} · ${automatic?'自动':'固定'}`;
 $('current-exaggeration').title=automatic?'随缩放调整':'手动固定';
}
$<HTMLInputElement>('exaggeration').oninput=event=>{
 automaticScale=false;manualFactor=Number((event.target as HTMLInputElement).value);atlas?.exaggerate(manualFactor);
};
$('auto-scale').onclick=()=>{
 automaticScale=!automaticScale;
 if(automaticScale)atlas?.autoExaggerate();
 else{manualFactor=Number($<HTMLInputElement>('exaggeration').value);atlas?.exaggerate(manualFactor);}
};
function setTeaching(on:boolean){
 if(on){showLayers(false);clearVisits();}
 teachingOpen=on;$('teaching-panel').hidden=!on;document.body.classList.toggle('teaching-open',on);$('lesson-toggle').setAttribute('aria-pressed',String(on));atlas?.setTeaching(on);profile?.setVisible(on);
}
$('lesson-toggle').onclick=()=>{
 if(!teachingOpen){search.value='';closeDetail();setTeaching(true);useMap(a=>a.home());}else setTeaching(false);
};
$('teaching-close').onclick=()=>setTeaching(false);
const stepViews:{center:[number,number];zoom:number}[]=[{center:[90,33],zoom:5.8},{center:[104.1,30.7],zoom:6.5},{center:[115.5,31.2],zoom:6.3}];
document.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button=>button.onclick=()=>{
 const step=stepViews[Number(button.dataset.step)-1];useMap(a=>a.visit(step.center,step.zoom));
 document.querySelectorAll('[data-step]').forEach(b=>b.classList.toggle('active',b===button));
});
// 四个观察点分别给高原、盆缘、峡谷和平原留出合适的上下文。所有视角仍可随时拖动接管。
// 三峡取自本地 OSM 长江主干线的实际节点。华北视角覆盖太行山、海河、黄河口与渤海。
const visits:Record<string,{center:[number,number];zoom:number;id:string;polar:number;bearing:number}>={
 plateau:{center:[90,33],zoom:7.4,id:'tibetan-plateau',polar:61,bearing:-22},
 basin:{center:[104.1,30.7],zoom:7.3,id:'sichuan-basin',polar:51,bearing:28},
 gorges:{center:[110.7781291,30.9506535],zoom:11.2,id:'yangtze',polar:61,bearing:53},
 plain:{center:[116.4,37.5],zoom:6.8,id:'north-china-plain',polar:44,bearing:18}
};
document.querySelectorAll<HTMLButtonElement>('[data-visit]').forEach(button=>button.onclick=()=>{
 const visit=visits[button.dataset.visit!];search.value='';closeDetail();setTeaching(false);atlas?.select(places.find(p=>p.id===visit.id),visit.center);
 useMap(a=>a.visit(visit.center,visit.zoom,visit.polar,visit.bearing));
 document.querySelectorAll('[data-visit]').forEach(b=>b.classList.toggle('active',b===button));
 showLayers(false);
});
$('retry').onclick=()=>{mutedFailure=false;if(ready&&atlas){atlas.refreshTerrain();$('notice').hidden=true;}else void boot();};
$('notice-close').onclick=()=>{mutedFailure=true;$('notice').hidden=true;};
$('dialog-close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});

function openDialog(html:string){$('dialog-content').innerHTML=html;dialog.showModal();}
$('sources-open').onclick=()=>{
 openDialog(`<span class="eyebrow">DATA & METHODOLOGY</span><h2>数据来源与说明</h2>
 <p>这是面向全国至区域尺度的地理探索图。地形来自真实高程，山脉线条为明确标注的走向示意。基础资料获取于 2026 年 11 月 26 日，秦岭鳌太区域在 2026 年 12 月 12 日补充了 237 块高程瓦片，2026 年 12 月 15 日增加珠峰周边 85 块及全国卫星概览。</p>
 <div class="source-item"><h3>地形 · Mapzen Terrain Tiles</h3><p>低层级为 GMTED / ETOPO1，高层级主要为 SRTM；256 × 256 Terrarium 瓦片，水平投影 EPSG:3857，高程单位米。SRTM 原始高程以 EGM96 为基准。瓦片像素间距不是测量精度，不宣称全国统一 30 米精度。</p><p><a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">AWS 公开数据</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">许可与 USGS / NOAA 署名</a></p></div>
 <div class="source-item"><h3>河流 · ${isPages?'Natural Earth':'HydroRIVERS'} / OpenStreetMap</h3><p>长江宜宾至入海口采用 OpenStreetMap 关系 9392345（v68，2026-07-16），保留 65 条主干的原始节点，覆盖三峡。${isPages?'其余河段使用 Natural Earth 1∶1000 万概略线形。金沙江和宜宾附近保留原始接缝，飞越镜头跨过缺口。':'其它主体采用 HydroRIVERS v1 的 15 角秒（赤道约 500 米）源网格派生河网；珠江两处分汊补充 Natural Earth 真实线形。'}珠江与海河按实际干支流集合表示，不造连接线。部分源头与下游仍有覆盖限制，局部河谷匹配存在误差。</p><p>${isPages?'<a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth 公共领域</a>':'<a href="https://www.hydrosheds.org/products/hydrorivers" target="_blank" rel="noopener">HydroRIVERS 专门许可</a>'} · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors / ODbL</a> · <a href="./data/rivers.geojson" download>下载本页河网</a> · <a href="./${isPages?'data-sources':'river-data'}.md" target="_blank">加工与覆盖记录</a></p></div>
 <div class="source-item"><h3>海岸、湖泊与边界 · Natural Earth</h3><p>1∶1000 万比例尺，公共领域数据；采用源数据的中国视角边界与省界。z10 起收起概略国界描边，避免当作峰顶分界。自然陆地保留台湾、海南及来源包含的岛屿，南海位置附图沿用同一源几何。小岛受比例尺限制，不宣称官方标准地图或岛礁测绘完整性。</p><p><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">使用许可</a> · <a href="https://www.naturalearthdata.com/about/disputed-boundaries-policy/" target="_blank" rel="noopener">边界口径</a></p></div>
 <div class="source-item"><h3>山脉、山峰与地貌</h3><p>${places.length} 个条目分别保留参考来源。山脉走向和地貌标签用于全国尺度理解，不是测绘边界；峰顶位置为公开坐标定位，海拔使用条目所列核实值。自然模式为遥感概览辅助下的高程配色与晕渲，不代表植被分类。</p><p><a href="./catalog-sources.md" target="_blank">逐项资料与坐标限制</a></p></div>
 <div class="source-item"><h3>三级阶梯与高程剖面</h3><p>全国默认 60× 展示，放大逐步回到 1×；当前倍率始终可见。512 点剖面从本地 z6 DEM 采样，真实米值独立于显示倍率。过渡山系为概略走向，非精确界线；源数据中的 4 个负值样点保留并提示。</p><p><a href="./terrain-presentation.md" target="_blank">加工、来源与历史验证记录</a></p></div>
 <div class="source-item"><h3>地形网格与显示处理</h3><p>立体网格由真实 DEM 面积降采样生成。全国尺度用较宽的窗口平衡稀疏网格的采样误差，细节晕渲读取同一份高程。画面中的侧光用于辨认坡向，非实时日照。深青色邻区仍保留原有起伏与跨境河流，区域色差仅为阅读辅助。</p><p>长江三峡附近的源瓦片包含孤立异常高低点。z10–12 仅在显示时比较 5 × 5 邻域，对显著离群的像素取邻域中位样本，未重写原始瓦片、剖面或峰顶海拔。可能遗漏异常或削弱极窄山脊，不能用于测量或导航。</p><p><a href="./data-sources.md" target="_blank">数据范围与加工</a> · <a href="./terrain-attribution.md" target="_blank">地形数据署名</a> · <a href="./three-license.txt" target="_blank">Three.js 许可</a></p></div>
 <div class="source-item"><h3>珠峰近景 · Sentinel-2</h3>
 <p>地貌和自然模式在珠峰近景叠加 2025 年 1 月 31 日的 Sentinel-2B L2A 影像。可见光原始采样间距为 10 米，辅助分色的短波红外为 20 米。UTM 45N 两幅影像拼接后投影到地形网格，色调和模拟侧光用于辨认岩壁、积雪与冰川。这里展示的是历史观测。</p>
 <p>1 倍时使用原始地形比例。峰顶附近 z12 高程采样间距约 34 米，陡壁会拉伸，网格最高点与公布雪面高程有差异。地形与岩雪影像的年代、分辨率和定位误差不同。</p>
 <p>Contains modified Copernicus Sentinel data 2025</p>
 <p><a href="https://registry.opendata.aws/sentinel-2-l2a-cogs/" target="_blank" rel="noopener">影像目录</a> · <a href="https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice" target="_blank" rel="noopener">使用许可</a> · <a href="./imagery/everest.json" target="_blank" rel="noopener">本地加工清单</a></p></div>
 <div class="source-item"><h3>卫星影像 · NASA GIBS</h3>
 <p>感谢 NASA 全球影像浏览服务 GIBS 与地球科学数据和信息系统 ESDIS 提供影像。全国随包 106 张 Blue Marble Next Generation 概览，来自 2004 年的月合成系列。联网在 z7–8 补充 Blue Marble，z9–12 使用 Landsat WELD 全球年度真彩色合成（GIBS 起始标识 2000-12-01，对应 2000 年 12 月至 2001 年 11 月）。两者均为历史影像，观测期、拼缝、云和水域可能与地形及河网不一致。无观测值时保留可用概览。</p>
 <p>自然模式参考概览色相、坡度与高度模拟岩面及雪线。流云、波光是视觉效果。科考模式的坡度、坡向和剖面取自当前网格，与垂直倍率无关；直线两端距离为沿地图投影线分段估算，不能用于实地导航。</p>
 <p><a href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noopener">GIBS 使用说明</a> · <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/" target="_blank" rel="noopener">Blue Marble</a> · <a href="https://worldview.earthdata.nasa.gov/?t=2000-12-01&amp;l=Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual" target="_blank" rel="noopener">Landsat WELD</a> · <a href="https://lpdaac.usgs.gov/documents/2014/GWELD_User_Guide_V31.pdf" target="_blank" rel="noopener">合成周期</a> · <a href="./imagery/manifest.json" target="_blank">影像清单</a></p></div>
 <div class="source-item"><h3>加载与精度</h3><p>全国本地基础瓦片到 z6，五处样区、16 处名山和鳌太飞越区域最高 z12，珠峰周边另含 85 块 z11–12。沿长江主干补充 1,331 块 z8–11，连续飞行优先用随包数据，停稳后再细化。原四座山峰较大周边另存至 z10；${portable?'离线版不向外请求瓦片。':'其它区域联网按视窗加载到 z12。'}失败时使用真实父级瓦片，显示降级状态。地形夸张只影响视觉，不修改条目海拔。</p><p class="source-meta">本地 DEM：${manifest?Object.keys(manifest.tiles).length:'—'} 块 · ${manifest?(manifest.bytes/1048576).toFixed(1):'—'} MiB。${manifest?.codec==='SCG1'?'压缩版用差分和位平面压缩，z12 全部 256 × 256 米值逐点保留，余级为 64 或 128 像元的面积降采样，按 0.25 米编码。':'原始 Terrarium PNG。'}浏览器按相机距离选择四叉树瓦片，最多 160 块。远处网格每边 64 段，z10 起 128 段，原生 z12 细节可达 256 段，纹理 256 像素；网格间距与瓦片像素间距不同，不宣称全部源像素均构成顶点。</p><label class="offline-control"><input type="checkbox" id="offline" ${atlas?.terrain.status.offline?'checked':''} ${portable?'disabled':''}>${portable?'离线版只使用随包数据':'仅使用本地数据（可检查断网回退）'}</label><p class="source-meta">无 API Key、无付费地图服务。Three.js 直接渲染真实高程网格，并负责相机、光照与拾取；${portable?'外部参考资料链接需要联网。':'按需下载仍依赖公开端点的可用性。'}</p><details><summary>运行情况（排查加载与性能）</summary><pre id="runtime-stats">${escape(JSON.stringify(atlas?.metrics()||{},null,2))}</pre><p class="source-meta">帧时间取最近连续渲染的帧间隔；JS 堆内存不包含 GPU，不能替代完整性能分析。</p></details></div>`);
 $<HTMLInputElement>('offline').onchange=event=>atlas?.refreshTerrain((event.target as HTMLInputElement).checked);
};
$('steps-open').onclick=()=>{closeDetail();setTeaching(true);useMap(a=>a.home());};
$('teaching-info').onclick=()=>openDialog(`<span class="eyebrow">READ THE TERRAIN</span><h2>阶梯格局与真实剖面</h2><p>剖面沿地图白色折线，从82°E、33°N经过青藏高原、四川盆地、巫山附近至121.4°E、31.2°N；不是纬线或长江河道。512点来自本地Mapzen Terrarium z6瓦片，沿线源像素间距约2千米、剖面点间约7.4千米。纵轴使用真实米值，横纵轴比例不同，曲线未按阶梯塑形。</p><p>源DEM在约120°E附近有4个负值样点，最低约−54米，不能解释为已核实的地面洼地；保留异常并提示，不补造高程。细窄峰谷不能从此全国尺度剖面精确判断。</p><p>棕色与蓝绿色过渡山系为教学走向示意，复用已核对的山脉概略轴线，巫山、雪峰山补充区域示意；未将阶梯划成三个固定海拔面。</p><p><a href="./data/profile.json" target="_blank">下载剖面米值与源瓦片校验记录</a> · <a href="./data/steps.geojson" target="_blank">下载过渡山系示意与来源</a></p><p>从青藏高原出发，地势总体向东逐级降低。阶梯是区域地貌格局，不能仅按某一个海拔阈值划出精确边界。</p>
 <div class="step-card"><strong>Ⅰ</strong><div><h3>青藏高原为主体</h3><p>第一阶梯以高原与高山为主，昆仑山—祁连山—横断山一带连接第二阶梯。高程设色中的浅灰与灰白区帮助辨认高海拔地势。</p></div></div>
 <div class="step-card"><strong>Ⅱ</strong><div><h3>高原与盆地相间</h3><p>内蒙古高原、黄土高原、云贵高原与塔里木、准噶尔、四川盆地等组成复杂的地貌组合。山地包围盆地，河流沿低地穿行。</p></div></div>
 <div class="step-card"><strong>Ⅲ</strong><div><h3>东部平原与丘陵</h3><p>大兴安岭—太行山—巫山—雪峰山一线以东，以东北、华北、长江中下游平原及丘陵为主，主要大河流向东部海洋。</p></div></div>
 <p class="source-meta">参考：<a href="https://www.locpg.gov.cn/zggq/2014-01/04/c_125956312_2.htm" target="_blank" rel="noopener">中国地形与山脉走向</a>。切换到 1× 可观察未经垂直夸张的真实比例。</p>`);

async function makeInset(){
 try{
  const data=await json<{features:{geometry:{type:string;coordinates:number[][][][]|number[][][]}}[]}>('/data/land.geojson');
  const svg=$('island-svg');svg.querySelectorAll('path').forEach(p=>p.remove());
  for(const feature of data.features){
   const polygons=feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates as number[][][][]:[feature.geometry.coordinates as number[][][]];
   for(const polygon of polygons){
    if(!polygon.some(ring=>ring.some(([x,y])=>x>=105&&x<=126&&y>=0&&y<=23)))continue;
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',polygon.map(ring=>'M'+ring.map(([x,y])=>`${x},${-y}`).join('L')+'Z').join(''));
    path.setAttribute('fill','#769883');path.setAttribute('stroke','#acc2a3');path.setAttribute('stroke-width','.06');path.setAttribute('fill-rule','evenodd');svg.append(path);
   }
  }
 }catch{ $('islands').title='附图数据加载失败，仍可点击定位南海区域'; }
}
void boot();

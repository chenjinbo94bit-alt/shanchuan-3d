import {readAsset} from './assets.ts';
import {validateProfile,nearestSample,type ProfileData,type ProfileSample} from './presentation.ts';
export class TerrainProfile {
 private data?:ProfileData;private controller?:AbortController;private index=0;private visible=true;
 private resize?:ResizeObserver;
 private width=0;private height=0;
 private x=(km:number)=>40+km/this.data!.samples.at(-1)!.km*(this.width-53);
 private y=(h:number)=>this.height-20-(h+200)/6200*(this.height-33);
 constructor(private root:HTMLElement,private onProbe:(p?:ProfileSample)=>void,private onLocate:(p:ProfileSample)=>void){void this.load();}
 async load(){
  this.resize?.disconnect();this.controller?.abort();const controller=this.controller=new AbortController();
  this.root.innerHTML='<p class="profile-loading" role="status">正在读取真实 DEM 剖面…</p>';
  try{
   const r=await readAsset('/data/profile.json',AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]));if(!r.ok)throw new Error(`HTTP ${r.status}`);
   const data=validateProfile(await r.json());if(controller.signal.aborted)return;this.data=data;this.render();
  }catch(e){
   if(controller.signal.aborted)return;
   // 剖面失败只影响此组件，主地图仍可操作；不生成占位曲线冒充采样。
   this.root.innerHTML='<p class="profile-error" role="alert">剖面数据未能读取，地图仍可探索。<button type="button">重试剖面</button></p>';
   this.root.querySelector('button')!.onclick=()=>void this.load();
  }
 }
 private render(){
  const samples=this.data!.samples,total=samples.at(-1)!.km;
  this.root.innerHTML=`<div class="profile-readout" aria-live="off"></div>
    <svg class="profile-chart" role="img" aria-label="沿地图白色折线的真实高程剖面，横轴公里，纵轴米"></svg>
    <div class="profile-interaction"><label for="profile-position">西 → 东</label><input id="profile-position" type="range" min="0" max="${samples.length-1}" step="1" value="0" aria-label="沿剖面选择采样点"><button class="profile-locate">定位采样点 ↗</button></div>
    <p class="profile-footnote">白线沿途 512 点 · z6 DEM · 海拔以米计，横纵比例不同</p>`;
  const slider=this.root.querySelector<HTMLInputElement>('#profile-position')!;
  slider.oninput=()=>this.select(Number(slider.value));
  this.root.querySelector<HTMLButtonElement>('.profile-locate')!.onclick=()=>this.onLocate(samples[this.index]);
  const svg=this.root.querySelector<SVGSVGElement>('svg')!;
  const probe=(e:PointerEvent)=>{
   const r=svg.getBoundingClientRect(),fraction=(e.clientX-r.left-40)/(r.width-53);
   const index=nearestSample(samples,Math.max(0,Math.min(total,fraction*total)));
   if(index!==this.index)this.select(index);
  };
  svg.onpointermove=e=>{if(e.pointerType!=='touch'||e.buttons)probe(e);};
  svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);probe(e);};
  // 用容器的真实像素坐标重新投影 512 个样点，保证窄屏的文字和圆形指示点不被水平压扁。
  this.resize=new ResizeObserver(([entry])=>{
   const {width,height}=entry.contentRect;
   if(!width||!height)return;
   this.width=width;this.height=height;
   const x=this.x,y=this.y;
   const line=samples.map((s,i)=>`${i?'L':'M'}${x(s.km).toFixed(2)},${y(s.elevation).toFixed(2)}`).join(' ');
   const grid=[0,2000,4000,6000].map(h=>`<line x1="40" x2="${width-13}" y1="${y(h)}" y2="${y(h)}" class="profile-grid"/><text x="34" y="${y(h)+3}" text-anchor="end">${h.toLocaleString()}</text>`).join('');
   const ticks=(width<520?[0,1000,2000]:[0,1000,2000,3000]).map(km=>`<text x="${x(km)}" y="${height-4}" text-anchor="middle">${km.toLocaleString()}</text>`).join('');
   svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
   svg.innerHTML=`<defs><linearGradient id="profile-fill" x1="0%" y1="0%" x2="0%" y2="100%">
     <stop stop-color="#fcf2db" stop-opacity=".74"/><stop offset=".47" stop-color="#d09761" stop-opacity=".54"/>
     <stop offset=".84" stop-color="#d8c574" stop-opacity=".36"/><stop offset="1" stop-color="#78b684" stop-opacity=".3"/>
    </linearGradient></defs>
    ${grid}<path d="${line} L${x(total)},${height-20} L40,${height-20} Z" fill="url(#profile-fill)"/><path d="${line}" class="profile-outline"/>
    <text x="40" y="9">海拔 / 米</text>${ticks}<text x="${width-12}" y="${height-4}" text-anchor="end">${Math.round(total).toLocaleString()} km</text>
    <line id="profile-cursor" y1="10" y2="${height-19}"/><circle id="profile-dot" r="3.6"/>`;
   this.select(this.index);
  });
  this.resize.observe(svg);
 }
 private select(index:number){
  if(!this.data||!this.width)return;
  this.index=index;const p=this.data.samples[index],x=this.x(p.km),y=this.y(p.elevation);
  const cursor=this.root.querySelector('#profile-cursor')!;cursor.setAttribute('x1',String(x));cursor.setAttribute('x2',String(x));
  const dot=this.root.querySelector('#profile-dot')!;dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));
  const input=this.root.querySelector<HTMLInputElement>('#profile-position')!;input.value=String(index);input.setAttribute('aria-valuetext',`${Math.round(p.km)}公里，海拔${Math.round(p.elevation)}米`);
  this.root.querySelector('.profile-readout')!.innerHTML=`<strong>${Math.round(p.elevation).toLocaleString()} <small>米</small></strong><span>距起点 ${Math.round(p.km).toLocaleString()} km</span><span>${p.lon.toFixed(2)}°E · ${p.lat.toFixed(2)}°N</span>${p.elevation<0?'<span class="sample-warning">源 DEM 负值，待核验</span>':''}`;
  if(this.visible)this.onProbe(p);
 }
 setVisible(on:boolean){this.visible=on;if(!on)this.onProbe();else if(this.data)this.onProbe(this.data.samples[this.index]);}
 dispose(){this.resize?.disconnect();this.controller?.abort();this.onProbe();}
}

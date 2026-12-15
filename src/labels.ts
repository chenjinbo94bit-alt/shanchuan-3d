import * as THREE from 'three';
import type {Place,Kind} from './types.ts';
import {toWorld} from './scene-geo.ts';
import type {ProfileSample} from './presentation.ts';
import type {Surface} from './surface.ts';

type Rect={x:number;y:number;w:number;h:number};
type Entry={place:Place;element:HTMLButtonElement;point:THREE.Vector3;original:[number,number];extra:[number,number][];last:number;rank:number;visible:boolean};
// 仅山脉以及概略地貌允许移动文字锚点。山脉限定在已标注的轴线，地貌只在取景范围中心附近寻找空位。
function candidates(place:Place){
 if(place.kind==='range'&&place.path){
  const [lon,lat]=place.center;
  const dist=([x,y]:[number,number])=>(lon-x)**2+(lat-y)**2;
  return [...place.path].sort((a,b)=>dist(a)-dist(b)).slice(0,7).map(point=>toWorld(...point));
 }
 if(place.kind==='landform'){
  const [lon,lat]=place.center,[w,s,e,n]=place.bounds,dx=(e-w)*.12,dy=(n-s)*.18;
  return [toWorld(lon,Math.min(n,lat+dy)),toWorld(lon,Math.max(s,lat-dy)),toWorld(Math.max(w,lon-dx),lat),toWorld(Math.min(e,lon+dx),lat)];
 }
 return [];
}
const overview=['tibetan-plateau','everest','yangtze','yellow','tarim-basin','sichuan-basin','northeast-plain',
 'tianshan','taishan','north-china-plain','greater-khingan','himalaya','inner-mongolian-plateau','qilian','yungui-plateau',
 'pearl','kunlun','qinling','huangshan','yushan','altai','amur','hengduan','changbai','k2','nanling','wuyi','songhua'];
const profileContext=new Set(['tarim-basin','sichuan-basin','kunlun','qilian','tianshan','yellow','yangtze','greater-khingan','northeast-plain','qinling']);
export class Labels {
 private entries:Entry[]=[];
 private layout='';private reserved:Rect[]=[];
 private enabled=new Set<Kind>(['range','peak','river','landform']);
 private selected='';private teaching=false;private probe?:ProfileSample;
 private probeElement=document.createElement('div');
 readonly root=document.createElement('div');
 constructor(private camera:THREE.PerspectiveCamera,private surface:Surface,container:HTMLElement,places:Place[],select:(p:Place)=>void,hover:(id:string)=>void){
  this.root.className='terrain-labels';container.append(this.root);
  for(const place of places){
   const element=document.createElement('button');element.type='button';element.className=`map-label label-hidden ${place.kind}`;
   const dot=document.createElement('span');dot.className='label-dot';dot.ariaHidden='true';
   const text=document.createElement('span');text.textContent=place.name;text.className='label-name';
   element.append(dot,text);element.setAttribute('aria-label',`查看${place.name}`);
   element.tabIndex=-1;element.dataset.place=place.id;
   if(place.id==='everest'){
    const altitude=document.createElement('small');altitude.textContent=`${place.elevation!.toLocaleString('zh-CN')} m`;
    text.append(altitude);
   }
   element.addEventListener('click',e=>{e.stopPropagation();select(place);});element.addEventListener('mouseenter',()=>hover(place.id));element.addEventListener('mouseleave',()=>hover(''));
   if(place.guide)element.classList.add('step-label');
   this.root.append(element);
   const [x,z]=this.surface.style.anchor(place),order=overview.indexOf(place.id);
   const rank=place.guide?-1:order>=0?order:50+place.priority;
   this.entries.push({place,element,point:new THREE.Vector3(x,0,z),original:[x,z],extra:candidates(place),last:-1,rank,visible:false});
  }
  this.sort();
 }
 private sort(){
  this.entries.sort((a,b)=>Number(b.place.id===this.selected)-Number(a.place.id===this.selected)||a.rank-b.rank);
 }
 setTeaching(on:boolean){this.teaching=on;}
 setProbe(point?:ProfileSample){
  this.probe=point;this.probeElement.className='profile-map-probe';
  this.probeElement.textContent=point?`${Math.round(point.elevation).toLocaleString()} 米`:'';
  this.probeElement.hidden=!point;if(!this.probeElement.parentElement)this.root.append(this.probeElement);
 }
 setSelected(id:string,center?:[number,number]){
  this.selected=id;
  for(const {place,element,point,original} of this.entries){
   const chosen=place.id===id;element.classList.toggle('selected',chosen);
   // 长江跨越数千千米。三峡观察点使用该段的真实河道锚点，离开观察点后恢复全国位置。
   const [x,z]=chosen&&center?this.surface.style.anchor(place,center):original;
   point.set(x,0,z);
  }
  this.sort();
 }
 setHovered(id:string){this.entries.forEach(e=>e.element.classList.toggle('hovered',e.place.id===id));}
 setEnabled(kind:Kind,on:boolean){on?this.enabled.add(kind):this.enabled.delete(kind);}
 private occluded(point:THREE.Vector3){
  const c=this.camera.position;
  // 靠近地名的视线更容易遇到山脊，检查点集中到靠近地面的这一端。
  for(let i=1;i<=12;i++){
   const t=(i/13)**2;
   const height=this.surface.sample(point.x+(c.x-point.x)*t,point.z+(c.z-point.z)*t);
   if(height>point.y+(c.y-point.y)*t+.12)return true;
  }
  return false;
 }
 update(width:number,height:number,zoom:number){
  const mobile=width<760,wide=width>=1400;
  const limit=zoom<4.34?(mobile?9:width<1100?14:wide?23:20):zoom<5.2?29:60;
  // 控件尺寸只在窗口和面板状态变化时读取，避免拖动中交替触发 DOM 布局与写入。
  const layout=`${width}/${height}/${document.body.className}`;
  if(layout!==this.layout){
   this.layout=layout;
   this.reserved=[...document.querySelectorAll<HTMLElement>('.camera-tools,#detail,#explore-panel,#islands,.journeys,#teaching-panel,.elevation-legend,.atlas-dock,#survey,#photo-source,#flight-menu,#passage')]
    .map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>({x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}));
  }
  const used=[...this.reserved],projected=new THREE.Vector3(),pin=new THREE.Vector3();
  const head=mobile&&height>510?116:height<510?50:87;
  // 采样点有固定经纬度。先为标记及其米值留位置，再让地貌文字选择附近的空位。
  if(this.probe){
   const [x,z]=toWorld(this.probe.lon,this.probe.lat),p=projected.set(x,this.surface.sample(x,z)+.15,z).project(this.camera);
   const px=(p.x+1)*width/2,py=(1-p.y)*height/2;
   this.probeElement.hidden=!this.teaching||p.z< -1||p.z>1||px<0||px>width||py<60||py>height;
   if(!this.probeElement.hidden){
    const below=!mobile&&(py<head+38||used.some(r=>Math.abs(px-r.x)<r.w/2+44&&Math.abs(py-22-r.y)<r.h/2+16));
    used.push({x:px,y:py,w:16,h:16});
    if(!mobile)used.push({x:px,y:py+(below?22:-22),w:88,h:30});
    this.probeElement.classList.toggle('below',below);
    this.probeElement.style.transform=`translate(${px}px,${py}px) translate(-50%,${mobile?'-50%':below?'32%':'-132%'})`;
   }
  }
  let shown=0;
  for(const entry of this.entries){
   const {place,element,point}=entry,chosen=place.id===this.selected;
   let eligible=place.guide?this.teaching&&zoom<6.5:this.enabled.has(place.kind);
   // 开启阶梯讲解时为探针和过渡带留出空间，避免同一高原同时以普通标签和阶梯标签出现。
   if(this.teaching&&zoom<5.5&&!place.guide&&(!profileContext.has(place.id)||mobile&&shown>=5))eligible=false;
   if(!chosen&&(shown>=limit||entry.rank>30&&zoom<(entry.visible?4.15:4.3)))eligible=false;
   const peak=place.kind==='peak',everest=place.id==='everest';
   const w=place.name.length*(mobile?13:place.kind==='landform'?18:15)+(peak?25:place.guide?36:10),h=everest?43:mobile?21:26;
   let visible=false;
   if(eligible){
    const alternatives=chosen||zoom>5.9?0:entry.extra.length;
    // 已显示的锚点在移动中优先保留。新标签需要更宽的空隙，避免碰撞临界点来回闪动。
    const keep=entry.visible&&entry.last>=0&&entry.last<alternatives;
    for(let i=keep?-2:-1;i<alternatives;i++){
     if(keep&&i===entry.last)continue;
     const index=i===-2?entry.last:i;
     if(index===-1)pin.copy(point);
     else pin.set(entry.extra[index][0],0,entry.extra[index][1]);
     const close=everest&&zoom>11.15;
     pin.y=this.surface.sample(pin.x,pin.z)+(close?.019:.08);
     projected.copy(pin).project(this.camera);
     const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2;
     // 珠峰近景保留经纬度投影点，只把文字移到侧上方。向右空间不足时把引线与文字一起镜像。
     const dx=mobile?99:148,dy=mobile?39:57;
     const side=close&&y-dy>head+15;
     const left=side&&x+dx+w/2>width-12;
     const cx=x+(side?(left?-dx:dx):peak&&!everest?w*.5-5:0);
     const cy=y+(side?-dy:everest?(mobile?39:59):0);
     if(projected.z< -1||projected.z>1||cx<w/2+3||cx>width-w/2-3||cy<head||cy>height-35)continue;
     const gap=entry.visible?2:6;
     const collision=used.some(r=>Math.abs(cx-r.x)<(w+r.w)/2+gap&&Math.abs(cy-r.y)<(h+r.h)/2+gap);
     if(!chosen&&(collision||this.occluded(pin)))continue;
     element.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
     // 引线与峰顶三角形也占用空间，防止相邻山脉名称盖住实际峰位。
     if(everest){
      element.classList.toggle('summit-callout',side);element.classList.toggle('on-left',left);
      if(side)used.push({x:x+(cx-x)*.33,y:y-dy*.5,w:dx*.69,h:dy+12});
      else used.push({x,y:y+(mobile?8:15),w:19,h:mobile?37:53});
     }
     used.push({x:cx,y:cy,w,h});shown++;entry.last=index;visible=true;break;
    }
   }
   if(entry.visible!==visible){
    entry.visible=visible;element.classList.toggle('label-hidden',!visible);element.tabIndex=visible?0:-1;
   }
  }
 }
 dispose(){this.root.remove();}
}

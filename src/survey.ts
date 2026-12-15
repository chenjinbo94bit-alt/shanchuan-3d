import {Vector3} from 'three';
import type {AtlasMap} from './map.ts';
import {fromWorld} from './scene-geo.ts';
import {contourInterval} from './atlas-light.ts';

type Point={x:number;z:number};
const $=(id:string)=>document.getElementById(id)!;

export function distanceKm(a:number[],b:number[]){
 const r=Math.PI/180;
 const d=Math.sin((b[1]-a[1])*r/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin((b[0]-a[0])*r/2)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,d)));
}

export class Survey {
 private start?:Point;
 private end?:Point;
 private hover?:Point;
 private last=0;
 private map:AtlasMap;
 constructor(map:AtlasMap){
  this.map=map;
  map.onInspect=(x,z,click)=>{
   if(click){
    if(this.start&&!this.end)this.end={x,z};
    else{this.start={x,z};this.end=undefined;}
   }
   this.hover={x,z};this.update(true);
  };
  $('survey-reset').onclick=()=>this.clear();
 }
 clear(){
  this.start=this.end=this.hover=undefined;
  $('survey-path').toggleAttribute('hidden',true);$('survey-transect').hidden=$('survey-reset').hidden=true;
  this.update(true);
 }
 update(force=false){
  if(this.map.style.mode!=='science'||document.body.classList.contains('airborne'))return;
  if(!force&&performance.now()-this.last<30)return;
  this.last=performance.now();
  const {surface,camera,controls}=this.map;
  const point=this.end||this.hover||controls.target;
  const p=surface.inspect(point.x,point.z);
  $('contour-step').textContent='等高距 '+contourInterval(this.map.distance())+' m';
  $('probe-position').textContent=p?p.lon.toFixed(3)+'°E  ·  '+Math.abs(p.lat).toFixed(3)+'°'+(p.lat<0?'S':'N'):'当前点超出已载入区域';
  $('probe-height').textContent=p?Math.round(p.metres).toLocaleString('zh-CN'):'—';
  $('probe-slope').textContent=p?p.slope.toFixed(1)+'°':'—';
  $('probe-aspect').textContent=p?.aspect||'—';
  $('probe-scale').textContent=p?'地表估算 · 网格约 '+(p.spacing>=1000?(p.spacing/1000).toFixed(1)+' km':Math.round(p.spacing)+' m')+' · '+(p.source.local?'随包':'联网'):'';
  $('survey-help').textContent=this.end?'已锁定 · 再点地面重选':this.start?'移动查看剖面，点击锁定终点':'点击地面选择剖面起点';
  $('survey-reset').hidden=!this.start;
  if(!this.start)return;
  // 仅在当前可见地形内测剖面。沿墨卡托画面直线取点，按球面短段累加水平距离。
  // 读数来自当前网格，切层后重新计算，避免对缺口做零值填补。
  const v=new Vector3(),start=this.start;
  let prev=fromWorld(start.x,start.z),length=0,line='',low=Infinity,high=-Infinity;
  const points:number[]=[];
  const rect=this.map.renderer.domElement.getBoundingClientRect();
  for(let i=0;i<=96;i++){
   const x=start.x+(point.x-start.x)*i/96,z=start.z+(point.z-start.z)*i/96;
   const s=surface.inspect(x,z);
   if(!s){$('survey-path').toggleAttribute('hidden',true);$('survey-transect').hidden=true;$('survey-help').textContent='剖面离开数据范围，请重选';return;}
   const here:[number,number]=[s.lon,s.lat];length+=distanceKm(prev,here);prev=here;
   low=Math.min(low,s.metres);high=Math.max(high,s.metres);points.push(s.metres);
   v.set(x,surface.sample(x,z),z).project(camera);
   if(v.z>1||v.z< -1){$('survey-path').toggleAttribute('hidden',true);$('survey-transect').hidden=true;return;}
   const px=(v.x+1)*rect.width/2,py=(1-v.y)*rect.height/2;
   line+=(i?'L':'M')+px.toFixed(1)+' '+py.toFixed(1);
   if(i===0||i===96){
    const dot=$(i===0?'survey-start':'survey-end');
    dot.setAttribute('cx',String(px));dot.setAttribute('cy',String(py));
   }
  }
  $('survey-path').toggleAttribute('hidden',false);$('survey-transect').hidden=length<.001;
  $('survey-line').setAttribute('d',line);
  const path=points.map((h,i)=>(i?'L':'M')+(i*2.5)+' '+(44-(h-low)*40/Math.max(1,high-low)).toFixed(1)).join('');
  $('slice-shape').setAttribute('d',path);
  const dh=Math.round(points[96]-points[0]);
  $('slice-measure').textContent=length.toFixed(2)+' km　·　端点高差 '+(dh>0?'+':'')+dh+' m';
 }
}

import {type Journey,duration,sampleCount} from './journey.ts';
import {clamp} from './relief.ts';

export const byId=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
export const two=(n:number)=>String(n).padStart(2,'0');
export const clock=(t:number)=>two(Math.floor(t*duration/60))+':'+two(Math.floor(t*duration)%60);
const digits=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const number=(y:number)=>digits.format(y*1000);
const percent=(t:number)=>(t*100).toFixed(4)+'%';

export function setupProfile(journey:Journey,jump:(t:number,smooth?:boolean)=>void){
 const points=journey.focus;
 const bottom=Math.min(...points.map(p=>p.y)),top=Math.max(...points.map(p=>p.y));
 const vertical=(height:number)=>.88-(height-bottom)/(top-bottom)*.75;
 const coords=points.map((point,i)=>`${(i/sampleCount*1200).toFixed(2)},${(vertical(point.y)*68).toFixed(2)}`);
 const d='M'+coords.join('L');
 document.querySelectorAll('#profile .line').forEach(el=>el.setAttribute('d',d));
 document.querySelectorAll('#profile .fill').forEach(el=>el.setAttribute('d',d+'L1200,68H0Z'));

 const track=byId('track'),needle=byId('needle'),tooltip=byId('tooltip');
 const seek=byId<HTMLInputElement>('seek');
 seek.max=String(duration*1000);
 const cover=document.getElementById('covered')!;
 byId('total').textContent=clock(1);
 const buttons=journey.scenes.map((scene,i)=>{
  const button=document.createElement('button');
  button.textContent=scene.name;
  button.title=`${clock(scene.t)} · ${scene.title}`;button.style.left=percent(scene.t);
  button.onclick=()=>{tooltip.hidden=true;jump(scene.t,true);};
  byId('chapters').append(button);
  const tick=document.createElement('i');
  tick.style.left=percent(scene.t);tick.style.setProperty('--y',percent(vertical(journey.at(scene.t).y)));
  byId('ticks').append(tick);
  return button;
 });

 seek.addEventListener('pointermove',e=>{
  const box=track.getBoundingClientRect(),t=clamp((e.clientX-box.left)/box.width);
  tooltip.textContent=clock(t)+'　'+number(journey.at(t).y)+' m';
  tooltip.style.left=clamp(t*box.width,55,box.width-55)+'px';
  tooltip.hidden=false;
 });
 for(const type of ['pointerleave','pointercancel','pointerup','blur'])seek.addEventListener(type,()=>{tooltip.hidden=true;});
 seek.addEventListener('input',()=>jump(seek.valueAsNumber/(duration*1000)));
 let last=-1;
 return (t:number)=>{
  const index=journey.chapter(t),height=journey.at(t).y;
  if(index!==last){
   const s=journey.scenes[index];last=index;
   byId('name').textContent=s.title;byId('caption').textContent=s.caption;
   byId('theme').textContent=s.theme;byId('number').textContent=two(index+1);
   buttons.forEach((button,i)=>button.setAttribute('aria-current',String(i===index)));
  }
  byId('height').textContent=number(height);
  byId('position').textContent=clock(t);
  needle.style.left=percent(t);needle.style.setProperty('--y',percent(vertical(height)));
  cover.setAttribute('width',String(t*1200));
  seek.value=String(Math.round(t*duration*1000));
  seek.setAttribute('aria-valuetext',clock(t)+'，地表海拔 '+number(height)+' 米');
  byId<HTMLButtonElement>('previous').disabled=t<=0;
  byId<HTMLButtonElement>('next').disabled=t>=1;
 };
}

import {byId as $} from './profile.ts';
import {clockText} from './daylight.ts';
import {clamp} from './relief.ts';
import type {Framing} from './framing.ts';
import type {FlightScene} from './scene.ts';

type Print={src:string,filename:string,caption:string};

// 定格与相册只持有当次会话的数据。下载走浏览器本地 Blob，不申请相机权限，也不传到服务器。
export function photo(scene:FlightScene,freeze:()=>string,restore:()=>void,redraw:()=>void,notice:(s:string)=>void){
 const layer=$('studio'),finder=$('finder'),archive=$('album'),strip=$('proofs'),image=$<HTMLImageElement>('album-image');
 const save=$<HTMLAnchorElement>('album-save'),range=$<HTMLInputElement>('focal-length'),targets=$('subjects');
 const shutter=$<HTMLButtonElement>('shutter'),gallery=$<HTMLButtonElement>('open-album');
 const prints:Print[]=[];
 let frame:Framing|undefined,place='',current=0,serial=0;
 let drag:{x:number,y:number,id:number}|undefined;
 const focus=()=>finder.focus({preventScroll:true});
 function readout(){
  if(!frame)return;
  $('lens-value').textContent=Math.round(frame.lens)+' mm';
  range.value=String(Math.round(frame.lens));
  Array.from(targets.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===frame!.index)));
  redraw();
 }
 function select(i:number){frame?.select(i);focus();readout();}
 function setLens(mm:number){
  if(!frame)return;
  frame.lens=clamp(mm,10,220);readout();
 }
 function begin(){
  if(frame||!document.body.matches('.walking')||document.body.matches('.failed'))return;
  place=freeze();
  frame=scene.freeze();
  document.body.classList.add('photographing');
  layer.hidden=false;
  targets.replaceChildren();
  frame.views.forEach(({name},i)=>{
   const button=document.createElement('button');button.textContent=name;
   button.onclick=()=>select(i);targets.append(button);
  });
  select(0);
 }
 function end(){
  if(!frame)return;
  frame=drag=undefined;layer.hidden=archive.hidden=true;
  document.body.classList.remove('photographing');
  restore();redraw();
 }
 function display(index:number){
  if(!prints.length)return;
  current=(index+prints.length)%prints.length;
  const item=prints[current];
  archive.hidden=false;image.src=save.href=item.src;save.download=item.filename;
  image.alt=item.caption;$('album-caption').textContent=item.caption;
  strip.replaceChildren();
  prints.forEach((item,i)=>{
   const preview=new Image();preview.src=item.src;preview.alt=item.caption;
   const card=document.createElement('button');card.append(preview);
   card.setAttribute('aria-current',String(i===current));
   card.onclick=()=>display(i);
   strip.append(card);
  });
  strip.children[current].scrollIntoView({block:'nearest',inline:'nearest'});
  $('album-close').focus({preventScroll:true});
 }
 function back(){
  archive.hidden=true;focus();
 }
 function album(){
  if(!prints.length){notice('按空格拍一张照片，画面会出现在这里');return;}
  display(0);
 }
 function expose(){
  if(!frame||shutter.disabled||!archive.hidden)return;
  const source=scene.renderer.domElement;
  const hour=clockText(scene.weather.day.hour);
  const caption=place+'　·　'+hour+'　·　'+frame.views[frame.index].name+'　·　'+Math.round(frame.lens)+' mm';
  const filename='鳌太线-'+place+'-'+hour.replace(':','')+'-'+(++serial)+'.jpg';
  const fail=()=>{shutter.disabled=false;notice('照片生成失败，请调整窗口后重试');};
  shutter.disabled=true;
  try{
   // 与渲染在同一次任务里启动读取，避免浏览器交换缓冲后取到黑图；从不截取带按钮的 DOM 页面。
   scene.drawPhoto(frame);
   source.toBlob(blob=>{
    if(!blob||!blob.size){fail();return;}
    const src=URL.createObjectURL(blob);
    prints.unshift({src,caption,filename});
    if(prints.length>12)URL.revokeObjectURL(prints.pop()!.src);
    shutter.disabled=false;gallery.disabled=false;
    $('photo-count').textContent=String(prints.length);
    $('review').hidden=false;$('journal').hidden=false;
    const quick=$<HTMLAnchorElement>('save-last');
    quick.href=src;quick.download=filename;
    $('last-frame').setAttribute('src',src);
    $('print-size').textContent=source.width+' × '+source.height;
    if(frame)focus();
   },'image/jpeg',.97);
  }catch{fail();}
 }
 $('photo').onclick=begin;
 $('photo-exit').onclick=end;
 $('photo-reset').onclick=()=>select(0);
 $('photo-grid').onclick=()=>{
  const on=finder.classList.toggle('show-grid');
  $('photo-grid').setAttribute('aria-pressed',String(on));focus();
 };
 $('album-close').onclick=back;
 $('album-prev').onclick=()=>display(current-1);
 $('album-next').onclick=()=>display(current+1);
 gallery.onclick=album;
 $('journal').onclick=()=>{begin();album();};
 shutter.onclick=expose;
 range.oninput=()=>setLens(range.valueAsNumber);
 finder.onpointerdown=e=>{
  if(!frame||e.button!==0)return;
  finder.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 finder.onpointermove=e=>{
  if(!frame||drag?.id!==e.pointerId)return;
  const mult=clamp((frame.index?3.9:2.31)*25/frame.lens,.42,5)/innerHeight;
  frame.rotate((e.clientX-drag.x)*mult,(drag.y-e.clientY)*mult);
  drag.x=e.clientX;drag.y=e.clientY;redraw();
 };
 finder.onlostpointercapture=()=>{drag=undefined;};
 layer.addEventListener('wheel',e=>{
  if(!frame)return;
  e.preventDefault();
  if(!archive.hidden)return;
  setLens(frame.lens*Math.exp(clamp(-e.deltaY*(e.deltaMode===1?18:1)*(e.ctrlKey?.013:.0014),-.65,.65)));
 },{passive:false});
 function key(e:KeyboardEvent){
  if(!frame)return;
  if(e.altKey||e.metaKey||e.ctrlKey||e.key==='Tab')return;
  if(e.code==='Enter'&&(e.target as Element)?.closest?.('button,a'))return;
  if(e.target===range&&e.key.startsWith('Arrow'))return;
  e.preventDefault();
  if(!archive.hidden){
   if(e.code==='Escape'||e.code==='KeyG')back();
   if(e.code==='ArrowLeft')display(current-1);
   if(e.code==='ArrowRight')display(current+1);
   return;
  }
  if(e.key.startsWith('Arrow')){
   const d=.065*26/frame.lens;
   frame.rotate(d*(Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft')),
    d*(Number(e.code==='ArrowUp')-Number(e.code==='ArrowDown')));
   redraw();return;
  }
  if(e.repeat)return;
  if(e.code==='KeyG'||e.code==='Escape')end();
  if(e.code==='Space'||e.code==='Enter')expose();
  if(e.code==='KeyR')select(0);
  if(e.code==='KeyB')album();
 }
 return {get active(){return !!frame;},key,end,draw(){if(frame)scene.drawPhoto(frame);},
  dispose(){for(const item of prints)URL.revokeObjectURL(item.src);}};
}

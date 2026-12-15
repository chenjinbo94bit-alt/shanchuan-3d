import {byId as $} from './profile.ts';
import {skies,type Sky,type Setting,type MountainWeather} from './weather.ts';
import {clockText,minuteOfDay,type TimeView} from './daylight.ts';
import type {MountainSound} from './sound.ts';

export function natureControls(weather:MountainWeather,sound:MountainSound,redraw:()=>void,awaken:()=>void,paused:()=>boolean,observe:(view:TimeView,instant:boolean)=>void){
 const root=$('nature'),toggle=$('nature-toggle'),menu=$('nature-menu'),fauna=$('show-animals');
 const preset=$('sky-presets'),label=$('sky-name'),icon=document.getElementById('weather-icon')!;
 const day=weather.day,time=$<HTMLInputElement>('day-seek'),run=$('time-run'),when=$('day-time'),stamp=$('sky-clock');
 const cards=Array.from($('time-presets').querySelectorAll('button'));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const canvas=$('flight');
 canvas.tabIndex=-1;
 if(reduced.matches)day.setFlow(false);
 reduced.addEventListener('change',()=>{if(reduced.matches){day.setFlow(false);timeState();}});
 let lastMinute=-1;
 function skyIcon(){
  const night=weather.target==='clear'&&day.uniforms.sun.value.y<-.075;
  icon.setAttribute('href',night?'#sky-night':'#sky-'+weather.target);
 }
 function clock(){
  const minute=minuteOfDay(day.hour);
  if(lastMinute===minute)return;
  lastMinute=minute;skyIcon();
  time.value=String(minute);
  stamp.textContent=when.textContent=clockText(day.hour);
  time.setAttribute('aria-valuetext',when.textContent);
 }
 function timeState(choice?:TimeView){
  run.setAttribute('aria-pressed',String(day.flowing));
  run.setAttribute('aria-label',day.flowing?'暂停昼夜变化':'继续昼夜变化');
  run.querySelector('span')!.textContent=day.flowing?'自动':'已锁定';
  run.querySelector('path')!.setAttribute('d',day.flowing?'M5.5 3v10m5-10v10':'M4 2.5 13 8 4 13.5Z');
  for(const button of cards)button.setAttribute('aria-pressed',String(button.dataset.time===choice));
  clock();
 }
 run.onclick=()=>{day.setFlow(!day.flowing);timeState();redraw();};
 time.oninput=()=>{
  // 手调只接管太阳时钟，独立的天气和动物仍按原节律推进。
  day.seek(time.valueAsNumber/60);timeState();redraw();
 };
 for(const button of cards)button.onclick=()=>{
  const key=button.dataset.time as TimeView,instant=reduced.matches||paused();
  // 快捷观景同时打开晴空，确保日轮或银河不被随机风雪遮掉。天气按钮之后仍可单独切换。
  weather.choose('clear',instant);
  observe(key,instant);
  backToScene();reflect();timeState(key);redraw();
 };
 function open(visible:boolean){
  menu.hidden=!visible;
  toggle.setAttribute('aria-expanded',String(visible));
 }
 // 手动关闭后把键盘交还给场景。否则 Esc 或键盘选天气后，空格会再打开菜单而不能起跳或开伞。
 // 点外部、Tab 移出时由浏览器决定焦点，不能抢走下一个控件的输入。
 function backToScene(){
  open(false);
  canvas.focus({preventScroll:true});
 }
 function reflect(){
  const name=skies[weather.target].name,mode=weather.mode==='auto'?'随机变化':'手动锁定';
  skyIcon();
  label.textContent=name;$('sky-mode').textContent=mode;
  toggle.title='天气与野生动物 · 昼夜 · '+name+' · '+mode;
  toggle.setAttribute('aria-label',toggle.title);
  for(const el of preset.children)el.setAttribute('aria-pressed',String(el.getAttribute('data-sky')===weather.mode));
 }
 for(const key of [...Object.keys(skies) as Sky[],'auto'] as Setting[]){
  const button=document.createElement('button');
  button.dataset.sky=key;
  button.innerHTML='<svg aria-hidden="true"><use href="#sky-'+key+'"/></svg>'+(key==='auto'?'随机':skies[key].name);
  button.onclick=()=>{
   awaken();
   weather.choose(key,reduced.matches||paused());backToScene();reflect();redraw();
  };
  preset.append(button);
 }
 fauna.onclick=()=>{
  weather.wildlife=!weather.wildlife;
  fauna.setAttribute('aria-checked',String(weather.wildlife));
  redraw();
 };
 toggle.onclick=()=>{if(menu.hidden)open(true);else backToScene();};
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!root.contains(e.target as Node))open(false);});
 root.addEventListener('focusout',e=>{if(e.relatedTarget&&!root.contains(e.relatedTarget as Node))open(false);});
 // 弹出层先处理退出键，防止收起面板的同时触发翼装暂停或返回徒步。
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!menu.hidden){
   e.preventDefault();e.stopPropagation();backToScene();
  }else if(e.target===time&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Home','End','Space','Enter'].includes(e.code)){
   // 调时间的方向键只交给原生滑杆，避免同时控制俯冲、转弯或误开伞。
   e.stopPropagation();
  }else if(e.code==='KeyH')open(false);
  else if((e.code==='Space'||e.code==='Enter')&&root.contains(e.target as Node)&&(e.target as Element).matches(':focus-visible'))e.stopPropagation();
 },true);
 reflect();timeState();root.hidden=false;
 let last=0,previousMode='',previousFlow=day.flowing;
 return (now:number,active:boolean)=>{
  // 待机绘制与游戏积分的频率不同。后台、暂停和全景不推进环境时间，恢复后不追赶丢失的帧。
  const dt=last&&active?(now-last)*.001:0;
  last=active?now:0;
  if(active)weather.tick(dt,reduced.matches);
  clock();
  // 旅程、自由调整和翼装共同操作这一份环境状态，切幕也要刷新显示。
  const key=weather.target+weather.mode;
  if(key!==previousMode){reflect();previousMode=key;}
  if(day.flowing!==previousFlow){timeState();previousFlow=day.flowing;}
  sound.weather(weather.state.rain,weather.state.wind);
  return weather.clock;
 };
}

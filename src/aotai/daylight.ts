import {Vector3,Vector4} from 'three';
import {clamp,ease,mix,type Relief} from './relief.ts';

const radians=Math.PI/180;
const latitude=34*radians;
const wrap=(h:number)=>(h%24+24)%24;
const fade=(a:number,b:number,x:number)=>ease(clamp((x-a)/(b-a)));
export type TimeView='dawn'|'day'|'dusk'|'stars';

// 用秦岭场景的纬度和春秋分式的简化日弧。世界坐标东为 +X、南为 +Z。
// 此处的 6 时与 18 时表示穿过水平面，不是某日的北京时间或山脊露日时刻。
export function sunAt(hour:number,out=new Vector3()){
 const phase=(hour-6)*Math.PI/12,s=Math.sin(phase);
 return out.set(Math.cos(phase),s*Math.cos(latitude),s*Math.sin(latitude));
}

export function minuteOfDay(hour:number){return Math.floor(wrap(hour)*60+1e-7)%1440;}

export function clockText(hour:number){
 const minutes=minuteOfDay(hour);
 return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}

// 沿太阳的水平方向读实际高程。近处密采样，远处按视角放宽间距，越出数据范围就停止。
// 仅在主动观景时计算，眼位和山坡都保持原样，不让太阳穿透挡在前面的山脊。
export function ridgeAngle(field:Relief,eye:Vector3,sun:Vector3,grass=false){
 const length=Math.hypot(sun.x,sun.z);
 let rise=-Infinity;
 for(let d=.002;d<120;d+=Math.max(d<.06?.001:.006,d*.005)){
  const x=eye.x+sun.x*d/length,z=eye.z+sun.z*d/length;
  if(x<field.x[0]||x>field.x.at(-1)!||z<field.z[0]||z>field.z.at(-1)!)break;
  // 仅取景时给脚边随风摆动的草穗留半米，超过草丛绘制半径就只看实际高程。
  const cover=grass?.00053*(1-fade(.021,.033,d)):0;
  rise=Math.max(rise,(field.height(x,z)+cover-eye.y)/d);
 }
 return Math.max(-.01,Math.atan(rise));
}

export function viewingTime(choice:TimeView,field:Relief,eye:Vector3,blocked?:(dir:Vector3)=>boolean){
 if(choice==='stars')return 0;
 if(choice==='day')return 12;
 // 在当前山脊上方留出约一个日轮的空间。把方位也纳入求解，避免高山谷地固定选 6 点看不到太阳。
 const dawn=choice==='dawn',sun=new Vector3();
 let lo=dawn?5:12,hi=dawn?12:19;
 for(let i=0;i<16;i++){
  const t=(lo+hi)/2;
  sunAt(t,sun);
  const visible=Math.asin(sun.y)>ridgeAngle(field,eye,sun,true)+(dawn?1.15:.82)*radians;
  if(visible===dawn)hi=t;else lo=t;
 }
 let time=(lo+hi)/2;
 // 真实地形上另有近景岩块。遮住日轮时沿日弧向正午推进，每步四个模拟分钟。
 // 不在每帧做射线求交，也不移走岩石。用户手动拖动和自动播放时仍可看到太阳没入岩缝。
 if(blocked){
  for(let i=0;i<12&&blocked(sunAt(time,sun));i++)time+=(dawn?1:-1)/15;
 }
 return time;
}

export function vista(choice:TimeView,hour:number,wing=false){
 if(choice==='day')return;
 // 星空视角朝向银河亮区，下方仍留山脊。太阳略偏离中心，让云霞和山谷占据前景。
 if(choice==='stars')return {yaw:Math.PI-(wing?.245:.08),pitch:wing?.226:.397};
 const s=sunAt(hour);
 // 云端取景把日轮放在飞行员肩膀外，竖屏也能同时看见人物和太阳。
 const side=wing?.285:.12;
 return {yaw:Math.atan2(s.x,-s.z)+(choice==='dawn'?-side:side),pitch:Math.asin(s.y)+(wing?-.161:.087)};
}

export class Daylight{
 hour=6.065;
 flowing=true;
 private travel?:{from:number,delta:number,target:number,elapsed:number};
 readonly uniforms={sun:{value:new Vector3()},solar:{value:new Vector4()}};
 constructor(){this.update();}
 get changing(){return !!this.travel;}
 private update(){
  const sun=sunAt(this.hour,this.uniforms.sun.value);
  const y=sun.y;
  // 同一份 uniform 被所有材质引用。依次控制散射天光、太阳直射、低角度暖光和暗夜星光；
  // 日轮落山后天光仍在，再晚一点才显出银河，避免按小时整段切换颜色。
  const sky=fade(-.175,.135,y),beam=fade(-.036,.115,y)*(1-.23*fade(.37,.84,y));
  const gold=fade(-.158,-.008,y)*(1-fade(.01,.41,y));
  this.uniforms.solar.value.set(sky,beam,gold,1-fade(-.212,-.052,y));
 }
 setFlow(on:boolean){
  this.flowing=on;
  this.travel=undefined;
 }
 seek(hour:number,smooth=false){
  this.setFlow(false);
  // 从午夜两侧切换取短弧。再次拖动会丢弃旧的过渡，当前画面可直接接管。
  if(smooth){
   this.travel={from:this.hour,delta:wrap(hour-this.hour+12)-12,target:wrap(hour),elapsed:0};
  }else{
   this.hour=wrap(hour);
   this.update();
  }
 }
 tick(seconds:number,reduced=false){
  const travel=this.travel;
  if(travel){
   travel.elapsed+=seconds;
   const t=reduced?1:clamp(travel.elapsed/1.65);
   this.hour=t===1?travel.target:wrap(mix(travel.from,travel.from+travel.delta,ease(t)));
   if(t===1)this.travel=undefined;
  }else if(this.flowing)this.hour=wrap(this.hour+seconds/10);
  else return;
  this.update();
 }
}
export type SunUniforms=Daylight['uniforms'];

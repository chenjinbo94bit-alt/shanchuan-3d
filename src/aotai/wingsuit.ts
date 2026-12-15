import {Vector3} from 'three';
import {angle} from './journey.ts';
import {clamp,ease,mix,type Relief} from './relief.ts';
import type {Clearing} from './walk.ts';

// 五个场景只定义相对步行原点的偏移和出发朝向，不设航线或目标落点。
// 前两列为东、南偏移米数，后两列为山脊与云端的游戏镜头方位角。
const ledges=[
 [250,100,25,80],[50,0,120,145],[-50,0,325,315],[-400,0,270,280],[50,-100,60,55]
];
export type Launch='cloud'|'ridge';
export const cloudHeight=1500;
export const maxSpeedScale=12;
const highRamp=1.5;
type Phase='ready'|'leap'|'glide'|'opening'|'canopy'|'landed'|'impact';
const step=1/120;
export const launchArc=32*angle;
const approach=(a:number,b:number,k:number)=>mix(a,b,1-Math.exp(-k*step));

export class Wingsuit {
 readonly field:Relief;
 readonly launch:Launch;
 readonly start:{x:number,z:number,heading:number};
 readonly position:Vector3;
 phase:Phase='ready';
 heading:number;
 bank=0;
 pitch=0;
 private forward=0;
 private descent=0;
 private throttle=0;
 terrainLimited=false;
 clearance=0;
 elapsed=0;
 distance=0;
 age=0;
 assisted=false;
 reason='';
 private remainder=0;

 constructor(path:Clearing,launch:Launch='ridge'){
  const [east,south,ridge,cloud]=ledges[path.index];
  this.field=path.field;
  this.launch=launch;
  const x=path.center.x+east*.001,z=path.center.z+south*.001;
  this.heading=(launch==='cloud'?cloud:ridge)*angle;
  this.start={x,z,heading:this.heading};
  // 起始净空只在这里加一次，随后的下降、开伞、地形碰撞都读同一个世界坐标。
  this.clearance=launch==='cloud'?cloudHeight:0;
  this.position=new Vector3(x,this.field.height(x,z)+this.clearance*.001,z);
 }
 get aimLimit(){return this.launch==='cloud'?Math.PI:launchArc;}
 get airborne(){return this.phase!=='ready'&&this.phase!=='landed'&&this.phase!=='impact';}
 get open(){return this.phase==='opening'||this.phase==='canopy';}
 // 加速只放大当前滑翔速度矢量，保留俯仰对应的滑翔角。位移、碰撞、仪表和风声都读取实际速度。
 // 基础速度单独积分，避免上一帧已经放大的速度再次参与放大。时钟、转向和开伞不变速。
 // 用按住的等效秒数分段提速。第一秒保留短按细调的手感，继续按住才进入高速段。
 get boost(){return ease(Math.min(1,this.throttle));}
 get surge(){return ease(Math.max(0,(this.throttle-1)/highRamp));}
 get speedScale(){return 1+1.5*this.boost+(maxSpeedScale-2.5)*this.surge;}
 get speed(){return this.forward*this.speedScale;}
 get sink(){return this.descent*this.speedScale;}
 get inflation(){return this.phase==='opening'?ease(clamp(this.age/1.35)):Number(this.phase==='canopy');}
 private change(next:Phase){this.phase=next;this.age=0;}
 jump(aim=0){
  if(this.phase!=='ready')return;
  // 在云端已处于展翼状态，可向任意方向进入滑翔。山脊上保留原来的起跳扇区和腾空过程。
  this.heading=this.start.heading+clamp(aim,-this.aimLimit,this.aimLimit);
  if(this.launch==='cloud'){
   this.forward=44;this.descent=14.9;
   this.change('glide');return;
  }
  this.forward=8;this.descent=-3.4;
  this.change('leap');
 }
 deploy(){
  if(this.phase==='glide')this.change('opening');
 }
 grade(){
  const p=this.position,f=this.field;
  return Math.hypot(f.height(p.x+.002,p.z)-f.height(p.x-.002,p.z),
   f.height(p.x,p.z+.002)-f.height(p.x,p.z-.002))/.004;
 }
 get steep(){return this.grade()>.78;}
 // 预测沿当前航向收速时能否越过地形。用基础速度取样，避免倍率变化推移采样点引起反复加减速。
 // 高速段完全收回最多需 0.375 秒，12 倍下最多前进 4.5 个常速秒的距离。
 // 向前多检查到 6 个常速秒，每半秒一处，间距至多 32.5 米，能看见中途隆起的山脊。
 private boostLimit(dx:number,dz:number){
  const p=this.position;
  const margin=(lead:number)=>{
   const range=this.forward*lead*.001;
   return (p.y-this.field.height(p.x+dx*range,p.z+dz*range))*1000-this.descent*lead;
  };
  const near=Math.min(this.clearance,margin(1.75));
  if(near<138)return clamp((near-48)/90);
  let low=near;
  for(let t=.5;t<=6;t+=.5)low=Math.min(low,margin(t));
  return 1+highRamp*clamp((low-140)/280);
 }
 // 保持每秒 120 步，高空满速俯冲时每步水平位移最多 6.5 米。隐藏标签页后不补算离开的时间。
 tick(dt:number,turn:number,dive:number,accelerate=false){
  if(!this.airborne)return;
  this.remainder+=clamp(dt,0,.1);
  while(this.remainder+1e-10>=step&&this.airborne){
   this.remainder-=step;
   this.integrate(clamp(turn,-1,1),clamp(dive,-1,1),accelerate);
  }
 }
 private integrate(turn:number,dive:number,accelerate:boolean){
  this.age+=step;this.elapsed+=step;
  if(this.phase==='leap'&&this.age>=1.8)this.change('glide');
  if(this.phase==='opening'&&this.age>=1.35)this.change('canopy');
  // 跃出时保留上抛和重力下坠，翼面展开后通过俯仰换取速度。
  // 转向随倾侧渐入；拉起有速度代价，持续拉起也不会反重力爬升。
  const spread=this.launch==='cloud'?1:ease(clamp((this.elapsed-.27)/1.53));
  const sail=this.inflation;
  this.bank=approach(this.bank,turn*spread,4.5);
  this.pitch=approach(this.pitch,dive*spread,3.8);
  this.heading+=this.bank*mix(.52,.82,sail)*step;
  const up=Math.max(0,-this.pitch),down=Math.max(0,this.pitch);
  const glideSpeed=44+21*down-14*up;
  const sink=14.9+21*down-7*up+this.bank*this.bank*4;
  // 伞绳绷紧后先消散前速，再按当前净空收小落地速度。始终允许转向，不吸附到预设地标。
  const brake=ease(clamp((this.clearance-1)/10));
  const canopySpeed=mix(1.45,7.4+3*down-4*up,brake);
  const canopySink=mix(1.85,6.8+7*down-2.9*up,brake);
  this.forward=approach(this.forward,mix(glideSpeed,canopySpeed,sail),mix(.94,3.7,sail));
  const freefall=this.descent+9.81*step;
  this.descent=mix(freefall,approach(this.descent,mix(sink,canopySink,sail),mix(2.35,4.7,sail)),spread);

  const dx=Math.sin(this.heading),dz=-Math.cos(this.heading);
  const p=this.position,f=this.field;
  // 迎坡、松手和开伞都走同一收速过程。先快速退出高速段，最后 2.5 倍内沿用原有的缓降。
  const boosting=accelerate&&this.phase==='glide';
  const target=boosting?this.boostLimit(dx,dz):0;
  const release=this.throttle>1?4:1/.45;
  this.throttle+=clamp(target-this.throttle,-step*release,step);
  // 只有实际触及地形给出的上限才提示限速，避免刚按下按键时把正常提速误报为受限。
  this.terrainLimited=boosting&&target<1+highRamp&&this.throttle>=target;
  const ds=this.speed*step;
  const x=p.x+dx*ds*.001,z=p.z+dz*ds*.001,y=p.y-this.sink*step*.001;
  if(x<=f.x[0]||x>=f.x[f.x.length-1]||z<=f.z[0]||z>=f.z[f.z.length-1]){
   this.finish('已飞出地形范围');return;
  }
  const ground=f.height(x,z);
  this.distance+=ds;
  this.clearance=(y-ground)*1000;
  if(this.clearance<=0){
   // 从上一帧沿实际位移细分到首次接触，终点重新贴合渲染三角面，防止撞上山墙后穿过去。
   let lo=0,hi=1;
   for(let k=0;k<10;k++){
    const t=(lo+hi)/2;
    if(mix(p.y,y,t)>f.height(mix(p.x,x,t),mix(p.z,z,t)))lo=t;else hi=t;
   }
   this.distance-=ds*(1-hi);
   p.lerp(new Vector3(x,y,z),hi);
   p.y=f.height(p.x,p.z);this.clearance=0;
   if(this.phase!=='canopy'||this.sink>4.8||this.speed>5.5)this.finish('碰到了山坡');
   else if(this.steep)this.finish('落点太陡');
   else this.finish('');
   return;
  }
  p.set(x,y,z);
  // 只在接近地面时辅助开伞。前视高度来自当前航向的坡面，避免把离地高度上升中的起跳误判成降落。
  if(this.phase==='glide'&&this.clearance<90){
   const ahead=this.speed*.002;
   const margin=(y-f.height(x+dx*ahead,z+dz*ahead))*1000-2*this.sink;
   if(this.clearance<14||(margin<12&&this.clearance>margin+3)){
    this.assisted=true;this.deploy();
   }
  }
 }
 private finish(reason:string){
  this.reason=reason;
  this.terrainLimited=false;
  this.forward=this.descent=this.throttle=this.bank=this.pitch=0;
  this.change(reason?'impact':'landed');
 }
}

import {clamp,ease,mix} from './relief.ts';
import {Daylight} from './daylight.ts';

// 各项只是画面与声音的混合权重，不代表实测云量、气温或能见度。地点基底在渲染时叠加。
export const skies={
 clear:{name:'晴朗',cover:.06,fog:.01,rain:0,snow:0,wind:.62},
 cloud:{name:'流云',cover:.39,fog:.09,rain:0,snow:0,wind:1.35},
 mist:{name:'山雾',cover:.74,fog:1,rain:0,snow:0,wind:.55},
 rain:{name:'阵雨',cover:.88,fog:.26,rain:1,snow:0,wind:1.55},
 snow:{name:'飘雪',cover:.67,fog:.33,rain:0,snow:1,wind:.91}
};
export type Sky=keyof typeof skies;
export type Setting=Sky|'auto';
const kinds=Object.keys(skies) as Sky[];
const fields=['cover','fog','rain','snow','wind'] as const;
type Atmosphere=Pick<typeof skies.clear,typeof fields[number]>;

// 同一个天气过程贯穿徒步、飞行与落地。相机、转向、移动速度和地形采样都不参与抽签。
export class MountainWeather{
 readonly day=new Daylight();
 mode:Setting='auto';
 target:Sky;
 readonly state:Atmosphere;
 wildlife=true;
 reduced=false;
 clock=0;
 drift=0;
 private readonly random:()=>number;
 private readonly from:Atmosphere;
 private left=0;
 private duration=1;
 private elapsed=1;

 constructor(random=Math.random,opening?:Sky){
  this.random=random;
  this.target=opening??kinds[Math.floor(random()*kinds.length)];
  const {cover,fog,rain,snow,wind}=skies[this.target];
  this.state={cover,fog,rain,snow,wind};
  this.from={...this.state};
  this.schedule();
 }
 private schedule(){this.left=36+this.random()*26;}
 private next(){
  // 排除上一种，避免用户从锁定切回随机时连续抽中相同的天气。
  const pool=kinds.filter(key=>key!==this.target);
  return pool[Math.floor(this.random()*pool.length)];
 }
 private blend(target:Sky,seconds:number){
  // 过渡中再次点选，要从眼前的光照与雨雪量继续插值，否则画面会闪回上一次的终点。
  Object.assign(this.from,this.state);
  this.target=target;
  this.duration=seconds;
  this.elapsed=0;
  if(!seconds)this.sample(1);
 }
 private sample(t:number){
  for(const k of fields)this.state[k]=mix(this.from[k],skies[this.target][k],t);
 }
 choose(mode:Setting,instant=false){
  this.mode=mode;
  if(mode==='auto')this.schedule();
  this.blend(mode==='auto'?this.next():mode,instant?0:1.45);
 }
 get changing(){return this.elapsed<this.duration;}
 tick(seconds:number,reduced=false){
  this.reduced=reduced;
  const dt=clamp(seconds,0,.2);
  this.day.tick(dt,reduced);
  if(!reduced){
   this.clock+=dt;
   this.drift+=dt*this.state.wind;
  }
  if(this.mode==='auto'){
   this.left-=dt;
   if(this.left<=0){
    this.blend(this.next(),8);
    this.schedule();
   }
  }
  if(this.changing){
   // 减弱动态效果会让静止场景停止刷新，此时收束到目标，不能把天色停在过渡中途。
   this.elapsed=reduced?this.duration:Math.min(this.duration,this.elapsed+dt);
   this.sample(ease(this.elapsed/this.duration));
  }
 }
}

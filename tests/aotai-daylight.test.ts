import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Vector3} from 'three';
import {Relief} from '../src/aotai/relief.ts';
import {Journey,angle} from '../src/aotai/journey.ts';
import {Clearing,Walker,places} from '../src/aotai/walk.ts';
import {Daylight,clockText,minuteOfDay,ridgeAngle,sunAt,viewingTime,vista} from '../src/aotai/daylight.ts';
import {MountainWeather} from '../src/aotai/weather.ts';
import {Wingsuit} from '../src/aotai/wingsuit.ts';

const packed=readFileSync(new URL('../public/data/aotai.bin',import.meta.url));
const field=new Relief(Uint8Array.from(gunzipSync(packed)).buffer);
const journey=new Journey(field);
const sites=places.map((_,i)=>new Clearing(i,journey,field));

test('时钟和滑块共用一天的 1440 个刻度，负时间和跨日都环绕',()=>{
 for(let i=0;i<1440;i++)assert.equal(minuteOfDay(i/60),i);
 assert.equal(clockText(-1/60),'23:59');assert.equal(clockText(24),'00:00');
 assert.equal(clockText(36.75),'12:45');
 const d=new Daylight(),start=d.hour;
 for(let i=0;i<2400;i++)d.tick(.1);
 assert.ok(Math.abs(d.hour-start)<1e-8);
});

test('虚拟日弧从东向西，正午偏南，日界线的星光和光向连续',()=>{
 const d=new Daylight(),{sun,solar}=d.uniforms;
 const dir=sun.value,light=solar.value;
 d.seek(6);assert.ok(dir.distanceTo(new Vector3(1,0,0))<1e-9&&light.z>.95);
 d.seek(12);assert.ok(dir.z>0&&dir.y>.8&&light.y>.65&&light.w===0);
 d.seek(18);assert.ok(dir.distanceTo(new Vector3(-1,0,0))<1e-9&&light.z>.95);
 d.seek(-.0001);const prev=dir.clone(),before=light.clone();d.seek(.0001);
 assert.ok(prev.distanceTo(dir)<.00006&&before.equals(light));
 assert.deepEqual(light.toArray(),[0,0,0,1]);
 for(let i=0;i<=1440;i++){
  d.seek(i/60);
  assert.ok(Math.abs(dir.length()-1)<1e-10);
  assert.ok(light.toArray().every(f=>f>=0&&f<=1));
 }
 // 复用 uniform 的向量身份，否则先创建的材质会停在前一时刻。
 assert.equal(dir,sun.value);assert.equal(light,solar.value);
});

test('手动选择锁定时间，切换走短弧，拖动、减少动态效果或恢复自动可即时接管',()=>{
 const d=new Daylight();
 d.seek(23);d.seek(1,true);d.tick(.825);
 assert.equal(clockText(d.hour),'00:00');assert.ok(d.changing&&!d.flowing);
 d.tick(.825);assert.equal(d.hour,1);assert.ok(!d.changing);
 d.tick(4);assert.equal(d.hour,1);
 d.seek(19,true);d.tick(.4);assert.ok(d.hour<1);
 d.seek(6.5);d.tick(1.5);assert.equal(d.hour,6.5);
 d.seek(22,true);d.tick(.01,true);assert.equal(d.hour,22);
 d.seek(7,true);d.setFlow(true);d.tick(10);assert.equal(d.hour,23);
});

test('徒步及山脊、云端待飞的十五处眼位均从实测高程求出可见日轮和观景方向',()=>{
 for(const site of sites){
  for(const mode of ['walk','ridge','cloud'] as const){
   const eye=mode==='walk'?new Walker(site).pose(false).position:new Wingsuit(site,mode).position.clone();
   if(mode!=='walk')eye.y+=.00165;
   for(const key of ['dawn','dusk'] as const){
    const h=viewingTime(key,field,eye),sun=sunAt(h),view=vista(key,h,mode!=='walk')!;
    const gap=(Math.asin(sun.y)-ridgeAngle(field,eye,sun,true))/angle;
    assert.ok(Math.abs(gap-(key==='dawn'?1.15:.82))<.01,site.place.name+' '+mode+' '+key);
    assert.ok(key==='dawn'?h<12&&sun.x>0:h>12&&sun.x<0);
    assert.ok(Math.abs(Math.atan2(sun.x,-sun.z)-view.yaw)<.3);
    assert.ok(Math.abs(view.pitch-Math.asin(sun.y))<.18);
   }
   assert.equal(viewingTime('stars',field,eye),0);
   assert.equal(viewingTime('day',field,eye),12);
  }
 }
 // 检查近景会把日出往后、日落往前推，滑块自己选择的时刻和计时器不在此处修正。
 const eye=new Walker(sites[0]).pose(false).position;
 for(const key of ['dawn','dusk'] as const){
  const time=viewingTime(key,field,eye);let n=0;
  const next=viewingTime(key,field,eye,()=>++n<3);
  assert.ok(Math.abs(next-time-(key==='dawn'?2:-2)/15)<1e-7);
 }
 assert.equal(vista('day',12),undefined);
 assert.ok(vista('stars',0)!.pitch>0);
});

test('天气和时钟分别锁定，调时不清除风雨，风雨也不解除星夜',()=>{
 const weather=new MountainWeather(()=>.3);
 weather.choose('rain',true);weather.day.seek(0);
 for(let i=0;i<300;i++)weather.tick(.1);
 assert.equal(weather.state.rain,1);assert.equal(weather.day.hour,0);
 weather.choose('auto');for(let i=0;i<650;i++)weather.tick(.1);
 assert.equal(weather.mode,'auto');assert.equal(weather.day.hour,0);
 weather.choose('snow',true);weather.day.setFlow(true);weather.tick(200);
 assert.equal(weather.state.snow,1);
 assert.ok(weather.day.hour>0&&weather.day.hour<=.021);
});

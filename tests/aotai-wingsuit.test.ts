import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Relief} from '../src/aotai/relief.ts';
import {Journey} from '../src/aotai/journey.ts';
import {Clearing,places} from '../src/aotai/walk.ts';
import {cloudHeight,launchArc,Wingsuit,type Launch} from '../src/aotai/wingsuit.ts';

const field=new Relief(Uint8Array.from(gunzipSync(readFileSync(new URL('../public/data/aotai.bin',import.meta.url)))).buffer);
const journey=new Journey(field);
function run(i=0){
 const f=new Wingsuit(new Clearing(i,journey,field));
 assert.equal(f.phase,'ready');
 f.tick(.2,0,0);
 assert.equal(f.elapsed,0);
 f.jump();
 return f;
}

test('五个场景均可主动跳下、展开翼装、自动开伞后在原网格上着陆',()=>{
 for(const [i,p] of places.entries()){
  const f=run(i),phases=new Set<string>();
  let max=0;
  for(let n=0;n<60*85&&f.airborne;n++){
   phases.add(f.phase);
   f.tick(1/60,0,0);
   max=Math.max(max,f.clearance);
   const {x,y,z}=f.position;
   assert.ok(y>=field.height(x,z)-1e-9,p.name);
  }
  assert.deepEqual([...phases],['leap','glide','opening','canopy'],p.name);
  assert.equal(f.phase,'landed',p.name);
  assert.ok(f.assisted&&f.clearance===0&&f.distance>500&&max>45,p.name);
  assert.equal(f.position.y,field.height(f.position.x,f.position.z));
  const foot=f.position.clone();
  f.tick(.08,1,1);
  assert.ok(f.position.equals(foot));
 }
});

test('五个云端起点的真实净空均为 1500 米，可滑翔、开伞并在原高程网格着陆',()=>{
 for(const [i,p] of places.entries())for(const manual of [false,true]){
  const path=new Clearing(i,journey,field),ridge=new Wingsuit(path,'ridge');
  const f=new Wingsuit(path,'cloud'),start=f.position.clone();
  f.tick(.1,1,-1);
  assert.ok(f.position.equals(start));
  assert.equal(f.clearance,1500);
  assert.equal(f.clearance,cloudHeight);
  assert.equal(f.position.x,ridge.position.x);
  assert.equal(f.position.z,ridge.position.z);
  assert.ok(Math.abs(f.position.y-ridge.position.y-1.5)<1e-9);
  f.jump();
  const phases=new Set<string>();
  while(f.airborne&&f.elapsed<360){
   phases.add(f.phase);
   if(manual&&f.elapsed>2)f.deploy();
   const old=f.position.y;
   f.tick(.05,0,manual?1:0);
   const {x,y,z}=f.position;
   assert.ok(y<=old+1e-6&&y>=field.height(x,z)-1e-9,p.name);
   assert.ok(Math.abs(f.clearance-(y-field.height(x,z))*1000)<1e-6,p.name);
  }
  assert.deepEqual([...phases],['glide','opening','canopy']);
  assert.equal(f.phase,'landed',p.name);assert.equal(f.assisted,!manual);
  assert.equal(f.clearance,0);
  if(!manual)assert.ok(f.distance>4000&&f.elapsed>90,p.name);
 }
});

test('云端支持向身后出发，展翼后立即响应转向和俯仰，山脊起跳仍有朝向限制',()=>{
 const path=new Clearing(0,journey,field);
 const f=new Wingsuit(path,'cloud'),g=new Wingsuit(path,'cloud');
 const reverse=Math.PI-.03;
 f.jump(reverse);g.jump(reverse);
 assert.equal(f.heading,f.start.heading+reverse);
 for(let n=0;n<40;n++){f.tick(.05,1,1);g.tick(.05,-1,-1);}
 assert.ok(f.heading>g.heading+1);
 assert.ok(f.position.y<g.position.y-.02&&f.speed>g.speed);
 const r=new Wingsuit(path,'ridge');
 r.jump(reverse);
 assert.equal(r.heading,r.start.heading+launchArc);
 assert.equal(r.phase,'leap');
});

test('加速平滑作用于实际位移，松手恢复滑翔且不加快时钟和转向',()=>{
 const path=new Clearing(0,journey,field);
 const fast=new Wingsuit(path,'cloud'),cruise=new Wingsuit(path,'cloud');
 fast.jump();cruise.jump();
 for(let i=0;i<60;i++){
  const scale=fast.speedScale;
  fast.tick(1/60,0,0,true);cruise.tick(1/60,0,0);
  assert.ok(fast.speedScale>=scale&&fast.speedScale-scale<.05);
 }
 assert.equal(fast.speedScale,2.5);
 assert.equal(Math.round(3.6*Math.hypot(fast.speed,fast.sink)),418);
 for(let i=0;i<90;i++){
  const scale=fast.speedScale;
  fast.tick(1/60,0,0,true);cruise.tick(1/60,0,0);
  assert.ok(fast.speedScale>=scale&&fast.speedScale-scale<.16);
 }
 assert.equal(fast.speedScale,12);
 const pos=fast.position.clone(),from=fast.distance;
 for(let i=0;i<60;i++){
  fast.tick(1/60,0,0,true);cruise.tick(1/60,0,0);
 }
 assert.ok(Math.abs(fast.distance-from-528)<1e-6);
 assert.ok(Math.abs(1000*Math.hypot(pos.x-fast.position.x,pos.z-fast.position.z)-528)<1e-6);
 assert.ok(Math.abs((pos.y-fast.position.y)*1000-178.8)<1e-6);
 assert.equal(Math.round(3.6*Math.hypot(fast.speed,fast.sink)),2007);
 for(let i=0;i<90;i++){
  fast.tick(1/60,1,1,i<30);cruise.tick(1/60,1,1);
 }
 assert.equal(fast.elapsed,cruise.elapsed);assert.equal(fast.heading,cruise.heading);
 assert.equal(fast.speedScale,1);assert.equal(fast.speed,cruise.speed);assert.equal(fast.sink,cruise.sink);
});

test('五处云端和山脊持续按住加速均可在近地收速，按原逻辑辅助开伞并触地',()=>{
 for(const i of places.keys())for(const launch of ['cloud','ridge'] as const){
  const f=new Wingsuit(new Clearing(i,journey,field),launch);
  f.jump();
  let peak=1,opened=false,limited=false;
  while(f.airborne&&f.elapsed<180){
   f.tick(.05,0,0,true);
   peak=Math.max(peak,f.speedScale);
   if(f.terrainLimited)limited=true;
   if(f.speedScale===12)assert.equal(f.terrainLimited,false);
   if(f.phase==='leap'||f.open)assert.equal(f.speedScale,1);
   if(f.open)opened=true;
  }
  assert.ok(peak>2&&peak<=12&&limited&&opened&&f.assisted);
  assert.equal(f.phase,'landed');assert.equal(f.clearance,0);
  if(launch==='cloud'){
   assert.equal(peak,12);
   assert.ok(f.elapsed<40&&f.distance>4000);
  }else{
   assert.ok(peak<3);
  }
 }
});

test('满速手动开伞自动消除加速，伞下降速和转向不受按住加速影响',()=>{
 const f=new Wingsuit(new Clearing(0,journey,field),'cloud');
 f.jump();
 for(let i=0;i<30;i++)f.tick(.1,0,0,true);
 assert.equal(f.speedScale,12);f.deploy();
 for(let i=0;i<9;i++){
  const speed=f.speed;
  f.tick(.1,0,0,true);
  assert.ok(f.speed<speed);
 }
 assert.equal(f.speedScale,1);
 const heading=f.heading;
 for(let i=0;i<35;i++)f.tick(.1,-1,0,true);
 assert.equal(f.phase,'canopy');assert.ok(f.speed<8&&f.heading<heading);
 assert.ok(!f.assisted&&f.speedScale===1);
});

test('起跳继承当前选定的方向，回转不会被起跳扇区锁住，切换飞行不改写徒步原点',()=>{
 const path=new Clearing(0,journey,field),foot=path.center.clone();
 for(const aim of [-.33,.23,5]){
  const f=new Wingsuit(path);
  f.jump(aim);
  assert.equal(f.heading,f.start.heading+Math.min(aim,launchArc));
  for(let n=0;n<240;n++)f.tick(1/60,1,0);
  assert.ok(f.heading-f.start.heading>launchArc);
 }
 assert.ok(path.center.equals(foot));
});

test('同一场景可主动改变水平轨迹、俯冲加速和拉起减缓下沉',()=>{
 const [left,right,dive,flare]=[run(),run(),run(),run()];
 for(let i=0;i<270;i++){
  left.tick(1/60,i>155?-1:0,0);right.tick(1/60,i>155?1:0,0);
  dive.tick(1/60,0,i>155?1:0);flare.tick(1/60,0,i>155?-1:0);
 }
 assert.ok(left.heading<right.heading&&left.position.distanceTo(right.position)>.025);
 assert.ok(dive.speed>flare.speed&&dive.position.y<flare.position.y-.012);
});

test('手动开伞可继续转向和加速下降，着陆后重复开伞、起跳均不能改变结果',()=>{
 for(const i of places.keys()){
  const f=run(i);
  for(let n=0;n<360;n++)f.tick(1/60,0,0);
  const {speed,heading}=f;
  f.deploy();
  assert.equal(f.phase,'opening');
  for(let n=0;n<120;n++)f.tick(1/60,0,0);
  assert.equal(f.phase,'canopy');
  assert.ok(f.speed<speed*.4);
  for(let n=0;n<30;n++)f.tick(1/60,.65,0);
  assert.ok(f.heading>heading+.08);
  for(let n=0;n<2700&&f.airborne;n++)f.tick(1/60,0,1);
  assert.equal(f.assisted,false);
  f.deploy();f.jump();
  assert.equal(f.phase,'landed');
 }
});

test('陡转俯冲撞坡即止，首次触地点贴地，不穿山也不计为成功',()=>{
 const f=run(1);
 for(let i=0;i<500&&f.airborne;i++)f.tick(1/30,1,1);
 assert.equal(f.phase,'impact');
 assert.equal(f.reason,'碰到了山坡');
 assert.equal(f.clearance,0);
 assert.equal(f.position.y,field.height(f.position.x,f.position.z));
 assert.equal(f.speed,0);
});

test('触地前的坡度提示与最终落点判断一致，陡坡可重试',()=>{
 const f=run(1);
 for(let n=0;n<4200&&f.airborne;n++)f.tick(1/60,0,1);
 assert.equal(f.phase,'impact');
 assert.equal(f.reason,'落点太陡');
 assert.equal(f.steep,true);
 const next=run(1);
 assert.equal(next.assisted,false);assert.equal(next.elapsed,0);
});

test('真实地形上 30 / 60 / 120 Hz 同操控同轨迹，卡顿时单帧限时',()=>{
 const flights=[30,60,120].map(hz=>{
  const f=run();
  for(let i=0;i<9*hz;i++)f.tick(1/hz,i>=3*hz&&i<4*hz?.38:0,i<5*hz?-.2:0);
  return f;
 });
 for(const f of flights){
  assert.equal(f.phase,'glide');
  assert.ok(f.position.distanceTo(flights[0].position)<1e-8);
 }
 const p=flights[0].position.clone();
 flights[0].tick(120,0,1);
 assert.ok(flights[0].position.distanceTo(p)<.007);
});

test('云端满速转向后松手，30 / 60 / 120 Hz 下的航迹和收速过程一致',()=>{
 const path=new Clearing(0,journey,field);
 const tracks=[30,60,120].map(hz=>{
  const f=new Wingsuit(path,'cloud');
  const points=[];
  f.jump();
  for(let i=0;i<5*hz;i++){
   f.tick(1/hz,i>=3*hz&&i<4*hz?.75:0,i>=3*hz?.3:0,i<4*hz);
   if((i+1)%(hz/30)===0)points.push([f.position.x,f.position.y,f.position.z,f.speedScale]);
  }
  assert.equal(points[89][3],12);
  assert.ok(points[124][3]>2.5&&points[124][3]<12);
  assert.equal(f.speedScale,1);
  assert.equal(f.terrainLimited,false);
  return points;
 });
 assert.deepEqual(tracks[0],tracks[1]);
 assert.deepEqual(tracks[1],tracks[2]);
});

function checkFlights(mode:Launch,headings:number[],turns:number[],expected:number,accelerate=false){
 // 持续拉起可沿深谷飞得比默认方向更久，给模拟留出足够时间。只限制不变量，
 // 不固定有多少次成功，以免将某一版手感参数误作验收阈值。
 let total=0,landed=0;
 for(const i of places.keys()){
  const path=new Clearing(i,journey,field);
  for(const aim of headings)
   for(const turn of turns)
    for(const dive of [-1,0,1])
     for(const manual of [false,true]){
      const f=new Wingsuit(path,mode);f.jump(aim);
      while(f.airborne&&f.elapsed<680){
       if(manual&&f.elapsed>3.5)f.deploy();
       f.tick(.05,f.elapsed>3&&f.elapsed<4.2?turn:0,f.open&&f.elapsed>9?1:dive,accelerate);
       const {x,y,z}=f.position;
       const ground=field.height(x,z);
       assert.ok(Number.isFinite(x+y+z+f.clearance+f.speed+f.sink)&&y>=ground-1e-8);
       assert.ok(Math.abs((y-ground)*1000-f.clearance)<1e-5);
       if(accelerate&&f.clearance<90)assert.ok(f.speedScale<=2.5);
      }
      assert.ok(f.phase==='landed'||f.phase==='impact');
      if(f.phase==='landed')landed++;
      total++;
     }
 }
 assert.equal(total,expected);
 assert.ok(landed>0&&landed<total);
}

test('五处山脊的 1350 组不同操控均能结束，失败和成功都不穿入地面',()=>{
 checkFlights('ridge',[-.55,-.4,-.21,-.1,0,.1,.21,.4,.55],[-1,-.5,0,.5,1],1350);
});

test('五处云端向十二个方向起飞，常速和加速各 1080 组均能结束并保持离地读数准确',()=>{
 // 云端能够转身出发，沿用山脊的正前方扇区会漏测背面的深谷和迎面陡坡。
 const headings=Array.from({length:12},(_,i)=>(i*30-180)*Math.PI/180);
 checkFlights('cloud',headings,[-1,0,1],1080);
 checkFlights('cloud',headings,[-1,0,1],1080,true);
});

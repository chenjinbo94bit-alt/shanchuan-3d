import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Relief} from '../src/aotai/relief.ts';
import {Journey} from '../src/aotai/journey.ts';
import {Walker,Clearing,places,eyeLevel} from '../src/aotai/walk.ts';

const data=readFileSync(new URL('../public/data/aotai.bin',import.meta.url));
const field=new Relief(Uint8Array.from(gunzipSync(data)).buffer),journey=new Journey(field);
const hiker=(i:number)=>new Walker(new Clearing(i,journey,field));

test('五处真实坡面按 60 Hz 连续步行，脚底贴地，眼高、角速度和着地次数在合理范围',()=>{
 assert.equal(places.length,journey.scenes.length);
 for(const [i,place] of places.entries()){
  const w=hiker(i);
  let last=w.pose(false),hits=0,frames=0;
  while(w.distance<place.length){
   assert.ok(frames++<5200);
   if(w.tick(1/60,1))hits++;
   const pose=w.pose(false),{position:p}=pose;
   const ground=field.height(p.x,p.z);
   assert.equal(pose.foot.y,ground);
   assert.ok(Math.abs((p.y-ground)*1000-eyeLevel)<.032);
   assert.ok(last.position.distanceTo(p)<.00004);
   assert.ok(Math.abs(last.pitch-pose.pitch)<.003);
   assert.ok(Math.abs(last.yaw-pose.yaw)<.003);
   last=pose;
  }
  assert.ok(hits>=55&&hits<=100);
  assert.equal(w.steps,hits);
  assert.equal(w.distance,place.length);
  assert.ok(!w.tick(.05,1));
 }
});

test('平稳视角去掉横摆、滚转和点头，拖动只改变视线且不能翻转',()=>{
 const w=hiker(2);
 for(let i=0;i<700;i++){
  w.tick(1/30,1);
  const pose=w.pose(true);
  assert.ok(Math.abs(pose.position.y-pose.foot.y-eyeLevel/1000)<1e-9);
  assert.ok(pose.roll===0);
  assert.equal(pose.yaw,w.path.heading);
  assert.ok(pose.foot.distanceTo(w.path.ground(w.distance))<1e-10);
 }
 const p=w.pose(true);
 w.tilt=8;w.look=-Math.PI;
 assert.ok(w.pose(true).pitch<Math.PI/2);
 assert.ok(w.pose(true).position.equals(p.position));
 w.tilt=-8;
 assert.ok(w.pose(true).pitch>-Math.PI/2);
});

test('相同时间在不同刷新率下进度一致，长帧不能瞬移，停止和后退均受边界限制',()=>{
 const distances=[30,60,120].map(rate=>{
  const w=hiker(0);
  for(let i=0;i<12*rate;i++)w.tick(1/rate,1);
  return w.distance;
 });
 assert.ok(Math.max(...distances)-Math.min(...distances)<.08);
 const w=hiker(1);
 for(let i=0;i<120;i++)w.tick(1/60,1,true);
 const before=w.distance;
 w.tick(20,1,true);
 assert.ok(w.distance-before<.17);
 w.stop();const stopped=w.distance;
 for(let i=0;i<120;i++)assert.equal(w.tick(1/60,0),false);
 assert.equal(w.distance,stopped);
 for(let i=0;i<360;i++)w.tick(1/60,-1);
 assert.equal(w.distance,0);
});

test('山肩前后视野改变来自真实高程遮挡',()=>{
 const w=hiker(1);
 const angle=(offset:number)=>{
  const p=w.path.ground(offset,0);
  let max=-Infinity;
  for(let i=1;i<250;i++){
   const q=w.path.ground(i+offset,0);
   max=Math.max(max,Math.atan2((q.y-p.y)*1000-eyeLevel,i));
  }
  return max*180/Math.PI;
 };
 assert.ok(angle(0)>6);
 assert.ok(angle(36)<2);
});

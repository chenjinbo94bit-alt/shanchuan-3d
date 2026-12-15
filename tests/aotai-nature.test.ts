import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Vector3,Vector4,PerspectiveCamera,Texture} from 'three';
import {MountainWeather,skies,type Sky} from '../src/aotai/weather.ts';
import {pastures,grazingPose,hoof} from '../src/aotai/grazing.ts';
import {Wildlife,eaglePose} from '../src/aotai/wildlife.ts';
import {Precipitation} from '../src/aotai/precipitation.ts';
import {setWingCamera} from '../src/aotai/wing-camera.ts';
import {Wingsuit} from '../src/aotai/wingsuit.ts';
import {Clearing,Walker,places} from '../src/aotai/walk.ts';
import {Journey} from '../src/aotai/journey.ts';
import {Relief} from '../src/aotai/relief.ts';

const field=new Relief(Uint8Array.from(gunzipSync(readFileSync(new URL('../public/data/aotai.bin',import.meta.url)))).buffer);
const journey=new Journey(field);
const paths=places.map((_,i)=>new Clearing(i,journey,field));
const kinds=Object.keys(skies) as Sky[];
function advance(sky:MountainWeather,seconds:number){
 for(let i=0;i<seconds*20;i++)sky.tick(.05);
}

test('五种初始天气均可抽到，自动变化不重复，锁定、取消与中途换天均保持连续',()=>{
 for(const [i,kind] of kinds.entries()){
  const sky=new MountainWeather(()=>(i+.5)/kinds.length);
  assert.equal(sky.target,kind);
  const original={...sky.state};
  advance(sky,35);
  assert.deepEqual(sky.state,original);
  advance(sky,29);
  assert.notEqual(sky.target,kind);
  sky.choose('rain',true);
  advance(sky,140);
  assert.equal(sky.mode,'rain');assert.equal(sky.state.rain,1);
  sky.choose('snow');advance(sky,.7);
  const halfway={...sky.state};
  assert.ok(halfway.snow>.3&&halfway.snow<.7);
  sky.choose('mist');assert.deepEqual(sky.state,halfway);
  advance(sky,2);
  assert.equal(sky.state.fog,1);
  sky.choose('auto');
  assert.notEqual(sky.target,'mist');assert.equal(sky.mode,'auto');
  const first=sky.target;
  advance(sky,66);assert.notEqual(sky.target,first);
 }
});

test('降雨、雪量、云量和风程在连续变化中有界，减弱动态效果不移动环境',()=>{
 const sky=new MountainWeather(()=>.99);
 for(let i=0;i<3600;i++){
  const t=sky.clock,wind=sky.drift;
  sky.tick(.15);
  const {rain,snow,cover,fog}=sky.state;
  assert.ok(rain>=0&&snow>=0&&rain+snow<=1.000001&&cover<=1&&fog<=1);
  assert.ok(sky.clock>t&&sky.drift>wind);
 }
 const t=sky.clock,wind=sky.drift;
 sky.choose('rain',true);sky.choose('snow');sky.tick(.12,true);
 assert.ok(!sky.changing&&sky.state.rain===0);
 assert.equal(sky.state.snow,1);assert.equal(sky.clock,t);assert.equal(sky.drift,wind);
});

test('六只羚牛连续五分钟，步态跨周期不跳帧，四蹄沿真实三角面行走，支撑蹄不滑动',()=>{
 const up=new Vector3(0,1,0);
 let count=0;
 for(const path of paths)for(const spot of pastures[path.index]){
  count++;
  let last:(Vector3|undefined)[]=[],prior:Vector3|undefined;
  let down=false,raised=false,walking=false;
  for(let i=0;i<=18000;i++){
   const p=grazingPose(path,spot,i/60);
   // 秒数直接取自帧号，能覆盖第一处 36.3、72.6 秒等浮点周期边界。
   if(prior)assert.ok(p.center.distanceTo(prior)<.000019);
   prior=p.center;down||=p.feeding>.97;raised||=p.feeding<.01;
   const support:Vector3[]=[];
   for(let k=0;k<4;k++){
    const foot=hoof(p,spot.radius/spot.size,k);
    const pos=new Vector3(foot.x,foot.y,foot.z).applyAxisAngle(up,-p.yaw).multiplyScalar(p.unit).add(p.center);
    const height=pos.y-field.height(pos.x,pos.z);
    assert.ok(Math.abs(height-foot.lift*p.unit)<1e-9);
    if(foot.lift<1e-10){
     support[k]=pos;
     const prev=last[k];
     if(prev)assert.ok(prev.distanceTo(pos)<1e-8);
    }else walking=true;
   }
   assert.ok(support.filter(Boolean).length>=3);
   last=support;
  }
  assert.ok(down&&raised&&walking);
 }
 assert.equal(count,6);
});

test('手机竖屏下三个有羚牛的场景入场都能看到至少一只，首只羚牛不会走出初始取景范围',()=>{
 const cam=new PerspectiveCamera(73,390/844,.000045,180);
 for(const path of paths){
  const spot=pastures[path.index][0];
  if(!spot)continue;
  const pose=new Walker(path).pose(false);
  cam.position.copy(pose.position);cam.rotation.set(pose.pitch,-pose.yaw,pose.roll,'YXZ');
  cam.updateMatrixWorld();
  for(let i=0;i<360;i++){
   const p=grazingPose(path,spot,i*.2);
   const chest=p.center.clone();chest.y+=p.unit*.9;chest.project(cam);
   assert.ok(Math.abs(chest.x)<(i?.999:.8)&&Math.abs(chest.y)<.9&&Math.abs(chest.z)<1);
  }
 }
});

test('金雕沿世界轨迹飞行，俯冲能入镜，转向和 12 倍飞行不会带走鸟群',()=>{
 const cam=new PerspectiveCamera(64,16/9,.000045,180);
 for(const site of paths){
  const normal=new Wingsuit(site,'cloud'),fast=new Wingsuit(site,'cloud');
  normal.jump();fast.jump();
  const view={flight:normal,site:new Clearing(site.index,journey,field,normal.start),look:0,tilt:0,settle:1,chase:1};
  let seen=0;
  for(let k=0;k<420;k++){
   const t=k/60;
   normal.tick(1/60,0,0);fast.tick(1/60,.36,0,true);
   setWingCamera(cam,view,false);
   for(let i=0;i<3;i++){
    const p=eaglePose(view.site,normal,t,i);
    const accelerated=eaglePose(view.site,fast,t,i);
    assert.deepEqual(p,accelerated);
    assert.ok(p.y-field.height(p.x,p.z)>.0059);
    if(i===2){
     const point=new Vector3(p.x,p.y,p.z);
     const distance=cam.position.distanceTo(point);
     point.project(cam);
     if(distance<.026&&Math.abs(point.x)<.95&&Math.abs(point.y)<.95&&Math.abs(point.z)<1)seen++;
    }
   }
  }
  assert.ok(seen>40);
  for(let k=0;k<=1800;k++)for(const i of [0,1]){
   const p=eaglePose(site,undefined,k/30,i);
   assert.ok(p.y-field.height(p.x,p.z)>.0059);
  }
 }
});

test('野生动物开关同步清除地面影子，轻量档减少动物和降水实例，切回晴天停绘雨雪',()=>{
 const sky=new MountainWeather(()=>.31);
 const marks=Array.from({length:3},()=>new Vector4());
 const tex=new Texture(),fauna=new Wildlife(sky,marks,tex),rain=new Precipitation(),site=paths[0];
 const render=(light:boolean)=>{
  fauna.show(site,undefined,site.center,sky,3,light);
  rain.show(site.center,sky,3,light,0);
 };
 sky.choose('rain',true);render(false);
 const count=rain.mesh.geometry.instanceCount;
 assert.ok(rain.mesh.visible&&count>0&&marks.every(m=>m.lengthSq()>0));
 render(true);
 assert.ok(rain.mesh.geometry.instanceCount<count&&marks[2].lengthSq()===0);
 sky.wildlife=false;sky.choose('clear',true);render(false);
 assert.ok(!fauna.group.visible&&marks.every(m=>m.lengthSq()===0)&&!rain.mesh.visible);
 sky.wildlife=true;sky.choose('snow',true);render(false);
 assert.ok(fauna.group.visible&&rain.mesh.visible);
 fauna.dispose();rain.dispose();tex.dispose();
});

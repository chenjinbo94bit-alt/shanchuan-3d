import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,PerspectiveCamera,Vector3} from 'three';
import {Relief} from '../src/aotai/relief.ts';
import {Journey,angle} from '../src/aotai/journey.ts';
import {Clearing,places} from '../src/aotai/walk.ts';
import {Wingsuit,type Launch} from '../src/aotai/wingsuit.ts';
import {Flyer} from '../src/aotai/flyer.ts';
import {vista} from '../src/aotai/daylight.ts';
import {setWingCamera,previewSky,stepPreview} from '../src/aotai/wing-camera.ts';
import type {AirView} from '../src/aotai/wings.ts';

const packed=readFileSync(new URL('../public/data/aotai.bin',import.meta.url));
const field=new Relief(Uint8Array.from(gunzipSync(packed)).buffer);
const journey=new Journey(field);
function create(i=0,mode:Launch='cloud'):AirView{
 const flight=new Wingsuit(new Clearing(i,journey,field),mode);
 return {flight,site:new Clearing(i,journey,field,flight.start),look:0,tilt:0,settle:1,chase:1};
}

test('高空俯瞰约 50 度，切镜头不切航迹，平稳模式抑制侧倾',()=>{
 const v=create(),cam=new PerspectiveCamera(64,16/9,.01,180),f=v.flight;
 f.jump();
 for(let i=0;i<30;i++)f.tick(.1,0,0);
 const p=f.position.clone(),alt=f.clearance,yaw=f.heading;
 for(let i=0;i<=20;i++){
  v.chase=i/20;
  const weight=setWingCamera(cam,v,false);
  if(i===20){
   assert.equal(weight,1);
   assert.ok(-cam.rotation.x/angle>48&&-cam.rotation.x/angle<51);
   assert.ok(cam.position.y>p.y+.002);
  }
  if(i===0){
   assert.equal(weight,0);
   assert.ok(-cam.rotation.x/angle<20);
   assert.ok(cam.position.distanceTo(p)<.001);
  }
  assert.ok(f.position.equals(p));assert.equal(f.clearance,alt);assert.equal(f.heading,yaw);
 }
 for(let i=0;i<12;i++)f.tick(.1,1,1);
 setWingCamera(cam,v,false);
 assert.ok(-cam.rotation.x/angle>63);
 const roll=Math.abs(cam.rotation.z);
 setWingCamera(cam,v,true);
 assert.ok(Math.abs(cam.rotation.z)<roll*.5);
});

test('加速拉宽俯瞰和第一人称视野，松手还原，平稳视角全程保持原视场角',()=>{
 const v=create(),f=v.flight,cam=new PerspectiveCamera(64,16/9,.01,180);
 const lens=(steady:boolean)=>{setWingCamera(cam,v,steady);return cam.fov;};
 f.jump();
 for(let i=0;i<30;i++)f.tick(.1,0,0);
 for(const chase of [1,0]){
  v.chase=chase;
  const normal=lens(false),steady=lens(true);
  for(let i=0;i<10;i++)f.tick(.1,0,0,true);
  assert.ok(lens(false)>=normal+7);
  assert.equal(lens(true),steady);
  for(let i=0;i<15;i++)f.tick(.1,0,0,true);
  assert.equal(f.speedScale,12);
  assert.ok(lens(false)>=normal+13);
  assert.equal(lens(true),steady);
  for(let i=0;i<9;i++)f.tick(.1,0,0);
  assert.equal(lens(false),normal);
 }
});

test('五处云端、山脊常速和加速时相机全程在地表之上，临地收回第一人称',()=>{
 const cam=new PerspectiveCamera(64,390/844,.01,180);
 for(const i of places.keys())for(const mode of ['ridge','cloud'] as const)for(const boost of [false,true]){
  const v=create(i,mode),f=v.flight;
  assert.equal(setWingCamera(cam,v,false),mode==='cloud'?1:0);
  f.jump();
  let min=Infinity,external=false;
  while(f.airborne&&f.elapsed<250){
   f.tick(.05,0,0,boost);
   const weight=setWingCamera(cam,v,false);
   external||=weight===1;
   const {x,y,z}=cam.position;
   min=Math.min(min,y-field.height(x,z));
   if(f.clearance<=12)assert.equal(weight,0);
  }
  assert.ok(external&&min>.00036,places[i].name);
  assert.equal(f.phase,'landed');
  assert.ok(Math.abs(cam.position.y-f.position.y-.00165)<1e-8);
 }
});

test('俯瞰的起飞预览、平飞、侧倾和开伞均完整入镜，销毁后不遗留模型资源',()=>{
 const v=create(),f=v.flight,flyer=new Flyer(),vertex=new Vector3();
 const cam=new PerspectiveCamera(64,1,.01,180);
 const shapes=new Set(),surfaces=new Set();
 flyer.group.traverse(obj=>{
  if(!(obj instanceof Mesh))return;
  const {geometry,material}=obj;
  shapes.add(geometry);surfaces.add(material);
  geometry.addEventListener('dispose',()=>shapes.delete(geometry));
  material.addEventListener('dispose',()=>surfaces.delete(material));
 });
 function frame(){
  for(const aspect of [16/9,390/844,320/568,844/390,1]){
   cam.aspect=aspect;
   flyer.pose(v,setWingCamera(cam,v,false),false);
   flyer.group.updateMatrixWorld(true);
   assert.equal(flyer.group.visible,true);
   let clip=0;
   flyer.group.traverseVisible(obj=>{
    if(!(obj instanceof Mesh))return;
    const position=obj.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++){
     vertex.fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld).project(cam);
     clip=Math.max(clip,Math.abs(vertex.x),Math.abs(vertex.y));
     assert.ok(vertex.z<1&&vertex.z>-1);
    }
   });
   assert.ok(clip<.94,f.phase+' '+aspect+' '+clip);
  }
 }
 frame();
 f.jump();
 for(let i=0;i<40;i++)f.tick(.1,0,0);
 frame();
 for(let i=0;i<26;i++)f.tick(.1,1,1,true);
 assert.equal(f.speedScale,12);
 frame();
 f.deploy();
 for(let i=0;i<15;i++){
  f.tick(.1,1,1);
  for(const weight of [.425,.55,.7,1]){
   v.chase=weight;
   frame();
  }
 }
 frame();
 v.chase=0;
 flyer.pose(v,setWingCamera(cam,v,false),false);
 assert.equal(flyer.group.visible,false);
 flyer.dispose();assert.equal(shapes.size,0);assert.equal(surfaces.size,0);
});

test('五处起跳前环看星空和日落不会覆盖选向，切换后加速、开伞和落地判定与原航迹一致',()=>{
 for(const i of places.keys())for(const mode of ['cloud','ridge'] as const)for(const turn of [false,true]){
  const v=create(i,mode),f=v.flight,reference=create(i,mode).flight;
  const camera=new PerspectiveCamera(64,16/9,.01,180);
  const initial=f.heading;
  // 人为加入选向，防止错误地重置为默认航向也通过。
  v.look=turn?(mode==='cloud'?.024:.006):0;
  const look=v.look;
  previewSky(v,vista('stars',0,true));stepPreview(v,.7,false);
  setWingCamera(camera,v,false);
  const last=camera.quaternion.clone();
  previewSky(v,vista('dusk',17.9,true));setWingCamera(camera,v,false);
  assert.ok(last.angleTo(camera.quaternion)<.0001);
  stepPreview(v,1.5,false);setWingCamera(camera,v,false);
  assert.equal(f.heading,initial);assert.equal(v.look,look);
  assert.ok(camera.rotation.x>-.22&&camera.rotation.x<.05);
  previewSky(v,undefined);f.jump(v.look);v.look=0;reference.jump(look);
  let frames=0;
  while(f.airborne&&frames++<2500){
   f.tick(.1,0,0,true);reference.tick(.1,0,0,true);
   stepPreview(v,.1,false);
   if(frames===12)previewSky(v,vista('stars',0,true),true);
   if(frames>=8)assert.equal(v.preview,undefined);
   setWingCamera(camera,v,false);
  }
  // 偏离原航向后可能落到陡坡，成功与失败都必须和完全相同输入的无观景飞行一致。
  if(!turn)assert.equal(f.phase,'landed',mode+' '+places[i].name);
  assert.ok(!f.airborne&&f.assisted);
  assert.equal(f.phase,reference.phase);assert.equal(f.reason,reference.reason);
  assert.ok(f.position.equals(reference.position)&&f.elapsed===reference.elapsed);
  assert.equal(f.heading,reference.heading);
 }
});

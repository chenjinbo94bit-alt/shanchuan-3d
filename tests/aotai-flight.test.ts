import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {Relief} from '../src/aotai/relief.ts';
import {Journey,eye,sampleCount,duration,angle,fov,blendShot} from '../src/aotai/journey.ts';
import {triangles} from '../src/aotai/terrain.ts';

const zipped=readFileSync(new URL('../public/data/aotai.bin',import.meta.url));
const buffer=Uint8Array.from(gunzipSync(zipped)).buffer;
const field=new Relief(buffer),tour=new Journey(field);

test('高空视野内主脊两侧保留原图间距，所有显示顶点逐一对应原 PNG 像素',async()=>{
 const source=await import(new URL('../scripts/aotai-raster.mjs',import.meta.url).href);
 const raster=source.readRelief();
 const header=new DataView(buffer),w=field.x.length;
 assert.equal(field.tiles,130);
 assert.equal(w*field.z.length,2049*1089);
 for(const [axis,start,end] of [[field.x,768,2368],[field.z,896,1728]] as const){
  const origin=axis===field.x?1600:1280;
  const raw=Array.from(axis,v=>Math.round(v/field.step)+origin);
  assert.equal(raw.indexOf(end)-raw.indexOf(start),end-start);
 }
 for(let y=0;y<field.z.length;y++){
  const row=header.getUint16(32+(y+w)*2,true)*source.width;
  for(let x=0;x<w;x++){
   const i=header.getUint16(32+x*2,true);
   if(field.meters[y*w+x]!==raster[row+i])assert.fail(`网格与源文件不同 ${x},${y}`);
  }
 }
});

test('加载拒绝截断、错位和损坏的高程数据',()=>{
 assert.throws(()=>gunzipSync(zipped.subarray(0,zipped.length-3)));
 assert.throws(()=>new Relief(buffer.slice(0,-1)),/长度/);
 const invalid=buffer.slice(0);new DataView(invalid).setUint32(20,0,true);
 assert.throws(()=>new Relief(invalid),/范围/);
 const reversed=buffer.slice(0);new DataView(reversed).setUint16(34,0,true);
 assert.throws(()=>new Relief(reversed),/网格/);
 const missing=buffer.slice(0);new DataView(missing).setUint16(32+2*(field.x.length+field.z.length),0,true);
 assert.throws(()=>new Relief(missing),/缺测/);
});

test('三角形有正面积，四档分辨率均完整覆盖分块并共用四周 256 个边点',()=>{
 for(const level of [1,2,4,8]){
  const idx=triangles(level).array;
  const edges=new Set<number>();
  let area=0;
  for(let j=0;j<idx.length;j+=3){
   const [a,b,c]=[idx[j],idx[j+1],idx[j+2]];
   for(const k of [a,b,c]){
    assert.ok(k<65*65);
    if(k%65===0||k%65===64||k<65||k>=65*64)edges.add(k);
   }
   const cross=(b%65-a%65)*(Math.floor(c/65)-Math.floor(a/65))-(c%65-a%65)*(Math.floor(b/65)-Math.floor(a/65));
   assert.ok(cross<0);area-=cross/2;
  }
  assert.equal(area,64*64);assert.equal(edges.size,256);
 }
});

test('剖面和章节读取同一地表，模型顶点不替换为文献峰高',()=>{
 assert.equal(tour.focus.length,2049);
 assert.equal(tour.scenes.length,5);
 assert.equal(Math.round(tour.at(0).y*1000),3487);
 assert.equal(Math.round(tour.at(1).y*1000),3753);
 assert.equal(Math.round(tour.at(tour.scenes[2].t).y*1000),2602);
 for(const [i,s] of tour.scenes.entries())assert.equal(tour.chapter(s.t),i);
 for(const p of tour.focus)assert.equal(field.height(p.x,p.z),p.y);
 assert.deepEqual(tour.at(-1),tour.at(0));assert.deepEqual(tour.at(2),tour.at(1));
});

test('横屏和竖屏各两种倍率，每条曲线全程检查镜头离地、焦点视线与速度',()=>{
 for(const aspect of [16/9,390/844])for(const gain of [1,1.6]){
  let last,pose;
  for(let i=0;i<=sampleCount;i++){
   const t=i/sampleCount,shot=tour.follow(t,gain,aspect),p=tour.at(t);
   const cam=eye(shot,field,gain);
   assert.ok(cam.y-field.height(cam.x,cam.z)*gain>1);
   if(last&&pose){
    assert.ok(cam.distanceTo(last)*sampleCount/duration<1.3);
    assert.ok(Math.abs(shot.yaw-pose.yaw)/angle*sampleCount/duration<12);
   }
   p.y=(p.y+.019)*gain;
   for(let j=1;j<180;j++){
    const a=j/180,h=field.height(p.x+(cam.x-p.x)*a,p.z+(cam.z-p.z)*a)*gain;
    if(h>p.y+(cam.y-p.y)*a+.004)assert.fail(`焦点被挡 ${i} / ${aspect} / ${gain}`);
   }
   last=cam;pose=shot;
  }
 }
});

test('全景五处观察点完整入镜，任意切换距地安全且选择较短的转角',()=>{
 for(const aspect of [16/9,4/3,1,.89,390/844,844/390])for(const gain of [1,1.6]){
  const shot=tour.overview(gain,aspect),camera=new PerspectiveCamera(fov,aspect,.012,180);
  camera.position.copy(eye(shot,field,gain));camera.lookAt(shot.x,shot.y,shot.z);
  camera.setViewOffset(aspect,1,(.5-shot.u)*aspect,.5-shot.v,aspect,1);camera.updateMatrixWorld();
  for(const s of tour.scenes){
   const p=tour.at(s.t);p.y=p.y*gain+.06;p.project(camera);
   assert.ok(Math.abs(p.x)<.99&&Math.abs(p.y)<.92&&p.z<1);
   for(let k=0;k<=40;k++){
    const mid=blendShot(tour.follow(s.t,gain,aspect),shot,k/40),cam=eye(mid,field,gain);
    assert.ok(cam.y>=field.height(cam.x,cam.z)*gain+.129);
   }
  }
  const reverse=blendShot({...shot,yaw:angle*359},{...shot,yaw:angle},.5);
  assert.ok(Math.abs(reverse.yaw/angle-360)<.001);
 }
});

test('自由视角可环绕陡坡，最小半径下仍保持相机在当地山体之上',()=>{
 for(const t of [0,.24,.44,.6,.9,1])for(let degree=0;degree<360;degree+=5){
  const shot={...tour.follow(t,1.6,1.4),pitch:6*angle,range:.46,yaw:degree*angle};
  const cam=eye(shot,field,1.6);
  assert.ok(cam.y>=field.height(cam.x,cam.z)*1.6+.129);
 }
});

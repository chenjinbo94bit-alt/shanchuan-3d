import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {toWorld,fromWorld} from '../src/scene-geo.ts';
import {FlightHeight,northFace,riverPath,RiverCamera,summitView,summitWeight,reaches} from '../src/passage.ts';

const data=JSON.parse(readFileSync(new URL('../public/data/rivers.geojson',import.meta.url),'utf8'));
const lines:[number,number][][]=data.features.filter((f:any)=>f.properties.id==='yangtze')
 .flatMap((f:any)=>f.geometry.coordinates.map((l:number[][])=>l.map(p=>toWorld(p[0],p[1]))));
test('乱序长江河段从高原连续走到河口，三峡停靠在 OSM 河道节点',()=>{
 const points=riverPath(lines.slice().reverse());
 assert.equal(lines.length,981);
 assert.deepEqual(points[0],toWorld(90.68125,34.260417));
 assert.deepEqual(points.at(-1),toWorld(122.3684686,30.9935035));
 const camera=new RiverCamera(points),gorge=camera.view(reaches.find(v=>v.label==='三峡')!.t);
 assert.deepEqual(fromWorld(gorge.x,gorge.z).map(n=>Number(n.toFixed(7))),[110.7781291,30.9506535]);
 for(let i=0;i<=1000;i++){
  const p=camera.view(i/1000);assert.ok(Number.isFinite(p.x+p.z+p.yaw));assert.ok(p.radius>=40&&p.pitch<69);
 }
});
test('长江航拍按大河段缓转，横移速度连续，拖动后同一进度得到相同的机位',()=>{
 const camera=new RiverCamera(riverPath(lines)),fps=60,steps=132*fps;
 let prev=camera.view(0),turn=0,topSpeed=0,acceleration=0,vx=0,vz=0;
 const atWuhan=camera.view(.91);
 for(let i=1;i<=steps;i++){
  const v=camera.view(i/steps),delta=Math.abs(v.yaw-prev.yaw);
  turn+=delta;topSpeed=Math.max(topSpeed,delta*fps);
  const x=(v.x-prev.x)*fps,z=(v.z-prev.z)*fps;
  // 用视距归一化，避免高原广角的移动量掩盖三峡近景的一帧急转。
  acceleration=Math.max(acceleration,Math.hypot(x-vx,z-vz)*fps/v.radius);
  vx=x;vz=z;prev=v;
 }
 assert.ok(topSpeed<2,`最大转速 ${topSpeed}°/秒`);
 assert.ok(turn<75,`累计转向 ${turn}°`);
 assert.ok(acceleration<.4,`相对加速度 ${acceleration}`);
 assert.ok(Math.hypot(vx,vz)<1);
 assert.deepEqual(camera.view(.91),atWuhan);
});

test('十一处取景点落在真实主干上，弯道平滑后同进度河道仍在取景范围内',()=>{
 const path=riverPath(lines),camera=new RiverCamera(path);
 const lengths=[0];
 for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
 const indices=reaches.map(({t,at})=>{
  const [x,z]=toWorld(at[0],at[1]),view=camera.view(t);
  const index=path.reduce((best,[a,b],i)=>Math.hypot(x-a,z-b)<Math.hypot(x-path[best][0],z-path[best][1])?i:best,0);
  assert.ok(Math.hypot(view.x-path[index][0],view.z-path[index][1])<1e-6);
  return index;
 });
 // 独立按河长找回同一时刻的河道，用 30° 垂直视场和 4:3 窗口检查平面投影。
 for(let i=1;i<indices.length;i++){
  let k=indices[i-1];
  for(let j=1;j<240;j++){
   const u=j/240,d=lengths[indices[i-1]]*(1-u)+lengths[indices[i]]*u;
   while(lengths[k+1]<d)k++;
   const f=(d-lengths[k])/(lengths[k+1]-lengths[k]);
   const {x,z,yaw,pitch,radius,channel}=camera.view(reaches[i-1].t*(1-u)+reaches[i].t*u);
   const riverX=path[k][0]*(1-f)+path[k+1][0]*f,riverZ=path[k][1]*(1-f)+path[k+1][1]*f;
   assert.ok(channel&&Math.hypot(channel[0]-riverX,channel[1]-riverZ)<1e-6,'高度应参考同一时刻的真实河道');
   const dx=riverX-x,dz=riverZ-z;
   const angle=yaw*Math.PI/180,tilt=pitch*Math.PI/180;
   const forward=dx*Math.sin(angle)+dz*Math.cos(angle);
   const half=(radius-forward*Math.sin(tilt))*Math.tan(Math.PI/12);
   assert.ok(Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))<half*4/3*.85);
   assert.ok(Math.abs(forward*Math.cos(tilt))<half*.85);
  }
 }
});

test('上游缺段或接头错误时拒绝创建假路线',()=>{
 assert.throws(()=>riverPath(lines.slice(1)));
 assert.throws(()=>riverPath([...lines,lines[0]]));
 assert.throws(()=>riverPath([[[1,2],[2,3]],[[8,5],[9,7]]]));
});
test('珠峰高程换层时逐步抬升，慢帧与高刷屏同速收敛，切换章节不沿用旧高度',()=>{
 const values:number[]=[];
 for(const fps of [30,60,120]){
  const height=new FlightHeight();
  let y=height.sample(9.52,0);
  assert.equal(y,9.52);
  for(let i=1;i<=fps*3;i++){
   const next=height.sample(9.87,i*1000/fps);
   assert.ok(next>=y&&next<=9.87);
   assert.ok((next-y)*fps<1.1);
   if(i===fps/2)values.push(next);
   y=next;
  }
  assert.equal(y,9.87);assert.equal(height.moving,false);
  height.reset();
  assert.equal(height.sample(.12,4500),.12);
  assert.ok(height.sample(5,10000)<.65);
 }
 assert.ok(values[0]>9.79&&values[0]<9.87);
 assert.ok(Math.max(...values)-Math.min(...values)<1e-8);
});

test('珠峰终点由西北朝向主峰，收敛过程中不能在全国尺度进入仰角',()=>{
 const peak=toWorld(86.925,27.988);let previous=9000,heading=0;
 for(let i=0;i<=1000;i++){
  const view=summitView(i/1000,peak);
  assert.ok(view.radius<=previous&&view.radius>=10&&view.pitch<107);
  assert.ok(view.yaw<=heading&&heading-view.yaw<.35);
  if(view.pitch>90)assert.equal(summitWeight(view.x,view.z,view.radius,peak),1);
  previous=view.radius;heading=view.yaw;
 }
 const p=summitView(1,peak);
 assert.equal(p.x,peak[0]);assert.equal(p.z,peak[1]);
 assert.deepEqual([p.radius,p.pitch,p.yaw],[northFace.radius,northFace.pitch,northFace.yaw]);
 assert.ok(p.pitch>90&&p.yaw< -90&&p.yaw> -180);
});

test('珠峰局部近景在全国、普通山峰和远离图幅后完全退出',()=>{
 const peak=toWorld(86.925,27.988),[x,z]=peak;
 assert.equal(summitWeight(x,z,8800,peak),0);
 assert.equal(summitWeight(...toWorld(117.1,36.26),12,peak),0);
 assert.equal(summitWeight(x,z,15,peak),1);
 for(const [dx,d] of [[20,8],[0,60],[19,130]])assert.equal(summitWeight(x+dx,z,d,peak),0);
 let last=1;
 for(let i=0;i<=100;i++){
  const w=summitWeight(x+i*.2,z,18+i*.36,peak);
  assert.ok(w<=last&&last-w<=.06&&w>=0);last=w;
 }
});

test('长江主干每个折点都可从随包 z8–10 直接取到高程，珠峰终点保留 z12',()=>{
 const root=new URL('../public/terrain/',import.meta.url);
 const tiles=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8')).tiles;
 const keyAt=(x:number,z:number,level:number)=>{
  const [lon,lat]=fromWorld(x,z),n=2**level;
  return [level,Math.floor((lon+180)/360*n),Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*n/2)].join('/');
 };
 const keys=new Set<string>();
 for(const [x,z] of riverPath(lines))for(const level of [8,9,10])keys.add(keyAt(x,z,level));
 keys.add(keyAt(...toWorld(86.925,27.988),12));
 for(const key of keys){
  assert.ok(tiles[key],key);
  assert.equal(readFileSync(new URL(key+'.png',root)).length,tiles[key].bytes);
 }
});

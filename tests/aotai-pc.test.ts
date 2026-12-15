import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3,Group} from 'three';
import {Journey} from '../src/aotai/journey.ts';
import {Relief} from '../src/aotai/relief.ts';
import {Walker,Clearing,walkPlaces,valleyClearance} from '../src/aotai/walk.ts';
import {Obstacles} from '../src/aotai/habitat.ts';
import {WalkCamera} from '../src/aotai/walk-camera.ts';
import {Course} from '../src/aotai/course.ts';
import {waterReach} from '../src/aotai/stream.ts';
import {Crossing,chapters,Passage} from '../src/aotai/passage.ts';
import {Framing} from '../src/aotai/framing.ts';
import {Encounter,PastureRange,pastures,grazingPose} from '../src/aotai/grazing.ts';
import data from '../src/aotai/stream-data.json' with {type:'json'};

const buf=readFileSync(new URL('../public/data/aotai.bin',import.meta.url));
const field=new Relief(Uint8Array.from(gunzipSync(buf)).buffer);
const journey=new Journey(field),river=new Course(field);
const site=(index:number)=>new Clearing(index,journey,field);
const free=(index:number)=>{const w=new Walker(site(index));w.free();return w;};
const close=(a:number,b:number,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`预期 ${b}，实际 ${a}`);

test('七个起点均可走过一公里，脚底逐帧采高，越过原路段终点不切景',()=>{
 for(const [i] of walkPlaces.entries()){
  const w=free(i),start=w.foot.clone();
  for(let k=0;k<6000&&w.travelled<=1001;k++){
   w.wander(.08,1,0,true);
   assert.equal(w.path.index,i);
   close(w.foot.y,field.height(w.foot.x,w.foot.z));
   assert.equal(w.edge,false);
  }
  assert.ok(w.travelled>1000&&w.foot.distanceTo(start)>.80);
  assert.ok(w.steps>900&&w.ascent>=0);
 }
});

test('W 实时跟随镜头，AD 横移，反向与斜向在同一坡面归一，不因切人称改变位置',()=>{
 const w=free(0),p=w.foot.clone();
 for(const [angle,forward,side] of [[0,1,0],[Math.PI/2,1,0],[Math.PI,-1,0],[-Math.PI/2,0,1],[2,1,-1]]){
  w.look=angle-w.path.heading;w.third=!w.third;
  close(p.distanceTo(w.foot),0);
  w.wander(.08,forward,side,false);
  const dx=w.foot.x-p.x,dz=w.foot.z-p.z;
  const dir=angle+Math.atan2(side,forward);
  close(dx/Math.hypot(dx,dz),Math.sin(dir));
  close(dz/Math.hypot(dx,dz),-Math.cos(dir));
  p.copy(w.foot);
 }
 w.stop();w.wander(48,0,0);
 assert.ok(w.foot.equals(p));
});

test('自由行走以可见障碍作切向绕行，抵达真实数据边缘才停止前进',()=>{
 const w=free(0),p=w.foot.clone();
 const obstacles=new Obstacles();
 const rock={x:p.x,z:p.z-.003,r:.82,base:p.y-.002,top:p.y+.002};
 obstacles.add(rock);
 w.look=-w.path.heading;
 let side=0;
 for(let i=0;i<160;i++){
  w.wander(.04,1,0,true,obstacles);
  assert.ok(Math.hypot(w.foot.x-rock.x,w.foot.z-rock.z)*1000>=rock.r+.2399);
  side=Math.max(side,Math.abs(w.foot.x-p.x));
 }
 assert.ok(w.foot.z<rock.z-.005&&side>.001);
 w.foot.z=field.z[0]+.00201;
 w.foot.y=field.height(w.foot.x,w.foot.z);
 w.wander(.1,1,0,true);
 assert.equal(w.edge,true);
 close(w.foot.z,field.z[0]+.002);
 w.look+=Math.PI;w.wander(.1,1,0,true);
 assert.equal(w.edge,false);
});

test('第三人称绕人环拍与收臂不入地，第一人称保留视线，摄影不推进玩家',()=>{
 const cam=new PerspectiveCamera(50,16/9),rig=new WalkCamera();
 for(const i of [0,3,4,5,6]){
  const w=free(i),origin=w.foot.clone();
  for(let j=0;j<180;j++){
   w.range=2.2+j%8;w.look=j*.035;w.tilt=1.24*Math.sin(j*.16);
   rig.frame(cam,w,false,.05);
   assert.ok(cam.position.y>field.height(cam.position.x,cam.position.z)+.00011);
   const d=cam.getWorldDirection(new Vector3()),yaw=w.path.heading+w.look;
   close(d.x*Math.cos(yaw)+d.z*Math.sin(yaw),0);
  }
  const photo=new Framing(cam,field),target=new Group();
  target.position.copy(w.foot);target.scale.setScalar(.001);
  photo.subject('徒步者',target,[1.6,1.5,4.4],[0,1,0],38,cam.aspect);
  photo.select(1);photo.rotate(.9,.8);photo.frame(cam);
  assert.ok(cam.position.y>field.height(cam.position.x,cam.position.z));
  assert.ok(w.foot.equals(origin));assert.equal(w.travelled,0);
  w.third=false;rig.frame(cam,w,true,.05);
  close(cam.position.y,origin.y+.00165);
 }
});

test('林下擦过身后树干时平移机位，保持角色在画幅里且前进方向不变',()=>{
 const w=free(0),p=w.foot,cam=new PerspectiveCamera(50,16/9),rig=new WalkCamera();
 w.look=-w.path.heading;
 const obstacles=new Obstacles();
 // 复现场景内贴近树干的相对位置。正后方和常用肩位均被挡住，另一侧仍有完整视线。
 obstacles.add({x:p.x+.000021,z:p.z+.000908,r:.214,base:p.y-.002,top:p.y+.009});
 const shoulder=p.clone();shoulder.y+=.00118;
 const visible=rig.frame(cam,w,false,1/60,obstacles);
 assert.equal(visible,true);
 assert.ok(cam.position.distanceTo(p)>.004);
 assert.ok(Math.abs(p.clone().project(cam).x)<.8);
 close(obstacles.clearance(shoulder,cam.position),1);
 close(cam.getWorldDirection(new Vector3()).x,0);
});

test('河网来自同一 ID，150 个节点沿真实三角网边连续下行，两处入口沿同一河段相距约 1.88 公里',()=>{
 assert.equal(data.hydroRiversId,40551499);
 assert.equal(river.nodes.length,150);assert.equal(data.reference.length,13);
 close(river.length.at(-1)!,5232.85,.01);
 let largest=0;
 for(let i=1;i<river.nodes.length;i++){
  const a=river.nodes[i-1],b=river.nodes[i];
  const [x,z]=data.vertices[i],dx=x-data.vertices[i-1][0],dz=z-data.vertices[i-1][1];
  assert.ok(Math.abs(dx)<=1&&Math.abs(dz)<=1&&dx*dz<=0);
  assert.ok(a.y>=b.y-.000001);
  for(let k=0;k<=10;k++){
   const t=k/10,p=a.clone().lerp(b,t);
   close(field.height(p.x,p.z),p.y,.000002);
   close(river.near(p.x,p.z)!.distance,0,1e-7);
  }
  const gap=data.reference.slice(1).map(([u,v],j)=>{
   const [p,q]=data.reference[j],dx=u-p,dz=v-q;
   const t=Math.min(1,Math.max(0,((x-p)*dx+(z-q)*dz)/(dx*dx+dz*dz)));
   return Math.hypot(x-p-dx*t,z-q-dz*t)*field.step*1000;
  });
  largest=Math.max(largest,Math.min(...gap));
 }
 assert.ok(largest>130&&largest<136);
 const [a,b]=[5,6].map(i=>{const p=site(i).center;return river.near(p.x,p.z)!;});
 close(a.distance,17.4);close(b.distance,7.2);close(b.along-a.along,1874.84,.1);
});

test('水面网格可见深度有界、边缘沉入坡面、相邻区块共用同一横断面',()=>{
 let previous:Vector3[]=[];
 for(let i=0;i<river.nodes.length-1;i+=5){
  const g=waterReach(field,river,i,Math.min(i+5,river.nodes.length-1));
  const pos=g.getAttribute('position'),current=g.getAttribute('current');
  const seam:Vector3[]=[];
  for(let j=0;j<pos.count;j++){
   const p=new Vector3().fromBufferAttribute(pos,j).multiplyScalar(.001).add(river.nodes[i]);
   const depth=(p.y-field.height(p.x,p.z))*1000;
   close(depth,current.getZ(j),.001);
   assert.ok(depth<.638&&depth>-.082);
   if(j%19===0||j%19===18)assert.ok(depth<-.078);
   if(j<19&&previous.length)assert.ok(p.distanceTo(previous[j])<.000001);
   if(j>=pos.count-19)seam.push(p);
  }
  previous=seam;g.dispose();
 }
});

test('两段河谷行走中心线与布景预留区逐点一致，不改变远处的自由地面',()=>{
 const reserved=valleyClearance(river.nodes);
 for(const i of [5,6]){
  const path=site(i);
  for(let k=0;k<=100;k++){
   const d=k*path.place.length/100,p=path.ground(d);
   assert.equal(reserved(p.x,p.z,.1),true);
   const open=path.ground(d,path.bend(d)+4);
   assert.equal(reserved(open.x,open.z,.9),false);
  }
 }
});

test('跨格子布景给人物留出转身距离，拒绝相互卡住的双石夹角',()=>{
 const obstacles=new Obstacles();
 const stone=(x:number,z:number,r:number)=>({x:x*.001,z:z*.001,r,base:0,top:.003});
 assert.ok(obstacles.place(stone(5.9,-5.9,.86)));
 assert.equal(obstacles.place(stone(6.12,-6.4,.56)),false);
 assert.equal(obstacles.place(stone(7.92,-5.9,.33)),false);
 assert.ok(obstacles.place(stone(8.08,-5.9,.35)));
 const p=new Vector3(.0069,.001,-.0059);
 obstacles.slide(p,.13,0);
 assert.ok(p.x>.00699);
 obstacles.clear();
 assert.ok(obstacles.place(stone(6.12,-6.4,.56)));
});

test('河床与水面横断面共用深度，涉水收速、缩步，出水后恢复',()=>{
 const path=site(6),w=new Walker(path,river),dry=free(6);
 const wetFoot=river.nodes[119].clone();
 assert.equal(river.depth(path.center),0);
 assert.ok(river.depth(wetFoot)>.36);
 w.free().copy(wetFoot);dry.foot.copy(wetFoot);
 w.look=dry.look=Math.PI-path.heading;
 for(let i=0;i<20;i++){w.wander(.04,1,0,true);dry.wander(.04,1,0,true);}
 assert.ok(w.velocity<dry.velocity*.55);
 assert.ok(w.strideLength<dry.strideLength);
 assert.ok(w.immersion>.87);
 w.look=Math.PI/2-path.heading;
 for(let i=0;i<160;i++)w.wander(.04,1,0,true);
 assert.equal(w.immersion,0);
 assert.ok(w.foot.x-wetFoot.x>.011);
 assert.ok(w.strideLength>.8);
});

test('七幕时间连续，短途飞越任意时刻不穿山、不计步',()=>{
 const day=new Passage();
 for(let i=0;i<chapters.length-1;i++){
  day.index=i;
  const a=site(day.chapter.place),b=site(day.next!.place);
  assert.ok(day.hour(0)<day.hour(1));
  const c=day.crossing=new Crossing(field,a.ground(a.place.length),b.ground(0),river);
  assert.equal(!!c.valley,day.chapter.place===5);
  let prior=day.hour(0);
  for(let j=0;j<=180;j++){
   c.progress=j/180;
   const {p}=c.camera(field);
   assert.ok(p.y-field.height(p.x,p.z)>.024);
   if(c.valley)assert.ok(river.near(p.x,p.z)!.distance<54);
   assert.ok(prior<=day.hour(0));prior=day.hour(0);
  }
  assert.equal(day.hour(1),day.next!.from);
  day.crossing=undefined;
 }
 assert.equal(day.walked,0);
});

test('羚牛活动范围沿途按世界位置更新，离开再返回也能找到原场地',()=>{
 const range=new PastureRange(),path=site(6);
 range.update(path,path.center,river);assert.equal(range.herd.length,1);
 const herdAt=(d:number)=>{
  const p=path.ground(d,0);
  range.update(path,p,river);
  return range.herd;
 };
 assert.equal(herdAt(5)[0],pastures[6][0]);
 const saved=[];
 for(let d=220;d<=2400;d+=50){
  const group=herdAt(d);
  if(!group.length)continue;
  for(const animal of group){
   const foot=path.ground(animal.d,animal.side);
   assert.equal(range.occupied(foot.x,foot.z,.51),true);
   assert.equal(river.depth(foot),0);
  }
  saved.push({d,group});
 }
 assert.ok(saved.length>0);
 const first=saved[0];
 assert.deepEqual(herdAt(first.d),first.group);
});

test('羚牛先警觉再移开，动作定格时不改变位置，抬蹄之外严格贴地',()=>{
 const a=site(0),spot=pastures[0][0],animal=new Encounter();
 const initial=grazingPose(a,spot,0),far=initial.center.clone().add(new Vector3(.019,0,0));
 assert.equal(animal.sample(a,spot,0,far).watch,0);
 const visitor=initial.center.clone().add(new Vector3(.003,0,0));
 const before=animal.sample(a,spot,0,visitor);
 assert.equal(before.watch,1);close(before.p.center.distanceTo(initial.center),0);
 let end=initial;
 for(let k=1;k<=780;k++){
  end=animal.sample(a,spot,k/60,visitor).p;
  for(let leg=0;leg<4;leg++){
   const q=animal.planted(end,spot.radius/spot.size,leg);
   close(q.y-q.lift,end.ground(q.x,q.z));
   assert.ok(q.lift>=0&&q.lift<.11);
  }
 }
 assert.ok(end.center.distanceTo(visitor)>.007);
 assert.equal(animal.sample(a,spot,13,visitor).p.center.distanceTo(end.center),0);
});

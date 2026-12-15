import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector2,Vector3,Plane,Raycaster} from 'three';
import * as geo from '../src/scene-geo.ts';

test('Three.js 世界坐标能够往返中国四个地形验收点',()=>{
 for(const p of [[90,33],[104.1,30.7],[110.7,30.9],[116.4,37.5]]){
  const world=geo.toWorld(p[0],p[1]),back=geo.fromWorld(world[0],world[1]);
  assert.ok(Math.abs(back[0]-p[0])<1e-8);assert.ok(Math.abs(back[1]-p[1])<1e-8);
 }
});
test('海拔以米输入，在 Mercator 空间按局部尺度换算公里，1倍不改变真实高程',()=>{
 assert.equal(geo.heightInWorld(1000,0,1),1);
 assert.ok(Math.abs(geo.heightInWorld(1000,60,1)-2)<1e-9);
 assert.ok(Math.abs(geo.heightInWorld(8848.86,28,6)/geo.heightInWorld(8848.86,28,1)-6)<1e-9);
});
test('LOD 保持数量有界，远近视角保留覆盖且不重复选择父子瓦片',()=>{
 const far=geo.chooseTiles([0,6000,5500],900),near=geo.chooseTiles([600,35,450],900);
 for(const tiles of [far,near]){
  assert.ok(tiles.length>0&&tiles.length<=160);
  assert.equal(new Set(tiles.map(t=>t.key)).size,tiles.length);
  for(const a of tiles)for(const b of tiles)if(a.z<b.z)assert.ok(!(b.x>> (b.z-a.z)===a.x&&b.y>>(b.z-a.z)===a.y),'父子不能同时作为最终可见瓦片');
 }
 assert.ok(Math.max(...near.map(t=>t.z))>Math.max(...far.map(t=>t.z)));
});
test('拾取真实线段的距离，不把整条河流包围框当作河道',()=>{
 assert.equal(geo.segmentDistance(5,3,0,0,10,0),3);
 assert.equal(geo.segmentDistance(15,0,0,0,10,0),5);
 assert.equal(geo.segmentDistance(2,2,0,0,0,0),Math.sqrt(8));
});

test('偏心缩放保持水平焦面锚点，倾斜、旋转和详情偏移下往返都能复原',()=>{
 for(const [w,h,dx,dy,pitch,bearing] of [[1280,720,0,8.64,54,0],[1440,900,186,10,62,-23],[390,844,0,115,30,53],[844,390,158,0,68,32]]){
  const camera=new PerspectiveCamera(geo.fieldOfView,w/h,.04,42000);
  camera.setViewOffset(w,h,dx,dy,w,h);
  const target=new Vector3(235,4.6,-140),start=target.clone();
  camera.position.setFromSphericalCoords(7816,pitch*Math.PI/180,bearing*Math.PI/180).add(target);
  camera.lookAt(target);camera.updateMatrixWorld();
  const origin=camera.position.clone();
  for(const pointer of [new Vector2(-.344,.375),new Vector2(.48,-.38),new Vector2(.1,.76)]){
   const fixed=new Raycaster();fixed.setFromCamera(pointer,camera);
   const anchor=fixed.ray.intersectPlane(new Plane(new Vector3(0,1,0),-target.y),new Vector3())!;
   for(let i=0;i<20;i++)for(const scale of [.38,1/.38]){
    const before=camera.position.distanceTo(target);
    camera.position.sub(target).multiplyScalar(scale).add(target);
    const shift=geo.zoomTranslation(camera,target,pointer,before);
    target.add(shift);camera.position.add(shift);camera.updateMatrixWorld();
    const screen=anchor.clone().project(camera);
    assert.ok(Math.abs(screen.x-pointer.x)<1e-7&&Math.abs(screen.y-pointer.y)<1e-7);
   }
   assert.ok(camera.position.distanceTo(origin)<1e-5&&target.distanceTo(start)<1e-5);
  }
 }
});


test('珠峰低机位把地平线附近的缩放约束到焦点，防止焦点飞出山区',()=>{
 const camera=new PerspectiveCamera(geo.fieldOfView,1.6,.04,100);
 const center=new Vector3(1,9,2);
 camera.setViewOffset(1440,900,0,210.6,1440,900);
 for(const angle of [75,85,90,96,106]){
  camera.position.setFromSphericalCoords(15.2,angle*Math.PI/180,-2.3).add(center);
  camera.lookAt(center);
  for(const y of [-1,-.5,0,.5,1]){
   const shift=geo.zoomTranslation(camera,center,new Vector2(.8,y),20);
   assert.equal(shift.length(),0);
  }
 }
});

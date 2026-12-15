import * as THREE from 'three';
import {clamp,type Relief} from './relief.ts';
import type {Obstacles} from './habitat.ts';

type View={name:string,point:THREE.Vector3,rotation:THREE.Euler,lens:number,focus?:THREE.Vector3};

export class Framing{
 readonly views:View[];
 index=0;
 yaw=0;
 pitch=0;
 lens:number;
 private readonly field:Relief;
 private readonly obstacles?:Obstacles;
 private readonly near:number;
 constructor(cam:THREE.PerspectiveCamera,field:Relief,obstacles?:Obstacles){
  this.field=field;this.obstacles=obstacles;
  this.near=cam.near;
  this.lens=cam.getFocalLength();
  this.views=[{name:'原景',point:cam.position.clone(),rotation:cam.rotation.clone().reorder('YXZ'),lens:this.lens}];
 }
 // 取景对象只来自当前帧真正可见的模型，不另建合影场景。动物和风雨均维持开快门前的瞬间。
 subject(name:string,group:THREE.Object3D,offset:[number,number,number],center:[number,number,number],fov:number,aspect:number){
  if(!group.visible)return;
  const point=group.localToWorld(new THREE.Vector3(...offset));
  const focus=group.localToWorld(new THREE.Vector3(...center));
  const cam=new THREE.PerspectiveCamera(fov,aspect);
  cam.position.copy(point);cam.lookAt(focus);
  this.views.push({name,point,focus,rotation:cam.rotation.reorder('YXZ'),lens:cam.getFocalLength()});
 }
 select(index:number){
  this.index=index;this.lens=this.views[index].lens;
  this.pitch=this.yaw=0;
 }
 rotate(x:number,y:number){
  this.yaw+=x;
  const base=this.views[this.index].rotation.x;
  this.pitch=clamp(this.pitch+y,-1.5-base,1.5-base);
 }
 frame(cam:THREE.PerspectiveCamera){
  const v=this.views[this.index];
  cam.clearViewOffset();
  cam.near=this.index===0?this.near:.000147;
  cam.setFocalLength(this.lens);
  cam.rotation.copy(v.rotation);
  cam.rotation.x+=this.pitch;cam.rotation.y-=this.yaw;
  cam.position.copy(v.point);
  if(v.focus){
   const raw=v.focus.distanceTo(v.point);
   const end=new THREE.Vector3(0,0,raw).applyQuaternion(cam.quaternion).add(v.focus);
   const reach=this.obstacles?.clearance(v.focus,end)??1;
   cam.position.lerpVectors(v.focus,end,Math.max(.33,reach));
   const p=cam.position;
   const base=this.field.height(p.x,p.z)+.00031;
   if(p.y<base){p.y=base;cam.lookAt(v.focus);}
  }
  cam.updateMatrixWorld();
 }
}

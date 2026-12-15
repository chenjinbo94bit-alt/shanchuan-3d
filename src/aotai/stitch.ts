import {Vector3} from 'three';
import {Fabric} from './pilot.ts';
import {clamp,mix} from './relief.ts';

export type XYZ=[number,number,number];
export const circle=2*Math.PI;
export const tone=(c:number,l:number)=>{
 const tint=(v:number)=>Math.round(clamp((v&255)*l,0,255));
 return (tint(c>>16)<<16)+(tint(c>>8)<<8)+tint(c);
};
const pow=(v:number,n:number)=>Math.sign(v)*Math.pow(Math.abs(v),n);
export type Ring=[number,number,number,number?,number?];

// 横截面依次给出高度、左右/前后半径、前后与左右偏心量。沿经线同步采样，
// 衣料接缝、收口与褶皱在同一批三角形中形成轮廓，关节以外不单独提交绘制。
export class Stitch extends Fabric{
 shell(profile:Ring[],color:number,fold=0,box=1,n=28){
  this.patch(n,profile.length-1,(u,v)=>{
   const [h,w,d,z=0,x=0]=profile[Math.round(v*(profile.length-1))],a=u*circle;
   const wave=(.52*Math.sin(48*h+2.9*Math.sin(3*a))+.31*Math.sin(92*h-5*a)+.17*Math.cos(164*h+8*a))*fold;
   const r=1+wave;
   return [x+pow(Math.sin(a),box)*w*r,h,z+pow(Math.cos(a),box)*d*r,tone(color,1+wave*2)];
  });
 }
 oval(c:XYZ,size:XYZ,color:number,box=1,segments=16){
  this.patch(segments,Math.max(6,segments/2),(u,v)=>{
   const a=circle*u,b=(v-.5)*Math.PI,r=pow(Math.cos(b),box);
   return [c[0]+size[0]*pow(Math.sin(a),box)*r,c[1]+size[1]*pow(Math.sin(b),box),c[2]+size[2]*pow(Math.cos(a),box)*r,color];
  });
 }
 // 沿曲线平行传递截面方向。即使背带转过肩头或卷垫横放，扁平截面也不会突然翻面。
 cord(points:XYZ[],radius:number|number[],color:number,flat=1,n=9,axis:XYZ=[1,0,0]){
  const line=points.map(p=>new Vector3(...p));
  let normal=new Vector3(...axis);
  const frames=line.map((p,i)=>{
   const tangent=line[Math.min(i+1,line.length-1)].clone().sub(line[Math.max(i-1,0)]).normalize();
   if(Math.abs(tangent.dot(normal))>.999)normal.set(0,Math.abs(tangent.y)>.93?0:1,Math.abs(tangent.y)>.93?1:0);
   const b=tangent.clone().cross(normal).normalize();
   normal=b.clone().cross(tangent).normalize();
   return {p,b,a:normal,r:typeof radius==='number'?radius:radius[i]};
  });
  this.patch(n,line.length-1,(u,v)=>{
   const {p,a,b,r}=frames[Math.round(v*(line.length-1))];
   const point=p.clone().addScaledVector(a,Math.cos(u*circle)*r).addScaledVector(b,Math.sin(u*circle)*r*flat);
   return [point.x,point.y,point.z,color];
  });
 }
 band(a:XYZ,b:XYZ,r:number,color:number,end=r){
  const p=(u:number)=>a.map((v,i)=>mix(v,b[i],u)) as XYZ;
  this.cord([a,p(.005),p(.995),b],[.00003,r,end,.00003],color,1,14);
 }
}

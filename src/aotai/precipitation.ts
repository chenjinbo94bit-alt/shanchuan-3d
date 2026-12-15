import * as THREE from 'three';
import type {MountainWeather} from './weather.ts';

// 雨与雪在相机周围的世界坐标中循环。先用场景深度挡住岩壁、动物与伞翼背后的颗粒，
// 再按距离淡出边缘。每片雪只有一对三角形，位置、摆动和雨线朝向都在显卡上计算。
const drops=7600;
const vertex=`
attribute vec4 seed;
uniform vec3 travel,velocity;
uniform float clock,drift,rain,snow,still,daylight;
varying vec2 plane;
varying float alpha,flake;
void main(){
 flake=step(.5,seed.w);
 float size=fract(seed.w*2.);
 float phase=seed.y*237.;
 float speed=mix(9.+size*5.,.62+size*.66,flake);
 vec3 wind=vec3(-1.44*drift,-clock*speed,-.42*drift);
 vec3 swing=vec3(sin(clock*1.32+phase),.06*cos(clock+phase),cos(clock*1.65+phase))*flake*.38;
 vec3 delta=(fract(seed.xyz+(wind+swing-travel)/20.)-.5)*20.;
 vec3 p=mat3(viewMatrix)*delta;
 vec3 relative=mat3(viewMatrix)*(vec3(-1.44,-speed,-.42)-velocity);
 float dist=length(p);
 float near=smoothstep(.64,2.,dist),far=1.-smoothstep(7.2,9.95,dist);
 vec2 vertical=relative.xy+p.xy*relative.z/max(.15,-p.z);
 float projection=length(vertical);
 vec2 along=projection>.01?vertical/projection:vec2(0.,1.);
 vec2 across=vec2(-along.y,along.x);
 // 高速俯冲时限住雨丝与雪花的曝光长度，保留前方山脊和开伞区域的可见性。
 float radius=mix(.0022+.002*size,.008+.016*size,flake)+.00091*dist;
 float streak=min(.196,projection*mix(.009,.0017,flake));
 p.xy+=across*position.x*radius+along*position.y*(radius+streak*still);
 gl_Position=projectionMatrix*vec4(p*.001,1.);
 plane=position.xy;
 alpha=(.51+.49*daylight)*near*far*mix(rain*.52,snow*.89,flake)*(.34+.66*size)*(.24+.76*still);
}`;
const fragment=`
varying vec2 plane;
varying float alpha,flake;
void main(){
 float edge=1.-smoothstep(.08,1.,dot(plane,plane));
 gl_FragColor=vec4(mix(vec3(.75,.856,.93),vec3(.975,.986,1.),flake),edge*alpha);
}`;

export class Precipitation{
 private readonly uniforms={daylight:{value:1},clock:{value:0},drift:{value:0},rain:{value:0},snow:{value:0},
  travel:{value:new THREE.Vector3()},velocity:{value:new THREE.Vector3()},still:{value:1}};
 private readonly last=new THREE.Vector3();
 private readonly delta=new THREE.Vector3();
 readonly mesh:THREE.Mesh<THREE.InstancedBufferGeometry,THREE.ShaderMaterial>;
 constructor(){
  const shape=new THREE.InstancedBufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  shape.setIndex([0,1,2,0,2,3]);
  const points=new Float32Array(drops*4);
  for(let k=0;k<points.length;k++)points[k]=Math.random();
  shape.setAttribute('seed',new THREE.InstancedBufferAttribute(points,4));
  const material=new THREE.ShaderMaterial({uniforms:this.uniforms,vertexShader:vertex,fragmentShader:fragment,
   transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
  this.mesh=new THREE.Mesh(shape,material);
  this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.mesh.visible=false;
 }
 show(eye:THREE.Vector3,weather:MountainWeather,seconds:number,light:boolean,fast:number){
  const u=this.uniforms,{rain,snow}=weather.state;
  const dt=seconds-u.clock.value;
  this.delta.subVectors(eye,this.last).multiplyScalar(1000);
  // 真实步行产生视差。飞行的相对流速上限仅作用于雨雪，防止 12 倍时每帧洗掉全部近景。
  // 换景、复位时不跨过两个地块积分。
  if(this.mesh.visible&&dt>0&&dt<.26&&this.delta.length()<180){
   this.delta.clampLength(0,dt*13);
   u.travel.value.add(this.delta);
   u.velocity.value.lerp(this.delta.multiplyScalar(1/dt),1-Math.exp(-dt*11));
  }else u.velocity.value.setScalar(0);
  u.daylight.value=weather.day.uniforms.solar.value.x;
  u.clock.value=seconds;u.drift.value=weather.drift;
  u.still.value=weather.reduced?0:1;
  this.last.copy(eye);
  this.mesh.visible=rain+snow>.002;
  u.rain.value=rain*(1-.39*fast);
  u.snow.value=snow*(1-.34*fast);
  this.mesh.geometry.instanceCount=light?Math.floor(drops*.48):drops;
 }
 dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

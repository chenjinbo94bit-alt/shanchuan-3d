import * as THREE from 'three';
import {viewingTime,type TimeView} from './daylight.ts';
import {MountainWeather} from './weather.ts';
import {Precipitation} from './precipitation.ts';
import {Wildlife} from './wildlife.ts';
import {Line2} from 'three/addons/lines/Line2.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {type Relief,clamp,ease} from './relief.ts';
import {setWingCamera} from './wing-camera.ts';
import {Flyer} from './flyer.ts';
import {Hillside} from './hillside.ts';
import type {AirView} from './wings.ts';
import {type Journey,eye,fov,type Shot} from './journey.ts';
import {LocalSun} from './lighting.ts';
import {Framing} from './framing.ts';
import type {Crossing} from './passage.ts';
import type {Walker} from './walk.ts';
import {Backpacker} from './backpacker.ts';
import {WalkCamera} from './walk-camera.ts';
import {Course} from './course.ts';
import {Stream} from './stream.ts';
import {Meadow} from './meadow.ts';
import {Pilot} from './pilot.ts';
import {Mountains,skyMesh} from './terrain.ts';

function makeTrace(journey:Journey){
 const geometry=new LineGeometry();
 geometry.setPositions(journey.focus.flatMap(p=>[p.x,p.y,p.z]));
 const outline=new LineMaterial({color:0x452b0d,linewidth:4.6,depthWrite:false,transparent:true,opacity:.38});
 const gold=new LineMaterial({color:0xffdb73,linewidth:2.65,depthWrite:false,transparent:true});
 // 跟随视角只突出近处的投影线，远山上的细枝不会挤成团。全景显示完整镜头范围。
 const overview={value:0};
 for(const material of [outline,gold]){
  material.onBeforeCompile=shader=>{
   shader.uniforms.overview=overview;
   shader.fragmentShader='uniform float overview;\n'+shader.fragmentShader.replace('#include <fog_fragment>',
    'gl_FragColor.a *= mix(1.0 - smoothstep(8.5, 15.0, 1.0/gl_FragCoord.w), 1.0, overview);');
  };
 }
 const edge=new Line2(geometry,outline),line=new Line2(geometry,gold);
 const trace=new THREE.Group();
 // 两层都保持深度测试，背坡上的光线必须被山脊挡住。线宽以屏幕像素计，避免拉近后变成宽路面。
 edge.renderOrder=2;line.renderOrder=3;
 trace.add(edge,line);
 return {trace,overview,dispose(){outline.dispose();gold.dispose();geometry.dispose();}};
}

export class FlightScene{
 readonly renderer:THREE.WebGLRenderer;
 // 第一幕留出足够的日出视野，随后照常随机轮换晴、云、雨、雾和雪。
 readonly weather=new MountainWeather(Math.random,'clear');
 private readonly precipitation=new Precipitation();
 private readonly animals?:Wildlife;
 private readonly camera=new THREE.PerspectiveCamera(fov,1,.012,180);
 private readonly scene=new THREE.Scene();
 private readonly sky=skyMesh(this.camera);
 private readonly meadow?:Meadow;
 readonly river:Course;
 private readonly stream?:Stream;
 private readonly lighting=new LocalSun();
 private readonly chase=new WalkCamera();
 private hiker?:Backpacker;
 get obstacles(){return this.meadow?.obstacles;}
 private pilot?:Pilot;
 private flyer?:Flyer;
 private hillside?:Hillside;
 private readonly mountains:Mountains;
 private readonly marker;
 private readonly field:Relief;
 private width=1;
 private height=1;
 private gain=1;
 light=false;

 constructor(canvas:HTMLCanvasElement,terrain:Relief,journey:Journey,textures?:THREE.Texture[]){
  this.field=terrain;
  this.river=new Course(terrain);
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
  if(!context)throw Error('此设备未启用 WebGL 2');
  this.renderer=new THREE.WebGLRenderer({canvas,context,alpha:false,antialias:true});
  if(textures){
   this.meadow=new Meadow(textures,this.weather.day.uniforms,this.river,this.lighting);
   this.scene.add(this.meadow.cover.group);
   this.stream=new Stream(terrain,this.river,this.meadow.uniforms);
   this.scene.add(this.stream.group);
   this.animals=new Wildlife(this.weather,this.meadow.uniforms.herdShadow.value,this.meadow.uniforms.skyPattern.value,this.lighting);
   this.scene.add(this.meadow.group,this.animals.group);
   Object.assign(this.sky.material.uniforms,this.meadow.uniforms);
  }
  this.mountains=new Mountains(terrain,this.meadow?.uniforms);
  this.marker=makeTrace(journey);
  this.scene.add(this.sky,this.mountains.group,this.marker.trace,this.precipitation.mesh);
 }

 watchHour(view:TimeView,eye:THREE.Vector3){
  return viewingTime(view,this.field,eye,dir=>this.meadow?.blocksSun(eye,dir)??false);
 }

 resize(width:number,height:number){
  this.width=width;this.height=height;
  this.camera.aspect=width/height;
  // 限制超高分屏的着色面积。低帧率只降低显示分辨率与远景密度，不改变剖面或高程样本。
  const ratio=Math.min(devicePixelRatio,this.light?1:1.8,Math.sqrt((this.light?1.4e6:3.4e6)/(width*height)));
  this.renderer.setPixelRatio(ratio);
  this.renderer.setSize(width,height,false);
 }

 // 天空、地表与雨雪共享同一时钟和混合权重。保留原场景的少量局部雾差，不让天气切换影响地形。
 private atmosphere(local:number,seconds:number,fast:number){
  if(!this.meadow)return;
  const u=this.meadow.uniforms,w=this.weather.state;
  u.weather.value=clamp(w.cover+local*.12);
  u.fogBank.value=w.fog;u.rain.value=w.rain;u.snow.value=w.snow;
  this.precipitation.show(this.camera.position,this.weather,seconds,this.light,fast);
 }

 // 徒步与第一人称共享落脚点，实际眼位与阴影位置独立，绕人取景不会移动人物。
 drawWalk(walker:Walker,steady:boolean,seconds:number,dt=.016){
  if(this.pilot)this.pilot.group.visible=false;
  if(this.flyer)this.flyer.group.visible=false;
  const cam=this.camera;
  const {foot,stride}=walker.pose(steady);
  if(this.meadow){
   const u=this.meadow.uniforms;
   u.stride.value=stride;u.feet.value.copy(foot);
   u.heading.value.set(Math.sin(walker.facing),-Math.cos(walker.facing));
   this.meadow.show(walker.path,this.weather.drift,foot,this.light);
   if(!this.hiker){
    this.hiker=new Backpacker({...this.weather.day.uniforms,...this.lighting.uniforms});
    this.scene.add(this.hiker.group);
   }
  }
  const visible=this.chase.frame(cam,walker,steady,dt,this.obstacles);
  if(this.hiker){
   this.hiker.group.visible=visible;
   if(visible)this.hiker.pose(walker,seconds,this.weather.state);
  }
  this.stream?.show(foot,seconds,walker);
  if(!this.hillside&&this.meadow&&!this.light){
   this.hillside=new Hillside(this.meadow.uniforms.skyPattern.value,this.weather.day.uniforms,this.meadow.cover.leafMap);
   this.scene.add(this.hillside.group);
  }
  this.hillside?.show(this.field,cam.position,0,this.light,this.river);
  this.atmosphere(walker.path.place.mist,seconds,0);
  this.animals?.show(walker.path,undefined,foot,this.weather,seconds,this.light,this.obstacles,this.meadow?.cover.pastures.herd);
  this.marker.trace.visible=false;
  if(this.meadow)this.lighting.update(this.scene,this.renderer,walker,this.weather.day.uniforms,this.meadow.cover.leafMap,seconds,this.light);
  this.mountains.setView(cam,1,0,this.light,this.hillside);
  this.renderer.render(this.scene,cam);
 }

 // 跨段飞越仍在同一份实际高程上渲染，收起仅贴地时可见的几何体，避免沿途铺满近景网格。
 drawCrossing(transition:Crossing,seconds:number){
  const cam=this.camera,{p,yaw,pitch}=transition.camera(this.field);
  this.lighting.off();
  if(this.hiker)this.hiker.group.visible=false;
  if(this.animals)this.animals.group.visible=false;
  // 沿溪飞越保留同一片林冠和河面，跨山的高空镜头只需地形本身。
  if(transition.valley){
   this.hillside?.show(this.field,p,(p.y-this.field.height(p.x,p.z))*1000,this.light,this.river);
   this.stream?.show(p,seconds);
  }else{
   if(this.hillside)this.hillside.group.visible=false;
   if(this.stream)this.stream.group.visible=false;
  }
  if(this.meadow){
   this.meadow.group.visible=this.meadow.cover.group.visible=false;
   this.meadow.uniforms.suit.value=true;
   this.meadow.uniforms.nearDetail.value=0;
   this.meadow.uniforms.breeze.value=this.weather.drift;
  }
  this.marker.trace.visible=false;
  cam.clearViewOffset();cam.near=.004;cam.fov=58;
  cam.position.copy(p);cam.rotation.set(pitch,-yaw,0,'YXZ');
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  this.atmosphere(.08,seconds,0);
  this.mountains.setView(cam,1,0,this.light,this.hillside);
  this.renderer.render(this.scene,cam);
 }

 // 视角切换只移动同一台相机。两套装备各建一次，使用相同的转向、翼面和开伞状态。
 drawWings(v:AirView,steady:boolean,seconds:number){
  this.lighting.off();
  if(this.hiker)this.hiker.group.visible=false;
  if(this.stream)this.stream.group.visible=false;
  const f=v.flight,cam=this.camera;
  if(!this.pilot||!this.flyer){
   this.pilot=new Pilot(this.weather.day.uniforms);
   this.flyer=new Flyer(this.weather.day.uniforms);
   cam.add(this.pilot.group);this.scene.add(cam,this.flyer.group);
  }
  const weight=setWingCamera(cam,v,steady);
  this.pilot.pose(f,cam,steady,weight);
  this.flyer.pose(v,weight,steady);
  if(!this.hillside&&f.clearance<1200&&!this.light&&this.meadow){
   this.hillside=new Hillside(this.meadow.uniforms.skyPattern.value,this.weather.day.uniforms,this.meadow.cover.leafMap);this.scene.add(this.hillside.group);
  }
  this.hillside?.show(this.field,cam.position,f.clearance,this.light);
  if(this.meadow){
   const detail=v.site.landing?ease(clamp((14-f.clearance)/10)):1;
   this.meadow.show(v.site,this.weather.drift,cam.position,this.light,detail);
   this.meadow.uniforms.stride.value=0;
   this.atmosphere(v.site.place.mist,seconds,f.surge);
   this.animals?.show(v.site,f,cam.position,this.weather,seconds,this.light);
  }
  this.marker.trace.visible=false;
  this.mountains.setView(cam,1,0,this.light,this.hillside);
  this.renderer.render(this.scene,cam);
 }

 draw(p:Shot,gain:number){
  this.lighting.off();
  if(this.hiker)this.hiker.group.visible=false;
  if(this.stream)this.stream.group.visible=false;
  this.precipitation.mesh.visible=false;
  if(this.animals)this.animals.group.visible=false;
  if(this.hillside)this.hillside.group.visible=false;
  if(this.pilot)this.pilot.group.visible=false;
  if(this.flyer)this.flyer.group.visible=false;
  this.meadow?.hide();
  this.marker.trace.visible=true;
  this.camera.near=.012;this.camera.fov=fov;
  const cam=this.camera;
  this.gain=gain;
  cam.position.copy(eye(p,this.field,gain));
  cam.lookAt(p.x,p.y,p.z);
  // 偏轴投影给剖面留出空间，不用扭转相机来迎合屏幕构图，切换画幅后仍能对准同一观察点。
  cam.setViewOffset(this.width,this.height,(.5-p.u)*this.width,(.5-p.v)*this.height,this.width,this.height);
  cam.updateMatrixWorld();
  const map=ease(clamp((p.range-7)/13));
  this.mountains.setView(cam,gain,map,this.light);
  this.marker.overview.value=map;
  this.marker.trace.scale.y=gain;
  this.marker.trace.position.y=.019*gain+.045*map;
  this.renderer.render(this.scene,cam);
 }

 freeze(){
  const camera=this.camera;
  const frame=new Framing(camera,this.field,this.hiker?.group.visible?this.obstacles:undefined);
  if(this.hiker)frame.subject('徒步者',this.hiker.group,[1.6,1.66,4.41],[0,1.02,0],39,camera.aspect);
  if(this.flyer)frame.subject('翼装',this.flyer.group,[2.9,1.96,-4.87],[0,.0,0],38,camera.aspect);
  this.animals?.subjects(frame,camera.position,camera.aspect);
  return frame;
 }
 // 摄影只重画冻结场景，不驱动物理、动物、粒子或曝光。原机位复用同一相机，天空投影随焦距同步变化。
 drawPhoto(frame:Framing){
  frame.frame(this.camera);
  if(this.pilot)this.pilot.group.visible=false;
  this.mountains.setView(this.camera,1,0,this.light,this.hillside);
  this.renderer.render(this.scene,this.camera);
 }

 project(point:THREE.Vector3){
  const camera=this.camera;
  const anchor=new THREE.Vector3(point.x,point.y*this.gain+this.marker.trace.position.y,point.z);
  const clip=anchor.clone().project(camera);
  if(this.marker.overview.value<.12&&anchor.distanceTo(camera.position)>15)return;
  if(clip.z< -1||clip.z>1||Math.abs(clip.x)>1||Math.abs(clip.y)>1)return;
  const d=camera.position.clone().sub(anchor);
  // 先裁掉屏外注记，再沿观察线检查真实高程。近端密采样，远端按距离增大步长，避免每帧做全场景射线拾取。
  const n=Math.min(400,Math.ceil(Math.hypot(d.x,d.z)/.04));
  for(let k=1;k<n;k++){
   const f=k/n;
   if(this.gain*this.field.height(anchor.x+d.x*f,anchor.z+d.z*f)>anchor.y+d.y*f+.004)return;
  }
  return {x:(.5+.5*clip.x)*this.width,y:(.5-.5*clip.y)*this.height};
 }

 dispose(){
  this.precipitation.dispose();
  this.lighting.dispose();this.animals?.dispose();this.hiker?.dispose();
  this.pilot?.dispose();
  this.flyer?.dispose();
  this.hillside?.dispose();this.stream?.dispose();
  this.meadow?.dispose();
  this.sky.material.dispose();this.sky.geometry.dispose();this.mountains.dispose();this.marker.dispose();this.renderer.dispose();
 }
}

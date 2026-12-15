import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TerrainLoader} from './terrain.ts';
import {TerrainStyle} from './terrain-style.ts';
import {Surface} from './surface.ts';
import {Labels} from './labels.ts';
import {displayExaggeration,needsLighterRendering,type ProfileSample} from './presentation.ts';
import {teachingLabels} from './teaching-data.ts';
import {toWorld,fromWorld,heightInWorld,fieldOfView,viewSpan,nationalView,zoomTranslation} from './scene-geo.ts';
import type {Place,Kind,TerrainManifest,MapMode} from './types.ts';
import {FlightHeight,northFace,summitWeight,type Viewpoint} from './passage.ts';
import {Everest} from './everest.ts';
import {summitFar} from './atlas-light.ts';
import type {Bounds} from './geo.ts';

export class AtlasMap {
 readonly terrain:TerrainLoader;
 readonly renderer:THREE.WebGLRenderer;
 readonly camera=new THREE.PerspectiveCamera(fieldOfView,1,.05,70000);
 readonly controls:OrbitControls;
 readonly scene=new THREE.Scene();
 readonly style:TerrainStyle;
 readonly surface:Surface;
 readonly everest:Everest;
 readonly ready:Promise<void>;
 private labels?:Labels;
 private abort=new AbortController();
 private resizeObserver:ResizeObserver;
 private container=document.getElementById('map')!;
 private width=1;private height=1;
 private dirty=true;private initialized=false;private disposed=false;private detailOpen=false;
 private lodTimer=0;private paintTimer=0;
 private frameTimes:number[]=[];private previousFrame=0;
 reducedDetailSince=0;
 private raycaster=new THREE.Raycaster();
 private down?:{x:number;y:number};private lastHover=0;
 private tween?:{travel:number;time:number;duration:number;origin:THREE.Vector3;target:THREE.Vector3;radius:number;distance:number;pitch:number;polar:number;heading:number;turn:number};
 private overview=true;
 private globalPaint=false;private paintIds=new Set<string>();
 private reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 onViewChange?:()=>void;
 onInspect?:(x:number,z:number,click:boolean)=>void;
 onScaleChange?:(factor:number,automatic:boolean)=>void;
 private automaticScale=true;private factor=60;private teaching=false;
 constructor(private places:Place[],manifest:TerrainManifest,private onSelect:(p:Place)=>void,private onStatus:()=>void,private onError:(message:string)=>void,openSummit=false){
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  this.renderer.setClearColor('#0b222e');this.renderer.outputColorSpace=THREE.SRGBColorSpace;
  const canvas=this.renderer.domElement;canvas.className='terrain-canvas';canvas.tabIndex=0;canvas.setAttribute('aria-label','Three.js 三维地形画布');canvas.dataset.engine='Three.js';this.container.append(canvas);
  this.scene.background=new THREE.Color('#0b222e');this.scene.fog=new THREE.Fog('#0b222e',10000,16000);
  this.renderer.toneMapping=THREE.NoToneMapping;
  this.scene.add(new THREE.HemisphereLight('#f6f9ff','#8ba9bd',1.9));const sun=new THREE.DirectionalLight('#fff1d9',1.94);sun.position.set(-5900,6700,-3700);this.scene.add(sun);
  this.style=new TerrainStyle(places);this.terrain=new TerrainLoader(manifest,onStatus);this.surface=new Surface(this.terrain,this.style,()=>{this.dirty=true;this.onStatus();});this.scene.add(this.surface.group,this.surface.light.sky);this.surface.setExaggeration(this.factor);
  this.everest=new Everest(this.style.summit,()=>{this.dirty=true;this.onStatus();});
  this.controls=new OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.dampingFactor=.14;this.controls.enablePan=true;this.controls.zoomSpeed=1.3;this.controls.screenSpacePanning=false;this.controls.minDistance=8;this.controls.maxDistance=42000;this.controls.minPolarAngle=.015;this.controls.maxPolarAngle=68*Math.PI/180;
  this.controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE};this.controls.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_ROTATE};
  this.controls.addEventListener('start',()=>{this.tween=undefined;this.summitPose=undefined;this.flightHeight=undefined;this.overview=false;this.previousFrame=0;
   document.getElementById('map-tooltip')!.hidden=true;this.hover('');});
  this.controls.addEventListener('change',()=>{this.dirty=true;if(this.initialized&&!this.tween&&!this.director)this.scheduleLod();});
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(this.container);this.resize();
  this.installEvents();
  this.renderer.setAnimationLoop(time=>this.frame(time));
  this.ready=this.initialize(openSummit);
 }
 private async initialize(openSummit:boolean){
  await this.style.load(this.abort.signal);
  if(openSummit){
   // 直达链接直接组装珠峰瓦片，绕过全国粗网格。页面就绪后仍由同一个轨道相机接管。
   const [x,z]=this.style.summit;
   this.applyScale(1);this.move(new THREE.Vector3(x,0,z),northFace.radius,northFace.pitch,northFace.yaw,false);
   await this.primeSummit();
  }else await this.surface.update(this.camera,this.height,false,true);
  if(this.disposed)return;
  this.labels=new Labels(this.camera,this.surface,this.container,[...this.places,...teachingLabels],p=>{if(p.guide)this.fit(p.bounds,58,true);else this.onSelect(p);},id=>this.hover(id));
  this.initialized=true;this.dirty=true;this.scheduleLod();
 }
 private resize(){
  this.width=this.container.clientWidth||window.innerWidth;this.height=this.container.clientHeight||window.innerHeight;
  const density=Math.min(window.devicePixelRatio,this.surface.reducedDetail?1:2,Math.max(1,Math.sqrt(2900000/(this.width*this.height))));
  if(this.renderer.getPixelRatio()!==density)this.renderer.setPixelRatio(density);
  this.renderer.setSize(this.width,this.height);this.camera.aspect=this.width/this.height;this.setDetail(this.detailOpen);this.camera.updateProjectionMatrix();this.dirty=true;
  // 首批高程加载期间窗口也可能改变尺寸。全国镜头立即按新比例重算，只有瓦片细化需要等初始化完成。
  // 用户已接管镜头时保留其焦点，避免展开侧栏或转动设备就跳回全国。
  if(this.overview)this.home(false);
  else if(this.initialized)this.scheduleLod();
 }
 requestLayout(){this.dirty=true;}
 private framing=0;
 setDetail(open:boolean){
  this.detailOpen=open;
  // 仅把相机光学中心移到剩余画布中央。地图投影、标签和射线拾取共享偏移后的投影矩阵。
  const narrow=this.width<760&&this.height>520;
  const shiftX=open&&!narrow?Math.min(186,this.width*.185):0;
  const shiftY=open&&narrow?Math.min(140,this.height*.136):this.teaching?Math.min(124,this.height*(narrow?.104:.145)):this.height*.012;
  const lift=this.framing*Math.max(0,this.height*.234-shiftY);
  this.camera.setViewOffset(this.width,this.height,shiftX,shiftY+lift,this.width,this.height);
  this.dirty=true;
 }
 private scheduleLod(){window.clearTimeout(this.lodTimer);this.lodTimer=window.setTimeout(()=>{this.lodTimer=0;void this.loadView();},175);this.onStatus();}
 isLoading(){return !!this.tween||this.lodTimer!==0||this.surface.busy;}
 private async loadView(force=false,moving=false){
  if(this.disposed||(!force&&this.preparingSummit&&this.summitPose))return;
  try{await this.surface.update(this.camera,this.height,force,false,moving,this.controls.target);this.dirty=true;this.onStatus();}catch(error){if(!this.disposed&&!(error instanceof DOMException&&error.name==='AbortError'))this.onError(String(error));}
 }
 private preparingSummit=false;
 async prepareSummit(){
  if(this.preparingSummit)return;
  // 跨章节跳转会打断原有的全国视窗请求。直接用目的地视锥替换，不等下一轮飞行节流。
  // 这段时间保留上一幅可见的地图，避免用全国父级地形决定贴近北壁的机位。
  this.preparingSummit=true;
  window.clearTimeout(this.lodTimer);this.lodTimer=0;
  try{await this.primeSummit();}
  catch(error){
   // 预读失败时放行正式视窗请求，由常规的高程回退和重试入口处理缺片。
   if(!this.disposed)console.warn('珠峰地形预读未完成',error);
  }finally{
   this.preparingSummit=false;
   if(!this.disposed){
    this.dirty=true;
    if(!this.director&&!this.tween)this.scheduleLod();
   }
  }
 }
 private async primeSummit(){
  const peak=this.places.find(p=>p.id==='everest')!;
  // 搜索时提前按目的地视锥选择本地瓦片，避免动画落地后才第一次加载近景。
  // 条目海拔仅用来估计将要看到的范围。地表、相机避让和量测都继续读实际网格。
  const [x,z]=this.style.summit,{radius,pitch,yaw}=northFace;
  const target=new THREE.Vector3(x,heightInWorld(peak.elevation!,peak.center[1],1),z);
  const lens=this.camera.clone();
  lens.position.setFromSphericalCoords(radius,pitch*Math.PI/180,yaw*Math.PI/180).add(target);
  lens.lookAt(target);lens.near=.04;lens.far=radius*summitFar;
  lens.setViewOffset(this.width,this.height,this.camera.view?.offsetX??0,this.height*.234,this.width,this.height);
  await this.surface.update(lens,this.height,false,false,true,target,1);
 }
 private director?:(time:number)=>Viewpoint|undefined;
 private summitPose?:{radius:number;pitch:number;yaw:number};
 private flightLodAt=0;
 private flightMotionAt=0;
 private flightPending=false;
 private flightHeight?:FlightHeight;
 private flightChannel:Viewpoint['channel'];
 resetFlightHeight(){this.flightHeight?.reset();}
 setFlight(director?: (time:number)=>Viewpoint|undefined,guided=false){
  // 导览与轨道相机共用目标点。交接前清除旧的飞行动画和拖动惯性，避免按键松开后继续旋转。
  this.tween=undefined;this.overview=false;this.director=director;this.flightChannel=undefined;
  if(director){
   this.summitPose=undefined;
   this.flightHeight=guided?new FlightHeight():undefined;
  }
  this.controls.enableDamping=false;this.orbit();this.controls.enableDamping=true;
  this.controls.enabled=!director;
  this.flightLodAt=0;this.flightPending=false;
  this.hover('');document.getElementById('map-tooltip')!.hidden=true;
  window.clearTimeout(this.lodTimer);this.lodTimer=0;
  if(!director)this.scheduleLod();
  this.dirty=true;
 }
 polarLimit(radius=this.distance()){
  const {x,z}=this.controls.target;
  return 68+38*summitWeight(x,z,radius,this.style.summit);
 }
 private orbit(){
  // 仅在珠峰局部放开低机位。退出飞行时沿用该范围，防止轨道相机第一帧就夹回原来的俯视角。
  this.controls.maxPolarAngle=THREE.MathUtils.degToRad(this.polarLimit());
  this.controls.update();
 }
 private lastSky=0;
 private frame(time:number){
  if(this.disposed)return;
  if(this.tween){
   const m=this.tween,t=THREE.MathUtils.clamp((time-m.time)/m.duration,0,1),ease=t*t*t*(10+t*(-15+6*t));
   // 以相机到焦点的距离做几何插值，先跨越远距离、最后贴近山体；方位角选择最短弧线。
   const base=m.radius*(m.distance/m.radius)**ease;
   // 两座距离很远的山不能贴地横穿。用同一段过渡先抬升、再下降，接管时仍只保留当前相机。
   const radius=base+m.travel*Math.sin(Math.PI*ease);
   const fraction=m.travel>0?ease*ease/(ease*ease+(1-ease)**2):Math.abs(m.radius-m.distance)<.1?ease:(m.radius-base)/(m.radius-m.distance);
   this.controls.target.lerpVectors(m.origin,m.target,fraction);
   this.camera.position.setFromSphericalCoords(radius,THREE.MathUtils.lerp(m.pitch,m.polar,ease),m.heading+m.turn*ease).add(this.controls.target);
   this.dirty=true;
   if(t>=1){
    this.tween=undefined;this.scheduleLod();
    if(m.polar>68*Math.PI/180)this.summitPose={radius:m.distance,pitch:m.polar,yaw:m.heading+m.turn};
   }
  }
  if(this.director){
   const v=this.director(time);
   if(v){
    this.flightChannel=v.channel;
    const target=this.controls.target;target.set(v.x,target.y,v.z);
    const pitch=Math.min(v.pitch,this.polarLimit(v.radius))*Math.PI/180,yaw=v.yaw*Math.PI/180;
    this.summitPose=pitch>68*Math.PI/180?{radius:v.radius,pitch,yaw}:undefined;
    if(!this.summitPose){
     this.camera.position.setFromSphericalCoords(v.radius,pitch,yaw).add(target);
     this.camera.lookAt(target);
    }
    this.dirty=true;this.flightPending=true;this.flightMotionAt=time;
   }
  }else this.orbit();
  if(!document.hidden&&!this.reduced.matches&&(this.surface.light.clouds||this.style.mode==='natural')&&time-this.lastSky>55){
   this.dirty=true;this.lastSky=time;this.previousFrame=0;
  }
  // 只延后预设近景的绘制，继续接收输入。用户改选章节或拖动后随时释放镜头。
  if(this.summitPose&&(this.preparingSummit||!this.initialized)){
   if(this.style.mode==='elevation'||this.style.mode==='natural')this.everest.preload();
   this.previousFrame=0;return;
  }
  const updateFlight=this.director&&this.flightPending&&!this.surface.busy&&time>=this.flightLodAt;
  if(updateFlight)this.dirty=true;
  if(!this.dirty){this.previousFrame=0;return;}
  this.surface.joinEdges();
  // 较粗的父级网格可能一度把视点抬高。提交细网格后要从用户要求的机位重新避让，
  // 不能把上一帧的临时避让高度当成永久机位。用户开始拖动或缩放即让出相机。
  if(this.summitPose){
   const {radius,pitch,yaw}=this.summitPose;
   const focus=this.controls.target,limit=this.polarLimit(radius);
   this.camera.position.setFromSphericalCoords(radius,Math.min(pitch,limit*Math.PI/180),yaw).add(focus);
   this.camera.lookAt(focus);
  }
  const target=this.controls.target,distance=this.distance();
  if(this.automaticScale){
   // 自动飞越时连续缩放，界面仍显示一位小数。若先舍入到 0.1 倍，整片高原会逐级跳动。
   const scale=displayExaggeration(distance),next=this.flightHeight?scale:Math.round(scale*10)/10;
   // 只在显示值变化时更新文字和滑杆，连续渲染不必每帧重写控件。
   if(this.factor!==next)this.applyScale(next,Math.round(this.factor*10)!==Math.round(next*10));
  }
  const min=toWorld(61,61),max=toWorld(144,-1);
  const x=THREE.MathUtils.clamp(target.x,min[0],max[0]),z=THREE.MathUtils.clamp(target.z,min[1],max[1]);
  this.camera.position.x+=x-target.x;this.camera.position.z+=z-target.z;target.x=x;target.z=z;
  // 全国以海平面取景，接近山体时把焦点落在网格上。父级替换后重新采样，不沿用过期的高程。
  // 暂停期间也可能换入新网格，只保留取样坐标，不缓存已经过期的高程。
  const elevation=this.flightChannel?this.surface.sample(...this.flightChannel):this.surface.sample(x,z);
  const ground=elevation*(1-THREE.MathUtils.smoothstep(distance,900,5400));
  const targetY=this.flightHeight?.sample(ground,time)??ground;
  this.camera.position.y+=targetY-target.y;target.y=targetY;
  this.everest.update(x,z,distance,this.style.mode);
  const eye=this.camera.position;
  let floor=this.surface.sample(eye.x,eye.z)+Math.max(.3,distance*.0015);
  if(this.everest.strength>0&&eye.y-target.y<distance*.25){
   // 低角度绕峰时只为主峰让开视线。接管后飞过山脊，焦点进入山谷时允许自然遮挡，
   // 防止近处坡度被透视放大、把相机突然顶回俯视。脚下的安全高度始终独立生效。
   const gap=Math.hypot(x-this.style.summit[0],z-this.style.summit[1]);
   const aim=1-THREE.MathUtils.smoothstep(gap,.2,1.2);
   for(let i=3;aim>0&&i<32;i++){
    const t=i/32,h=this.surface.sample(x+(eye.x-x)*t,z+(eye.z-z)*t);
    const clear=Math.min(target.y+distance*.25,target.y+(h+.045-target.y)/t);
    floor=Math.max(floor,THREE.MathUtils.lerp(eye.y,clear,aim));
   }
  }
  if(eye.y<floor){eye.y=floor;this.camera.lookAt(target);}
  const cosine=(eye.y-target.y)/eye.distanceTo(target);
  const air=1-THREE.MathUtils.smoothstep(cosine,.06,.36);
  // 光轴仍瞄准目录坐标，只移动构图中心。即使自由接管或详情开合，标记、拾取与渲染仍共用投影。
  if(Math.abs(this.framing-air)>1e-5){this.framing=air;this.setDetail(this.detailOpen);}
  // 低机位能看见地平线。雾化完成后裁掉远端网格，避免为已融入天空的远山请求整片高程。
  const near=Math.max(.04,distance/1400),far=air===1?distance*summitFar:Math.max(5000,distance*5);
  if(Math.abs(this.camera.near-near)>near*.02||Math.abs(this.camera.far-far)>far*.02){this.camera.near=near;this.camera.far=far;this.camera.updateProjectionMatrix();}
  this.camera.updateMatrixWorld();this.surface.cull(this.camera);
  if(updateFlight){
   // 先完成地表避让、倍率与投影更新，再按新相机选择瓦片。移动中定期更新本地网格，
   // 停稳后补一次最终视窗，避免把沿途马上离开的大量地形和卫星影像传到浏览器。
   const moving=time-this.flightMotionAt<220;
   this.flightPending=moving;this.flightLodAt=time+510;void this.loadView(false,moving);
  }
  // 同一帧投影地名与地形，停止操作时不再轮询地形和刷新标签。
  this.labels?.update(this.width,this.height,this.zoom());
  const fog=this.scene.fog as THREE.Fog;
  // 从山腰看远峰时让灰蓝色雾气随距离缓慢加深，保留山脊之间的前后层次。
  const local=1-THREE.MathUtils.smoothstep(distance,30,250);
  fog.near=distance*(1.18+.08*local);fog.far=distance*(2.02+1.75*local);
  this.surface.light.update(this.style.mode,distance,time,!!this.director,!this.reduced.matches,this.everest,air);
  this.renderer.render(this.scene,this.camera);this.onViewChange?.();
  // 静止或切到后台时不采样，避免把阅读停顿当成渲染成本。降档后仍以真实高程绘制。
  if(this.previousFrame&&!document.hidden){
   this.frameTimes.push(time-this.previousFrame);
   if(this.frameTimes.length>180)this.frameTimes.shift();
   if(!this.surface.reducedDetail&&needsLighterRendering(this.frameTimes)){
    this.surface.reducedDetail=true;this.reducedDetailSince=performance.now();
    this.renderer.setPixelRatio(Math.min(1,this.renderer.getPixelRatio()));
    this.scheduleLod();
    // 修改像素比会清空绘图缓冲区，必须重画一帧，即使用户此时已停止操作。
    this.dirty=true;this.previousFrame=0;return;
   }
  }
  // 暂停或退出时平滑收完最后一段高差。停稳后停止请求绘制，独立自由飞行和地图拖动不带阻尼。
  this.previousFrame=document.hidden?0:time;this.dirty=this.flightHeight?.moving??false;
  if(!this.director&&!this.dirty)this.flightHeight=undefined;
 }
 private move(target:THREE.Vector3,distance:number,polar:number,bearing:number,animate=true){
  this.flightHeight=undefined;
  this.overview=false;
  const angle=THREE.MathUtils.degToRad(polar),yaw=THREE.MathUtils.degToRad(bearing);
  const heading=this.controls.getAzimuthalAngle(),diff=yaw-heading,radius=this.distance();
  this.tween=undefined;this.summitPose=undefined;window.clearTimeout(this.lodTimer);this.lodTimer=0;
  if(animate&&!this.reduced.matches){
   const duration=THREE.MathUtils.clamp(460+Math.abs(Math.log(distance/radius))*140+target.distanceTo(this.controls.target)/8,480,1560);
   const travel=Math.max(0,target.distanceTo(this.controls.target)-Math.max(radius,distance)*.85);
   this.tween={travel,time:performance.now(),duration,origin:this.controls.target.clone(),target,radius,distance,
    pitch:this.controls.getPolarAngle(),polar:angle,heading,turn:Math.atan2(Math.sin(diff),Math.cos(diff))};
  }else{
   this.controls.target.copy(target);this.camera.position.setFromSphericalCoords(distance,angle,yaw).add(target);
   if(polar>68)this.summitPose={radius:distance,pitch:angle,yaw};
   this.orbit();if(this.initialized)this.scheduleLod();
  }
  this.dirty=true;this.onStatus();
 }
 private fit(bounds:Bounds,polar=48,animate=true){
  const nw=toWorld(bounds[0],bounds[3]),se=toWorld(bounds[2],bounds[1]),spanX=se[0]-nw[0],spanZ=se[1]-nw[1];
  const width=this.width-(this.detailOpen&&this.width>=760?370:0);
  const roomY=this.detailOpen&&this.width<760?.39:.65;
  const distance=Math.max(spanX/(viewSpan*.74*width/this.height),spanZ*Math.cos(polar*Math.PI/180)/(viewSpan*roomY));
  const x=(nw[0]+se[0])/2,z=(nw[1]+se[1])/2;
  this.move(new THREE.Vector3(x,0,z),THREE.MathUtils.clamp(distance*1.08,60,36000),polar,0,animate);
 }
 home(animate=true){
  const {x,z,distance,polar}=nationalView(this.width,this.height);
  this.move(new THREE.Vector3(x,0,z),distance,polar,0,animate);this.overview=true;
 }
 view(mode:'top'|'tilt'|'north'){
  const tilt=mode==='top'?1:mode==='tilt'?55:this.controls.getPolarAngle()*180/Math.PI;
  if(this.overview&&mode==='top'){
   const [x,z]=toWorld(104,37);this.move(new THREE.Vector3(x,0,z),Math.max(12900,this.distance()),tilt,0);
  }else this.move(this.controls.target.clone(),this.distance(),tilt,mode==='north'?0:this.bearing());
 }
 locate(place:Place){
  if(place.kind==='peak'){
   const [x,z]=toWorld(...place.center);
   if(place.id==='everest'){
    this.move(new THREE.Vector3(x,0,z),northFace.radius,northFace.pitch,northFace.yaw);
    if(this.automaticScale)void this.prepareSummit();
   }else this.move(new THREE.Vector3(x,0,z),this.width<760?30:25,61,-23);
  }else this.fit(this.style.riverBounds.get(place.id)||place.bounds);
 }
 visit(center:[number,number],zoom:number,polar=53,bearing=0){
  const [x,z]=toWorld(...center);this.move(new THREE.Vector3(x,0,z),14000/2**(zoom-3),polar,bearing);
 }
 zoomBy(delta:number){
  const d=this.tween?.distance??this.distance();
  this.move(this.controls.target.clone(),THREE.MathUtils.clamp(d/2**(delta*.5),8,42000),this.controls.getPolarAngle()*180/Math.PI,this.bearing());
 }
 center():[number,number]{return fromWorld(this.controls.target.x,this.controls.target.z);}
 bearing(){return this.controls.getAzimuthalAngle()*180/Math.PI;}
 distance(){return this.camera.position.distanceTo(this.controls.target);}
 zoom(){return 3+Math.log2(14000/this.distance());}
 select(place?:Place,anchor?:[number,number]){
  const old=this.style.selected;this.style.selected=place?.id||'';this.labels?.setSelected(this.style.selected,anchor);
  this.repaint([old,this.style.selected]);
 }
 hover(id:string){
  if(this.style.hovered===id)return;
  const old=this.style.hovered;this.style.hovered=id;this.labels?.setHovered(id);this.repaint([old,id]);
 }
 private repaint(ids?:string[]){
  this.dirty=true;
  if(!ids)this.globalPaint=true;else for(const id of ids)if(id)this.paintIds.add(id);
  window.clearTimeout(this.paintTimer);
  this.paintTimer=window.setTimeout(()=>{
   if(this.disposed)return;
   if(this.globalPaint||this.paintIds.size)this.surface.repaint(this.globalPaint?undefined:[...this.paintIds]);
   this.globalPaint=false;this.paintIds.clear();
  },35);
 }
 setLayer(kind:Kind|'provinces',on:boolean){if(this.style.enabled.has(kind)===on)return;on?this.style.enabled.add(kind):this.style.enabled.delete(kind);if(kind!=='provinces')this.labels?.setEnabled(kind,on);this.repaint();}
 private applyScale(value:number,notify=true){
  this.factor=value;this.surface.setExaggeration(value);
  this.dirty=true;
  if(notify)this.onScaleChange?.(value,this.automaticScale);
 }
 exaggerate(value:number){this.automaticScale=false;this.applyScale(Math.max(1,Math.min(80,value)));}
 autoExaggerate(){this.automaticScale=true;this.applyScale(Math.round(displayExaggeration(this.distance())*10)/10);}
 setTeaching(on:boolean){if(on===this.teaching)return;this.teaching=on;this.style.teaching=on;this.labels?.setTeaching(on);this.setDetail(this.detailOpen);this.repaint();}
 probe(sample?:ProfileSample){this.labels?.setProbe(sample);this.dirty=true;}

 color(mode:MapMode){if(mode===this.style.mode)return;this.style.mode=mode;this.surface.changePalette();this.dirty=true;}
 refreshTerrain(offline?:boolean){this.surface.imagery.clear();if(offline!==undefined)this.terrain.setOffline(offline);else this.terrain.reset();void this.loadView(true);}
 private pick(event:PointerEvent,click=false){
  const rect=this.renderer.domElement.getBoundingClientRect(),pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
  this.raycaster.setFromCamera(pointer,this.camera);const hit=this.raycaster.intersectObjects(this.surface.meshes(),false)[0];
  if(!hit)return '';
  if(this.style.mode==='science'){this.onInspect?.(hit.point.x,hit.point.z,click);return '';}
  const tolerance=hit.distance*viewSpan/this.height*8;
  return this.style.pick(hit.point.x,hit.point.z,tolerance);
 }
 private installEvents(){
  const canvas=this.renderer.domElement,signal=this.abort.signal,tooltip=document.getElementById('map-tooltip')!;
  // 标签与画布是兄弟节点，标签上的滚轮原本到不了 OrbitControls；拖动时控件也会提前返回。
  // 在共同容器的捕获阶段取消页面缩放，且仅转发标签事件一次；外部面板和浏览器快捷键不受影响。
  let gestureActive=false,gestureScale=1;
  const touches=new Map<number,{clientX:number;clientY:number}>();
  // 捕获阶段只记下输入位置与缩放前的距离。OrbitControls 仍统一负责滚轮、捏合及限幅。
  // 仅本次输入对应的 change 可消费锚点，镜头飞行、键盘切换视角不继承旧指针。
  const pointer=new THREE.Vector2();let beforeZoom=0;
  const anchorZoom=(x:number,y:number)=>{
   const r=canvas.getBoundingClientRect();
   pointer.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);
   beforeZoom=this.distance();
  };
  const clearZoom=()=>{beforeZoom=0;};
  this.controls.addEventListener('change',()=>{
   if(!beforeZoom)return;
   const before=beforeZoom;clearZoom();
   if(Math.abs(before-this.distance())<1e-8)return;
   const offset=zoomTranslation(this.camera,this.controls.target,pointer,before);
   this.camera.position.add(offset);this.controls.target.add(offset);
  });
  this.controls.addEventListener('end',clearZoom);
  canvas.addEventListener('wheel',clearZoom,{signal,passive:true});
  this.container.addEventListener('wheel',e=>{
   e.preventDefault();
   // Safari 若同时产生原生手势和 ctrl+wheel，只保留一条缩放链路。
   if(gestureActive&&e.ctrlKey){e.stopImmediatePropagation();return;}
   if(this.director)return;
   if(e.target===canvas){anchorZoom(e.clientX,e.clientY);return;}
   canvas.dispatchEvent(new WheelEvent('wheel',{
    bubbles:true,cancelable:true,deltaX:e.deltaX,deltaY:e.deltaY,deltaZ:e.deltaZ,deltaMode:e.deltaMode,
    clientX:e.clientX,clientY:e.clientY,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,altKey:e.altKey,metaKey:e.metaKey,
   }));
  },{capture:true,passive:false,signal});
  this.container.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touches.set(e.pointerId,e);},{capture:true,signal});
  this.container.addEventListener('pointermove',e=>{
   if(e.buttons===4){anchorZoom(e.clientX,e.clientY);return;}
   if(!touches.has(e.pointerId))return;
   touches.set(e.pointerId,e);
   if(touches.size!==2)return;
   const [a,b]=touches.values();
   anchorZoom((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
  },{capture:true,signal});
  for(const type of ['pointerup','pointercancel'] as const)this.container.addEventListener(type,e=>{
   touches.delete(e.pointerId);clearZoom();
  },{capture:true,signal});
  // WebKit 桌面触控板使用 GestureEvent；触屏双指则仍交由 OrbitControls 的 PointerEvent 处理，避免双倍缩放。
  for(const type of ['gesturestart','gesturechange','gestureend'])this.container.addEventListener(type,e=>{
   e.preventDefault();const g=e as Event&{scale?:number;clientX?:number;clientY?:number},scale=g.scale;
   if(type==='gestureend'){gestureActive=false;return;}
   if(type==='gesturestart'){gestureActive=true;gestureScale=typeof scale==='number'&&scale>0?scale:1;return;}
   if(!gestureActive||typeof scale!=='number'||!Number.isFinite(scale)||scale<=0)return;
   const ratio=scale/gestureScale;gestureScale=scale;
   if(!touches.size&&ratio!==1)canvas.dispatchEvent(new WheelEvent('wheel',{
    bubbles:true,cancelable:true,deltaY:Math.log(ratio)/Math.log(.95)*100,clientX:g.clientX??this.width/2,clientY:g.clientY??this.height/2,
   }));
  },{capture:true,passive:false,signal});
  canvas.addEventListener('pointerdown',e=>{if(this.director)return;this.down=touches.size>1?undefined:{x:e.clientX,y:e.clientY};},{signal});
  canvas.addEventListener('pointercancel',()=>{this.down=undefined;},{signal});
  canvas.addEventListener('pointerup',e=>{if(this.director)return;if(e.button===0&&this.down&&Math.hypot(e.clientX-this.down.x,e.clientY-this.down.y)<5){const id=this.pick(e,true),p=this.places.find(p=>p.id===id);if(p)this.onSelect(p);}this.down=undefined;},{signal});
  canvas.addEventListener('pointermove',e=>{
   if(this.director||e.pointerType==='touch'||this.tween||e.buttons||performance.now()-this.lastHover<75)return;this.lastHover=performance.now();const id=this.pick(e);this.hover(id);canvas.style.cursor=this.style.mode==='science'?'crosshair':id?'pointer':'grab';tooltip.hidden=!id;
   if(id){tooltip.textContent=this.places.find(p=>p.id===id)?.name||'';tooltip.style.left=`${Math.min(e.clientX+14,this.width-170)}px`;tooltip.style.top=`${e.clientY+14}px`;}
  },{signal});
  canvas.addEventListener('pointerleave',()=>{tooltip.hidden=true;this.hover('');},{signal});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onError('WebGL 上下文丢失，请重新加载页面恢复三维视图。');},{signal});
  canvas.addEventListener('keydown',e=>{
   if(this.director)return;
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','='].includes(e.key))return;e.preventDefault();
   if(e.key==='+'||e.key==='=')return this.zoomBy(1);if(e.key==='-')return this.zoomBy(-1);
   if(e.shiftKey){this.move(this.controls.target.clone(),this.distance(),Math.max(1,Math.min(this.polarLimit(),this.controls.getPolarAngle()*180/Math.PI+(e.key==='ArrowUp'?-8:e.key==='ArrowDown'?8:0))),this.bearing()+(e.key==='ArrowLeft'?-15:e.key==='ArrowRight'?15:0));}
   else{const target=this.controls.target.clone(),step=this.distance()*.06;target.x+=(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0);target.z+=(e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0);this.move(target,this.distance(),this.controls.getPolarAngle()*180/Math.PI,this.bearing());}
  },{signal});
 }
 metrics(){
  const memory=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory,sorted=[...this.frameTimes].sort((a,b)=>a-b);
  return {flying:!!this.director,everestImage:this.everest.active?this.everest.status:'inactive',engine:`Three.js r${THREE.REVISION}`,center:this.center(),cameraDistanceKm:Math.round(this.distance()),pitchDegrees:Math.round(THREE.MathUtils.radToDeg(this.controls.getPolarAngle())),bearingDegrees:Math.round(this.bearing()),exaggeration:this.factor,automaticScale:this.automaticScale,reducedDetail:this.surface.reducedDetail,frames:sorted.length,medianFrameMs:sorted.length?sorted[Math.floor(sorted.length/2)]:null,p95FrameMs:sorted.length?sorted[Math.floor(sorted.length*.95)]:null,heapMiB:memory?memory.usedJSHeapSize/1048576:null,cacheTiles:this.terrain.status.cache,...this.surface.stats(),gpuGeometries:this.renderer.info.memory.geometries,gpuTextures:this.renderer.info.memory.textures,drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,labels:document.querySelectorAll('.map-label').length,viewport:[this.width,this.height],userAgent:navigator.userAgent};
 }
 dispose(){this.disposed=true;this.abort.abort();clearTimeout(this.lodTimer);clearTimeout(this.paintTimer);this.resizeObserver.disconnect();this.renderer.setAnimationLoop(null);this.labels?.dispose();this.controls.dispose();this.everest.dispose();this.surface.light.dispose();this.surface.dispose();this.terrain.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}

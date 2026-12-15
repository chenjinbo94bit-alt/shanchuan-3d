import * as THREE from 'three';
import {screenHeights,gridElevations,matchEdges,borderIndices} from './relief.ts';
import {AtlasLight} from './atlas-light.ts';
import {Imagery,type Photo} from './imagery.ts';
import {TerrainLoader} from './terrain.ts';
import {TerrainStyle,type Relief} from './terrain-style.ts';
import {chooseTiles,tileBounds,fromWorld,heightInWorld,worldTile,type TileKey} from './scene-geo.ts';


interface Patch {tile:TileKey;photo?:Photo;mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshLambertMaterial>;texture:THREE.CanvasTexture;canvas:HTMLCanvasElement;heights:Float32Array;base:Relief;filtered:number;grid:number;edge:number[];metres:Float32Array;scales:Float32Array;bounds:[number,number,number,number]}
export class Surface {
 group=new THREE.Group();
 light=new AtlasLight();
 imagery=new Imagery(()=>this.changed());
 private imageView='';
 private moving=false;
 private repaintFrame=0;
 private refreshImages(force=false){
  const mode=this.style.mode;
  if(mode!=='satellite'&&mode!=='natural'){
   this.imagery.stop();this.imageView='';
   for(const p of this.patches.values())p.photo=undefined;
   return;
  }
  const view=[...this.patches.values()].filter(p=>p.mesh.visible);
  const id=mode+this.loader.status.offline+':'+this.moving+view.map(p=>p.tile.key).join('|');
  if(this.imageView===id&&!force)return;
  this.imageView=id;
  const online=mode==='satellite'&&!this.loader.status.offline&&!this.moving;
  void this.imagery.render(view,online,p=>{
   // 高程和影像并行加载。影像解码期间同一地块可能已被更精细的网格替换。
   // 影像批次本身由视窗取消信号保护，将结果交给此刻可见的同坐标网格。
   const current=this.patches.get(p.tile.key);
   if(current){current.photo=p.photo;this.paint(current,true);this.changed();}
  });
 }
 retryImages(){this.imagery.clear();this.refreshImages(true);}
 changePalette(){
  for(const p of this.patches.values())p.photo=undefined;
  // 暂停旧色板的异步合成。每帧限时更新可见片，快速切换不会把所有历史模式都重画一遍。
  this.imagery.stop();this.imageView='';
  const list=[...this.patches.values()].sort((a,b)=>+b.mesh.visible-+a.mesh.visible);
  let i=0;
  const repaint=()=>{
   const start=performance.now();
   while(i<list.length&&performance.now()-start<9){
    const p=list[i++];
    if(this.patches.get(p.tile.key)===p&&p.base.mode!==this.style.mode)this.paint(p);
   }
   this.changed();
   if(i<list.length)this.repaintFrame=requestAnimationFrame(repaint);
  };
  cancelAnimationFrame(this.repaintFrame);repaint();this.refreshImages(true);
 }

 private patches=new Map<string,Patch>();
 private abort?:AbortController;
 private generation=0;
 private disposed=false;
 private exaggeration=1;
 private frustum=new THREE.Frustum();
 private box=new THREE.Box3();
 private highest=3;
 private edgesDirty=false;
 busy=false;
 reducedDetail=false;
 constructor(public loader:TerrainLoader,public style:TerrainStyle,private changed:()=>void){}
 async update(camera:THREE.PerspectiveCamera,height:number,force=false,preview=false,moving=false,focus?:{x:number;z:number},viewScale=this.exaggeration){
  if(this.disposed)return;
  const settled=this.moving&&!moving;
  this.moving=moving;
  camera.updateMatrixWorld();
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const box=new THREE.Box3();
  const visible=(tile:TileKey)=>{
   const b=tileBounds(tile),lat=fromWorld(b[0],b[1])[1];
   // 视锥包围体也必须覆盖夸张后的高山，否则放大展示倍率会把仍在画面中的山顶误裁掉。
   // 近景中的十公里固定缓冲区曾让数十块视野外的瓦片也细化到 z12。
   // 用地理轴对齐包围盒，预留的移动空间按每块瓦片的边长计算。
   const top=heightInWorld(9000,lat,viewScale),pad=(b[2]-b[0])*.055;
   box.min.set(b[0]-pad,-viewScale,b[1]-pad);box.max.set(b[2]+pad,top,b[3]+pad);
   return frustum.intersectsBox(box);
  };
  // 首幅低层级真实网格尽早入场。随后按视锥细化，远处和画面外保留父级以便拖动。
  const limit=preview?4:camera.position.y>3000?6:12;
  const budget=this.reducedDetail?88:camera.aspect<.92?106:camera.position.y<220?118:160;
  const requested=chooseTiles(camera.position.toArray(),height,budget,visible,limit,focus),needed=new Set(requested.map(t=>t.key));
  const inFrame=(tile:TileKey)=>{
   const data=this.patches.get(tile.key);if(!data)return visible(tile);
   box.copy(data.mesh.geometry.boundingBox!).translate(data.mesh.position);
   box.min.y*=viewScale;box.max.y*=viewScale;
   return frustum.intersectsBox(box);
  };
  if(!force&&needed.size===this.patches.size&&[...needed].every(k=>this.patches.has(k))){
   if(this.busy||moving)this.abort?.abort();
   this.loader.setActive(requested.filter(inFrame).map(t=>t.key));
   this.cull(camera);this.refreshImages();
   // 暂停或接管后，视窗可能与最后一帧完全重合。这时仍要提升缺少的真实细节。
   if(settled)this.enhance();
   return;
  }
  this.abort?.abort();const controller=this.abort=new AbortController(),serial=++this.generation;
  this.busy=true;const created:Patch[]=[],next=new Map<string,Patch>();let cursor=0;
  // 有界并发；旧父级网格保留到整组新瓦片完成，不让相机移动时出现大片空洞。
  try{
   await Promise.all(Array.from({length:6},async()=>{
    while(cursor<requested.length&&!controller.signal.aborted){
     const tile=requested[cursor++],existing=this.patches.get(tile.key);
     if(existing&&!force){next.set(tile.key,existing);continue;}
     const heights=await this.loader.request(tile.z,tile.x,tile.y,controller.signal,false);
     if(controller.signal.aborted)break;
     const patch=this.create(tile,heights);created.push(patch);next.set(tile.key,patch);
     // 每块释放一次主线程，使进度提示、取消和相机输入能继续响应。
     await new Promise<void>(resolve=>setTimeout(resolve,0));
    }
   }));
   if(controller.signal.aborted||this.disposed||serial!==this.generation){created.forEach(p=>this.release(p));return;}
   for(const [key,p] of this.patches)if(next.get(key)!==p)this.release(p);
   this.loader.keep(needed);this.patches=next;this.edgesDirty=true;this.highest=Math.max(...requested.map(t=>t.z));
   for(const p of created){
    // 加载时用户可能改变图层。整组提交前对齐最终模式，以免异步瓦片带回旧样式。
    if(p.mesh.userData.revision!==this.revision)this.paint(p);
    this.group.add(p.mesh);
   }
   this.loader.setActive(requested.filter(inFrame).map(t=>t.key));
   this.cull(camera);this.refreshImages(true);
   this.changed();
   if(!moving)this.enhance();
  }catch(error){
   // 先取消同一批的其他请求，统一等待它们结束后才释放新建资源。
   controller.abort();
   created.forEach(p=>this.release(p));
   if(serial===this.generation&&!this.disposed)throw error;
  }finally{if(serial===this.generation){this.busy=false;this.changed();}}
 }
 get travelling(){return this.moving;}
 retryDetails(){
  if(!this.busy&&!this.moving)this.enhance();
 }
 private enhance(){
  // 飞行途中只读随包数据和缓存，停稳后再为可见区域请求公网数据。
  // 切换视窗会取消这一批请求，失败时保留已经显示的真实父级，避免重复创建同一网格。
  if(this.loader.status.offline||this.disposed)return;
  this.abort?.abort();
  const controller=this.abort=new AbortController(),serial=this.generation;
  const upgrades=[...this.patches.values()].filter(p=>p.mesh.visible&&!this.loader.hasLocal(p.tile.key)&&
    this.loader.source(p.tile.key).source!==p.tile.key).map(p=>p.tile);
  let cursor=0,misses=0;
  // 连续遇到不可用的公网瓦片就结束这次探测。否则公共网络不可达时，
  // 一个画面可能产生数十次超时。下一视窗或手动重试会重新探测。
  void Promise.allSettled(Array.from({length:4},async()=>{
   while(cursor<upgrades.length&&misses<5&&!controller.signal.aborted){
    const tile=upgrades[cursor++];
    try{
     const heights=await this.loader.request(tile.z,tile.x,tile.y,controller.signal,true);
     if(controller.signal.aborted||this.disposed||serial!==this.generation||this.moving)return;
     const old=this.patches.get(tile.key);
     if(!old)continue;
     if(this.loader.source(tile.key).source!==tile.key){misses++;continue;}
     misses=0;
     const patch=this.create(tile,heights);
     if(old.photo){patch.photo=old.photo;this.paint(patch,true);}
     this.release(old);this.patches.set(tile.key,patch);this.group.add(patch.mesh);
     this.edgesDirty=true;this.changed();
    }catch(error){
     if(!controller.signal.aborted){misses++;console.warn('细节高程保持真实父级：',tile.key,String(error));}
    }
   }
  })).then(()=>{if(!controller.signal.aborted&&!this.disposed&&serial===this.generation)this.refreshImages();});
 }
 private create(tile:TileKey,raw:Float32Array):Patch {
  // 近景仅对确有原生 z12 采样的瓦片使用 256 段网格。父级插值得到的平滑表面不增加三角形。
  const full=tile.z===12&&!this.reducedDetail&&this.loader.source(tile.key).source===tile.key;
  const grid=full?256:tile.z>=10?128:64,bounds=tileBounds(tile),size=bounds[2]-bounds[0],baseCount=(grid+1)**2;
  const metres=new Float32Array(baseCount+grid*4),scales=new Float32Array(metres.length),positions=new Float32Array(metres.length*3),uv=new Float32Array(metres.length*2),indices=new (grid===256?Uint32Array:Uint16Array)((grid*grid+grid*4)*6);
  let cursor=0;
  const mask=this.style.mask(tile);
  const step=size/256*1000*Math.cos(fromWorld(0,(bounds[1]+bounds[3])/2)[1]*Math.PI/180);
  const {heights,count:filtered}=screenHeights(raw,tile.z,step);
  metres.set(gridElevations(heights,mask,grid,tile.z));
  for(let y=0;y<=grid;y++){
   const v=y/grid,scale=heightInWorld(1,fromWorld(0,bounds[1]+v*size)[1],1);
   for(let x=0;x<=grid;x++){
   const i=y*(grid+1)+x,u=x/grid;
   scales[i]=scale;
   positions[i*3]=u*size;positions[i*3+1]=metres[i]*scale;positions[i*3+2]=v*size;uv[i*2]=u;uv[i*2+1]=1-v;
   if(x<grid&&y<grid){const a=i,b=i+1,c=i+grid+1,d=c+1;indices[cursor++]=a;indices[cursor++]=c;indices[cursor++]=b;indices[cursor++]=b;indices[cursor++]=c;indices[cursor++]=d;}
   }
  }
  // 裙边遮住不同网格密度的接缝，不改写地表 DEM 或河道几何。
  const border=borderIndices(grid);
  border.forEach((original,j)=>{
   const i=baseCount+j;metres[i]=metres[original];scales[i]=scales[original];positions.set(positions.subarray(original*3,original*3+3),i*3);positions[i*3+1]-=Math.max(.25,Math.min(2.6,size*.003));uv.set(uv.subarray(original*2,original*2+2),i*2);
   const next=(j+1)%border.length;
   // 平整水面的共享边无高差，省去叠合裙边以防在海面出现直线伪影。
   if(metres[original]!==0||metres[border[next]]!==0){
    indices[cursor++]=original;indices[cursor++]=baseCount+j;indices[cursor++]=border[next];
    indices[cursor++]=border[next];indices[cursor++]=baseCount+j;indices[cursor++]=baseCount+next;
   }
  });
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('metres',new THREE.BufferAttribute(metres,1));geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setIndex(new THREE.BufferAttribute(indices.subarray(0,cursor),1));this.normals(geometry,grid);geometry.computeBoundingSphere();geometry.computeBoundingBox();
  const canvas=document.createElement('canvas'),base=this.style.shade(tile,heights,mask);
  canvas.width=canvas.height=256;this.style.paint(tile,base,canvas);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const material=new THREE.MeshLambertMaterial({map:texture,side:THREE.DoubleSide});
  this.light.bind(material);
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(bounds[0],0,bounds[1]);mesh.userData.tile=tile.key;mesh.userData.revision=this.revision;
  return {tile,mesh,texture,canvas,heights,base,filtered,grid,metres,scales,bounds,edge:border};
 }
 // 数个异步请求在一帧内陆续结束时，只需在渲染前合并一次边缘。
 joinEdges(){
  if(!this.edgesDirty)return;
  this.edgesDirty=false;
  for(const p of matchEdges([...this.patches.values()])){
   const g=p.mesh.geometry,pos=g.getAttribute('position'),n=(p.grid+1)**2;
   p.edge.forEach((i,j)=>{
    const y=p.metres[i]*p.scales[i];
    pos.setY(i,y);pos.setY(n+j,y-Math.max(.25,Math.min(2.6,(p.bounds[2]-p.bounds[0])*.003)));
   });
   pos.needsUpdate=true;g.getAttribute('metres').needsUpdate=true;
   this.normals(g,p.grid,true);g.computeBoundingBox();g.computeBoundingSphere();
  }
 }
 private normals(geometry:THREE.BufferGeometry,grid:number,borderOnly=false){
  if(!geometry.hasAttribute('normal'))geometry.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(geometry.getAttribute('position').count*3),3));
  const p=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');
  // 裙边只封闭接缝，不能参与地表顶点法线，否则平坦海面会出现整齐的瓦片暗线。
  for(let y=0;y<=grid;y++)for(let x=0;x<=grid;x++){
   if(borderOnly&&x>1&&x<grid-1&&y>1&&y<grid-1)continue;
   const i=y*(grid+1)+x,l=y*(grid+1)+Math.max(0,x-1),r=y*(grid+1)+Math.min(grid,x+1),n=Math.max(0,y-1)*(grid+1)+x,s=Math.min(grid,y+1)*(grid+1)+x;
   const dx=(p.getY(r)-p.getY(l))/(p.getX(r)-p.getX(l)),dz=(p.getY(s)-p.getY(n))/(p.getZ(s)-p.getZ(n)),length=Math.hypot(dx,1,dz);
   normals.setXYZ(i,-dx/length,1/length,-dz/length);
  }
  for(let i=(grid+1)**2;i<p.count;i++)normals.setXYZ(i,0,1,0);
  normals.needsUpdate=true;
 }
 sample(x:number,z:number){
  for(let level=this.highest;level>=3;level--){
   const p=this.patches.get(worldTile(x,z,level));if(!p)continue;
   const u=Math.max(0,Math.min(p.grid-1e-6,(x-p.bounds[0])/(p.bounds[2]-p.bounds[0])*p.grid)),v=Math.max(0,Math.min(p.grid-1e-6,(z-p.bounds[1])/(p.bounds[3]-p.bounds[1])*p.grid));
   const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,a=iy*(p.grid+1)+ix;
   const h=(i:number)=>p.metres[i]*p.scales[i]*this.exaggeration;
   // 与网格的两片三角形插值一致，标签和相机不能采样另一张双线性表面。
   return fx+fy<=1?h(a)*(1-fx-fy)+h(a+1)*fx+h(a+p.grid+1)*fy:h(a+1)*(1-fy)+h(a+p.grid+1)*(1-fx)+h(a+p.grid+2)*(fx+fy-1);
  }
  return 0;
 }
 // 科考读数直接取未夸张的三角网。斜率的分母按当地纬度还原地面距离，反馈实际来源层级。
 inspect(x:number,z:number){
  for(let level=this.highest;level>=3;level--){
   const p=this.patches.get(worldTile(x,z,level));if(!p)continue;
   const size=p.bounds[2]-p.bounds[0],u=Math.min(p.grid-1e-6,Math.max(0,(x-p.bounds[0])/size*p.grid));
   const v=Math.min(p.grid-1e-6,Math.max(0,(z-p.bounds[1])/size*p.grid));
   const ix=Math.floor(u),iy=Math.floor(v),a=iy*(p.grid+1)+ix,fx=u-ix,fy=v-iy;
   const [lon,lat]=fromWorld(x,z),unit=1000*Math.cos(lat*Math.PI/180),step=size*unit/p.grid;
   const nw=p.metres[a],ne=p.metres[a+1],sw=p.metres[a+p.grid+1],se=p.metres[a+p.grid+2];
   const upper=fx+fy<=1,dx=(upper?ne-nw:se-sw)/step,dz=(upper?sw-nw:se-ne)/step;
   const metres=upper?nw+(ne-nw)*fx+(sw-nw)*fy:se+(sw-se)*(1-fx)+(ne-se)*(1-fy);
   const slope=Math.atan(Math.hypot(dx,dz))*180/Math.PI;
   const aspect=slope<.05?'—':['北','东北','东','东南','南','西南','西','西北'][(Math.round(Math.atan2(-dx,dz)*4/Math.PI)+8)%8];
   const source=this.loader.source(p.tile.key),origin=Number(source.source.split('/')[0]);
   const spacing=Math.max(step,size*unit*2**(p.tile.z-origin)/source.samples);
   return {x,z,lon,lat,metres,slope,aspect,spacing,source};
  }
 }
 setExaggeration(value:number){
  // 网格只保存 1× 的米值换算结果。统一变换交由 GPU 完成，法线由逆转置矩阵修正。
  // 拾取与遮挡用相同倍率，滑杆和镜头动画均不需要重写顶点或重新上传地形。
  this.exaggeration=value;this.group.scale.y=value;
 }
 cull(camera:THREE.Camera){
  // 非等比缩放会让默认包围球随高度一起放大。按实际三轴范围剔除，避免绘制视野外瓦片。
  this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const {mesh} of this.patches.values()){
   this.box.copy(mesh.geometry.boundingBox!).translate(mesh.position);
   this.box.min.y*=this.exaggeration;this.box.max.y*=this.exaggeration;
   mesh.visible=this.frustum.intersectsBox(this.box);
  }
 }
 private revision=0;
 private paint(p:Patch,photo=false){
  if(photo||p.base.mode!==this.style.mode)p.base=this.style.shade(p.tile,p.heights,this.style.mask(p.tile),p.photo);
  this.style.paint(p.tile,p.base,p.canvas);p.texture.needsUpdate=true;p.mesh.userData.revision=this.revision;
 }
 repaint(ids?:string[]){
  this.revision++;
  for(const p of this.patches.values())if(!ids||this.style.affected(p.bounds,ids))this.paint(p);
  this.changed();
 }
 meshes(){return [...this.patches.values()].filter(p=>p.mesh.visible).map(p=>p.mesh);}
 stats(){const values=[...this.patches.values()];return {mode:this.style.mode,imagery:this.imagery.status,tiles:values.length,displayFilteredPixels:values.reduce((n,p)=>n+p.filtered,0),vertices:values.reduce((n,p)=>n+p.metres.length,0),maxDemZoom:values.length?Math.max(...values.map(p=>p.tile.z)):null,meshSegments:'64 / 128 / 256',nativePatches:values.filter(p=>p.grid===256).length};}
 private release(p:Patch){p.mesh.removeFromParent();p.mesh.geometry.dispose();p.mesh.material.dispose();p.texture.dispose();p.canvas.width=p.canvas.height=0;}
 dispose(){this.disposed=true;cancelAnimationFrame(this.repaintFrame);this.imagery.clear();this.generation++;this.abort?.abort();for(const p of this.patches.values())this.release(p);this.patches.clear();}
}

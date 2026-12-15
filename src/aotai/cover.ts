import * as THREE from 'three';
import {solidLayer} from './lighting.ts';
import {PastureRange} from './grazing.ts';
import {Forest,sequence} from './forest.ts';
import {bankWidth,type Course} from './course.ts';
import {clamp,type Relief} from './relief.ts';
import {type Clearing,valleyClearance} from './walk.ts';
import type {Meadow} from './meadow.ts';
import type {Obstacle} from './habitat.ts';

const cellSize=10,scale=1000,mapSize=384;
const cellId=(i:number,j:number)=>i*65536+j;
const rng=(i:number,j:number,salt:number)=>{
 let seed=Math.imul(i,374761393)^Math.imul(j,668265263)^salt;
 seed=Math.imul(seed^(seed>>>13),1274126177);
 return sequence(seed^(seed>>>16));
};
type Plant={kind:number,x:number,y:number,z:number,size:number,spin:number,tint:number};
type Rock={kind:number,matrix:THREE.Matrix4,r:number,size:number,tint:number,obstacle?:Obstacle};
type Patch={i:number,j:number,plants:Plant[],rocks:Rock[],grass?:THREE.Mesh<THREE.InstancedBufferGeometry>};

// 跟随玩家的近景遮蔽贴图。三通道分别保存直接光、接触遮蔽、河滩权重。世界坐标固定到整米，
// 每走一格更新，交叠区在原像素位置重新落章，太阳时刻和相机转向不参与随机数。
export class Soil{
 private bytes=new Uint8Array(mapSize*mapSize*4);
 center=new THREE.Vector2();
 map=new THREE.DataTexture(this.bytes,mapSize,mapSize);
 constructor(){
  this.map.magFilter=THREE.LinearFilter;this.map.minFilter=THREE.LinearFilter;
 }
 reset(x:number,z:number){
  this.center.set(x*.001,z*.001);
  this.bytes.fill(255);this.map.needsUpdate=true;
 }
 stamp(x:number,z:number,r:number,k:number,amount:number){
  const cx=(x-this.center.x)*4000+mapSize*.5,cy=(z-this.center.y)*4000+mapSize*.5;
  const radius=4*r;
  if(cx+radius<0||cy+radius<0||cx-radius>mapSize||cy-radius>mapSize)return;
  const x1=Math.min(mapSize,cx+radius),y1=Math.min(mapSize,cy+radius);
  const f=1/(radius*radius);
  for(let j=Math.max(0,Math.floor(cy-radius));j<y1;j++)for(let i=Math.max(0,Math.floor(cx-radius));i<x1;i++){
   const d=((i+.5-cx)**2+(j+.5-cy)**2)*f;
   if(d>=1)continue;
   const idx=(j*mapSize+i)*4+k;
   this.bytes[idx]=Math.min(this.bytes[idx],255*(1-amount*Math.min(1,(1-d)*1.37)));
  }
 }
}

function grove(field:Relief,i:number,j:number,course:Course){
 const rand=rng(i,j,2753),list:Plant[]=[];
 const cx=(i+.5)*.01,cz=(j+.5)*.01;
 if(field.height(cx,cz)>3.191)return list;
 const canopy=clamp((3.142-field.height(cx,cz))*4.35);
 const density=clamp(.39+.23*Math.sin(.34*i+.57*j)+.35*rand());
 for(let k=0;k<5;k++){
  // 抖动分层采样让林木密度自然变化，避免把同一棵树复制成整齐方阵。
  const x=(i+rand())*.01,z=(j+rand())*.01;
  const h=field.height(x,z),spot=course.near(x,z),shore=spot?.distance??Infinity;
  const type=rand()<.50?0:1;
  const size=(.61+rand()*.59)*(.73+.27*canopy);
  const spin=rand()*6.283,tint=rand();
  if(rand()>density*canopy||shore<11+rand()*5)continue;
  if(Math.abs(field.height(x+.001,z)-h)>.00112||Math.abs(field.height(x,z+.001)-h)>.00112)continue;
  list.push({kind:type,x,y:h,z,size,spin,tint});
 }
 return list;
}

export class Cover{
 readonly soil=new Soil();
 readonly pastures=new PastureRange();
 readonly group=new THREE.Group();
 private readonly forest:Forest;
 get leafMap(){return this.forest.atlas;}
 private readonly meadow:Meadow;
 private readonly river:Course;
 private readonly onPath:ReturnType<typeof valleyClearance>;
 private readonly stone:THREE.InstancedMesh[];
 private readonly patches=new Map<number,Patch>();
 private readonly cache:THREE.Mesh<THREE.InstancedBufferGeometry>[]=[];
 private readonly grassMaterial:THREE.ShaderMaterial;
 private readonly tuft:(seed:number,count:number)=>THREE.InstancedBufferGeometry;
 invalidate(){this.col=Infinity;}
 private col=Infinity;
 private row=Infinity;
 private site?:Clearing;
 private powerSave=false;
 constructor(meadow:Meadow,river:Course,rock:THREE.ShaderMaterial,grass:THREE.ShaderMaterial,
    slab:(i:number)=>THREE.BufferGeometry,tuft:(seed:number,count:number)=>THREE.InstancedBufferGeometry){
  this.meadow=meadow;this.river=river;
  this.onPath=valleyClearance(river.nodes);
  this.forest=new Forest(meadow.uniforms);
  this.group.add(this.forest.group);
  this.stone=[0,1,2,3].map(k=>{
   const m=new THREE.InstancedMesh(slab(k),rock,k?3000:16500);
   m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.count=0;
   m.layers.enable(solidLayer);this.group.add(m);return m;
  });
  this.tuft=tuft;this.grassMaterial=grass;
  this.group.scale.setScalar(.001);
 }
 private newGrass(){
  const g=this.tuft(674,8);
  for(const [key,n] of [['root',4],['variation',3]] as const){
   g.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(n*830),n).setUsage(THREE.DynamicDrawUsage));
  }
  return new THREE.Mesh(g,this.grassMaterial);
 }
 private populate(patch:Patch,path:Clearing){
  const {i,j,rocks,plants}=patch,rand=rng(i,j,7333);
  const f=path.field,center=path.center;
  const tree=clamp((3.1-f.height((i+.5)*.01,(j+.5)*.01))*3.6);
  const sample=():(number[])=>[(i+rand())*.01,(j+rand())*.01];
  const local=(x:number,z:number)=>{
   const dx=(x-center.x)*scale,dz=(z-center.z)*scale;
   const d=dx*path.x+dz*path.z,s=-dx*path.z+dz*path.x;
   // 原五处的草石、觅食空地和小径保留。在它们边缘接续世界格网，离开后也有同样的地表细节。
   if(path.valley)return 1;
   return clamp(Math.max(Math.abs(s)-20,-d-19,d-65)/6);
  };
  const stone=path.valley?.36:path.place.stone;
  const bank=this.river.near((i+.5)*.01,(j+.5)*.01);
  const shore=(bank?.distance??Infinity)<21;
  const obj=new THREE.Object3D();
  for(let k=0;k<(shore?445:85+95*stone);k++){
   const [x,z]=sample(),gap=local(x,z);
   if(rand()>=gap)continue;
   const stream=shore?this.river.near(x,z):undefined;
   const water=stream?.distance??Infinity,gravel=water<9;
   if(shore&&!gravel&&k>120)continue;
   if(water<2.72&&rand()<.89)continue;
   let r=gravel?.046+.44*rand()**3:.045+.32*rand()**3;
   if(k<4+4*stone||gravel&&k%29===1)r=(.35+1.13*rand()**1.6)*(gravel?.82:.67+stone*.8);
   const h=f.height(x,z),size=(.48+rand()*.72)*r;
   obj.position.set((x-center.x)*1000,(h-center.y)*1000+size*(rand()*.23+.03),(z-center.z)*1000);
   obj.scale.set(r,size,r*(.67+rand()*.48));
   obj.rotation.set((rand()-.5)*.67,rand()*6.28,(rand()-.5)*.56);obj.updateMatrix();
   const obstacle=size>.56&&r>.33?{x,z,r:.7*r,base:h-.001*size,top:h+.00086*size}:undefined;
   // 所有候选物先消耗相同的随机序列，剔除一块挡路石不会改变同一格中其他草石的位置。
   const kind=r<.23?0:1+Math.floor(rand()*3),tint=(.79+.47*rand())*(water<4.7?.73:1);
   if(size>.11&&(this.onPath(x,z,r*1.16)||this.pastures.occupied(x,z,r*1.1)))continue;
   rocks.push({kind,matrix:obj.matrix.clone(),r,size,tint,obstacle});
  }
  if(tree>.14){
   for(let n=0;n<31;n++){
    const [x,z]=sample();
    if(rand()>tree||local(x,z)<.5)continue;
    if(shore&&(this.river.near(x,z)?.distance??Infinity)<6)continue;
    plants.push({kind:2,x,y:f.height(x,z),z,size:.27+rand()*.51,tint:rand(),spin:rand()*6.28});
   }
  }
  const cell=this.cache.pop()??this.newGrass();
  const g=cell.geometry;
  const root=g.getAttribute('root') as THREE.InstancedBufferAttribute;
  const variant=g.getAttribute('variation') as THREE.InstancedBufferAttribute;
  let count=0;
  for(let k=0;k<820*(1-.67*stone);k++){
   const [x,z]=sample(),dx=(x-center.x)*1000,dz=(z-center.z)*1000;
   if(rand()>=local(x,z))continue;
   const bank=shore?this.river.near(x,z):undefined;
   if(bank&&bank.distance<bankWidth(bank.along,bank.side)+.83+3.13*rand())continue;
   const clump=Math.sin(381*x+845*z)*Math.sin(696*x-147*z)+.48*Math.sin(2534*z+485*x);
   if(clump<-.37&&rand()<.54)continue;
   const scale=(.156+.45*rand()+.07*clump)*(1-.36*tree);
   root.setXYZW(count,dx,(f.height(x,z)-center.y)*1000,dz,scale);
   variant.setXYZ(count++,rand()*6.283,clamp(.16+.8*rand()+.33*clump-.51*tree),.7+rand()*.47);
  }
  if(!count){this.cache.push(cell);return;}
  root.needsUpdate=variant.needsUpdate=true;
  g.instanceCount=count;
  const bounds=new THREE.Box3().makeEmpty(),v=new THREE.Vector3();
  for(let k=0;k<count;k++)bounds.expandByPoint(v.fromBufferAttribute(root,k));
  g.boundingSphere=bounds.expandByScalar(2).getBoundingSphere(new THREE.Sphere());
  patch.grass=cell;this.group.add(cell);
 }

 private rebuild(path:Clearing,cx:number,cz:number){
  const center=path.center,shade=this.soil,obstacles=this.meadow.obstacles;
  shade.reset(cx,cz);obstacles.clear();
  for(const o of this.meadow.fixed)obstacles.add(o);
  this.forest.begin();
  for(const m of this.stone)m.count=0;
  const color=new THREE.Color();
  // 固定按世界坐标优先布置树木，其次是大石，最后再提交同一组实例。来回走过格线时，
  // 不能让 Map 因插入次序改变而出现同一棵树时隐时现，或在角色脚下临时长出障碍。
  const tiles=Array.from(this.patches.values()).sort((a,b)=>a.i-b.i||a.j-b.j);
  for(const patch of tiles){
   for(const {kind,x,y,z,size,spin,tint} of patch.plants){
    const dist=Math.hypot(x*1000-cx,z*1000-cz);
    if(kind===2&&dist>38||dist>85)continue;
    if(kind<2){
     if(this.onPath(x,z,size*.64)||this.pastures.occupied(x,z,size*.54)||Math.hypot(x-center.x,z-center.z)<.0035)continue;
     if(!obstacles.place({x,z,r:size*.268,base:y-.0006,top:y+.011*size}))continue;
     shade.stamp(x,z,1.21*size,1,.72);
     shade.stamp(x,z,4.7*size,1,.35);
     shade.stamp(x-.003*size,z-.002*size,3.68*size,0,.88);
     shade.stamp(x,z,4.06*size,0,.67);
    }else shade.stamp(x,z,.69*size,1,.44);
    this.forest.add(kind,(x-center.x)*1000,(y-center.y)*1000,(z-center.z)*1000,size,spin,tint);
   }
  }
  for(const patch of tiles){
   for(const {kind,matrix,tint,obstacle,r,size} of patch.rocks){
    const m=this.stone[kind],e=matrix.elements;
    const x=center.x+.001*e[12],z=center.z+.001*e[14];
    const dx=x*1000-cx,dz=z*1000-cz;
    const limit=kind?55:34;
    if(dx*dx+dz*dz>limit*limit||m.count===m.instanceMatrix.count)continue;
    if(obstacle&&!obstacles.place(obstacle))continue;
    m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,color.setScalar(tint));
    if(r>.13){
     // 记录露出水面的石头及边沿，流动的泡沫只在真正有石块的地方打散。
     if(size>.09&&(this.river.near(x,z)?.distance??Infinity)<7)shade.stamp(x,z,r*1.24+.18,3,Math.min(.92,.24+size));
     shade.stamp(x,z,r*1.32,1,.76);
     shade.stamp(x-size*.00058,z-size*.00054,r*1.12,0,.84);
    }
   }
  }
  for(const m of this.stone){
   m.visible=m.count>0;
   if(!m.count)continue;
   m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;
   m.computeBoundingSphere();
  }
  // 河滩湿痕以真实河段的世界位置取样，不能随镜头移动。
  const points=this.river.nodes;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   if(Math.abs(a.x*1000-cx)>104||Math.abs(a.z*1000-cz)>104)continue;
   for(let step=0;step<32;step++){
    const t=step/32;
    shade.stamp(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.85*bankWidth(this.river.length[i-1]+32*t,1)+5.6,2,1);
   }
  }
  this.forest.upload();
 }
 show(path:Clearing,foot:THREE.Vector3,light:boolean){
  this.group.visible=true;
  const col=Math.floor(foot.x*1000/cellSize),row=Math.floor(foot.z*1000/cellSize);
  const radius=light?6:8;
  if(this.site!==path||this.col!==col||this.row!==row||this.powerSave!==light){
   this.pastures.update(path,foot,this.river);
   // 树冠的加载圈大于草叶的加载圈。玩家跨格时仅换入外沿的新格，回收出的显存供下一格复用。
   for(const [key,patch] of this.patches){
    const d=Math.max(Math.abs(patch.i-col),Math.abs(patch.j-row));
    if(this.site===path&&d<=radius&&!(d>5&&(patch.grass||patch.rocks.length)))continue;
    if(patch.grass){this.group.remove(patch.grass);this.cache.push(patch.grass);}
    this.patches.delete(key);
   }
   this.col=col;this.row=row;this.site=path;this.powerSave=light;
   this.group.position.copy(path.center);
   for(let i=col-radius;i<=col+radius;i++)for(let j=row-radius;j<=row+radius;j++){
    const key=cellId(i,j),d=Math.max(Math.abs(i-col),Math.abs(j-row));
    let patch=this.patches.get(key);
    if(!patch){
     patch={i,j,plants:grove(path.field,i,j,this.river),rocks:[]};
     this.patches.set(key,patch);
    }
    if(d<=5&&!patch.grass&&!patch.rocks.length)this.populate(patch,path);
   }
   this.rebuild(path,(col+.5)*10,(row+.5)*10);
  }
  const p=foot.clone().sub(path.center).multiplyScalar(1000);
  for(const patch of this.patches.values()){
   if(patch.grass)patch.grass.visible=patch.grass.geometry.boundingSphere!.distanceToPoint(p)<(light?21:39);
  }
 }
 dispose(){
  this.soil.map.dispose();this.forest.dispose();
  for(const m of this.stone){m.geometry.dispose();m.dispose();}
  for(const patch of this.patches.values())patch.grass?.geometry.dispose();
  for(const m of this.cache)m.geometry.dispose();
 }
}

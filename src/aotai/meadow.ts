import * as THREE from 'three';
import {Obstacles,type Obstacle} from './habitat.ts';
import {solidLayer,localIllumination,type LocalSun} from './lighting.ts';
import type {Course} from './course.ts';
import {Cover} from './cover.ts';
import {sunlight} from './sky.ts';
import type {SunUniforms} from './daylight.ts';
import type {Clearing} from './walk.ts';
import {clamp} from './relief.ts';
import {grazingSpot} from './grazing.ts';
import rockUrl from './materials/lichen_rock_diff_1k.jpg?url';
import rockNormalUrl from './materials/lichen_rock_nor_gl_1k.jpg?url';
import earthUrl from './materials/stony_dirt_path_diff_1k.jpg?url';
import earthNormalUrl from './materials/stony_dirt_path_nor_gl_1k.jpg?url';
import heathUrl from './materials/rocky_terrain_diff_1k.jpg?url';

export async function loadMaterials(){
 const loader=new THREE.TextureLoader();
 // 纹理为原始 sRGB 颜色或法线通道，沿用项目在着色器内计算显示色的约定，避免双重转换。
 const entries=await Promise.all([rockUrl,rockNormalUrl,earthUrl,earthNormalUrl,heathUrl].map(url=>loader.loadAsync(url)));
 for(const map of entries){
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 }
 return entries;
}

// 序列只为布置视觉道具和风云使用。确定性的种子保证转头、切换再返回时岩块和草丛不会跳动。
function sequence(seed:number){
 let state=seed;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}

function skyPattern(){
 const next=sequence(8213);
 const bytes=new Uint8Array(128*128);
 for(let i=0;i<bytes.length;i++)bytes[i]=next()*255;
 const texture=new THREE.DataTexture(bytes,128,128,THREE.RedFormat);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.magFilter=THREE.LinearFilter;
 texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;
 texture.needsUpdate=true;
 return texture;
}

// 远处一棵树只有几像素，把树冠朝阳的边缘、背光面和缝隙烘到一张可缩小过滤的灰度图。
// 这是模拟的林地材质，不是当地树木调查数据，不参与地形、落点和高度计算。
function forestLight(){
 const rand=sequence(19371),size=1024,data=new Uint8Array(size*size).fill(55);
 for(let i=0;i<11500;i++){
  const cx=rand()*size,cy=rand()*size,r=3+rand()*5.6;
  const light=.56+.44*rand();
  for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){
   const u=(x-cx)/r,v=(y-cy)/r,d=u*u+v*v;
   if(d>.76+.24*rand())continue;
   const value=(1-d)*.56+Math.max(0,u+v)*.29+.18*rand();
   data[(y&1023)*size+(x&1023)]=Math.min(255,33+305*light*value);
  }
 }
 const map=new THREE.DataTexture(data,size,size,THREE.RedFormat);
 map.wrapS=map.wrapT=THREE.RepeatWrapping;
 map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return map;
}
const width=768,height=width*2,pixels=width/48;

// 在平面上存储阳光遮挡、接触阴影、土壤外露三项。草叶和石块共用这张局部小图，
// 只在切换地点时更新，避免整座秦岭参与实时阴影贴图的第二次绘制。
class Shade {
 data=new Uint8Array(width*height*4);
 map=new THREE.DataTexture(this.data,width,height);
 constructor(){
  this.map.generateMipmaps=true;this.map.magFilter=THREE.LinearFilter;
  this.map.minFilter=THREE.LinearMipmapLinearFilter;
 }
 clear(path:Clearing){
  this.data.fill(255);
  for(let y=0;y<height;y++){
   const d=(y+.5)/pixels-24;
   const c=path.bend(d),r=.52+.085*Math.sin(d*1.7)+.076*Math.sin(d*.52);
   for(let x=0;x<width;x++){
    const dst=Math.abs((x+.5)/pixels-24-c);
    this.data[(y*width+x)*4+2]=path.ledge||path.valley?0:255*clamp(.49+(r-dst)*1.36);
   }
  }
  this.map.needsUpdate=true;
 }
 // 遮光从根部沿背光方向延伸，横向半径和纵向投影长度独立计算。
 stamp(side:number,d:number,r:number,dx:number,dz:number,opacity:number,channel:number){
  if(r<.026)return;
  const u=(side+24)*pixels,v=(d+24)*pixels;
  const sx=dx*pixels,sy=dz*pixels,rad=r*pixels;
  const x0=Math.max(0,Math.floor(u+Math.min(0,sx)-rad)),x1=Math.min(width,Math.ceil(u+Math.max(0,sx)+rad));
  const y0=Math.max(0,Math.floor(v+Math.min(0,sy)-rad)),y1=Math.min(height,Math.ceil(v+Math.max(0,sy)+rad));
  const denom=1/(sx*sx+sy*sy+.0001);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const a=x+.5-u,b=y+.5-v,t=clamp((a*sx+b*sy)*denom);
   const q=((a-sx*t)**2+(b-sy*t)**2)/(rad*rad*(1-.42*t));
   if(q>=1)continue;
   const k=(y*width+x)*4+channel;
   this.data[k]=Math.min(this.data[k],255*(1-opacity*clamp((1-q)*1.9)));
  }
 }
}

const localLight=`
uniform sampler2D occlusion;
uniform vec2 forward,origin;
uniform vec2 soilCenter;
uniform sampler2D soilMap;
uniform bool suit;
uniform float weather;
uniform float rain,snow;
${sunlight}
${localIllumination}
vec2 shadeAt(vec2 p){
 vec2 plane=vec2(dot(p,vec2(-forward.y,forward.x)),dot(p,forward));
 vec2 uv=plane/vec2(48.,96.)+vec2(.5,.25);
 vec2 vis=texture2D(occlusion,uv).rg;
 vec2 base=mix(vec2(1.),vis,smoothstep(.0,.09,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))));
 if(suit)return base;
 vec2 st=(origin+p*.001-soilCenter)/.096;
 vec2 local=texture2D(soilMap,st+.5).rg;
 return base*mix(local,vec2(1.),smoothstep(.38,.5,max(abs(st.x),abs(st.y))));
}`;

const rockVertex=`
varying vec3 p;
varying vec3 norm,worldRock;
varying float distanceToEye;
varying vec2 info;
uniform float nearDetail;
void main(){
 mat3 n=mat3(instanceMatrix);
 vec3 scaled=normal/vec3(dot(n[0],n[0]),dot(n[1],n[1]),dot(n[2],n[2]));
 norm=normalize(n*scaled);
 p=(instanceMatrix*vec4(position*nearDetail,1.)).xyz;
 worldRock=(modelMatrix*vec4(p,1.)).xyz;
 distanceToEye=length(worldRock-cameraPosition);
 info=vec2(instanceColor.r,(p.y-instanceMatrix[3].y)/length(n[1]));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const rockFragment=`
varying vec3 p;
varying float distanceToEye;
varying vec3 norm,worldRock;
varying vec2 info;
uniform sampler2D rockMap;
uniform sampler2D rockNormal;
${localLight}
void main(){
 vec3 n=normalize(norm),w=pow(abs(n),vec3(5.));
 w/=w.x+w.y+w.z;
 vec3 uv=p*.59;
 vec2 a=uv.zy,b=uv.xz,c=uv.xy;
 vec3 surface=texture2D(rockMap,a).rgb*w.x+texture2D(rockMap,b).rgb*w.y+texture2D(rockMap,c).rgb*w.z;
 vec2 sx=texture2D(rockNormal,a).xy-.5,sy=texture2D(rockNormal,b).xy-.5,sz=texture2D(rockNormal,c).xy-.5;
 vec3 detail=vec3(0.,sx.y,sx.x)*w.x+vec3(sy.x,0.,sy.y)*w.y+vec3(sz,0.)*w.z;
 vec2 vis=shadeAt(p.xz);
 float h=smoothstep(-.12,.66,info.y);
 float direct=max(0.,dot(normalize(n+detail*1.8),sun));
 float lit=mix(vis.x,1.,h);
 float shadow=shadeAtWorld(worldRock+n*.000052);
 float exposure=(.62+.28*n.y)*(.60+.40*h)*mix(vis.y,1.,h);
 vec3 skylight=vec3(.68,.78,.95)*exposure;
 vec3 sunlight=vec3(1.32,1.06,.72)*directTint()*sqrt(direct)*(.48+.52*lit)*(1.-weather*.84);
 surface=mix(surface,vec3(dot(surface,vec3(.30,.58,.12))),.56);
 vec3 color=(surface*1.26-.035)*info.x*(sunlight*shadow+skylight*(.74+.26*shadow));
 color+=vec3(.053,.073,.092);
 color*=1.-.21*rain;
 // 朝上的岩面更容易挂雪。保留苔斑与法线纹理，让雪沿粗糙岩缝断开，避免整片三角面同色。
 float grain=surface.g-.39;
 float frost=smoothstep(.35,1.02,n.y+grain*.96+dot(detail,sun)*.61-.16*(1.-h));
 vec3 ice=vec3(.728,.797,.867)*(.67+.18*lit+.18*direct+.17*grain);
 color=mix(color,ice,snow*frost*.92);
 gl_FragColor=vec4(groundLight(color,distanceToEye)+headlight(surface,worldRock),1.);
}`;

// 贴地仰望时镜头距前景可能不足半米。近处整簇草连同风摆平滑收伏，避免叶尖占满星空。
// 以草根到机位的实际距离控制两端过渡，草根位置与脚下的高程保持不变。
const grassVertex=`
attribute vec4 root;
attribute vec3 variation;
attribute vec2 pigment;
uniform float breeze;
uniform float stony;
uniform float reach;
uniform float nearDetail;
varying vec3 color;
${localLight}
void main(){
 float c=cos(variation.x),s=sin(variation.x);
 float range=length((modelMatrix*vec4(root.xyz,1.)).xyz-cameraPosition)*1000.;
 float size=nearDetail*smoothstep(.55,1.62,range)*(1.-smoothstep(.70*reach,reach,range));
 vec3 p=position*root.w*size;
 p.xz=mat2(c,s,-s,c)*p.xz;
 float exposure=clamp(position.y,0.,1.);
 float gust=sin(breeze*1.55+root.x*.87+root.z*.42)+.45*sin(breeze*3.8+root.z*1.1+root.x);
 p.xz-=vec2(.17,.082)*position.y*position.y*root.w*size*(.65+gust*.62);
 p+=root.xyz;
 vec2 light=shadeAt(root.xz);
 float amber=clamp(variation.y+.27*pigment.y,0.,1.);
 vec3 dark=mix(vec3(.095,.119,.056),vec3(.25,.145,.052),amber);
 vec3 top=mix(vec3(.52,.54,.22),vec3(1.,.764,.416),amber);
 vec3 leaf=mix(dark,top,pow(exposure,.78));
 vec3 worldGrass=(modelMatrix*vec4(p,1.)).xyz;
 float shadow=shadeAtWorld(worldGrass);
 float lit=light.x*shadow*(1.-weather*.65)*solar.y;
 vec3 warm=mix(vec3(.65,.77,.89),vec3(1.23,1.08,.87),lit);
 float shine=max(0.,dot(normalize((modelMatrix*vec4(p,1.)).xyz-cameraPosition),sun));
 color=leaf*warm*(.78+.27*pigment.x)*variation.z*mix(light.y,1.,exposure);
 color+=vec3(.36,.235,.11)*pow(shine,6.)*exposure*lit;
 color*=vec3(1.)-rain*vec3(.17,.09,.045);
 color=mix(color,vec3(.7,.76,.83)*(.73+.32*variation.z),snow*(.24+.66*exposure));
 color=groundLight(color*(.71+.29*shadow),length(worldGrass-cameraPosition))+headlight(leaf,worldGrass);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const grassFragment=`
varying vec3 color;
void main(){ gl_FragColor=vec4(color,1.); }`;

// 每一簇由弯曲的双面草叶和少量穗组成。叶尖沿同一阵风摆动，根部贴住真实三角面。
function tuft(seed:number,blades:number){
 const rand=sequence(seed),positions:number[]=[],pigment:number[]=[],indices:number[]=[];
 const add=(x:number,y:number,z:number,b:number,t:number)=>{
  positions.push(x,y,z);pigment.push(b,t);
 };
 for(let i=0;i<blades;i++){
  const a=rand()*Math.PI*2,x=Math.cos(a),z=Math.sin(a),r=rand()*.24;
  const spike=i===0&&blades>5;
  const h=spike?1.06+rand()*.21:.38+rand()*.63;
  const w=spike?.009:.012+rand()*.023,curve=spike?.14:.19+rand()*.63;
  const start=positions.length/3,b=rand(),tone=rand()-.35;
  for(const [t,width] of [[0,w],[.53,w*.84],[1,.0007]]){
   const d=r+curve*t*t;
   for(const dir of [-1,1])add(x*d+z*dir*width,h*t-.09,z*d-x*dir*width,b,tone);
  }
  for(let l=0;l<4;l++)indices.push(start+l,start+l+1,start+l+2);
  if(spike){
   const k=positions.length/3,top=r+curve;
   for(const [t,v] of [[.8,.006],[.92,.017],[1.07,.001]]){
    const d=top*(t*t);
    for(const dir of [-1,1])add(x*d+z*dir*v,h*t-.09,z*d-x*dir*v,b+.5,1);
   }
   for(let j=0;j<4;j++)indices.push(k+j,k+j+1,k+j+2);
  }
 }
 const g=new THREE.InstancedBufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('pigment',new THREE.Float32BufferAttribute(pigment,2));
 g.setIndex(indices);return g;
}

function slab(kind:number){
 const g=new THREE.IcosahedronGeometry(1,kind===0?0:1),p=g.attributes.position;
 const rand=sequence(874+kind);
 const cut=.41+rand()*.32,steep=rand()*.62-.31;
 // 岩块采用几组裂面和切角。只在原地面上摆放独立小物体，不改造 DEM。
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const notch=Math.sin(7*x+9*z+kind)*.078;
  x=Math.max(-.78+y*.07-z*.3,Math.min(x,.72+y*.18+z*.11));
  z=Math.min(.71-.12*y+steep*x,Math.max(z,-.81+x*.2));
  y=Math.min(y,cut+steep*z+x*.14);
  p.setXYZ(i,x+notch*.6,y+notch,z-.12*y);
 }
 g.computeVertexNormals();return g;
}

export class Meadow {
 readonly group=new THREE.Group();
 readonly obstacles=new Obstacles();
 readonly fixed:Obstacle[]=[];
 readonly cover:Cover;
 private readonly shade=new Shade();
 private readonly clouds=skyPattern();
 readonly uniforms;
 private rock:THREE.ShaderMaterial;
 private grass:THREE.ShaderMaterial;
 private path?:Clearing;
 private grassCells:THREE.Mesh[]=[];
 private textures:THREE.Texture[];
 constructor(textures:THREE.Texture[],day:SunUniforms,river:Course,lighting:LocalSun){
  this.textures=textures;
  const [rockMap,rockNormal,earthMap,earthNormal,heathMap]=textures;
  this.uniforms={
   ...day,...lighting.uniforms,rockMap:{value:rockMap},rockNormal:{value:rockNormal},earthMap:{value:earthMap},
   earthNormal:{value:earthNormal},heathMap:{value:heathMap},occlusion:{value:this.shade.map},
   origin:{value:new THREE.Vector2()},forward:{value:new THREE.Vector2()},
   soilCenter:{value:new THREE.Vector2()},soilMap:{value:null as THREE.Texture|null},
   feet:{value:new THREE.Vector3()},heading:{value:new THREE.Vector2()},
   stride:{value:0},reach:{value:34},skyPattern:{value:this.clouds},breeze:{value:0},stony:{value:0},weather:{value:0},walking:{value:true},
   rain:{value:0},snow:{value:0},fogBank:{value:0},
   herdShadow:{value:Array.from({length:3},()=>new THREE.Vector4())},
   suit:{value:false},nearDetail:{value:1},forestMap:{value:forestLight()}
  };
  this.rock=new THREE.ShaderMaterial({uniforms:this.uniforms,vertexShader:rockVertex,fragmentShader:rockFragment});
  this.grass=new THREE.ShaderMaterial({uniforms:this.uniforms,vertexShader:grassVertex,fragmentShader:grassFragment,side:THREE.DoubleSide});
  this.group.scale.setScalar(.001);
  this.cover=new Cover(this,river,this.rock,this.grass,slab,tuft);
  this.uniforms.soilCenter.value=this.cover.soil.center;
  this.uniforms.soilMap.value=this.cover.soil.map;
 }

 show(path:Clearing,seconds:number,eye:THREE.Vector3,light:boolean,detail=1){
  this.uniforms.breeze.value=seconds;
  this.uniforms.suit.value=path.ledge;
  this.uniforms.nearDetail.value=detail;
  this.group.visible=this.uniforms.walking.value=true;
  this.uniforms.stony.value=path.place.stone;
  // 云端重飞无需生成脚边的石块。没有近景时关掉对应阴影，避免沿用前一次着陆的遮蔽。
  if(path.ledge)this.cover.group.visible=false;
  if(path.ledge&&eye.distanceToSquared(path.center)>.012){
   this.group.visible=false;this.uniforms.nearDetail.value=0;return;
  }
  if(this.path!==path)this.prepare(path);
  if(!path.ledge)this.cover.show(path,eye,light);
  // 同一块近景在可见半径前已渐隐到地面，按包围球剔除不会在边缘突然出现草丛。
  const reach=this.uniforms.reach.value=light?17:33;
  const localEye=eye.clone().sub(path.center).multiplyScalar(1000);
  for(const cell of this.grassCells)cell.visible=cell.geometry.boundingSphere!.distanceToPoint(localEye)<reach;
 }

 blocksSun(eye:THREE.Vector3,sun:THREE.Vector3){
  if(!this.group.visible)return false;
  // 沿日轮下半部检查实例化的岩石。草丛的位移在着色器里计算，不能用草叶原始顶点来判遮挡。
  const dir=sun.clone();dir.y-=.006;
  const ray=new THREE.Raycaster(eye,dir.normalize(),0,.105);
  return this.group.children.some(mesh=>mesh instanceof THREE.InstancedMesh&&ray.intersectObject(mesh,false).length>0);
 }

 private prepare(path:Clearing){
  this.clear();
  this.path=path;
  this.group.position.copy(path.center);
  this.uniforms.forward.value.set(path.x,path.z);
  this.uniforms.origin.value.set(path.center.x,path.center.z);
  this.obstacles.clear();this.fixed.length=0;this.cover.invalidate();
  this.shade.clear(path);
  if(!path.valley)this.populate(path);
 }

 private populate(path:Clearing){
  const rand=sequence(65979+path.index),stone=path.place.stone;
  const rockSets=Array.from({length:5},()=>[] as THREE.Matrix4[]);
  const ob=new THREE.Object3D();
  const local=(d:number,s:number)=>path.ground(d,s).sub(path.center).multiplyScalar(1000);
  const across=-path.z*.695+path.x*.719,along=path.x*.695+path.z*.719;
  // 给身侧保留净空。较大块体向坡面以下嵌入一部分，避免根部在倾斜三角面悬空。
  const rock=(d:number,s:number,r:number,scale:number)=>{
   // 飞行允许任意转向，落点未固定。近地块只布置低矮碎石，避免任意转向时眼位落入石块。
   if(path.landing&&r>.27)return;
   const gap=path.ledge?Math.hypot(s,d):Math.abs(s-path.bend(d));
   if(r>.095&&gap<.48+r*1.65)return;
   const sizeY=r*scale;
   ob.position.copy(local(d,s));ob.position.y+=sizeY*(.02+rand()*.24);
   ob.rotation.set((rand()-.5)*.56,rand()*6,(rand()-.5)*.6);
   ob.scale.set(r,sizeY,r*(.52+rand()*.56));ob.updateMatrix();
   // 只让大石避开觅食范围，保留原有的随机序列与地表，防止动物在迈步时穿过巨石。
   const kind=r<.22?0:1+Math.floor(rand()*4);
   if(sizeY>.14&&grazingSpot(path,d,s,r))return;
   if(!path.ledge&&sizeY>.56&&r>.33){
    const {x,y,z}=ob.position;
    const collision={x:path.center.x+.001*x,z:path.center.z+.001*z,r:r*.71,
     base:path.center.y+.001*(y-sizeY),top:path.center.y+.001*(y+.72*sizeY)};
    if(!this.obstacles.place(collision))return;
    this.fixed.push(collision);
   }
   rockSets[kind].push(ob.matrix.clone());
   if(r>.027){
    this.shade.stamp(s,d,r*1.37+.018,0,0,.64,1);
    this.shade.stamp(s,d,r*.91,-across*sizeY*2.08,-along*sizeY*2.08,.84,0);
   }
  };
  for(let i=0;i<170+stone*500;i++){
   const d=rand()*98-24,s=(rand()-.5)*56;
   const size=(.21+1.42*rand()**2)*(.67+stone*.69);
   rock(d,s,size,.6+rand()*.98);
   for(let j=0;j<7;j++)rock(d+(rand()-.5)*size*3.7,s+(rand()-.5)*size*4.2,size*(.14+.6*rand()),.4+rand());
  }
  for(let i=0;i<2700+stone*3400;i++){
   const d=rand()*72-12,s=path.bend(d)+(rand()-.5)*12;
   rock(d,s,(.023+.33*rand()**3)*(.69+.67*stone),.46+rand()*.65);
  }
  for(let i=0;i<3200;i++){
   const d=rand()*64-8;
   rock(d,path.bend(d)+(rand()-.5)*2,.009+.052*rand()**3,.33+rand()*.6);
  }
  for(const [kind,items] of rockSets.entries()){
   const mesh=new THREE.InstancedMesh(slab(kind),this.rock,items.length);
   const tint=new THREE.Color();
   items.forEach((m,i)=>{
    mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.setScalar(.65+.61*rand()));
   });
   mesh.layers.enable(solidLayer);this.group.add(mesh);
  }
  // 近处草叶密，远处成片。按地面区段批量剔除，转头时不重新散布或分配几何体。
  for(let row=-3;row<=8;row++)for(let col=-4;col<4;col++){
   const roots:number[]=[],variants:number[]=[];
   const band=col<0?-col-1:col;
   const density=(1-stone*.87)*[1850,478,275,175][band];
   for(let i=0;i<density;i++){
    const d=(row+rand())*8,s=(col+rand())*8;
    const gap=path.ledge?Math.hypot(s,d):Math.abs(s-path.bend(d));
    if(gap<.32+.09*Math.sin(d*1.7)+rand()*.32)continue;
    const patch=Math.sin(.83*d+s*.66)*Math.cos(s*.75-d*.29)+.55*Math.sin(d*2.7-s);
    if(patch<-.45&&rand()<.65)continue;
    const p=local(d,s);
    const h=(.145+.31*rand()+.093*patch)*(.90+.043*Math.abs(s))*(path.index===2?1.34:1);
    const tone=clamp(.39+patch*.25+.33*Math.sin(s*.34+d*.49)+rand()*.36-(path.index===2?.4:0));
    roots.push(p.x,p.y,p.z,h);
    variants.push(rand()*6.28,tone,.71+.42*rand());
    this.shade.stamp(s,d,h*.61,0,0,.33,1);
    this.shade.stamp(s,d,h*.38,-across*h*1.47,-along*h*1.47,.48,0);
   }
   const g=tuft(row*13+col+172,[11,7,5,4][band]);
   g.setAttribute('root',new THREE.InstancedBufferAttribute(new Float32Array(roots),4));
   g.setAttribute('variation',new THREE.InstancedBufferAttribute(new Float32Array(variants),3));
   g.instanceCount=roots.length/4;
   const bounds=new THREE.Box3().setFromBufferAttribute(g.getAttribute('root') as THREE.BufferAttribute);
   g.boundingSphere=bounds.expandByScalar(2).getBoundingSphere(new THREE.Sphere());
   const cell=new THREE.Mesh(g,this.grass);
   this.grassCells.push(cell);this.group.add(cell);
  }
 }

 hide(){this.cover.group.visible=this.group.visible=this.uniforms.walking.value=false;}
 private clear(){
  for(const mesh of this.group.children){
   if(mesh instanceof THREE.Mesh)mesh.geometry.dispose();
   if(mesh instanceof THREE.InstancedMesh)mesh.dispose();
  }
  this.group.clear();this.grassCells.length=0;
 }
 dispose(){
  this.clear();this.cover.dispose();this.rock.dispose();this.grass.dispose();this.shade.map.dispose();this.clouds.dispose();
  this.uniforms.forestMap.value.dispose();
  this.textures.forEach(t=>t.dispose());
 }
}

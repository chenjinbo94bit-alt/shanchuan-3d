import * as THREE from 'three';
import type {Course} from './course.ts';
import type {SunUniforms} from './daylight.ts';
import {sunlight} from './sky.ts';
import {cell,clamp,mix,type Relief} from './relief.ts';

// 保留最远可见距离之外的平移余量和影长。相机移动 72 米才重建，交叠区使用同一组样本。
const radius=16,perCell=31,capacity=4*radius*radius*perCell;
const reach=.372,margin=.072,limit=reach+margin+.035;

// 中景保留中央枝干和交错的针叶轮廓。每根枝条只占两个三角形，纹理与林下近景共用，
// 斜向看上去仍有林隙。树根略向下埋，实际根部采样点始终取自地形三角面。
function fir(){
 const verts:number[]=[],uv:number[]=[];
 const quad=(a:number[],b:number[],c:number[],d:number[],leaf:boolean)=>{
  verts.push(...a,...b,...c,...b,...d,...c);
  if(leaf)uv.push(.002,.002,.498,.002,.002,.498,.498,.002,.498,.498,.002,.498);
  else for(let j=0;j<6;j++)uv.push(-1,-1);
 };
 const tau=2*Math.PI;
 for(let i=0;i<5;i++){
  const at=(k:number,r:number,y:number)=>[r*Math.cos(k*tau/5),y,r*Math.sin(k*tau/5)];
  quad(at(i,.021,-.08),at(i+1,.021,-.08),at(i,.008,.91),at(i+1,.008,.91),false);
 }
 for(let layer=0;layer<8;layer++)for(let k=0;k<7;k++){
  const theta=k*tau/7+layer*2.36+.144*Math.sin(k*11+layer);
  const t=layer/7,c=Math.cos(theta),s=Math.sin(theta);
  const y=.22+.67*t+.034*Math.cos(k*10+layer*5);
  const reach=(.303-.243*t)*(.91+.135*Math.sin(theta*6.7));
  const lift=-.105+.229*t+.073*Math.sin(k+layer*7);
  const width=.124-.072*t,twist=.083*Math.sin(theta*4.7);
  const p=(side:number,u:number)=>{
   const r=reach*u,w=side*width;
   return [r*c-w*s,y+lift*u+w*twist/width,r*s+w*c];
  };
  quad(p(-1,0),p(1,0),p(-1,1),p(1,1),true);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();
 return g;
}

function batch(shape:THREE.BufferGeometry,trees:boolean,pattern:THREE.Texture,day?:SunUniforms,atlas=pattern){
 const geometry=new THREE.InstancedBufferGeometry();
 geometry.setAttribute('position',shape.getAttribute('position'));
 geometry.setAttribute('normal',shape.getAttribute('normal'));
 geometry.setAttribute('uv',shape.getAttribute('uv'));
 const root=new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(THREE.DynamicDrawUsage);
 const tint=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute('root',root);geometry.setAttribute('tint',tint);
 const material=new THREE.ShaderMaterial({
  uniforms:{...day,trees:{value:trees},reach:{value:reach},pattern:{value:pattern},atlas:{value:atlas}},side:THREE.DoubleSide,
  vertexShader:`
   ${sunlight}
   attribute vec4 root;
   attribute vec3 tint;
   varying vec3 tone;
   varying vec3 local;
   varying vec2 uvLeaf,twig;
   uniform bool trees;
   uniform float reach;
   void main(){
    float d=length(root.xyz-cameraPosition);
    // 远处逐渐溶入林冠材质。最近处留出落地和转身空间，由草叶与小块岩石接管。
    float size=root.w*(1.-smoothstep(.57*reach,reach,d))*smoothstep(.024,.078,d);
    float s=sin(tint.z),c=cos(tint.z);
    mat2 turn=mat2(c,s,-s,c);
    vec3 p=position,n=normal;
    p.xz=turn*p.xz;
    n.xz=turn*n.xz;
    float h=max(0.,position.y);
    if(!trees)p*=vec3(1.,.62,.74);
    else p.xz*=.86+.44*abs(c);
    local=position;twig=uv;
    uvLeaf=vec2(p.x-.57*p.z,p.y+.41*p.z)+tint.z;
    float cosine=max(0.,dot(n,sun));
    float sky=(.43+.68*tint.y)*(.75+.25*max(0.,n.y));
    float beam=(.16+cosine)*(.41+.48*tint.y);
    vec3 rock=mix(vec3(.197,.205,.21),vec3(.644,.582,.51),.5+.39*c);
    vec3 bark=mix(vec3(.083,.153,.098),vec3(.354,.409,.188),.50+.36*s);
    if(trees)bark=mix(bark,vec3(.41,.36,.174),smoothstep(.56,.92,c)*.66);
    vec3 base=trees?(uv.x<0.?vec3(.182,.136,.096):bark*(.55+1.13*h)):rock*(.55+.63*h);
    tone=base*(vec3(.52,.68,.87)*sky+vec3(1.25,.97,.58)*directTint()*beam);
    tone+=vec3(.024,.043,.062)*(.62+.42*h);
    tone=skylit(mix(tone,vec3(.37,.51,.64),.11*smoothstep(.05,.42,d)));
    gl_Position=projectionMatrix*viewMatrix*vec4(root.xyz+p*size,1.);
   }`,
  fragmentShader:`
   varying vec3 tone;
   varying vec3 local;
   varying vec2 uvLeaf,twig;
   uniform bool trees;
   uniform sampler2D pattern,atlas;
   void main(){
    float branch=texture2D(pattern,uvLeaf*.162,-.58).r*.64+texture2D(pattern,uvLeaf*.481,-.58).r*.36;
    if(trees&&twig.x>0.){
     vec4 tex=texture2D(atlas,twig,-.96);
     if(tex.a<.27)discard;
     branch=.41*branch+.59*tex.r;
    }
    gl_FragColor=vec4(tone*(1.+(branch-.50)*(trees?1.48:.73)),1.);
   }`
 });
 const mesh=new THREE.Mesh(geometry,material);
 mesh.frustumCulled=false;
 let count=0;
 return {
  mesh,
  add(x:number,y:number,z:number,size:number,light:number,sky:number,angle:number){
   root.setXYZW(count,x,y,z,size);tint.setXYZ(count,light,sky,angle);count++;
  },
  upload(){
   geometry.instanceCount=count;
   mesh.visible=count>0;
   root.needsUpdate=tint.needsUpdate=true;
   count=0;
  },
  dispose(){geometry.dispose();material.dispose();}
 };
}

export class Hillside {
 readonly group=new THREE.Group();
 readonly center=new THREE.Vector2();
 private readonly shade=new Uint8Array(1024*1024);
 readonly shadows=new THREE.DataTexture(this.shade,1024,1024,THREE.RedFormat);
 private readonly trees;
 private readonly rocks;
 private readonly previous=new THREE.Vector3(Infinity,0,0);
 private populated=false;
 private river?:Course;
 constructor(pattern:THREE.Texture,day?:SunUniforms,atlas=pattern){
  this.trees=batch(fir(),true,pattern,day,atlas);
  this.rocks=batch(new THREE.IcosahedronGeometry(1),false,pattern,day);
  this.group.add(this.trees.mesh,this.rocks.mesh);
  this.shadows.magFilter=THREE.LinearFilter;
  this.shadows.minFilter=THREE.LinearMipmapLinearFilter;
  this.shadows.generateMipmaps=true;
 }

 // 每格轮换时在世界平面烘一次树根遮蔽和向西北的投影。坡面向阴影一侧抬高时缩短投影。
 // 这张图只改变漫反射，不改高度；纹理每像素一米，摄像机跨格也与世界整数米对齐。
 private stamp(x:number,z:number,size:number,run:number,light:number){
  const cx=Math.round((x-this.center.x)*1000)+512,cz=Math.round((z-this.center.y)*1000)+512;
  if(cx<32||cx>992||cz<32||cz>992)return;
  const r=Math.max(1.22,size*285);
  const span=run*size*1000;
  for(let k=0;k<=span;k+=r*1.28){
   const u=cx-k*.695,v=cz-k*.719;
   const radius=r*(1.44-.61*k/span);
   const strength=k===0?.56:.24+.44*light;
   for(let j=Math.ceil(v-radius);j<=v+radius;j++)for(let i=Math.ceil(u-radius);i<=u+radius;i++){
    const d=((i-u)**2+(j-v)**2)/(radius*radius);
    if(d>=1)continue;
    const p=j*1024+i;
    this.shade[p]=Math.min(this.shade[p],255*(1-strength*(1-d)));
   }
  }
 }
 show(field:Relief,eye:THREE.Vector3,clearance:number,light:boolean,river?:Course){
  this.group.visible=!light&&clearance<1200;
  if(!this.group.visible)return;
  if(this.river===river&&eye.distanceToSquared(this.previous)<margin*margin){
   this.group.visible=this.populated;return;
  }
  this.river=river;
  this.previous.copy(eye);
  const {x,z,slope,sunlight,sky}=field;
  const a=cell(x,eye.x),b=cell(z,eye.z);
  this.center.set(Math.round(eye.x*1000)*.001,Math.round(eye.z*1000)*.001);
  this.populated=false;
  this.shade.fill(255);
  // 每格的种子来自全局行列号，往返同一山坡时不会换位置。坡度与海拔只作为视觉分区，
  // 物理积分始终使用原始 DEM。这些实例不代表当地植被调查或实际障碍物。
  for(let j=Math.max(0,b-radius);j<Math.min(z.length-1,b+radius);j++){
   const south=Math.max(0,z[j]-eye.z,eye.z-z[j+1]);
   for(let i=Math.max(0,a-radius);i<Math.min(x.length-1,a+radius);i++){
    const index=i+j*x.length;
    // 先以网格包围盒排除高空看不到的细节。垂直距离也参与裁剪，避免横向经过高山时过早分配实例。
    const east=Math.max(0,x[i]-eye.x,eye.x-x[i+1]);
    const above=Math.max(0,eye.y-Math.max(field.meters[index],field.meters[index+1],
     field.meters[index+x.length],field.meters[index+x.length+1])*.001);
    if(east*east+south*south+above*above>limit*limit)continue;
    this.populated=true;
    const dx=(field.meters[index+1]-field.meters[index])*.001/(x[i+1]-x[i]);
    const dz=(field.meters[index+x.length]-field.meters[index])*.001/(z[j+1]-z[j]);
    const run=1/clamp(.268-.695*dx-.719*dz,.38,1.25);
    let state=Math.imul(index,0x9e3779b1);
    const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    const density=.23+.77*rand();
    for(let k=0;k<perCell;k++){
     const u=rand(),v=rand(),h=field.surface(i,j,u,v);
     const vertex=index+Math.round(u)+x.length*Math.round(v);
     const grade=slope[vertex]/255;
     const canopy=clamp((3.21-h)*4.2)*clamp((.79-grade)*4);
     const tree=rand()<canopy*density;
     const size=tree?(.0043+rand()*.0088)*(.53+.47*canopy):.00024+.00132*rand()**3;
     if(!tree&&rand()>.065+density*(.31+.66*grade))continue;
     const type=tree?this.trees:this.rocks,px=mix(x[i],x[i+1],u),pz=mix(z[j],z[j+1],v);
     const sun=sunlight[vertex]/255;
     const spin=rand()*6.283;
     // 谷底仅在徒步时绘制水面，远景同样要为水道留出空间。过滤不消耗额外随机数。
     if(tree&&river&&(river.near(px,pz)?.distance??Infinity)<10)continue;
     type.add(px,h,pz,size,sun,sky[vertex]/255,spin);
     if(tree||size>.00076)this.stamp(px,pz,size,run,sun);
    }
   }
  }
  this.group.visible=this.populated;
  if(this.populated){
   this.trees.upload();this.rocks.upload();this.shadows.needsUpdate=true;
  }
 }
 dispose(){this.trees.dispose();this.rocks.dispose();this.shadows.dispose();}
}

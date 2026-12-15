import * as THREE from 'three';
import {footSurface} from './alpine.ts';
import {skyWeather} from './sky.ts';
import {aerialSurface} from './aerial.ts';
import type {Hillside} from './hillside.ts';
import {cell,type Relief} from './relief.ts';

const blockSize=64;

// 每个分块复用四份三角索引。粗网格的四条外边保留逐点索引，邻块独立换档时无需裙边，也不会在山脊上露出天空。
export function triangles(step:number){
 const b=blockSize,to=(x:number,y:number)=>y*(b+1)+x;
 const indices:number[]=[];
 for(let y=0;y<b;y+=step)for(let x=0;x<b;x+=step){
  const l=x,r=x+step,t=y,d=y+step;
  if(step===1||(l!==0&&r!==b&&t!==0&&d!==b)){
   indices.push(to(l,t),to(l,d),to(r,t),to(l,d),to(r,d),to(r,t));
   continue;
  }
  const mid=to(x+step/2,y+step/2);
  const edge=(ax:number,ay:number,bx:number,by:number,dense:boolean)=>{
   const n=dense?step:1;
   let last=to(ax,ay);
   for(let j=1;j<=n;j++){
    const next=to(ax+(bx-ax)*j/n,ay+(by-ay)*j/n);
    indices.push(mid,last,next);last=next;
   }
  };
  edge(l,t,l,d,l===0);
  edge(l,d,r,d,d===b);
  edge(r,d,r,t,r===b);
  edge(r,t,l,t,t===0);
 }
 return new THREE.Uint16BufferAttribute(indices,1);
}

// 全景的剖面与图层保留原有固定晕渲。昼夜只驱动第一人称徒步和翼装场景。
const atmosphere=`
const vec3 atlasSun=vec3(.6710,.25882,.69484);
vec3 horizon(vec3 d){
 float warm=clamp(.47+.54*dot(d,atlasSun),0.,1.);
 return mix(vec3(.642,.784,.854),vec3(1.,.766,.501),warm*warm);
}
vec3 air(vec3 d){
 float y=max(d.y,0.);
 float s=max(dot(d,atlasSun),.0);
 vec3 col=mix(horizon(d),vec3(.282,.527,.643),1.-exp(-5.6*y));
 col=mix(col,vec3(.102,.278,.425),smoothstep(.12,.86,y));
 col+=vec3(1.,.66,.32)*(.34*pow(s,19.)+.21*pow(s,680.));
 return mix(col,vec3(1.,.992,.89),smoothstep(.99991,.999957,s));
}
`;

export function skyMesh(camera:THREE.PerspectiveCamera){
 const shader=new THREE.ShaderMaterial({
  uniforms:{world:{value:camera.matrixWorld},inverseClip:{value:camera.projectionMatrixInverse}},
  depthTest:false,depthWrite:false,
  vertexShader:`
  uniform mat4 world,inverseClip;
  varying vec3 ray;
  void main(){
   gl_Position=vec4(position.xy,1.,1.);
   ray=mat3(world)*(inverseClip*gl_Position).xyz;
  }`,
  fragmentShader:`varying vec3 ray;uniform bool walking;${atmosphere}
  ${skyWeather}
  void main(){
   vec3 d=normalize(ray);
   gl_FragColor=vec4(walking?weatherSky(d):air(d),1.);
  }`
 });
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),shader);
 quad.frustumCulled=false;quad.renderOrder=-10;
 return quad;
}

// RG 存原始网格的坡向，BA 存同一区域等距重采样的高程高低字节。后者只供沿太阳方位查遮挡。
// 预先按两轴拆出查表位置，避免在两百多万个像素上反复二分。几何和碰撞依然直接读取原网格。
function axisSamples(axis:Float32Array){
 const span=axis.at(-1)!-axis[0];
 return Array.from(axis,(_,k)=>{
  const p=axis[0]+span*k/(axis.length-1);
  const i=cell(axis,p);
  return {i,f:(p-axis[i])/(axis[i+1]-axis[i])};
 });
}

function reliefShader(r:Relief){
 const w=r.x.length,h=r.z.length,data=new Uint8Array(w*h*4);
 const aspects=new Uint8Array(w*h*4),xs=axisSamples(r.x),zs=axisSamples(r.z);
 const dx=(w-1)/(r.x[w-1]-r.x[0])/w,dz=(h-1)/(r.z[h-1]-r.z[0])/h;
 const grid=new THREE.Vector4(dx,dz,.5/w-r.x[0]*dx,.5/h-r.z[0]*dz);
 for(let i=0;i<w*h;i++){
  data[i*4]=r.sunlight[i];data[i*4+1]=r.sky[i];data[i*4+2]=r.slope[i];
  // 曲率来自同一份 DEM。用两档邻域的凸凹变化加深刃脊和冲沟的明暗，完全不改动顶点高度。
  const m=r.meters;
  // 坡向从高程的米制差分取得。外围网格间距不同，不能假设每段都是主脊的 31.7 米。
  // 存单位法线的两个水平分量，片元阶段补出正的竖直分量，避免远景换档时阴影跟着跳动。
  const x=i%w,z=(i/w)|0;
  const height=Math.round(r.surface(xs[x].i,zs[z].i,xs[x].f,zs[z].f)*1000);
  aspects[4*i+2]=height>>>8;aspects[4*i+3]=height&255;
  if(x>0&&x<w-1&&z>0&&z<h-1){
   const east=(m[i-1]-m[i+1])*.001/(r.x[x+1]-r.x[x-1]);
   const south=(m[i-w]-m[i+w])*.001/(r.z[z+1]-r.z[z-1]);
   const inv=127/Math.sqrt(1+east*east+south*south);
   aspects[i*4]=Math.round(128+inv*east);
   aspects[i*4+1]=Math.round(128+inv*south);
  }else aspects[i*4]=aspects[i*4+1]=128;
  if(i%w>=3&&i%w<w-3&&i>=3*w&&i<w*(h-3)){
   const lap=(j:number)=>m[i]-(m[i-j]+m[i+j]+m[i-w*j]+m[i+w*j])*.25;
   data[i*4+3]=Math.max(0,Math.min(255,128+lap(1)*23+lap(3)*4.5));
  }else data[i*4+3]=128;
 }
 // 纹理只存来自真实坡面、地平遮蔽和坡度的光照量。使用多级缩小过滤，远景少画三角形时仍能保留细小支脊。
 const lightMap=new THREE.DataTexture(data,w,h);
 const normals=new THREE.DataTexture(aspects,w,h);
 for(const map of [lightMap,normals]){
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
 }
 return new THREE.ShaderMaterial({
  uniforms:{illumination:{value:lightMap},aspects:{value:normals},heightGrid:{value:grid},mapBlend:{value:0},
   localShadows:{value:null},shadowCenter:{value:new THREE.Vector2()},showTrees:{value:false}},
  vertexShader:`
  varying vec2 st;
  varying vec3 xyz;
  varying float height,exposed;
  uniform bool walking;
  uniform sampler2D aspects;
  uniform vec3 sun;
  uniform vec4 heightGrid;
  // 在真实山脊上沿日照射线逐步放大步长，估计远山投影。按顶点求解，避免每个像素都步进。
  // 地形图边界外没有数据，不重复最外缘的高程充当远山。低角度太阳采用软边过渡。
  float ridgeLight(vec3 p){
   if(!walking||sun.y<-.04||sun.y>.71)return 1.;
   vec2 axis=normalize(sun.xz);
   float inclination=sun.y/length(sun.xz);
   float shade=-1.,range=.094;
   for(int k=0;k<14;k++){
    vec2 q=(p.xz+axis*range)*heightGrid.xy+heightGrid.zw;
    if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))break;
    float h=dot(textureLod(aspects,q,0.).ba,vec2(65.28,.255));
    shade=max(shade,(h-p.y-.011)/range);
    range*=1.565;
   }
   return mix(smoothstep(shade-.047,shade+.054,inclination),1.,smoothstep(.56,.71,sun.y));
  }
  void main(){
   exposed=ridgeLight(position);
   st=uv;xyz=(modelMatrix*vec4(position,1.)).xyz;height=position.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.);
  }`,
  fragmentShader:`
  varying vec2 st;
  varying vec3 xyz;
  varying float height,exposed;
  uniform sampler2D illumination;
  uniform float mapBlend;
  uniform bool walking;
  ${atmosphere}
  ${footSurface}
  ${aerialSurface}
  // 小尺度的颜料颗粒沿用高程曲率纹理，采用不同的纸面比例，仅调节漫反射颜色。
  // 不改变真实顶点、地形法线、阴影边界、取样或拾取，放大后也不增加伪造的地物。
  float ink(vec2 a){
   vec2 q=.5+(abs(fract(a)*2.-1.)-.5)*vec2(.55,.49);
   return texture2D(illumination,q,-.65).a-.5;
  }
  void main(){
   vec4 field=texture2D(illumination,st);
   vec4 broad=texture2D(illumination,st,2.);
   vec3 diff=xyz-cameraPosition;
   vec3 dir=normalize(diff);
   float dist=length(diff);
   float slope=field.b;
   float relief=(field.a-.5)*.62;
   float ao=clamp(field.g+(field.g-broad.g)*.36,.0,1.);
   float direct=clamp(pow(field.r,1.11)+(field.r-broad.r)*.30+.13*relief,0.,1.);
   float border=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
   vec3 normal=vec3(0.,1.,0.);
   float bounce=1.;
   if(walking){
    vec2 axis=(texture2D(aspects,st,-.55).rg*255.-128.)/127.;
    normal=vec3(axis.x,sqrt(max(0.,1.-dot(axis,axis))),axis.y);
    float angle=dot(normal,sun);
    // 太阳落下后保留天空的漫反射，夜航仍可辨认背光面和近地坡度。
    direct=exposed*clamp(.18+angle*.91,0.,1.);
    field.r=direct;
    // 以山坡实际朝向估算夜空的侧向散射光，保留支脊的层次，不把午夜的太阳当作光源。
    bounce+=(1.-solar.x)*.52*(dot(normal,vec3(.57,.52,-.63))-.34)*smoothstep(.013,.21,dist);
   }
   if(walking&&suit){
    vec3 land=airborneLand(xyz,field,dist,normal);
    if(dist<.67)land=footColor(xyz,dist,land,direct);
    if(showTrees&&dist<.38){
     float local=texture2D(localShadows,.5+(xyz.xz-shadowCenter)/1.024).r;
     float shade=smoothstep(.024,.078,dist)*(1.-smoothstep(.21,.372,dist));
     land*=mix(vec3(1.),vec3(local,local*.94+.06,local*.81+.19),shade);
    }
    vec3 scene=airborneMist(land*bounce,xyz,dir,dist);
    gl_FragColor=vec4(mix(skyEdge(dir),scene,smoothstep(.0,.031,border)),1.);
    return;
   }
   float rock=clamp(.63*smoothstep(3.3,3.76,height)+smoothstep(.35,.71,slope),0.,1.);
   float grass=smoothstep(2.77,3.41,height-.21*slope);
   vec3 woodland=mix(vec3(.206,.332,.24),vec3(.47,.535,.305),smoothstep(.55,3.25,height));
   vec3 sunlit=mix(woodland,vec3(1.022,.677,.302),grass);
   sunlit=mix(sunlit,vec3(1.01,.837,.619),rock);
   vec3 shade=mix(vec3(.032,.112,.131),vec3(.179,.21,.228),grass);
   shade=mix(shade,vec3(.167,.242,.297),rock);
   vec3 base=mix(shade,sunlit,clamp(1.29*direct,0.,1.));
   base*=clamp(.44+ao*.83+.16*relief,.45,1.24);
   base+=vec3(.105,.105,.103)*relief;
   base+=vec3(.024,.044,.063)*smoothstep(.43,.92,ao);
   if(!walking&&dist<18.){
    vec2 q=xyz.xz+vec2(height*.65,-height*.45);
    float textureInk=ink(q*vec2(.044,.105))*.48+ink(vec2(q.y-q.x,q.x+q.y)*vec2(.065,.23))*.94;
    textureInk+=ink(q*vec2(.248,.54))*.69;
    base*=1.+(.73+.44*slope)*textureInk*(1.-smoothstep(6.,18.,dist));
   }
   float hazeDist=max(0.,dist-2.65)*mix(1.,.153,mapBlend);
   float valley=(1.-smoothstep(.8,3.13,height))*smoothstep(1.,14.,dist);
   float haze=1.-exp(-hazeDist*.072-.54*valley*(1.-.45*mapBlend));
   float warmth=pow(max(dot(dir,atlasSun),0.),4.);
   vec3 mist=mix(vec3(.255,.442,.554),vec3(.88,.674,.443),warmth);
   vec3 farAir=mix(mist,horizon(dir),smoothstep(9.,48.,hazeDist));
   vec3 color=mix(base,farAir,haze);
   color=mix(horizon(dir),color,smoothstep(.0,.031,border));
   if(walking){
    vec3 enriched=airborneLand(xyz,field,dist,normal);
    if(dist<.67)enriched=footColor(xyz,dist,enriched,direct);
    if(showTrees&&dist<.38){
     float shadow=texture2D(localShadows,.5+(xyz.xz-shadowCenter)/1.024).r;
     float forestShade=smoothstep(.032,.075,dist)*(1.-smoothstep(.21,.372,dist));
     enriched*=mix(1.,shadow,.82*forestShade);
    }
    color=valleyMist(enriched*bounce,dir,dist);
    color=mix(skyEdge(dir),color,smoothstep(.0,.031,border));
   }
   gl_FragColor=vec4(color,1.);
  }`
 });
}

export class Mountains{
 readonly group=new THREE.Group();
 private readonly levels=[1,2,4,8].map(triangles);
 private readonly tiles:THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>[]=[];
 private readonly material:THREE.ShaderMaterial;

 constructor(field:Relief,lighting:Record<string,THREE.IUniform>={}){
  this.material=reliefShader(field);
  Object.assign(this.material.uniforms,lighting);
  const b=blockSize,w=field.x.length,h=field.z.length,count=(b+1)**2;
  for(let y=0;y<h-1;y+=b)for(let x=0;x<w-1;x+=b){
   const positions=new Float32Array(3*count),uv=new Float32Array(2*count);
   let k=0;
   for(let j=y;j<=y+b;j++)for(let i=x;i<=x+b;i++){
    positions[3*k]=field.x[i];positions[3*k+1]=field.meters[j*w+i]/1000;positions[3*k+2]=field.z[j];
    uv[2*k]=(i+.5)/w;uv[2*k+1]=(j+.5)/h;k++;
   }
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
   geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
   geometry.setIndex(this.levels[0]);geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const tile=new THREE.Mesh(geometry,this.material);
   tile.matrixAutoUpdate=false;
   this.tiles.push(tile);this.group.add(tile);
  }
 }

 setView(camera:THREE.PerspectiveCamera,gain:number,overhead:number,lightweight:boolean,hillside?:Hillside){
  const uniforms=this.material.uniforms;
  uniforms.showTrees.value=!!hillside?.group.visible;
  if(hillside){
   uniforms.localShadows.value=hillside.shadows;
   uniforms.shadowCenter.value.copy(hillside.center);
  }
  this.material.uniforms.mapBlend.value=overhead;
  this.group.scale.y=gain;
  for(const tile of this.tiles){
   const rect=tile.geometry.boundingBox!,p=camera.position;
   const dx=Math.max(0,rect.min.x-p.x,p.x-rect.max.x);
   const dz=Math.max(0,rect.min.z-p.z,p.z-rect.max.z);
   const dy=Math.max(0,p.y-gain*rect.max.y);
   // 根据视距而非里程切换绘制密度。远处本就抽稀的块保留更多几何，避免山体轮廓被切成直线。
   const scale=Math.max(rect.max.x-rect.min.x,rect.max.z-rect.min.z)*.5;
   const d=Math.sqrt(dx*dx+dy*dy+dz*dz)*(lightweight?1.52:1)/Math.sqrt(scale);
   const index=this.levels[d<5.9?0:d<12?1:d<26?2:3];
   if(tile.geometry.index!==index)tile.geometry.setIndex(index);
  }
 }

 dispose(){
  this.material.uniforms.illumination.value.dispose();this.material.uniforms.aspects.value.dispose();this.material.dispose();
  this.tiles.forEach(tile=>tile.geometry.dispose());
  this.group.clear();
 }
}

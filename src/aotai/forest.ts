import * as THREE from 'three';
import {clamp,mix} from './relief.ts';
import {localIllumination,leafLayer} from './lighting.ts';
import {skyLight} from './sky.ts';
import type {Meadow} from './meadow.ts';

export function sequence(seed:number){
 let state=seed;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}

// 图集只用于近景树枝和林下蕨丛。透明处让出林隙；松针沿小枝着生，阔叶有次级分枝和叶脉。
// 所有叶片共用图集，沿途不需要网络贴图或每棵树一个独立材质。
function leaves(){
 const canvas=document.createElement('canvas');
 const dim=512;canvas.width=canvas.height=dim*2;
 const g=canvas.getContext('2d')!,rnd=sequence(917);
 for(let kind=0;kind<4;kind++){
  g.save();g.translate((kind%2)*dim,Math.floor(kind/2)*dim);
  g.beginPath();g.rect(2,2,dim-4,dim-4);g.clip();
  const stroke=(x:number,y:number,X:number,Y:number,width:number,tone:number)=>{
   g.lineWidth=width;g.strokeStyle='rgb('+tone+','+tone+','+tone+')';
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
  };
  const leaf=(x:number,y:number,h:number,a:number)=>{
   const width=h*(kind===2?.17:kind===3?.048:.58);
   const brightness=Math.floor(86+145*rnd());
   g.save();g.translate(x,y);g.rotate(a);
   for(const s of [-1,1]){
    const l=brightness+(s===1?23:0);
    g.fillStyle='rgb('+l+','+l+','+l+')';
    g.beginPath();g.moveTo(0,0);
    g.quadraticCurveTo(s*width,-h*.45,0,-h);
    g.fill();
   }
   g.restore();
  };
  stroke(256,512,255,40,kind===2?4:7,134);
  const pairs=kind===2?22:kind===1?7:13;
  for(let j=0;j<pairs;j++)for(const side of [-1,1]){
   const t=(j+rnd()*.46)/pairs;
   const x=256,y=475-t*400;
   const dx=(.75+.28*rnd())*(206-141*t)*side,dy=-52-rnd()*83;
   const len=Math.hypot(dx,dy);
   stroke(x,y,x+dx,y+dy,1.7+3*(1-t),113);
   if(kind===2){
    for(let i=0;i<=17;i++){
     const f=i/18,theta=Math.atan2(dx,-dy);
     for(const dir of [-1,1])leaf(x+dx*f,y+dy*f,(12+22*(1-f))*(1-.31*t),theta+dir*1.02);
    }
    continue;
   }
   for(let k=0;k<9;k++){
    const u=k/9,dir=Math.atan2(dx,-dy)+(k%2===0?.76:-.76)*side;
    const bx=x+dx*u,by=y+dy*u,twig=(48+rnd()*38)*(1-.43*t);
    const ex=bx+Math.sin(dir)*twig,ey=by-Math.cos(dir)*twig;
    stroke(bx,by,ex,ey,2,164);
    if(kind===1){
     for(let i=0;i<7;i++){
      const f=.25+rnd()*.77;
      leaf(mix(bx,ex,f),mix(by,ey,f),18+39*rnd(),dir+(rnd()-.5)*2.9);
     }
    }else{
     for(let i=0;i<16;i++){
      const f=i/16,a=dir+(i%2?1:-1)*(.56+.85*rnd());
      const sx=mix(bx,ex,f),sy=mix(by,ey,f),size=(11+16*rnd())*(1-.37*f);
      stroke(sx,sy,sx+Math.sin(a)*size,sy-Math.cos(a)*size,kind===0?2.4:1.43,Math.round(72+rnd()*180));
     }
    }
   }
   if(len<70)leaf(x,y,len*.6,0);
  }
  g.restore();
 }
 const atlas=new THREE.CanvasTexture(canvas);atlas.anisotropy=4;
 return atlas;
}

type Point=[number,number,number];
class Branches{
 p:number[]=[];uv:number[]=[];tone:number[]=[];faces:number[]=[];
 vertex(p:Point,u:number,v:number,l:number){
  this.p.push(...p);this.uv.push(u,v);this.tone.push(l);
 }
 // 叶簇分成有弧度的多截薄面，枝梢下垂、远端上翘，旋转观察时保留树冠纵深。
 spray(base:Point,angle:number,length:number,rise:number,width:number,bow:number,twist:number,kind:number,light:number){
  const c=Math.cos(angle),s=Math.sin(angle),k=this.tone.length;
  const x=(kind%2)*.5,y=kind<2?.5:0;
  for(let i=0;i<=3;i++){
   const t=i/3,d=length*t;
   for(const side of [-1,1]){
    const z=width*side*(1-.3*t);
    this.vertex([base[0]+d*c-z*s,base[1]+rise*t-bow*Math.sin(t*Math.PI)+z*twist,base[2]+d*s+z*c],
     x+(side===1?.498:.002),y+.003+.494*t,light*(.65+.42*t));
   }
   if(i>0){
    const a=k+2*i;
    this.faces.push(a-2,a,a+1,a-2,a+1,a-1);
   }
  }
 }
 wood(a:Point,b:Point,r1:number,r2:number,slices:number){
  const k=this.tone.length,axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
  const nx=new THREE.Vector3(.31,.07,1).cross(axis).normalize(),nz=nx.clone().cross(axis);
  for(let j=0;j<=slices;j++){
   const t=j/slices*Math.PI*2;
   const d=nx.clone().multiplyScalar(Math.cos(t)).addScaledVector(nz,Math.sin(t));
   for(let i=0;i<2;i++){
    const r=i?r2:r1,c=i?b:a;
    this.vertex([c[0]+d.x*r,c[1]+d.y*r,c[2]+d.z*r],-1-j/slices,c[1],.79+.16*Math.sin(t*3));
   }
   if(j){
    const q=k+j*2;
    this.faces.push(q-2,q-1,q,q,q-1,q+1);
   }
  }
 }
 geometry(){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
  g.setAttribute('exposure',new THREE.Float32BufferAttribute(this.tone,1));
  g.setIndex(this.faces);g.computeVertexNormals();return g;
 }
}

function tree(kind:number){
 const g=new Branches(),rnd=sequence(572+kind*199);
 if(kind===2){
  for(let i=0;i<14;i++){
   g.spray([0,-.045,0],2.399*i,.48+rnd()*.57,.26+rnd()*.67,.154+rnd()*.116,-.23,(rnd()-.5)*.8,2,.85+rnd()*.22);
  }
  return g.geometry();
 }
 const fir=kind===0,base:Point=[0,-.79,0];
 const trunk=(y:number):Point=>[(fir?.016:.057)*y,.0+y,.12*Math.sin(.5*y)];
 let p=base;
 for(let i=0;i<9;i++){
  const end=trunk(.45+i*(fir?1.53:1.11));
  g.wood(p,end,i?.246-.026*(i-1):.409,.246-.026*i,13);p=end;
 }
 for(let i=0;i<7;i++){
  const a=6.28*i/7;
  g.wood(trunk(.26),[.93*Math.cos(a),-.35,.93*Math.sin(a)],.136,.046,6);
 }
 const rows=fir?12:6;
 for(let j=0;j<rows;j++){
  const band=j/(rows-1),count=fir?8:5;
  for(let k=0;k<count;k++){
   const az=k*6.283/count+2.4*j+rnd()*.48;
   const start=trunk((fir?4.23:4.1)+(fir?8.07:4.48)*band+rnd()*.74);
   const span=fir?(3.17-2.6*band)*(.73+.38*rnd()):(2.8+1.48*rnd())*(1-.56*band**2);
   const lift=fir?-.68+band*.96+rnd()*.42:1.21+rnd()*1.55;
   const end:Point=[start[0]+Math.cos(az)*span*.83,start[1]+lift*.88,start[2]+Math.sin(az)*span*.83];
   if(j<rows-2||!fir)g.wood(start,end,fir?.036:.09,.009,5);
   const light=.68+.31*band+.18*rnd();
   if(fir){
    g.spray(start,az,span*1.17,lift,span*.51,.21,(rnd()-.5)*.87,0,light);
    g.spray(start,az+.044,span*1.06,lift-.11,span*.42,.28,1.32,3,light*.87);
   }else{
    for(let q=0;q<6;q++){
     const a=az+(rnd()-.5)*3.6,h=.65+1.32*rnd(),u=.48+rnd()*.5;
     const branch:Point=[mix(start[0],end[0],u),mix(start[1],end[1],u),mix(start[2],end[2],u)];
     g.spray(branch,a,1.36+rnd(),h,1.12,.11,rnd()*1.74-.87,1,light);
    }
   }
  }
 }
 return g.geometry();
}

const vertex=`
uniform float breeze;
attribute float exposure;
varying float light;
varying vec2 leaf;
varying vec3 wp,normalWorld,dye;
void main(){
 vec3 origin=instanceMatrix[3].xyz;
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 float d=distance((modelMatrix*vec4(origin,1.)).xyz,cameraPosition);
 vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 float limit=size.y<.69?.029:.072;
 float fade=smoothstep(.71*limit,limit,d);
 p=mix(p,origin,fade);
 vec3 dir=mat3(instanceMatrix)*normal;
 normalWorld=normalize(dir);
 leaf=uv;
 float sway=sin(breeze*1.78+origin.x+position.y*.47)+.35*sin(breeze*3.7+p.x+p.z*2.2);
 p.xz+=vec2(.035,.012)*sway*max(0.,position.y)*.156;
 if(uv.x>0.)p.xz+=sway*vec2(.048,.025)*mod(uv.y,.5);
 light=exposure;
 dye=instanceColor;
 wp=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(p,1.));
}`;
const fragment=`
${skyLight}
${localIllumination}
uniform sampler2D needles,rockMap;
varying float light;
varying vec2 leaf;
varying vec3 wp,normalWorld,dye;
void main(){
 vec3 delta=wp-cameraPosition;
 float dist=length(delta);
 vec3 N=normalize(normalWorld);
 vec3 base;
 float lit=max(0.,dot(N,sun));
 float translucency=0.;
 if(leaf.x>0.){
  vec4 tex=texture2D(needles,leaf,-.43);
  if(tex.a<mix(.43,.22,smoothstep(.006,.05,dist)))discard;
  float near=1.-smoothstep(.00145,.00315,dist);
  if(near>.0&&near>fract(sin(dot(floor(gl_FragCoord.xy),vec2(41.71,127.43)))*3957.26))discard;
  float gap=sin(wp.x*1863.+wp.z*996.)*.14+.84;
  base=dye*(.22+1.15*tex.r)*light*gap;
  lit=.22+.81*abs(dot(N,sun));
  translucency=.55*pow(max(0.,dot(normalize(delta),sun)),4.)*tex.r;
 }else{
  vec3 detail=texture2D(rockMap,leaf*vec2(1.72,.56)).rgb;
  float fissure=.82+.18*sin(leaf.x*74.+detail.g*18.);
  base=mix(vec3(.21,.156,.11),vec3(.51,.49,.397),smoothstep(.05,.53,detail.r))*light*fissure;
  if(dye.r>dye.g)base*=1.29;
 }
 float shade=shadeAtWorld(wp+sun*.000056);
 float exposure=(1.-.78*weather)*(.12+.88*shade);
 vec3 albedo=mix(base,vec3(.72,.81,.85),snow*max(0.,N.y*.57));
 vec3 rgb=skylit(albedo*vec3(.52,.636,.745))+(albedo*lit+vec3(.57,.32,.09)*translucency)*directTint()*exposure;
 rgb=rgb*(.72+.28*shade)+skylit(vec3(.022,.036,.042))+headlight(base,wp);
 float air=(1.-exp(-dist*(4.43+fogBank*12.+rain*4.)));
 gl_FragColor=vec4(mix(rgb,skyEdge(normalize(delta)),air),1.);
}`;

// 树干、枝叶和蕨丛按类型合批，共用固定容量的实例缓冲区。切换机位只更新实例变换。
export class Forest{
 readonly group=new THREE.Group();
 readonly atlas=leaves();
 private readonly material:THREE.ShaderMaterial;
 private readonly batches:THREE.InstancedMesh[];
 private matrix=new THREE.Matrix4();
 private color=new THREE.Color();
 constructor(uniforms:Meadow['uniforms']){
  this.material=new THREE.ShaderMaterial({uniforms:{...uniforms,needles:{value:this.atlas}},vertexShader:vertex,
   fragmentShader:fragment,side:THREE.DoubleSide});
  this.batches=[0,1,2].map(k=>{
   const m=new THREE.InstancedMesh(tree(k),this.material,k===2?980:900);
   m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.count=0;
   m.layers.enable(leafLayer);this.group.add(m);return m;
  });
 }
 begin(){for(const mesh of this.batches)mesh.count=0;}
 add(kind:number,x:number,y:number,z:number,size:number,spin:number,hue:number){
  const mesh=this.batches[kind];
  if(mesh.count===mesh.instanceMatrix.count)return;
  const transform=this.matrix.makeRotationY(spin);
  transform.scale(new THREE.Vector3(size,size,size)).setPosition(x,y,z);
  const index=mesh.count++;
  mesh.setMatrixAt(index,transform);
  const color=this.color;
  if(kind===0)color.setRGB(.084+.112*hue,.218+.152*hue,.134+.058*hue);
  else if(kind===1)color.setRGB(.25+.58*hue,.334+.26*hue,.121+.056*(1-hue));
  else color.setRGB(.12+.35*hue,.31+.23*hue,.068+.094*hue);
  mesh.setColorAt(index,color);
 }
 upload(){
  for(const mesh of this.batches){
   mesh.visible=mesh.count>0;
   if(!mesh.count)continue;
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true;
   mesh.computeBoundingSphere();
  }
 }
 dispose(){
  for(const m of this.batches){m.geometry.dispose();m.dispose();}
  this.atlas.dispose();this.material.dispose();
 }
}

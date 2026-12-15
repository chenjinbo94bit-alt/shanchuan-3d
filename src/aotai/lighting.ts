import * as THREE from 'three';
import type {Walker} from './walk.ts';
import type {SunUniforms} from './daylight.ts';

const texels=1536;
export const solidLayer=2,leafLayer=3;

// 实景近处使用太阳视角的深度，不为全国或翼装额外开阴影绘制。深度只覆盖人物周围 64 米，
// 外圈过渡到原有的地表遮蔽和 DEM 远山遮日。矩阵和深度图为同一帧生成。
export const localIllumination=`
uniform bool shadowsOn;
uniform sampler2D sunDepth;
uniform mat4 sunClip;
uniform vec4 lamp;
uniform vec3 lampRay;
float blocker(vec2 uv,float depth){
 return smoothstep(-.000117,.00006,depth-texture2D(sunDepth,uv).r);
}
float shadeAtWorld(vec3 p){
 if(!shadowsOn)return 1.;
 vec3 q=(sunClip*vec4(p,1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>=.5||q.z<=0.||q.z>=1.)return 1.;
 float value=q.z-.000155;
 vec2 w=vec2(.68/${texels}.,.34/${texels}.);
 float covered=blocker(q.xy+w,value)+blocker(q.xy-w,value)
             +blocker(q.xy+vec2(-w.y,w.x),value)+blocker(q.xy+vec2(w.y,-w.x),value);
 return 1.-covered*.232*(1.-smoothstep(.40,.5,edge));
}
vec3 headlight(vec3 color,vec3 p){
 if(lamp.w<.001)return vec3(0.);
 vec3 delta=(p-lamp.xyz)*1000.;
 float d=max(.0001,length(delta));
 if(d>26.)return vec3(0.);
 float co=dot(lampRay,delta/d);
 float core=smoothstep(.916,.996,co);
 float flood=smoothstep(.69,.977,co);
 float spot=(.58*flood+core)*(1.-smoothstep(13.,26.,d))/(1.+.016*d*d);
 return (color+.047)*vec3(1.32,1.16,.90)*spot*lamp.w;
}
`;

export class LocalSun{
 private readonly cam=new THREE.OrthographicCamera(-.032,.032,.032,-.032,.001,.241);
 private readonly target=new THREE.WebGLRenderTarget(texels,texels,{
  depthTexture:new THREE.DepthTexture(texels,texels,THREE.UnsignedIntType),
  minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
 });
 readonly uniforms={
  shadowsOn:{value:false},sunDepth:{value:this.target.depthTexture},sunClip:{value:new THREE.Matrix4()},
  lamp:{value:new THREE.Vector4(0,0,0,0)},lampRay:{value:new THREE.Vector3()}
 };
 private readonly depth=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,colorWrite:false});
 private readonly leaves=new THREE.ShaderMaterial({
  uniforms:{atlas:{value:null as THREE.Texture|null}},side:THREE.DoubleSide,colorWrite:false,
  vertexShader:`
   varying vec2 leaf;
   void main(){
    leaf=uv;
    gl_Position=projectionMatrix*(modelViewMatrix*(instanceMatrix*vec4(position,1.)));
   }`,
  fragmentShader:`
   varying vec2 leaf;
   uniform sampler2D atlas;
   void main(){
    if(leaf.x>0.&&texture2D(atlas,leaf).a<.41)discard;
    gl_FragColor=vec4(1.);
   }`
 });
 private last=-Infinity;
 private position=new THREE.Vector3(Infinity,0,0);
 private sun=new THREE.Vector3();
 off(){this.uniforms.shadowsOn.value=false;this.uniforms.lamp.value.w=0;}
 update(view:THREE.Scene,renderer:THREE.WebGLRenderer,body:Walker,day:SunUniforms,
  atlas:THREE.Texture,seconds:number,light:boolean){
  const u=this.uniforms,p=body.foot,sun=day.sun.value;
  const facing=body.third?body.facing:body.path.heading+body.look;
  const pitch=body.third?-.242:body.pose(true).pitch-.071;
  u.lamp.value.set(p.x,p.y+.00167,p.z,body.lamp?1:0);
  u.lampRay.value.set(Math.sin(facing)*Math.cos(pitch),Math.sin(pitch),-Math.cos(facing)*Math.cos(pitch));
  if(light||sun.y<.014){u.shadowsOn.value=false;return;}
  // 静止时按光线变化刷新，行走时以实际移动和步频刷新；不会因摄影变焦改变投影。
  if(u.shadowsOn.value&&this.position.distanceToSquared(p)<.00007**2&&
    this.sun.distanceToSquared(sun)<.0009**2&&Math.abs(seconds-this.last)<.062)return;
  this.position.copy(p);this.sun.copy(sun);this.last=seconds;
  const cam=this.cam;
  cam.position.copy(sun);cam.position.y=Math.max(cam.position.y,.093);
  cam.position.normalize().multiplyScalar(.12).add(p);cam.lookAt(p);
  cam.updateMatrixWorld();
  u.sunClip.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  // 透明树叶只在有叶脉的地方投影。无论 WebGL 是否中断都恢复主相机的材质和绘制目标。
  const before=renderer.getRenderTarget(),auto=renderer.autoClear,material=view.overrideMaterial;
  try{
   renderer.setRenderTarget(this.target);renderer.autoClear=false;renderer.clear();
   cam.layers.set(solidLayer);view.overrideMaterial=this.depth;renderer.render(view,cam);
   cam.layers.set(leafLayer);this.leaves.uniforms.atlas.value=atlas;
   view.overrideMaterial=this.leaves;renderer.render(view,cam);
   u.shadowsOn.value=true;
  }finally{
   renderer.setRenderTarget(before);renderer.autoClear=auto;view.overrideMaterial=material;
  }
 }
 dispose(){this.depth.dispose();this.leaves.dispose();this.target.dispose();}
}

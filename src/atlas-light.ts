import {Mesh,PlaneGeometry,ShaderMaterial,Vector4,type MeshLambertMaterial,type Texture} from 'three';
import type {Everest} from './everest.ts';
import {extent} from './scene-geo.ts';
import type {MapMode} from './types.ts';

// 低机位的远山在两倍取景半径之外完全融入天空，裁剪面再向外留一小段安全距离。
export const summitFar=2.15;

export function contourInterval(distance:number){
 return distance<25?50:distance<90?100:distance<350?200:distance<1500?500:1000;
}

// 颜色和高度走两条独立通道。相机倍率只作用在模型矩阵，等高线仍用网格未夸张的米值。
// 天穹和远山使用同一条视线渐变，低机位时网格远端自然融进地平线。
// 高处空气更通透，冰川方向受散射影响更大。这里只做展示，不模拟观测当天的天气。
const alpineSky=`
vec3 skyColor(vec3 ray){
 float h=.5*(ray.y+sqrt(ray.y*ray.y+.0025));
 vec3 low=vec3(.852,.887,.91);
 vec3 high=vec3(.052,.26,.476);
 float fade=1.-exp(-5.2*h);
 float light=max(dot(ray,normalize(vec3(-.93,.43,.34))),0.);
 return mix(low,high,pow(fade,.72))+vec3(.125,.093,.064)*pow(light,4.);
}
`;

export class AtlasLight {
 private uniforms={
  uBounds:{value:new Vector4(...extent)},
  uAlpine:{value:new Vector4()},uRelief:{value:null as Texture|null},uAir:{value:0},uNatural:{value:0},
  uInterval:{value:0},uClock:{value:0},uMist:{value:0},uSpan:{value:1},uCloud:{value:0},uWater:{value:0},
 };
 readonly sky=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
  uniforms:{uAir:this.uniforms.uAir},depthWrite:false,depthTest:false,
  vertexShader:`
   varying vec3 vRay;
   void main(){
    // 从真实投影还原视线，包含详情面板和近景取景偏移，地平线因而始终与相机同步。
    vec2 p=(position.xy+vec2(projectionMatrix[2][0],projectionMatrix[2][1]))/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    vRay=vec3(p,-1.)*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
   }`,
  fragmentShader:alpineSky+`
   varying vec3 vRay;uniform float uAir;
   void main(){
    gl_FragColor=vec4(mix(vec3(.043137,.133333,.180392),skyColor(normalize(vRay)),uAir),1.);
   }`,
 }));
 constructor(){this.sky.frustumCulled=false;this.sky.visible=false;this.sky.renderOrder=-10;}
 dispose(){this.sky.geometry.dispose();this.sky.material.dispose();this.uniforms.uRelief.value=null;}
 clouds=false;
 update(mode:MapMode,distance:number,time:number,fly:boolean,motion:boolean,peak:Everest,air:number){
  const u=this.uniforms,nature=mode==='natural',science=mode==='science';
  u.uSpan.value=Math.max(1,distance);
  u.uAlpine.value.set(...peak.center,peak.halfSpan,peak.active&&peak.texture?peak.strength:0);
  u.uRelief.value=peak.texture??null;
  u.uNatural.value=nature?1:0;
  u.uAir.value=air;this.sky.visible=air>0;
  u.uInterval.value=science?contourInterval(distance):0;
  u.uMist.value=(nature||fly)?.59:mode==='satellite'?.16:.07;
  u.uCloud.value=this.clouds&&!science?1:0;
  u.uClock.value=motion?time/1000:0;
  u.uWater.value=nature||fly?1:0;
 }
 bind(material:MeshLambertMaterial){
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,this.uniforms);
   shader.vertexShader='attribute float metres; varying vec4 vMap;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nvMap=vec4((modelMatrix * vec4(position,1.)).xyz,metres);'
   );
   shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\n'+effects);
  };
 }
}

const declarations=alpineSky+`
uniform sampler2D uRelief;
uniform vec4 uAlpine;
uniform float uAir,uNatural;
varying vec4 vMap;
uniform float uInterval,uClock,uMist,uSpan,uCloud,uWater;
uniform vec4 uBounds;
float atlasHash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float atlasNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(atlasHash(i),atlasHash(i+vec2(1.,0.)),f.x),
            mix(atlasHash(i+vec2(0.,1.)),atlasHash(i+1.),f.x),f.y);
}
float cloudBands(vec2 q){
 return .56*atlasNoise(q)+.26*atlasNoise(q*2.18+3.)+.13*atlasNoise(q*4.73)+.05*atlasNoise(q*11.5);
}
`;
const effects=`
vec3 ink=gl_FragColor.rgb;
float viewDepth=distance(vMap.xyz,cameraPosition)/uSpan;
float aerial=smoothstep(.45,1.46,viewDepth);
float detailMix=0.;
if(uAlpine.w>0.){
 // 以世界坐标反算观测像元。着色器使用同一张带多级过滤的纹理，跨瓦片和网格层级连续。
 vec2 offset=(vMap.xz-uAlpine.xy)/uAlpine.z;
 float edge=max(abs(offset.x),abs(offset.y));
 float ground=clamp((1.-sampledDiffuseColor.a)*2.01,0.,1.);
 detailMix=uAlpine.w*(1.-smoothstep(.69,1.,edge))*ground;
 vec3 ice=texture2D(uRelief,offset*.5+.5).rgb;
 // 影像已有拍摄时的地形阴影，只叠加微弱侧光。保留背阴雪沟，不能再把亮坡乘到纯白。
 vec3 face=normalize(normal*mat3(viewMatrix));
 float rim=dot(face,normalize(vec3(-.98,.19,.035)));
 ice*=vec3(.95,.98,1.)+max(rim,0.)*vec3(.115,.085,.05)+min(rim,0.)*vec3(.155,.11,.062);
 // 地貌保留一部分高程分层的亮度。自然模式突出暖色侧光与冷色天光在岩壁上的差异。
 vec3 warm=ice*vec3(1.005,.97,.93)+vec3(.124,.052,-.03)*max(0.,rim)*smoothstep(.22,.74,ice.g);
 ink=mix(ink,mix(mix(ice,ink,.09),warm,uNatural),detailMix);
}
if(uInterval>0.){
 // 使用屏幕变化率削弱过密线条。等高距只影响绘制，零米海面与平坦区域不会染成实色。
 float h=vMap.w/uInterval;
 float dw=fwidth(h);
 float fine=abs(fract(h+.5)-.5);
 float major=abs(fract(h*.2+.5)-.5)*5.;
 float detail=smoothstep(.0001,.003,dw);
 float a=(1.-smoothstep(.12,1.06,fine/max(.001,dw)))*(1.-smoothstep(.14,.42,dw));
 float b=(1.-smoothstep(.22,1.45,major/max(.001,dw)))*(1.-smoothstep(.6,2.1,dw));
 ink=mix(ink,vec3(.7,.88,.83),a*detail*.50);
 ink=mix(ink,vec3(1.,.81,.48),b*detail*.87);
}else{
 // 流动的高光只在矢量水色上叠加，不使用水色来修改地形高度。
 if(uWater>0.&&detailMix<.1&&uSpan<1050.&&ink.b-ink.r>.14&&ink.g-ink.r>.13){
  vec2 uv=vMap.xz;
  float wave=sin(uv.y*2.3+sin(uv.x*1.2+uClock*.4)+uClock*1.4);
  ink+=vec3(.045,.077,.08)*smoothstep(.25,1.,wave)*(.35+.65*aerial)*(1.-smoothstep(290.,1050.,uSpan));
 }
 if(uCloud>0.){
  // 仅模拟云的明暗与投影。视线与云层相交处叠加薄云，山顶可在较低的云面上方露出。
  // 云纹固定在世界坐标的两种尺度上，相机变焦只改变混合权重，避免出现云层追着相机滑动。
  float wide=smoothstep(310.,2350.,uSpan);
  vec2 wind=uClock*vec2(.012,.005);
  vec2 p=vMap.xz/vec2(36.,18.)-wind;
  float cloud=mix(cloudBands(p),cloudBands(vMap.xz/vec2(490.,213.)-wind*.32),wide);
  float shadow=smoothstep(.49,.84,cloud);
  ink*=1.-shadow*.18;
  float hCloud=min(uSpan*.34,125.)+1.65;
  float t=clamp((hCloud-vMap.y)/max(.1,cameraPosition.y-vMap.y),0.,1.);
  vec2 sky=mix(vMap.xz,cameraPosition.xz,t);
  float detail=cloudBands(sky/vec2(36.,18.)-wind+vec2(.06,.12));
  float large=cloudBands(sky/vec2(490.,213.)-wind*.32+vec2(.06,.12));
  float density=smoothstep(.54,.84,mix(detail,large,wide));
  ink=mix(ink,vec3(.92,.96,.97),density*.52*smoothstep(0.,.035,t)*(1.-smoothstep(.82,1.,t)));
 }
}
ink=mix(ink,vec3(.59,.76,.82),uMist*aerial*.55*(1.-detailMix)*(1.-uAir));
if(uAir>0.){
 // 真实山形延续到远方时才逐渐增雾，避免原先的深色地图底透到天际线。
 vec3 horizon=skyColor(normalize(vMap.xyz-cameraPosition));
 float haze=.095*smoothstep(.51,1.37,viewDepth)+.905*smoothstep(1.18,2.02,viewDepth);
 ink=mix(ink,horizon,uAir*haze);
}
// 边缘按完整 DEM 包的覆盖范围逐渐融入画布，雾和高光也不能暴露方形瓦片的截断边。
vec2 margin=min(vMap.xz-uBounds.xy,uBounds.zw-vMap.xz);
float coverage=smoothstep(0.,min(760.,uSpan*.38),min(margin.x,margin.y));
vec3 edgeColor=vec3(.043137,.133333,.180392);
if(uAir>0.)edgeColor=mix(edgeColor,skyColor(normalize(vMap.xyz-cameraPosition)),uAir);
gl_FragColor.rgb=mix(edgeColor,ink,coverage);
`;

import {localIllumination} from './lighting.ts';
import {skyLight} from './sky.ts';

// 采样来自地表平面坐标和真实坡度，避免地面跟着眼睛游动。阴影贴图在场景更换时
// 生成一次，近处岩块、草根和土壤同向受光，坡面本身仍是原 DEM 的三角网格。
export const footSurface=`
uniform sampler2D earthMap;
uniform sampler2D earthNormal;
uniform sampler2D heathMap;
uniform sampler2D rockMap;
uniform bool suit;
uniform float nearDetail;
uniform sampler2D occlusion;
uniform sampler2D soilMap;
uniform vec2 soilCenter;
uniform vec2 origin;
uniform vec2 forward;
uniform float stony;
uniform vec4 herdShadow[3];
${skyLight}
${localIllumination}
uniform float breeze;
uniform float stride;
uniform vec3 feet;
uniform vec2 heading;
uniform sampler2D skyPattern;
// 雪色优先落在高处的缓坡，碎裂的陡壁与谷底保留底色；云影按山体位置投射，运动与镜头无关。
vec3 season(vec3 base,vec3 pos,float slope,float patchiness,float light){
 float cloud=texture2D(skyPattern,pos.xz*.0037+vec2(.00012,.000043)*breeze).r;
 float shade=smoothstep(.40,.68,cloud)*smoothstep(.11,.48,weather)*(1.-.79*weather);
 base*=1.-.39*shade;
 base*=vec3(1.)-rain*vec3(.28,.18,.07);
 vec3 ice=mix(vec3(.46,.555,.658),vec3(.945,.953,.94),clamp(.24+.85*light,0.,1.));
 float heightMask=smoothstep(2.43,3.35,pos.y+patchiness*.35);
 float coat=heightMask*smoothstep(.03,.64,.89-slope+patchiness*.72);
 return mix(base,ice*(.93+.22*patchiness),snow*coat*.88);
}
float segment(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;
 return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
// 以太阳方位和仰角将地面点投回直立平面。只有走向背光面时，脚边才会出现随步伐摆动的背包与四肢剪影。
float selfShade(vec3 pos){
 vec3 d=(pos-feet)*1000.;
 vec2 l=normalize(sun.xz);
 vec2 normal=vec2(l.y,-l.x);
 float front=-dot(l,d.xz);
 if(front<-.45||front>11.)return 1.;
 vec2 q=vec2(dot(d.xz,normal),d.y+front*clamp(sun.y/length(sun.xz),.07,2.));
 float arm=dot(heading,normal);
 float knee=dot(heading,l);
 float body=segment(q,vec2(0.,.94),vec2(.038*arm,1.36))-.206;
 float pack=segment(q,vec2(-.17*arm,.92),vec2(-.21*arm,1.37))-.15;
 float head=length(q-vec2(.066*arm,1.61))-.122;
 float silhouette=min(body,min(head,pack));
 for(int i=0;i<2;i++){
  float side=i==0?-1.:1.;
  vec2 hip=vec2(.096*knee*side,.86);
  vec2 foot=vec2(hip.x+side*stride*arm*.31,0.);
  vec2 joint=.5*(hip+foot)+vec2(.064*arm,0.);
  float leg=min(segment(q,hip,joint)-.104,segment(q,joint,foot)-.076);
  vec2 shoulder=vec2(.215*knee*side,1.35);
  vec2 hand=vec2(.29*knee*side+(.08-side*stride*.225)*arm,.77);
  float sleeve=segment(q,shoulder,hand)-.071;
  silhouette=min(silhouette,min(leg,sleeve));
 }
 float blur=.016+front*.006;
 return mix(.13,1.,smoothstep(-blur,blur,silhouette));
}
vec3 footColor(vec3 pos,float dist,vec3 farColor,float light){
 vec2 p=(pos.xz-origin)*1000.;
 vec2 plane=vec2(dot(p,vec2(-forward.y,forward.x)),dot(p,forward));
 vec2 maskUV=plane/vec2(48.,96.)+vec2(.5,.25);
 vec3 shadow=texture2D(occlusion,clamp(maskUV,vec2(.001),vec2(.999))).rgb;
 float limit=smoothstep(.0,.11,min(min(maskUV.x,maskUV.y),min(1.-maskUV.x,1.-maskUV.y)));
 shadow=mix(vec3(1.,1.,0.),shadow,limit*nearDetail);
 float bank=0.,woods=0.;
 if(!suit){
  vec2 uv=(pos.xz-soilCenter)/.096;
  vec3 mask=texture2D(soilMap,uv+.5).rgb;
  mask=mix(mask,vec3(1.),smoothstep(.36,.5,max(abs(uv.x),abs(uv.y))));
  shadow.rg*=mask.rg;
  bank=1.-mask.b;
  woods=1.-smoothstep(2.75,3.15,pos.y);
 }
 // 起跳与落地采用不同局部地块，岩土纹理固定到同一世界坐标，切换时脚下不会滑动。
 if(suit)p=pos.xz*1000.;
 vec2 a=p*vec2(.43,-.43);
 vec3 dirt=texture2D(earthMap,a).rgb;
 vec3 facet=texture2D(earthNormal,a).rgb*2.-1.;
 vec3 scrub=texture2D(heathMap,p*.32).rgb;
 vec3 broad=texture2D(heathMap,vec2(.057*p.x-.045*p.y,.04*p.x+.058*p.y)).rgb;
 float patchTone=dot(broad,vec3(.26,.62,.12));
 float variation=texture2D(heathMap,p*.014).g;
 float cover=clamp(.28*scrub.g+patchTone*.43+variation*.36,0.,1.);
 float track=smoothstep(.23,.83,shadow.b+.69*(scrub.g-.4)+.41*(dirt.r-.42)+.28*(patchTone-.42));
 vec3 turf=mix(vec3(.20,.19,.103),vec3(.64,.54,.296),smoothstep(.13,.59,cover));
 turf*=.48+scrub*1.43;
 vec3 granite=mix(scrub,vec3(dot(scrub,vec3(.34))),.69)*1.15;
 turf=mix(turf,granite,clamp(stony*1.23+(patchTone-.44)*.81,0.,1.));
 vec3 foot=mix(dirt*vec3(1.12,1.08,.98),granite,.45*stony);
 vec3 albedo=mix(turf,foot,track)*(.76+.61*patchTone);
 // 落叶、苔面、砾滩按岸线距离过渡，弱化黄褐色高山草甸，不修改原始高度。
 if(woods>.0){
  vec2 gravel=mat2(.84,.54,-.54,.84)*pos.xz*1000.;
  vec3 fine=texture2D(rockMap,gravel*.92).rgb;
  vec3 silt=texture2D(earthMap,gravel*.71+fine.rg*.13).rgb;
  vec3 moss=mix(vec3(.142,.169,.082),vec3(.32,.314,.147),smoothstep(.12,.56,cover));
  moss*=.22+.54*scrub+.69*silt+.72*fine;
  vec3 shingle=(.5*fine+.39*silt+.11*granite)*vec3(1.06,1.14,1.28)*(.71+.51*patchTone);
  float sand=smoothstep(.07,.87,bank+(dirt.r-.4)*.54+.31*facet.x);
  albedo=mix(albedo,mix(moss,shingle,sand),woods*(1.-track*.93));
 }
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 n=normalize(n+vec3(facet.x,0.,-facet.y)*mix(.35,1.1,track));
 float cosine=max(0.,dot(n,sun));
 vec3 ambient=vec3(.68,.78,.9)*(.83+.17*n.y);
 vec3 beam=vec3(1.32,1.05,.68)*sqrt(cosine)*(.33+1.53*light)*shadow.r*directTint();
 float shade=shadeAtWorld(pos);
 if(shadowsOn){beam*=shade;ambient*=.69+.31*shade;}
 else if(dist<.013&&!suit)beam*=selfShade(pos);
 vec3 close=albedo*(ambient+beam*mix(vec3(1.),vec3(.61,.76,.92),woods)*(1.-.81*weather))*shadow.g;
 close+=vec3(.046,.057,.066)*(.5+weather);
 // 潮湿的凹处更暗，湿岩保留天空反光。边走边看时反光随视线移动，雪斑留在地面。
 float wet=max(bank*.81,rain*(.24+.76*smoothstep(.2,.69,1.-patchTone)));
 float gloss=pow(max(.0,dot(reflect(normalize(pos-cameraPosition),n),sun)),17.);
 close*=1.-wet*vec3(.29,.23,.155);
 close+=vec3(.42,.54,.64)*wet*(.13+.56*gloss);
 float fresh=smoothstep(.21,.73,cover+facet.z*.21-.42*track+.14*n.y);
 vec3 frost=vec3(.74,.815,.88)*shadow.g*(.66+.31*shadow.r+.16*facet.y);
 close=mix(close,frost,snow*fresh*.89);
 // 直接在脚下的高程三角面上压暗接触区，不用水平贴片跨过斜坡。方向分量为零表示该动物未显示。
 if(!suit&&dist<.053){
  vec2 underfoot=(pos.xz-feet.xz)*1000.;
  float along=dot(underfoot,heading);
  float across=dot(underfoot,vec2(-heading.y,heading.x));
  float sole=length(vec2((along-.26*stride*sign(across))*.64,abs(across)-.103));
  close*=1.-.36*(1.-smoothstep(.025,.23,sole))-.25*(1.-smoothstep(.08,.81,length(underfoot)));
  for(int i=0;i<3;i++){
   vec4 herd=herdShadow[i];
   if(dot(herd.zw,herd.zw)<1.)continue;
   vec2 delta=pos.xz-herd.xy;
   vec2 q=vec2(dot(delta,herd.zw),dot(delta,vec2(-herd.w,herd.z)));
   float under=1.-smoothstep(.11,1.,length(q*vec2(.78,1.73)));
   vec2 shade=delta+sun.xz*.00072;
   vec2 beam=vec2(dot(shade,herd.zw),dot(shade,vec2(-herd.w,herd.z)));
   close*=1.-.48*under-.22*solar.y*(1.-weather)*(1.-smoothstep(.46,1.,length(beam*vec2(.73,1.27))));
  }
 }
 // 在近景和原来的山脉晕渲之间逐渐加大材质的取样尺度，避免中景断成一条光带。
 vec3 mids=texture2D(heathMap,p*.025).rgb;
 vec3 longSlope=texture2D(heathMap,p*.006).rgb;
 float grain=.43+.75*mids.g+.56*longSlope.r;
 vec3 highland=mix(turf,vec3(.36,.33,.24),.53)*grain;
 vec3 middle=highland*(ambient+.73*beam*(1.-.73*weather));
 middle=season(middle,pos,1.-n.y,grain-.91,light);
 middle=mix(middle,farColor*grain,.31+.53*woods);
 if(suit){
  vec2 wind=vec2(texture2D(skyPattern,p*.00041).r,texture2D(skyPattern,p*.00039+.34).r)-.5;
  vec2 cliff=p+wind*5.;
  vec3 mineral=texture2D(rockMap,cliff*.053,-.38).rgb;
  vec3 scree=texture2D(heathMap,mat2(.78,.626,-.626,.78)*cliff*.017,-.42).rgb;
  float f=clamp(.38+.95*mineral.g+.66*scree.r,.57,1.46);
  middle=mix(middle*1.13,farColor*f,.74);
  return mix(mix(close,middle,smoothstep(.009,.055,dist)),farColor,smoothstep(.12,.65,dist));
 }
 return mix(mix(close,middle,smoothstep(.016,.09,dist)),farColor,smoothstep(.10,.66,dist));
}
vec3 valleyMist(vec3 enriched,vec3 dir,float dist){
 float look=pow(clamp(dot(dir,sun),0.,1.),4.);
 float bank=clamp(.5-2.8*dir.y,0.,1.);
 vec3 low=mix(vec3(.47,.612,.72),vec3(1.,.82,.61),look);
 vec3 haze=mix(low,vec3(.76,.8,.83),weather);
 haze=mix(haze,vec3(.555,.65,.72),.93*rain);
 haze=mix(skylit(haze),skyEdge(dir),smoothstep(.7,11.,dist));
 float amount=1.-exp(-max(0.,dist-.042)*(.076+.13*bank+weather*weather*.28+fogBank*.67));
 amount+=(fogBank*.61+rain*.08+snow*.10)*(1.-amount)*smoothstep(.028,.53,dist);
 vec3 color=mix(groundLight(enriched,dist)+headlight(enriched,cameraPosition+dir*dist),haze,amount);
 // 薄云带只积在视线穿入低处谷地的部分，近山保留遮挡。风口、谷地和峰顶各有不同的能见度。
 if(dist>.095){
  float base=.095+.055*stony-.078*weather;
  float along=min(dist,base/max(.018,-dir.y));
  vec2 uv=cameraPosition.xz+dir.xz*along+vec2(breeze*.023,breeze*.006);
  float lump=texture2D(skyPattern,uv*.006).r*.59;
  lump+=texture2D(skyPattern,uv*.016).r*.26;
  lump+=texture2D(skyPattern,uv*.065).r*.15;
  float thickness=smoothstep(.29,.73,lump+.13*stony);
  float depth=smoothstep(.0,.21,-dir.y*dist-base+.12*thickness);
  vec3 fog=skylit(mix(vec3(.75,.83,.90),vec3(1.,.898,.766),look));
  color=mix(color,fog,(.29+.55*stony+.1*weather)*depth*thickness);
  float wisp=texture2D(skyPattern,uv*.009+vec2(.003*breeze,.0)).r;
  color=mix(color,fog,.48*weather*smoothstep(.12,1.32,dist)*smoothstep(.4,.8,wisp));
 }
 return color;
}`;

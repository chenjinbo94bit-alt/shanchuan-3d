// 与徒步共用地表贴图和太阳。远处先读等比例 DEM 的坡向、遮日和曲率；
// 不同尺度的岩纹、叶丛和草色仅影响反射率与受光，绝不偏移高程、相机或落点。
export const aerialSurface=`
uniform sampler2D aspects;
uniform sampler2D rockNormal;
uniform sampler2D forestMap;
uniform sampler2D localShadows;
uniform vec2 shadowCenter;
uniform bool showTrees;
vec3 airborneLand(vec3 pos,vec4 field,float dist,vec3 normal){
 vec4 mean=textureLod(illumination,st,2.4);
 float crest=clamp((field.a-.502)*1.35+(field.g-mean.g)*.87,-.85,.85);
 float ao=clamp(.45+.76*field.g+.15*crest,.41,1.13);
 float face=dot(normal,sun);
 // 遮日量和坡面朝向分别控制直射与天光，让阴面的支脊仍有层次。
 float sunMask=smoothstep(.045,.54,field.r+.047*crest);
 float beam=sunMask*(.358+.795*max(.0,face));
 float sky=clamp(.58+.35*normal.y+.15*dot(normal,vec3(-.65,.34,-.53))+.12*crest,.48,1.2);

 // 山脊按世界坐标取样。坡向陡变处混入侧投影，减少岩壁纵向拉伸和重复的方格纹。
 // 只错开重复的表面花纹。位移固定在世界坐标，镜头运动和分块换档时草色不会滑动。
 vec2 fieldUV=pos.xz*.056;
 vec2 warp=vec2(texture2D(skyPattern,fieldUV).r,texture2D(skyPattern,fieldUV+.47).r)-.5;
 vec2 p=pos.xz+warp*.032;
 vec2 spin=mat2(.8,.6,-.6,.8)*p;
 vec2 q=vec2(p.x-.155*pos.y,p.y+.133*pos.y);
 vec3 cover=texture2D(heathMap,spin*.35,-.38).rgb;
 float a=texture2D(heathMap,q*1.79,-.42).g;
 float b=texture2D(heathMap,spin*4.831,-.48).g;
 float coverMean=textureLod(heathMap,vec2(.5),9.).g;
 float group=(.35*cover.g+.39*a+.26*b-coverMean);
 vec3 weight=normal*normal;
 weight*=weight;
 weight/=dot(weight,vec3(1.));
 vec3 axes=pos*vec3(1.23,1.72,1.23);
 float surface=texture2D(rockMap,axes.zy,-.51).g*weight.x
              +texture2D(rockMap,axes.xz,-.51).g*weight.y
              +texture2D(rockMap,axes.xy,-.51).g*weight.z;
 float chip=texture2D(rockMap,spin*3.91,-.57).g;
 float mineral=(surface*.65+chip*.35-textureLod(rockMap,vec2(.5),9.).g);
 vec2 cut=texture2D(rockNormal,spin*1.28,-.69).xy*2.-1.;
 float fissures=dot(cut,vec2(.67,-.56));
 float slope=field.b;
 float cold=pos.y+.10*crest+.68*group+.08*face;
 float heath=smoothstep(2.82,3.24,cold);
 float rock=smoothstep(.59,.875,slope+.076*crest-.52*group+.61*mineral+.29*smoothstep(3.18,3.65,cold));
 // 林冠用两档树丛尺度的受光纹理，草甸在山脊变暖，碎石和裸岩随坡度显露。
 float fringe=texture2D(heathMap,p*6.13,-.61).g-coverMean;
 // 两个非平行的取样方向削弱低空飞越时的重复纹理，保留 DEM 本身的坡度明暗。
 float crowns=texture2D(forestMap,(p+spin*.23)*1.57,-.58).r*.61+texture2D(forestMap,spin*2.37,-.4).r*.39;
 float crown=(crowns-.394)*mix(.19,.88,smoothstep(.11,.71,dist));
 float patchwork=clamp(.49+group*3.+.105*crest+.17*face,0.,1.);
 vec3 fir=mix(vec3(.056,.143,.109),vec3(.357,.43,.194),patchwork);
 fir*=.96+1.35*crown+.72*fringe;
 vec3 grass=mix(vec3(.265,.276,.127),vec3(.788,.546,.239),patchwork);
 grass*=1.+fringe*.93+group*.58+.15*crown;
 vec3 stone=mix(vec3(.193,.203,.213),vec3(.728,.637,.502),clamp(.41+3.2*mineral+1.04*fissures+.21*crest,0.,1.));
 vec3 albedo=mix(mix(fir,grass,heath),stone,rock);
 vec3 ambient=vec3(.407,.527,.686)*sky;
 vec3 light=vec3(1.05,.806,.523)*directTint()*beam*(1.-.56*weather);
 vec3 col=albedo*(ambient+light)*ao;
 col+=vec3(.012,.025,.035)+vec3(.022,.033,.047)*sky*ao;
 col+=vec3(.073,.058,.034)*beam*(1.-rock);
 col*=clamp(1.+.09*crest+.44*fissures*rock+.16*crown,.61,1.29);
 col=season(col,pos,slope,group*1.55+mineral*.65+crest*.19,beam);
 // 在显示前压低迎光岩壁的高光，保留岩面明暗，避免截断成纯白块。
 vec3 shoulder=max(vec3(0.),col-.65);
 return min(col,vec3(.65))+.35*(1.-exp(-shoulder/.35));
}

// 云雾只取视线实际穿过的低海拔区间。山体先截断视线，飞越近处高脊时不会蒙上一层贴着镜头的灰雾。
vec3 airborneMist(vec3 color,vec3 pos,vec3 dir,float dist){
 float warmth=pow(max(0.,dot(dir,sun)),4.);
 float low=1.-smoothstep(1.15,3.26,min(pos.y,cameraPosition.y));
 float path=max(0.,dist-.24);
 // 飞行中的雾不覆盖接近地面的最后 240 米。最浓的一层也保留前方山脊的纹理。
 float depth=path*(.039+.048*low+.051*smoothstep(2.5,12.,dist)+.062*weather*weather+.115*fogBank);
 vec3 scatter=mix(vec3(.275,.475,.618),vec3(.926,.69,.411),warmth);
 vec3 haze=mix(skylit(scatter),skyEdge(dir),smoothstep(4.,31.,dist));
 haze=mix(haze,skylit(vec3(.47,.596,.69)),rain*.91);
 haze=mix(haze,skylit(vec3(.733,.81,.868)),.89*fogBank+.52*snow);
 color=mix(groundLight(color,dist),haze,1.-exp(-depth));
 float level=2.56+.43*weather+.46*fogBank;
 if(min(pos.y,cameraPosition.y)<level+.23&&dist>.2){
  float slice=clamp((cameraPosition.y-level)/max(.029,-dir.y),0.,dist);
  vec2 uv=cameraPosition.xz+dir.xz*slice+vec2(.005,.001)*breeze;
  float cloud=texture2D(skyPattern,uv*.0069).r*.49;
  cloud+=texture2D(skyPattern,uv*.0167).r*.23;
  cloud+=texture2D(skyPattern,uv*.041).r*.15;
  cloud+=texture2D(skyPattern,uv*.105).r*.085;
  cloud+=texture2D(skyPattern,uv*.27).r*.045;
  float billow=smoothstep(.443,.714,cloud+.17*weather);
  float thickness=smoothstep(-.19,.27,level-pos.y+.31*(cloud-.55))*smoothstep(.14,1.,path);
  float above=smoothstep(level-.6,level+.56,cameraPosition.y);
  float opacity=thickness*(.092+.56*billow)*(.23+.77*above);
  vec3 vapor=mix(vec3(.514,.666,.765),vec3(1.,.925,.786),clamp(.15+.49*billow+.39*warmth,0.,1.));
  vapor=mix(vapor,vec3(.504,.603,.682),.91*rain);
  color=mix(color,skylit(vapor),opacity*exp(-.039*slice));
 }
 return color;
}`;

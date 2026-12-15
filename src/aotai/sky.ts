// 光照量由 Daylight 统一更新。保留冷色的漫射天光，夜间仍能看清起落坡面和步道纹理。
export const sunlight=`
uniform vec3 sun;
uniform vec4 solar;
vec3 skylit(vec3 color){
 float l=dot(color,vec3(.262,.621,.117));
 vec3 night=color*vec3(.148,.216,.278)+vec3(.115,.202,.316)*l+vec3(.019,.033,.062);
 vec3 warm=color*vec3(1.18,.873,.784)+vec3(.017,.022,.067);
 return mix(night,mix(color,warm,solar.z),solar.x);
}
vec3 groundLight(vec3 color,float dist){
 // 近处仅补一小圈反射光，让草石的纹理可读，十几米外依旧保留山夜的明暗。
 return skylit(color)+color*vec3(.145,.119,.083)*(1.-solar.x)*(1.-smoothstep(.002,.019,dist));
}
vec3 directTint(){
 return mix(vec3(1.),vec3(1.37,.72,.44),solar.z)*solar.y;
}
`;

export const skyLight=`
${sunlight}
uniform float weather;
uniform float rain,snow,fogBank;
float clearAir(){return 1.-smoothstep(.44,.88,weather+.6*fogBank+.31*snow+.46*rain);}
vec3 skyEdge(vec3 d){
 float face=clamp(.5+.5*dot(d,sun),0.,1.);
 vec3 tint=mix(vec3(.612,.764,.848),vec3(.99,.872,.715),face*face);
 tint=mix(tint,vec3(.56,.642,.703),.94*rain);
 tint=mix(tint,vec3(.763,.827,.871),snow*.92);
 tint=mix(tint,vec3(.714,.779,.814),fogBank*.88);
 vec3 fire=mix(vec3(.863,.516,.489),vec3(1.12,.595,.234),pow(face,6.));
 fire+=vec3(.20,.118,.059)*pow(face,27.);
 vec3 night=mix(vec3(.098,.175,.253),vec3(.185,.164,.248),face);
 night+=vec3(.075,.083,.107)*(1.-clearAir());
 vec3 base=mix(night,tint,solar.x);
 return mix(base,fire,solar.z*(.14+.86*clearAir()));
}
`;

// 星点按天球方向在立方体六面分区。角度相同的视线命中相同的星点；只随模拟时刻公转，
// 不随相机平移、窗口大小或重绘次数重新抽签。亮星与细星使用不同尺度，边缘按单像素覆盖率过滤。
const stars=`
vec3 starHash(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
vec3 lights(vec2 face,float count,float side,float chance,float pixel,float width){
 vec2 p=face*count;
 vec3 h=starHash(vec3(floor(p),side+count));
 float brightness=clamp(1.-h.z/chance,0.,1.);
 vec2 delta=(fract(p)-.105-.79*h.xy)/count;
 float r2=dot(delta,delta);
 float aperture=width*(.41+.59*brightness);
 float radius=aperture*aperture+.34*pixel*pixel;
 float light=exp2(-1.46*r2/radius)+.115*exp2(-.145*r2/radius);
 vec3 tint=mix(vec3(.57,.75,1.),vec3(1.,.84,.674),fract(h.y*82.91));
 return tint*light*brightness*min(1.,1.6*aperture*aperture/radius);
}
float grain(vec2 uv){return texture2D(skyPattern,uv).r-.5;}
vec3 starlight(vec3 d,float pixel){
 // 围绕天极转动，午夜与次日凌晨共用连续的旋转基。银河带、暗尘和星点在同一个坐标系。
 vec3 axis=vec3(0.,.5591929,-.8290376);
 float cosine=-dot(sun,vec3(0.,.8290376,.5591929));
 vec3 v=cosine*d+sun.x*cross(axis,d)+(1.-cosine)*dot(d,axis)*axis;
 vec3 core=vec3(0.,.494,.86946);
 vec3 pole=normalize(vec3(.72,.607,-.345));
 vec2 uv=vec2(dot(v,cross(core,pole)),dot(v,pole));
 float facing=dot(v,core);
 vec2 q=uv*vec2(.077,.144)+vec2(.44,.58)+facing*vec2(.124,.065);
 float swirls=grain(q)+.58*grain(q*2.31)+.35*grain(q*4.93);
 q+=.006*vec2(swirls,grain(q+vec2(.12,.61)));
 mat2 twist=mat2(.804,.595,-.595,.804);
 float fine=grain(twist*q*8.03)+.68*grain(q*16.2)+.48*grain(twist*q*31.7);
 float grit=grain(q*70.3)+.66*grain(q*170.1)+.42*grain(twist*q*358.7);
 float ripples=.56*swirls+.44*fine+.18*grit;
 float du=uv.y+.049*swirls+.018*fine;
 float bulge=pow(max(facing,0.),11.);
 float veil=exp2(-22.*du*du);
 float lane=exp2(-du*du*(153.-89.*bulge));
 float glow=(.28+.72*smoothstep(-.6,.99,facing))*(.55+.95*bulge);
 // 银河亮心两侧保留冷色星云。中央暗带分岔，尺度从宽阔尘埃延伸到只有几像素的细丝。
 float cloud=clamp(.48+1.43*ripples+.36*grit,0.,1.5);
 float split=du+.017+.025*sin(uv.x*9.)+.009*grit;
 float dust=exp2(-1380.*split*split)*(.67+.33*clamp(.66+fine,0.,1.));
 float split2=du-.023+.029*cos(uv.x*15.1+swirls*2.6)-.012*fine;
 dust+=.77*exp2(-1850.*split2*split2)*smoothstep(-.45,.44,-ripples);
 float gas=glow*(.29*veil+.85*lane)*(.48+.94*cloud)*(1.-min(.94,dust*.9));
 vec3 dustColor=mix(vec3(.117,.185,.323),vec3(.345,.269,.248),bulge*clamp(.62+du*4.+.42*swirls,0.,1.));
 vec3 haze=gas*dustColor+vec3(.078,.048,.124)*veil*(.71+ripples);
 vec3 w=abs(v);
 vec3 f=w.x>=max(w.y,w.z)?v.zyx:w.y>=w.z?v.xzy:v.xyz;
 float faceId=w.x>=max(w.y,w.z)?1.:w.y>=w.z?2.:3.;
 vec2 plane=f.xy/abs(f.z);
 float side=faceId*sign(f.z);
 float scale=1./abs(f.z);
 float size=pixel*scale;
 vec3 sparks=lights(plane,37.,side,.016,size,.00135*scale)*1.58;
 sparks+=lights(plane,94.,side,.034+.022*gas,size,.000848*scale)*1.29;
 sparks+=lights(plane,241.,side,.039+.22*gas,size,.000477*scale)*(.84+.42*gas);
 sparks+=lights(plane,461.,side,.024+.29*gas,size,.000234*scale)*(.88+.61*gas);
 return haze+sparks;
}
`;

// 天空在真实山体之前绘制，山脊会自然裁掉日轮。光晕、受光云边与地表使用同一太阳向量。
export const skyWeather=`
${skyLight}
uniform float breeze;
uniform sampler2D skyPattern;
${stars}
float cloud(vec2 p){
 vec2 dr=vec2(.004,.0015)*breeze;
 float billow=texture2D(skyPattern,(p+dr)*.034).r*.55;
 billow+=texture2D(skyPattern,(p-dr)*.085).r*.27;
 billow+=texture2D(skyPattern,(p+dr*.5)*.22).r*.12;
 billow+=texture2D(skyPattern,(p+dr*.3)*.61).r*.06;
 return billow;
}
vec3 weatherSky(vec3 d){
 float px=max(.00023,max(length(dFdx(d)),length(dFdy(d))));
 float y=max(.0,d.y),s=clamp(dot(d,sun),0.,1.);
 float nearSun=pow(s,6.);
 float trans=clearAir();
 float fog=.83*fogBank;
 vec3 edge=skyEdge(d);
 float top=1.-exp(-5.1*y);
 vec3 night=mix(edge,vec3(.025,.051,.116),top);
 night=mix(night,vec3(.012,.013,.051),smoothstep(.12,.74,y));
 night+=vec3(.007,.039,.04)*exp(-98.*(y-.137)*(y-.137));
 vec3 blue=mix(edge,mix(vec3(.215,.465,.653),vec3(.438,.52,.61),weather),top);
 blue=mix(blue,vec3(.08,.204,.355),smoothstep(.12,.94,y)*.76);
 vec3 twilight=mix(vec3(.674,.322,.34),vec3(.985,.42,.151),nearSun);
 twilight=mix(twilight,vec3(.235,.263,.498),smoothstep(.025,.32,y));
 twilight=mix(twilight,vec3(.046,.089,.214),smoothstep(.24,.73,y));
 vec3 horizonColor=mix(edge,twilight,smoothstep(0.,.23,y));
 vec3 sky=mix(night,blue,solar.x);
 sky=mix(sky,horizonColor,solar.z*trans);
 float sep=length(d-sun);
 float halo=exp(-4.7*sep)*.238+exp(-17.*sep)*.30+exp(-71.*sep)*.45;
 sky+=mix(vec3(.91,.76,.53),vec3(.99,.364,.132),solar.z)*halo*trans*smoothstep(-.091,.003,sun.y);
 if(solar.w>.001&&trans>.001&&d.y>.006){
  sky+=starlight(d,px)*solar.w*trans*smoothstep(.006,.20,y);
 }
 // 云影的平移只取累计风程。夜间用同一云层遮星，不让星点浮在雨幕之前。
 vec2 p=d.xz/(.127+y)+vec2(breeze*.014+.42,breeze*.003+.23);
 float cover=cloud(vec2(p.x*.37,p.y*.56)+.3);
 float trace=cloud(p*vec2(.69,.38)+vec2(4.6,1.));
 float shape=cover*.82+trace*.18+.23*weather-.033;
 float opacity=smoothstep(.491,.685,shape)*smoothstep(.008,.092,y);
 vec3 bright=mix(vec3(.95,.947,.92),vec3(1.11,.914,.66),pow(s,3.5));
 vec3 grey=mix(vec3(.53,.61,.70),vec3(.72,.707,.71),nearSun);
 vec3 vapor=mix(bright,grey,smoothstep(.57,.80,shape)*.88);
 vec3 burn=mix(vec3(.30,.232,.373),vec3(1.19,.529,.147),(.34+.66*nearSun)*(.93-.82*smoothstep(.57,.76,shape)));
 burn+=vec3(.36,.415,.243)*nearSun*smoothstep(.41,.64,trace);
 vapor=mix(vapor,burn,solar.z*trans);
 vapor=mix(mix(vec3(.042,.07,.139),edge,.52*exp(-6.*y)),vapor,solar.x);
 sky=mix(sky,vapor,.97*opacity);
 // 把晚霞和晕光的高亮部分柔和压回色域，给日轮保留亮度余量，避免在地平线处融成一团。
 vec2 roll=max(sky.gb-vec2(.667,.356),0.);
 vec2 room=vec2(.158,.143);
 sky.gb+=solar.z*trans*(room*(1.-exp(-roll/room))-roll);
 float disc=1.-smoothstep(.017-px,.017+px,sep);
 vec3 sunColor=mix(vec3(1.,.999,.955),vec3(1.37,1.067,.833),solar.z);
 sky=mix(sky,sunColor,disc*(1.-opacity*mix(.59,.92,weather))*trans*smoothstep(-.058,-.029,sun.y));
 vec3 overcast=mix(vec3(.56,.639,.705),vec3(.206,.284,.371),smoothstep(.005,.78,y));
 overcast+=vec3(.122,.11,.083)*nearSun+(.56-cover)*.44;
 sky=mix(sky,skylit(overcast),rain*.93);
 sky=mix(sky,skylit(overcast*.72+vec3(.36,.377,.388)),snow*.89);
 sky=mix(sky,skylit(vec3(.735,.788,.81)),fog);
 return mix(edge,sky,smoothstep(-.061,.05,d.y)+disc*(1.-smoothstep(-.061,.05,d.y)));
}`;

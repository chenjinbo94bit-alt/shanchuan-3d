import * as THREE from 'three';
import {localIllumination,type LocalSun} from './lighting.ts';
import {sunlight} from './sky.ts';
import {Fabric} from './pilot.ts';
import {Stitch,tone,type XYZ} from './stitch.ts';
import {clamp,mix,ease} from './relief.ts';
import {sequence} from './forest.ts';
import type {MountainWeather} from './weather.ts';

// 曲面按可动关节合并。各部件共用同一束斜阳与天空光，局部坐标用米，颜色与地形材质一样为显示色。
export function animalLight(weather:MountainWeather,pattern:THREE.Texture,lighting?:LocalSun){
 return new THREE.ShaderMaterial({
  uniforms:{...weather.day.uniforms,...lighting?.uniforms,cloud:{value:weather.state.cover},damp:{value:weather.state.rain},pattern:{value:pattern}},
  vertexColors:true,side:THREE.DoubleSide,
  vertexShader:`
  uniform vec3 sun;
  varying vec3 pigment,n,eye,beam,local,world;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   n=normalMatrix*normal;eye=-p.xyz;
   beam=mat3(viewMatrix)*sun;
   local=position;world=(modelMatrix*vec4(position,1.)).xyz;
   float small=1.-smoothstep(.00072,.00096,length(modelMatrix[0].xyz));
   pigment=color*mix(vec3(1.),vec3(.84,.656,.576),small);
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`
  ${sunlight}
  ${localIllumination}
  varying vec3 pigment,n,eye,beam,local,world;
  uniform float cloud,damp;
  uniform sampler2D pattern;
  void main(){
   vec3 normal=normalize(n);
   vec3 v=normalize(eye);
   if(dot(v,normal)<0.)normal=-normal;
   float direct=max(0.,dot(normal,beam));
   float top=.5+.5*dot(normal,viewMatrix[1].xyz);
   float rim=pow(1.-abs(dot(normal,v)),3.)*max(0.,.55-.6*dot(v,beam));
   // 纹理随每个部件移动。顺毛方向拉长纹理，远处用 mip 过滤，避免轮廓随着镜头移动闪烁。
   vec2 p=vec2(local.x+.32*local.z-.14*local.y,local.y-.29*local.z);
   float fleck=texture2D(pattern,p*.046).r-.5;
   p.x+=.009*sin(p.x*13.+p.y*6.)+.012*fleck;
   float tuft=texture2D(pattern,p*vec2(.42,.078)).r-.5;
   float hair=texture2D(pattern,p*vec2(3.15,.394)).r-.5;
   float down=texture2D(pattern,(local.zy+.38*local.xx)*vec2(1.71,.72)).r-.5;
   float coat=smoothstep(.31,.72,pigment.r);
   vec3 diffuse=vec3(.635,.687,.738)*(.56+.57*top);
   vec3 key=vec3(.59,.46,.32)*directTint()*sqrt(direct)*(1.-.82*cloud);
   float shade=shadeAtWorld(world+sun*.000049);
   vec3 c=pigment*(diffuse*(.79+.21*shade)+key*shade)*(1.-.17*damp);
   c*=1.+(.19*fleck+.23*tuft+.48*hair+.31*down)*(.39+.61*coat);
   float spec=pow(max(0.,dot(normal,normalize(v+beam))),42.);
   c+=vec3(.116,.11,.105)*spec*(1.-coat)*(1.+.65*damp);
   c-=max(vec3(0.),c-.83)*.43;
   c+=vec3(1.,.82,.52)*rim*(.175-.12*cloud)*shade;
   c+=headlight(pigment,world)*2.;
   gl_FragColor=vec4(skylit(mix(c,vec3(.58,.681,.755),smoothstep(.025,.31,length(eye))*.65)),1.);
  }`
 });
}

const tau=Math.PI*2;
const sand=0xb57d40,ochre=0x996532,brown=0x6a432d;
const horn=0x392a23,hoof=0x312521,ink=0x19161b;
function oval(g:Fabric,x:number,y:number,z:number,a:number,b:number,c:number,color:number,tilt=0){
 g.patch(14,12,(u,v)=>{
  const t=tau*v,r=Math.sqrt(1-(2*u-1)**2);
  const dx=(2*u-1)*a,dy=b*r*Math.cos(t);
  return [x+dx*Math.cos(tilt)-dy*Math.sin(tilt),y+dy*Math.cos(tilt)+dx*Math.sin(tilt),z+c*r*Math.sin(t),color];
 });
}

type Section=[number,number,number,number];
// 每个纵向截面给出前后位置、背侧、腹侧和半宽。插值同时约束皮肤、绒毛根部和面部器官，
// 头部俯仰时额头、鼻梁、嘴角保持连续；避免用多个相交球体拼出动物的侧面。
function contour(shape:Section[],x:number,t:number):XYZ{
 let i=0;while(i<shape.length-2&&x>shape[i+1][0])i++;
 const a=shape[i],b=shape[i+1],u=clamp((x-a[0])/(b[0]-a[0]));
 const hermite=(k:number)=>{
  const l=shape[Math.max(0,i-1)],r=shape[Math.min(i+2,shape.length-1)];
  const d=(b[0]-a[0])*u*(1-u);
  return mix(a[k],b[k],ease(u))+d*((1-u)*(b[k]-l[k])/(b[0]-l[0])-u*(r[k]-a[k])/(r[0]-a[0]));
 };
 const top=hermite(1),low=hermite(2);
 return [x,mix(low,top,.5+.5*Math.cos(t)),hermite(3)*Math.sin(t)];
}
const blend=(a:number,b:number,v:number)=>{
 const channel=(n:number)=>Math.round(mix(a>>n&255,b>>n&255,clamp(v)))<<n;
 return channel(0)+channel(8)+channel(16);
};
function coat(g:Fabric,base:XYZ,bend:XYZ,length:number,width:number,c:number,s:number){
 const [x,y,z]=base;
 g.patch(1,3,(u,v)=>{
  const side=(u-.5)*width*(1-v*v);
  return [x+v*bend[0]+side,y-length*v+Math.sin(v*3.14)*bend[1],
   z+s*(v*bend[2]+.0107*Math.sin(v*3.6)+side*.16),tone(c,1-.19*v)];
 });
}

const trunk:Section[]=[
 [-.862,.023,-.027,.026],[-.794,.238,-.237,.206],[-.65,.367,-.315,.324],
 [-.515,.412,-.301,.349],[-.309,.407,-.312,.346],[-.14,.418,-.354,.382],
 [.065,.459,-.373,.388],[.222,.509,-.351,.374],[.389,.553,-.31,.342],
 [.484,.541,-.306,.337],[.609,.453,-.259,.289],[.713,.372,-.181,.226],[.798,.114,-.061,.013]
];
function bodyColor(x:number,y:number,t:number){
 const l=clamp(.47+y*.93+.064*Math.sin(x*16+Math.sin(t*8)));
 const base=blend(0x85512b,0xedc98a,l);
 const sunlight=blend(base,0xffebbe,ease(clamp((y-.126+x*.11)*2.27)));
 return blend(sunlight,0x87522f,.55*ease(clamp((.993-Math.abs(Math.cos(t)))*-121+1))*(y>0?1:0));
}

function takinBody(){
 const g=new Stitch(),rand=sequence(978312);
 g.patch(84,68,(u,v)=>{
  const angle=tau*v;
  const [x,y,z]=contour(trunk,mix(-.862,.798,u),angle);
  const wrinkle=.0041*Math.sin(angle*6.62+u*29.6)+.0023*Math.cos(u*77.5);
  return [x,y+wrinkle,z+Math.sin(angle)*wrinkle,bodyColor(x,y,angle)];
 });
 for(const s of [-1,1]){
  // 后腿肌肉向腰身收窄，前肩外侧形成胸带。短绒覆盖交界，腹下长毛分层、减薄至毛尖。
  oval(g,-.52,-.06,.155*s,.245,.336,.179,0xb8844d,.15);
  oval(g,.405,-.024,.164*s,.205,.36,.203,0xce984e,.26);
  for(let i=0;i<2770;i++){
   const t=.06+rand()*2.71,x=-.815+rand()*1.535;
   const [bx,y,z]=contour(trunk,x,t*s);
   const fringe=clamp((t-1.15)*1.26),shoulder=Math.exp(-((x-.35)**2)*16);
   const drop=(.045+.074*rand()+.163*fringe)*(.64+.46*rand())*(1-.23*shoulder);
   const delta=(.026+.063*rand())*(.31+.75*Math.cos(t));
   const c=tone(bodyColor(x,y,t),.84+rand()*.28);
   coat(g,[bx,y,z],[-.017-rand()*.048,-.007-rand()*.01,delta],drop,.003+rand()*.014,c,s);
  }
  for(let k=0;k<207;k++){
   const x=-.73+rand()*1.18,t=rand()*.22;
   const base=contour(trunk,x,t*s);
   coat(g,base,[-.057,.027,.022],.004,.004,k%3?0x986139:0xe6bd7c,s);
  }
 }
 return g.build();
}

const face:Section[]=[
 [-.17,.301,-.264,.228],[-.018,.345,-.273,.304],[.104,.307,-.264,.27],[.26,.253,-.247,.205],
 [.366,.266,-.234,.21],[.452,.253,-.206,.195],[.537,.228,-.196,.188],[.606,.19,-.201,.179],
 [.674,.146,-.212,.155],[.755,.081,-.247,.136],[.838,-.016,-.31,.143],
 [.925,-.125,-.348,.134],[.975,-.19,-.337,.096],[.997,-.244,-.272,.012]
];
function faceColor(x:number,y:number,t:number){
 const blaze=.052*Math.cos(3*t)+.03*Math.sin(t*6.9+y*11);
 const mask=clamp((x-.63+.07*Math.sin(t*4.71)-y*.23)*4.66);
 const base=blend(0xba8143,0xffe9b2,clamp(.5+1.65*y+blaze));
 const muzzle=blend(base,0x513323,mask);
 return blend(muzzle,0x2c2221,clamp((x-.83-.031*Math.cos(t*3.1)-y*.19)*9));
}
function takinHead(){
 const g=new Stitch(),rand=sequence(48226);
 g.patch(88,64,(u,v)=>{
  const t=v*tau;
  const [x,y,z]=contour(face,mix(-.17,.997,u),t);
  return [x,y,z,faceColor(x,y,t)];
 });
 for(const s of [-1,1]){
  for(let i=0;i<1310;i++){
   const x=-.079+rand()*.932,t=rand()*2.8;
   const [bx,y,z]=contour(face,x,t*s);
   if(x>.493&&x<.679&&t>1.04&&t<1.77)continue;
   const mane=clamp((.59-x)*3),drop=(.023+rand()*.027)*(1+2.2*mane);
   const c=tone(faceColor(x,y,t),.81+rand()*.33);
   coat(g,[bx,y,z],[-.029-rand()*.024,-.004,.014+.031*Math.cos(t)],drop,.003+rand()*.007,c,s);
  }
  // 黑色鼻镜两侧的鼻翼、槽沟、下唇和短须跟随同一头骨旋转。
  oval(g,.920,-.205,.097*s,.067,.047,.034,0x2e2321,-.701);
  oval(g,.936,-.198,.118*s,.045,.018,.019,0x100f13,-.69);
  g.cord([[.89,-.178,.132*s],[.915,-.167,.131*s],[.942,-.193,.126*s],[.967,-.221,.113*s]],
   [.002,.005,.004,.002],0x624a40);
  g.cord([[.782,-.224,.084*s],[.831,-.263,.107*s],[.9,-.298,.122*s],[.959,-.309,.101*s],[.986,-.294,0]],.0046,ink);
  for(let i=0;i<27;i++){
   const x=.84+.104*rand(),y=-.229-.053*rand();
   const z=(.102+.029*rand())*s;
   g.cord([[x,y,z],[x+.009,y-.013,z+.018*s],[x+.015,y-.035,z+.028*s]],[.001,.00074,.00012],0xd6b780,1,4);
  }
  // 眼窝内压，横向瞳孔及细小高光只在侧面靠近时显现。
  oval(g,.579,.038,.168*s,.079,.056,.02,0x764522,-.26);
  oval(g,.592,.044,.185*s,.05,.027,.013,0x382422,-.24);
  oval(g,.597,.045,.196*s,.028,.02,.011,0x1b1311,-.14);
  oval(g,.6,.046,.204*s,.018,.016,.004,0x885024,-.14);
  oval(g,.6,.046,.208*s,.016,.006,.002,0x080811,-.16);
  oval(g,.609,.055,.21*s,.004,.003,.002,0xf7ebc7);
  g.cord([[.527,.074,.171*s],[.568,.086,.19*s],[.615,.078,.182*s],[.664,.047,.145*s]],
   [.007,.022,.018,.004],0xd5a14f);
  // 耳廓向外张开，浅色耳缘围住深色内耳，避免近看像圆筒。
  g.patch(23,24,(u,v)=>{
   const t=tau*v,r=Math.sqrt(Math.sin(Math.PI*u));
   const inside=Math.cos(t)>.06;
   const x=.359-.139*u+.033*Math.cos(t)*r;
   return [x,.056+.034*u+.069*Math.sin(t)*r,s*(.126+.273*u+.022*r*Math.cos(t)),
    inside?0x986335:0xd9a963];
  });
  // 角根沿颅顶向两侧低垂，随后外翻上扬，末端向后弯。锥度与环脊均在真实曲面上。
  g.patch(76,24,(u,v)=>{
   const t=tau*v,r=.078*(1-u**1.45)*(.975+.039*Math.cos(u*138));
   const a=2.73*u-.24;
   const x=.469+.027*Math.sin(Math.PI*u)-.113*u**2;
   const y=.174-.045*Math.sin(4.8*u)+.197*u**2;
   const z=.095+.261*Math.sin(2.376*u);
   const c=blend(0x725443,0x201b19,clamp(u*1.62));
   return [x+r*Math.cos(t),y+r*Math.sin(t)*Math.cos(a),s*(z-r*Math.sin(t)*Math.sin(a)),
    tone(c,1+.142*Math.cos(u*138))];
  });
 }
 oval(g,.857,-.308,0,.132,.036,.084,0x372623,-.31);
 return g.build();
}

function limb(upper:boolean){
 const g=new Fabric();
 g.patch(18,13,(u,v)=>{
  const t=tau*v;
  const r=upper?.156*(1-.48*u)+.027*Math.sin(4*u):.067-.018*Math.sin(u*3.37);
  const c=upper?u<.3?sand:u<.7?ochre:brown:u<.4?brown:horn;
  return [r*1.12*Math.cos(t),.081-1.147*u,r*Math.sin(t),c];
 });
 return g.build();
}

export function takinParts(){
 const tail=new Fabric(),foot=new Fabric();
 oval(tail,-.058,-.106,0,.046,.175,.043,sand,-.34);
 oval(tail,-.113,-.249,0,.049,.084,.051,ochre,-.13);
 for(const s of [-1,1])oval(foot,.026,.044,.035*s,.093,.047,.037,hoof,-.076);
 return {body:takinBody(),head:takinHead(),tail:tail.build(),upper:limb(true),lower:limb(false),foot:foot.build()};
}

// 金雕沿局部 -Z 滑翔。内翼次级飞羽相互叠盖，腕部以外的长羽各自有弯度和开叉，
// 上下两层覆羽贴着翼梁，改变攻角后从地面仰望也能读出扇形与肩部厚度。
const dusk=0x322221,wing=0x50382b,honey=0xbd803e,quill=0x836044;
function feather(g:Fabric,x:number,z:number,dx:number,dz:number,width:number,color:number,bend:number,height=0,hand=false){
 const len=Math.hypot(dx,dz);
 g.patch(8,10,(u,v)=>{
  const q=2*u-1,curve=(hand?.022:.006)*v*v;
  const w=width*(1-.28*v)*(1-.73*v**7)*Math.sqrt(1-v**16);
  const offset=(q*w*(q>0?.82:1.12)+curve);
  const y=height+.009*(1-q*q)+bend*v*v-.003*q;
  const barb=.97+.073*Math.cos(55*v-15*Math.abs(q));
  const dye=blend(color,0x160f12,(v-.64)*2.57);
  return [x+v*dx+offset*dz/len,y,z+v*dz-offset*dx/len,q===0?blend(dye,quill,.44):tone(dye,barb)];
 });
}
export function eagleParts(){
 const body=new Stitch(),arm=new Fabric(),hand=new Fabric(),tail=new Fabric();
 const rnd=sequence(12741);
 body.patch(43,28,(u,v)=>{
  const r=(.074+.041*Math.sin(u*Math.PI))*Math.sqrt(1-(2*u-1)**6);
  const z=-.312+.637*u,a=tau*v;
  const y=.044-.068*Math.sin(u*3.68)+r*Math.cos(a);
  const c=blend(wing,dusk,.5-.46*Math.cos(a)+.35*u);
  return [r*Math.sin(a),y,z,c];
 });
 // 后颈金褐色披羽向肩背展开，胸腹深褐。喙尖下折，亮色只留在蜡膜与嘴角。
 oval(body,0,.052,-.198,.086,.088,.138,0x9c652c);
 oval(body,0,.057,-.277,.077,.076,.081,0x5d3922);
 for(let i=0;i<362;i++){
  const a=tau*rnd(),z=-.293+.43*rnd();
  const fore=z<-.133;
  const r=fore?.075:.101;
  const d=r*(.96+.13*rnd()),y=fore?.059:-.008;
  const c=tone(fore?blend(honey,0x593a25,.38-.44*Math.cos(a)):wing,.71+.53*rnd());
  body.patch(2,3,(u,v)=>{
   const theta=a+(u-.5)*.29*(1-v*v);
   const q=d+.009*Math.sin(v*Math.PI);
   return [q*Math.sin(theta),y+q*Math.cos(theta)-(fore?.027:.009)*v,z+.071*v,c];
  });
 }
 for(const s of [-1,1]){
  oval(body,s*.058,.073,-.306,.016,.021,.027,0x271c19);
  oval(body,s*.069,.072,-.315,.011,.012,.015,0xbe792d);
  oval(body,s*.077,.072,-.317,.007,.009,.01,ink);
  oval(body,s*.083,.075,-.32,.0026,.003,.0024,0xffedc3);
  body.cord([[.058*s,.088,-.328],[.078*s,.099,-.307],[.073*s,.094,-.264]],[.009,.01,.005],0x916233);
  body.cord([[s*.047,.049,-.306],[s*.038,.042,-.353],[s*.023,.039,-.378]],[.004,.009,.005],0xd39631);
  oval(body,s*.054,-.072,.137,.034,.044,.081,wing);
  for(let k=0;k<3;k++)body.cord([[s*.046,-.091,.163],[s*(.044+.009*k),-.093,.208],
    [s*(.043+.008*k),-.098,.24],[s*.046,-.078,.254]],[.008,.007,.005,.001],k===2?0x402518:0x99642e);
 }
 body.patch(23,18,(u,v)=>{
  const r=.036*Math.sqrt(1-u**2);
  return [r*Math.cos(tau*v),.06-.078*u**4+r*.78*Math.sin(tau*v),-.319-.096*u+.024*u**6,
   u<.37?0xe7a136:u<.53?0x7f6442:0x302a28];
 });
 for(let i=-5;i<=5;i++){
  const a=i/5;
  feather(tail,.041*a,0,.14*a,.32-.047*a*a,.033,i%2?dusk:wing,-.031,0);
  feather(tail,.024*a,0,.103*a,.162-.028*a*a,.026,quill,-.019,.014);
 }
 arm.patch(27,20,(u,v)=>{
  const t=v*tau,r=.124+.034*Math.sin(Math.PI*u);
  return [u*.54,.038*Math.sin(t)*(1-.52*u)+.021*Math.sin(3*u),r*Math.cos(t)-.065*u,
    Math.cos(t)>.25?dusk:Math.cos(t)<-.67?quill:wing];
 });
 for(let i=0;i<16;i++){
  const u=i/15;
  feather(arm,u*.522,.009-.063*u,.021+.059*u,.23-.034*u*u,.036,tone(wing,.79+.24*rnd()),-.018);
 }
 for(const side of [-1,1])for(let band=0;band<3;band++)for(let i=0;i<21;i++){
  const u=(i+.21*band)/21,z=.024-.062*u-.052*band;
  const y=side*(.026+band*.009)+.015*Math.sin(Math.PI*u);
  const c=blend(0x493227,0x89603b,rnd()*.63+band*.12);
  feather(arm,u*.518,z,.054,.14-.024*band,.025,c,-.016*side,y);
 }
 hand.patch(16,14,(u,v)=>{
  const w=.142-.086*u;
  return [u*.232,.023*Math.sin(Math.PI*v),-.04*u+w*(2*v-1),v<.5?quill:wing];
 });
 for(let i=0;i<10;i++){
  const a=i/9;
  feather(hand,.085*(1-a),-.099+.195*a,.396+.102*Math.sin(a*4.66)-.247*a*a,
   -.156+.346*Math.sin(a*1.916),.044,i<6?dusk:wing,.095*(1-a)-.019,.0,true);
 }
 for(const side of [-1,1])for(let k=0;k<2;k++)for(let i=0;i<16;i++){
  const u=i/15;
  feather(hand,.033+.028*k,-.11+.213*u,.214-.05*k,-.016+.143*u,.028,
   tone(wing,.85+rnd()*.55),.017*(1-u),(.022+k*.01)*side);
 }
 return {body:body.build(),arm:arm.build(),hand:hand.build(),tail:tail.build()};
}

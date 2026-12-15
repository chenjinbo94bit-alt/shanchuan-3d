import {CatmullRomCurve3,Vector3} from 'three';
import {clamp,ease,mix,type Relief} from './relief.ts';

export type Mode='follow'|'overview'|'orbit';
export type Shot={x:number,z:number,y:number,yaw:number,pitch:number,range:number,u:number,v:number};
export const duration=96;
export const sampleCount=2048;
export const angle=Math.PI/180;
export const fov=47;

// 这些点是地形图上的摄影构图中心，特意跨越谷地，以便看到山脊两侧的高差。没有使用徒步轨迹、路口或营地数据。
const centers=[
 [1081,1289],[1115,1301],[1173,1279],[1204,1257],[1259,1242],[1323,1254],
 [1361,1301],[1414,1326],[1450,1348],[1516,1305],[1547,1320],
 [1594,1362],[1630,1380],[1674,1383],[1720,1354],[1751,1358],[1799,1370],
 [1855,1311],[1921,1329],[1971,1302],[2024,1271],[2052,1262],[2077,1238]
];

const scenes=[
 {k:0,name:'鳌山',title:'鳌山',theme:'西端群峰',caption:'从鳌山向东望去，宽缓的山顶在山脊尽头收窄，沟谷向两侧展开。'},
 {k:5,name:'高山草甸',title:'云上草甸',theme:'垂直带谱',caption:'林带之上，低矮灌丛与高山草甸相间。短暂的生长季，让这里的植被格外脆弱。'},
 {k:9,name:'深切河谷',title:'秦岭深谷',theme:'山脊与鞍部',caption:'两座高峰之间，脊线下凹成鞍部。沿坡向下看，支沟汇入更深的河谷。'},
 {k:16,name:'高山石海',title:'石海与刃脊',theme:'冰缘地貌',caption:'寒冻风化使岩体破碎，大片岩块铺成石海。换个角度，还能看见山脊薄如刀刃。'},
 {k:22,name:'拔仙台',title:'太白山 · 拔仙台',theme:'秦岭主峰',caption:'冰斗和角峰留住了古冰川的印记。保护区资料记载，拔仙台海拔 3,771.2 米。'}
];

// 按观景转折编排运镜，数值依次为播放秒、方位角、俯角、视距、焦点横向及纵向位置。
// 翻过鳌山东侧高脊要提前抬高摄影机，进入鞍部后从另一侧斜看谷底。这些调度只影响相机。
const framing=[
 [0,53,16,5.55,.38,.516],[8,38,15,4.2,.40,.51],[14,49,21,4.5,.42,.5],
 [22,91,54,5.6,.48,.419],[25,114,53,5.5,.5,.395],[31,148,29,4.8,.585,.455],
 [36,154,15,5.35,.61,.535],[42,148,34,5.3,.57,.427],[46,123,30,4.85,.52,.415],
 [54,62,15,4.95,.415,.51],[62,121,30,4.2,.53,.43],[68,117,34,4.3,.53,.43],
 [74,89,24,5.3,.46,.47],[82,52,15,5.5,.415,.517],[88,36,15,4.65,.38,.51],
 [96,64,18,3.75,.48,.48]
];

function frameAt(t:number){
 const time=clamp(t)*duration;
 let i=0;
 while(i<framing.length-2&&framing[i+1][0]<time)i++;
 const a=framing[Math.max(i-1,0)],b=framing[i],c=framing[i+1],d=framing[Math.min(i+2,framing.length-1)];
 const span=c[0]-b[0],u=(time-b[0])/span;
 // 非等时长关键帧按秒计算切线，章间的角速度连续；端点自然缓入缓出。
 return b.map((n,k)=>{
  const v=b===a?0:(c[k]-a[k])/(c[0]-a[0]);
  const w=c===d?0:(d[k]-b[k])/(d[0]-b[0]);
  return mix(n,c[k],ease(u))+span*u*(1-u)*((1-u)*v-u*w);
 });
}

export class Journey{
 readonly focus:Vector3[]=[];
 readonly targets:Vector3[]=[];
 readonly scenes:(typeof scenes[number]&{t:number})[];

 constructor(terrain:Relief){
  const keys=centers.map(pair=>{
   const {x,z}=terrain.fromRaster(pair[0],pair[1]);
   return new Vector3(x,0,z);
  });
  const curve=new CatmullRomCurve3(keys,false,'centripetal');
  curve.arcLengthDivisions=sampleCount*2;
  // 以水平弧长采样，避免曲线控制点间距不同导致播放忽快忽慢。剖面与画面上移动的光点只读这组高程。
  for(let i=0;i<=sampleCount;i++){
   const p=curve.getPointAt(i/sampleCount);
   p.y=terrain.height(p.x,p.z);
   this.focus.push(p);
  }
  this.scenes=scenes.map(s=>{
   const key=keys[s.k];
   let best=Infinity,t=0;
   this.focus.forEach((p,i)=>{
    const d=(p.x-key.x)**2+(p.z-key.z)**2;
    if(d<best){best=d;t=i/sampleCount;}
   });
   return {...s,t};
  });

  // 平滑只作用于摄影机，保留原始地表和读数。端点用延拓样点，避免俯冲、回弹和突然变向。
  for(let i=0;i<=sampleCount;i++){
   const avg=new Vector3();
   let weight=0;
   for(let j=-84;j<=84;j+=3){
    const f=.5+.5*Math.cos(Math.PI*j/85);
    avg.addScaledVector(this.focus[clamp(i+j,0,sampleCount)],f);
    weight+=f;
   }
   this.targets.push(avg.multiplyScalar(1/weight));
  }
 }

 at(t:number,points=this.focus){
  const u=clamp(t)*sampleCount,i=Math.min(Math.floor(u),sampleCount-1);
  return points[i].clone().lerp(points[i+1],u-i);
 }

 chapter(t:number){
  // 章节围绕代表性观察位置划分，让播放接近主峰时就能读到终章。
  const i=this.scenes.findIndex((s,index)=>index>0&&t<(s.t+this.scenes[index-1].t)*.5);
  return i===-1?this.scenes.length-1:Math.max(0,i-1);
 }

 follow(t:number,gain:number,aspect:number):Shot{
  const a=this.at(t,this.targets);
  const [,yaw,pitch,range,u,v]=frameAt(t);
  const vertical=1-ease(clamp((aspect-.55)/.65));
  return {x:a.x,z:a.z,y:a.y*gain+.035,yaw:yaw*angle,pitch:pitch*angle,
   range:range*(1+.12*vertical),u:mix(u,.5,vertical*.57),v:v-.055*vertical};
 }

 overview(gain:number,aspect:number):Shot{
  const tall=aspect<.92;
  // 竖屏令山脊沿画面对角线延伸；避免为容纳横向山脉把相机拉到栅格之外。
  const yaw=(tall?64:6)*angle,pitch=(tall?52:41)*angle;
  const halfFov=Math.tan(fov*angle/2);
  const shot={x:-.5,z:.8,y:3.2*gain,yaw,pitch,range:0,u:tall?.418:.5,v:tall?.357:.435};
  let fit=0;
  for(const s of this.scenes){
   const p=this.at(s.t),x=p.x-shot.x,z=p.z-shot.z,dy=p.y*gain-shot.y;
   const right=x*Math.cos(yaw)+z*Math.sin(yaw),fwd=x*Math.sin(yaw)-z*Math.cos(yaw);
   const up=fwd*Math.sin(pitch)+dy*Math.cos(pitch);
   const front=fwd*Math.cos(pitch)-dy*Math.sin(pitch);
   fit=Math.max(fit,Math.max(Math.abs(right)/(aspect*(tall?.594:.82)),Math.abs(up)/(tall?.356:.52))/halfFov-front);
  }
  return {...shot,range:Math.max(fit,20)};
 }
}

export function blendShot(a:Shot,b:Shot,t:number):Shot{
 const f=ease(clamp(t)),p=(v:number,w:number)=>mix(v,w,f);
 const turn=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
 return {x:p(a.x,b.x),z:p(a.z,b.z),y:p(a.y,b.y),yaw:a.yaw+f*turn,
         pitch:p(a.pitch,b.pitch),range:p(a.range,b.range),u:p(a.u,b.u),v:p(a.v,b.v)};
}

// 在相机眼位和相邻三个采样点检查离地间隙。近地自由观察不允许越过山体或翻转。
// 调整仰角而非抬升目标点，用户在放大、换视角时仍围绕同一观景中心。
export function eye(shot:Shot,field:Relief,gain:number){
 const dx=-Math.sin(shot.yaw),dz=Math.cos(shot.yaw);
 const dist=Math.cos(shot.pitch)*shot.range;
 let rise=Math.sin(shot.pitch)*shot.range;
 for(const f of [.38,.61,.82,1]){
  const h=field.height(shot.x+dx*dist*f,shot.z+dz*dist*f)*gain;
  rise=Math.max(rise,(h+.13-shot.y)/f);
 }
 return new Vector3(shot.x+dx*dist,shot.y+rise,shot.z+dz*dist);
}

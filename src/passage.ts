import {toWorld} from './scene-geo.ts';

type Pair=[number,number];
export type Journey='everest'|'yangtze'|'free';
export interface Viewpoint {x:number;z:number;radius:number;pitch:number;yaw:number;channel?:Pair}
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x));

// 只缓动相机焦点，真实高程和避障仍直接读网格。临界阻尼的解析解按实际秒数推进，
// 约 0.7 秒消化 95% 的高度差，避免瓦片替换或跨过山脊时的高度差直接变成单帧位移。
export class FlightHeight {
 private last?:number;
 private height=0;
 private velocity=0;
 moving=false;

 reset(){
  this.last=undefined;this.velocity=0;this.moving=false;
 }
 sample(ground:number,time:number){
  if(this.last===undefined)this.height=ground;
  // 后台恢复或静止时补到新地形，也要从当前画面起步，不能把停留时间算成一次大步。
  const dt=Math.min(.05,Math.max(0,time-(this.last??time))/1000);
  this.last=time;
  const rate=6.5,decay=Math.exp(-rate*dt),offset=this.height-ground;
  const travel=(this.velocity+rate*offset)*dt;
  this.height=ground+(offset+travel)*decay;
  this.velocity=(this.velocity-rate*travel)*decay;
  this.moving=Math.abs(this.height-ground)>.0001||Math.abs(this.velocity)>.001;
  if(!this.moving){this.height=ground;this.velocity=0;}
  return this.height;
 }
}

// 两种河网均按共享端点恢复主干。公开版在金沙江有一处原始断点，宜宾换源时
// 又有约 2.13 个墨卡托千米的偏差。接缝仅用于过渡镜头，不写回地图或放宽其它段。
export function riverPath(lines:Pair[][],source:'local'|'pages'='local'){
 const limits=source==='pages'?[1,2.2]:[1];
 const starts=new Map<string,Pair[]>(),ends=new Set<string>();
 for(const l of lines){
  if(l.length<2||starts.has(l[0].join()))throw Error('长江主干存在空段或分汊');
  starts.set(l[0].join(),l);ends.add(l.at(-1)!.join());
 }
 const heads=[...starts.keys()].filter(k=>!ends.has(k));
 if(heads.length!==limits.length+1)throw Error('长江主干起止点不唯一');
 heads.sort((a,b)=>starts.get(a)![0][0]-starts.get(b)![0][0]);
 const path:Pair[]=[];
 for(const [i,head] of heads.entries()){
  let key=head;
  if(path.length&&gap(path.at(-1)!,starts.get(key)![0])>limits[i-1])throw Error('长江主干数据接缝过大');
  path.push(starts.get(key)![0]);
  while(starts.has(key)){
   const line=starts.get(key)!;
   starts.delete(key);
   for(let i=1;i<line.length;i++)path.push(line[i]);
   key=line.at(-1)!.join();
  }
 }
 if(starts.size)throw Error('长江主干有未连接河段');
 return path;
}
const gap=(a:Pair,b:Pair)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// 经纬度只用来找主干上的观景点。按整段河谷安排朝向和视距，给下游转弯和收尾留出减速时间。
export const reaches=[
 {t:0,label:'高原源区',at:[90.68,34.26],radius:490,yaw:-82},
 {t:.14,label:'通天河',at:[97.06,33.17],radius:270,yaw:-94},
 {t:.29,label:'金沙江',at:[100.24,27.56],radius:255,yaw:-98},
 {t:.45,label:'宜宾',at:[104.63,28.77],radius:228,yaw:-77},
 {t:.52,label:'重庆',at:[106.56,29.54],radius:175,yaw:-72},
 {t:.64,label:'峡江',at:[109.48,31.02],radius:100,yaw:-72},
 {t:.73,label:'三峡',at:[110.7781291,30.9506535],radius:42,yaw:-82},
 {t:.79,label:'宜昌',at:[111.29,30.68],radius:132,yaw:-87},
 {t:.87,label:'武汉',at:[114.31,30.59],radius:262,yaw:-85},
 {t:.94,label:'南京',at:[118.67,32.02],radius:275,yaw:-82},
 {t:1,label:'长江口',at:[122.36,30.98],radius:312,yaw:-82}
];

// 132 秒内每 0.33 秒取一个河道坐标。前后各约 4 秒的权重在窗口边缘平滑归零，
// 避免折点进入和滑出取景范围时改变横移速度。只处理摄影机轨迹，不修改河道数据。
const intervals=400,reachWindow=12;
const weight=(offset:number)=>Math.max(0,1-(offset/reachWindow)**2)**3;
function riverSection(t:number){
 const i=Math.max(1,reaches.findIndex(s=>s.t>=t));
 const a=reaches[i-1],b=reaches[i];
 return {i,a,b,f:(t-a.t)/(b.t-a.t)};
}

export class RiverCamera {
 private distance:number[]=[0];
 private markers:number[];
 private points:Pair[];
 private track:Pair[];
 private offsets:Pair[];
 constructor(points:Pair[]){
  this.points=points;
  for(let i=1;i<points.length;i++)this.distance.push(this.distance[i-1]+gap(points[i-1],points[i]));
  this.markers=reaches.map(({at,t})=>{
   if(t===0)return 0;
   if(t===1)return this.distance.at(-1)!;
   const anchor=toWorld(at[0],at[1]);
   let best=Infinity,index=0;
   for(let i=0;i<points.length;i++){
    const distance=gap(anchor,points[i]);
    if(distance<best){index=i;best=distance;}
   }
   return this.distance[index];
  });
  if(this.markers.some((d,i)=>i>0&&d<=this.markers[i-1]))throw Error('长江观景点未按上下游排列');
  this.track=Array.from({length:intervals+1},(_,j)=>{
   const {i,f}=riverSection(j/intervals);
   return this.channel(i,f);
  });
  // 对称取景会切过河弯。把观景点的偏移平滑分摊到附近，确保播放、拖动与跳章命中同一个真实坐标。
  this.offsets=reaches.map(({t},i)=>{
   const [x,z]=this.focus(t),p=this.at(this.markers[i]);
   return [p[0]-x,p[1]-z];
  });
 }
 private channel(i:number,f:number){
  return this.at(this.markers[i-1]+(this.markers[i]-this.markers[i-1])*f);
 }
 private at(d:number):Pair{
  const a=this.distance;
  let left=0,right=a.length-1;
  d=Math.max(0,Math.min(a[right],d));
  while(right-left>1){const mid=(left+right)>>1;if(a[mid]<=d)left=mid;else right=mid;}
  const p=this.points[left],q=this.points[right],f=(d-a[left])/(a[right]-a[left]||1);
  return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
 }
 private focus(t:number):Pair{
  const center=t*intervals;
  let x=0,z=0,total=0;
  for(let j=Math.ceil(center-reachWindow);j<=center+reachWindow;j++){
   // 首尾镜像取样，让起飞和抵达时的速度自然降到零。
   const p=this.track[j<0?-j:j>intervals?2*intervals-j:j],w=weight(j-center);
   x+=p[0]*w;z+=p[1]*w;total+=w;
  }
  return [x/total,z/total];
 }
 view(time:number){
  const t=clamp(time),{i,a,b,f}=riverSection(t),u=smooth(f);
  const radius=a.radius*(b.radius/a.radius)**u,yaw=a.yaw+(b.yaw-a.yaw)*u;
  let [x,z]=this.focus(t);
  for(const k of [i-1,i]){
   const w=weight((t-reaches[k].t)*intervals);
   x+=this.offsets[k][0]*w;z+=this.offsets[k][1]*w;
  }
  const pitch=49+14*(1-smooth((radius-40)/180));
  // 平滑后的焦点可能在岸坡上。纵向跟随仍参考该时刻的真实河道，避免飞过每道山梁都抬头再低头。
  return {x,z,radius,pitch,yaw,channel:this.channel(i,f),caption:f<.5?a.label:b.label};
 }
}

// 飞越终点与搜索定位使用同一个镜头。负方位角朝绒布冰川一侧，极角大于 90° 时由山腰向上看。
// 半径按投影坐标计算，海拔和相机净空仍由当前地形网格给出。
export const northFace={radius:15.2,pitch:96,yaw:-132};

export function summitWeight(x:number,z:number,distance:number,peak:Pair){
 const gap=Math.hypot(x-peak[0],z-peak[1]);
 return (1-smooth((gap-9)/10))*(1-smooth((distance-23)/36));
}

export function summitView(time:number,peak:Pair){
 const u=smooth(time),start=toWorld(102.6,33.5);
 const {radius:finish,pitch,yaw}=northFace;
 const radius=finish*Math.exp(Math.log(8800/finish)*(1-smooth(time/.94)));
 // 先沿山脉转向北壁。等焦点收敛到峰顶、地形已经回到真实倍率，再压低镜头，避免低空横穿山体。
 const a=(radius-finish)/(8800-finish),approach=smooth((time-.66)/.31);
 return {x:peak[0]+(start[0]-peak[0])*a,z:peak[1]+(start[1]-peak[1])*a,
  radius,pitch:39+22*u+(pitch-61)*approach,yaw:yaw*smooth((time-.1)/.9),
  caption:time<.21?'中国山川':time<.45?'青藏高原':time<.72?'喜马拉雅山脉':'珠穆朗玛峰'};
}

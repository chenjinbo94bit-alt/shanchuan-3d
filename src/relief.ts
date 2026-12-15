// 高层级会在水面附近出现少数正、负孤立尖峰。只在局部极值明显脱离周围分布时，
// 选择窗口内真实存在的中位样本参与显示。原瓦片、条目海拔和独立剖面都不改写。
export function screenHeights(raw:Float32Array,z:number,spacingMetres:number){
 let heights=raw,count=0;
 if(z<10)return {heights,count};
 const threshold=Math.max(160,spacingMetres*3);
 const window=new Float32Array(25);
 for(let y=2;y<254;y++)for(let x=2;x<254;x++){
  const i=y*256+x,h=raw[i];
  const neighbourMean=(raw[i-2]+raw[i+2]+raw[i-512]+raw[i+512])*.25;
  if(Math.abs(h-neighbourMean)<threshold*.68)continue;
  let n=0;
  for(let v=i-512;v<=i+512;v+=256)for(let j=v-2;j<=v+2;j++)window[n++]=raw[j];
  window.sort();
  const median=window[12],spread=window[18]-window[6];
  if(Math.abs(h-median)<=Math.max(threshold,spread*2.5))continue;
  if(!count)heights=raw.slice();
  heights[i]=median;count++;
 }
 return {heights,count};
}

export function gridElevations(heights:Float32Array,land:Uint8ClampedArray,grid:number,z:number){
 const output=new Float32Array((grid+1)**2);
 // 网格比纹理稀疏。全国尺度先做面积低通，避免把一个采样像素拉成整根尖柱。
 // 在相邻级别保持相近的地面采样范围；放大后只平均网格节点周围的四个像素中心。
 const radius=z>=10?1:z===9?2:z>=7?4:z===6?9:z===5?5:3;
 const fine=Math.max(1,Math.floor(radius/2));
 for(let y=0;y<=grid;y++)for(let x=0;x<=grid;x++){
  const cx=x*256/grid,cy=y*256/grid,i=y*(grid+1)+x;
  if(land[4*(Math.min(255,cy)*256+Math.min(255,cx))]<128)continue;
  let sum=0,count=0;
  const minX=Math.max(0,cx-radius),maxX=Math.min(256,cx+radius);
  for(let sy=Math.max(0,cy-radius);sy<Math.min(256,cy+radius);sy++){
   const central=sy>=cy-fine&&sy<cy+fine;
   for(let sx=minX;sx<maxX;sx++){
    const j=sy*256+sx;
    if(land[4*j]<128)continue;
    const weight=central&&sx>=cx-fine&&sx<cx+fine?3:1;
    sum+=weight*heights[j];count+=weight;
   }
  }
  if(count)output[i]=sum/count;
 }
 return output;
}
export function borderIndices(grid:number){
 const border:number[]=[];
 for(let x=0;x<grid;x++)border.push(x);
 for(let y=0;y<grid;y++)border.push(y*(grid+1)+grid);
 for(let x=grid;x>0;x--)border.push(grid*(grid+1)+x);
 for(let y=grid;y>0;y--)border.push(y*(grid+1));
 return border;
}

interface ElevationGrid {tile:{x:number;y:number;z:number};grid:number;metres:Float32Array;edge:number[]}
export function matchEdges<T extends ElevationGrid>(patches:T[]){
 // 使用 z12、每边 256 段的整数格点作共享索引。两个瓦片从两侧采样同一边时，
 // 取双方原始边缘的均值。裙边保存了首次采样值，反复切换视角不会累积平均误差。
 const points=new Map<number,{h:number;n:number}>();
 const records=patches.map(p=>{
  const {grid,tile,edge,metres}=p,stride=(2**(12-tile.z)*256)/grid,base=(grid+1)**2;
  const keys=edge.map((index,j)=>{
   const x=(tile.x*grid+index%(grid+1))*stride,y=(tile.y*grid+Math.floor(index/(grid+1)))*stride;
   const key=y*1048576+x,existing=points.get(key);
   if(existing){existing.h+=metres[base+j];existing.n++;}
   else points.set(key,{h:metres[base+j],n:1});
   return key;
  });
  return {p,keys,stride};
 });
 for(const e of points.values())e.h/=e.n;
 // 跨级边缘的细网格多出中间顶点，让它们落在粗网格的同一条直线上以闭合接缝。
 const align=(a:number,b:number,step:number)=>{
  if(step<=1)return;
  const key=(a+b)/2,middle=points.get(key);
  if(!middle)return;
  middle.h=(points.get(a)!.h+points.get(b)!.h)/2;
  align(a,key,step/2);align(key,b,step/2);
 };
 for(const {keys,stride} of records)if(stride>1){
  for(let i=0;i<keys.length;i++)align(keys[i],keys[(i+1)%keys.length],stride);
 }
 const changed=new Set<T>();
 for(const {p,keys} of records)for(let j=0;j<keys.length;j++){
  const i=p.edge[j],h=Math.fround(points.get(keys[j])!.h);
  if(p.metres[i]!==h){p.metres[i]=h;changed.add(p);}
 }
 return changed;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {screenHeights,gridElevations} from '../src/relief.ts';

test('显示层纠正三峡一类的孤立极值，保留原始高程、连片高山和负高程',()=>{
 const tile=new Float32Array(256**2).fill(92);
 const idx=70*256+90;
 tile[idx]=3045;tile[idx+1]=2022;tile[idx-1]=2026;tile[idx+2*256]=-493;
 tile.fill(-54,125*256,138*256);
 tile.fill(6600,175*256,194*256);
 const {heights,count}=screenHeights(tile,11,65);
 assert.equal(count,4);assert.equal(heights[idx],92);assert.equal(heights[idx+2*256],92);
 assert.equal(tile[idx],3045);assert.equal(heights[130*256+120],-54);assert.equal(heights[177*256+92],6600);
 assert.equal(screenHeights(tile,6,1900).heights,tile);
});
test('下采样对平面保持米值，对陡峭起伏使用面积均值，海面零值不参与陆地平均',()=>{
 const tile=new Float32Array(256**2).fill(1800),mask=new Uint8ClampedArray(4*256**2).fill(255);
 tile[127*256+128]=7000;
 const mid=32*65+32;
 mask.fill(0,0,4*256*45);tile.fill(-3600,0,256*45);
 const a=gridElevations(tile,mask,64,6);
 assert.equal(a[12*65+5],1800);assert.equal(a[0],0);
 assert.ok(a[mid]>1800&&a[mid]<1900);
 assert.equal(tile[127*256+128],7000);
});
import {matchEdges,borderIndices} from '../src/relief.ts';
test('地形块在同级和跨级交界处共享边缘，重复处理不会让海拔漂移',()=>{
 const make=(z:number,x:number,y:number,h:number)=>{
  const grid=4;
  return {tile:{z,x,y},grid,metres:new Float32Array(41).fill(h),edge:borderIndices(grid)};
 };
 const a=make(5,10,10,10),b=make(5,10,11,18),c=make(6,22,20,40);
 matchEdges([a,b,c]);
 assert.equal(a.metres[22],b.metres[2]);assert.equal(a.metres[22],14);
 assert.equal(a.metres[4],c.metres[0]);assert.equal(a.metres[9],c.metres[10]);
 assert.equal(c.metres[5],(a.metres[4]+a.metres[9])/2);
 assert.equal(a.metres[12],10);
 assert.equal(matchEdges([c,b,a]).size,0);
});
test('原生 256 段地形和跨级 128 段网格相邻时，细分顶点闭合在同一条边上',()=>{
 const make=(z:number,x:number,y:number,grid:number,h:number)=>{
  const edge=borderIndices(grid),base=(grid+1)**2,metres=new Float32Array(base+edge.length).fill(h);
  for(const [j,i] of edge.entries())metres[base+j]=metres[i]=h+Math.floor(i/(grid+1));
  return {tile:{z,x,y},grid,metres,edge};
 };
 const left=make(11,1517,857,128,6420),right=make(12,3036,1714,256,6600);
 assert.equal(matchEdges([left,right]).size,2);
 for(let j=0;j<256;j++){
  const k=Math.floor(j/4),u=j%4/4;
  const a=left.metres[k*129+128],b=left.metres[(k+1)*129+128];
  assert.equal(right.metres[j*257],a*(1-u)+b*u);
 }
 assert.equal(matchEdges([right,left]).size,0);
 assert.equal(right.metres[257*5+3],6600);
});

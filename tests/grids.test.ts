import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {decodeGrid,resampleGrid} from '../src/grids.ts';
import {contourInterval} from '../src/atlas-light.ts';
import {distanceKm} from '../src/survey.ts';

// 直接写四个已知差分量，独立检验左右、上下传播和负数。z12 的分数米不能取整。
function fixture(){
 const n=256**2,diff=new Uint8Array(n*21/8);
 for(const [i,d] of [[0,-4097],[1,4200],[256,-640000],[257,881979]]){
  const value=(d<<1)^(d>>31);
  for(let j=0;j<21;j++)diff[(j*n+i)>>3]|=((value>>>j)&1)<<(i%8);
 }
 const body=deflateSync(diff),data=new ArrayBuffer(16+body.length),view=new DataView(data);
 view.setUint32(0,0x53434731);view.setUint16(4,256,true);view.setUint8(6,21);view.setUint8(7,8);
 view.setUint32(8,(12<<24)|(3037<<12)|1716,true);view.setUint32(12,body.length,true);
 new Uint8Array(data,16).set(body);
 return data;
}
test('SCG1 大小端、符号、完整分数米与二维前缀和',async()=>{
 const h=await decodeGrid(fixture(),'12/3037/1716');
 assert.equal(h[0],-4097/256);assert.equal(h[1],103/256);
 assert.equal(h[256],-644097/256);assert.equal(h[257],242082/256);assert.equal(h.at(-1),242082/256);
});
test('拒绝错片、尺寸非法和压缩流损坏，避免错误地形入缓存',async()=>{
 const key='12/3037/1716';
 await assert.rejects(decodeGrid(fixture(),'12/3037/1715'));
 await assert.rejects(decodeGrid(fixture().slice(0,5),key));
 for(const i of [0,5,6,7,12,17]){
  const d=fixture();new Uint8Array(d)[i]^=63;
  await assert.rejects(decodeGrid(d,key));
 }
});
test('父级按米值重采样，在进位与小于单格的边界保持连续',()=>{
 const a=new Float32Array([255,257,255,257]);
 const b=resampleGrid(a,2);
 assert.equal(b[0],255);assert.equal(b[255],257);
 assert.equal((b[127]+b[128])/2,256);
 assert.equal(resampleGrid(a,2,0,0,.05)[255],255);
 assert.equal(resampleGrid(b,256),b);
});
test('剖面的距离和图上等高距不依赖垂直夸张',()=>{
 assert.ok(Math.abs(distanceKm([99,0],[100,0])-111.195)<.01);
 assert.equal(distanceKm([100,30],[100,30]),0);
 assert.deepEqual([12,40,110,410,8000].map(contourInterval),[50,100,200,500,1000]);
});

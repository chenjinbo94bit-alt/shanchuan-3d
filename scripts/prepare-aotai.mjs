/** 使用已归档的真实高程构建穿越场景。运行不访问网络，原瓦片与全国图层共用。 */
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {readRelief,firstX,firstY,cols,rows,width,height,spacing} from './aotai-raster.mjs';

const dem=readRelief();
const at=(x,y)=>dem[Math.min(height-1,Math.max(0,y))*width+Math.min(width-1,Math.max(0,x))];

// 全景与跟随共用连续的网格，主脊保留每个原像素，四周逐带降低密度。每带保留接缝的公共采样行列。
function axis(bands){
 const a=[0];
 for(const [end,n] of bands){
  const start=a.at(-1);
  for(let i=1;i<=n;i++)a.push(Math.round(start+(end-start)*i/n));
 }
 if((a.length-1)%64)throw Error('分块边长应为 64 的整数倍');
 return Uint16Array.from(a);
}
// 高空滑翔会越过原来围绕步道的精细带。在东西两端各补回 64 列、南北各补回 96 行，
// 让主脊两侧的山谷按原图逐像素取高程。远景采样位置和坐标原点保持不变。
const xs=axis([[384,64],[768,128],[2368,1600],[2496,64],[3008,128],[width-1,64]]);
const ys=axis([[640,64],[896,64],[1728,832],[1984,64],[height-1,64]]);
const count=xs.length*ys.length;
const elevations=new Int16Array(count), light=new Uint8Array(count), sky=new Uint8Array(count), slope=new Uint8Array(count);
const byte=f=>Math.max(0,Math.min(255,Math.round(255*f)));
const azimuth=136*Math.PI/180, sunRise=15*Math.PI/180;
const east=Math.sin(azimuth),south=-Math.cos(azimuth),sunTilt=Math.tan(sunRise);
const rays=[];
for(let k=0;k<8;k++){
 const a=k*Math.PI/4;
 rays.push([3,8,19,43,98,190].map(d=>[Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d),1/(d*spacing)]));
}
const shadows=[];
for(let d=2;d<434;d+=Math.max(1,Math.floor(d/16))){
 const x=Math.round(east*d),y=Math.round(south*d);
 shadows.push([x,y,1/(Math.hypot(x,y)*spacing)]);
}

let i=0;
for(const y of ys)for(const x of xs){
 const h=at(x,y);
 // 相邻像素保留坡面细节，较大范围的差分减弱米级量化在缓坡形成的色带。光照只改变颜色，不改变点位。
 const dx=((at(x+1,y)-at(x-1,y))*.36+(at(x+2,y)-at(x-2,y))*.07)/spacing;
 const dz=((at(x,y+1)-at(x,y-1))*.36+(at(x,y+2)-at(x,y-2))*.07)/spacing;
 const steep=Math.hypot(dx,dz);
 let horizon=-1,occ=0;
 for(const [ox,oy,inv] of shadows)horizon=Math.max(horizon,(at(x+ox,y+oy)-h)*inv);
 // 用真实山脊遮日角估计半影，并在八个方向计算地形对天光的遮挡。
 const exposed=Math.min(1,Math.max(0,(sunTilt-horizon+.055)/.11));
 const ndl=Math.max(0,(sunTilt-east*dx-south*dz)*Math.cos(sunRise)/Math.sqrt(1+steep**2));
 for(const ray of rays){
  let high=-.7;
  for(const [ox,oy,inv] of ray)high=Math.max(high,(at(x+ox,y+oy)-h)*inv);
  occ+=high/Math.sqrt(1+high*high);
 }
 const relief=(4*h-at(x+1,y)-at(x-1,y)-at(x,y+1)-at(x,y-1))/spacing;
 light[i]=byte(Math.sqrt(ndl)*(.09+.91*exposed));
 sky[i]=byte(.75-occ*.115+relief*.25);
 slope[i]=byte(steep*.82);
 elevations[i++]=h;
}
// 倒序差分使左、上、左上仍然是原值。正序解码可无损还原每个取整到米的样点。
const w=xs.length;
for(let j=count-1;j>=0;j--){
 const left=j%w!==0,up=j>=w;
 elevations[j]-=(left?elevations[j-1]:0)+(up?elevations[j-w]:0)-(left&&up?elevations[j-w-1]:0);
}
const header=Buffer.alloc(32);
header.write('QINLING1');
header.writeUInt16LE(xs.length,8);header.writeUInt16LE(ys.length,10);
header.writeDoubleLE(spacing,12);header.writeUInt32LE(firstX*256,20);header.writeUInt32LE(firstY*256,24);
header.writeUInt16LE(cols*rows,28);
const raw=Buffer.concat([header,...[xs,ys,elevations,light,sky,slope].map(a=>Buffer.from(a.buffer))]);
const data=gzipSync(raw,{level:9});
const file=process.argv[2]??new URL('../public/data/aotai.bin',import.meta.url);
writeFileSync(file,data);
console.log({raster:[width,height],mesh:[xs.length,ys.length],count,spacing,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});

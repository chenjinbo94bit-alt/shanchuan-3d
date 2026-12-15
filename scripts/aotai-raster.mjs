/** 仅在制备阶段解码逐块校验过的 Mapzen Terrarium 原图。PNG 滤波在字节域还原，避免浏览器的色彩管理修改高程。 */
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';

const directory = new URL('../public/terrain/',import.meta.url);
export const firstX = 3266, firstY = 1632, cols = 13, rows = 10;
export const width = 256*cols, height = 256*rows;
export const spacing = 40075016.68558 * Math.cos(34*Math.PI/180) / 2**20;

function paeth(a,b,c){
 const p=a+b-c, da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);
 return da<=db&&da<=dc?a:db<=dc?b:c;
}

function decodeInto(data,field,offset){
 if(data.readUInt32BE(16)!==256 || data.readUInt32BE(20)!==256 ||
   data[24]!==8 || ![2,6].includes(data[25]) || data[28]!==0) throw Error('源瓦片应为 256 × 256 的 8 位非隔行 RGB 或 RGBA');
 const bytes=data[25]===2?3:4, stride=256*bytes, blocks=[];
 for(let i=8;i<data.length;){
  const size=data.readUInt32BE(i);
  if(data.toString('ascii',i+4,i+8)==='IDAT')blocks.push(data.subarray(i+8,i+8+size));
  i+=12+size;
 }
 const raw=inflateSync(Buffer.concat(blocks));
 if(raw.length!==(stride+1)*256) throw Error('PNG 数据不完整');
 for(let y=0;y<256;y++){
  const base=y*(stride+1)+1, filter=raw[base-1];
  if(filter>4)throw Error('无法识别 PNG 行滤波器');
  for(let j=0;j<stride;j++){
   const i=base+j,a=j<bytes?0:raw[i-bytes],b=y?raw[i-stride-1]:0,c=y&&j>=bytes?raw[i-stride-1-bytes]:0;
   raw[i]+=filter===1?a:filter===2?b:filter===3?(a+b)>>1:filter===4?paeth(a,b,c):0;
  }
  for(let x=0;x<256;x++){
   const i=base+x*bytes,h=raw[i]*256+raw[i+1]+raw[i+2]/256-32768;
   // 本区无海洋或负高程。遇到缺测直接中止，不用零高程、邻近值或合成地形填补。
   if(h<1||h>4300||(bytes===4&&raw[i+3]!==255))throw Error('鳌太区域存在缺测或异常高程');
   field[offset+y*width+x]=Math.round(h);
  }
 }
}

export function readRelief(){
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',directory),'utf-8'));
 const field=new Uint16Array(width*height);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const key=`12/${firstX+x}/${firstY+y}`;
  const png=readFileSync(new URL(key+'.png',directory)), info=manifest.tiles[key];
  if(!info||png.length!==info.bytes||createHash('sha256').update(png).digest('hex')!==info.sha256)
   throw Error('瓦片未通过清单校验 '+key);
  decodeInto(png,field,(y*width+x)*256);
 }
 return field;
}

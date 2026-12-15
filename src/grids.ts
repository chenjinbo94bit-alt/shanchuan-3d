import {decodeHeight} from './geo.ts';

// 源像元的中心在半格处。先在米值空间插值，不能把高程编码当颜色交给浏览器缩放。
// 父级的窗口可以小于一个像元，外缘保持最近的实测样本；不外推不存在的坡。
export function resampleGrid(data:Float32Array,width:number,sx=0,sy=0,span=width){
 if(width===256&&span===256&&sx===0&&sy===0)return data;
 const out=new Float32Array(256*256);
 for(let y=0;y<256;y++){
  const v=Math.min(width-1,Math.max(0,sy+(y+.5)*span/256-.5)),iy=Math.floor(v);
  const a=iy*width,b=Math.min(width-1,iy+1)*width,ty=v-iy;
  for(let x=0;x<256;x++){
   const u=Math.min(width-1,Math.max(0,sx+(x+.5)*span/256-.5)),ix=Math.floor(u),j=Math.min(width-1,ix+1),tx=u-ix;
   out[y*256+x]=((1-tx)*data[a+ix]+tx*data[a+j])*(1-ty)+((1-tx)*data[b+ix]+tx*data[b+j])*ty;
  }
 }
 return out;
}

export async function decodeGrid(data:ArrayBuffer,key:string){
 const header=new DataView(data);
 const fail=()=>new Error('压缩地形数据无效 '+key);
 if(data.byteLength<17||header.getUint32(0)!==0x53434731)throw fail();
 const size=header.getUint16(4,true),planes=header.getUint8(6),bits=header.getUint8(7);
 const [z,x,y]=key.split('/').map(Number);
 if(![64,128,256].includes(size)||planes<1||planes>26||
    (z===12?(size!==256||bits!==8):(size===256||bits!==2))||
    header.getUint32(8,true)!==((z<<24)|(x<<12)|y)||header.getUint32(12,true)!==data.byteLength-16)throw fail();
 // 头与清单坐标一致才解压。逐段限制输出长度，损坏或截断的瓦片走真实父级回退。
 const count=size*size,bytes=new Uint8Array(count*planes/8);
 const reader=new Blob([new Uint8Array(data,16)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
 let at=0;
 while(true){
  const {value,done}=await reader.read();
  if(done)break;
  if(at+value.length>bytes.length){await reader.cancel();throw fail();}
  bytes.set(value,at);at+=value.length;
 }
 if(at!==bytes.length)throw fail();
 // 连续 8 个像元的同一位放入一个字节，低位在前。稀疏位面的零字节可整组跳过。
 // 宽度受头部限制，最坏情况下 24 位高程经两次差分及符号映射恰需 26 位。
 const deltas=new Uint32Array(count);
 for(let bit=0,offset=0;bit<planes;bit++){
  for(let i=0;i<count;i+=8){
   const b=bytes[offset++];if(!b)continue;
   for(let j=0;j<8;j++)deltas[i+j]|=((b>>>j)&1)<<bit;
  }
 }
 const heights=new Float32Array(count),divisor=2**bits;
 // 依次还原横、纵两个方向的前缀和。整数域对应原始通道的有效位，不引入尺度漂移。
 for(let y=0;y<size;y++){
  let row=0;
  for(let x=0;x<size;x++){
   const i=y*size+x;
   const q=deltas[i];
   row+=(q>>>1)^-(q&1);
   const h=row/divisor+(y?heights[i-size]:0);
   if(h< -32768||h>=32768)throw fail();
   heights[i]=h;
  }
 }
 return resampleGrid(heights,size);
}

export async function decodeTile(data:ArrayBuffer,key:string,packed:boolean){
 if(packed)return decodeGrid(data,key);
 if(new Uint8Array(data)[0]!==137)throw new Error('需要 Terrarium PNG');
 const bitmap=await createImageBitmap(new Blob([data],{type:'image/png'}),{colorSpaceConversion:'none'});
 try{
  if(bitmap.width!==256||bitmap.height!==256)throw new Error('瓦片尺寸异常');
  const c=new OffscreenCanvas(256,256).getContext('2d')!;
  c.drawImage(bitmap,0,0);
  const raw=c.getImageData(0,0,256,256).data,result=new Float32Array(65536);
  for(let i=0;i<result.length;i++)result[i]=decodeHeight(raw[i*4],raw[i*4+1],raw[i*4+2]);
  return result;
 }finally{bitmap.close();}
}

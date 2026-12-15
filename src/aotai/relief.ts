// 所有场景坐标都以千米计，X 向东、Z 向南。米制高程单独存储，垂直比例只在绘制和投影时应用。
const originX=1600,originZ=1280;
export const clamp=(n:number,low=0,high=1)=>Math.max(low,Math.min(high,n));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const ease=(v:number)=>v*v*(3-2*v);

export class Relief {
 readonly x:Float32Array;
 readonly z:Float32Array;
 readonly meters:Int16Array;
 readonly sunlight:Uint8Array;
 readonly sky:Uint8Array;
 readonly slope:Uint8Array;
 readonly step:number;
 readonly tiles:number;

 constructor(buffer:ArrayBuffer){
  const header=new DataView(buffer);
  if(header.byteLength<32||new TextDecoder().decode(new Uint8Array(buffer,0,8))!=='QINLING1')throw Error('地形文件格式不符');
  const w=header.getUint16(8,true),h=header.getUint16(10,true),n=w*h;
  this.step=header.getFloat64(12,true)*.001;
  this.tiles=header.getUint16(28,true);
  if(w!==2049||h!==1089||this.tiles!==130||header.getUint32(20,true)!==3266*256||
    header.getUint32(24,true)!==1632*256||!(this.step>.031&&this.step<.032)||buffer.byteLength!==32+(w+h)*2+n*5){
   throw Error('地形范围或长度与当前版本不一致');
  }
  // 每一列和每一行都保留源瓦片像素编号。查高程和绘制使用同一组轴，远景抽稀不会使主脊偏位。
  const axis=(start:number,size:number,origin:number)=>{
   const a=new Float32Array(size);
   for(let i=0;i<size;i++){
    a[i]=(header.getUint16(start+i*2,true)-origin)*this.step;
    if(i>0&&a[i]<=a[i-1])throw Error('地形网格异常');
   }
   return a;
  };
  this.x=axis(32,w,originX);
  this.z=axis(32+w*2,h,originZ);
  const offset=32+(w+h)*2;
  this.meters=new Int16Array(n);
  for(let j=0;j<n;j++){
   const left=j%w!==0,up=j>=w;
   const value=header.getInt16(offset+j*2,true)+(left?this.meters[j-1]:0)+(up?this.meters[j-w]:0)-(left&&up?this.meters[j-w-1]:0);
   if(value<1||value>4300)throw Error('地形中存在缺测值');
   this.meters[j]=value;
  }
  this.sunlight=new Uint8Array(buffer,offset+2*n,n);
  this.sky=new Uint8Array(buffer,offset+3*n,n);
  this.slope=new Uint8Array(buffer,offset+4*n,n);
 }

 fromRaster(x:number,z:number){
  return {x:(x-originX)*this.step,z:(z-originZ)*this.step};
 }

 height(x:number,z:number){
  const i=cell(this.x,x),j=cell(this.z,z);
  const u=clamp((x-this.x[i])/(this.x[i+1]-this.x[i]));
  const v=clamp((z-this.z[j])/(this.z[j+1]-this.z[j]));
  return this.surface(i,j,u,v);
 }

 // 布置林木和碎石时已知网格行列，直接复用同一个三角面，避免每个实例再次查找两个坐标轴。
 surface(i:number,j:number,u:number,v:number){
  const w=this.x.length,m=this.meters,a=i+j*w;
  // 与近景网格右上到左下的对角线一致。双线性采样会令移动光点在陡坡上钻入面片。
  return (u+v<=1 ? m[a]*(1-u-v)+m[a+1]*u+m[a+w]*v :
    m[a+w+1]*(u+v-1)+m[a+w]*(1-u)+m[a+1]*(1-v))*.001;
 }
}

export function cell(axis:Float32Array,v:number){
 let lo=0,hi=axis.length-1;
 while(hi-lo>1){
  const mid=(lo+hi)>>>1;
  if(axis[mid]<=v)lo=mid;else hi=mid;
 }
 return lo;
}

// 独立文件与在线页面走同一解码路径。浏览器在解压末尾核对 gzip 校验和，数据损坏时不显示拼接了一半的山体。
export async function loadRelief(report:(text:string,progress:number)=>void){
 report('正在读取秦岭高程',.08);
 const packed=document.getElementById('relief-data');
 let stream:ReadableStream<Uint8Array<ArrayBuffer>>;
 if(packed){
  const bin=atob(packed.textContent!.trim());
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=bin.charCodeAt(i);
  stream=new Blob([bytes]).stream();
 }else{
  const response=await fetch('./data/aotai.bin',{signal:AbortSignal.timeout(30000),cache:'no-cache'});
  if(!response.ok||!response.body)throw Error('高程文件读取失败（'+response.status+'）');
  const total=Number(response.headers.get('Content-Length'));
  let read=0;
  stream=response.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>,Uint8Array<ArrayBuffer>>({
   transform(chunk,controller){
    read+=chunk.length;
    if(total>0)report('正在读取秦岭高程',.08+.56*clamp(read/total));
    controller.enqueue(chunk);
   }
  }));
 }
 if(typeof DecompressionStream==='undefined')throw Error('请更新浏览器以支持本地高程解压');
 const decompressed=stream.pipeThrough(new DecompressionStream('gzip'));
 const bytes=await new Response(decompressed).arrayBuffer();
 report('还原山脊与河谷',.74);
 return new Relief(bytes);
}

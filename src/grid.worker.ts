import {decodeTile} from './grids.ts';

// 线程只处理传入的字节，不自行请求网络。取消、并发和视窗归属统一由主线程控制。
self.onmessage=async({data:{id,key,bytes,packed}}:MessageEvent)=>{
 try{
  const heights=await decodeTile(bytes,key,packed);
  self.postMessage({id,heights},{transfer:[heights.buffer]});
 }catch(error){self.postMessage({id,error:String(error)});}
};

import {readAsset} from './assets.ts';
import {parentWindow} from './geo.ts';
import type {TileKey} from './scene-geo.ts';

export const blueMarble='BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8';
export const landsat='Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/2000-12-01/GoogleMapsCompatible_Level12';
const nasa='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/';
export interface Photo {pixels:Uint8ClampedArray;level:number;source:'blue'|'landsat'}
export interface ImagePatch {tile:TileKey;photo?:Photo}
export interface ImageStatus {visible:number;missing:number;blue:number;landsat:number;pending:number;failed:number}

export class Imagery {
 private cache=new Map<string,ImageBitmap>();
 private canvas=new OffscreenCanvas(256,256);
 private abort?:AbortController;
 status:ImageStatus={visible:0,missing:0,blue:0,landsat:0,pending:0,failed:0};
 constructor(private changed:()=>void){}
 private async bitmap(url:string,signal:AbortSignal,remote:boolean){
  const cached=this.cache.get(url);
  if(cached){
   this.cache.delete(url);this.cache.set(url,cached);
   return cached;
  }
  const response=await readAsset(url,AbortSignal.any([signal,AbortSignal.timeout(remote?8500:16000)]));
  if(!response.ok)throw new Error('影像服务返回 '+response.status);
  const image=await createImageBitmap(await response.blob());
  if(signal.aborted||image.width!==256||image.height!==256){
   image.close();throw new Error('影像无效或已取消');
  }
  this.cache.set(url,image);
  if(this.cache.size>100){
   const key=this.cache.keys().next().value!;
   this.cache.get(key)?.close();this.cache.delete(key);
  }
  return image;
 }
 private crop(image:ImageBitmap,tile:TileKey,level:number):Photo{
  const c=this.canvas.getContext('2d',{willReadFrequently:true})!;
  const {sx,sy,size}=parentWindow(tile.z,tile.x,tile.y,level);
  c.drawImage(image,sx,sy,size,size,0,0,256,256);
  const pixels=c.getImageData(0,0,256,256).data;
  return {pixels,level,source:level>=9?'landsat':'blue'};
 }
 // 先按相同父图合并请求，在整屏拥有随包概览之后再细化。避免一张远程超时拖住整个场景。
 async render<T extends ImagePatch>(patches:T[],online:boolean,paint:(p:T)=>void){
  this.abort?.abort();
  const signal=(this.abort=new AbortController()).signal;
  let pending=0,failed=0;
  const report=()=>{
   if(signal.aborted)return;
   const blue=patches.filter(p=>p.photo?.source==='blue').length;
   const landsat=patches.filter(p=>p.photo?.source==='landsat').length;
   this.status={visible:patches.length,missing:patches.length-blue-landsat,blue,landsat,pending,failed};this.changed();
  };
  const fill=async(remote:boolean)=>{
   const groups=new Map<string,T[]>();
   for(const p of patches){
    const {z,x,y}=p.tile,level=remote?z:Math.min(5,z);
    if((remote&&z<=6)||(p.photo?.level??0)>=level)continue;
    const q=parentWindow(z,x,y,level);
    // GIBS WMTS 以行、列寻址，随包文件和 DEM 以列、行寻址。两者同为 Web Mercator。
    const url=remote?nasa+(z>=9?landsat:blueMarble)+'/'+z+'/'+y+'/'+x+'.jpeg':
                        '/imagery/'+level+'/'+q.x+'/'+q.y+'.jpg';
    if(!groups.has(url))groups.set(url,[]);
    groups.get(url)!.push(p);
   }
   const queue=Array.from(groups);
   pending=queue.length;report();let index=0;
   await Promise.all(Array.from({length:remote?4:6},async()=>{
    while(!signal.aborted&&index<queue.length){
     const [url,group]=queue[index++];
     try{
      const image=await this.bitmap(url,signal,remote);
      if(signal.aborted)return;
      for(const p of group){
       const photo=this.crop(image,p.tile,remote?p.tile.z:Math.min(5,p.tile.z));
       if(photo.source==='landsat'){
        // 历史 Landsat 合成在部分水域或无观测区为纯黑。保留底层真实概览，避免黑块覆盖山谷。
        let valid=false;
        for(let i=0;i<photo.pixels.length;i+=4){
         const b=photo.pixels;
         if(b[i]+b[i+1]+b[i+2]>12){valid=true;continue;}
         if(p.photo)b.set(p.photo.pixels.subarray(i,i+3),i);
        }
        if(!valid)continue;
       }
       p.photo=photo;paint(p);
      }
     }catch{
      if(signal.aborted)return;
      failed++;
      // 公网不可达时限制探测次数，用户可主动重试。已成功的影像与本地地形都保留。
      if(remote&&failed>=5){pending-=queue.length-index;index=queue.length;}
     }finally{pending--;report();}
    }
   }));
  };
  await fill(false);
  if(online&&!signal.aborted)await fill(true);
 }
 stop(){
  this.abort?.abort();this.abort=undefined;
  this.status={visible:0,missing:0,blue:0,landsat:0,pending:0,failed:0};
 }
 clear(){
  this.stop();for(const image of this.cache.values())image.close();this.cache.clear();
 }
}

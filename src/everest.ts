import {Texture} from 'three';
import {readAsset} from './assets.ts';
import {summitWeight} from './passage.ts';
import type {MapMode} from './types.ts';

// 与 prepare-everest.py 的 EPSG:3857 裁剪范围一致。这里的公里是投影长度，不是地面像元大小。
export const halfSpan=16;

export class Everest {
 readonly halfSpan=halfSpan;
 texture?:Texture<ImageBitmap>;
 strength=0;
 active=false;
 status:'idle'|'loading'|'ready'|'failed'='idle';
 private request?:AbortController;

 constructor(readonly center:[number,number],private changed:()=>void){}

 // 预读影像时仍可能显示上一幅全国图。图例和数据署名只跟随真正绘制的那一帧。
 preload(){
  if(this.status==='idle')void this.load();
 }
 update(x:number,z:number,distance:number,mode:MapMode){
  this.strength=summitWeight(x,z,distance,this.center);
  const active=this.strength>0&&(mode==='elevation'||mode==='natural');
  if(this.active!==active){this.active=active;this.changed();}
  // 绕峰时所有网格共享一张纹理。放大到图幅附近才取图，离开时留出缓冲，避免临界点重复解码。
  if(active)this.preload();
  if(this.status!=='idle'&&(distance>180||Math.hypot(x-this.center[0],z-this.center[1])>55))this.dispose();
 }
 retry(){
  if(this.status==='failed'&&this.active)void this.load();
 }
 private async load(){
  this.status='loading';this.changed();
  const controller=this.request=new AbortController();
  const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]);
  try{
   const response=await readAsset('/imagery/everest.webp',signal);
   if(!response.ok)throw Error('珠峰近景影像返回 '+response.status);
   // 不经过瓦片的 256 像素画布，否则观测细节会被再次缩小。图像左上原点对应地图的西北角。
   const bitmap=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none'});
   if(signal.aborted||bitmap.width!==2816||bitmap.height!==2816){
    bitmap.close();throw Error('珠峰影像已取消或尺寸不符');
   }
   this.texture=new Texture(bitmap);this.texture.flipY=false;this.texture.anisotropy=8;
   this.texture.needsUpdate=true;this.status='ready';
  }catch(error){
   // 离开山区会主动取消。仅实际读取失败时提示重试，保留原有真实 DEM 和坡度着色。
   if(controller.signal.aborted)return;
   this.status='failed';console.warn('珠峰影像未加载',error);
  }
  this.changed();
 }
 dispose(){
  this.request?.abort();this.request=undefined;
  this.texture?.image.close();this.texture?.dispose();this.texture=undefined;this.status='idle';
 }
}

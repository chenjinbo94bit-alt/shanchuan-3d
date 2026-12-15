import {readAsset,portable} from './assets.ts';
import {parentWindow} from './geo.ts';
import {resampleGrid,decodeTile} from './grids.ts';
import GridWorker from './grid.worker.ts?worker&inline';
import type {TerrainManifest} from './types.ts';

export interface TerrainStatus {pending:number;loaded:number;fallback:number;failed:number;cache:number;offline:boolean}
type Task={resolve:(v:Float32Array)=>void;reject:(e:Error)=>void};

export class TerrainLoader {
 private cache=new Map<string,Float32Array>();
 private inflight=new WeakMap<AbortSignal,Map<string,Promise<Float32Array>>>();
 private fallbacks=new Map<string,string>();
 private active?:Set<string>;
 private failedKeys=new Set<string>();
 private requested=0;
 private completed=0;
 private offline=portable;
 private worker?:Worker;
 private jobs=new Map<number,Task>();
 private seq=0;
 private revision=0;

 constructor(private manifest:TerrainManifest,private changed:()=>void){
  // 单文件版继续走 PNG 读取。若浏览器策略不允许内联 Worker，原样移到主线程解码。
  if(!portable){
   try{
    this.worker=new GridWorker();
    this.worker.onmessage=({data:{id,heights,error}})=>{
     const job=this.jobs.get(id);if(!job)return;
     this.jobs.delete(id);if(error)job.reject(new Error(error));else job.resolve(heights);
    };
    this.worker.onerror=event=>{event.preventDefault();this.stopWorker();};
   }catch{this.worker=undefined;}
  }
 }
 private stopWorker(){
  this.worker?.terminate();this.worker=undefined;
  for(const job of this.jobs.values())job.reject(new Error('地形解码线程已停止'));
  this.jobs.clear();
 }
 private async decode(data:ArrayBuffer,key:string,packed:boolean){
  if(!this.worker)return decodeTile(data,key,packed);
  const id=++this.seq;
  try{
   return await new Promise<Float32Array>((resolve,reject)=>{
    this.jobs.set(id,{resolve,reject});
    // 保留单块的压缩字节，若浏览器异步拒绝启动线程，还能无损切回当前线程。
    this.worker!.postMessage({id,bytes:data,key,packed});
   });
  }catch(error){
   if(this.worker)throw error;
   return decodeTile(data,key,packed);
  }finally{this.jobs.delete(id);}
 }
 get status():TerrainStatus {
  const fallback=this.active?[...this.active].filter(k=>this.fallbacks.has(k)).length:this.fallbacks.size;
  return {pending:this.requested,loaded:this.completed,fallback,failed:this.failedKeys.size,cache:this.cache.size,offline:this.offline};
 }
 setActive(keys:string[]){this.active=new Set(keys);this.changed();}
 setOffline(value:boolean){this.offline=portable||value;this.reset();}
 reset(){this.revision++;this.cache.clear();this.fallbacks.clear();this.failedKeys.clear();this.changed();}
 dispose(){this.reset();this.stopWorker();}
 hasLocal(key:string){return !!this.manifest.tiles[key];}
 source(key:string){
  const source=this.fallbacks.get(key)??key;
  return {source,samples:this.manifest.tiles[source]?.samples??256,local:this.hasLocal(source)};
 }
 private load(key:string,signal:AbortSignal){
  // 只缓存真正存在的高程块，不把插值子区塞进缓存。几个相邻请求可以共享同一个父块。
  // 同一次视窗的请求共用取消信号；新视窗不会接管已取消的任务。
  const cached=this.cache.get(key);
  if(cached){this.cache.delete(key);this.cache.set(key,cached);return Promise.resolve(cached);}
  let batch=this.inflight.get(signal);
  if(!batch){batch=new Map();this.inflight.set(signal,batch);}
  const current=batch.get(key);if(current)return current;
  const revision=this.revision;
  const pending=(async()=>{
   const local=this.hasLocal(key),packed=local&&this.manifest.codec==='SCG1';
   const path=local?'/terrain/'+key+(packed?'.bin':'.png'):'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+key+'.png';
   const response=await readAsset(path,AbortSignal.any([signal,AbortSignal.timeout(local?18000:6500)]));
   if(!response.ok)throw new Error('地形数据请求失败 '+response.status);
   const bytes=await response.arrayBuffer();
   if(local&&bytes.byteLength!==this.manifest.tiles[key].bytes)throw new Error('地形数据大小不符 '+key);
   signal.throwIfAborted();
   const grid=await this.decode(bytes,key,packed);
   signal.throwIfAborted();
   if(revision!==this.revision)throw new DOMException('已刷新数据','AbortError');
   this.cache.set(key,grid);
   if(this.cache.size>160)this.cache.delete(this.cache.keys().next().value!);
   return grid;
  })().finally(()=>batch!.delete(key));
  batch.set(key,pending);return pending;
 }
 async request(z:number,x:number,y:number,signal:AbortSignal,allowRemote=true){
  const key=z+'/'+x+'/'+y;
  this.requested++;this.changed();
  try{
   for(let level=z;level>=0;level--){
    const p=parentWindow(z,x,y,level),pk=level+'/'+p.x+'/'+p.y;
    if(!this.hasLocal(pk)&&!(level===z&&(this.cache.has(key)||allowRemote&&!this.offline)))continue;
    try{
     const grid=await this.load(pk,signal);
     signal.throwIfAborted();
     this.completed++;
     if(level===z){this.fallbacks.delete(key);this.failedKeys.delete(key);return grid;}
     this.fallbacks.set(key,pk);
     return resampleGrid(grid,256,p.sx,p.sy,p.size);
    }catch(error){
     if(signal.aborted||error instanceof DOMException&&error.name==='AbortError')throw error;
     // 公网超时只标示当前可视区的粗精度；随包文件损坏则额外给出重试入口。
     if(this.hasLocal(pk))this.failedKeys.add(key);
    }
   }
   this.failedKeys.add(key);
   throw new Error('当前区域没有可用的真实高程数据，请重试');
  }finally{this.requested--;this.changed();}
 }
 keep(keys:Set<string>){
  for(const k of this.fallbacks.keys())if(!keys.has(k))this.fallbacks.delete(k);
  for(const k of this.failedKeys)if(!keys.has(k))this.failedKeys.delete(k);
 }
}

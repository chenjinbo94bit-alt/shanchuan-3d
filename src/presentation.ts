export interface ProfileSample {lon:number;lat:number;km:number;elevation:number}
export interface ProfileData {samples:ProfileSample[];route?:number[][];source?:string;sourceZoom?:number;sourceFiles?:Record<string,{sha256:string}>}
// 展示倍率只用于渲染：全国的数千公里横向尺度需要增强高差，局部恢复1倍。
export function displayExaggeration(distance:number){
 // 近景恢复真实纵横比。区域尺度先轻微突出山谷，再随范围扩大逐渐增强全国三级阶梯。
 // 两段平滑插值在交界处没有阶跃，静止拍摄与飞行使用同一比例。
 const region=Math.max(0,Math.min(1,(distance-58)/320));
 const country=Math.max(0,Math.min(1,(distance-250)/6250));
 return 1+1.8*region*region*(3-2*region)+57.2*country*country*(3-2*country);
}
export function validateProfile(data:unknown):ProfileData{
 const p=data as ProfileData;
 if(!p||!Array.isArray(p.samples)||p.samples.length<2)throw new Error('剖面采样不足');
 let previous=-1;
 for(const s of p.samples){
  if(!s||![s.lon,s.lat,s.km,s.elevation].every(v=>typeof v==='number'&&Number.isFinite(v))||s.lon<60||s.lon>145||s.lat<0||s.lat>65||s.km<=previous||s.elevation< -500||s.elevation>9000)throw new Error('剖面数据无效，未使用替代高程');
  previous=s.km;
 }
 return p;
}
export function nearestSample(samples:ProfileSample[],km:number){
 let lo=0,hi=samples.length-1;
 while(lo<hi){const m=Math.floor((lo+hi)/2);if(samples[m].km<km)lo=m+1;else hi=m;}
 return lo>0&&Math.abs(samples[lo-1].km-km)<Math.abs(samples[lo].km-km)?lo-1:lo;
}

// 只用实际连续绘制的间隔判断。在 60 帧中至少有四分之三低于 20 fps 才降档，
// 避免一次纹理上传抖动就让整段探索失去细节。
export function needsLighterRendering(intervals:readonly number[]){
 if(intervals.length<60)return false;
 let slow=0;
 for(let i=intervals.length-60;i<intervals.length;i++)if(intervals[i]>50)slow++;
 return slow>=45;
}

export interface Searchable { id:string; name:string; aliases:string[]; kind:string }
export type Bounds = [number,number,number,number];
export function lonLatToTile(lon:number,lat:number,z:number):[number,number] {
 const n=2**z, phi=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;
 return [Math.max(0,Math.min(n-1,Math.floor((lon+180)/360*n))),Math.max(0,Math.min(n-1,Math.floor((1-Math.asinh(Math.tan(phi))/Math.PI)/2*n)))];
}
export function decodeHeight(r:number,g:number,b:number) { return r*256+g+b/256-32768; }
export function parentWindow(z:number,x:number,y:number,pz:number) {
 if(pz>z || pz<0) throw new RangeError('父级瓦片层级必须小于或等于当前层级');
 const scale=2**(z-pz),size=256/scale;
 return {z:pz,x:Math.floor(x/scale),y:Math.floor(y/scale),sx:(x%scale)*size,sy:(y%scale)*size,size};
}
export function searchFeatures<T extends Searchable>(items:T[],query:string):T[] {
 const q=query.trim().toLocaleLowerCase();
 if(!q) return [];
 return items.filter(i=>[i.name,...i.aliases].some(s=>s.toLocaleLowerCase().includes(q))).sort((a,b)=>Number(b.name===q)-Number(a.name===q));
}
export function geometryBounds(geometry:{type:string;coordinates:unknown}):Bounds {
 const bounds:Bounds=[Infinity,Infinity,-Infinity,-Infinity];
 function visit(v:unknown):void {
  if(!Array.isArray(v)) return;
  if(typeof v[0]==='number' && typeof v[1]==='number') {
   bounds[0]=Math.min(bounds[0],v[0]);bounds[1]=Math.min(bounds[1],v[1]);
   bounds[2]=Math.max(bounds[2],v[0]);bounds[3]=Math.max(bounds[3],v[1]);
  } else v.forEach(visit);
 }
 visit(geometry.coordinates);return bounds;
}
export function resampleElevation(source:Uint8ClampedArray,width:number,sx:number,sy:number,size:number,targetWidth=256){
 const out=new Uint8ClampedArray(targetWidth*targetWidth*4);
 const height=(x:number,y:number)=>{const i=(y*width+x)*4;return decodeHeight(source[i],source[i+1],source[i+2]);};
 for(let y=0;y<targetWidth;y++)for(let x=0;x<targetWidth;x++){
  const px=Math.max(0,Math.min(width-1,sx+(x+.5)*size/targetWidth-.5));
  const py=Math.max(0,Math.min(width-1,sy+(y+.5)*size/targetWidth-.5));
  const x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(width-1,x0+1),y1=Math.min(width-1,y0+1),tx=px-x0,ty=py-y0;
  // 真实采样点间的双线性高程插值只改善显示平滑度，不提升来源精度。
  const h=(height(x0,y0)*(1-tx)+height(x1,y0)*tx)*(1-ty)+(height(x0,y1)*(1-tx)+height(x1,y1)*tx)*ty;
  const packed=Math.max(0,Math.min(16777215,Math.round((h+32768)*256))),i=(y*targetWidth+x)*4;
  out[i]=packed>>16;out[i+1]=(packed>>8)&255;out[i+2]=packed&255;out[i+3]=255;
 }
 return out;
}

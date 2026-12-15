import {Vector3,type Vector2,type PerspectiveCamera} from 'three';
import {lonLatToTile} from './geo.ts';
export const WORLD=40075.01668557849;
const ORIGIN_X=105/360*WORLD,ORIGIN_N=Math.log(Math.tan(Math.PI/4+35*Math.PI/360))*WORLD/(2*Math.PI);
export interface TileKey {key:string;z:number;x:number;y:number}
export function toWorld(lon:number,lat:number):[number,number]{
 const clamped=Math.max(-80,Math.min(80,lat));
 return [lon/360*WORLD-ORIGIN_X,ORIGIN_N-Math.log(Math.tan(Math.PI/4+clamped*Math.PI/360))*WORLD/(2*Math.PI)];
}
export function fromWorld(x:number,z:number):[number,number]{
 return [(x+ORIGIN_X)/WORLD*360,(2*Math.atan(Math.exp((ORIGIN_N-z)*2*Math.PI/WORLD))-Math.PI/2)*180/Math.PI];
}
export function heightInWorld(metres:number,lat:number,exaggeration:number){return metres/1000/Math.cos(lat*Math.PI/180)*exaggeration;}
export function tileBounds(tile:TileKey):[number,number,number,number]{
 const size=WORLD/2**tile.z;
 return [tile.x*size-WORLD/2-ORIGIN_X,ORIGIN_N-WORLD/2+tile.y*size,(tile.x+1)*size-WORLD/2-ORIGIN_X,ORIGIN_N-WORLD/2+(tile.y+1)*size];
}
export const fieldOfView=30;
export const viewSpan=2*Math.tan(fieldOfView*Math.PI/360);

// OrbitControls 先沿光轴改变距离。再将指针射线投到经过焦点的水平面，补偿水平方向的位移。
// 在方位和俯角不变时，交点到焦点的向量与相机距离成正比。使用实际前后距离，
// 可兼容缩放上限和视口偏移，避免沿斜射线直接推拉造成往返缩放后镜头越移越远。
export function zoomTranslation(camera:PerspectiveCamera,target:Vector3,pointer:Vector2,before:number){
 camera.updateMatrixWorld();
 const eye=camera.position.clone().sub(target),ratio=before/eye.length()-1;
 const ray=new Vector3(pointer.x,pointer.y,.5).unproject(camera).sub(camera.position);
 // 珠峰低机位时视线可能越过地平线。靠近水平线改为围绕焦点缩放，避免射线与平面相交在数百公里外。
 const slope=eye.y/eye.length();
 if(slope<=.27||ray.y>=-1e-8)return new Vector3();
 return eye.addScaledVector(ray,-eye.y/ray.y).setY(0).multiplyScalar(ratio*Math.min(1,(slope-.27)/.1));
}

export function worldTile(x:number,z:number,level:number){
 const n=2**level/WORLD;
 return `${level}/${Math.floor((x+ORIGIN_X+WORLD/2)*n)}/${Math.floor((z-ORIGIN_N+WORLD/2)*n)}`;
}

// 取景参数根据本地 Natural Earth 轮廓的投影外接框拟合。竖屏稍俯视，让东北和海南仍能同时入镜。
// 仅调整相机，不拉伸东西、南北比例，也不使用取景框代替边界。
export function nationalView(width:number,height:number){
 const aspect=width/height,portrait=aspect<1;
 const polar=Math.min(56,Math.max(20,38+(aspect-1.33)*36));
 const [x,z]=toWorld(104.21-.00065*polar**2,37.37-.00172*polar**2);
 const fitWidth=(6820-13.6*polar)/(viewSpan*aspect*(portrait&&width<760?.926:.817));
 const fitHeight=4640*Math.cos(polar*Math.PI/180)/(viewSpan*(height<520?.646:.714));
 return {x,z,polar,distance:Math.min(42000,Math.max(6550,fitWidth,fitHeight))};
}
// 只在全国包的真实覆盖内细化，避免全国首屏在画布边缘向公网请求不必要的背景瓦片。
export const extent=[...toWorld(60,62),...toWorld(145,-2)] as [number,number,number,number];
function tileKey(z:number,x:number,y:number):TileKey{return {key:`${z}/${x}/${y}`,z,x,y};}
export function chooseTiles(camera:number[],height:number,maxTiles=160,isVisible?:(tile:TileKey)=>boolean,maxLevel=12,focus?:{x:number;z:number}):TileKey[]{
 const [x0,y0]=lonLatToTile(55,67,3),[x1,y1]=lonLatToTile(151,-12,3);
 const leaves:TileKey[]=[];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)leaves.push(tileKey(3,x,y));
 const scores=new Map<TileKey,number>();
 const score=(t:TileKey)=>{
  if(t.z>=maxLevel||isVisible&&!isVisible(t))return 0;
  const b=tileBounds(t),cx=(b[0]+b[2])/2,cz=(b[1]+b[3])/2;
  const distance=Math.max(1,Math.hypot(camera[0]-cx,camera[1],camera[2]-cz));
  // 斜看河谷时相机正下方往往已经出画。为近景焦点留出足够预算，防止前景
  // 细到 z12 而中央的河床、山顶却落在稀疏父级。远景和全国视图仍按屏幕占比细化。
  const extent=b[2]-b[0];
  let importance=1;
  if(focus&&t.z>=9){
   const gap=Math.hypot(Math.max(0,Math.abs(cx-focus.x)-extent/2),Math.max(0,Math.abs(cz-focus.z)-extent/2));
   importance+=1.15*Math.max(0,1-gap/(extent*1.6));
  }
  return importance*extent*height/(viewSpan*distance);
 };
 // 优先细化屏幕占比最大的瓦片。上限限制整个可见树，不能每帧叠加新网格。
 while(leaves.length+3<=maxTiles){
  let best=-1,value=180;
  leaves.forEach((t,i)=>{let s=scores.get(t);if(s===undefined){s=score(t);scores.set(t,s);}if(s>value){value=s;best=i;}});
  if(best<0)break;
  const p=leaves.splice(best,1)[0];
  for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
   const child=tileKey(p.z+1,p.x*2+dx,p.y*2+dy),b=tileBounds(child);
   if(b[0]<extent[2]&&b[2]>extent[0]&&b[1]<extent[3]&&b[3]>extent[1])leaves.push(child);
  }
 }
 return leaves;
}
export function segmentDistance(x:number,y:number,ax:number,ay:number,bx:number,by:number){
 const dx=bx-ax,dy=by-ay,d=dx*dx+dy*dy;
 const t=d?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/d)):0;
 return Math.hypot(x-ax-dx*t,y-ay-dy*t);
}

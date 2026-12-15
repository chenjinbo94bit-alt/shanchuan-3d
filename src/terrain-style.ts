import {halfSpan} from './everest.ts';
import {readAsset} from './assets.ts';
import {toWorld,segmentDistance,type TileKey,tileBounds,fromWorld} from './scene-geo.ts';
import type {Place,Kind,MapMode} from './types.ts';
import type {Photo} from './imagery.ts';
import {geometryBounds,type Bounds} from './geo.ts';

type Position=[number,number];
interface Vector {id:string;kind:string;points:Position[][];path:Path2D;bounds:Bounds;rank:number}
export interface Relief {pixels:ImageData;mode:MapMode}
const ramps={
 elevation:[[0,71,144,108],[150,111,170,118],[400,167,190,121],[800,207,193,121],[1300,226,184,114],[2100,201,137,81],[3100,161,103,72],[3800,164,135,111],[4500,202,187,160],[5150,235,229,211],[6100,251,252,250]],
 natural:[[0,67,117,90],[400,94,134,98],[900,141,154,108],[1600,170,162,122],[2800,153,139,117],[3600,146,136,126],[4700,188,182,170],[5900,244,244,240]]
};
const [west,north]=toWorld(60,65),[east,south]=toWorld(150,-10);
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export class TerrainStyle {
 vectors:Vector[]=[];
 enabled=new Set<Kind|'provinces'>(['range','peak','river','landform']);
 teaching=false;
 mode:MapMode='elevation';selected='';hovered='';
 riverBounds=new Map<string,Bounds>();
 readonly summit:[number,number];
 constructor(private places:Place[]){this.summit=toWorld(...places.find(p=>p.id==='everest')!.center);}
 async load(signal:AbortSignal){
  const kinds=['land','lakes','outline','provinces','rivers','steps'];
  const sets=await Promise.all(kinds.map(async kind=>{
   const r=await readAsset(`/data/${kind}.geojson`,signal);if(!r.ok)throw new Error(`${kind} 数据加载失败`);
   return r.json();
  }));
  for(const [i,kind] of kinds.entries()){
   for(const feature of sets[i].features){
    const g=feature.geometry,p=feature.properties,id=p.id||'',polygon=g.type.includes('Polygon');
    if(kind==='rivers'){
     const b=geometryBounds(g),old=this.riverBounds.get(id);
     this.riverBounds.set(id,old?[Math.min(old[0],b[0]),Math.min(old[1],b[1]),Math.max(old[2],b[2]),Math.max(old[3],b[3])]:b);
    }
    const parts=g.type==='MultiPolygon'?g.coordinates:g.type==='Polygon'?[g.coordinates]:g.type==='MultiLineString'?[g.coordinates]:[[g.coordinates]];
    for(const part of parts)this.add(id,kind,part,polygon,kind==='steps'?p.transition:p.rank||1);
   }
  }
  for(const p of this.places.filter(p=>p.kind==='range'&&p.path))this.add(p.id,'range',[p.path!],false,1);
 }
 private add(id:string,kind:string,source:Position[][],polygon:boolean,rank:number){
  const points=source.map(line=>line.map(([lon,lat])=>toWorld(lon,lat))),path=new Path2D(),bounds:Bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(const line of points){
   line.forEach(([x,z],i)=>{i?path.lineTo(x,z):path.moveTo(x,z);bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],z);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],z);});
   if(polygon)path.closePath();
  }
  this.vectors.push({id,kind,points,path,bounds,rank});
 }
 private intersects(v:Vector,b:Bounds){return v.bounds[0]<=b[2]&&v.bounds[2]>=b[0]&&v.bounds[1]<=b[3]&&v.bounds[3]>=b[1];}
 affected(bounds:Bounds,ids:string[]){return this.vectors.some(v=>ids.includes(v.id)&&this.intersects(v,bounds));}

 // 目录中心可能在河岸。取最近的真实河段投影作标注锚点，保留原始坐标及走向数据。
 anchor(place:Place,near:Position=place.center):Position{
  const [x,z]=toWorld(...near);
  if(place.kind!=='river')return [x,z];
  let best:Position=[x,z],distance=Infinity;
  for(const v of this.vectors)if(v.kind==='rivers'&&v.id===place.id){
   for(const line of v.points)for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1));
    const u=a+t*dx,w=b+t*dz,d=(u-x)**2+(w-z)**2;
    if(d<distance){best=[u,w];distance=d;}
   }
  }
  return best;
 }

 // 同源海岸线和区域轮廓分别写入两个通道。颜色遮罩不裁断跨境河道，不改变陆地高程。
 mask(tile:TileKey){
  const c=new OffscreenCanvas(256,256).getContext('2d')!,b=tileBounds(tile),scale=256/(b[2]-b[0]);
  c.fillStyle='#000';c.fillRect(0,0,256,256);
  c.setTransform(scale,0,0,scale,-b[0]*scale,-b[1]*scale);
  for(const v of this.vectors){
   if((v.kind!=='land'&&v.kind!=='outline')||!this.intersects(v,b))continue;
   c.fillStyle=v.kind==='land'?'#f00':'#ff0';c.fill(v.path,'evenodd');
  }
  return c.getImageData(0,0,256,256).data;
 }

 shade(tile:TileKey,heights:Float32Array,mask:Uint8ClampedArray,photo?:Photo):Relief{
  const b=tileBounds(tile),step=(b[2]-b[0])/256,ramp=this.mode==='elevation'?ramps.elevation:ramps.natural;
  const pixels=new ImageData(256,256),out=pixels.data,image=photo?.pixels;
  const science=this.mode==='science',satellite=this.mode==='satellite';
  // 珠峰附近在原本不透明的地表颜色中留出一个通道。后画的矢量会提高透明度通道的值，
  // 片元着色器据此保留山脉线、河流和省界，避免近景影像覆盖用户打开的图层。
  const alpha=tile.z>=9&&b[0]<this.summit[0]+halfSpan&&b[2]>this.summit[0]-halfSpan&&b[1]<this.summit[1]+halfSpan&&b[3]>this.summit[1]-halfSpan?128:255;
  for(let y=0;y<256;y++){
   const z=b[1]+(y+.5)*step,lat=fromWorld(0,z)[1],metres=step*1000*Math.cos(lat*Math.PI/180);
   // 地形梯度取自未夸张的高程，跨缩放级别调整晕渲强度。宽邻域刻画谷底，窄邻域保留脊线。
   const gain=Math.min(34,1.3+metres*.007)/(2*metres);
   const n=Math.max(0,y-1)*256,s=Math.min(255,y+1)*256,n4=Math.max(0,y-4)*256,s4=Math.min(255,y+4)*256;
   const fadeZ=clamp(Math.min(z-north,south-z)/1050);
   for(let x=0;x<256;x++){
    const i=y*256+x,j=i*4,h=heights[i],worldX=b[0]+(x+.5)*step;
    const land=mask[j]/255,local=mask[j+1]/255+Math.max(0,(mask[j]-mask[j+1])/255)*clamp((tile.z-6)*.23),fade=fadeZ*clamp(Math.min(worldX-west,east-worldX)/900);
    const depth=clamp(-h/3800);
    let red=18-depth*7,green=61-depth*19,blue=77-depth*17;
    if(land>0){
     const l=y*256+Math.max(0,x-1),r=y*256+Math.min(255,x+1);
     const dx=(heights[r]-heights[l])*gain,dz=(heights[s+x]-heights[n+x])*gain;
     const average=(heights[y*256+Math.max(0,x-4)]+heights[y*256+Math.min(255,x+4)]+heights[n4+x]+heights[s4+x])*.25;
     const curvature=Math.max(-1,Math.min(1,(h-average)*gain*.68));
     const sun=(.83*dx+.52*dz+.77)/Math.sqrt(1+dx*dx+dz*dz);
     // 西北主光照亮脊线，另一方向的宽范围柔光补足背光沟壑。两个尺度都由 DEM 求导。
     const wideX=(heights[y*256+Math.min(255,x+4)]-heights[y*256+Math.max(0,x-4)])*gain*.25;
     const wideZ=(heights[s4+x]-heights[n4+x])*gain*.25;
     const fill=(.36*wideX+.54*wideZ+.68)/Math.sqrt(1+wideX*wideX+wideZ*wideZ);
     const shade=Math.max(.49,Math.min(1.32,1+(sun-.77)*.37+(fill-.68)*.21+curvature*.21));
     let upper=1;while(upper<ramp.length-1&&h>ramp[upper][0])upper++;
     const a=ramp[upper-1],d=ramp[upper],t=clamp((h-a[0])/(d[0]-a[0])),stone=clamp(h/4900);
     const warm=(shade-1)*16,neighbour=land-local;
     red=red*(1-land)+(33+stone*30)*neighbour*shade+((a[1]+(d[1]-a[1])*t)*shade+warm)*local;
     green=green*(1-land)+(62+stone*25)*neighbour*shade+((a[2]+(d[2]-a[2])*t)*shade)*local;
     blue=blue*(1-land)+(70+stone*24)*neighbour*shade+((a[3]+(d[3]-a[3])*t)*shade-warm+Math.max(0,1-shade)*15)*local;
     // 在高山近景用真实坡度分开陡峭岩面与缓坡积雪。坡面明暗只在显示层混色，
     // 不对 DEM 叠加形状，不把坡向计算出的雪色解释为当时的观测结果。
     const grade=Math.sqrt(dx*dx+dz*dz)/(2*metres*gain);
     const wall=clamp((grade-.46)*1.6)*clamp((h-3900)/1550)*clamp((tile.z-8)/3);
     if(this.mode==='elevation'&&wall>0){
      const cover=wall*.54;
      red=red*(1-cover)+120*shade*cover;
      green=green*(1-cover)+124*shade*cover;
      blue=blue*(1-cover)+132*shade*cover;
     }
     if(science){
      const steep=clamp(grade*1.35),high=clamp(h/4800);
      red=(32+high*103+steep*52)*shade;green=(81+high*72+steep*13)*shade;blue=(87+high*65-steep*9)*shade;
     }else if(satellite&&image){
      // 只叠加轻微坡向光，保留历史遥感颜色。
      const light=1+(shade-1)*.38;
      red=image[j]*light;green=image[j+1]*light;blue=image[j+2]*light;
     }else if(this.mode==='natural'&&image){
      // 概览提供区域色相，坡度描述岩壁，高程和影像亮度共同控制雪线过渡。
      // 这是一种景观表达，不能据此判定某块土地的实际植被或当日积雪。
      const steep=clamp((grade-.23)*1.9);
      const snow=clamp((h-4300)/1450)*clamp((image[j+2]+h*.032-185)/96)*(1-wall*.98);
      const rock=steep*(1-snow)*.94,ground=1-rock-snow;
      red=.26*red+.74*((image[j]*1.02+19)*ground+(153-64*wall)*rock+248*snow)*shade;
      green=.26*green+.74*((image[j+1]*1.03+25)*ground+(144-54*wall)*rock+252*snow)*shade;
      blue=.26*blue+.74*((image[j+2]*1.06+23)*ground+(127-29*wall)*rock+255*snow)*shade;
     }
    }
    out[j]=11+(red-11)*fade;out[j+1]=34+(green-34)*fade;out[j+2]=46+(blue-46)*fade;out[j+3]=alpha;
   }
  }
  return {pixels,mode:this.mode};
 }

 paint(tile:TileKey,base:Relief,canvas:HTMLCanvasElement){
  const c=canvas.getContext('2d')!,b=tileBounds(tile),scale=256/(b[2]-b[0]);
  // 缓存底图。悬停及开关图层只需重新合成矢量，避免重复计算每个像素的晕渲。
  c.putImageData(base.pixels,0,0);
  c.save();c.setTransform(scale,0,0,scale,-b[0]*scale,-b[1]*scale);c.lineJoin='round';c.lineCap='round';
  const candidates=this.vectors.filter(v=>this.intersects(v,b));
  const stroke=(v:Vector,color:string,width:number,alpha=1)=>{
   c.strokeStyle=color;c.lineWidth=width/scale;c.globalAlpha=alpha;c.stroke(v.path);
  };
  const national=tile.z<=6;
  for(const v of candidates){
   const kind=v.kind;
   if(kind==='land'||kind==='steps'&&!this.teaching||kind==='provinces'&&!this.enabled.has('provinces')||kind==='range'&&!this.enabled.has('range')||kind==='rivers'&&!this.enabled.has('river'))continue;
   c.setLineDash([]);c.globalAlpha=1;
   if(kind==='lakes'){c.fillStyle='#3899a8';c.fill(v.path,'evenodd');continue;}
   if(kind==='outline'){
    // 全国轮廓是 1∶1000 万级概化数据。近景中放大描边会让边界峰看起来偏离国界，
    // 只在适合读图的全国与区域尺度强调轮廓，不将其当作山口和峰顶的实测分界。
    if(tile.z>=10)continue;
    stroke(v,'#122b32',national?4.5:2.5,national?.35:.22);stroke(v,'#f5dc9c',national?1.9:1.3,national?.94:.75);continue;
   }
   if(kind==='provinces'){c.setLineDash([6/scale,3/scale]);stroke(v,'#ffefcc',1.75,.98);stroke(v,'#5b4730',.9,.9);continue;}
   if(kind==='steps'){
    // 让白色采样线在雪山与平原上都能分辨。连续的深色底线仍沿同一条真实采样折线。
    if(v.rank===0){
     stroke(v,'#09212b',national?8.5:5.5,.89);
     c.setLineDash([14/scale,10/scale]);stroke(v,'#fffeed',national?4.8:3.1);
    }else{
     stroke(v,v.rank===1?'#673721':'#103745',national?9:7,.81);
     stroke(v,v.rank===1?'#ffa75d':'#7de0e6',national?4.5:3);
    }
    continue;
   }
   const active=!!v.id&&(v.id===this.selected||v.id===this.hovered);
   if(kind==='range'){
    c.setLineDash([5/scale,4/scale]);stroke(v,active?'#633519':'#654c2e',active?4.7:1.2,active?.95:.54);
    if(active)stroke(v,'#fff0a3',2.4);
   }
   if(kind==='rivers'){
    const width=(v.rank===1?2.6:1.45)*(national?1.15:1.02)*(active?1.55:1)*(this.mode==='satellite'?.73:1);
    stroke(v,active?'#07537c':'#12627c',width+1.45,active?.96:.74);
    stroke(v,active?'#b1faff':v.rank===1?'#55d4ef':'#6cd6eb',width);
   }
  }
  c.restore();
 }
 pick(x:number,z:number,tolerance:number){
  let best='',distance=tolerance;
  for(const v of this.vectors){
   if(v.kind!=='rivers'&&v.kind!=='range'||v.kind==='rivers'&&!this.enabled.has('river')||v.kind==='range'&&!this.enabled.has('range'))continue;
   if(!this.intersects(v,[x-tolerance,z-tolerance,x+tolerance,z+tolerance]))continue;
   for(const line of v.points)for(let i=1;i<line.length;i++){
    const d=segmentDistance(x,z,...line[i-1],...line[i]);if(d<distance){distance=d;best=v.id;}
   }
  }
  return best;
 }
}

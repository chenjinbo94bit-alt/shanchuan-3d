import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {Place} from '../src/types.ts';
import {geometryBounds,searchFeatures,lonLatToTile} from '../src/geo.ts';
const read=(name:string)=>JSON.parse(readFileSync(new URL(`../public/data/${name}`,import.meta.url),'utf8'));
const places=read('catalog.json') as Place[];
test('必需条目和新增名山完整，山脉不是单点，峰高程与视角独立',()=>{
 assert.equal(places.length,57);assert.equal(new Set(places.map(p=>p.id)).size,places.length);
 for(const [kind,count] of Object.entries({range:14,peak:20,river:12,landform:11}))assert.equal(places.filter(p=>p.kind===kind).length,count);
 for(const p of places){
  assert.ok(p.sources.length>0);assert.ok(p.center[0]>=60&&p.center[0]<=145&&p.center[1]>=0&&p.center[1]<=60);
  assert.ok(p.bounds[0]<=p.center[0]&&p.bounds[2]>=p.center[0]);
  if(p.kind==='range'){assert.ok(p.path&&p.path.length>=3);assert.equal(p.schematic,true);}
 }
 assert.equal(places.find(p=>p.id==='everest')!.elevation,8848.86);
 assert.equal(places.find(p=>p.id==='gongga')!.elevation,7508.9);
});
test('五岳、名山及主峰别称可发现，南岳与北岳不混淆',()=>{
 const names=['泰山','华山','衡山','恒山','嵩山','黄山','武当山','峨眉山','五台山','九华山','普陀山','庐山','青城山','三清山','崂山','雁荡山'];
 for(const name of names){const p=searchFeatures(places,name)[0];assert.equal(p?.name,name);assert.equal(p.kind,'peak');assert.ok(p.facts.some(f=>f.label==='定位说明'));}
 assert.equal(searchFeatures(places,'五岳').length,5);
 for(const [alias,name] of [['东岳','泰山'],['西岳','华山'],['南岳','衡山'],['北岳','恒山'],['中岳','嵩山'],['玉皇顶','泰山'],['莲花峰','黄山'],['天柱峰','武当山']])assert.equal(searchFeatures(places,alias)[0]?.name,name);
 const south=searchFeatures(places,'南岳')[0],north=searchFeatures(places,'北岳')[0];assert.ok(south.center[1]<30&&north.center[1]>38);
});
test('新增名山定位点具有本地z12真实DEM，离线放大不会只剩全国粗网格',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/terrain/manifest.json',import.meta.url),'utf8'));
 for(const p of places.filter(p=>p.aliases.includes('名山'))){const [x,y]=lonLatToTile(...p.center,12);assert.ok(manifest.tiles[`12/${x}/${y}`],p.name);}
 assert.equal(places.filter(p=>p.aliases.includes('名山')).length,16);
});
test('12个水系具有真实几何、唯一feature ID，珠江和海河保留多河段',()=>{
 const rivers=read('rivers.geojson');
 const ids=new Set<number>();
 for(const f of rivers.features){
  assert.equal(f.type,'Feature');assert.ok(['LineString','MultiLineString'].includes(f.geometry.type));
  assert.ok(!ids.has(f.id));ids.add(f.id);
  const b=geometryBounds(f.geometry);assert.ok(b.every(Number.isFinite));
  assert.ok(b[0]>50&&b[2]<150&&b[1]>-5&&b[3]<65);
 }
 for(const p of places.filter(p=>p.kind==='river'))assert.ok(rivers.features.some((f:any)=>f.properties.id===p.id),p.id);
 for(const id of ['pearl','hai']){
  const f=rivers.features.find((f:any)=>f.properties.id===id);assert.equal(f.geometry.type,'MultiLineString');assert.ok(f.geometry.coordinates.length>2);
 }
});
test('省界确实含有数据，不因字段大小写错误变成空图层',()=>{
 assert.ok(read('provinces.geojson').features.length>100);
 assert.ok(read('outline.geojson').features.length>0);
 assert.ok(read('land.geojson').features.length>0);
});

test('珠峰岩雪与目录同中心，波段、坐标、WebP 字节及原始窗口均可追溯',()=>{
 const root=new URL('../public/imagery/',import.meta.url);
 const info=JSON.parse(readFileSync(new URL('everest.json',root),'utf8'));
 const photo=readFileSync(new URL('everest.webp',root));
 assert.deepEqual(info.center,places.find(p=>p.id==='everest')!.center);
 assert.equal(info.crs,'EPSG:3857');assert.equal(info.halfSpanMetres,16000);
 assert.equal(info.date,'2025-01-31');assert.equal(info.copyright,'Contains modified Copernicus Sentinel data 2025');
 assert.equal(info.bytes,photo.length);assert.equal(createHash('sha256').update(photo).digest('hex'),info.sha256);
 assert.equal(photo.toString('ascii',8,16),'WEBPVP8 ');
 assert.equal(photo.readUInt16LE(26)&16383,2816);assert.equal(photo.readUInt16LE(28)&16383,2816);
 assert.equal(info.size,2816);
 assert.equal(info.sources.length,8);
 for(const tile of ['45RVM','45RVL'])for(const band of ['B02','B03','B04','B11']){
  const item=info.sources.find((s:{url:string})=>s.url.endsWith('S2B_'+tile+'_20250131_0_L2A/'+band+'.tif'));
  assert.ok(item);assert.equal(item.resolution,band==='B11'?20:10);assert.match(item.windowSha256,/^[\da-f]{64}$/);
 }
});

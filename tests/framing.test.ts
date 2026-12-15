import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nationalView,toWorld,chooseTiles,tileBounds,worldTile,viewSpan} from '../src/scene-geo.ts';

test('全国取景保留实际轮廓中的大陆、台湾和海南，南海岛屿另有附图',()=>{
 const polygons=JSON.parse(readFileSync('public/data/outline.geojson','utf8')).features[0].geometry.coordinates as number[][][][];
 const points=polygons.flat(2).filter(p=>p[1]>17).map(p=>toWorld(p[0],p[1]));
 for(const [w,h] of [[1280,720],[1440,900],[1024,768],[845,989],[320,568],[390,844],[820,1180],[844,390],[1920,1080]]){
  const {x,z,distance,polar}=nationalView(w,h),angle=polar*Math.PI/180;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const [u,v] of points){
   const scale=h/(viewSpan*(distance-(v-z)*Math.sin(angle)));
   const px=(u-x)*scale/w+.5,py=(v-z)*Math.cos(angle)*scale/h+.5;
   left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
  }
  assert.ok(left>.006&&right<.994&&top>.108&&bottom<.892,`${w}×${h} 留白 ${[left,right,top,bottom]}`);
  assert.ok((right-left)>.72||(bottom-top)>.61,`${w}×${h} 全国轮廓过小`);
  assert.ok(distance>=6500&&distance<=42000);
 }
});

test('通过世界坐标定位可见瓦片，网格内部不需要反复投影经纬度',()=>{
 for(const t of chooseTiles([0,5500,6500],800)){
  const [l,n,r,s]=tileBounds(t);
  assert.equal(worldTile((l+r)/2,(n+s)/2,t.z),t.key);
 }
});

test('同一批可见瓦片数量不超过预算，国家主体优先用本地高程',()=>{
 const frame=nationalView(1280,720),a=frame.polar*Math.PI/180;
 const tiles=chooseTiles([frame.x,Math.cos(a)*frame.distance,frame.z+Math.sin(a)*frame.distance],720,160);
 assert.ok(tiles.length<=160);
 for(const [lon,lat] of [[90,33],[104.1,30.7],[110.7,30.9],[116.4,37.5]]){
  const [x,z]=toWorld(lon,lat);
  assert.ok(tiles.some(t=>t.z>=5&&t.key===worldTile(x,z,t.z)));
 }
});

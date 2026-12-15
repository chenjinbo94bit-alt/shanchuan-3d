import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=(name:string)=>readFileSync(new URL('../public/'+name,import.meta.url));
const manifest=JSON.parse(read('terrain/manifest.json').toString());

test('鳌太展示区域的 z12 数据连续，原瓦片可逐块核验',()=>{
 for(let x=3266;x<=3278;x++)for(let y=1632;y<=1641;y++){
  const key='12/'+x+'/'+y,info=manifest.tiles[key];
  assert.ok(info,key+' 没有原始高程记录');
  const png=read('terrain/'+key+'.png');
  assert.equal(png.readUInt32BE(16),256);
  assert.equal(png.readUInt32BE(20),256);
  assert.equal(png.length,info.bytes);
  assert.equal(createHash('sha256').update(png).digest('hex'),info.sha256);
 }
});

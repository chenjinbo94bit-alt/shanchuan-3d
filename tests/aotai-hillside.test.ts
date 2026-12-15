import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DataTexture,Mesh,Vector3} from 'three';
import {Hillside} from '../src/aotai/hillside.ts';
import {Relief} from '../src/aotai/relief.ts';

const data=readFileSync(new URL('../public/data/aotai.bin',import.meta.url));
const field=new Relief(Uint8Array.from(gunzipSync(data)).buffer);

test('中景林木与碎石根部贴合真实三角面，窗口往返位置与投影一致，远处和轻量模式不绘制',()=>{
 const pattern=new DataTexture(),h=new Hillside(pattern);
 const eye=new Vector3(-2.49,field.height(-2.49,1.05)+.16,1.05);
 h.show(field,eye,160,false);
 assert.ok(h.group.visible);
 const version=h.shadows.version;
 assert.ok(h.shadows.image.data);
 const meshes=[...h.group.children],shadow=h.shadows.image.data.slice();
 assert.ok(shadow.some(b=>b<255));
 function roots(){
  return meshes.map(mesh=>{
   assert.ok(mesh instanceof Mesh);
   const g=mesh.geometry,r=g.getAttribute('root');
   assert.ok(g.instanceCount>0&&g.instanceCount<=r.count);
   for(let i=0;i<g.instanceCount;i++){
    const h=field.height(r.getX(i),r.getZ(i));
    assert.ok(Math.abs(h-r.getY(i))<.000003);
   }
   return r.array.slice(0,4*g.instanceCount);
  });
 }
 const first=roots();
 h.show(field,eye.clone().addScalar(.01),160,false);
 assert.equal(h.shadows.version,version);
 h.show(field,eye.clone().addScalar(.23),160,false);
 assert.ok(h.shadows.version>version);
 h.show(field,eye,160,false);
 assert.deepEqual(roots(),first);
 assert.deepEqual(h.shadows.image.data,shadow);
 h.show(field,eye,160,true);assert.equal(h.group.visible,false);
 h.show(field,eye,160,false);assert.equal(h.group.visible,true);
 h.show(field,eye.clone().add(new Vector3(0,1.5,0)),1660,false);
 assert.equal(h.group.visible,false);
 h.dispose();pattern.dispose();
});

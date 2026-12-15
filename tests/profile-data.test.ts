import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateProfile} from '../src/presentation.ts';
const read=(p:string)=>readFileSync(new URL(`../public/${p}`,import.meta.url));
test('剖面512个原始采样点均有可追溯本地DEM，不把负高程抹平',()=>{
 const data=JSON.parse(read('data/profile.json').toString()),profile=validateProfile(data);
 assert.equal(profile.samples.length,512);assert.equal(profile.sourceZoom,6);
 for(const [key,entry] of Object.entries(profile.sourceFiles!))assert.equal(createHash('sha256').update(read(`terrain/${key}.png`)).digest('hex'),entry.sha256);
 assert.ok(profile.samples[0].elevation>3500);assert.ok(profile.samples.at(-1)!.elevation<100);
 assert.ok(profile.samples.some(s=>s.elevation<0));assert.ok(profile.samples.at(-1)!.km>3500);
 const guides=JSON.parse(read('data/steps.geojson').toString());
 assert.deepEqual(guides.features.find((f:any)=>f.properties.id==='profile-line').geometry.coordinates,profile.route);
 for(const f of guides.features.filter((f:any)=>f.properties.transition))assert.equal(f.properties.schematic,true);
});

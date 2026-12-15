import test from 'node:test';
import assert from 'node:assert/strict';
import {needsLighterRendering,displayExaggeration,validateProfile,nearestSample} from '../src/presentation.ts';
test('全国与局部使用连续、有限的展示倍率，1倍仍可手动固定',()=>{
 assert.equal(displayExaggeration(50),1);assert.equal(displayExaggeration(9000),60);
 assert.ok(displayExaggeration(190)>1.5&&displayExaggeration(300)<3);
 let previous=1;for(let d=50;d<10000;d+=25){const x=displayExaggeration(d);assert.ok(x>=previous&&x<=60);previous=x;}
 assert.ok(Math.abs(displayExaggeration(250)-displayExaggeration(251))<.01);
});
test('剖面只接受有序距离与真实米值，不能用零填补缺失数据',()=>{
 const samples=[{lon:90,lat:33,km:0,elevation:4500},{lon:110,lat:31,km:2000,elevation:100}];
 assert.equal(validateProfile({samples}).samples.length,2);
 for(const samples of [[],[{lon:90,lat:33,km:0,elevation:null}],[{lon:90,lat:33,km:3,elevation:1},{lon:110,lat:31,km:2,elevation:2}]])assert.throws(()=>validateProfile({samples}));
 assert.equal(nearestSample(samples,1800),1);assert.equal(nearestSample(samples,-3),0);
});

test('只在持续低帧率时降低绘制密度，短暂加载和少量卡顿不触发',()=>{
 assert.equal(needsLighterRendering(Array(59).fill(90)),false);
 assert.equal(needsLighterRendering([...Array(44).fill(70),...Array(16).fill(12)]),false);
 assert.equal(needsLighterRendering([...Array(45).fill(51),...Array(15).fill(12)]),true);
 assert.equal(needsLighterRendering([...Array(120).fill(88),...Array(60).fill(20)]),false);
});

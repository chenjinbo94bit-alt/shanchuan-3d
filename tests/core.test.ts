import test from 'node:test';
import assert from 'node:assert/strict';
import { lonLatToTile, decodeHeight, parentWindow, searchFeatures, geometryBounds, resampleElevation } from '../src/geo.ts';

test('三峡经纬度转换到已实际下载的 z12 瓦片', () => {
 assert.deepEqual(lonLatToTile(110.7,30.9,12),[3307,1678]);
 assert.deepEqual(lonLatToTile(0,0,0),[0,0]);
});
test('Terrarium 使用米，不把编码偏移当作海拔', () => {
 assert.equal(decodeHeight(128,0,0),0);
 assert.equal(decodeHeight(162,144,0),8848);
 assert.equal(decodeHeight(127,255,0),-1);
});
test('父级瓦片回退裁剪正确象限，不能拿整张父瓦片填子瓦片', () => {
 assert.deepEqual(parentWindow(7,101,52,6),{z:6,x:50,y:26,sx:128,sy:0,size:128});
 assert.throws(()=>parentWindow(6,50,26,7));
});
test('中文搜索支持别名、去空格、无结果与空查询', () => {
 const list=[{id:'everest',name:'珠穆朗玛峰',aliases:['珠峰'],kind:'peak'}, {id:'yangtze',name:'长江',aliases:['扬子江'],kind:'river'}];
 assert.equal(searchFeatures(list,' 珠峰 ')[0].id,'everest');
 assert.equal(searchFeatures(list,'不存在').length,0);
 assert.equal(searchFeatures(list,'  ').length,0);
});
test('定位范围保留多段几何所有端点与跨境上下游', () => {
 assert.deepEqual(geometryBounds({type:'MultiLineString',coordinates:[[[90,31],[95,28]],[[100,20],[105,10]]]}),[90,10,105,31]);
});
test('粗地形回退按真实高程插值，跨 RGB 进位时不产生假峰或阶梯',()=>{
 const source=new Uint8ClampedArray([127,255,0,255,128,1,0,255,127,255,0,255,128,1,0,255]);
 const out=resampleElevation(source,2,0,0,2,1);
 assert.equal(decodeHeight(out[0],out[1],out[2]),0);
 assert.equal(out[3],255);
});

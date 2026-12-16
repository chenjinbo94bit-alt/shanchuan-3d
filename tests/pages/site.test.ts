import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Relief } from '../../src/aotai/relief.ts';
import { decodeTile } from '../../src/grids.ts';
import { toWorld, fromWorld } from '../../src/scene-geo.ts';
import { reaches, riverPath, RiverCamera } from '../../src/passage.ts';

const site = new URL('../../dist-pages/', import.meta.url);
const bytes = (key: string) => readFileSync(new URL(key, site));
const read = (key: string) => bytes(key).toString('utf8');
const json = (key: string) => JSON.parse(read(key));
type Point = [number, number];
type Feature = {
  properties: { id: string; source: string; license: string; osm_way_ids?: number[]; source_name?: string };
  geometry: { coordinates: Point[][] };
};

test('两个入口在项目子路径下可解析，未把本地水文文件、原始高程或仅限本地的说明带入公开包', () => {
  const files = readdirSync(site, { recursive: true, encoding: 'utf8' });
  assert.ok(files.includes('.nojekyll'));
  assert.ok(files.includes('index.html') && files.includes('aotai.html'));
  assert.match(read('aotai.html'), /溪流是景观模拟/);
  assert.match(read('index.html'), /© OpenStreetMap contributors/);
  assert.ok(!files.includes('river-data.md'));
  let total = 0;
  for (const file of files) {
    const stat = statSync(new URL(file, site));
    if (!stat.isFile()) continue;
    total += stat.size;
    assert.ok(stat.size < 10 * 1024 ** 2, file);
    assert.doesNotMatch(file, /\.(?:zip|png|map|py|ts|env)$/);
    if (!/\.(?:html|css|js|md|geojson|json)$/.test(file)) continue;
    const text = read(file);
    assert.doesNotMatch(text, /HydroRIVERS|HydroSHEDS|HYRIV_ID|40551499|stream-data\.json/i, file);
    if (!/\.(html|css)$/.test(file)) continue;
    for (const [, url] of text.matchAll(/(?:href="|src="|url\(["']?)([^"')\s]+)/g)) {
      if (/^(?:https:|data:|#)/.test(url)) continue;
      const target = new URL(url, new URL(file, site));
      assert.ok(target.href.startsWith(site.href) && existsSync(target), file + ' → ' + url);
    }
  }
  assert.ok(total < 128 * 1024 ** 2);
});

test('每块压缩高程可追溯到清单，按每个层级抽查浏览器的实际解码', async () => {
  const original = json('../public/terrain/manifest.json');
  const packed = json('terrain/manifest.json');
  assert.equal(packed.codec, 'SCG1');
  assert.deepEqual(Object.keys(packed.tiles).sort(), Object.keys(original.tiles).sort());
  const sampled = new Set<string>();
  let size = 0;
  for (const key of Object.keys(packed.tiles)) {
    const tile = packed.tiles[key], file = bytes('terrain/' + key + '.bin');
    const z = key.split('/')[0];
    size += file.length;
    assert.equal(tile.sourceSha256, original.tiles[key].sha256, key);
    assert.equal(tile.bytes, file.length);
    assert.equal(tile.sha256, createHash('sha256').update(file).digest('hex'), key);
    assert.ok(z === '12' ? tile.samples === 256 : [64, 128].includes(tile.samples));
    if (!sampled.has(z)) {
      const grid = await decodeTile(Uint8Array.from(file).buffer, key, true);
      assert.equal(grid.length, 256 * 256);
      assert.ok(grid.every(Number.isFinite));
      sampled.add(z);
    }
  }
  assert.equal(size, packed.bytes);
  assert.equal(sampled.size, 13);
  assert.equal(json('data/profile.json').samples.length, 512);
});

const rivers: Feature[] = json('data/rivers.geojson').features;
test('公开版覆盖目录中每组河流，保留实际分汊，长江三峡沿用 OSM 全部原节点', () => {
  const catalog = json('data/catalog.json') as { id: string; kind: string }[];
  const expected = catalog.filter(p => p.kind === 'river').map(p => p.id);
  assert.equal(expected.length, 12);
  assert.deepEqual(new Set(rivers.map(f => f.properties.id)), new Set(expected));
  for (const key of ['pearl', 'hai']) {
    const names = new Set(rivers.filter(f => f.properties.id === key).map(f => f.properties.source_name));
    assert.ok(names.size >= 3);
  }
  const parts = rivers.filter(f => f.properties.license === 'ODbL 1.0');
  assert.equal(parts.length, 1);
  const osm = parts[0];
  assert.equal(osm.properties.osm_way_ids?.length, 65);
  assert.equal(osm.geometry.coordinates[0].length, 4045);
  // 用原始节点逐个比对，避免离线包的简化或接缝处理误改高精度三峡段。
  const nodes = json('../scripts/input/yangtze-osm.json').elements as {type: string; lon: number; lat: number}[];
  const positions = new Set(nodes.filter(n => n.type === 'node').map(n => [n.lon, n.lat].join()));
  for (const point of osm.geometry.coordinates[0]) assert.ok(positions.has(point.join()));
  for (const f of rivers) if (f !== osm) assert.equal(f.properties.license, 'Public domain');
});

test('长江两处原始缺口只允许镜头跨过，乱序输入可恢复，缺失或异常漂移时报错', () => {
  const lines = rivers.filter(f => f.properties.id === 'yangtze')
    .flatMap(f => f.geometry.coordinates.map(l => l.map(p => toWorld(...p))));
  const path = riverPath(lines.slice().reverse(), 'pages');
  assert.deepEqual(path[0], toWorld(90.794688, 34.300401));
  assert.deepEqual(path.at(-1), toWorld(122.3684686, 30.9935035));
  const camera = new RiverCamera(path);
  const gorge = camera.view(reaches.find(v => v.label === '三峡')!.t);
  assert.deepEqual(fromWorld(gorge.x, gorge.z).map(n => +n.toFixed(7)), [110.7781291, 30.9506535]);
  let last = camera.view(0);
  for (let i = 1; i <= 132 * 60; i++) {
    const pose = camera.view(i / (132 * 60));
    assert.ok(Number.isFinite(pose.x + pose.z + pose.radius + pose.yaw));
    assert.ok(Math.abs(pose.yaw - last.yaw) * 60 < 2);
    last = pose;
  }
  assert.throws(() => riverPath(lines, 'local'));
  assert.throws(() => riverPath(lines.slice(1), 'pages'));
  const bad = structuredClone(lines);
  bad.find(l => l.length === 4045)![0][1] += 10;
  assert.throws(() => riverPath(bad, 'pages'));
});

test('秦岭模拟溪流沿渲染三角面连续下行，两个山谷起点均在有效范围内', () => {
  const field = new Relief(Uint8Array.from(gunzipSync(bytes('data/aotai.bin'))).buffer);
  const stream = json('data/stream.json');
  const points: Point[] = stream.vertices;
  assert.equal(stream.simulated, true);
  assert.ok(points[67] && points[119]);
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const [u, v] = points[i - 1], [x, z] = points[i];
    const dx = x - u, dz = z - v;
    assert.ok((dx || dz) && Math.abs(dx) <= 1 && Math.abs(dz) <= 1 && dx * dz <= 0);
    const a = field.fromRaster(u, v), b = field.fromRaster(x, z);
    const start = field.height(a.x, a.z), end = field.height(b.x, b.z);
    assert.ok(end <= start + .000001);
    const mid = field.height((a.x + b.x) / 2, (a.z + b.z) / 2);
    assert.ok(Math.abs(mid - (start + end) / 2) < .000002);
    length += Math.hypot(dx, dz) * field.step * 1000;
  }
  assert.equal(+length.toFixed(2), stream.lengthMeters);
});

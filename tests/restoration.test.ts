import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (name:string) => readFileSync(new URL('../' + name, import.meta.url));
type FileInfo = { bytes:number, sha256:string };

test('从源站恢复的所有 DEM 和卫星概览均与版本清单一致', () => {
  for (const [dir, ext] of [['terrain', 'png'], ['imagery', 'jpg']]) {
    const manifest = JSON.parse(read('public/' + dir + '/manifest.json').toString('utf8'));
    const entries = Object.entries(manifest.tiles as Record<string, FileInfo>);
    assert.ok(entries.length > 0);
    let bytes = 0;
    for (const [key, info] of entries) {
      const file = read('public/' + dir + '/' + key + '.' + ext);
      assert.equal(file.length, info.bytes, key);
      assert.equal(createHash('sha256').update(file).digest('hex'), info.sha256, key);
      bytes += file.length;
    }
    if (dir === 'terrain') assert.equal(bytes, manifest.bytes);
  }
});

test('精简 OSM 输入仍保留长江主干、船闸和署名，不带贡献者账户字段', () => {
  const osm = JSON.parse(read('scripts/input/yangtze-osm.json').toString('utf8'));
  assert.equal(osm.attribution, '© OpenStreetMap contributors');
  assert.equal(osm.license, 'ODbL 1.0');
  const locks = [];
  for (const item of osm.elements) {
    assert.ok(!('uid' in item || 'user' in item || 'changeset' in item));
    if (item.type === 'way' && item.tags?.lock === 'yes') locks.push(item.id);
  }
  const {features} = JSON.parse(read('public/data/rivers.geojson').toString('utf8'));
  const parts = features.filter((f:{properties:{source_url:string}}) => f.properties.source_url === osm.url);
  assert.equal(parts.length, 1);
  const {properties, geometry} = parts[0];
  assert.equal(properties.relation_version, 68);
  assert.equal(properties.osm_way_ids.length, 65);
  assert.equal(geometry.coordinates[0].length, 4045);
  assert.deepEqual(locks, [224623975, 452417458]);
  assert.deepEqual(properties.lock_way_ids, locks);
});

test('本地重建的河网、剖面和秦岭溪流与已验证快照一致', () => {
  // 源数据或提取规则变化时先复核地理影响，再有意更新基准。统一换行以兼容 Windows。
  const expected = {
    'public/data/rivers.geojson': 'f190923f9706ded8cb77e78e47bf255763bd140d6728d50ff78ef170e77df2e1',
    'public/data/profile.json': '7a08bc384d6300c8312f9f0ecd8ff59c49349d37efcd1505758af7baeda91bb9',
    'src/aotai/stream-data.json': 'ee141f2065b244bba3728d683500faeae3cdbda92d4fd038e05dd64c2d575443'
  };
  for (const [name, sha] of Object.entries(expected)) {
    const content = read(name).toString('utf8').replaceAll('\r\n', '\n');
    assert.equal(createHash('sha256').update(content).digest('hex'), sha, name);
  }
});

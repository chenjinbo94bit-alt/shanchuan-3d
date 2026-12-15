import { existsSync } from 'node:fs';

const required = [
  'public/terrain/0/0/0.png',
  'public/data/rivers.geojson',
  'public/data/profile.json',
  'public/data/aotai.bin',
  'src/aotai/stream-data.json'
];
const missing = required.filter(name => !existsSync(new URL('../' + name, import.meta.url)));
if (missing.length) {
  console.error('缺少本地地理数据，请先执行 npm run setup。\n' + missing.join('\n'));
  process.exit(1);
}

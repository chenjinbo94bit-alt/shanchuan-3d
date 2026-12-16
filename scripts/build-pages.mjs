import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));

// 来源说明与构建的数据集同时切换。缺少插槽时中止，避免误发本地水系的署名或精度描述。
function publicSources(html, { path }) {
  const hike = path.endsWith('aotai.html');
  const slot = hike ? /<!--stream-source-->[\s\S]*?<!--\/stream-source-->/ : /<!--local-credit-->.*?<!--\/local-credit-->/;
  if (!slot.test(html)) throw Error('未找到水系来源标记 ' + path);
  return html.replace(slot, hike ?
    '<p>这里的溪流是景观模拟。根据本次加载的真实高程，在山谷内沿三角网相邻顶点推算连续下行的水面。' +
    '位置、水宽、水深、流速和石滩都未经实测，不可用于路线选择或涉水判断。</p>' +
    '<p><a href="./data-sources.md" target="_blank" rel="noopener">查看公开版数据说明</a></p>' : '');
}

export async function buildPages(python) {
  const cache = join(root, '.cache');
  mkdirSync(cache, { recursive: true });
  const temp = mkdtempSync(join(cache, 'pages-'));
  const assets = join(temp, 'public');
  const data = join(assets, 'data');
  const run = (executable, ...args) => execFileSync(executable, args, { cwd: root, stdio: 'inherit' });
  function copy(from, to = from.replace(/^public\/|^docs\//, '')) {
    const file = join(assets, to);
    mkdirSync(dirname(file), { recursive: true });
    copyFileSync(join(root, from), file);
  }
  try {
    // 根目录下的 public 可能已有完整版生成物。公开站只允许清单中的文件，不从 dist 增量叠加。
    run(python, 'scripts/pack-atlas.py', '--terrain-only', assets);
    for (const name of ['catalog.json', 'context-sources.json', 'lakes.geojson', 'land.geojson',
      'ocean.geojson', 'outline.geojson', 'provinces.geojson', 'steps.geojson']) copy('public/data/' + name);
    for (const name of ['terrain-attribution.md', 'three-license.txt', 'imagery/manifest.json',
      'imagery/everest.json', 'imagery/everest.webp']) copy('public/' + name);
    const imagery = JSON.parse(readFileSync(join(assets, 'imagery/manifest.json'), 'utf8'));
    for (const tile of Object.keys(imagery.tiles)) copy('public/imagery/' + tile + '.jpg');
    for (const view of ['plateau', 'basin', 'gorges', 'plain']) copy('public/views/' + view + '.jpg');
    copy('docs/pages-data.md', 'data-sources.md');
    copy('docs/catalog-sources.md');
    copy('docs/terrain-presentation.md');
    copy('LICENSE', 'LICENSE.txt');
    run(python, 'scripts/prepare-profile.py', join(data, 'profile.json'));
    run(process.execPath, 'scripts/prepare-aotai.mjs', join(data, 'aotai.bin'));
    run(python, 'scripts/prepare-pages.py', data);

    // 让两个入口共享 Three.js 和压缩地形，行走场景和材质仍由鳌太页面按需加载。
    // 解析时直接绑定本次生成的模拟溪流，因此干净克隆无需先运行完整版 setup。
    await build({
      mode: 'pages',
      base: './',
      publicDir: assets,
      resolve: { alias: [{ find: './stream-data.json', replacement: join(data, 'stream.json') }] },
      plugins: [{ name: 'public-sources', transformIndexHtml: { order: 'pre', handler: publicSources } }],
      build: { outDir: 'dist-pages', emptyOutDir: true, rolldownOptions: { input: ['index.html', 'aotai.html'] } }
    });
    writeFileSync(join(root, 'dist-pages', '.nojekyll'), '');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const windows = process.platform === 'win32';
const system = process.env.PYTHON || (windows ? 'python' : 'python3');
const python = windows ? '.venv/Scripts/python.exe' : '.venv/bin/python';

function run(command, ...args) {
  // 分阶段运行。上游校验失败立即退出，不能用旧河道或占位网格掩盖本次失败。
  const result = spawnSync(command, args, {
    cwd: root, stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1', PYTHONUNBUFFERED: '1' }
  });
  if (result.error) console.error(`无法启动 ${command}，请检查 README 中的环境要求。`, result.error.message);
  if (result.status !== 0) process.exit(result.status || 1);
}

const pages = process.argv.includes('--pages');
console.log(pages ? '准备公开版高程和河网。' : '准备本地数据。高程和河网遵循独立使用条款，详见 THIRD_PARTY.md。');
if (!existsSync(new URL('../' + python, import.meta.url))) run(system, '-m', 'venv', '.venv');
run(python, '-m', 'pip', 'install', '--disable-pip-version-check', '--only-binary=:all:', '-r', 'requirements.txt', ...(pages ? ['Pillow>=10,<14'] : []));

// 先校验可复用的原件。所有下载都由显式的 setup 命令触发，安装 npm 依赖不访问数据源。
run(python, 'scripts/prepare-terrain.py');
// 公开构建从原始高程和可公开分发的河网独立生成，不读取本地版的水文文件。
if (pages) {
  const { buildPages } = await import('./build-pages.mjs');
  await buildPages(python);
} else {
  run(python, 'scripts/hydro.py');
  run(python, 'scripts/prepare-rivers.py');
  run(python, 'scripts/prepare-profile.py');
  run(python, 'scripts/prepare-aotai-stream.py', '.cache/hydro/as.zip');
  run(process.execPath, 'scripts/prepare-aotai.mjs');
  console.log('数据准备完成。执行 npm run dev 即可打开地图。');
}

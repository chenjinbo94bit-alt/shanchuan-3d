"""仅用于重建全国卫星概览。普通构建直接使用随项目分发的原始 JPEG。"""
import hashlib
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

PUBLIC = Path(__file__).resolve().parents[1] / 'public'
SOURCE = ('https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/'
          'BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8')
OUT = PUBLIC / 'imagery'


def fetch(key):
    z, x, y = key.split('/')
    path = OUT / (key + '.jpg')
    if not path.exists():
        # 服务按行、列排列。与地形共用 z/x/y 文件名，保留原始字节和可追溯的校验记录。
        data = subprocess.check_output([
            'curl', '--fail', '--silent', '--show-error', '--max-time', '30',
            '--retry', '2', '--retry-all-errors', f'{SOURCE}/{z}/{y}/{x}.jpeg'])
        if not data.startswith(b'\xff\xd8') or not data.endswith(b'\xff\xd9'):
            raise ValueError(f'影像响应异常 {key}')
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    data = path.read_bytes()
    return key, dict(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())


if __name__ == '__main__':
    tiles = json.loads((PUBLIC / 'terrain/manifest.json').read_text())['tiles']
    with ThreadPoolExecutor(3) as pool:
        entries = dict(pool.map(fetch, sorted(k for k in tiles if 3 <= int(k.split('/')[0]) <= 5)))
    result = dict(source=SOURCE, layer='BlueMarble_NextGeneration', year=2004,
                  accessed='2026-12-15', crs='EPSG:3857', maxZoom=5, tiles=entries)
    (OUT / 'manifest.json').write_text(json.dumps(result, indent=2) + '\n')
    print(len(entries), '块全国卫星概览', sum(v['bytes'] for v in entries.values()), '字节')

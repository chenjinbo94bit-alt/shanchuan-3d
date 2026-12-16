"""从生产构建生成压缩静态目录。仅在构建时依赖 NumPy 和 Pillow。"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import shutil
import struct
import tarfile
import tempfile
import zlib

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
LIMIT = 100 * 1024**2
CODEC = 'SCG1'


def encode(samples, zoom, x, y, bits):
    # 二维差分消去坡面的共同趋势，ZigZag 将正负残差放到一起。
    # 按位分组，让相邻采样值共有的低位和稀疏的高位各自连续。浏览器原生 DEFLATE 即可解码。
    diff = samples.copy()
    diff[:, 1:] -= samples[:, :-1]
    diff[1:] = diff[1:] - diff[:-1]
    zz = ((diff << 1) ^ (diff >> 31)).astype('<u4')
    planes = max(1, int(zz.max()).bit_length())
    shifts = np.arange(planes, dtype=np.uint32)[:, None]
    binary = ((zz.reshape(1, -1) >> shifts) & 1).astype(np.uint8)
    raw = np.packbits(binary, axis=1, bitorder='little').tobytes()
    body = zlib.compress(raw, 6)
    # 头部的坐标用于发现错片或缓存串片，原始 z12 的小数不截断。
    head = struct.pack('<4sHBBII', CODEC.encode(), samples.shape[0], planes, bits,
                       zoom << 24 | x << 12 | y, len(body))
    # 发布前逐点反算，既检查位序，也检查整数符号和累加方向。
    back = np.frombuffer(zlib.decompress(body), dtype='u1')
    binary = np.unpackbits(back, bitorder='little').reshape(planes, -1)
    q = (binary << shifts).sum(axis=0, dtype=np.int32).reshape(zz.shape)
    restored = ((q >> 1) ^ -(q & 1)).cumsum(0).cumsum(1)
    if not np.array_equal(samples, restored):
        raise ValueError(f'差分反算失败 {zoom}/{x}/{y}')
    return head + body


def make_grid(key, tiles, destination, source):
    zoom, x, y = map(int, key.split('/'))
    original = source / 'terrain' / (key + '.png')
    source_hash = hashlib.sha256(original.read_bytes()).hexdigest()
    if source_hash != tiles[key]['sha256']:
        raise ValueError(f'原始地形与清单不符 {key}')
    with Image.open(original) as image:
        if image.mode != 'RGB' or image.size != (256, 256):
            raise ValueError(f'不支持的 Terrarium 瓦片 {key}')
        a = np.asarray(image, np.int32)
    values = ((a[:, :, 0] * 256 + a[:, :, 1] - 32768) * 256 + a[:, :, 2])
    children = any(f'{zoom+1}/{2*x+i}/{2*y+j}' in tiles for i in range(2) for j in range(2))
    if zoom == 12:
        # 保留每个原始采样点，包括海底的 1/256 米编码；编码步长不等于测量精度。
        bits = 8
    else:
        # z6 是全国视角常见的最细层。z11 常与原生山峰瓦片一起入镜，保留 128 格以减小远近切换的分辨率差。
        # 在像元中心做整块面积平均，避免抽行造成窄山脊混叠；海岸的显示由原矢量遮罩控制。
        step = 2 if zoom in (6, 7, 11) or (zoom == 10 and not children) else 4
        n = 256 // step
        values = np.rint(values.reshape(n, step, n, step).mean((1, 3)) / 64).astype(np.int32)
        bits = 2
    data = encode(values, zoom, x, y, bits)
    target = destination / 'terrain' / (key + '.bin')
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    info = dict(bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
                samples=values.shape[0], sourceSha256=source_hash)
    if 'accessed' in tiles[key]:
        info['accessed'] = tiles[key]['accessed']
    return key, info


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path, help='新的输出目录，避免覆盖过往发布包')
    parser.add_argument('--terrain-only', action='store_true', help='仅压缩 public 中的原始高程，不复制本地站点')
    args = parser.parse_args()
    out = args.destination.resolve()
    source = ROOT / 'public' if args.terrain_only else DIST
    if out.exists() or out.is_relative_to(DIST):
        raise SystemExit('请指定 dist 以外的全新发布目录')
    manifest = json.loads((source / 'terrain/manifest.json').read_text())
    tiles = manifest['tiles']
    images = json.loads((source / 'imagery/manifest.json').read_text())['tiles']
    # 近景整块共享一份投影纹理，检查打包文件与加工清单，禁止以过期或损坏资源替换。
    detail = json.loads((source / 'imagery/everest.json').read_text())
    if hashlib.sha256((source / 'imagery/everest.webp').read_bytes()).hexdigest() != detail['sha256']:
        raise ValueError('珠峰近景与影像清单不符')
    for key in tiles:
        if 3 <= int(key.split('/')[0]) <= 5:
            image = (source / 'imagery' / (key + '.jpg')).read_bytes()
            if hashlib.sha256(image).hexdigest() != images[key]['sha256']:
                raise ValueError(f'卫星概览与校验清单不符 {key}')
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        stage = Path(tmp) / 'site'
        if not args.terrain_only:
            shutil.copytree(source, stage, ignore=shutil.ignore_patterns('terrain', '.DS_Store', '*.map'))
        with ThreadPoolExecutor(5) as pool:
            blocks = dict(pool.map(lambda k: make_grid(k, tiles, stage, source), sorted(tiles)))
        manifest.update(codec=CODEC, tiles=blocks, bytes=sum(t['bytes'] for t in blocks.values()))
        (stage / 'terrain/manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, separators=(',', ':')))
        if args.terrain_only:
            # 公开站点在 Vite 构建后核对整包。这里仅交付通过哈希和逐点反算的高程。
            stage.rename(out)
            print(f"{len(blocks)} 块 · 地形 {manifest['bytes']:,} 字节")
            return
        with tarfile.open(Path(tmp) / 'measure.tar.gz', 'w:gz', format=tarfile.USTAR_FORMAT, compresslevel=9) as tar:
            tar.add(stage, arcname='.')
        size = (Path(tmp) / 'measure.tar.gz').stat().st_size
        print(f"{len(blocks)} 块 · z12 逐点无损 {sum(t['samples'] == 256 for t in blocks.values())} 块"
              f" · 地形 {manifest['bytes']:,} 字节 · 预估发布包 {size:,} 字节")
        if size >= LIMIT:
            raise SystemExit('超过 100 MiB 体积预算，请检查资源清单')
        stage.rename(out)


if __name__ == '__main__':
    main()

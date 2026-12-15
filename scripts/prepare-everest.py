"""制作珠峰近景的随包表面纹理。仅离线数据加工需要 rasterio、NumPy 和 Pillow。"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
import rasterio as rio
from PIL import Image
from rasterio.transform import from_bounds
from rasterio.warp import transform, reproject, Resampling

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'public' / 'imagery'
ITEMS = ['S2B_45RVM_20250131_0_L2A', 'S2B_45RVL_20250131_0_L2A']
BANDS = {'red': 'B04', 'green': 'B03', 'blue': 'B02', 'swir16': 'B11'}
SIZE = 2816
HALF = 16000


def extract(folder, item, name):
    """仅取云优化栅格中的珠峰窗口。两个相邻分幅使用同一天、同一颗卫星的同一次过境。"""
    path = folder / f'{item}_{name}.tif'
    url = ('https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/'
           f'45/R/{item[7:9]}/2025/1/{item}/{BANDS[name]}.tif')
    if not path.exists():
        with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MULTIRANGE='SERIAL',
                     CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='2',
                     GDAL_HTTP_TIMEOUT='40', GDAL_HTTP_RETRY_DELAY='2'):
            with rio.open('/vsicurl/' + url) as src:
                l, b, r, t = src.bounds
                box = src.window(max(l, 477000), max(b, 3080500),
                                 min(r, 508000), min(t, 3111300)).round_offsets().round_lengths()
                pixels = src.read(1, window=box)
                with rio.open(path, 'w', driver='GTiff', height=box.height, width=box.width, count=1,
                              dtype=pixels.dtype, crs=src.crs, transform=src.window_transform(box),
                              nodata=0, compress='deflate', predictor=2) as out:
                    out.write(pixels, 1)
    return path, url


def mosaic(folder, name, grid, sources):
    # 输入为 UTM 45N，输出与渲染器共用 EPSG:3857，网格原点在像元左上边界。
    # B11 以 20 米观测，重采样后只用于辅助分色，不能把它解释为 10 米的积雪测量。
    halves = []
    for item in ITEMS:
        path, url = extract(folder, item, name)
        with rio.open(path) as src:
            pixels = src.read(1)
            if src.crs.to_epsg() != 32645 or src.res != ((20., 20.) if name == 'swir16' else (10., 10.)):
                raise ValueError('波段投影或采样间距异常 ' + url)
            sources.append(dict(url=url, window=list(src.bounds), resolution=src.res[0],
                                windowSha256=hashlib.sha256(pixels.astype('<u2').tobytes()).hexdigest()))
            result = np.zeros((SIZE, SIZE), np.float32)
            reproject(pixels, result, src_crs=src.crs, src_transform=src.transform,
                      dst_crs='EPSG:3857', dst_transform=grid,
                      src_nodata=0, dst_nodata=0, resampling=Resampling.cubic if name != 'swir16' else Resampling.bilinear)
            # 三次重采样在黑白交界可能过冲。过冲回落到相同位置的双线性值，原始缺测依旧为零。
            if np.any(result < 0):
                baseline = np.zeros_like(result)
                reproject(pixels, baseline, src_crs=src.crs, src_transform=src.transform,
                          dst_crs='EPSG:3857', dst_transform=grid, src_nodata=0, dst_nodata=0,
                          resampling=Resampling.bilinear)
                result[result < 0] = baseline[result < 0]
            halves.append(result)
    north, south = halves
    # 重叠区约十公里，只在两幅都有效的地方羽化，防止同次过境分幅各自的大气校正产生横线。
    fade = np.clip((np.arange(SIZE, dtype=np.float32)[:, None] / SIZE - .44) / .16, 0, 1)
    weight = np.where(north == 0, 1, np.where(south == 0, 0, fade))
    result = north + weight * (south - north)
    if np.any(result <= 0):
        print(name, '无观测像元', int(np.count_nonzero(result <= 0)))
    return result * .0001


def light_from_dem(center, grid):
    # 读取与页面相同的珠峰 z12 原始格网。取景外围预留 11 km 的投影距离，
    # 让图幅边缘的山也能遮住日光。只改变显示明暗，无需移动或细分任何网格顶点。
    def tile(x, y):
        with Image.open(ROOT / f'public/terrain/12/{x}/{y}.png') as src:
            v = np.asarray(src, np.float32)
        return v[:, :, 0] * 256 + v[:, :, 1] + v[:, :, 2] / 256 - 32768

    height = np.block([[tile(x, y) for x in range(3033, 3040)] for y in range(1712, 1719)])
    world = 2 * np.pi * 6378137
    step = world / 2**20
    source = rio.transform.from_origin(world * (3033 / 4096 - .5), world * (.5 - 1712 / 4096), step, step)
    spacing = step * np.cos(np.radians(center[1]))
    az, alt = np.radians([268, 11])
    dz, dx = np.gradient(height, spacing)
    north, east = np.cos(az), np.sin(az)
    direct = (np.sin(alt) - np.cos(alt) * (dx * east - dz * north)) / np.sqrt(1 + dx * dx + dz * dz)
    # 从每个像元向侧光方向检查地平线仰角。近处密采，远处疏采，降低山脊处阴影跳变。
    horizon = np.zeros_like(height)
    for distance in np.unique(np.round(np.geomspace(1, 305, 94)).astype(int)):
        rows, cols = int(round(distance * north)), int(round(distance * east))
        # 以光线方向错开两个有效窗口，外围从相邻真实瓦片读取，禁止数组绕回。
        source_y = slice(max(0,-rows), height.shape[0]-max(0,rows))
        source_x = slice(max(0,cols), height.shape[1]+min(0,cols))
        dest = np.s_[max(0,rows):height.shape[0]+min(0,rows), max(0,-cols):height.shape[1]-max(0,cols)]
        slope = (height[source_y, source_x] - height[dest]) / (np.hypot(rows, cols) * spacing)
        np.maximum(horizon[dest], slope, out=horizon[dest])
    visible = np.clip(.5 + (np.tan(alt) - horizon) / .105, 0, 1)
    sunlight = visible * np.clip(direct * 1.33, 0, 1) ** .72
    result = np.empty((SIZE, SIZE), np.float32)
    reproject(sunlight, result, src_crs='EPSG:3857', src_transform=source, dst_crs='EPSG:3857',
              dst_transform=grid, resampling=Resampling.bilinear)
    return result


def render(sun, red, green, blue, swir16):
    # 该批影像已由发布方扣除反射率偏移量。用可见光与短波红外的差异减弱阴影中雪与岩石的混淆。
    # 以下只做展示用的色调压缩和冷暖分离。极亮雪面保留层次，所有纹理均来自实际波段。
    # 缺测通道不参与计算。使用同一位置其余可见光的实测值归一化，绝不拿零值画黑点。
    weights = .27 * (red > 0) + .61 * (green > 0) + .12 * (blue > 0)
    if np.any(weights == 0):
        raise ValueError('存在没有可见光观测的像元，停止打包')
    light = (red * .27 + green * .61 + blue * .12) / weights.astype(np.float32)
    ndsi = (green - swir16) / (green + swir16 + .0001)
    snow = np.where((green > 0) & (swir16 > 0), np.clip((ndsi - .19) / .50, 0, 1), .5)
    tone = np.clip((light - .016) / (light + .42) * 1.24, 0, 1)
    tone = .094 + (.73 + .21 * snow) * tone
    # 从影像自身取两个尺度的局部反差，补偿重投影与显卡双线性过滤的柔化。
    # 限幅避免雪线光晕，不补不存在的纹理，不将亮度当作高程。
    def soften(values, step):
        for axis in (0, 1):
            values = .5 * values + .25 * (np.roll(values, -step, axis) + np.roll(values, step, axis))
        return values

    smooth = soften(soften(tone, 1), 1)
    broad = soften(soften(smooth, 2), 4)
    tone += np.clip(.82 * (tone - smooth) + .30 * (smooth - broad), -.095, .095)
    hue = np.where((red > 0) & (blue > 0), np.clip((blue - red) * .52, -.043, .052), 0)
    shadow = (1 - tone) * (.115 + .10 * snow)
    rgb = np.stack((tone - hue - shadow * .32, tone + shadow * .18,
                    tone + hue + shadow * .86), axis=-1)
    # 冷色天光与偏暖的侧光用于帮助阅读几何形态，不代表卫星成像时的真实日照。
    rgb *= np.array([.65,.76,.89], np.float32) + sun[:, :, None] * np.array([.74,.40,.16], np.float32)
    rgb = np.minimum(rgb, .85) + .15 * (1 - np.exp(-np.maximum(0, rgb - .85) / .17))
    return Image.fromarray(np.rint(np.clip(rgb, 0, 1) * 255).astype(np.uint8))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path, help='公开 COG 裁剪缓存目录，不能放进 public')
    args = parser.parse_args()
    if args.cache.resolve().is_relative_to(ROOT / 'public'):
        raise SystemExit('缓存目录不能放进 public')
    args.cache.mkdir(exist_ok=True, parents=True)
    catalog = json.loads((ROOT / 'public/data/catalog.json').read_text())
    center = next(p['center'] for p in catalog if p['id'] == 'everest')
    x, y = transform('EPSG:4326', 'EPSG:3857', [center[0]], [center[1]])
    grid = from_bounds(x[0] - HALF, y[0] - HALF, x[0] + HALF, y[0] + HALF, SIZE, SIZE)
    sources = []
    img = render(light_from_dem(center, grid), *(mosaic(args.cache, band, grid, sources) for band in BANDS))
    path = DEST / 'everest.webp'
    img.save(path, format='WEBP', quality=80, method=5)
    data = path.read_bytes()
    manifest = dict(copyright='Contains modified Copernicus Sentinel data 2025',
                    date='2025-01-31', crs='EPSG:3857', center=center, halfSpanMetres=HALF,
                    size=SIZE, bytes=len(data), sha256=hashlib.sha256(data).hexdigest(), sources=sources)
    path.with_suffix('.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'{path.name} · {SIZE} × {SIZE} · {len(data):,} 字节')


if __name__ == '__main__':
    main()

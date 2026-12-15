"""按 HydroRIVERS 的实际河段和 DEM 三角形生成谷底水面参考线，仅用于鳌太 PC 场景。"""
from pathlib import Path
import argparse
from hydro import verified
import json
import math
import subprocess
import zipfile

import numpy as np
import shapefile

ROOT = Path(__file__).resolve().parents[1]
ID = 40551499
NEIGHBORS = ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, 1), (1, -1))


def reference(file):
    # 使用原始河网的数字化顺序，并核验下游拓扑，避免把相邻谷地的支沟拼入同一条线。
    if not verified(file, 'as'):
        raise ValueError('请指定已核验的 HydroRIVERS 亚洲 v1.0 原始 zip 文件')
    with zipfile.ZipFile(file) as archive:
        shp = next(n for n in archive.namelist() if n.endswith('HydroRIVERS_v10_as.shp'))
    with shapefile.Reader(str(file) + '/' + shp) as reader:
        for shape in reader.iterShapes(bbox=[107.31, 33.81, 107.87, 34.06]):
            record = reader.record(shape.oid)
            if record['HYRIV_ID'] == ID:
                assert record['NEXT_DOWN'] == 40551772 and len(shape.parts) == 1
                return np.array([pixel(*point) for point in shape.points])
    raise ValueError('没有找到参考河段')


def pixel(lon, lat):
    # 与高程切片的像素中心对齐，WGS84 经纬度转 12 级 Web Mercator 栅格坐标。
    x = (lon + 180) / 360 * 2**20 - 3266 * 256 - .5
    z = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 2**19 - 1632 * 256 - .5
    return x, z


def read_dem():
    code = ('import {readRelief} from "./scripts/aotai-raster.mjs";'
            'process.stdout.write(Buffer.from(readRelief().buffer))')
    raw = subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=ROOT)
    return np.frombuffer(raw, dtype=np.uint16).reshape(2560, 3328)


def channel(path, dem):
    # 原矢量分辨率约 15 角秒，无法在近景直贴。给每个 DEM 节点标上到折线的距离和下游里程。
    x0, z0 = np.floor(path.min(axis=0) - 14).astype(int)
    x1, z1 = np.floor(path.max(axis=0) + 14).astype(int)
    assert x0 >= 768 and x1 < 2368 and z0 >= 896 and z1 < 1728
    z, x = np.mgrid[z0:z1+1, x0:x1+1]
    h = dem[z, x].astype(float)
    nearest = np.full(h.shape, np.inf)
    along = np.zeros_like(h)
    length = 0
    for (ax, az), (bx, bz) in zip(path, path[1:]):
        dx, dz = bx - ax, bz - az
        r = math.hypot(dx, dz)
        if r == 0:
            continue
        t = np.clip(((x-ax)*dx + (z-az)*dz)/r**2, 0, 1)
        dist = np.hypot(x-ax-t*dx, z-az-t*dz)
        best = dist < nearest
        along[best] = length + t[best]*r
        nearest[best] = dist[best]
        length += r
    band = nearest < 12
    bins = np.rint(along).astype(int)
    minima = np.full(math.ceil(length)+1, np.inf)
    np.minimum.at(minima, bins[band], h[band])
    padded = np.pad(minima, 2, constant_values=np.inf)
    floor = np.minimum.reduce([padded[i:i+len(minima)] for i in range(5)])
    above = h - floor[bins]

    # 高程从高到低、等高按参考里程排序，形成无环图。只沿渲染网格的六条邻边找连续下坡，
    # 对偏离矢量、偏离谷底、过陡和折返分别扣分。找不到贯通区间时仅保留最有依据的一段。
    valid = (nearest <= 10.5) & (above <= 28)
    nodes = sorted(map(tuple, np.argwhere(valid)), key=lambda p: (-h[p], along[p]))
    scores, came = {}, {}
    for at in nodes:
        k, j = at
        score = 0
        for dz, dx in NEIGHBORS:
            prev = (k+dz, j+dx)
            if prev not in scores:
                continue
            progress = along[at] - along[prev]
            if not -2.2 <= progress <= 4:
                continue
            drop = h[prev] - h[at]
            cost = .07 + .028*above[at] + .002*nearest[at]**2 + .028*drop + .1*max(0, drop-9)
            candidate = scores[prev] + progress - cost
            if candidate > score:
                score = candidate
                came[at] = prev
        scores[at] = score
    at = max(nodes, key=scores.get)
    result = [at]
    while at in came:
        at = came[at]
        result.append(at)
    result.reverse()
    points = [[int(x[p]), int(z[p])] for p in result]
    offsets = np.array([nearest[p] for p in result])*31.68458419
    print(len(points), '个网格节点，顶点校正距离中位数和最大值（米）', np.median(offsets), offsets.max())
    return points


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('archive', type=Path, help='HydroRIVERS_v10_as_shp.zip')
    path = reference(args.parse_args().archive.resolve())
    points = channel(path, read_dem())
    if len(points) < 100:
        raise ValueError('连续贴合区间过短，中止生成')
    output = {'hydroRiversId': ID, 'reference': path.round(5).tolist(), 'vertices': points}
    (ROOT/'src/aotai/stream-data.json').write_text(
        json.dumps(output, separators=(',', ':')) + '\n', encoding='utf-8')

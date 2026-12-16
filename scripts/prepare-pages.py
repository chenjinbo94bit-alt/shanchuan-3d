"""仅从随仓库分发的河流线和本次构建的秦岭高程生成公开站的水系。"""
import gzip
import heapq
import json
import math
from pathlib import Path
import struct
import sys

import numpy as np
from shapely.geometry import Point, shape
from shapely.ops import substring

from river_inputs import INPUT, TARGETS, yangtze_main


def rivers():
    source = json.loads((INPUT / 'ne-rivers.geojson').read_text(encoding='utf8'))
    osm = yangtze_main(1)
    yibin = Point(osm['geometry']['coordinates'][0][0])
    features = [osm]
    secondary = {'Dong', 'Bei', 'You', 'Yong', 'Yu', 'Zuo', 'Duliu', 'Liu', 'Rong', 'Zhang'}
    for key, (label, names) in TARGETS.items():
        for original in source['features']:
            name = original['properties']['name']
            if name not in names:
                continue
            geometry = shape(original['geometry'])
            # 排除淮河流域同名的 Quan。珠江水系保留广西的黔江和真实分汊。
            if key == 'pearl' and geometry.bounds[1] > 27:
                continue
            lines = []
            for line in geometry.geoms:
                if key == 'yangtze':
                    # 宜宾以下全部采用 OSM。只在原折线上截取接近宜宾的那段，
                    # 不吸附源节点，不把两份资料之间的空隙绘成直线河道。
                    if name == 'Yangtze':
                        continue
                    if name == 'Chang Jiang':
                        if line.distance(yibin) > .02:
                            continue
                        line = substring(line, 0, line.project(yibin))
                lines.append(list(line.coords))
            if lines:
                features.append({
                    'type': 'Feature', 'id': len(features) + 1,
                    'properties': {
                        'id': key, 'name': label, 'source_name': name, 'rank': 2 if name in secondary else 1,
                        'source': 'Natural Earth rivers (1:10m)', 'license': 'Public domain',
                        'source_url': 'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/',
                        'acquired': '2026-11-26', 'source_resolution': '1:10 million'
                    },
                    'geometry': {'type': 'MultiLineString', 'coordinates': lines}
                })
    if {f['properties']['id'] for f in features} != set(TARGETS):
        raise ValueError('河流目录与公开版线形不匹配')
    return {'type': 'FeatureCollection', 'metadata': {
        'coordinate_system': 'EPSG:4326', 'river_system_count': len(TARGETS),
        'license': 'Natural Earth public domain; OSM-derived Yangtze feature © OpenStreetMap contributors, ODbL 1.0',
        'method': 'Natural Earth named lines, clipped at Yibin. Original OSM relation 9392345 below Yibin. No invented links.'
    }, 'features': features}


def simulated_stream(binary):
    # 直接复用本次网页实际读取的高程，避免单独一套重采样、投影或河道参考。
    raw = gzip.decompress(binary)
    if raw[:8] != b'QINLING1':
        raise ValueError('秦岭高程版本不符')
    w, h, spacing = struct.unpack_from('<HHd', raw, 8)
    xs = np.frombuffer(raw, '<u2', w, 32)
    zs = np.frombuffer(raw, '<u2', h, 32 + w * 2)
    values = np.frombuffer(raw, '<i2', w * h, 32 + (w + h) * 2).reshape(h, w)
    heights = values.cumsum(0).cumsum(1)
    # 仅在主脊南侧的连续、高密度网格中选取一段山谷。坐标是栅格下标，并非实地轨迹。
    left, right, top, bottom = 1680, 1780, 1396, 1507
    x0, z0 = int(xs.searchsorted(left)), int(zs.searchsorted(top))
    if not (np.array_equal(xs[x0:x0+right-left], np.arange(left, right)) and
            np.array_equal(zs[z0:z0+bottom-top+1], np.arange(top, bottom+1))):
        raise ValueError('模拟溪谷需要原分辨率的连续三角网')
    field = heights[z0:z0+bottom-top+1, x0:x0+right-left]
    low = field.min(axis=1)
    start = (int(field[0].argmin()), 0)
    costs = {start: 0}
    parents = {start: None}
    queue = [(0, start)]
    # 沿实际三角形的六条邻边搜索，不允许逆坡。按谷底相对高度计价，
    # 同样接近谷底时偏向落差较小的连续路径。找不到路径时拒绝生成水面。
    while queue:
        cost, pos = heapq.heappop(queue)
        if cost != costs[pos]:
            continue
        x, z = pos
        if z == bottom - top:
            vertices = []
            while pos is not None:
                vertices.append([pos[0] + left, pos[1] + top])
                pos = parents[pos]
            vertices.reverse()
            if len(vertices) <= 120:
                raise ValueError('溪流长度不足以容纳两个山谷机位')
            length = spacing * sum(math.dist(a, b) for a, b in zip(vertices, vertices[1:]))
            return {'simulated': True, 'source': 'QINLING1 DEM', 'lengthMeters': round(length, 2),
                    'vertices': vertices}
        for dx, dz in [(0, 1), (-1, 1), (1, 0), (-1, 0), (0, -1), (1, -1)]:
            u, v = nxt = x + dx, z + dz
            if not (0 <= u < field.shape[1] and 0 <= v < field.shape[0]):
                continue
            drop = int(field[z, x] - field[v, u])
            above = int(field[v, u] - low[v])
            if drop < 0 or above > 30:
                continue
            candidate = cost + math.hypot(dx, dz) * (1 + above**2 + .05 * drop**2)
            if candidate < costs.get(nxt, math.inf):
                costs[nxt] = candidate
                parents[nxt] = (x, z)
                heapq.heappush(queue, (candidate, nxt))
    raise ValueError('此版高程没有连通的下行溪谷')


if __name__ == '__main__':
    data = Path(sys.argv[1])
    network = rivers()
    stream = simulated_stream((data / 'aotai.bin').read_bytes())
    for name, content in [('rivers.geojson', network), ('stream.json', stream)]:
        (data / name).write_text(json.dumps(content, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
    print(f"河流与水系 {len(TARGETS)} 组 · 模拟溪谷 {len(stream['vertices'])} 点，{stream['lengthMeters']} 米")

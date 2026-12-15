#!/usr/bin/env python3
"""下载真实 Terrarium DEM；基础覆盖和验收样区固定，禁止用生成地形补缺。"""
import argparse, concurrent.futures, hashlib, http.client, json, math, pathlib, threading, time, urllib.request
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'terrain'
SOURCE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium'

def tile(lon, lat, z):
    n = 2 ** z
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)

def region(box, levels):
    w, s, e, n = box
    for z in levels:
        x0, y0 = tile(w, n, z)
        x1, y1 = tile(e, s, z)
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                yield z, x, y

def yangtze_corridor():
    # 沿本项目真实主干河道节点划出飞行时的预载范围。两岸余量以当前层的瓦片宽度为单位，
    # 越接近河谷越精细。限定在上中游的 z11 用于峡谷近景，不将这条缓存带当作实际流域。
    data = json.loads((ROOT/'public'/'data'/'rivers.geojson').read_text())
    for f in data['features']:
        if f['properties']['id'] != 'yangtze':
            continue
        assert f['geometry']['type'] == 'MultiLineString'
        for line in f['geometry']['coordinates']:
            for lon, lat in line:
                for z, margin in ((8,1.25), (9,1.4), (10,1.1), (11,.65)):
                    if z == 11 and not 98 < lon < 112:
                        continue
                    x = (lon+180)/360 * 2**z
                    y = (1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2**(z-1)
                    for i in range(int(x-margin), int(x+margin)+1):
                        for j in range(int(y-margin), int(y+margin)+1):
                            yield z, i, j


session = threading.local()


def fetch(url):
    # 连续获取同源瓦片时每条工作线程只维持一条连接，避免频繁建立跨境 TLS 会话。
    # 连接被服务端回收时本次失败交给外层重试；显式代理环境保留 urllib 的代理支持。
    if urllib.request.getproxies().get('https'):
        with urllib.request.urlopen(url, timeout=30) as response:
            return response.read()
    dest = urlsplit(url)
    if not getattr(session, 'connection', None):
        session.connection = http.client.HTTPSConnection(dest.hostname, timeout=20)
    try:
        session.connection.request('GET', dest.path)
        response = session.connection.getresponse()
        if response.status != 200:
            raise IOError(f'高程下载失败 {dest.path} HTTP {response.status}')
        return response.read()
    except Exception:
        session.connection.close()
        session.connection = None
        raise


def download(key, expected=None):
    name = '/'.join(map(str, key))
    target = OUT / (name + '.png')

    def matches(data):
        return (data.startswith(b'\x89PNG\r\n\x1a\n') and
                (expected is None or (len(data) == expected['bytes']
                 and hashlib.sha256(data).hexdigest() == expected['sha256'])))

    # 复用本地数据前也校验内容。恢复模式绝不根据新下载的文件重写受版本控制的清单。
    data = target.read_bytes() if target.is_file() else b''
    if not matches(data):
        for attempt in range(4):
            try:
                data = fetch(f'{SOURCE}/{name}.png')
                if not matches(data):
                    raise ValueError(f'{name} 与 PNG 格式或 SHA-256 清单不符，请核对上游版本')
                target.parent.mkdir(parents=True, exist_ok=True)
                tmp = target.with_suffix('.part')
                tmp.write_bytes(data)
                tmp.replace(target)
                break
            except (OSError, http.client.HTTPException):
                if attempt == 3:
                    raise
                time.sleep(2 ** attempt)
    return name, {'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}


def restore():
    manifest = json.loads((OUT / 'manifest.json').read_text(encoding='utf-8'))
    tiles = manifest['tiles']
    if manifest['source'] != SOURCE or not tiles:
        raise ValueError('地形来源与版本清单不匹配')
    # 停止时取消未开始的下载。已通过校验的瓦片保留，不必因个别网络错误全部重下。
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        pending = {pool.submit(download, tuple(map(int, key.split('/'))), record): key
                   for key, record in tiles.items()}
        try:
            for i, task in enumerate(concurrent.futures.as_completed(pending), 1):
                try:
                    task.result()
                except Exception as error:
                    raise SystemExit(f'高程 {pending[task]} 读取失败，修复后重跑 npm run setup。{error}')
                if i == 1 or i % 200 == 0 or i == len(tiles):
                    print(f'DEM {i}/{len(tiles)}', flush=True)
        finally:
            for job in pending:
                job.cancel()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh', action='store_true', help='维护者专用：重新计算范围并更新清单')
    if not parser.parse_args().refresh:
        restore()
        raise SystemExit(0)
    # 全国与南海、周边上下游保留真实父级；四个验收区域额外保存区域细节。
    keys=set(region((60,-2,145,62),range(0,7)))
    for box in [(109.4,30.4,111.5,31.3),(103.5,30.2,104.7,31.1),(89.3,32.5,90.7,33.5),(115.7,37,116.8,38),(120.6,23.1,121.3,23.8)]:
        keys.update(region(box,range(7,13)))
    for box in [(85.8,27,88.2,29),(75.4,35,77.6,37),(100.7,28.6,102.7,30.6),(120,22.5,122,24.5)]:
        keys.update(region(box,range(7,11)))
    # 名山取景范围额外保存真实细节，离线搜索定位时也能观察山体，不能只有全国粗网格。
    catalog=json.loads((ROOT/'public'/'data'/'catalog.json').read_text())
    for place in catalog:
        if '名山' in place['aliases']:
            lon,lat=place['center']
            keys.update(region((lon-.24,lat-.2,lon+.24,lat+.2),range(7,13)))
    # 飞越使用主脊周围连续的 z12 栅格，四周留真实的远山。中低级瓦片供全国地图逐级放大。
    ridge={(12,x,y) for x in range(3266,3279) for y in range(1632,1642)}
    ridge.update(region((106.90,33.45,108.32,34.48),range(7,12)))
    added=ridge-keys
    keys.update(ridge)
    # 珠峰俯冲在最后一段绕峰转向。为峰顶、前景山脊和后方山谷保留连续的实测来源，
    # 即使没有外网也可逐级过渡到 z12。范围是视窗缓存，不表示国界或峰体边界。
    summit={(12,x,y) for x in range(3033,3040) for y in range(1712,1719)}
    summit.update((11,x,y) for x in range(1515,1521) for y in range(855,861))
    summit-=keys
    keys.update(summit)
    river=set(yangtze_corridor())-keys
    keys.update(river)
    records={}
    missing=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        pending={pool.submit(download, k): k for k in sorted(keys)}
        for i, task in enumerate(concurrent.futures.as_completed(pending),1):
            try:
                key, record = task.result()
            except Exception as error:
                missing.append(pending[task])
                print(f'缺少 {pending[task]}：{error}', flush=True)
                continue
            if tuple(map(int,key.split('/'))) in added:
                record['accessed']='2026-12-12'
            if tuple(map(int,key.split('/'))) in summit or tuple(map(int,key.split('/'))) in river:
                record['accessed']='2026-12-15'
            records[key]=record
            if i%50==0: print(f'DEM {i}/{len(keys)}',flush=True)
    if missing:
        raise SystemExit(f'共缺少 {len(missing)} 块高程，保留旧清单。可再次运行补齐。')
    records={'/'.join(map(str,k)):records['/'.join(map(str,k))] for k in sorted(keys)}
    manifest={'source':SOURCE,'accessed':'2026-11-26','encoding':'terrarium','horizontalCRS':'EPSG:3857','heightUnit':'metre','baseMaxZoom':6,'detailMaxZoom':12,'tiles':records,'bytes':sum(x['bytes'] for x in records.values())}
    manifest['supplements']=[{'name':'秦岭鳌太区域','accessed':'2026-12-12','count':len(added)}]
    manifest['supplements'].append({'name':'珠峰俯冲区域','accessed':'2026-12-15','count':len(summit)})
    manifest['supplements'].append({'name':'长江飞越沿线','accessed':'2026-12-15','count':len(river)})
    (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    print(json.dumps({'tiles':len(records),'bytes':manifest['bytes']}),flush=True)

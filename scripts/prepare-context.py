#!/usr/bin/env python3
"""保留来源要素，按视域筛选自然地理上下文，不自行绘制国界。"""
import concurrent.futures, hashlib, json, pathlib, urllib.request
from shapely.geometry import shape, mapping, box
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'data'
CACHE=ROOT/'.cache'/'context'
BASE='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'

def positions(v):
    if isinstance(v,list) and v and isinstance(v[0],(int,float)): yield v
    elif isinstance(v,list):
        for child in v: yield from positions(child)

def intersects(coords):
    p=list(positions(coords))
    return bool(p) and min(x[0] for x in p)<150 and max(x[0] for x in p)>60 and min(x[1] for x in p)<65 and max(x[1] for x in p)>-10

def fetch(name):
    path=CACHE/(name+'.geojson')
    if not path.exists():
        with urllib.request.urlopen(BASE+path.name,timeout=120) as r: data=r.read()
        path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
    return json.loads(path.read_text()),hashlib.sha256(path.read_bytes()).hexdigest()

def process(pair):
    category,name=pair
    data,sha=fetch(name);result=[]
    for f in data['features']:
        p=f['properties'];g=f['geometry']
        if not g or not intersects(g['coordinates']):continue
        if category=='provinces' and (p.get('ADM0_A3') or p.get('adm0_a3')) not in ['CHN','TWN','HKG','MAC']:continue
        if category=='outline' and p.get('ADM0_A3')!='CHN':continue
        # 多岛屿几何按单个原始多边形筛选，保留所有命中的岛，不做面积过滤。
        if g['type']=='MultiPolygon':
            g={'type':'MultiPolygon','coordinates':[poly for poly in g['coordinates'] if intersects(poly)]}
        # 仅做视域矩形的几何裁剪，保留原始海岸及内陆孔洞；不会产生新国界。
        if category in ['land','ocean','lakes']:
            clipped=shape(g).intersection(box(60,-10,150,65))
            if clipped.is_empty:continue
            if category=='ocean':
                # 大型含孔海洋面拆成固定网格，避免浏览器单个巨型多边形三角化的细长伪面。
                for west in range(60,150,10):
                    for south in range(-10,65,10):
                        part=clipped.intersection(box(west,south,west+10,min(south+10,65)))
                        if not part.is_empty and part.geom_type in ['Polygon','MultiPolygon']:
                            result.append({'type':'Feature','properties':{'name':'海洋'},'geometry':mapping(part)})
                continue
            g=mapping(clipped)
        result.append({'type':'Feature','properties':{'name':p.get('name_zh') or p.get('name') or p.get('NAME_ZH') or ''},'geometry':g})
    output=OUT/(category+'.geojson')
    output.write_text(json.dumps({'type':'FeatureCollection','features':result},ensure_ascii=False,separators=(',',':')))
    return {'layer':category,'url':BASE+name+'.geojson','sha256':sha,'features':len(result),'bytes':output.stat().st_size,'license':'Public domain','accessed':'2026-11-26'}

if __name__=='__main__':
    pairs=[('land','ne_10m_land'),('ocean','ne_10m_ocean'),('provinces','ne_10m_admin_1_states_provinces_lines'),('outline','ne_10m_admin_0_countries_chn'),('lakes','ne_10m_lakes')]
    with concurrent.futures.ThreadPoolExecutor(4) as pool: records=list(pool.map(process,pairs))
    (OUT/'context-sources.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
    print(json.dumps(records,ensure_ascii=False),flush=True)

#!/usr/bin/env python3
"""从公开河网提取展示资产；禁止用锚点插值生成河道。"""
import argparse, collections, json, math, pathlib
import shapefile
from hydro import CACHE, verified
from shapely.geometry import LineString, Point, shape, mapping
from shapely.strtree import STRtree
from shapely.ops import substring

ROOT = pathlib.Path(__file__).resolve().parents[1]
INPUT = ROOT / 'scripts' / 'input'

TARGETS = {
 'yangtze': ('长江', ['Tuotuo','Tongtian','Jinsha','Chang Jiang','Yangtze']),
 'yellow': ('黄河', ['Huang']),
 'pearl': ('珠江水系', ['Nanpan','Hongshui','Quan','Xun','Xi','Bei','Dong','You','Yong','Yu','Zuo','Duliu','Liu','Rong']),
 'amur': ('黑龙江', ['Amur','Heilong Jiang']),
 'songhua': ('松花江', ['Erdao','Di’er Songhua','Songhua']),
 'liao': ('辽河', ['Xar Moron','Liao','Xiliao']),
 'hai': ('海河水系', ['Hai','Yongding','Sanggan','Zhang']),
 'huai': ('淮河', ['Huai','Hudi']),
 'mekong': ('澜沧江—湄公河', ['Lancang','Mekong']),
 'salween': ('怒江—萨尔温江', ['Nu','Salween']),
 'brahmaputra': ('雅鲁藏布江—布拉马普特拉河', ['Maquan','Yarlung','Dihang','Brahmaputra']),
 'tarim': ('塔里木河', ['Tarim']),
}

def read_rows(base):
 rows=[]
 fields=['HYRIV_ID','NEXT_DOWN','UPLAND_SKM','ORD_CLAS','LENGTH_KM']
 for region in ['as','si']:
  # 直接读取校验后的原始 ZIP；只取匹配所需字段，避免重复保存大体积解压文件。
  if not verified(base/f'{region}.zip',region):
   raise SystemExit(f'HydroRIVERS {region} 原包缺失或版本不符，请先运行 npm run setup')
  print(f'读取 HydroRIVERS {region} 分区…',flush=True)
  shp=f'HydroRIVERS_v10_{region}_shp/HydroRIVERS_v10_{region}.shp'
  with shapefile.Reader(str(base/f'{region}.zip')+'/'+shp) as reader:
   for record in reader.iterRecords(fields=fields):
    # 低阶细支流不参与全国主河流匹配；一级干流保留到源头。
    if record['UPLAND_SKM']<300 and record['ORD_CLAS']!=1: continue
    geom=reader.shape(record.oid)
    if geom.bbox[2]<72 or geom.bbox[0]>142 or geom.bbox[3]<5 or geom.bbox[1]>56: continue
    rows.append((record.as_dict(),geom.points))
 return rows

def replace_yangtze_with_osm(result, rows, base):
 """以具有真实共享节点的 OSM 长江主干替换重叠粗河网，避免显示双线。"""
 raw=json.load((INPUT/'yangtze-osm.json').open(encoding='utf-8'))
 nodes={e['id']:e for e in raw['elements'] if e['type']=='node'}
 ways={e['id']:e for e in raw['elements'] if e['type']=='way'}
 relation=next(e for e in raw['elements'] if e['type']=='relation' and e['id']==9392345)
 assert relation['tags']['name']=='长江' and relation['tags']['waterway']=='river'
 main=[ways[m['ref']] for m in relation['members'] if m['type']=='way' and m['role']=='main_stream']
 adjacent=collections.defaultdict(list)
 for way in main:
  adjacent[way['nodes'][0]].append(way)
  adjacent[way['nodes'][-1]].append(way)
 ends=[n for n,values in adjacent.items() if len(values)==1]
 assert len(ends)==2 and all(len(v)<=2 for v in adjacent.values())
 current=min(ends,key=lambda n:nodes[n]['lon']);visited=set();ordered=[];osm_ids=[]
 while True:
  candidates=[w for w in adjacent[current] if w['id'] not in visited]
  if not candidates:break
  way=candidates[0];visited.add(way['id']);osm_ids.append(way['id'])
  sequence=way['nodes'] if way['nodes'][0]==current else list(reversed(way['nodes']))
  ordered.extend(sequence if not ordered else sequence[1:]);current=sequence[-1]
 assert len(visited)==len(main), 'OSM 主干必须为单条共享节点连通链'
 coordinates=[[nodes[n]['lon'],nodes[n]['lat']] for n in ordered]
 start=Point(coordinates[0]);lookup={r['HYRIV_ID']:(r,p) for r,p in rows}
 hydro=[f for f in result if f['properties']['id']=='yangtze' and 'HydroRIVERS' in f['properties']['source']]
 selected={n for f in hydro for n in f['properties']['hyriv_ids']}
 cut=min(selected,key=lambda n:LineString(lookup[n][1]).distance(start))
 original=LineString(lookup[cut][1]);gap=original.distance(start)
 assert gap<.005, '宜宾接续点与源河道距离异常'
 removed=set();n=lookup[cut][0]['NEXT_DOWN']
 while n in lookup and n not in removed:
  removed.add(n);n=lookup[n][0]['NEXT_DOWN']
 for feature in hydro:
  kept_ids=[];kept_lines=[]
  for source_id,line in zip(feature['properties']['hyriv_ids'],feature['geometry']['coordinates']):
   if source_id in removed:continue
   if source_id==cut:
    # 仅在已有 HydroRIVERS 线上截断；226 米级源间偏差不以假直线强行连接。
    line=[[round(x,7),round(y,7)] for x,y in substring(original,0,original.project(start)).coords]
   kept_ids.append(source_id);kept_lines.append(line)
  feature['properties']['hyriv_ids']=kept_ids
  feature['geometry']['coordinates']=kept_lines
 osm={'type':'Feature','id':max(f['id'] for f in result)+1,'properties':{'id':'yangtze','name':'长江','rank':1,'source':'© OpenStreetMap contributors — Yangtze relation 9392345','source_url':'https://www.openstreetmap.org/relation/9392345','license':'ODbL 1.0','license_url':'https://opendatacommons.org/licenses/odbl/1-0/','attribution':'© OpenStreetMap contributors','acquired':'2026-11-26','relation_version':relation['version'],'relation_timestamp':relation['timestamp'],'source_resolution':'Community-mapped river geometry; accuracy varies','osm_way_ids':osm_ids,'lock_way_ids':[w['id'] for w in main if w.get('tags',{}).get('lock')=='yes']},'geometry':{'type':'MultiLineString','coordinates':[coordinates]}}
 result.append(osm)
 validation={'relation':9392345,'version':relation['version'],'timestamp':relation['timestamp'],'main_ways':len(main),'points':len(coordinates),'all_ways_connected':True,'removed_hydrorivers_reaches':len(removed&selected),'retained_hydrorivers_reaches':sum(len(f['properties']['hyriv_ids']) for f in hydro),'join_gap_degrees':gap,'upstream':coordinates[0],'mouth':coordinates[-1],'lock_way_ids':osm['properties']['lock_way_ids']}
 (base/'osm-validation.json').write_text(json.dumps(validation,ensure_ascii=False,indent=2)+'\n')
 print('OSM replacement:',validation)

def main():
 parser=argparse.ArgumentParser()
 parser.add_argument('--source',type=pathlib.Path,default=CACHE)
 parser.add_argument('--output',type=pathlib.Path,default=ROOT/'public'/'data'/'rivers.geojson')
 args=parser.parse_args()
 rows=read_rows(args.source)
 geoms=[LineString(p) for _,p in rows]; tree=STRtree(geoms)
 byid={r['HYRIV_ID']:i for i,(r,_) in enumerate(rows)}
 references=json.load((INPUT/'ne-rivers.geojson').open(encoding='utf-8'))['features']
 result=[]; report=[]; fid=1
 def downstream(ix):
  chain=[]; seen=set()
  while ix is not None and ix not in seen:
   seen.add(ix);chain.append(ix)
   ix=byid.get(rows[ix][0]['NEXT_DOWN'])
  return chain
 def near(point):
  # 锚点只用于选择现成河段；每个候选仍须通过 NEXT_DOWN 连通验证。
  indices=tree.query(point.buffer(.18))
  return sorted(((point.distance(geoms[i]),int(i)) for i in indices),key=lambda x:x[0])[:18]
 for target,(name,aliases) in TARGETS.items():
  selected=set();fallback=[];details=[]
  for feature in references:
   if feature['properties']['name'] not in aliases:continue
   reference=shape(feature['geometry'])
   if reference.bounds[0]<72 or reference.bounds[2]>142:continue
   # Quan 有同名河流；珠江水系仅纳入位于广西的黔江段。
   if target=='pearl' and reference.bounds[1]>27:continue
   pending=list(reference.geoms)
   while pending:
    component=pending.pop(0)
    if component.length<.015:continue
    a,b=Point(component.coords[0]),Point(component.coords[-1])
    best=None
    for starts,ends in [(near(a),near(b)),(near(b),near(a))]:
     endmap={i:d for d,i in ends}
     for d1,i in starts:
      chain=downstream(i)
      for pos,j in enumerate(chain):
       if j not in endmap:continue
       d2=endmap[j]
       if d1>.18 or d2>.18:continue
       candidate=chain[:pos+1]
       # 限制绕行，防止河口分汊附近借相邻支流误接整片流域。
       length=sum(geoms[k].length for k in candidate)
       if length>component.length*2.8+.3:continue
       sample=candidate[::max(1,len(candidate)//20)]
       offset=sum(geoms[k].interpolate(.5,normalized=True).distance(component) for k in sample)/len(sample)
       score=d1+d2+offset*2
       if best is None or score<best[0]:best=(score,candidate,d1,d2,offset)
    if best and best[4]<.10:
     _,chain,d1,d2,offset=best
     selected.update(chain)
     # 海河、珠江保留水系连通；独立入海干流继续到真实出口，补齐河口参考线缺段。
     if target in ['hai','pearl','yangtze','yellow','amur','salween','mekong']:selected.update(downstream(chain[-1]))
     details.append({'name':feature['properties']['name'],'segments':len(chain),'endpoint_distance_deg':[round(d1,5),round(d2,5)],'mean_route_distance_deg':round(offset,5)})
    else:
     if component.length>.65:
      # 内流河和人工分汊可能没有统一下游；分段匹配仍只选真实河段。
      pending[0:0]=[substring(component,0,.5,normalized=True),substring(component,.5,1,normalized=True)]
      continue
     # 在改道、分汊、内流河不连通处保留命名参考源，并明确其较粗比例尺。
     fallback.append(component)
     details.append({'name':feature['properties']['name'],'fallback':'Natural Earth 1:10m','length_deg':round(component.length,4)})
  groups=collections.defaultdict(list)
  for ix in sorted(selected,key=lambda i:rows[i][0]['HYRIV_ID']):
   record,points=rows[ix]
   rank=2 if target in ['pearl','hai'] and record['ORD_CLAS']>1 else 1
   # 不平滑、不拟合；只压缩小于源网格的折点，三峡范围保留原始折点。
   line=geoms[ix]
   gorge=target=='yangtze' and line.bounds[0]<111.4 and line.bounds[2]>108.5 and line.bounds[1]<31.3 and line.bounds[3]>29.6
   coords=list((line if gorge else line.simplify(.0007,preserve_topology=True)).coords)
   groups[rank].append((record['HYRIV_ID'],[[round(x,6),round(y,6)] for x,y in coords]))
  for rank,items in sorted(groups.items()):
   result.append({'type':'Feature','id':fid,'properties':{'id':target,'name':name,'rank':rank,'source':'HydroRIVERS v1.0 / HydroSHEDS','source_url':'https://www.hydrosheds.org/products/hydrorivers','source_resolution':'15 arc-seconds','hyriv_ids':[i for i,_ in items]},'geometry':{'type':'MultiLineString','coordinates':[p for _,p in items]}});fid+=1
  if fallback:
   result.append({'type':'Feature','id':fid,'properties':{'id':target,'name':name,'rank':1,'source':'Natural Earth rivers (1:10m), 2026-11-26 snapshot, supplemental','source_url':'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/','source_resolution':'1:10 million'},'geometry':{'type':'MultiLineString','coordinates':[[[round(x,6),round(y,6)] for x,y in line.coords] for line in fallback]}});fid+=1
  report.append({'id':target,'name':name,'hydrorivers_reaches':len(selected),'natural_earth_components':len(fallback),'hydrorivers_length_km':round(sum(rows[i][0]['LENGTH_KM'] for i in selected),1),'matching':details})
  print(target,len(selected),'HydroRIVERS reaches,',len(fallback),'NE components',flush=True)
 replace_yangtze_with_osm(result,rows,args.source)
 collection={'type':'FeatureCollection','metadata':{'acquired':'2026-11-26','coordinate_system':'EPSG:4326','hydrorivers_version':'1.0','license':'HydroSHEDS License Agreement; Natural Earth public domain; OSM-derived features ODbL 1.0','method':'Named reference endpoints snapped to connected HydroRIVERS reaches; Yangtze Yibin-to-sea replaced by connected OSM relation 9392345; no invented connecting lines','river_system_count':len(TARGETS)},'features':result}
 args.output.parent.mkdir(parents=True,exist_ok=True)
 (args.source/'processing-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 assert set(f['properties']['id'] for f in result)==set(TARGETS)
 assert len({f['id'] for f in result})==len(result)
 args.output.write_bytes((json.dumps(collection,ensure_ascii=False,separators=(',',':'))+'\n').encode('utf-8'))
 print('Written',args.output,args.output.stat().st_size,'bytes')
if __name__=='__main__':main()

"""全国图与公开站共用的命名参考和长江主干。只读取随仓库分发的两个原始提取件。"""
import collections, json, pathlib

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

def yangtze_main(fid):
 """按共享节点排序，河道形状和船闸标识都来自关系中的原始 way。"""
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
 return {'type':'Feature','id':fid,'properties':{'id':'yangtze','name':'长江','rank':1,'source':'© OpenStreetMap contributors — Yangtze relation 9392345','source_url':'https://www.openstreetmap.org/relation/9392345','license':'ODbL 1.0','license_url':'https://opendatacommons.org/licenses/odbl/1-0/','attribution':'© OpenStreetMap contributors','acquired':'2026-11-26','relation_version':relation['version'],'relation_timestamp':relation['timestamp'],'source_resolution':'Community-mapped river geometry; accuracy varies','osm_way_ids':osm_ids,'lock_way_ids':[w['id'] for w in main if w.get('tags',{}).get('lock')=='yes']},'geometry':{'type':'MultiLineString','coordinates':[coordinates]}}

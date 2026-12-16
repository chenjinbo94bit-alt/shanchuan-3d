#!/usr/bin/env python3
"""从交付的真实DEM采样剖面；只读本地瓦片，不人工指定或平滑高程。"""
import pathlib,json,math,struct,zlib,hashlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
ROUTE=[[82,33],[90,33],[98,32],[104.1,30.7],[110.2,31],[114.3,30.6],[121.4,31.2]]
cache={};files={}
def decode(key):
 if key in cache:return cache[key]
 data=(ROOT/'public/terrain'/f'{key}.png').read_bytes()
 files[key]={'sha256':hashlib.sha256(data).hexdigest()}
 raw=b'';i=8
 while i<len(data):
  n=struct.unpack('>I',data[i:i+4])[0];tag=data[i+4:i+8];part=data[i+8:i+8+n];i+=12+n
  if tag==b'IHDR':w,h,depth,kind,_,_,interlace=struct.unpack('>IIBBBBB',part)
  if tag==b'IDAT':raw+=part
 if (w,h,depth,interlace)!=(256,256,8,0) or kind not in (2,6):raise ValueError('不支持的源DEM编码')
 c=3 if kind==2 else 4;stride=w*c;raw=zlib.decompress(raw);prev=bytearray(stride);out=[]
 for y in range(h):
  pos=y*(stride+1);f=raw[pos];row=bytearray(raw[pos+1:pos+1+stride])
  for x in range(stride):
   a=row[x-c] if x>=c else 0;b=prev[x];cc=prev[x-c] if x>=c else 0
   if f==1:v=a
   elif f==2:v=b
   elif f==3:v=(a+b)//2
   elif f==4:
    p=a+b-cc;pa,pb,pc=abs(p-a),abs(p-b),abs(p-cc);v=a if pa<=pb and pa<=pc else b if pb<=pc else cc
   elif f==0:v=0
   else:raise ValueError('无效PNG过滤器')
   row[x]=(row[x]+v)%256
  out.extend(row[x*c]*256+row[x*c+1]+row[x*c+2]/256-32768 for x in range(w));prev=row
 cache[key]=out;return out

def elevation(lon,lat):
 # 跨瓦片边缘也按同一像素中心约定插值，避免边缘重复或漏采。
 x=(lon+180)/360*16384-.5;y=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*16384-.5
 x0,y0=math.floor(x),math.floor(y);tx,ty=x-x0,y-y0
 def h(px,py):return decode(f'6/{px//256}/{py//256}')[(py%256)*256+px%256]
 return (h(x0,y0)*(1-tx)+h(x0+1,y0)*tx)*(1-ty)+(h(x0,y0+1)*(1-tx)+h(x0+1,y0+1)*tx)*ty

def distance(a,b):
 lon1,lat1,lon2,lat2=map(math.radians,[*a,*b]);v=math.sin((lat2-lat1)/2)**2+math.cos(lat1)*math.cos(lat2)*math.sin((lon2-lon1)/2)**2
 return 6371.0088*2*math.asin(min(1,math.sqrt(v)))
lengths=[distance(a,b) for a,b in zip(ROUTE,ROUTE[1:])];total=sum(lengths);samples=[];cumulative=0
for i in range(512):
 remaining=total*i/511;j=0
 while j<len(lengths)-1 and remaining>lengths[j]:remaining-=lengths[j];j+=1
 t=min(1,remaining/lengths[j]);a,b=ROUTE[j:j+2];p=[a[k]+(b[k]-a[k])*t for k in range(2)]
 if samples:cumulative+=distance([samples[-1]['lon'],samples[-1]['lat']],p)
 samples.append(dict(lon=round(p[0],6),lat=round(p[1],6),km=round(cumulative,3),elevation=round(elevation(*p),2)))
out=dict(source='Mapzen Terrarium / AWS Terrain Tiles',sourceZoom=6,horizontalCRS='EPSG:4326',heightUnit='metre',accessed='2026-11-26',route=ROUTE,samples=samples,sourceFiles=files,method='z6原始米值双线性采样；512点；沿折线累计球面距离；未按阶梯平滑或塑形')
target=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'public/data/profile.json'
target.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(json.dumps({'samples':len(samples),'tiles':len(files),'km':cumulative,'min':min(s['elevation'] for s in samples),'max':max(s['elevation'] for s in samples)},ensure_ascii=False))

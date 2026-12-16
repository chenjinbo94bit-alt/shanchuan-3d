// 离线包由构建脚本生成。普通预览继续使用标准 HTTP 请求，离线包只解析已随包交付的数据。
export const portable=!!document.querySelector('meta[name="atlas-offline"]');

function unpack(url:string,data:string){
 const bytes=atob(data),array=new Uint8Array(bytes.length);
 for(let i=0;i<bytes.length;i++)array[i]=bytes.charCodeAt(i);
 return new Response(array,{headers:{'Content-Type':url.endsWith('.png')?'image/png':url.endsWith('.jpg')?'image/jpeg':url.endsWith('.webp')?'image/webp':url.endsWith('.bin')?'application/octet-stream':'application/json'}});
}

type Block=Record<string,string>;
const blocks=new Map<string,Promise<Block>>();

// 本地文件协议不能直接 fetch 其它文件。每个普通脚本只向自己的接收函数交付瓦片原始字节。
// 同一片区域的多个请求共享一次磁盘读取，取消某个视窗不能打断其它仍需该区的请求。
function readBlock(name:string){
 const cached=blocks.get(name);
 if(cached){
  blocks.delete(name);blocks.set(name,cached);return cached;
 }
 const pending=new Promise<Block>((resolve,reject)=>{
  const script=document.createElement('script') as HTMLScriptElement&{receive?:(tiles:Block)=>void};
  const clear=()=>{script.onload=null;script.onerror=null;script.remove();};
  script.receive=tiles=>{clear();resolve(tiles);};
  script.onerror=script.onload=()=>{clear();reject(new Error(`无法读取离线高程分区 ${name}`));};
  script.src=`./assets/${name}.js`;
  document.head.append(script);
 });
 blocks.set(name,pending);
 // 限制在最近三个分区。失败不缓存，便于用户补齐文件后直接重试。
 if(blocks.size>3)blocks.delete(blocks.keys().next().value!);
 pending.catch(()=>{if(blocks.get(name)===pending)blocks.delete(name);});
 return pending;
}

export async function readAsset(url:string,signal:AbortSignal):Promise<Response>{
 // 内置数据相对于页面目录加载，避免静态托管的项目子路径丢失。外部影像和离线包仍用原地址。
 if(!portable)return fetch(/^\/(?!\/)/.test(url)?'.'+url:url,{signal});
 signal.throwIfAborted();
 if(!/^\/(?:imagery\/(?:\d+\/\d+\/\d+\.jpg|everest\.webp)|data\/[\w-]+\.(?:geo)?json|terrain\/(?:manifest\.json|\d+\/\d+\/\d+\.(?:png|bin)))$/.test(url)){
  throw new Error('离线包中没有该资源');
 }
 // 双击 PC 离线版时，桌面系统可能逐个检查本地脚本。首屏资料、基础瓦片与珠峰首屏分块随入口读取，
 // 仍只解码当前视图实际请求的内容。详细瓦片沿用分块加载，不把所有高精度数据搬进内存。
 const base=document.getElementById('atlas'+url);
 if(base)return unpack(url,base.textContent!);
 // 与离线打包脚本共用切片坐标。中层独立成组，高层按 z7 的父瓦片分区。
 const tile=/^\/terrain\/(\d+)\/(\d+)\/(\d+)\.(?:png|bin)$/.exec(url);
 if(!tile||Number(tile[1])<7)throw new Error(`缺少离线基础数据 ${url}`);
 const [,z,x,y]=tile.map(Number);
 const name=z<=8?'region':`${x>>(z-7)}-${y>>(z-7)}`;
 const block=await readBlock(name);
 signal.throwIfAborted();
 if(!block[url])throw new Error(`缺少离线高程瓦片 ${url}`);
 return unpack(url,block[url]);
}

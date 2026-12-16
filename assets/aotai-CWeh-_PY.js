import{$ as e,A as t,B as n,C as r,D as i,E as a,F as o,G as s,I as c,J as l,L as u,M as d,N as f,O as p,R as m,S as h,T as g,U as _,W as v,Y as y,a as b,at as x,b as S,c as C,d as w,et as T,f as E,h as D,i as O,it as k,j as A,l as j,m as M,n as N,nt as P,o as F,ot as I,q as ee,r as L,rt as R,s as te,st as ne,t as re,tt as ie,v as z,w as B,x as V}from"./three.module-BCtNVFZH.js";var ae=1600,oe=1280,H=(e,t=0,n=1)=>Math.max(t,Math.min(n,e)),U=(e,t,n)=>e+(t-e)*n,W=e=>e*e*(3-2*e),se=class{x;z;meters;sunlight;sky;slope;step;tiles;constructor(e){let t=new DataView(e);if(t.byteLength<32||new TextDecoder().decode(new Uint8Array(e,0,8))!==`QINLING1`)throw Error(`地形文件格式不符`);let n=t.getUint16(8,!0),r=t.getUint16(10,!0),i=n*r;if(this.step=t.getFloat64(12,!0)*.001,this.tiles=t.getUint16(28,!0),n!==2049||r!==1089||this.tiles!==130||t.getUint32(20,!0)!==836096||t.getUint32(24,!0)!==417792||!(this.step>.031&&this.step<.032)||e.byteLength!==32+(n+r)*2+i*5)throw Error(`地形范围或长度与当前版本不一致`);let a=(e,n,r)=>{let i=new Float32Array(n);for(let a=0;a<n;a++)if(i[a]=(t.getUint16(e+a*2,!0)-r)*this.step,a>0&&i[a]<=i[a-1])throw Error(`地形网格异常`);return i};this.x=a(32,n,ae),this.z=a(32+n*2,r,oe);let o=32+(n+r)*2;this.meters=new Int16Array(i);for(let e=0;e<i;e++){let r=e%n!==0,i=e>=n,a=t.getInt16(o+e*2,!0)+(r?this.meters[e-1]:0)+(i?this.meters[e-n]:0)-(r&&i?this.meters[e-n-1]:0);if(a<1||a>4300)throw Error(`地形中存在缺测值`);this.meters[e]=a}this.sunlight=new Uint8Array(e,o+2*i,i),this.sky=new Uint8Array(e,o+3*i,i),this.slope=new Uint8Array(e,o+4*i,i)}fromRaster(e,t){return{x:(e-ae)*this.step,z:(t-oe)*this.step}}height(e,t){let n=ce(this.x,e),r=ce(this.z,t),i=H((e-this.x[n])/(this.x[n+1]-this.x[n])),a=H((t-this.z[r])/(this.z[r+1]-this.z[r]));return this.surface(n,r,i,a)}surface(e,t,n,r){let i=this.x.length,a=this.meters,o=e+t*i;return(n+r<=1?a[o]*(1-n-r)+a[o+1]*n+a[o+i]*r:a[o+i+1]*(n+r-1)+a[o+i]*(1-n)+a[o+1]*(1-r))*.001}};function ce(e,t){let n=0,r=e.length-1;for(;r-n>1;){let i=n+r>>>1;e[i]<=t?n=i:r=i}return n}async function le(e){e(`正在读取秦岭高程`,.08);let t=document.getElementById(`relief-data`),n;if(t){let e=atob(t.textContent.trim()),r=new Uint8Array(e.length);for(let t=0;t<r.length;t++)r[t]=e.charCodeAt(t);n=new Blob([r]).stream()}else{let t=await fetch(`./data/aotai.bin`,{signal:AbortSignal.timeout(3e4),cache:`no-cache`});if(!t.ok||!t.body)throw Error(`高程文件读取失败（`+t.status+`）`);let r=Number(t.headers.get(`Content-Length`)),i=0;n=t.body.pipeThrough(new TransformStream({transform(t,n){i+=t.length,r>0&&e(`正在读取秦岭高程`,.08+.56*H(i/r)),n.enqueue(t)}}))}if(typeof DecompressionStream>`u`)throw Error(`请更新浏览器以支持本地高程解压`);let r=n.pipeThrough(new DecompressionStream(`gzip`)),i=await new Response(r).arrayBuffer();return e(`还原山脊与河谷`,.74),new se(i)}var G=2048,ue=Math.PI/180,de=[[1081,1289],[1115,1301],[1173,1279],[1204,1257],[1259,1242],[1323,1254],[1361,1301],[1414,1326],[1450,1348],[1516,1305],[1547,1320],[1594,1362],[1630,1380],[1674,1383],[1720,1354],[1751,1358],[1799,1370],[1855,1311],[1921,1329],[1971,1302],[2024,1271],[2052,1262],[2077,1238]],fe=[{k:0,name:`鳌山`,title:`鳌山`,theme:`西端群峰`,caption:`从鳌山向东望去，宽缓的山顶在山脊尽头收窄，沟谷向两侧展开。`},{k:5,name:`高山草甸`,title:`云上草甸`,theme:`垂直带谱`,caption:`林带之上，低矮灌丛与高山草甸相间。短暂的生长季，让这里的植被格外脆弱。`},{k:9,name:`深切河谷`,title:`秦岭深谷`,theme:`山脊与鞍部`,caption:`两座高峰之间，脊线下凹成鞍部。沿坡向下看，支沟汇入更深的河谷。`},{k:16,name:`高山石海`,title:`石海与刃脊`,theme:`冰缘地貌`,caption:`寒冻风化使岩体破碎，大片岩块铺成石海。换个角度，还能看见山脊薄如刀刃。`},{k:22,name:`拔仙台`,title:`太白山 · 拔仙台`,theme:`秦岭主峰`,caption:`冰斗和角峰留住了古冰川的印记。保护区资料记载，拔仙台海拔 3,771.2 米。`}],pe=[[0,53,16,5.55,.38,.516],[8,38,15,4.2,.4,.51],[14,49,21,4.5,.42,.5],[22,91,54,5.6,.48,.419],[25,114,53,5.5,.5,.395],[31,148,29,4.8,.585,.455],[36,154,15,5.35,.61,.535],[42,148,34,5.3,.57,.427],[46,123,30,4.85,.52,.415],[54,62,15,4.95,.415,.51],[62,121,30,4.2,.53,.43],[68,117,34,4.3,.53,.43],[74,89,24,5.3,.46,.47],[82,52,15,5.5,.415,.517],[88,36,15,4.65,.38,.51],[96,64,18,3.75,.48,.48]];function me(e){let t=H(e)*96,n=0;for(;n<pe.length-2&&pe[n+1][0]<t;)n++;let r=pe[Math.max(n-1,0)],i=pe[n],a=pe[n+1],o=pe[Math.min(n+2,pe.length-1)],s=a[0]-i[0],c=(t-i[0])/s;return i.map((e,t)=>{let n=i===r?0:(a[t]-r[t])/(a[0]-r[0]),l=a===o?0:(o[t]-i[t])/(o[0]-i[0]);return U(e,a[t],W(c))+s*c*(1-c)*((1-c)*n-c*l)})}var he=class{focus=[];targets=[];scenes;constructor(e){let t=de.map(t=>{let{x:n,z:r}=e.fromRaster(t[0],t[1]);return new k(n,0,r)}),n=new C(t,!1,`centripetal`);n.arcLengthDivisions=G*2;for(let t=0;t<=G;t++){let r=n.getPointAt(t/G);r.y=e.height(r.x,r.z),this.focus.push(r)}this.scenes=fe.map(e=>{let n=t[e.k],r=1/0,i=0;return this.focus.forEach((e,t)=>{let a=(e.x-n.x)**2+(e.z-n.z)**2;a<r&&(r=a,i=t/G)}),{...e,t:i}});for(let e=0;e<=G;e++){let t=new k,n=0;for(let r=-84;r<=84;r+=3){let i=.5+.5*Math.cos(Math.PI*r/85);t.addScaledVector(this.focus[H(e+r,0,G)],i),n+=i}this.targets.push(t.multiplyScalar(1/n))}}at(e,t=this.focus){let n=H(e)*G,r=Math.min(Math.floor(n),2047);return t[r].clone().lerp(t[r+1],n-r)}chapter(e){let t=this.scenes.findIndex((t,n)=>n>0&&e<(t.t+this.scenes[n-1].t)*.5);return t===-1?this.scenes.length-1:Math.max(0,t-1)}follow(e,t,n){let r=this.at(e,this.targets),[,i,a,o,s,c]=me(e),l=1-W(H((n-.55)/.65));return{x:r.x,z:r.z,y:r.y*t+.035,yaw:i*ue,pitch:a*ue,range:o*(1+.12*l),u:U(s,.5,l*.57),v:c-.055*l}}overview(e,t){let n=t<.92,r=(n?64:6)*ue,i=(n?52:41)*ue,a=Math.tan(47*ue/2),o={x:-.5,z:.8,y:3.2*e,yaw:r,pitch:i,range:0,u:n?.418:.5,v:n?.357:.435},s=0;for(let c of this.scenes){let l=this.at(c.t),u=l.x-o.x,d=l.z-o.z,f=l.y*e-o.y,p=u*Math.cos(r)+d*Math.sin(r),m=u*Math.sin(r)-d*Math.cos(r),h=m*Math.sin(i)+f*Math.cos(i),g=m*Math.cos(i)-f*Math.sin(i);s=Math.max(s,Math.max(Math.abs(p)/(t*(n?.594:.82)),Math.abs(h)/(n?.356:.52))/a-g)}return{...o,range:Math.max(s,20)}}};function ge(e,t,n){let r=W(H(n)),i=(e,t)=>U(e,t,r),a=Math.atan2(Math.sin(t.yaw-e.yaw),Math.cos(t.yaw-e.yaw));return{x:i(e.x,t.x),z:i(e.z,t.z),y:i(e.y,t.y),yaw:e.yaw+r*a,pitch:i(e.pitch,t.pitch),range:i(e.range,t.range),u:i(e.u,t.u),v:i(e.v,t.v)}}function _e(e,t,n){let r=-Math.sin(e.yaw),i=Math.cos(e.yaw),a=Math.cos(e.pitch)*e.range,o=Math.sin(e.pitch)*e.range;for(let s of[.38,.61,.82,1]){let c=t.height(e.x+r*a*s,e.z+i*a*s)*n;o=Math.max(o,(c+.13-e.y)/s)}return new k(e.x+r*a,e.y+o,e.z+i*a)}var K=e=>document.getElementById(e),ve=e=>String(e).padStart(2,`0`),ye=e=>ve(Math.floor(e*96/60))+`:`+ve(Math.floor(e*96)%60),be=new Intl.NumberFormat(`en-US`,{maximumFractionDigits:0}),xe=e=>be.format(e*1e3),Se=e=>(e*100).toFixed(4)+`%`;function Ce(e,t){let n=e.focus,r=Math.min(...n.map(e=>e.y)),i=Math.max(...n.map(e=>e.y)),a=e=>.88-(e-r)/(i-r)*.75,o=`M`+n.map((e,t)=>`${(t/G*1200).toFixed(2)},${(a(e.y)*68).toFixed(2)}`).join(`L`);document.querySelectorAll(`#profile .line`).forEach(e=>e.setAttribute(`d`,o)),document.querySelectorAll(`#profile .fill`).forEach(e=>e.setAttribute(`d`,o+`L1200,68H0Z`));let s=K(`track`),c=K(`needle`),l=K(`tooltip`),u=K(`seek`);u.max=`96000`;let d=document.getElementById(`covered`);K(`total`).textContent=ye(1);let f=e.scenes.map((n,r)=>{let i=document.createElement(`button`);i.textContent=n.name,i.title=`${ye(n.t)} · ${n.title}`,i.style.left=Se(n.t),i.onclick=()=>{l.hidden=!0,t(n.t,!0)},K(`chapters`).append(i);let o=document.createElement(`i`);return o.style.left=Se(n.t),o.style.setProperty(`--y`,Se(a(e.at(n.t).y))),K(`ticks`).append(o),i});u.addEventListener(`pointermove`,t=>{let n=s.getBoundingClientRect(),r=H((t.clientX-n.left)/n.width);l.textContent=ye(r)+`　`+xe(e.at(r).y)+` m`,l.style.left=H(r*n.width,55,n.width-55)+`px`,l.hidden=!1});for(let e of[`pointerleave`,`pointercancel`,`pointerup`,`blur`])u.addEventListener(e,()=>{l.hidden=!0});u.addEventListener(`input`,()=>t(u.valueAsNumber/96e3));let p=-1;return t=>{let n=e.chapter(t),r=e.at(t).y;if(n!==p){let t=e.scenes[n];p=n,K(`name`).textContent=t.title,K(`caption`).textContent=t.caption,K(`theme`).textContent=t.theme,K(`number`).textContent=ve(n+1),f.forEach((e,t)=>e.setAttribute(`aria-current`,String(t===n)))}K(`height`).textContent=xe(r),K(`position`).textContent=ye(t),c.style.left=Se(t),c.style.setProperty(`--y`,Se(a(r))),d.setAttribute(`width`,String(t*1200)),u.value=String(Math.round(t*96*1e3)),u.setAttribute(`aria-valuetext`,ye(t)+`，地表海拔 `+xe(r)+` 米`),K(`previous`).disabled=t<=0,K(`next`).disabled=t>=1}}var we=Math.PI/180,Te=34*we,Ee=e=>(e%24+24)%24,De=(e,t,n)=>W(H((n-e)/(t-e)));function Oe(e,t=new k){let n=(e-6)*Math.PI/12,r=Math.sin(n);return t.set(Math.cos(n),r*Math.cos(Te),r*Math.sin(Te))}function ke(e){return Math.floor(Ee(e)*60+1e-7)%1440}function Ae(e){let t=ke(e);return String(Math.floor(t/60)).padStart(2,`0`)+`:`+String(t%60).padStart(2,`0`)}function je(e,t,n,r=!1){let i=Math.hypot(n.x,n.z),a=-1/0;for(let o=.002;o<120;o+=Math.max(o<.06?.001:.006,o*.005)){let s=t.x+n.x*o/i,c=t.z+n.z*o/i;if(s<e.x[0]||s>e.x.at(-1)||c<e.z[0]||c>e.z.at(-1))break;let l=r?53e-5*(1-De(.021,.033,o)):0;a=Math.max(a,(e.height(s,c)+l-t.y)/o)}return Math.max(-.01,Math.atan(a))}function Me(e,t,n,r){if(e===`stars`)return 0;if(e===`day`)return 12;let i=e===`dawn`,a=new k,o=i?5:12,s=i?12:19;for(let e=0;e<16;e++){let e=(o+s)/2;Oe(e,a),Math.asin(a.y)>je(t,n,a,!0)+(i?1.15:.82)*we===i?s=e:o=e}let c=(o+s)/2;if(r)for(let e=0;e<12&&r(Oe(c,a));e++)c+=(i?1:-1)/15;return c}function Ne(e,t,n=!1){if(e===`day`)return;if(e===`stars`)return{yaw:Math.PI-(n?.245:.08),pitch:n?.226:.397};let r=Oe(t),i=n?.285:.12;return{yaw:Math.atan2(r.x,-r.z)+(e===`dawn`?-i:i),pitch:Math.asin(r.y)+(n?-.161:.087)}}var Pe=class{hour=6.065;flowing=!0;travel;uniforms={sun:{value:new k},solar:{value:new x}};constructor(){this.update()}get changing(){return!!this.travel}update(){let e=Oe(this.hour,this.uniforms.sun.value).y,t=De(-.175,.135,e),n=De(-.036,.115,e)*(1-.23*De(.37,.84,e)),r=De(-.158,-.008,e)*(1-De(.01,.41,e));this.uniforms.solar.value.set(t,n,r,1-De(-.212,-.052,e))}setFlow(e){this.flowing=e,this.travel=void 0}seek(e,t=!1){this.setFlow(!1),t?this.travel={from:this.hour,delta:Ee(e-this.hour+12)-12,target:Ee(e),elapsed:0}:(this.hour=Ee(e),this.update())}tick(e,t=!1){let n=this.travel;if(n){n.elapsed+=e;let r=t?1:H(n.elapsed/1.65);this.hour=r===1?n.target:Ee(U(n.from,n.from+n.delta,W(r))),r===1&&(this.travel=void 0)}else if(this.flowing)this.hour=Ee(this.hour+e/10);else return;this.update()}};function Fe(e,t,n,r,i){let a=K(`studio`),o=K(`finder`),s=K(`album`),c=K(`proofs`),l=K(`album-image`),u=K(`album-save`),d=K(`focal-length`),f=K(`subjects`),p=K(`shutter`),m=K(`open-album`),h=[],g,_=``,v=0,y=0,b,x=()=>o.focus({preventScroll:!0});function S(){g&&(K(`lens-value`).textContent=Math.round(g.lens)+` mm`,d.value=String(Math.round(g.lens)),Array.from(f.children).forEach((e,t)=>e.setAttribute(`aria-pressed`,String(t===g.index))),r())}function C(e){g?.select(e),x(),S()}function w(e){g&&(g.lens=H(e,10,220),S())}function T(){g||!document.body.matches(`.walking`)||document.body.matches(`.failed`)||(_=t(),g=e.freeze(),document.body.classList.add(`photographing`),a.hidden=!1,f.replaceChildren(),g.views.forEach(({name:e},t)=>{let n=document.createElement(`button`);n.textContent=e,n.onclick=()=>C(t),f.append(n)}),C(0))}function E(){g&&(g=b=void 0,a.hidden=s.hidden=!0,document.body.classList.remove(`photographing`),n(),r())}function D(e){if(!h.length)return;v=(e+h.length)%h.length;let t=h[v];s.hidden=!1,l.src=u.href=t.src,u.download=t.filename,l.alt=t.caption,K(`album-caption`).textContent=t.caption,c.replaceChildren(),h.forEach((e,t)=>{let n=new Image;n.src=e.src,n.alt=e.caption;let r=document.createElement(`button`);r.append(n),r.setAttribute(`aria-current`,String(t===v)),r.onclick=()=>D(t),c.append(r)}),c.children[v].scrollIntoView({block:`nearest`,inline:`nearest`}),K(`album-close`).focus({preventScroll:!0})}function O(){s.hidden=!0,x()}function k(){h.length?D(0):i(`按空格拍一张照片，画面会出现在这里`)}function A(){if(!g||p.disabled||!s.hidden)return;let t=e.renderer.domElement,n=Ae(e.weather.day.hour),r=_+`　·　`+n+`　·　`+g.views[g.index].name+`　·　`+Math.round(g.lens)+` mm`,a=`鳌太线-`+_+`-`+n.replace(`:`,``)+`-`+ ++y+`.jpg`,o=()=>{p.disabled=!1,i(`照片生成失败，请调整窗口后重试`)};p.disabled=!0;try{e.drawPhoto(g),t.toBlob(e=>{if(!e||!e.size){o();return}let n=URL.createObjectURL(e);h.unshift({src:n,caption:r,filename:a}),h.length>12&&URL.revokeObjectURL(h.pop().src),p.disabled=!1,m.disabled=!1,K(`photo-count`).textContent=String(h.length),K(`review`).hidden=!1,K(`journal`).hidden=!1;let i=K(`save-last`);i.href=n,i.download=a,K(`last-frame`).setAttribute(`src`,n),K(`print-size`).textContent=t.width+` × `+t.height,g&&x()},`image/jpeg`,.97)}catch{o()}}K(`photo`).onclick=T,K(`photo-exit`).onclick=E,K(`photo-reset`).onclick=()=>C(0),K(`photo-grid`).onclick=()=>{let e=o.classList.toggle(`show-grid`);K(`photo-grid`).setAttribute(`aria-pressed`,String(e)),x()},K(`album-close`).onclick=O,K(`album-prev`).onclick=()=>D(v-1),K(`album-next`).onclick=()=>D(v+1),m.onclick=k,K(`journal`).onclick=()=>{T(),k()},p.onclick=A,d.oninput=()=>w(d.valueAsNumber),o.onpointerdown=e=>{g&&e.button===0&&(o.setPointerCapture(e.pointerId),b={x:e.clientX,y:e.clientY,id:e.pointerId})},o.onpointermove=e=>{if(!g||b?.id!==e.pointerId)return;let t=H((g.index?3.9:2.31)*25/g.lens,.42,5)/innerHeight;g.rotate((e.clientX-b.x)*t,(b.y-e.clientY)*t),b.x=e.clientX,b.y=e.clientY,r()},o.onlostpointercapture=()=>{b=void 0},a.addEventListener(`wheel`,e=>{g&&(e.preventDefault(),s.hidden&&w(g.lens*Math.exp(H(-e.deltaY*(e.deltaMode===1?18:1)*(e.ctrlKey?.013:.0014),-.65,.65))))},{passive:!1});function j(e){if(g&&!(e.altKey||e.metaKey||e.ctrlKey||e.key===`Tab`)&&!(e.code===`Enter`&&e.target?.closest?.(`button,a`))&&!(e.target===d&&e.key.startsWith(`Arrow`))){if(e.preventDefault(),!s.hidden)(e.code===`Escape`||e.code===`KeyG`)&&O(),e.code===`ArrowLeft`&&D(v-1),e.code===`ArrowRight`&&D(v+1);else if(e.key.startsWith(`Arrow`)){let t=1.69/g.lens;g.rotate(t*(Number(e.code===`ArrowRight`)-Number(e.code===`ArrowLeft`)),t*(Number(e.code===`ArrowUp`)-Number(e.code===`ArrowDown`))),r()}else e.repeat||((e.code===`KeyG`||e.code===`Escape`)&&E(),(e.code===`Space`||e.code===`Enter`)&&A(),e.code===`KeyR`&&C(0),e.code===`KeyB`&&k())}}return{get active(){return!!g},key:j,end:E,draw(){g&&e.drawPhoto(g)},dispose(){for(let e of h)URL.revokeObjectURL(e.src)}}}function Ie(e){let t=W(e.progress),{from:n,to:r}=e,i=r.yaw-n.yaw;return{yaw:n.yaw+Math.atan2(Math.sin(i),Math.cos(i))*t,pitch:U(n.pitch,r.pitch,t),weight:U(n.weight,r.weight,t)}}function Le(e,t,n=!1){if(t&&e.flight.phase!==`ready`||!t&&!e.preview?.to.weight)return;let r=e.preview?Ie(e.preview):{yaw:0,pitch:t.pitch,weight:0},i=t?{yaw:t.yaw-e.flight.heading-e.look,pitch:t.pitch,weight:1}:{yaw:0,pitch:r.pitch,weight:0};e.preview=n&&!t?void 0:{from:r,to:i,progress:+!!n}}function Re(e,t,n){let r=e.preview;return!r||r.progress===1?!1:(r.progress=n?1:H(r.progress+t/(r.to.weight?1.45:.63)),r.progress===1&&!r.to.weight&&(e.preview=void 0),r.progress<1)}function ze(e){return W(e.chase)*W(H((e.flight.clearance-12)/52))}function Be(e,t,n){let r=t.flight,i=r.launch===`cloud`,a=r.inflation,o=t.preview&&Ie(t.preview),s=r.phase===`ready`,c=r.heading+t.look+(o?.yaw??0),l=i?Number(r.airborne||s):r.airborne?W(H(r.elapsed/1.8)):0,u=r.phase===`opening`?Math.sin(Math.PI*a):0,d=Math.sin(t.settle*Math.PI),f=a*W(H(1-r.clearance/8)),p=ze(t),m=i?W(H(r.elapsed/.82)):1,h=U(-.41,-Math.atan2(Math.max(0,r.sink),Math.max(1,r.speed))*.77-.046,m),g=t.tilt*(r.airborne?1-W(H(r.elapsed/1.15)):1),_=U(-.45,h,l),v=H((r.airborne?U(U(_,-.35-.16*r.pitch,a),-.16,f):s?_:-.16)+g+(n?0:.23*u-.074*d),-1.49,1.27),y=1.65-l*(1-a)*.87-(n?0:.28*d),b=s?0:W(H(r.elapsed/2.35)),x=U(U(v,H(-U(U(.55,.865,W(H((r.clearance-45)/405)))+.31*r.pitch-(i&&!n?.217*(1-b):0),.65+.18*r.pitch,a)+g,-1.41,-.34),p),o?.pitch??0,o?.weight??0),S=-r.bank*(1-f)*(n?.06:U(U(.63,.225,a),.195,p)),C=(e.aspect<1?76:64)+(n?0:H(r.speed/58)*16*m),w=(e.aspect<1?84:80)+(n?0:b*(3+6*r.pitch))-8*a;e.clearViewOffset();let T=n?0:r.boost+.75*r.surge;if(e.fov=U(C,w,p)+T*8,e.near=U(45e-6,45e-5,p),e.position.copy(r.position),e.position.y+=y*.001,p>0){let t=Math.tan(e.fov*Math.PI/360),n=Math.min(1,e.aspect),i=U(U(e.aspect>1.92?.34:.422,.535,b)+.058*a,.45,o?.weight??0),s=1-(1-p)**(1+2*Math.sqrt(a)),l=-x+Math.atan((i-.5)*2*t)*s,u=U(U(.305,.235,b),.396,a)*(1-.1*T),d=s*U(.00204,.0069,a)/(2*t*u*n),f=Math.cos(l)*d;e.position.x-=Math.sin(c)*f,e.position.z+=Math.cos(c)*f,e.position.y+=Math.sin(l)*d+s*(92e-5-y*.001+.001*a),e.position.y=Math.max(e.position.y,r.field.height(e.position.x,e.position.z)+4e-4)}return e.rotation.set(x,-c,S,`YXZ`),e.updateProjectionMatrix(),e.updateMatrixWorld(),p}var Ve={clear:{name:`晴朗`,cover:.06,fog:.01,rain:0,snow:0,wind:.62},cloud:{name:`流云`,cover:.39,fog:.09,rain:0,snow:0,wind:1.35},mist:{name:`山雾`,cover:.74,fog:1,rain:0,snow:0,wind:.55},rain:{name:`阵雨`,cover:.88,fog:.26,rain:1,snow:0,wind:1.55},snow:{name:`飘雪`,cover:.67,fog:.33,rain:0,snow:1,wind:.91}},He=Object.keys(Ve),Ue=[`cover`,`fog`,`rain`,`snow`,`wind`],We=class{day=new Pe;mode=`auto`;target;state;wildlife=!0;reduced=!1;clock=0;drift=0;random;from;left=0;duration=1;elapsed=1;constructor(e=Math.random,t){this.random=e,this.target=t??He[Math.floor(e()*He.length)];let{cover:n,fog:r,rain:i,snow:a,wind:o}=Ve[this.target];this.state={cover:n,fog:r,rain:i,snow:a,wind:o},this.from={...this.state},this.schedule()}schedule(){this.left=36+this.random()*26}next(){let e=He.filter(e=>e!==this.target);return e[Math.floor(this.random()*e.length)]}blend(e,t){Object.assign(this.from,this.state),this.target=e,this.duration=t,this.elapsed=0,t||this.sample(1)}sample(e){for(let t of Ue)this.state[t]=U(this.from[t],Ve[this.target][t],e)}choose(e,t=!1){this.mode=e,e===`auto`&&this.schedule(),this.blend(e===`auto`?this.next():e,t?0:1.45)}get changing(){return this.elapsed<this.duration}tick(e,t=!1){this.reduced=t;let n=H(e,0,.2);this.day.tick(n,t),t||(this.clock+=n,this.drift+=n*this.state.wind),this.mode===`auto`&&(this.left-=n,this.left<=0&&(this.blend(this.next(),8),this.schedule())),this.changing&&(this.elapsed=t?this.duration:Math.min(this.duration,this.elapsed+n),this.sample(W(this.elapsed/this.duration)))}};function Ge(e,t,n,r,i,a){let o=K(`nature`),s=K(`nature-toggle`),c=K(`nature-menu`),l=K(`show-animals`),u=K(`sky-presets`),d=K(`sky-name`),f=document.getElementById(`weather-icon`),p=e.day,m=K(`day-seek`),h=K(`time-run`),g=K(`day-time`),_=K(`sky-clock`),v=Array.from(K(`time-presets`).querySelectorAll(`button`)),y=matchMedia(`(prefers-reduced-motion: reduce)`),b=K(`flight`);b.tabIndex=-1,y.matches&&p.setFlow(!1),y.addEventListener(`change`,()=>{y.matches&&(p.setFlow(!1),w())});let x=-1;function S(){let t=e.target===`clear`&&p.uniforms.sun.value.y<-.075;f.setAttribute(`href`,t?`#sky-night`:`#sky-`+e.target)}function C(){let e=ke(p.hour);x!==e&&(x=e,S(),m.value=String(e),_.textContent=g.textContent=Ae(p.hour),m.setAttribute(`aria-valuetext`,g.textContent))}function w(e){h.setAttribute(`aria-pressed`,String(p.flowing)),h.setAttribute(`aria-label`,p.flowing?`暂停昼夜变化`:`继续昼夜变化`),h.querySelector(`span`).textContent=p.flowing?`自动`:`已锁定`,h.querySelector(`path`).setAttribute(`d`,p.flowing?`M5.5 3v10m5-10v10`:`M4 2.5 13 8 4 13.5Z`);for(let t of v)t.setAttribute(`aria-pressed`,String(t.dataset.time===e));C()}h.onclick=()=>{p.setFlow(!p.flowing),w(),n()},m.oninput=()=>{p.seek(m.valueAsNumber/60),w(),n()};for(let t of v)t.onclick=()=>{let r=t.dataset.time,o=y.matches||i();e.choose(`clear`,o),a(r,o),E(),D(),w(r),n()};function T(e){c.hidden=!e,s.setAttribute(`aria-expanded`,String(e))}function E(){T(!1),b.focus({preventScroll:!0})}function D(){let t=Ve[e.target].name,n=e.mode===`auto`?`随机变化`:`手动锁定`;S(),d.textContent=t,K(`sky-mode`).textContent=n,s.title=`天气与野生动物 · 昼夜 · `+t+` · `+n,s.setAttribute(`aria-label`,s.title);for(let t of u.children)t.setAttribute(`aria-pressed`,String(t.getAttribute(`data-sky`)===e.mode))}for(let t of[...Object.keys(Ve),`auto`]){let a=document.createElement(`button`);a.dataset.sky=t,a.innerHTML=`<svg aria-hidden="true"><use href="#sky-`+t+`"/></svg>`+(t===`auto`?`随机`:Ve[t].name),a.onclick=()=>{r(),e.choose(t,y.matches||i()),E(),D(),n()},u.append(a)}l.onclick=()=>{e.wildlife=!e.wildlife,l.setAttribute(`aria-checked`,String(e.wildlife)),n()},s.onclick=()=>{c.hidden?T(!0):E()},document.addEventListener(`pointerdown`,e=>{!c.hidden&&!o.contains(e.target)&&T(!1)}),o.addEventListener(`focusout`,e=>{e.relatedTarget&&!o.contains(e.relatedTarget)&&T(!1)}),document.addEventListener(`keydown`,e=>{e.key===`Escape`&&!c.hidden?(e.preventDefault(),e.stopPropagation(),E()):e.target===m&&[`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`,`PageUp`,`PageDown`,`Home`,`End`,`Space`,`Enter`].includes(e.code)?e.stopPropagation():e.code===`KeyH`?T(!1):(e.code===`Space`||e.code===`Enter`)&&o.contains(e.target)&&e.target.matches(`:focus-visible`)&&e.stopPropagation()},!0),D(),w(),o.hidden=!1;let O=0,k=``,A=p.flowing;return(n,r)=>{let i=O&&r?(n-O)*.001:0;O=r?n:0,r&&e.tick(i,y.matches),C();let a=e.target+e.mode;return a!==k&&(D(),k=a),p.flowing!==A&&(w(),A=p.flowing),t.weather(e.state.rain,e.state.wind),e.clock}}var Ke=class{cells=new Map;key(e,t){return Math.floor(e/.006)*65536+Math.floor(t/.006)}clear(){this.cells.clear()}add(e){let t=this.key(e.x,e.z),n=this.cells.get(t);n?n.push(e):this.cells.set(t,[e])}place(e){let t=this.key(e.x,e.z);for(let n=-1;n<=1;n++)for(let r=-1;r<=1;r++){let i=this.cells.get(t+n*65536+r);if(i)for(let t of i){let n=(t.x-e.x)*1e3,r=(t.z-e.z)*1e3;if(n*n+r*r<(e.r+t.r+.85)**2)return!1}}return this.add(e),!0}slide(e,t,n){let r=this.key(e.x,e.z);for(let i=-1;i<=1;i++)for(let a=-1;a<=1;a++){let o=this.cells.get(r+i*65536+a);if(o)for(let r of o){let i=r.r+.24,a=(e.x-r.x)*1e3,o=(e.z-r.z)*1e3;if(a*a+o*o>=i*i)continue;let s=o*t-a*n,c=Math.hypot(t,n)*.26*(s<0?-1:1)/i,l=a;a+=c*o,o-=c*l;let u=i/Math.hypot(a||1e-5,o);e.x=r.x+(a||1e-5)*u*.001,e.z=r.z+o*u*.001}}}clearance(e,t){let n=(t.x-e.x)*1e3,r=(t.z-e.z)*1e3,i=n*n+r*r,a=this.key(e.x,e.z),o=t.y-e.y,s=1,c=Math.ceil((Math.sqrt(i)+3)/6);for(let t=-c;t<=c;t++)for(let l=-c;l<=c;l++){let c=this.cells.get(a+t*65536+l);if(c)for(let t of c){let a=(t.x-e.x)*1e3,c=(t.z-e.z)*1e3,l=t.r+.18,u=0,d=s;if(i<1e-12){if(a*a+c*c>=l*l)continue}else{let e=a*r-c*n,t=l*l*i-e*e;if(t<=0)continue;let o=a*n+c*r,f=Math.sqrt(t);if(u=Math.max(0,(o-f)/i),d=Math.min(s,(o+f)/i),u>=d)continue}let f=t.base-18e-5-e.y,p=t.top+18e-5-e.y;if(Math.abs(o)<1e-10){if(f>=0||p<=0)continue}else u=Math.max(u,(o>0?f:p)/o),d=Math.min(d,(o>0?p:f)/o);u<d&&(s=u)}}return s}},qe=1536,Je=`
uniform bool shadowsOn;
uniform sampler2D sunDepth;
uniform mat4 sunClip;
uniform vec4 lamp;
uniform vec3 lampRay;
float blocker(vec2 uv,float depth){
 return smoothstep(-.000117,.00006,depth-texture2D(sunDepth,uv).r);
}
float shadeAtWorld(vec3 p){
 if(!shadowsOn)return 1.;
 vec3 q=(sunClip*vec4(p,1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>=.5||q.z<=0.||q.z>=1.)return 1.;
 float value=q.z-.000155;
 vec2 w=vec2(.68/${qe}.,.34/${qe}.);
 float covered=blocker(q.xy+w,value)+blocker(q.xy-w,value)
             +blocker(q.xy+vec2(-w.y,w.x),value)+blocker(q.xy+vec2(w.y,-w.x),value);
 return 1.-covered*.232*(1.-smoothstep(.40,.5,edge));
}
vec3 headlight(vec3 color,vec3 p){
 if(lamp.w<.001)return vec3(0.);
 vec3 delta=(p-lamp.xyz)*1000.;
 float d=max(.0001,length(delta));
 if(d>26.)return vec3(0.);
 float co=dot(lampRay,delta/d);
 float core=smoothstep(.916,.996,co);
 float flood=smoothstep(.69,.977,co);
 float spot=(.58*flood+core)*(1.-smoothstep(13.,26.,d))/(1.+.016*d*d);
 return (color+.047)*vec3(1.32,1.16,.90)*spot*lamp.w;
}
`,Ye=class{cam=new u(-.032,.032,.032,-.032,.001,.241);target=new I(qe,qe,{depthTexture:new E(qe,qe,P),minFilter:o,magFilter:o});uniforms={shadowsOn:{value:!1},sunDepth:{value:this.target.depthTexture},sunClip:{value:new A},lamp:{value:new x(0,0,0,0)},lampRay:{value:new k}};depth=new f({side:2,colorWrite:!1});leaves=new l({uniforms:{atlas:{value:null}},side:2,colorWrite:!1,vertexShader:`
   varying vec2 leaf;
   void main(){
    leaf=uv;
    gl_Position=projectionMatrix*(modelViewMatrix*(instanceMatrix*vec4(position,1.)));
   }`,fragmentShader:`
   varying vec2 leaf;
   uniform sampler2D atlas;
   void main(){
    if(leaf.x>0.&&texture2D(atlas,leaf).a<.41)discard;
    gl_FragColor=vec4(1.);
   }`});last=-1/0;position=new k(1/0,0,0);sun=new k;off(){this.uniforms.shadowsOn.value=!1,this.uniforms.lamp.value.w=0}update(e,t,n,r,i,a,o){let s=this.uniforms,c=n.foot,l=r.sun.value,u=n.third?n.facing:n.path.heading+n.look,d=n.third?-.242:n.pose(!0).pitch-.071;if(s.lamp.value.set(c.x,c.y+.00167,c.z,+!!n.lamp),s.lampRay.value.set(Math.sin(u)*Math.cos(d),Math.sin(d),-Math.cos(u)*Math.cos(d)),o||l.y<.014){s.shadowsOn.value=!1;return}if(s.shadowsOn.value&&this.position.distanceToSquared(c)<7e-5**2&&this.sun.distanceToSquared(l)<9e-4**2&&Math.abs(a-this.last)<.062)return;this.position.copy(c),this.sun.copy(l),this.last=a;let f=this.cam;f.position.copy(l),f.position.y=Math.max(f.position.y,.093),f.position.normalize().multiplyScalar(.12).add(c),f.lookAt(c),f.updateMatrixWorld(),s.sunClip.value.multiplyMatrices(f.projectionMatrix,f.matrixWorldInverse);let p=t.getRenderTarget(),m=t.autoClear,h=e.overrideMaterial;try{t.setRenderTarget(this.target),t.autoClear=!1,t.clear(),f.layers.set(2),e.overrideMaterial=this.depth,t.render(e,f),f.layers.set(3),this.leaves.uniforms.atlas.value=i,e.overrideMaterial=this.leaves,t.render(e,f),s.shadowsOn.value=!0}finally{t.setRenderTarget(p),t.autoClear=m,e.overrideMaterial=h}}dispose(){this.depth.dispose(),this.leaves.dispose(),this.target.dispose()}},Xe=[[{d:13.7,side:4.05,radius:1.46,size:1.03,angle:2.77,delay:0},{d:18.9,side:8.02,radius:1.17,size:.69,angle:2.85,delay:6.2},{d:22.6,side:-5.5,radius:1.66,size:.95,angle:5.4,delay:10.5}],[{d:16,side:-5.9,radius:1.5,size:.94,angle:.62,delay:3}],[{d:16.4,side:2.45,radius:1.28,size:.98,angle:2.65,delay:5.3},{d:22.7,side:-5.9,radius:1.41,size:.79,angle:.35,delay:9.2}],[],[],[{d:27.2,side:-13.9,radius:1.12,size:1.01,angle:4.65,delay:2.5},{d:32.6,side:-11.5,radius:1.03,size:.76,angle:2.36,delay:7.8}],[{d:18.6,side:10.63,radius:1.13,size:.97,angle:.31,delay:3.2}]],Ze=class{areas=[];reserved=[];col=1/0;row=1/0;site;active;herd=[];update(e,t,n){let r=.158,i=Math.floor(t.x/r),a=Math.floor(t.z/r);if(this.site!==e||this.col!==i||this.row!==a){this.col=i,this.row=a,this.site!==e&&(this.active=void 0),this.site=e,this.areas=[],this.reserved=[];let t=(t,n,r)=>{this.areas.push(this.active?.x===t&&this.active.z===n?this.active:{x:t,z:n,herd:r});for(let t of r){let n=e.ground(t.d,t.side);this.reserved.push({x:n.x,z:n.z,r:t.radius+1.27*t.size})}},o=e.center;Xe[e.index].length&&t(o.x,o.z,Xe[e.index]);for(let s=i-1;s<=i+1;s++)for(let i=a-1;i<=a+1;i++){let a=Math.imul(s,612437)^Math.imul(i,93763)^2889980981,c=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296);if(c()<.49)continue;let l=(s+.38+.24*c())*r,u=(i+.38+.24*c())*r,d=e.field.height(l,u),f=(l-o.x)*1e3,p=(u-o.z)*1e3;if(Math.hypot(f,p)<142||d<1.98||d>3.54||(n.near(l,u)?.distance??1/0)<15||Math.hypot(e.field.height(l+.003,u)-d,e.field.height(l,u+.003)-d)/.003>.46)continue;let m=f*e.x+p*e.z,h=p*e.x-f*e.z,g=[{d:m,side:h,radius:1.38,size:.91+.14*c(),angle:c()*6.28-e.heading,delay:c()*8}];c()<.54&&g.push({d:m+4.32,side:h-3.4,radius:1.04,size:.7,angle:c()*6.28-e.heading,delay:c()*8}),t(l,u,g)}}let o=e=>(e.x-t.x)**2+(e.z-t.z)**2;if(!this.active||o(this.active)>.092**2){let e=.082**2;this.active=void 0;for(let t of this.areas)o(t)<e&&(e=o(t),this.active=t)}this.herd=this.active?.herd??[]}occupied(e,t,n){return this.reserved.some(r=>((r.x-e)*1e3)**2+((r.z-t)*1e3)**2<(r.r+n)**2)}};function Qe(e,t,n,r){return!e.ledge&&Xe[e.index].some(e=>Math.hypot(e.d-t,e.side-n)<e.radius+1.37*e.size+r*1.65)}function $e(e,t,n){let r=12.1+t.delay*.23,i=n+t.delay,a=Math.floor(i/r),o=i-a*r,s=4*(a+W(H((o-r+5.4)/5.4))),c=t.angle+s*Math.PI/8,l=e.heading+c,u=t.d+t.radius*Math.cos(c),d=t.side+t.radius*Math.sin(c),f=W(H((o-.6)/1.4))*W(H((r-4.3-o)/1.1));return et(e,e.ground(u,d),l,.001*t.size,s,f,i)}function et(e,t,n,r,i,a,o){let s=Math.cos(n),c=Math.sin(n),l=(n,i)=>(e.field.height(t.x+(s*n-c*i)*r,t.z+(c*n+s*i)*r)-t.y)/r;return{center:t,yaw:n,unit:r,ground:l,slope:l(.5,0)-l(-.5,0),across:l(0,.5)-l(0,-.5),gait:i,feeding:a,cycle:o}}function tt(e,t,n){let r=n<2,i=n%2?1:-1,a=r?.44:-.485,o=.197*i,s=[.5,0,.25,.75][n],c=e.gait+s,l=c-Math.floor(c),u=H((l-.75)*4),d=(W(u)-l+.375)*Math.PI/8,f=Math.cos(d),p=Math.sin(d),m=a*f+(t-o)*p,h=t*(1-f)+o*f+a*p,g=.093*Math.sin(Math.PI*u);return{hip:a,width:o,x:m,z:h,y:e.ground(m,h)+g,lift:g}}var nt=class{site;pose;spot;last=0;escaping=!1;retreat=0;targets=new Map;sample(e,t,n,r,i){(this.site!==e||this.spot!==t||n<this.last)&&(this.site=e,this.spot=t,this.pose=void 0,this.escaping=!1,this.retreat=0,this.last=n,this.targets.clear());let a=H(n-this.last,0,.1);this.last=n;let o=this.pose??$e(e,t,n),s=o.center.x-r.x,c=o.center.z-r.z,l=Math.hypot(s,c)*1e3,u=1-W(H((l-4.9)/3.7));if(l<4.9&&(this.escaping=!0),l>7.2&&(this.escaping=!1),!this.pose&&!this.escaping)return{p:o,watch:u};let d=Math.atan2(c,s)-o.yaw,f=Math.atan2(Math.sin(d),Math.cos(d)),p=this.escaping?H(f,-2.18*a,2.18*a):0,m=o.yaw+p,h=this.escaping?(.78+1.66*H((5-l)/3.5))*H(1.48-Math.abs(f)*.41,.27,1):0;this.retreat+=(h-this.retreat)*(1-Math.exp(-a*7.8)),this.retreat<.015&&(this.retreat=0);let g=a*this.retreat,_=g*Math.cos(m),v=g*Math.sin(m),y=o.center.clone();g>0&&(y.x+=_*.001,y.z+=v*.001,i?.slide(y,_,v),y.y=e.field.height(y.x,y.z));let b=o.gait+(g+.4*Math.abs(p))/(.71*t.size),x=!this.escaping&&this.retreat<.1?(1-u)*(.53+.47*Math.sin(n*.83+t.delay)):0;return this.pose=et(e,y,m,o.unit,b,x,n+t.delay),{p:this.pose,watch:u}}planted(e,t,n){if(!this.pose)return tt(e,t,n);let r=n<2?.44:-.485,i=n%2?.197:-.197,a=Math.cos(e.yaw),o=Math.sin(e.yaw),s=e.unit,c=e.gait+[.5,0,.25,.75][n],l=c-Math.floor(c),u=this.targets.get(n),d=t=>({x:e.center.x+((r+t)*a-i*o)*s,z:e.center.z+((r+t)*o+i*a)*s,phase:l}),f=H((l-.59)/.41),p=d(.207),m=d(0);(!u||l<u.phase||Math.hypot(u.x-m.x,u.z-m.z)>.52*s||this.retreat===0)&&this.targets.set(n,this.retreat?p:m);let h=this.targets.get(n);h.phase=l;let g=W(f),_=(h.x+(p.x-h.x)*g-e.center.x)/s,v=(h.z+(p.z-h.z)*g-e.center.z)/s,y=this.retreat?.107*Math.sin(f*Math.PI):0,b=_*a+v*o,x=-_*o+v*a;return{hip:r,width:i,x:b,z:x,y:e.ground(b,x)+y,lift:y}}},rt=`
uniform vec3 sun;
uniform vec4 solar;
vec3 skylit(vec3 color){
 float l=dot(color,vec3(.262,.621,.117));
 vec3 night=color*vec3(.148,.216,.278)+vec3(.115,.202,.316)*l+vec3(.019,.033,.062);
 vec3 warm=color*vec3(1.18,.873,.784)+vec3(.017,.022,.067);
 return mix(night,mix(color,warm,solar.z),solar.x);
}
vec3 groundLight(vec3 color,float dist){
 // 近处仅补一小圈反射光，让草石的纹理可读，十几米外依旧保留山夜的明暗。
 return skylit(color)+color*vec3(.145,.119,.083)*(1.-solar.x)*(1.-smoothstep(.002,.019,dist));
}
vec3 directTint(){
 return mix(vec3(1.),vec3(1.37,.72,.44),solar.z)*solar.y;
}
`,it=`
${rt}
uniform float weather;
uniform float rain,snow,fogBank;
float clearAir(){return 1.-smoothstep(.44,.88,weather+.6*fogBank+.31*snow+.46*rain);}
vec3 skyEdge(vec3 d){
 float face=clamp(.5+.5*dot(d,sun),0.,1.);
 vec3 tint=mix(vec3(.612,.764,.848),vec3(.99,.872,.715),face*face);
 tint=mix(tint,vec3(.56,.642,.703),.94*rain);
 tint=mix(tint,vec3(.763,.827,.871),snow*.92);
 tint=mix(tint,vec3(.714,.779,.814),fogBank*.88);
 vec3 fire=mix(vec3(.863,.516,.489),vec3(1.12,.595,.234),pow(face,6.));
 fire+=vec3(.20,.118,.059)*pow(face,27.);
 vec3 night=mix(vec3(.098,.175,.253),vec3(.185,.164,.248),face);
 night+=vec3(.075,.083,.107)*(1.-clearAir());
 vec3 base=mix(night,tint,solar.x);
 return mix(base,fire,solar.z*(.14+.86*clearAir()));
}
`,at=`
${it}
uniform float breeze;
uniform sampler2D skyPattern;

vec3 starHash(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
vec3 lights(vec2 face,float count,float side,float chance,float pixel,float width){
 vec2 p=face*count;
 vec3 h=starHash(vec3(floor(p),side+count));
 float brightness=clamp(1.-h.z/chance,0.,1.);
 vec2 delta=(fract(p)-.105-.79*h.xy)/count;
 float r2=dot(delta,delta);
 float aperture=width*(.41+.59*brightness);
 float radius=aperture*aperture+.34*pixel*pixel;
 float light=exp2(-1.46*r2/radius)+.115*exp2(-.145*r2/radius);
 vec3 tint=mix(vec3(.57,.75,1.),vec3(1.,.84,.674),fract(h.y*82.91));
 return tint*light*brightness*min(1.,1.6*aperture*aperture/radius);
}
float grain(vec2 uv){return texture2D(skyPattern,uv).r-.5;}
vec3 starlight(vec3 d,float pixel){
 // 围绕天极转动，午夜与次日凌晨共用连续的旋转基。银河带、暗尘和星点在同一个坐标系。
 vec3 axis=vec3(0.,.5591929,-.8290376);
 float cosine=-dot(sun,vec3(0.,.8290376,.5591929));
 vec3 v=cosine*d+sun.x*cross(axis,d)+(1.-cosine)*dot(d,axis)*axis;
 vec3 core=vec3(0.,.494,.86946);
 vec3 pole=normalize(vec3(.72,.607,-.345));
 vec2 uv=vec2(dot(v,cross(core,pole)),dot(v,pole));
 float facing=dot(v,core);
 vec2 q=uv*vec2(.077,.144)+vec2(.44,.58)+facing*vec2(.124,.065);
 float swirls=grain(q)+.58*grain(q*2.31)+.35*grain(q*4.93);
 q+=.006*vec2(swirls,grain(q+vec2(.12,.61)));
 mat2 twist=mat2(.804,.595,-.595,.804);
 float fine=grain(twist*q*8.03)+.68*grain(q*16.2)+.48*grain(twist*q*31.7);
 float grit=grain(q*70.3)+.66*grain(q*170.1)+.42*grain(twist*q*358.7);
 float ripples=.56*swirls+.44*fine+.18*grit;
 float du=uv.y+.049*swirls+.018*fine;
 float bulge=pow(max(facing,0.),11.);
 float veil=exp2(-22.*du*du);
 float lane=exp2(-du*du*(153.-89.*bulge));
 float glow=(.28+.72*smoothstep(-.6,.99,facing))*(.55+.95*bulge);
 // 银河亮心两侧保留冷色星云。中央暗带分岔，尺度从宽阔尘埃延伸到只有几像素的细丝。
 float cloud=clamp(.48+1.43*ripples+.36*grit,0.,1.5);
 float split=du+.017+.025*sin(uv.x*9.)+.009*grit;
 float dust=exp2(-1380.*split*split)*(.67+.33*clamp(.66+fine,0.,1.));
 float split2=du-.023+.029*cos(uv.x*15.1+swirls*2.6)-.012*fine;
 dust+=.77*exp2(-1850.*split2*split2)*smoothstep(-.45,.44,-ripples);
 float gas=glow*(.29*veil+.85*lane)*(.48+.94*cloud)*(1.-min(.94,dust*.9));
 vec3 dustColor=mix(vec3(.117,.185,.323),vec3(.345,.269,.248),bulge*clamp(.62+du*4.+.42*swirls,0.,1.));
 vec3 haze=gas*dustColor+vec3(.078,.048,.124)*veil*(.71+ripples);
 vec3 w=abs(v);
 vec3 f=w.x>=max(w.y,w.z)?v.zyx:w.y>=w.z?v.xzy:v.xyz;
 float faceId=w.x>=max(w.y,w.z)?1.:w.y>=w.z?2.:3.;
 vec2 plane=f.xy/abs(f.z);
 float side=faceId*sign(f.z);
 float scale=1./abs(f.z);
 float size=pixel*scale;
 vec3 sparks=lights(plane,37.,side,.016,size,.00135*scale)*1.58;
 sparks+=lights(plane,94.,side,.034+.022*gas,size,.000848*scale)*1.29;
 sparks+=lights(plane,241.,side,.039+.22*gas,size,.000477*scale)*(.84+.42*gas);
 sparks+=lights(plane,461.,side,.024+.29*gas,size,.000234*scale)*(.88+.61*gas);
 return haze+sparks;
}

float cloud(vec2 p){
 vec2 dr=vec2(.004,.0015)*breeze;
 float billow=texture2D(skyPattern,(p+dr)*.034).r*.55;
 billow+=texture2D(skyPattern,(p-dr)*.085).r*.27;
 billow+=texture2D(skyPattern,(p+dr*.5)*.22).r*.12;
 billow+=texture2D(skyPattern,(p+dr*.3)*.61).r*.06;
 return billow;
}
vec3 weatherSky(vec3 d){
 float px=max(.00023,max(length(dFdx(d)),length(dFdy(d))));
 float y=max(.0,d.y),s=clamp(dot(d,sun),0.,1.);
 float nearSun=pow(s,6.);
 float trans=clearAir();
 float fog=.83*fogBank;
 vec3 edge=skyEdge(d);
 float top=1.-exp(-5.1*y);
 vec3 night=mix(edge,vec3(.025,.051,.116),top);
 night=mix(night,vec3(.012,.013,.051),smoothstep(.12,.74,y));
 night+=vec3(.007,.039,.04)*exp(-98.*(y-.137)*(y-.137));
 vec3 blue=mix(edge,mix(vec3(.215,.465,.653),vec3(.438,.52,.61),weather),top);
 blue=mix(blue,vec3(.08,.204,.355),smoothstep(.12,.94,y)*.76);
 vec3 twilight=mix(vec3(.674,.322,.34),vec3(.985,.42,.151),nearSun);
 twilight=mix(twilight,vec3(.235,.263,.498),smoothstep(.025,.32,y));
 twilight=mix(twilight,vec3(.046,.089,.214),smoothstep(.24,.73,y));
 vec3 horizonColor=mix(edge,twilight,smoothstep(0.,.23,y));
 vec3 sky=mix(night,blue,solar.x);
 sky=mix(sky,horizonColor,solar.z*trans);
 float sep=length(d-sun);
 float halo=exp(-4.7*sep)*.238+exp(-17.*sep)*.30+exp(-71.*sep)*.45;
 sky+=mix(vec3(.91,.76,.53),vec3(.99,.364,.132),solar.z)*halo*trans*smoothstep(-.091,.003,sun.y);
 if(solar.w>.001&&trans>.001&&d.y>.006){
  sky+=starlight(d,px)*solar.w*trans*smoothstep(.006,.20,y);
 }
 // 云影的平移只取累计风程。夜间用同一云层遮星，不让星点浮在雨幕之前。
 vec2 p=d.xz/(.127+y)+vec2(breeze*.014+.42,breeze*.003+.23);
 float cover=cloud(vec2(p.x*.37,p.y*.56)+.3);
 float trace=cloud(p*vec2(.69,.38)+vec2(4.6,1.));
 float shape=cover*.82+trace*.18+.23*weather-.033;
 float opacity=smoothstep(.491,.685,shape)*smoothstep(.008,.092,y);
 vec3 bright=mix(vec3(.95,.947,.92),vec3(1.11,.914,.66),pow(s,3.5));
 vec3 grey=mix(vec3(.53,.61,.70),vec3(.72,.707,.71),nearSun);
 vec3 vapor=mix(bright,grey,smoothstep(.57,.80,shape)*.88);
 vec3 burn=mix(vec3(.30,.232,.373),vec3(1.19,.529,.147),(.34+.66*nearSun)*(.93-.82*smoothstep(.57,.76,shape)));
 burn+=vec3(.36,.415,.243)*nearSun*smoothstep(.41,.64,trace);
 vapor=mix(vapor,burn,solar.z*trans);
 vapor=mix(mix(vec3(.042,.07,.139),edge,.52*exp(-6.*y)),vapor,solar.x);
 sky=mix(sky,vapor,.97*opacity);
 // 把晚霞和晕光的高亮部分柔和压回色域，给日轮保留亮度余量，避免在地平线处融成一团。
 vec2 roll=max(sky.gb-vec2(.667,.356),0.);
 vec2 room=vec2(.158,.143);
 sky.gb+=solar.z*trans*(room*(1.-exp(-roll/room))-roll);
 float disc=1.-smoothstep(.017-px,.017+px,sep);
 vec3 sunColor=mix(vec3(1.,.999,.955),vec3(1.37,1.067,.833),solar.z);
 sky=mix(sky,sunColor,disc*(1.-opacity*mix(.59,.92,weather))*trans*smoothstep(-.058,-.029,sun.y));
 vec3 overcast=mix(vec3(.56,.639,.705),vec3(.206,.284,.371),smoothstep(.005,.78,y));
 overcast+=vec3(.122,.11,.083)*nearSun+(.56-cover)*.44;
 sky=mix(sky,skylit(overcast),rain*.93);
 sky=mix(sky,skylit(overcast*.72+vec3(.36,.377,.388)),snow*.89);
 sky=mix(sky,skylit(vec3(.735,.788,.81)),fog);
 return mix(edge,sky,smoothstep(-.061,.05,d.y)+disc*(1.-smoothstep(-.061,.05,d.y)));
}`;function ot(e){let t=e;return()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296)}function st(){let e=document.createElement(`canvas`);e.width=e.height=1024;let t=e.getContext(`2d`),n=ot(917);for(let e=0;e<4;e++){t.save(),t.translate(e%2*512,Math.floor(e/2)*512),t.beginPath(),t.rect(2,2,508,508),t.clip();let r=(e,n,r,i,a,o)=>{t.lineWidth=a,t.strokeStyle=`rgb(`+o+`,`+o+`,`+o+`)`,t.beginPath(),t.moveTo(e,n),t.lineTo(r,i),t.stroke()},i=(r,i,a,o)=>{let s=a*(e===2?.17:e===3?.048:.58),c=Math.floor(86+145*n());t.save(),t.translate(r,i),t.rotate(o);for(let e of[-1,1]){let n=c+(e===1?23:0);t.fillStyle=`rgb(`+n+`,`+n+`,`+n+`)`,t.beginPath(),t.moveTo(0,0),t.quadraticCurveTo(e*s,-a*.45,0,-a),t.fill()}t.restore()};r(256,512,255,40,e===2?4:7,134);let a=e===2?22:e===1?7:13;for(let t=0;t<a;t++)for(let o of[-1,1]){let s=(t+n()*.46)/a,c=475-s*400,l=(.75+.28*n())*(206-141*s)*o,u=-52-n()*83,d=Math.hypot(l,u);if(r(256,c,256+l,c+u,1.7+3*(1-s),113),e===2)for(let e=0;e<=17;e++){let t=e/18,n=Math.atan2(l,-u);for(let e of[-1,1])i(256+l*t,c+u*t,(12+22*(1-t))*(1-.31*s),n+e*1.02)}else{for(let t=0;t<9;t++){let a=t/9,d=Math.atan2(l,-u)+(t%2==0?.76:-.76)*o,f=256+l*a,p=c+u*a,m=(48+n()*38)*(1-.43*s),h=f+Math.sin(d)*m,g=p-Math.cos(d)*m;if(r(f,p,h,g,2,164),e===1)for(let e=0;e<7;e++){let e=.25+n()*.77;i(U(f,h,e),U(p,g,e),18+39*n(),d+(n()-.5)*2.9)}else for(let t=0;t<16;t++){let i=t/16,a=d+(t%2?1:-1)*(.56+.85*n()),o=U(f,h,i),s=U(p,g,i),c=(11+16*n())*(1-.37*i);r(o,s,o+Math.sin(a)*c,s-Math.cos(a)*c,e===0?2.4:1.43,Math.round(72+n()*180))}}d<70&&i(256,c,d*.6,0)}}t.restore()}let r=new te(e);return r.anisotropy=4,r}var ct=class{p=[];uv=[];tone=[];faces=[];vertex(e,t,n,r){this.p.push(...e),this.uv.push(t,n),this.tone.push(r)}spray(e,t,n,r,i,a,o,s,c){let l=Math.cos(t),u=Math.sin(t),d=this.tone.length,f=s%2*.5,p=s<2?.5:0;for(let t=0;t<=3;t++){let s=t/3,m=n*s;for(let t of[-1,1]){let n=i*t*(1-.3*s);this.vertex([e[0]+m*l-n*u,e[1]+r*s-a*Math.sin(s*Math.PI)+n*o,e[2]+m*u+n*l],f+(t===1?.498:.002),p+.003+.494*s,c*(.65+.42*s))}if(t>0){let e=d+2*t;this.faces.push(e-2,e,e+1,e-2,e+1,e-1)}}}wood(e,t,n,r,i){let a=this.tone.length,o=new k(...t).sub(new k(...e)).normalize(),s=new k(.31,.07,1).cross(o).normalize(),c=s.clone().cross(o);for(let o=0;o<=i;o++){let l=o/i*Math.PI*2,u=s.clone().multiplyScalar(Math.cos(l)).addScaledVector(c,Math.sin(l));for(let a=0;a<2;a++){let s=a?r:n,c=a?t:e;this.vertex([c[0]+u.x*s,c[1]+u.y*s,c[2]+u.z*s],-1-o/i,c[1],.79+.16*Math.sin(l*3))}if(o){let e=a+o*2;this.faces.push(e-2,e-1,e,e,e-1,e+1)}}}geometry(){let e=new F;return e.setAttribute(`position`,new D(this.p,3)),e.setAttribute(`uv`,new D(this.uv,2)),e.setAttribute(`exposure`,new D(this.tone,1)),e.setIndex(this.faces),e.computeVertexNormals(),e}};function lt(e){let t=new ct,n=ot(572+e*199);if(e===2){for(let e=0;e<14;e++)t.spray([0,-.045,0],2.399*e,.48+n()*.57,.26+n()*.67,.154+n()*.116,-.23,(n()-.5)*.8,2,.85+n()*.22);return t.geometry()}let r=e===0,i=[0,-.79,0],a=e=>[(r?.016:.057)*e,0+e,.12*Math.sin(.5*e)],o=i;for(let e=0;e<9;e++){let n=a(.45+e*(r?1.53:1.11));t.wood(o,n,e?.246-.026*(e-1):.409,.246-.026*e,13),o=n}for(let e=0;e<7;e++){let n=6.28*e/7;t.wood(a(.26),[.93*Math.cos(n),-.35,.93*Math.sin(n)],.136,.046,6)}let s=r?12:6;for(let e=0;e<s;e++){let i=e/(s-1),o=r?8:5;for(let c=0;c<o;c++){let l=c*6.283/o+2.4*e+n()*.48,u=a((r?4.23:4.1)+(r?8.07:4.48)*i+n()*.74),d=r?(3.17-2.6*i)*(.73+.38*n()):(2.8+1.48*n())*(1-.56*i**2),f=r?-.68+i*.96+n()*.42:1.21+n()*1.55,p=[u[0]+Math.cos(l)*d*.83,u[1]+f*.88,u[2]+Math.sin(l)*d*.83];(e<s-2||!r)&&t.wood(u,p,r?.036:.09,.009,5);let m=.68+.31*i+.18*n();if(r)t.spray(u,l,d*1.17,f,d*.51,.21,(n()-.5)*.87,0,m),t.spray(u,l+.044,d*1.06,f-.11,d*.42,.28,1.32,3,m*.87);else for(let e=0;e<6;e++){let e=l+(n()-.5)*3.6,r=.65+1.32*n(),i=.48+n()*.5,a=[U(u[0],p[0],i),U(u[1],p[1],i),U(u[2],p[2],i)];t.spray(a,e,1.36+n(),r,1.12,.11,n()*1.74-.87,1,m)}}}return t.geometry()}var ut=`
uniform float breeze;
attribute float exposure;
varying float light;
varying vec2 leaf;
varying vec3 wp,normalWorld,dye;
void main(){
 vec3 origin=instanceMatrix[3].xyz;
 vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
 float d=distance((modelMatrix*vec4(origin,1.)).xyz,cameraPosition);
 vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 float limit=size.y<.69?.029:.072;
 float fade=smoothstep(.71*limit,limit,d);
 p=mix(p,origin,fade);
 vec3 dir=mat3(instanceMatrix)*normal;
 normalWorld=normalize(dir);
 leaf=uv;
 float sway=sin(breeze*1.78+origin.x+position.y*.47)+.35*sin(breeze*3.7+p.x+p.z*2.2);
 p.xz+=vec2(.035,.012)*sway*max(0.,position.y)*.156;
 if(uv.x>0.)p.xz+=sway*vec2(.048,.025)*mod(uv.y,.5);
 light=exposure;
 dye=instanceColor;
 wp=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(p,1.));
}`,dt=`
${it}
${Je}
uniform sampler2D needles,rockMap;
varying float light;
varying vec2 leaf;
varying vec3 wp,normalWorld,dye;
void main(){
 vec3 delta=wp-cameraPosition;
 float dist=length(delta);
 vec3 N=normalize(normalWorld);
 vec3 base;
 float lit=max(0.,dot(N,sun));
 float translucency=0.;
 if(leaf.x>0.){
  vec4 tex=texture2D(needles,leaf,-.43);
  if(tex.a<mix(.43,.22,smoothstep(.006,.05,dist)))discard;
  float near=1.-smoothstep(.00145,.00315,dist);
  if(near>.0&&near>fract(sin(dot(floor(gl_FragCoord.xy),vec2(41.71,127.43)))*3957.26))discard;
  float gap=sin(wp.x*1863.+wp.z*996.)*.14+.84;
  base=dye*(.22+1.15*tex.r)*light*gap;
  lit=.22+.81*abs(dot(N,sun));
  translucency=.55*pow(max(0.,dot(normalize(delta),sun)),4.)*tex.r;
 }else{
  vec3 detail=texture2D(rockMap,leaf*vec2(1.72,.56)).rgb;
  float fissure=.82+.18*sin(leaf.x*74.+detail.g*18.);
  base=mix(vec3(.21,.156,.11),vec3(.51,.49,.397),smoothstep(.05,.53,detail.r))*light*fissure;
  if(dye.r>dye.g)base*=1.29;
 }
 float shade=shadeAtWorld(wp+sun*.000056);
 float exposure=(1.-.78*weather)*(.12+.88*shade);
 vec3 albedo=mix(base,vec3(.72,.81,.85),snow*max(0.,N.y*.57));
 vec3 rgb=skylit(albedo*vec3(.52,.636,.745))+(albedo*lit+vec3(.57,.32,.09)*translucency)*directTint()*exposure;
 rgb=rgb*(.72+.28*shade)+skylit(vec3(.022,.036,.042))+headlight(base,wp);
 float air=(1.-exp(-dist*(4.43+fogBank*12.+rain*4.)));
 gl_FragColor=vec4(mix(rgb,skyEdge(normalize(delta)),air),1.);
}`,ft=class{group=new z;atlas=st();material;batches;matrix=new A;color=new j;constructor(e){this.material=new l({uniforms:{...e,needles:{value:this.atlas}},vertexShader:ut,fragmentShader:dt,side:2}),this.batches=[0,1,2].map(e=>{let t=new B(lt(e),this.material,e===2?980:900);return t.instanceMatrix.setUsage(M),t.count=0,t.layers.enable(3),this.group.add(t),t})}begin(){for(let e of this.batches)e.count=0}add(e,t,n,r,i,a,o){let s=this.batches[e];if(s.count===s.instanceMatrix.count)return;let c=this.matrix.makeRotationY(a);c.scale(new k(i,i,i)).setPosition(t,n,r);let l=s.count++;s.setMatrixAt(l,c);let u=this.color;e===0?u.setRGB(.084+.112*o,.218+.152*o,.134+.058*o):e===1?u.setRGB(.25+.58*o,.334+.26*o,.121+.056*(1-o)):u.setRGB(.12+.35*o,.31+.23*o,.068+.094*o),s.setColorAt(l,u)}upload(){for(let e of this.batches)e.visible=e.count>0,e.count&&(e.instanceMatrix.needsUpdate=!0,e.instanceColor.needsUpdate=!0,e.computeBoundingSphere())}dispose(){for(let e of this.batches)e.geometry.dispose(),e.dispose();this.atlas.dispose(),this.material.dispose()}},pt={simulated:!0,source:`QINLING1 DEM`,lengthMeters:4501.85,vertices:[[1749,1396],[1749,1397],[1748,1397],[1748,1398],[1747,1399],[1746,1399],[1745,1400],[1745,1401],[1744,1402],[1744,1403],[1743,1404],[1743,1405],[1742,1406],[1742,1407],[1742,1408],[1741,1409],[1741,1410],[1740,1411],[1740,1412],[1740,1413],[1739,1414],[1739,1415],[1739,1416],[1738,1417],[1738,1418],[1738,1419],[1738,1420],[1737,1421],[1737,1422],[1737,1423],[1737,1424],[1737,1425],[1737,1426],[1737,1427],[1738,1427],[1738,1428],[1738,1429],[1738,1430],[1738,1431],[1739,1431],[1739,1432],[1739,1433],[1740,1433],[1740,1434],[1741,1434],[1741,1435],[1742,1435],[1742,1436],[1742,1437],[1741,1438],[1740,1438],[1740,1439],[1739,1439],[1738,1440],[1738,1441],[1737,1442],[1737,1443],[1737,1444],[1737,1445],[1737,1446],[1737,1447],[1737,1448],[1737,1449],[1737,1450],[1737,1451],[1737,1452],[1737,1453],[1737,1454],[1737,1455],[1737,1456],[1737,1457],[1737,1458],[1737,1459],[1737,1460],[1737,1461],[1737,1462],[1736,1463],[1735,1464],[1734,1465],[1733,1466],[1732,1466],[1731,1466],[1731,1467],[1730,1467],[1730,1468],[1729,1469],[1728,1469],[1727,1469],[1726,1469],[1726,1470],[1725,1470],[1725,1471],[1725,1472],[1725,1473],[1724,1474],[1724,1475],[1724,1476],[1724,1477],[1724,1478],[1723,1479],[1723,1480],[1722,1481],[1721,1482],[1720,1483],[1719,1484],[1719,1485],[1718,1486],[1717,1487],[1716,1488],[1715,1489],[1714,1490],[1713,1491],[1712,1492],[1711,1493],[1710,1494],[1709,1495],[1709,1496],[1709,1497],[1709,1498],[1709,1499],[1709,1500],[1709,1501],[1709,1502],[1710,1502],[1710,1503],[1710,1504],[1710,1505],[1710,1506],[1710,1507]]};function mt(e,t){let[n,r]=pt.vertices[t],{x:i,z:a}=e.fromRaster(n,r);return new k(i,e.height(i,a),a)}var ht=class{nodes;length=[0];bins=new Map;low;high;field;constructor(e){this.field=e,this.nodes=pt.vertices.map((t,n)=>mt(e,n)),this.low=Math.min(...this.nodes.map(e=>e.x))-.12,this.high=Math.max(...this.nodes.map(e=>e.x))+.12;for(let e=1;e<this.nodes.length;e++){let t=this.nodes[e-1],n=this.nodes[e];this.length.push(this.length[e-1]+Math.hypot(t.x-n.x,t.z-n.z)*1e3);let r=Math.floor(Math.min(t.z,n.z)*25),i=Math.floor(Math.max(t.z,n.z)*25);for(let t=r-3;t<=i+3;t++){let n=this.bins.get(t);n?n.push(e-1):this.bins.set(t,[e-1])}}}depth(e,t=this.near(e.x,e.z)){if(!t||t.distance>7)return 0;let{along:n,side:r,x:i,z:a}=t,o=this.width(n,r);return t.distance>=o?0:Math.max(0,this.section(n,t.distance/o,(e.y-this.field.height(i,a))*1e3))}taper(e){return H(Math.min(e,this.length.at(-1)-e)/35)}width(e,t){return gt(e,t)*(.25+.75*this.taper(e))}section(e,t,n){let r=(.495+.046*Math.sin(e*.17)+.032*Math.sin(e*.75))*this.taper(e),i=W(H((Math.abs(t)-.57)/.43));return U(H(r-n,.075,r+.04),-.08,i)}at(e){e=H(e,0,this.length.at(-1));let t=1;for(;this.length[t]<e;)t++;let n=this.length[t-1],r=this.length[t];return this.nodes[t-1].clone().lerp(this.nodes[t],(e-n)/(r-n))}near(e,t){if(e<this.low||e>this.high)return;let n=this.bins.get(Math.floor(t*25));if(!n)return;let r=.12**2,i=-1,a=0,o=0,s=0;for(let c of n){let n=this.nodes[c],l=this.nodes[c+1],u=l.x-n.x,d=l.z-n.z,f=H(((e-n.x)*u+(t-n.z)*d)/(u*u+d*d)),p=n.x+u*f,m=n.z+d*f,h=(e-p)**2+(t-m)**2;h<r&&(i=c,r=h,a=f,o=p,s=m)}if(i<0)return;let c=this.nodes[i],l=this.nodes[i+1];return{x:o,z:s,distance:Math.sqrt(r)*1e3,along:U(this.length[i],this.length[i+1],a),direction:Math.atan2(l.x-c.x,c.z-l.z),side:Math.sign((l.x-c.x)*(t-c.z)-(l.z-c.z)*(e-c.x))}}};function gt(e,t){return 4.56+.72*Math.sin(e*.083+t*2)+.51*Math.sin(.321*e+t)+.31*Math.sin(e*.807+t*3.78)}var _t=[{name:`鳌山草甸`,east:-340,south:-820,bearing:85,length:48,stone:.12,mist:.1},{name:`风口`,east:92,south:-256,bearing:262,length:49,stone:.25,mist:.45},{name:`云谷`,east:224,south:260,bearing:106,length:42,stone:.21,mist:.83},{name:`石海`,east:236,south:152,bearing:70,length:46,stone:.88,mist:.28},{name:`拔仙台`,east:-145,south:-10,bearing:190,length:45,stone:.68,mist:.04}],vt=[{name:`峡谷林下`,east:-17.4,south:18,bearing:151,length:23,stone:.23,mist:.34,node:67,drift:0},{name:`溪流石滩`,east:7.2,south:9,bearing:193,length:38,stone:.38,mist:.18,node:119,drift:-.23}],yt=[..._t,...vt];function bt(e){let t=vt.map(({node:t,east:n,south:r,bearing:i,length:a,drift:o})=>{let s=Math.sin(i*ue),c=Math.cos(i*ue),l=a*(s+c*o),u=a*(-c+s*o);return{x:e[t].x*1e3+n,z:e[t].z*1e3+r,dx:l,dz:u,length2:l*l+u*u}});return(e,n,r)=>{for(let i of t){let t=e*1e3-i.x,a=n*1e3-i.z;if(Math.abs(t)>50||Math.abs(a)>50)continue;let o=H((t*i.dx+a*i.dz)/i.length2);if((t-o*i.dx)**2+(a-o*i.dz)**2<(r+.67)**2||t*t+a*a<(r+1.3)**2)return!0}return!1}}var xt=1.65,St=class{index;get valley(){return this.index>=_t.length}get chapter(){return this.valley?3:this.index}place;center;field;x;z;heading;ledge;landing;constructor(e,t,n,r){this.index=e,this.field=n,this.place=yt[e];let{bearing:i,east:a,south:o}=this.place;this.ledge=!!r,this.landing=!!r?.landing;let s=this.valley?mt(n,vt[e-_t.length].node):t.at(t.scenes[e].t);this.center=r?new k(r.x,0,r.z):s.add(new k(a*.001,0,o*.001)),this.center.y=n.height(this.center.x,this.center.z),this.heading=r?.heading??i*ue,this.x=Math.sin(this.heading),this.z=-Math.cos(this.heading)}bend(e){if(this.valley)return vt[this.index-_t.length].drift*e;let t=this.index*2.1;return .74*Math.sin(e*.32+t)+1.24*Math.sin(e*.156-t)+.19*Math.sin(e*.69-t)}ground(e,t=this.bend(e)){let n=this.center.x+(this.x*e-this.z*t)*.001,r=this.center.z+(this.z*e+this.x*t)*.001;return new k(n,this.field.height(n,r),r)}grade(e){return(this.ground(e+1).y-this.ground(e-1).y)*500}},Ct=class{path;distance=0;velocity=0;steps=0;look=0;tilt=0;point;weight=0;third=!0;lamp=!1;range=5.25;facing;grade=0;edge=!1;travelled=0;ascent=0;strideLength=.71;get phase(){return this.cadence*Math.PI}get effort(){return this.weight}cadence=0;river;get immersion(){return H(((this.river?.depth(this.foot)??0)-.016)/.415)}constructor(e,t){this.river=t,this.path=e,this.facing=e.heading}stop(){this.velocity=0,this.weight=0,this.grade=0}get foot(){return this.point??this.path.ground(this.distance)}free(){return this.point||=this.path.ground(this.distance),this.point}wander(e,t,n,r=!1,i){let a=this.free(),o=this.path.field,s=H(e,0,.1),c=Math.hypot(t,n);if(!s)return!1;let l=this.path.heading+this.look,u=c?l+Math.atan2(n,t):this.facing,d=u-this.facing;this.facing+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-s*15));let f=Math.sin(u),p=-Math.cos(u),m=(o.height(a.x+75e-5*f,a.z+75e-5*p)-a.y)/75e-5;this.grade=U(this.grade,c?m:0,1-Math.exp(-s*7));let h=this.immersion,g=U(r?5.25:1.68,r?1.96:.98,h)/(1+Math.max(0,m)*1.55+Math.abs(m)*.68);this.velocity=U(this.velocity,c?g:0,1-Math.exp(-s*(c?10:16))),!c&&this.velocity<.022&&(this.velocity=0);let _=this.velocity*s/Math.hypot(1,m),v=Math.max(1,Math.ceil(_/.14)),y=f*_/v,b=p*_/v,x=a.x,S=a.y,C=a.z;this.edge=!1;for(let e=0;e<v&&_;e++){a.x+=y*.001,a.z+=b*.001,i?.slide(a,y,b);let e=H(a.x,o.x[0]+.002,o.x.at(-1)-.002),t=H(a.z,o.z[0]+.002,o.z.at(-1)-.002);this.edge=this.edge||e!==a.x||t!==a.z,a.set(e,o.height(e,t),t)}let w=Math.hypot(a.x-x,a.z-C,a.y-S)*1e3;this.travelled+=w,this.ascent+=Math.max(0,a.y-S)*1e3,this.weight=U(this.weight,Math.min(1,w/s),1-Math.exp(-s*15)),this.weight<.005&&(this.weight=0),this.strideLength=.735+.31*H((this.velocity-1.8)/3.3)-.24*H(Math.abs(m))-.128*h,this.cadence+=w/this.strideLength;let T=Math.floor(this.cadence+.5),E=T!==this.steps;return this.steps=T,E}tick(e,t,n=!1){let r=H(e,0,.08),i=this.path.grade(this.distance)*t,a=this.path.place.stone,o=(n?1.94:1.32)*(1-a*.21)*(1-.27*this.immersion)/(1+Math.max(0,i)*2.8+Math.abs(i)*.66);this.velocity=U(this.velocity,t*o,1-Math.exp(-r*(t?6:14))),!t&&Math.abs(this.velocity)<.016&&(this.velocity=0);let s=this.distance,c=(this.path.bend(s+.1)-this.path.bend(s-.1))*5;this.distance=H(s+this.velocity*r/Math.hypot(1,c,i),0,this.path.place.length);let l=Math.abs(this.distance-s)*Math.hypot(1,c,i);this.travelled+=l,this.ascent+=Math.max(0,i*(this.distance-s)*t),this.grade=i,this.facing=this.path.heading+Math.atan2(c,1),this.weight=this.velocity===0?0:U(this.weight,Math.min(1,l/Math.max(.001,r)),1-Math.exp(-r*12)),this.cadence+=l/(.715-.095*a-.22*Math.min(.45,Math.abs(i)));let u=Math.floor(this.cadence+.57),d=u!==this.steps;return this.steps=u,d}pose(e){let t=this.path,n=this.distance,r=this.cadence*Math.PI,i=e?0:this.weight,a=.026*i*Math.sin(r),o=this.point??t.ground(n,t.bend(n)+a),s=xt-i*(.023*Math.cos(2*r+.43*Math.PI)+.005*Math.cos(r)),c=o.clone();c.y+=s*.001;let l=t.heading+this.look+(e||this.point?0:.44*Math.atan2(t.bend(n+5)-t.bend(n-1),6)+.003*i*Math.sin(r));this.point&&(c.x+=a*.001*Math.cos(l),c.z+=a*.001*Math.sin(l));let u=this.point?0:(t.ground(n+5).y-t.ground(n-2).y)*1e3/7;return{position:c,yaw:l,pitch:H(-.142+this.tilt+Math.atan(u)*.62+.002*i*Math.sin(r*2),-1.46,1.28),roll:.004*i*Math.cos(r),foot:o,stride:this.weight*Math.sin(r)}}},wt=10,Tt=1e3,Et=384,Dt=(e,t)=>e*65536+t,Ot=(e,t,n)=>{let r=Math.imul(e,374761393)^Math.imul(t,668265263)^n;return r=Math.imul(r^r>>>13,1274126177),ot(r^r>>>16)},kt=class{bytes=new Uint8Array(Et*Et*4);center=new R;map=new w(this.bytes,Et,Et);constructor(){this.map.magFilter=i,this.map.minFilter=i}reset(e,t){this.center.set(e*.001,t*.001),this.bytes.fill(255),this.map.needsUpdate=!0}stamp(e,t,n,r,i){let a=(e-this.center.x)*4e3+Et*.5,o=(t-this.center.y)*4e3+Et*.5,s=4*n;if(a+s<0||o+s<0||a-s>Et||o-s>Et)return;let c=Math.min(Et,a+s),l=Math.min(Et,o+s),u=1/(s*s);for(let e=Math.max(0,Math.floor(o-s));e<l;e++)for(let t=Math.max(0,Math.floor(a-s));t<c;t++){let n=((t+.5-a)**2+(e+.5-o)**2)*u;if(n>=1)continue;let s=(e*Et+t)*4+r;this.bytes[s]=Math.min(this.bytes[s],255*(1-i*Math.min(1,(1-n)*1.37)))}}};function At(e,t,n,r){let i=Ot(t,n,2753),a=[],o=(t+.5)*.01,s=(n+.5)*.01;if(e.height(o,s)>3.191)return a;let c=H((3.142-e.height(o,s))*4.35),l=H(.39+.23*Math.sin(.34*t+.57*n)+.35*i());for(let o=0;o<5;o++){let o=(t+i())*.01,s=(n+i())*.01,u=e.height(o,s),d=r.near(o,s)?.distance??1/0,f=i()<.5?0:1,p=(.61+i()*.59)*(.73+.27*c),m=i()*6.283,h=i();i()>l*c||d<11+i()*5||Math.abs(e.height(o+.001,s)-u)>.00112||Math.abs(e.height(o,s+.001)-u)>.00112||a.push({kind:f,x:o,y:u,z:s,size:p,spin:m,tint:h})}return a}var jt=class{soil=new kt;pastures=new Ze;group=new z;forest;get leafMap(){return this.forest.atlas}meadow;river;onPath;stone;patches=new Map;cache=[];grassMaterial;tuft;invalidate(){this.col=1/0}col=1/0;row=1/0;site;powerSave=!1;constructor(e,t,n,r,i,a){this.meadow=e,this.river=t,this.onPath=bt(t.nodes),this.forest=new ft(e.uniforms),this.group.add(this.forest.group),this.stone=[0,1,2,3].map(e=>{let t=new B(i(e),n,e?3e3:16500);return t.instanceMatrix.setUsage(M),t.count=0,t.layers.enable(2),this.group.add(t),t}),this.tuft=a,this.grassMaterial=r,this.group.scale.setScalar(.001)}newGrass(){let e=this.tuft(674,8);for(let[t,n]of[[`root`,4],[`variation`,3]])e.setAttribute(t,new V(new Float32Array(n*830),n).setUsage(M));return new d(e,this.grassMaterial)}populate(e,t){let{i:n,j:r,rocks:i,plants:a}=e,o=Ot(n,r,7333),s=t.field,l=t.center,u=H((3.1-s.height((n+.5)*.01,(r+.5)*.01))*3.6),d=()=>[(n+o())*.01,(r+o())*.01],f=(e,n)=>{let r=(e-l.x)*Tt,i=(n-l.z)*Tt,a=r*t.x+i*t.z,o=-r*t.z+i*t.x;return t.valley?1:H(Math.max(Math.abs(o)-20,-a-19,a-65)/6)},p=t.valley?.36:t.place.stone,m=(this.river.near((n+.5)*.01,(r+.5)*.01)?.distance??1/0)<21,h=new c;for(let e=0;e<(m?445:85+95*p);e++){let[t,n]=d(),r=f(t,n);if(o()>=r)continue;let a=(m?this.river.near(t,n):void 0)?.distance??1/0,c=a<9;if(m&&!c&&e>120||a<2.72&&o()<.89)continue;let u=c?.046+.44*o()**3:.045+.32*o()**3;(e<4+4*p||c&&e%29==1)&&(u=(.35+1.13*o()**1.6)*(c?.82:.67+p*.8));let g=s.height(t,n),_=(.48+o()*.72)*u;h.position.set((t-l.x)*1e3,(g-l.y)*1e3+_*(o()*.23+.03),(n-l.z)*1e3),h.scale.set(u,_,u*(.67+o()*.48)),h.rotation.set((o()-.5)*.67,o()*6.28,(o()-.5)*.56),h.updateMatrix();let v=_>.56&&u>.33?{x:t,z:n,r:.7*u,base:g-.001*_,top:g+86e-5*_}:void 0,y=u<.23?0:1+Math.floor(o()*3),b=(.79+.47*o())*(a<4.7?.73:1);_>.11&&(this.onPath(t,n,u*1.16)||this.pastures.occupied(t,n,u*1.1))||i.push({kind:y,matrix:h.matrix.clone(),r:u,size:_,tint:b,obstacle:v})}if(u>.14)for(let e=0;e<31;e++){let[e,t]=d();o()>u||f(e,t)<.5||m&&(this.river.near(e,t)?.distance??1/0)<6||a.push({kind:2,x:e,y:s.height(e,t),z:t,size:.27+o()*.51,tint:o(),spin:o()*6.28})}let g=this.cache.pop()??this.newGrass(),_=g.geometry,v=_.getAttribute(`root`),b=_.getAttribute(`variation`),x=0;for(let e=0;e<820*(1-.67*p);e++){let[e,t]=d(),n=(e-l.x)*1e3,r=(t-l.z)*1e3;if(o()>=f(e,t))continue;let i=m?this.river.near(e,t):void 0;if(i&&i.distance<gt(i.along,i.side)+.83+3.13*o())continue;let a=Math.sin(381*e+845*t)*Math.sin(696*e-147*t)+.48*Math.sin(2534*t+485*e);if(a<-.37&&o()<.54)continue;let c=(.156+.45*o()+.07*a)*(1-.36*u);v.setXYZW(x,n,(s.height(e,t)-l.y)*1e3,r,c),b.setXYZ(x++,o()*6.283,H(.16+.8*o()+.33*a-.51*u),.7+o()*.47)}if(!x){this.cache.push(g);return}v.needsUpdate=b.needsUpdate=!0,_.instanceCount=x;let S=new O().makeEmpty(),C=new k;for(let e=0;e<x;e++)S.expandByPoint(C.fromBufferAttribute(v,e));_.boundingSphere=S.expandByScalar(2).getBoundingSphere(new y),e.grass=g,this.group.add(g)}rebuild(e,t,n){let r=e.center,i=this.soil,a=this.meadow.obstacles;i.reset(t,n),a.clear();for(let e of this.meadow.fixed)a.add(e);this.forest.begin();for(let e of this.stone)e.count=0;let o=new j,s=Array.from(this.patches.values()).sort((e,t)=>e.i-t.i||e.j-t.j);for(let e of s)for(let{kind:o,x:s,y:c,z:l,size:u,spin:d,tint:f}of e.plants){let e=Math.hypot(s*1e3-t,l*1e3-n);if(!(o===2&&e>38||e>85)){if(o<2){if(this.onPath(s,l,u*.64)||this.pastures.occupied(s,l,u*.54)||Math.hypot(s-r.x,l-r.z)<.0035||!a.place({x:s,z:l,r:u*.268,base:c-6e-4,top:c+.011*u}))continue;i.stamp(s,l,1.21*u,1,.72),i.stamp(s,l,4.7*u,1,.35),i.stamp(s-.003*u,l-.002*u,3.68*u,0,.88),i.stamp(s,l,4.06*u,0,.67)}else i.stamp(s,l,.69*u,1,.44);this.forest.add(o,(s-r.x)*1e3,(c-r.y)*1e3,(l-r.z)*1e3,u,d,f)}}for(let e of s)for(let{kind:s,matrix:c,tint:l,obstacle:u,r:d,size:f}of e.rocks){let e=this.stone[s],p=c.elements,m=r.x+.001*p[12],h=r.z+.001*p[14],g=m*1e3-t,_=h*1e3-n,v=s?55:34;g*g+_*_>v*v||e.count===e.instanceMatrix.count||(!u||a.place(u))&&(e.setMatrixAt(e.count,c),e.setColorAt(e.count++,o.setScalar(l)),d>.13&&(f>.09&&(this.river.near(m,h)?.distance??1/0)<7&&i.stamp(m,h,d*1.24+.18,3,Math.min(.92,.24+f)),i.stamp(m,h,d*1.32,1,.76),i.stamp(m-f*58e-5,h-f*54e-5,d*1.12,0,.84)))}for(let e of this.stone)e.visible=e.count>0,e.count&&(e.instanceMatrix.needsUpdate=!0,e.instanceColor.needsUpdate=!0,e.computeBoundingSphere());let c=this.river.nodes;for(let e=1;e<c.length;e++){let r=c[e-1],a=c[e];if(!(Math.abs(r.x*1e3-t)>104||Math.abs(r.z*1e3-n)>104))for(let t=0;t<32;t++){let n=t/32;i.stamp(r.x+(a.x-r.x)*n,r.z+(a.z-r.z)*n,.85*gt(this.river.length[e-1]+32*n,1)+5.6,2,1)}}this.forest.upload()}show(e,t,n){this.group.visible=!0;let r=Math.floor(t.x*1e3/wt),i=Math.floor(t.z*1e3/wt),a=n?6:8;if(this.site!==e||this.col!==r||this.row!==i||this.powerSave!==n){this.pastures.update(e,t,this.river);for(let[t,n]of this.patches){let o=Math.max(Math.abs(n.i-r),Math.abs(n.j-i));this.site===e&&o<=a&&!(o>5&&(n.grass||n.rocks.length))||(n.grass&&(this.group.remove(n.grass),this.cache.push(n.grass)),this.patches.delete(t))}this.col=r,this.row=i,this.site=e,this.powerSave=n,this.group.position.copy(e.center);for(let t=r-a;t<=r+a;t++)for(let n=i-a;n<=i+a;n++){let a=Dt(t,n),o=Math.max(Math.abs(t-r),Math.abs(n-i)),s=this.patches.get(a);s||(s={i:t,j:n,plants:At(e.field,t,n,this.river),rocks:[]},this.patches.set(a,s)),o<=5&&!s.grass&&!s.rocks.length&&this.populate(s,e)}this.rebuild(e,(r+.5)*10,(i+.5)*10)}let o=t.clone().sub(e.center).multiplyScalar(1e3);for(let e of this.patches.values())e.grass&&(e.grass.visible=e.grass.geometry.boundingSphere.distanceToPoint(o)<(n?21:39))}dispose(){this.soil.map.dispose(),this.forest.dispose();for(let e of this.stone)e.geometry.dispose(),e.dispose();for(let e of this.patches.values())e.grass?.geometry.dispose();for(let e of this.cache)e.geometry.dispose()}},Mt=new URL(`lichen_rock_diff_1k-QwV74UfU.jpg`,import.meta.url).href,Nt=new URL(`lichen_rock_nor_gl_1k-DihjWPgw.jpg`,import.meta.url).href,Pt=new URL(`stony_dirt_path_diff_1k-tyf4rQ6l.jpg`,import.meta.url).href,Ft=new URL(`stony_dirt_path_nor_gl_1k-wbNh-9KK.jpg`,import.meta.url).href,It=new URL(`rocky_terrain_diff_1k-DPR4hgme.jpg`,import.meta.url).href;async function Lt(){let t=new e,n=await Promise.all([Mt,Nt,Pt,Ft,It].map(e=>t.loadAsync(e)));for(let e of n)e.wrapS=e.wrapT=s,e.anisotropy=4;return n}function Rt(e){let t=e;return()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296)}function zt(){let e=Rt(8213),t=new Uint8Array(16384);for(let n=0;n<t.length;n++)t[n]=e()*255;let n=new w(t,128,128,v);return n.wrapS=n.wrapT=s,n.magFilter=i,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}function Bt(){let e=Rt(19371),t=1024,n=new Uint8Array(t*t).fill(55);for(let r=0;r<11500;r++){let r=e()*t,i=e()*t,a=3+e()*5.6,o=.56+.44*e();for(let s=Math.floor(i-a);s<=i+a;s++)for(let c=Math.floor(r-a);c<=r+a;c++){let l=(c-r)/a,u=(s-i)/a,d=l*l+u*u;if(d>.76+.24*e())continue;let f=(1-d)*.56+Math.max(0,l+u)*.29+.18*e();n[(s&1023)*t+(c&1023)]=Math.min(255,33+305*o*f)}}let r=new w(n,t,t,v);return r.wrapS=r.wrapT=s,r.magFilter=i,r.minFilter=p,r.generateMipmaps=!0,r.needsUpdate=!0,r}var Vt=768,Ht=Vt*2,Ut=Vt/48,Wt=class{data=new Uint8Array(Vt*Ht*4);map=new w(this.data,Vt,Ht);constructor(){this.map.generateMipmaps=!0,this.map.magFilter=i,this.map.minFilter=p}clear(e){this.data.fill(255);for(let t=0;t<Ht;t++){let n=(t+.5)/Ut-24,r=e.bend(n),i=.52+.085*Math.sin(n*1.7)+.076*Math.sin(n*.52);for(let n=0;n<Vt;n++){let a=Math.abs((n+.5)/Ut-24-r);this.data[(t*Vt+n)*4+2]=e.ledge||e.valley?0:255*H(.49+(i-a)*1.36)}}this.map.needsUpdate=!0}stamp(e,t,n,r,i,a,o){if(n<.026)return;let s=(e+24)*Ut,c=(t+24)*Ut,l=r*Ut,u=i*Ut,d=n*Ut,f=Math.max(0,Math.floor(s+Math.min(0,l)-d)),p=Math.min(Vt,Math.ceil(s+Math.max(0,l)+d)),m=Math.max(0,Math.floor(c+Math.min(0,u)-d)),h=Math.min(Ht,Math.ceil(c+Math.max(0,u)+d)),g=1/(l*l+u*u+1e-4);for(let e=m;e<h;e++)for(let t=f;t<p;t++){let n=t+.5-s,r=e+.5-c,i=H((n*l+r*u)*g),f=((n-l*i)**2+(r-u*i)**2)/(d*d*(1-.42*i));if(f>=1)continue;let p=(e*Vt+t)*4+o;this.data[p]=Math.min(this.data[p],255*(1-a*H((1-f)*1.9)))}}},Gt=`
uniform sampler2D occlusion;
uniform vec2 forward,origin;
uniform vec2 soilCenter;
uniform sampler2D soilMap;
uniform bool suit;
uniform float weather;
uniform float rain,snow;
${rt}
${Je}
vec2 shadeAt(vec2 p){
 vec2 plane=vec2(dot(p,vec2(-forward.y,forward.x)),dot(p,forward));
 vec2 uv=plane/vec2(48.,96.)+vec2(.5,.25);
 vec2 vis=texture2D(occlusion,uv).rg;
 vec2 base=mix(vec2(1.),vis,smoothstep(.0,.09,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))));
 if(suit)return base;
 vec2 st=(origin+p*.001-soilCenter)/.096;
 vec2 local=texture2D(soilMap,st+.5).rg;
 return base*mix(local,vec2(1.),smoothstep(.38,.5,max(abs(st.x),abs(st.y))));
}`,Kt=`
varying vec3 p;
varying vec3 norm,worldRock;
varying float distanceToEye;
varying vec2 info;
uniform float nearDetail;
void main(){
 mat3 n=mat3(instanceMatrix);
 vec3 scaled=normal/vec3(dot(n[0],n[0]),dot(n[1],n[1]),dot(n[2],n[2]));
 norm=normalize(n*scaled);
 p=(instanceMatrix*vec4(position*nearDetail,1.)).xyz;
 worldRock=(modelMatrix*vec4(p,1.)).xyz;
 distanceToEye=length(worldRock-cameraPosition);
 info=vec2(instanceColor.r,(p.y-instanceMatrix[3].y)/length(n[1]));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,qt=`
varying vec3 p;
varying float distanceToEye;
varying vec3 norm,worldRock;
varying vec2 info;
uniform sampler2D rockMap;
uniform sampler2D rockNormal;
${Gt}
void main(){
 vec3 n=normalize(norm),w=pow(abs(n),vec3(5.));
 w/=w.x+w.y+w.z;
 vec3 uv=p*.59;
 vec2 a=uv.zy,b=uv.xz,c=uv.xy;
 vec3 surface=texture2D(rockMap,a).rgb*w.x+texture2D(rockMap,b).rgb*w.y+texture2D(rockMap,c).rgb*w.z;
 vec2 sx=texture2D(rockNormal,a).xy-.5,sy=texture2D(rockNormal,b).xy-.5,sz=texture2D(rockNormal,c).xy-.5;
 vec3 detail=vec3(0.,sx.y,sx.x)*w.x+vec3(sy.x,0.,sy.y)*w.y+vec3(sz,0.)*w.z;
 vec2 vis=shadeAt(p.xz);
 float h=smoothstep(-.12,.66,info.y);
 float direct=max(0.,dot(normalize(n+detail*1.8),sun));
 float lit=mix(vis.x,1.,h);
 float shadow=shadeAtWorld(worldRock+n*.000052);
 float exposure=(.62+.28*n.y)*(.60+.40*h)*mix(vis.y,1.,h);
 vec3 skylight=vec3(.68,.78,.95)*exposure;
 vec3 sunlight=vec3(1.32,1.06,.72)*directTint()*sqrt(direct)*(.48+.52*lit)*(1.-weather*.84);
 surface=mix(surface,vec3(dot(surface,vec3(.30,.58,.12))),.56);
 vec3 color=(surface*1.26-.035)*info.x*(sunlight*shadow+skylight*(.74+.26*shadow));
 color+=vec3(.053,.073,.092);
 color*=1.-.21*rain;
 // 朝上的岩面更容易挂雪。保留苔斑与法线纹理，让雪沿粗糙岩缝断开，避免整片三角面同色。
 float grain=surface.g-.39;
 float frost=smoothstep(.35,1.02,n.y+grain*.96+dot(detail,sun)*.61-.16*(1.-h));
 vec3 ice=vec3(.728,.797,.867)*(.67+.18*lit+.18*direct+.17*grain);
 color=mix(color,ice,snow*frost*.92);
 gl_FragColor=vec4(groundLight(color,distanceToEye)+headlight(surface,worldRock),1.);
}`,Jt=`
attribute vec4 root;
attribute vec3 variation;
attribute vec2 pigment;
uniform float breeze;
uniform float stony;
uniform float reach;
uniform float nearDetail;
varying vec3 color;
${Gt}
void main(){
 float c=cos(variation.x),s=sin(variation.x);
 float range=length((modelMatrix*vec4(root.xyz,1.)).xyz-cameraPosition)*1000.;
 float size=nearDetail*smoothstep(.55,1.62,range)*(1.-smoothstep(.70*reach,reach,range));
 vec3 p=position*root.w*size;
 p.xz=mat2(c,s,-s,c)*p.xz;
 float exposure=clamp(position.y,0.,1.);
 float gust=sin(breeze*1.55+root.x*.87+root.z*.42)+.45*sin(breeze*3.8+root.z*1.1+root.x);
 p.xz-=vec2(.17,.082)*position.y*position.y*root.w*size*(.65+gust*.62);
 p+=root.xyz;
 vec2 light=shadeAt(root.xz);
 float amber=clamp(variation.y+.27*pigment.y,0.,1.);
 vec3 dark=mix(vec3(.095,.119,.056),vec3(.25,.145,.052),amber);
 vec3 top=mix(vec3(.52,.54,.22),vec3(1.,.764,.416),amber);
 vec3 leaf=mix(dark,top,pow(exposure,.78));
 vec3 worldGrass=(modelMatrix*vec4(p,1.)).xyz;
 float shadow=shadeAtWorld(worldGrass);
 float lit=light.x*shadow*(1.-weather*.65)*solar.y;
 vec3 warm=mix(vec3(.65,.77,.89),vec3(1.23,1.08,.87),lit);
 float shine=max(0.,dot(normalize((modelMatrix*vec4(p,1.)).xyz-cameraPosition),sun));
 color=leaf*warm*(.78+.27*pigment.x)*variation.z*mix(light.y,1.,exposure);
 color+=vec3(.36,.235,.11)*pow(shine,6.)*exposure*lit;
 color*=vec3(1.)-rain*vec3(.17,.09,.045);
 color=mix(color,vec3(.7,.76,.83)*(.73+.32*variation.z),snow*(.24+.66*exposure));
 color=groundLight(color*(.71+.29*shadow),length(worldGrass-cameraPosition))+headlight(leaf,worldGrass);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,Yt=`
varying vec3 color;
void main(){ gl_FragColor=vec4(color,1.); }`;function Xt(e,t){let n=Rt(e),r=[],i=[],a=[],o=(e,t,n,a,o)=>{r.push(e,t,n),i.push(a,o)};for(let e=0;e<t;e++){let i=n()*Math.PI*2,s=Math.cos(i),c=Math.sin(i),l=n()*.24,u=e===0&&t>5,d=u?1.06+n()*.21:.38+n()*.63,f=u?.009:.012+n()*.023,p=u?.14:.19+n()*.63,m=r.length/3,h=n(),g=n()-.35;for(let[e,t]of[[0,f],[.53,f*.84],[1,7e-4]]){let n=l+p*e*e;for(let r of[-1,1])o(s*n+c*r*t,d*e-.09,c*n-s*r*t,h,g)}for(let e=0;e<4;e++)a.push(m+e,m+e+1,m+e+2);if(u){let e=r.length/3,t=l+p;for(let[e,n]of[[.8,.006],[.92,.017],[1.07,.001]]){let r=e*e*t;for(let t of[-1,1])o(s*r+c*t*n,d*e-.09,c*r-s*t*n,h+.5,1)}for(let t=0;t<4;t++)a.push(e+t,e+t+1,e+t+2)}}let s=new h;return s.setAttribute(`position`,new D(r,3)),s.setAttribute(`pigment`,new D(i,2)),s.setIndex(a),s}function Zt(e){let t=new S(1,e===0?0:1),n=t.attributes.position,r=Rt(874+e),i=.41+r()*.32,a=r()*.62-.31;for(let t=0;t<n.count;t++){let r=n.getX(t),o=n.getY(t),s=n.getZ(t),c=Math.sin(7*r+9*s+e)*.078;r=Math.max(-.78+o*.07-s*.3,Math.min(r,.72+o*.18+s*.11)),s=Math.min(.71-.12*o+a*r,Math.max(s,-.81+r*.2)),o=Math.min(o,i+a*s+r*.14),n.setXYZ(t,r+c*.6,o+c,s-.12*o)}return t.computeVertexNormals(),t}var Qt=class{group=new z;obstacles=new Ke;fixed=[];cover;shade=new Wt;clouds=zt();uniforms;rock;grass;path;grassCells=[];textures;constructor(e,t,n,r){this.textures=e;let[i,a,o,s,c]=e;this.uniforms={...t,...r.uniforms,rockMap:{value:i},rockNormal:{value:a},earthMap:{value:o},earthNormal:{value:s},heathMap:{value:c},occlusion:{value:this.shade.map},origin:{value:new R},forward:{value:new R},soilCenter:{value:new R},soilMap:{value:null},feet:{value:new k},heading:{value:new R},stride:{value:0},reach:{value:34},skyPattern:{value:this.clouds},breeze:{value:0},stony:{value:0},weather:{value:0},walking:{value:!0},rain:{value:0},snow:{value:0},fogBank:{value:0},herdShadow:{value:Array.from({length:3},()=>new x)},suit:{value:!1},nearDetail:{value:1},forestMap:{value:Bt()}},this.rock=new l({uniforms:this.uniforms,vertexShader:Kt,fragmentShader:qt}),this.grass=new l({uniforms:this.uniforms,vertexShader:Jt,fragmentShader:Yt,side:2}),this.group.scale.setScalar(.001),this.cover=new jt(this,n,this.rock,this.grass,Zt,Xt),this.uniforms.soilCenter.value=this.cover.soil.center,this.uniforms.soilMap.value=this.cover.soil.map}show(e,t,n,r,i=1){if(this.uniforms.breeze.value=t,this.uniforms.suit.value=e.ledge,this.uniforms.nearDetail.value=i,this.group.visible=this.uniforms.walking.value=!0,this.uniforms.stony.value=e.place.stone,e.ledge&&(this.cover.group.visible=!1),e.ledge&&n.distanceToSquared(e.center)>.012){this.group.visible=!1,this.uniforms.nearDetail.value=0;return}this.path!==e&&this.prepare(e),e.ledge||this.cover.show(e,n,r);let a=this.uniforms.reach.value=r?17:33,o=n.clone().sub(e.center).multiplyScalar(1e3);for(let e of this.grassCells)e.visible=e.geometry.boundingSphere.distanceToPoint(o)<a}blocksSun(e,t){if(!this.group.visible)return!1;let n=t.clone();n.y-=.006;let r=new _(e,n.normalize(),0,.105);return this.group.children.some(e=>e instanceof B&&r.intersectObject(e,!1).length>0)}prepare(e){this.clear(),this.path=e,this.group.position.copy(e.center),this.uniforms.forward.value.set(e.x,e.z),this.uniforms.origin.value.set(e.center.x,e.center.z),this.obstacles.clear(),this.fixed.length=0,this.cover.invalidate(),this.shade.clear(e),e.valley||this.populate(e)}populate(e){let t=Rt(65979+e.index),n=e.place.stone,r=Array.from({length:5},()=>[]),i=new c,a=(t,n)=>e.ground(t,n).sub(e.center).multiplyScalar(1e3),o=-e.z*.695+e.x*.719,s=e.x*.695+e.z*.719,l=(n,c,l,u)=>{if(e.landing&&l>.27)return;let d=e.ledge?Math.hypot(c,n):Math.abs(c-e.bend(n));if(l>.095&&d<.48+l*1.65)return;let f=l*u;i.position.copy(a(n,c)),i.position.y+=f*(.02+t()*.24),i.rotation.set((t()-.5)*.56,t()*6,(t()-.5)*.6),i.scale.set(l,f,l*(.52+t()*.56)),i.updateMatrix();let p=l<.22?0:1+Math.floor(t()*4);if(!(f>.14&&Qe(e,n,c,l))){if(!e.ledge&&f>.56&&l>.33){let{x:t,y:n,z:r}=i.position,a={x:e.center.x+.001*t,z:e.center.z+.001*r,r:l*.71,base:e.center.y+.001*(n-f),top:e.center.y+.001*(n+.72*f)};if(!this.obstacles.place(a))return;this.fixed.push(a)}r[p].push(i.matrix.clone()),l>.027&&(this.shade.stamp(c,n,l*1.37+.018,0,0,.64,1),this.shade.stamp(c,n,l*.91,-o*f*2.08,-s*f*2.08,.84,0))}};for(let e=0;e<170+n*500;e++){let e=t()*98-24,r=(t()-.5)*56,i=(.21+1.42*t()**2)*(.67+n*.69);l(e,r,i,.6+t()*.98);for(let n=0;n<7;n++)l(e+(t()-.5)*i*3.7,r+(t()-.5)*i*4.2,i*(.14+.6*t()),.4+t())}for(let r=0;r<2700+n*3400;r++){let r=t()*72-12;l(r,e.bend(r)+(t()-.5)*12,(.023+.33*t()**3)*(.69+.67*n),.46+t()*.65)}for(let n=0;n<3200;n++){let n=t()*64-8;l(n,e.bend(n)+(t()-.5)*2,.009+.052*t()**3,.33+t()*.6)}for(let[e,n]of r.entries()){let r=new B(Zt(e),this.rock,n.length),i=new j;n.forEach((e,n)=>{r.setMatrixAt(n,e),r.setColorAt(n,i.setScalar(.65+.61*t()))}),r.layers.enable(2),this.group.add(r)}for(let r=-3;r<=8;r++)for(let i=-4;i<4;i++){let c=[],l=[],u=i<0?-i-1:i,f=(1-n*.87)*[1850,478,275,175][u];for(let n=0;n<f;n++){let n=(r+t())*8,u=(i+t())*8;if((e.ledge?Math.hypot(u,n):Math.abs(u-e.bend(n)))<.32+.09*Math.sin(n*1.7)+t()*.32)continue;let d=Math.sin(.83*n+u*.66)*Math.cos(u*.75-n*.29)+.55*Math.sin(n*2.7-u);if(d<-.45&&t()<.65)continue;let f=a(n,u),p=(.145+.31*t()+.093*d)*(.9+.043*Math.abs(u))*(e.index===2?1.34:1),m=H(.39+d*.25+.33*Math.sin(u*.34+n*.49)+t()*.36-(e.index===2?.4:0));c.push(f.x,f.y,f.z,p),l.push(t()*6.28,m,.71+.42*t()),this.shade.stamp(u,n,p*.61,0,0,.33,1),this.shade.stamp(u,n,p*.38,-o*p*1.47,-s*p*1.47,.48,0)}let p=Xt(r*13+i+172,[11,7,5,4][u]);p.setAttribute(`root`,new V(new Float32Array(c),4)),p.setAttribute(`variation`,new V(new Float32Array(l),3)),p.instanceCount=c.length/4,p.boundingSphere=new O().setFromBufferAttribute(p.getAttribute(`root`)).expandByScalar(2).getBoundingSphere(new y);let m=new d(p,this.grass);this.grassCells.push(m),this.group.add(m)}}hide(){this.cover.group.visible=this.group.visible=this.uniforms.walking.value=!1}clear(){for(let e of this.group.children)e instanceof d&&e.geometry.dispose(),e instanceof B&&e.dispose();this.group.clear(),this.grassCells.length=0}dispose(){this.clear(),this.cover.dispose(),this.rock.dispose(),this.grass.dispose(),this.shade.map.dispose(),this.clouds.dispose(),this.uniforms.forestMap.value.dispose(),this.textures.forEach(e=>e.dispose())}},$t=[{place:0,title:`日出草甸`,from:6.06,to:7.35,sky:`clear`},{place:1,title:`风过山脊`,from:8.1,to:9.45,sky:`cloud`},{place:2,title:`云隙`,from:10.05,to:11.36,sky:`mist`},{place:5,title:`林间午光`,from:11.9,to:13.52,sky:`clear`},{place:6,title:`溪石听水`,from:14.2,to:15.7,sky:`clear`},{place:3,title:`石海落日`,from:17.18,to:18.12,sky:`clear`},{place:4,title:`星河之下`,from:18.78,to:22.36,sky:`clear`}],en=class{from;to;direction;height;duration;valley;progress=0;constructor(e,t,n,r){this.from=t.clone(),this.to=n.clone();let i=n.x-t.x,a=n.z-t.z;this.direction=Math.atan2(i,-a);let o=Math.hypot(i,a),s=r?.near(t.x,t.z),c=r?.near(n.x,n.z);if(r&&s&&c&&c.along-s.along>500&&Math.max(s.distance,c.distance)<26){this.valley={stream:r,start:s.along,end:c.along},this.duration=9,this.height=.062;return}this.duration=H(3.2+o*.31,4,7.5);let l=.55+o*.093,u=Math.ceil(o/.025);for(let r=1;r<u;r++){let o=r/u,s=e.height(t.x+i*o,t.z+a*o);l=Math.max(l,(s-U(t.y,n.y,o))/Math.sin(Math.PI*o)+.12)}this.height=Math.min(l,3.5)}camera(e){let t=W(this.progress),n=this.from.clone().lerp(this.to,t);if(this.valley){let{stream:r,start:i,end:a}=this.valley,o=U(i,a,t),s=Math.sin(Math.PI*t),c=e=>{let t=r.at(e).multiplyScalar(4);for(let n of[-1,1])t.addScaledVector(r.at(e+n*46),2).add(r.at(e+n*94));return t.multiplyScalar(.1)},l=c(o);n.lerp(l,W(H(s*3.1))),n.y=Math.max(l.y+this.height*s,e.height(n.x,n.z))+.032;let u=c(o+128),d=c(o-74);return{p:n,yaw:Math.atan2(u.x-d.x,d.z-u.z),pitch:-.342-.18*s-.07*t}}return n.y=Math.max(e.height(n.x,n.z),n.y+Math.sin(Math.PI*t)*this.height)+.025,{p:n,yaw:this.direction,pitch:-.224-.25*Math.sin(Math.PI*t)-.31*t*t}}},tn=class{index=0;paused=!1;complete=!1;walked=0;ascent=0;crossing;get chapter(){return $t[this.index]}get next(){return $t[this.index+1]}hour(e){return this.crossing&&this.next?U(this.chapter.to,this.next.from,W(this.crossing.progress)):U(this.chapter.from,this.chapter.to,H(e))}};function nn(e,t,n,r,i,a,o,s,c,l){let u,d,f=!0,p=-1,m=K(`chapter-title`),h=K(`journey-bar`),g=K(`passage`),_=K(`chapter-toggle`),v=K(`chapter-skip`),y=K(`chapter-progress`),b=matchMedia(`(prefers-reduced-motion: reduce)`);function x(){let e=u?.crossing;document.body.classList.toggle(`guided`,!!u),document.body.classList.toggle(`crossing`,!!e),h.hidden=!u,u&&(_.textContent=u.complete?`再走一次`:u.paused?`继续`:`暂停`,v.textContent=e?`跳过飞越`:u.next?`下一幕`:`抵达终点`,v.hidden=u.complete,m.textContent=u.complete?`一昼夜 · 拔仙台`:e?`飞越至 `+yt[u.next.place].name:String(u.index+1).padStart(2,`0`)+` / 07　`+u.chapter.title,p=-1,s())}function S(){if(!u)return;u.crossing&&!b.matches&&K(`dissolve`).animate([{opacity:.89},{opacity:0}],{duration:520,easing:`ease-out`}),f=!0,u.crossing=void 0;let e=u.chapter;n.choose(e.sky,!0),n.day.seek(e.from),i(e.place),x()}function C(){a(),o(),d??={flow:n.day.flowing,setting:n.mode},u=new tn,S(),c(`按空格暂停旅程，WASD 随时接管`)}function w(){u&&u.next&&(u.walked+=r().travelled,u.ascent+=r().ascent,u.index++,S())}function T(i=!1){if(!u)return;if(!u.next){let e=r();e.distance=e.path.place.length,e.stop(),n.day.seek(u.chapter.to),u.complete=!0,u.paused=!0,document.body.classList.remove(`quiet`),f&&!b.matches&&(e.look=Math.PI-.52-e.path.heading,e.tilt=.425),y.style.transform=`scaleX(1)`,x(),c(`已到拔仙台，可按 G 拍照或打开相册`);return}if(b.matches||i||u.crossing){w();return}let a=new St(u.next.place,t,e);K(`dissolve`).animate([{opacity:.85},{opacity:0}],{duration:460,easing:`ease-out`}),u.crossing=new en(e,r().foot,a.ground(0),l),x()}function E(){if(!u)return;u.crossing&&w();let e=r(),t=e.pose(!0);e.free(),e.stop(),e.look=t.yaw-e.path.heading,e.tilt=t.pitch+.142,e.travelled+=u.walked,e.ascent+=u.ascent,u=void 0,d&&=(n.choose(d.setting,b.matches),n.day.setFlow(d.flow&&!b.matches),void 0),x(),s()}function D(e){u&&!u.complete&&(u.paused=e,x())}function O(){!u||u.complete?C():D(!u.paused)}g.onclick=C,v.onclick=()=>T(!0),_.onclick=O,K(`chapter-exit`).onclick=E,K(`nature-menu`).addEventListener(`click`,e=>{e.target.closest(`#day-seek,#time-run,[data-time],[data-sky]`)&&E()},!0),K(`day-seek`).addEventListener(`input`,E,!0);function k(e,t){if(!u)return!1;let i=r(),a=!1,o=1;if(u.crossing){let t=u.crossing;if(u.paused||(t.progress=H(t.progress+H(e,0,.1)/t.duration)),t.progress>=1)return w(),!1}else{if(u.paused||(a=i.tick(e,1,t)),o=i.distance/i.path.place.length,f&&!b.matches){let e=u.chapter.place===3,t=u.chapter.place===4;if(e||t){let e=Ne(t?`stars`:`dusk`,u.hour(o)).yaw-i.path.heading,n=W(H((o-.13)/.53));i.look=Math.atan2(Math.sin(e),Math.cos(e))*n-(t?.44*n:0),i.tilt=U(0,t?.425:.156,n)}}if(!u.paused&&o===1)return T(),a}n.day.seek(u.hour(o));let s=Math.floor(1e3*(u.index+o)/$t.length);return p!==s&&(y.style.transform=`scaleX(`+s/1e3+`)`,p=s),a}return{get state(){return u},suspend:D,toggle:O,release:E,tick:k,takeCamera(){f=!1},begin:C}}var rn=class{context;noise;bus;breeze;shower;rain=0;gust=1;rush;brook;wind=!0;strength=.35;muted=!1;visible=!0;setup(){let e=new AudioContext;this.context=e;let t=this.bus=e.createGain();t.gain.value=0,t.connect(e.destination);let n=this.noise=e.createBuffer(1,e.sampleRate*5,e.sampleRate),r=n.getChannelData(0);for(let e=0;e<r.length;e++)r[e]=2*Math.random()-1;this.breeze=e.createGain(),this.breeze.gain.value=this.wind?this.strength*this.gust:0,this.breeze.connect(t);for(let[t,r,i]of[[-.72,310,.107],[.67,490,.083],[0,132,.167]]){let a=e.createOscillator(),o=e.createGain();a.frequency.value=i,o.gain.value=r*.47;let s=e.createBufferSource(),c=e.createBiquadFilter(),l=e.createStereoPanner();c.type=`bandpass`,c.frequency.value=r,c.Q.value=1.33,l.pan.value=t,s.buffer=n,s.loop=!0,s.connect(c).connect(l).connect(this.breeze),a.connect(o).connect(c.frequency),a.start(),s.start(0,1+t)}this.mixWeather()}enable(e){this.muted=!e,e&&!this.context&&this.setup(),e&&this.context?.state===`suspended`&&this.context.resume().catch(()=>{}),this.volume()}volume(){this.bus&&this.context&&this.bus.gain.setTargetAtTime(this.muted||!this.visible?0:.55,this.context.currentTime,.045)}show(e){this.visible=e,this.volume()}setWind(e){this.wind=e,this.mixWeather(),e||this.airflow(0,0)}weather(e,t){let n=.48+.52*t;(this.rain!==e||this.gust!==n)&&(this.rain=e,this.gust=n,this.mixWeather())}mixWeather(){let e=this.context;if(!e||!this.breeze||!this.bus||!this.noise)return;if(!this.shower&&this.rain>0&&this.wind){let t=e.createBuffer(1,this.noise.length,e.sampleRate),n=t.getChannelData(0),r=this.noise.getChannelData(0);for(let e=0;e<n.length;e++)n[e]=r[e]*.11;for(let t=0;t<960;t++){let t=Math.floor(Math.random()*(n.length-e.sampleRate*.06)),i=e.sampleRate*(.002+.009*Math.random()),a=(750+2600*Math.random())*Math.PI*2/e.sampleRate,o=.06+.29*Math.random()**3;for(let e=0;e<5*i;e++)n[t+e]+=Math.exp(-e/i)*o*(r[t+e]+.45*Math.sin(e*a))}let i=e.createBufferSource(),a=e.createBiquadFilter();i.buffer=t,i.loop=!0,a.type=`lowpass`,a.frequency.value=6200,this.shower=e.createGain(),this.shower.gain.value=0,i.connect(a).connect(this.shower).connect(this.bus),i.start()}let t=e.currentTime;this.breeze.gain.setTargetAtTime(this.wind?this.strength*this.gust:0,t,.065),this.shower?.gain.setTargetAtTime(this.wind?this.rain*.78:0,t,.065)}water(e,t){let n=this.context;if(!n||!this.bus||!this.noise)return;if(!this.brook){if(e>=90||this.muted)return;let t=n.createGain(),r=n.createStereoPanner(),i=n.createBiquadFilter();i.type=`lowpass`,i.frequency.value=1e3,t.gain.value=0,i.connect(r).connect(t).connect(this.bus);for(let[e,t,r,a]of[[290,.18,.28,.2],[1100,.37,.26,1.9],[3470,.71,.134,3.2]]){let o=n.createBufferSource(),s=n.createBiquadFilter(),c=n.createGain(),l=n.createOscillator(),u=n.createGain();l.frequency.value=t,u.gain.value=r*.21,l.connect(u).connect(c.gain),l.start(),o.buffer=this.noise,o.loop=!0,s.type=`bandpass`,s.Q.value=.93,s.frequency.value=e,c.gain.value=r,o.connect(s).connect(c).connect(i),o.start(0,a)}this.brook={volume:t,pan:r,low:i}}let{volume:r,pan:i,low:a}=this.brook,o=e>90?0:1/(1+(e/16)**1.5);r.gain.setTargetAtTime(o,n.currentTime,.14),i.pan.setTargetAtTime(Math.max(-.84,Math.min(.84,t)),n.currentTime,.12),a.frequency.setTargetAtTime(540+5200*o,n.currentTime,.23)}airflow(e,t){let n=this.context;if(!n||!this.bus||!this.noise)return;if(!this.rush){if(!e||!this.wind||this.muted)return;let t=n.createBufferSource(),r=n.createBiquadFilter(),i=n.createStereoPanner(),a=n.createGain();t.buffer=this.noise,t.loop=!0,r.type=`lowpass`,r.Q.value=.58,a.gain.value=0,t.connect(r).connect(i).connect(a).connect(this.bus),t.start(),this.rush={filter:r,gain:a,pan:i}}let{filter:r,gain:i,pan:a}=this.rush,o=Math.min(1,e/65),s=Math.min(1,Math.max(0,(e-65)/65)),c=n.currentTime,l=Math.min(1,Math.max(0,(e-130)/425));i.gain.setTargetAtTime(this.wind?o*(.72-.08*l):0,c,.09),r.frequency.setTargetAtTime(130+1500*o*o+1150*s+1050*l,c,.13),a.pan.setTargetAtTime(-t*.45,c,.15)}unfold(){let e=this.context;if(!e||!this.noise||!this.bus||this.muted||!this.visible)return;let t=e.createBufferSource(),n=e.createBiquadFilter(),r=e.createGain();t.buffer=this.noise,n.type=`lowpass`;let i=e.currentTime;n.frequency.setValueAtTime(1550,i),n.frequency.exponentialRampToValueAtTime(90,i+.47),r.gain.setValueAtTime(1e-4,i),r.gain.linearRampToValueAtTime(1.3,i+.072),r.gain.exponentialRampToValueAtTime(.001,i+.69),t.connect(n).connect(r).connect(this.bus),t.start(i,.7,.7)}contact(e,t,n,r=!1){let i=this.context;if(!i||!this.bus||!this.noise||this.muted||!this.visible||i.state!==`running`)return;let a=i.createStereoPanner();a.pan.value=e%2?.18:-.18,a.connect(this.bus),this.strength=.29+t*.19,this.wind&&this.breeze.gain.setTargetAtTime(this.strength*this.gust,i.currentTime,1.7);let o=Math.min(1.2,.56+.32*n)*(.85+Math.random()*.24),s=(e,t,n,r,s)=>{let c=i.createBufferSource(),l=i.createBiquadFilter(),u=i.createGain();c.buffer=this.noise,l.type=`bandpass`,l.Q.value=s,l.frequency.value=t*(.88+Math.random()*.23);let d=i.currentTime+e;return u.gain.setValueAtTime(1e-5,d),u.gain.linearRampToValueAtTime(n*o,d+.004),u.gain.exponentialRampToValueAtTime(1e-5,d+r),c.connect(l).connect(u).connect(a),c.start(d,Math.random()*4),c.stop(d+r),c};if(r){s(0,280,.98,.28,.51),s(.07,1680,.72,.45,.66).onended=()=>a.disconnect();for(let e=0;e<7;e++)s(.07+Math.random()*.13,700+e*390,.17,.16,2)}else{s(0,108,2.1,.22,.78),s(.023,430,1.2,.19,.9),s(.076,1870,.28-.12*t,.32,.51).onended=()=>a.disconnect();for(let e=0;e<4+t*6;e++)s(Math.random()*.14,900+Math.random()*2700,.052+.17*t,.033+Math.random()*.07,1.25)}}dispose(){this.context?.close()}},an=[`KeyW`,`KeyS`,`KeyA`,`KeyD`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`ShiftLeft`,`ShiftRight`];function on(e,t,n,r,i,a,o,s){let c=new rn,l=K(`clearings`),u=K(`location`),d=K(`walk`),f=K(`ambient`),p=K(`dissolve`),m=K(`wind`);m.onchange=()=>c.setWind(m.checked),c.setWind(m.checked);let h=matchMedia(`(prefers-reduced-motion: reduce)`),g=h.matches,_=!1,v=!1,y=!1,b=!1,x=!1,S,C=!1,w=!0,T=5.25,E,D=K(`headlamp`);function O(){let e=E??((s?.day.uniforms.solar.value.x??1)<.39&&!G?.state?.complete);D.getAttribute(`aria-pressed`)!==String(e)&&(D.setAttribute(`aria-pressed`,String(e)),D.title=(e?`关掉`:`打开`)+`头灯（L）`),S.lamp=e}D.onclick=()=>{E=!S.lamp,O(),r()};let k=K(`walk-camera`),A=K(`travelled`),j=K(`climbed`),M,N,P=0,F=-1,I=0,ee=0,L=new Set,R=(e,t)=>L.has(e)||L.has(t),te=()=>b||R(`KeyW`,`ArrowUp`),ne=()=>R(`KeyS`,`ArrowDown`),re=()=>+L.has(`ArrowRight`)-L.has(`ArrowLeft`),ie=()=>+L.has(`KeyD`)-L.has(`KeyA`),z=()=>ne()?-1:_||te()?1:0,B=e=>{u.setAttribute(`aria-expanded`,String(e)),l.hidden=!e};function V(){let e=!!(z()||ie());k.setAttribute(`aria-pressed`,String(w)),K(`camera-name`).textContent=w?`第三人称`:`第一人称`,document.body.classList.toggle(`moving`,e),d.setAttribute(`aria-pressed`,String(e)),K(`motion`).textContent=e?`停下脚步`:`自动行走`}function ae(){N=void 0,L.clear(),_=b=!1,P=0,M=void 0,S?.stop(),V(),r()}function oe(){if(!y&&v)try{c.enable(!0)}catch{y=!0,f.hidden=!0,m.disabled=!0,i(`设备无法播放环境声，仍可继续徒步`)}}function se(){G?.takeCamera(),N=void 0,S.look=S.facing-S.path.heading,S.tilt=0,r()}function ce(e,t){ae(),B(!1);let n=S.pose(g),i=e?e.yaw-n.yaw:-S.look,a=S.look+Math.atan2(Math.sin(i),Math.cos(i)),o=e?H(S.tilt+e.pitch-n.pitch,-1.28,1.37):0;t||g?(S.look=a,S.tilt=o):N={yaw:S.look,pitch:S.tilt,toYaw:a,toPitch:o,age:0},r()}function le(e,i=!1){S=new Ct(new St(e,n,t),o),i||S.free(),S.third=w,S.range=T,C=!1,K(`landmark`).textContent=S.path.place.name,Array.from(l.children).forEach(t=>t.setAttribute(`aria-current`,String(String(e)===t.getAttribute(`data-place`)))),V(),r()}let G=s?nn(t,n,s,()=>S,e=>le(e,!0),()=>{ae(),B(!1),clearTimeout(I),clearTimeout(ee),I=0,p.classList.remove(`cover`)},oe,r,i,o):void 0;function de(e){G?.release(),B(!1),M=void 0,h.matches?le(e):(p.classList.add(`cover`),clearTimeout(I),clearTimeout(ee),I=window.setTimeout(()=>{I=0,le(e),ee=window.setTimeout(()=>p.classList.remove(`cover`),90)},410))}for(let e of[0,1,2,5,6,3,4]){let t=yt[e],n=document.createElement(`button`);n.dataset.place=String(e),n.textContent=t.name,n.onclick=()=>{ae(),de(e)},l.append(n)}let fe=()=>{oe(),B(!1),z()||ie()?ae():(_=!0,V(),r())};d.onpointerdown=e=>{e.button!==0||P||I||(F=e.pointerId,d.setPointerCapture(e.pointerId),P=performance.now(),b=!0,oe(),V(),r())},d.oncontextmenu=e=>e.preventDefault(),d.onpointerup=e=>{if(!P||e.pointerId!==F)return;let t=performance.now()-P<265;P=0,b=!1,t?fe():(_=!1,V(),r())},d.onlostpointercapture=e=>{P&&F===e.pointerId&&ae()},d.onclick=e=>{e.detail===0&&fe()};function pe(){y=!y,y?c.enable(!1):oe(),f.setAttribute(`aria-pressed`,String(!y));let e=y?`开启环境声`:`关闭环境声`;f.setAttribute(`aria-label`,e),f.title=e+`（M）`}f.onclick=pe;let me=K(`steady`),he=e=>{g=e,me.setAttribute(`aria-pressed`,String(e)),r()};me.setAttribute(`aria-pressed`,String(g)),me.onclick=()=>{he(!g),i(g?`平稳视角已开启`:`已恢复自然步伐`)},h.addEventListener(`change`,()=>he(h.matches)),K(`ahead`).onclick=se,k.onclick=()=>{w=S.third=!w,V(),r()};let ge=()=>{document.pointerLockElement===e&&document.exitPointerLock()};function _e(){document.pointerLockElement===e?ge():e.requestPointerLock?e.requestPointerLock()?.catch(()=>i(`鼠标锁定不可用，可按住左键环顾`)):i(`此浏览器可按住鼠标左键环顾`)}document.addEventListener(`pointerlockchange`,()=>{document.pointerLockElement===e?(B(!1),M=void 0,i(`移动鼠标转向　·　按 Esc 释放鼠标`)):v&&!x&&ae()}),u.onclick=()=>{ge(),ae(),document.body.classList.remove(`quiet`),G?.state&&G.suspend(!0),B(!!l.hidden)},document.addEventListener(`pointerdown`,e=>{!l.hidden&&!e.target.closest(`.place`)&&B(!1)}),e.addEventListener(`pointerdown`,t=>{!v||x||!l.hidden||M||t.button!==0||document.pointerLockElement||(N=void 0,e.setPointerCapture(t.pointerId),oe(),M={id:t.pointerId,x:t.clientX,y:t.clientY,motion:0})});function ve(e,t,n){G?.takeCamera(),N=void 0,S.look+=e*n,S.tilt=H(S.tilt-t*n,-1.25,1.39),r()}e.addEventListener(`pointermove`,e=>{if(!v||M?.id!==e.pointerId||document.pointerLockElement)return;let t=e.clientX-M.x,n=e.clientY-M.y;M.motion+=Math.hypot(t,n),ve(t,n,Math.min(.006,3.38/Math.min(innerWidth,innerHeight))),M.x=e.clientX,M.y=e.clientY}),document.addEventListener(`mousemove`,t=>{v&&!x&&document.pointerLockElement===e&&ve(t.movementX,t.movementY,.0023)}),e.addEventListener(`wheel`,e=>{if(!v||x)return;e.preventDefault();let t=H(e.deltaY*(e.deltaMode===1?18:1)*(e.ctrlKey?.009:.0012),-.82,.82);T=S.range=H(T*Math.exp(t),2.16,10),!w&&t>0&&k.click(),r()},{passive:!1}),e.addEventListener(`pointerup`,e=>{v&&M?.id===e.pointerId&&M.motion<6&&!b&&document.body.classList.toggle(`quiet`)}),e.addEventListener(`lostpointercapture`,e=>{M?.id===e.pointerId&&(M=void 0)});function ye(e){e.key===`Escape`?(G?.release(),B(!1),document.body.classList.remove(`quiet`),ae()):e.code===`Space`&&G?.state?(e.preventDefault(),e.repeat||G.toggle()):e.code===`KeyJ`?(e.preventDefault(),e.repeat||(G?.state?G.release():G?.begin())):e.code===`Space`&&document.activeElement?.matches(`button:focus-visible`)&&document.activeElement!==d||(an.includes(e.code)||[`KeyR`,`KeyH`,`KeyM`,`KeyC`,`KeyF`,`KeyL`,`KeyV`,`Space`].includes(e.code))&&(e.preventDefault(),e.repeat||(e.code===`KeyH`?(document.body.classList.toggle(`quiet`),B(!1)):e.code===`KeyR`?se():e.code===`KeyM`?pe():e.code===`KeyC`?k.click():e.code===`KeyF`?_e():e.code===`KeyV`&&!G?.state?.crossing?u.click():e.code===`KeyL`?D.click():e.code===`Space`?fe():(L.add(e.code),re()&&G?.takeCamera(),(te()||ne()||ie())&&(G?.release(),_=!1,B(!1),oe(),V()),r())))}window.addEventListener(`keyup`,e=>{L.delete(e.code)&&(V(),r())});function be(){ge(),ae(),G?.suspend(!0),c.show(!1)}function xe(){let e=x&&K(`wings`).dataset.phase===`paused`;c.show(v&&!e&&!document.hidden&&!K(`info`).matches(`[open]`)&&!!K(`studio`).hidden)}return window.addEventListener(`blur`,()=>{v&&be()}),window.addEventListener(`focus`,xe),document.addEventListener(`visibilitychange`,()=>{v&&(document.hidden?be():xe())}),K(`info`).addEventListener(`close`,xe),{get active(){return v},get tour(){return G?.state},get walker(){return S},get steady(){return g},key:ye,pause:be,sound:c,awaken:oe,observe:ce,freeze(){ge(),L.clear(),_=b=!1,P=0,M=void 0,B(!1),V(),c.show(!1)},restoreAudio:xe,fly(e){G?.release(),ge(),ae(),B(!1),x=e,e&&S.path.valley&&i(`河谷从邻近的石海起飞，返回徒步时回到原地`),clearTimeout(I),clearTimeout(ee),I=0,p.classList.remove(`cover`),document.body.classList.remove(`quiet`),document.body.classList.toggle(`soaring`,e),K(`hike`).hidden=e,c.show(!document.hidden),e?c.water(1/0,0):c.airflow(0,0)},set(e,t){G?.release(),ge(),ae(),B(!1),v=e,document.body.classList.toggle(`walking`,e),document.body.classList.remove(`quiet`),c.show(e),K(`hike`).hidden=!e,clearTimeout(I),clearTimeout(ee),p.classList.remove(`cover`),I=0,e&&S?.path.chapter!==t&&le(t);let n=e?`空中全景`:`回到徒步`;K(`perspective`).title=n,K(`perspective`).setAttribute(`aria-label`,n),K(`perspective`).querySelector(`span`).textContent=e?`全景`:`徒步`},tick(e){if(O(),I)return!1;let t=re();if((t||z()||ie())&&(N=void 0),N){N.age+=Math.min(e,.1);let t=W(H(N.age/1.45));return S.look=U(N.yaw,N.toYaw,t),S.tilt=U(N.pitch,N.toPitch,t),t===1&&(N=void 0),!!N}S.look+=Math.min(.08,e)*t*74*ue;let n=z(),r=ie(),s=R(`ShiftLeft`,`ShiftRight`),l=G?.state?G.tick(e,s):S.wander(e,n,r,s,a);if(G?.state?.crossing)return c.water(1/0,0),!G.state.paused;let u=S.foot,d=o?.near(u.x,u.z),f=S.path.heading+S.look,p=d?((d.x-u.x)*Math.cos(f)+(d.z-u.z)*Math.sin(f))*1e3/Math.max(d.distance,3):0;c.water(d?.distance??1/0,p),l&&c.contact(S.steps,S.path.place.stone,Math.abs(S.velocity),S.immersion>.04),S.edge&&!C&&i(`已到高程数据边缘，请转身或换一处风景`),C=S.edge;let m=S.travelled+(G?.state?.walked??0),h=m<1e3?Math.floor(m)+` m`:(m/1e3).toFixed(2)+` km`;A.textContent!==h&&(A.textContent=h);let g=Math.floor(S.ascent+(G?.state?.ascent??0))+` m`;return j.textContent!==g&&(j.textContent=g),G?.state?!G.state.paused||!!t:!!(t||n||r||S.velocity||S.effort)},dispose(){clearTimeout(I),clearTimeout(ee),c.dispose()}}}var sn=[[250,100,25,80],[50,0,120,145],[-50,0,325,315],[-400,0,270,280],[50,-100,60,55]],cn=1500,ln=1.5,un=1/120,dn=32*ue,fn=(e,t,n)=>U(e,t,1-Math.exp(-n*un)),pn=class{field;launch;start;position;phase=`ready`;heading;bank=0;pitch=0;forward=0;descent=0;throttle=0;terrainLimited=!1;clearance=0;elapsed=0;distance=0;age=0;assisted=!1;reason=``;remainder=0;constructor(e,t=`ridge`){let[n,r,i,a]=sn[e.index];this.field=e.field,this.launch=t;let o=e.center.x+n*.001,s=e.center.z+r*.001;this.heading=(t===`cloud`?a:i)*ue,this.start={x:o,z:s,heading:this.heading},this.clearance=t===`cloud`?cn:0,this.position=new k(o,this.field.height(o,s)+this.clearance*.001,s)}get aimLimit(){return this.launch===`cloud`?Math.PI:dn}get airborne(){return this.phase!==`ready`&&this.phase!==`landed`&&this.phase!==`impact`}get open(){return this.phase===`opening`||this.phase===`canopy`}get boost(){return W(Math.min(1,this.throttle))}get surge(){return W(Math.max(0,(this.throttle-1)/ln))}get speedScale(){return 1+1.5*this.boost+9.5*this.surge}get speed(){return this.forward*this.speedScale}get sink(){return this.descent*this.speedScale}get inflation(){return this.phase===`opening`?W(H(this.age/1.35)):Number(this.phase===`canopy`)}change(e){this.phase=e,this.age=0}jump(e=0){this.phase===`ready`&&(this.heading=this.start.heading+H(e,-this.aimLimit,this.aimLimit),this.launch===`cloud`?(this.forward=44,this.descent=14.9,this.change(`glide`)):(this.forward=8,this.descent=-3.4,this.change(`leap`)))}deploy(){this.phase===`glide`&&this.change(`opening`)}grade(){let e=this.position,t=this.field;return Math.hypot(t.height(e.x+.002,e.z)-t.height(e.x-.002,e.z),t.height(e.x,e.z+.002)-t.height(e.x,e.z-.002))/.004}get steep(){return this.grade()>.78}boostLimit(e,t){let n=this.position,r=r=>{let i=this.forward*r*.001;return(n.y-this.field.height(n.x+e*i,n.z+t*i))*1e3-this.descent*r},i=Math.min(this.clearance,r(1.75));if(i<138)return H((i-48)/90);let a=i;for(let e=.5;e<=6;e+=.5)a=Math.min(a,r(e));return 1+ln*H((a-140)/280)}tick(e,t,n,r=!1){if(this.airborne)for(this.remainder+=H(e,0,.1);this.remainder+1e-10>=un&&this.airborne;)this.remainder-=un,this.integrate(H(t,-1,1),H(n,-1,1),r)}integrate(e,t,n){this.age+=un,this.elapsed+=un,this.phase===`leap`&&this.age>=1.8&&this.change(`glide`),this.phase===`opening`&&this.age>=1.35&&this.change(`canopy`);let r=this.launch===`cloud`?1:W(H((this.elapsed-.27)/1.53)),i=this.inflation;this.bank=fn(this.bank,e*r,4.5),this.pitch=fn(this.pitch,t*r,3.8),this.heading+=this.bank*U(.52,.82,i)*un;let a=Math.max(0,-this.pitch),o=Math.max(0,this.pitch),s=44+21*o-14*a,c=14.9+21*o-7*a+this.bank*this.bank*4,l=W(H((this.clearance-1)/10)),u=U(1.45,7.4+3*o-4*a,l),d=U(1.85,6.8+7*o-2.9*a,l);this.forward=fn(this.forward,U(s,u,i),U(.94,3.7,i));let f=this.descent+9.81*un;this.descent=U(f,fn(this.descent,U(c,d,i),U(2.35,4.7,i)),r);let p=Math.sin(this.heading),m=-Math.cos(this.heading),h=this.position,g=this.field,_=n&&this.phase===`glide`,v=_?this.boostLimit(p,m):0,y=this.throttle>1?4:1/.45;this.throttle+=H(v-this.throttle,-.008333333333333333*y,un),this.terrainLimited=_&&v<2.5&&this.throttle>=v;let b=this.speed*un,x=h.x+p*b*.001,S=h.z+m*b*.001,C=h.y-this.sink*un*.001;if(x<=g.x[0]||x>=g.x[g.x.length-1]||S<=g.z[0]||S>=g.z[g.z.length-1]){this.finish(`已飞出地形范围`);return}let w=g.height(x,S);if(this.distance+=b,this.clearance=(C-w)*1e3,this.clearance<=0){let e=0,t=1;for(let n=0;n<10;n++){let n=(e+t)/2;U(h.y,C,n)>g.height(U(h.x,x,n),U(h.z,S,n))?e=n:t=n}this.distance-=b*(1-t),h.lerp(new k(x,C,S),t),h.y=g.height(h.x,h.z),this.clearance=0,this.phase!==`canopy`||this.sink>4.8||this.speed>5.5?this.finish(`碰到了山坡`):this.steep?this.finish(`落点太陡`):this.finish(``)}else if(h.set(x,C,S),this.phase===`glide`&&this.clearance<90){let e=this.speed*.002,t=(C-g.height(x+p*e,S+m*e))*1e3-2*this.sink;(this.clearance<14||t<12&&this.clearance>t+3)&&(this.assisted=!0,this.deploy())}}finish(e){this.reason=e,this.terrainLimited=!1,this.forward=this.descent=this.throttle=this.bank=this.pitch=0,this.change(e?`impact`:`landed`)}},mn=[`KeyW`,`KeyA`,`KeyS`,`KeyD`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`],q=(e,t)=>{e.textContent!==t&&(e.textContent=t)};function hn(e,t,n,r,i){let a=document.title,o=K(`wings`),s=K(`air-action`),c=K(`air-label`),l=K(`suit-pause`),u=K(`air-title`),d=K(`air-result`),f=K(`air-stage`),p=K(`air-tip`),m=K(`air-speed`),h=K(`air-height`),g=K(`stick`),_=K(`air-boost`),v=K(`boost-label`),y=g.firstElementChild,b=K(`air-reset`),x=K(`air-origin`),S=K(`air-lens`),C=K(`air-chase`),w=K(`air-eyes`),T=new Set,E=matchMedia(`(pointer:coarse), (max-width:720px)`),D,O=`cloud`,k=!0,A=!1,j=!1,M,N,P=0,F=0,I=0,ee=(e,t)=>Number(T.has(e)||T.has(t));function L(e){D&&!S.hidden&&(Le(D,void 0,r.steady),k=e,C.setAttribute(`aria-pressed`,String(e)),w.setAttribute(`aria-pressed`,String(!e)),i())}function R(){M!==void 0&&_.hasPointerCapture(M)&&_.releasePointerCapture(M),M=void 0;for(let e of[`ShiftLeft`,`ShiftRight`,`Enter`,`Space`])T.delete(e);_.setAttribute(`aria-pressed`,`false`),q(v,`按住加速`)}function te(){R(),T.clear(),P=F=0,N&&e.hasPointerCapture(N.id)&&e.releasePointerCapture(N.id),N=void 0,g.hidden=!0}function ne(){if(!D)return;let e=D.flight,t=e.phase===`ready`,n=!t&&!e.airborne,r=A?`paused`:e.phase;o.dataset.phase=r,o.classList.toggle(`following`,ze(D)>.25),r===`opening`&&R(),_.hidden=r!==`glide`,x.hidden=!t,S.hidden=n,q(K(`air-chase-label`),O===`ridge`&&(t||e.phase===`leap`)?`升空后俯瞰`:`俯瞰`),o.classList.toggle(`in-air`,e.airborne&&!A),l.hidden=!e.airborne||A,b.hidden=!A,u.hidden=e.airborne&&!A,d.hidden=!n,s.disabled=!A&&(e.phase===`leap`||e.phase===`opening`),s.removeAttribute(`aria-pressed`);let i=D.site.place.name,a=E.matches?`左右转向　上推俯冲　长按加速至 12×`:`A / D 转向　W 俯冲　S 抬头　长按 Shift 加速至 12×　空格开伞`;if(A)q(f,i+`　/　翼装飞行`),q(u,`飞行暂停`),q(c,`继续飞行`),q(p,`返回徒步可结束本次飞行`);else if(t){let t=O===`cloud`;q(f,i+`　/　`+(t?`离地 `+e.clearance.toLocaleString(`zh-CN`)+` m`:`山脊起跳`)),q(u,`翼装飞行`),q(c,t?`云端起飞`:`跃出山脊`),q(K(`origin-label`),t?`换到山脊`:`换到云端`),q(m,`0`),q(h,String(e.clearance)),q(p,E.matches?`拖动选择方向　·　飞行中拖动转向和俯仰`:`拖动选向　·　空格起飞　·　W A S D 操控　·　C 切换视角`)}else n?(q(f,i+`　/　`+(e.reason?`飞行结束`:e.assisted?`辅助开伞`:`手动开伞`)),q(u,e.reason||`平稳着陆`),q(c,`再飞一次`),q(d,`飞行 `+Math.round(e.distance).toLocaleString(`zh-CN`)+` 米　·　用时 `+e.elapsed.toFixed(1)+` 秒`),q(p,e.reason?`再试一次，寻找较缓的坡面`:`拖动环顾落点　·　右上角返回徒步`)):e.phase===`leap`?(q(f,`跃出山脊`),q(c,`展翼中`),q(p,E.matches?`在画面任意位置拖动即可操控`:`可用键盘或按住画面拖动`)):e.phase===`glide`?(q(f,`翼装滑翔`),q(c,`开伞`),q(p,a)):e.phase===`opening`?(q(f,e.assisted?`接近地面　·　辅助开伞`:`手动开伞`),q(c,`开伞中`),q(p,`减速中，仍可左右转向`)):(q(f,e.assisted?`伞降　·　辅助开伞`:`伞降`),q(c,j?`正常下降`:`加速下降`),s.setAttribute(`aria-pressed`,String(j)),q(p,E.matches?`左右转向　下拉减速　近地自动缓降`:`A / D 转向　S 减速　近地自动缓降`))}function re(){te(),j=A=!1;let e=r.walker.path,a=e.valley?new St(e.chapter,n,t):e,o=new pn(a,O);D={flight:o,site:new St(a.index,n,t,o.start),look:0,tilt:0,settle:1,chase:Number(k)},r.sound.airflow(0,0),r.sound.show(!document.hidden),I=0,ne(),i()}function ie(){!D&&r.active&&(document.title=`鳌太线 · 翼装飞行 | 中国山川`,r.fly(!0),o.hidden=!1,re())}function z(){D&&(document.title=a,te(),D=void 0,o.hidden=l.hidden=!0,location.hash===`#wingsuit`&&history.replaceState(history.state,``,location.href.split(`#`)[0]),r.fly(!1),i())}function B(){D&&(te(),r.sound.airflow(0,0),D.flight.airborne&&!A&&(A=!0,r.sound.show(!1),ne(),i()))}function V(){A=!1,r.awaken(),r.sound.show(!0),ne(),i()}function ae(){if(!D)return;if(A){V();return}r.awaken(),!D.flight.airborne&&D.flight.phase!==`ready`&&re();let e=D.flight;e.phase===`ready`?(Le(D,void 0,r.steady),te(),e.jump(D.look),D.look=0):e.phase===`glide`?(e.deploy(),r.sound.unfold()):e.phase===`canopy`&&(j=!j),ne(),i()}K(`wingsuit`).onclick=ie,K(`suit-back`).onclick=z,l.onclick=B,b.onclick=re,s.onclick=ae,x.onclick=()=>{D?.flight.phase===`ready`&&(O=O===`cloud`?`ridge`:`cloud`,re())},C.onclick=()=>L(!0),w.onclick=()=>L(!1),_.addEventListener(`pointerdown`,e=>{_.hidden||e.button!==0||M!==void 0||(e.preventDefault(),_.setPointerCapture(e.pointerId),M=e.pointerId)});let oe=e=>{e.pointerId===M&&(M=void 0)};_.addEventListener(`pointerup`,oe),_.addEventListener(`pointercancel`,oe),_.addEventListener(`lostpointercapture`,oe),_.addEventListener(`contextmenu`,e=>e.preventDefault()),_.addEventListener(`blur`,()=>{T.delete(`Space`),T.delete(`Enter`)});function U(e){D&&(e.code===`KeyM`?r.key(e):!A&&(D.flight.phase===`leap`||D.flight.phase===`glide`)&&(e.code===`ShiftLeft`||e.code===`ShiftRight`||e.target===_&&(e.code===`Enter`||e.code===`Space`))?(e.preventDefault(),e.repeat||T.add(e.code)):(mn.includes(e.code)||[`KeyC`,`KeyP`,`KeyR`,`Escape`,`Space`].includes(e.code))&&(e.code!==`Space`||!document.activeElement?.matches(`button:focus-visible`)||document.activeElement===s||D.flight.airborne&&!A)&&(e.preventDefault(),e.repeat||(e.code===`Space`?ae():e.code===`KeyC`?L(!k):e.code===`KeyR`?re():e.code===`Escape`||e.code===`KeyP`?A?V():D.flight.airborne?B():e.code===`Escape`&&z():A||(T.add(e.code),i()))))}window.addEventListener(`keyup`,e=>T.delete(e.code)),window.addEventListener(`blur`,B),document.addEventListener(`visibilitychange`,()=>{document.hidden&&B()}),E.addEventListener(`change`,ne);function W(e,t){if(!D)return;(e||t)&&Le(D,void 0,r.steady);let n=D.flight.phase===`ready`,i=D.look+e,a=D.flight.aimLimit;D.look=n?D.flight.launch===`cloud`?Math.atan2(Math.sin(i),Math.cos(i)):H(i,-a,a):i,D.tilt=H(D.tilt+t,n?-.62:-1.05,n?.64:1.15)}e.addEventListener(`pointerdown`,t=>{!D||A||N||t.button!==0||(t.preventDefault(),e.setPointerCapture(t.pointerId),N={id:t.pointerId,x:t.clientX,y:t.clientY})}),e.addEventListener(`pointermove`,e=>{if(!D||!N||e.pointerId!==N.id)return;let t=e.clientX-N.x,n=e.clientY-N.y;if(D.flight.airborne){let e=Math.hypot(t,n),r=E.matches?47:74,i=H((e-4)/(r-4))/Math.max(1,e);P=t*i,F=-n*i,g.hidden=e<4,g.style.left=N.x+`px`,g.style.top=N.y+`px`,y.style.transform=`translate(`+P*32+`px,`+-F*32+`px)`}else{let r=Math.min(.008,3.5/Math.min(innerWidth,innerHeight));W((D.flight.phase===`ready`?t:-t)*r,(D.flight.phase===`ready`?-n:n)*r),N.x=e.clientX,N.y=e.clientY}i()});let se=e=>{e.pointerId===N?.id&&(N=void 0,P=F=0,g.hidden=!0)};e.addEventListener(`pointerup`,se),e.addEventListener(`pointercancel`,se),e.addEventListener(`lostpointercapture`,se);function ce(e){if(!D)return!1;let i=Number(k),a=r.steady?1:e/.48;D.chase+=H(i-D.chase,-a,a),o.classList.toggle(`following`,ze(D)>.25);let s=Re(D,e,r.steady)||D.chase!==i;if(A)return s;let c=D.flight,l=P+ee(`KeyD`,`ArrowRight`)-ee(`KeyA`,`ArrowLeft`),u=F+ee(`KeyW`,`ArrowUp`)-ee(`KeyS`,`ArrowDown`);if(!c.airborne)return W(l*e*1.3,-u*e),D.settle=Math.min(1,D.settle+e*1.75),!!(s||l||u||D.settle<1);let d=c.phase,p=M!==void 0||!!ee(`ShiftLeft`,`ShiftRight`)||!!ee(`Enter`,`Space`);if(c.tick(e,l,j&&u===0?1:u,p),c.open&&c.clearance<14||!c.airborne){let{x:e,z:r}=c.position;(!D.site.landing||Math.hypot(e-D.site.center.x,r-D.site.center.z)>.029)&&(D.site=new St(D.site.index,n,t,{x:e,z:r,heading:c.heading,landing:!0}))}if(c.phase!==d&&(c.assisted&&c.phase===`opening`&&r.sound.unfold(),c.airborne||(te(),r.sound.airflow(0,0),c.reason||r.sound.contact(0,D.site.place.stone,1.8),D.settle=0,D.tilt=0),ne()),I-=e,I<=0||d!==c.phase){if(I=.065,r.sound.airflow(Math.hypot(c.speed,c.sink),c.bank),q(m,String(Math.round(Math.hypot(c.speed,c.sink)*3.6))),q(h,String(Math.round(c.clearance))),c.phase===`glide`){_.getAttribute(`aria-pressed`)!==String(p)&&_.setAttribute(`aria-pressed`,String(p));let e=c.speedScale,t=e===12,n=t?String(e):Math.min(11.9,e).toFixed(1);q(v,p?n+`×`:`按住加速`);let r=t?`极速滑翔`:c.terrainLimited?`近地限速`:`加速滑翔`;q(f,p?r:`翼装滑翔`)}else if(c.phase===`canopy`){let e=c.clearance<23&&c.steep;q(f,e?`下方坡面较陡`:c.clearance<10?`近地缓降`:c.assisted?`伞降　·　辅助开伞`:`伞降`)}}return!0}return{get view(){return D},get paused(){return A&&!!D},enter:ie,leave:z,key:U,pause:B,tick:ce}}var gn=`The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
`,_n=7600,vn=`
attribute vec4 seed;
uniform vec3 travel,velocity;
uniform float clock,drift,rain,snow,still,daylight;
varying vec2 plane;
varying float alpha,flake;
void main(){
 flake=step(.5,seed.w);
 float size=fract(seed.w*2.);
 float phase=seed.y*237.;
 float speed=mix(9.+size*5.,.62+size*.66,flake);
 vec3 wind=vec3(-1.44*drift,-clock*speed,-.42*drift);
 vec3 swing=vec3(sin(clock*1.32+phase),.06*cos(clock+phase),cos(clock*1.65+phase))*flake*.38;
 vec3 delta=(fract(seed.xyz+(wind+swing-travel)/20.)-.5)*20.;
 vec3 p=mat3(viewMatrix)*delta;
 vec3 relative=mat3(viewMatrix)*(vec3(-1.44,-speed,-.42)-velocity);
 float dist=length(p);
 float near=smoothstep(.64,2.,dist),far=1.-smoothstep(7.2,9.95,dist);
 vec2 vertical=relative.xy+p.xy*relative.z/max(.15,-p.z);
 float projection=length(vertical);
 vec2 along=projection>.01?vertical/projection:vec2(0.,1.);
 vec2 across=vec2(-along.y,along.x);
 // 高速俯冲时限住雨丝与雪花的曝光长度，保留前方山脊和开伞区域的可见性。
 float radius=mix(.0022+.002*size,.008+.016*size,flake)+.00091*dist;
 float streak=min(.196,projection*mix(.009,.0017,flake));
 p.xy+=across*position.x*radius+along*position.y*(radius+streak*still);
 gl_Position=projectionMatrix*vec4(p*.001,1.);
 plane=position.xy;
 alpha=(.51+.49*daylight)*near*far*mix(rain*.52,snow*.89,flake)*(.34+.66*size)*(.24+.76*still);
}`,yn=`
varying vec2 plane;
varying float alpha,flake;
void main(){
 float edge=1.-smoothstep(.08,1.,dot(plane,plane));
 gl_FragColor=vec4(mix(vec3(.75,.856,.93),vec3(.975,.986,1.),flake),edge*alpha);
}`,bn=class{uniforms={daylight:{value:1},clock:{value:0},drift:{value:0},rain:{value:0},snow:{value:0},travel:{value:new k},velocity:{value:new k},still:{value:1}};last=new k;delta=new k;mesh;constructor(){let e=new h;e.setAttribute(`position`,new D([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),e.setIndex([0,1,2,0,2,3]);let t=new Float32Array(_n*4);for(let e=0;e<t.length;e++)t[e]=Math.random();e.setAttribute(`seed`,new V(t,4));let n=new l({uniforms:this.uniforms,vertexShader:vn,fragmentShader:yn,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0});this.mesh=new d(e,n),this.mesh.frustumCulled=!1,this.mesh.renderOrder=5,this.mesh.visible=!1}show(e,t,n,r,i){let a=this.uniforms,{rain:o,snow:s}=t.state,c=n-a.clock.value;this.delta.subVectors(e,this.last).multiplyScalar(1e3),this.mesh.visible&&c>0&&c<.26&&this.delta.length()<180?(this.delta.clampLength(0,c*13),a.travel.value.add(this.delta),a.velocity.value.lerp(this.delta.multiplyScalar(1/c),1-Math.exp(-c*11))):a.velocity.value.setScalar(0),a.daylight.value=t.day.uniforms.solar.value.x,a.clock.value=n,a.drift.value=t.drift,a.still.value=+!t.reduced,this.last.copy(e),this.mesh.visible=o+s>.002,a.rain.value=o*(1-.39*i),a.snow.value=s*(1-.34*i),this.mesh.geometry.instanceCount=r?Math.floor(_n*.48):_n}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},xn=15693868,Sn=16758356,Cn=2108728,wn=1319212,Tn=16772549,En=Math.PI*2,Dn=class{positions=[];colors=[];faces=[];patch(e,t,n){let r=this.positions.length/3;for(let i=0;i<=t;i++)for(let a=0;a<=e;a++){let[o,s,c,l]=n(a/e,i/t);this.positions.push(o,s,c),this.colors.push((l>>16&255)/255,(l>>8&255)/255,(l&255)/255);let u=r+i*(e+1)+a;a<e&&i<t&&this.faces.push(u,u+1,u+e+1,u+1,u+e+2,u+e+1)}}build(){let e=new F;return e.setAttribute(`position`,new D(this.positions,3)),e.setAttribute(`color`,new D(this.colors,3)),e.setIndex(this.faces),e.computeVertexNormals(),e}},On=e=>Math.sqrt(Math.max(0,Math.sin(Math.PI*H(e))));function kn(){let e=new Dn;for(let t=0;t<8;t++)e.patch(14,9,(e,n)=>{let r=(t+n)/8;return[-.072-e*1.24+r*.55*e,-.045-r*(.017+e*1.51),-.046-e*r*.11+On(n)*.042*e,n===0?wn:t===1?Sn:t===2?Tn:t<5?xn:Cn]});let t=[[-1.15,-.5,Cn],[-.5,-.466,Tn],[-.466,-.447,wn],[-.447,-.22,xn],[-.22,-.211,Sn],[-.211,-.127,xn],[-.127,-.098,wn],[-.098,-.084,Tn],[-.084,-.064,Cn],[-.064,-.047,xn],[-.047,-.01,wn],[-.01,.019,Cn]];for(let[n,r,i]of t)e.patch(Math.max(3,Math.ceil((r-n)*100)),32,(e,t)=>{let a=U(n,r,e),o=En*t,s=.003*Math.sin(a*94+Math.sin(o*3)*2.4)+.0017*Math.sin(a*151+o*3),c=.083-.106*a+(a<-.125?s:.0016*Math.sin(319*a))+(a<-.01&&a>-.067?.006:0),l=t>.18&&t<.38&&a<-.127;return[a,c*Math.sin(o),c*Math.cos(o),l?Cn:i]});e.patch(20,36,(e,t)=>{let n=.076+.018*Math.sin(e*2.45)-.036*e**9;return[.17*e,.006*e+n*Math.sin(En*t),(.062-.024*e+.007*Math.sin(4*e))*Math.cos(En*t),t<.19&&e>.36&&e<.72?3754072:Cn]});let n=[.117,.14,.15,.132];for(let t=0;t<4;t++)e.patch(24,12,(e,r)=>{let i=(t===0?.019:.023)*(.97+.09*Math.cos(e*11)-.11*Math.sin(e*7)**10)*Math.sqrt(1-e**10),a=(t-1.5)*(.042+.009*e)+.004;return[.125+n[t]*e,a+i*Math.sin(r*En),.008+i*Math.cos(r*En)-.035*e*e,r<.25&&e>.16&&e<.48?4609124:e>.54&&e<.61?3425619:wn]});return e.patch(20,16,(e,t)=>{let n=(.037-.012*e)*Math.sqrt(1-e**9);return[.038+.153*e,.045+.063*Math.sin(e*1.6)+n*Math.sin(En*t),-.028-.026*e+n*Math.cos(En*t),t<.22?Cn:wn]}),e.build()}function An(){let e=new Dn,t=e=>1.065-e*e*.222;for(let n=0;n<16;n++){let r=[wn,Cn,xn,Sn,Tn,xn,xn,xn,xn,xn,xn,Tn,Sn,xn,Cn,wn][n];e.patch(12,10,(e,i)=>{let a=((n+e)/8-1)*1.12,o=On(e),s=1.04-.032*o+.19*i;return[a*s,(t(a)+.38*i-.027*o)*s,-s,i===0||e===0?Cn:i<.11?Sn:r]})}for(let n of[-1,1]){for(let r=0;r<7;r++){let i=.14*(r+1);e.patch(1,8,(e,a)=>{let o=.53+.52*a;return[n*(U(.835,i,a)+.003*(e-.5))*o,U(.27,t(i)+.006,a)*o,-o,r===4?xn:Cn]})}for(let[t,r,i]of[[0,.025,wn],[-.013,.005,xn],[.01,.004,6648448],[-.041,.005,Sn]])e.patch(2,32,(e,a)=>{let o=.535-.29*a;return[n*(.835+.24*a+t+r*(e-.5))*o,(.31-a*1.49)*o,-o,a===0||a===.09375?9871786:i]})}return e.build()}function jn(){return new l({side:2,vertexColors:!0,forceSinglePass:!0,transparent:!0,uniforms:{fade:{value:1}},vertexShader:`
  varying vec3 fabric,n,p;
  void main(){
   fabric=color;n=normalMatrix*normal;p=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,fragmentShader:`
  ${rt}
  uniform float fade;
  varying vec3 fabric,n,p;
  void main(){
   vec3 key=mat3(viewMatrix)*sun;
   vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
   float glow=max(0.,dot(normal,key))*solar.y;
   vec3 light=vec3(.68,.75,.83)+vec3(.58,.41,.23)*glow;
   float weave=sin(693.*p.x)*sin(627.*p.y)*.038*(1.-smoothstep(.002,.006,fwidth(p.x)+fwidth(p.y)));
   float sheen=pow(1.-abs(normal.z),3.);
   vec3 result=fabric*(light+weave)+.125*sheen+.07*pow(glow,10.);
   // 夜航保持装备轮廓的辨识度，仍然跟随全局色温与日照变化。
   gl_FragColor=vec4(mix(skylit(result),result,.37),fade);
  }`})}var Mn=class{group=new z;material=jn();sleeve=kn();canopy=new d(An(),this.material);hands=[new d(this.sleeve,this.material),new d(this.sleeve,this.material)];constructor(e){Object.assign(this.material.uniforms,e),this.group.add(...this.hands,this.canopy),this.group.visible=!1}pose(e,t,n,r){if(this.group.visible=e.airborne&&r<.58,!this.group.visible)return;this.material.uniforms.fade.value=1-W(H(r/.58));let i=t.aspect,a=Math.tan(t.fov*Math.PI/360);this.group.scale.set(a,a,1).multiplyScalar(52e-5);let o=Math.min(.98,i*.72),s=H((1.25-i)/.7),c=e.inflation,l=(e.launch===`cloud`?1:W(H((e.elapsed-.13)/1.14)))*(1-W(H(c*2.2))),u=e.elapsed,d=n?0:.014*Math.sin(u*3.5)+.003*Math.sin(u*31);for(let[t,n]of this.hands.entries()){let r=t?1:-1;n.visible=l>.005,n.scale.set(r*o,o,o);let a=r*e.bank;n.position.set(r*(.91*i-.145*o-.14*o*(1-l)),-.53-.045*s-(1-l)*.94+d-.085*a+.06*e.pitch,-1),n.rotation.set(-.14+.2*a,.075*r,r*(.36+.43*s+.26*(1-l)-.1*a),`YXZ`)}let f=this.canopy;if(f.visible=c>.12,f.visible){let t=W(H((c-.12)/.88));f.scale.set(i*U(1.54,1,t),1,1),f.position.set(0,(1-t)*.91-(n?0:.14*Math.sin(t*Math.PI)+d),0),f.rotation.z=(n?.016:.064)*e.bank}}dispose(){this.material.dispose(),this.sleeve.dispose(),this.canopy.geometry.dispose()}},Nn=2*Math.PI,Pn=(e,t)=>{let n=e=>Math.round(H((e&255)*t,0,255));return(n(e>>16)<<16)+(n(e>>8)<<8)+n(e)},Fn=(e,t)=>Math.sign(e)*Math.abs(e)**+t,In=class extends Dn{shell(e,t,n=0,r=1,i=28){this.patch(i,e.length-1,(i,a)=>{let[o,s,c,l=0,u=0]=e[Math.round(a*(e.length-1))],d=i*Nn,f=(.52*Math.sin(48*o+2.9*Math.sin(3*d))+.31*Math.sin(92*o-5*d)+.17*Math.cos(164*o+8*d))*n,p=1+f;return[u+Fn(Math.sin(d),r)*s*p,o,l+Fn(Math.cos(d),r)*c*p,Pn(t,1+f*2)]})}oval(e,t,n,r=1,i=16){this.patch(i,Math.max(6,i/2),(i,a)=>{let o=Nn*i,s=(a-.5)*Math.PI,c=Fn(Math.cos(s),r);return[e[0]+t[0]*Fn(Math.sin(o),r)*c,e[1]+t[1]*Fn(Math.sin(s),r),e[2]+t[2]*Fn(Math.cos(o),r)*c,n]})}cord(e,t,n,r=1,i=9,a=[1,0,0]){let o=e.map(e=>new k(...e)),s=new k(...a),c=o.map((e,n)=>{let r=o[Math.min(n+1,o.length-1)].clone().sub(o[Math.max(n-1,0)]).normalize();Math.abs(r.dot(s))>.999&&s.set(0,Math.abs(r.y)>.93?0:1,+(Math.abs(r.y)>.93));let i=r.clone().cross(s).normalize();return s=i.clone().cross(r).normalize(),{p:e,b:i,a:s,r:typeof t==`number`?t:t[n]}});this.patch(i,o.length-1,(e,t)=>{let{p:i,a,b:s,r:l}=c[Math.round(t*(o.length-1))],u=i.clone().addScaledVector(a,Math.cos(e*Nn)*l).addScaledVector(s,Math.sin(e*Nn)*l*r);return[u.x,u.y,u.z,n]})}band(e,t,n,r,i=n){let a=n=>e.map((e,r)=>U(e,t[r],n));this.cord([e,a(.005),a(.995),t],[3e-5,n,i,3e-5],r,1,14)}};function Ln(e,t,n){return new l({uniforms:{...e.day.uniforms,...n?.uniforms,cloud:{value:e.state.cover},damp:{value:e.state.rain},pattern:{value:t}},vertexColors:!0,side:2,vertexShader:`
  uniform vec3 sun;
  varying vec3 pigment,n,eye,beam,local,world;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   n=normalMatrix*normal;eye=-p.xyz;
   beam=mat3(viewMatrix)*sun;
   local=position;world=(modelMatrix*vec4(position,1.)).xyz;
   float small=1.-smoothstep(.00072,.00096,length(modelMatrix[0].xyz));
   pigment=color*mix(vec3(1.),vec3(.84,.656,.576),small);
   gl_Position=projectionMatrix*p;
  }`,fragmentShader:`
  ${rt}
  ${Je}
  varying vec3 pigment,n,eye,beam,local,world;
  uniform float cloud,damp;
  uniform sampler2D pattern;
  void main(){
   vec3 normal=normalize(n);
   vec3 v=normalize(eye);
   if(dot(v,normal)<0.)normal=-normal;
   float direct=max(0.,dot(normal,beam));
   float top=.5+.5*dot(normal,viewMatrix[1].xyz);
   float rim=pow(1.-abs(dot(normal,v)),3.)*max(0.,.55-.6*dot(v,beam));
   // 纹理随每个部件移动。顺毛方向拉长纹理，远处用 mip 过滤，避免轮廓随着镜头移动闪烁。
   vec2 p=vec2(local.x+.32*local.z-.14*local.y,local.y-.29*local.z);
   float fleck=texture2D(pattern,p*.046).r-.5;
   p.x+=.009*sin(p.x*13.+p.y*6.)+.012*fleck;
   float tuft=texture2D(pattern,p*vec2(.42,.078)).r-.5;
   float hair=texture2D(pattern,p*vec2(3.15,.394)).r-.5;
   float down=texture2D(pattern,(local.zy+.38*local.xx)*vec2(1.71,.72)).r-.5;
   float coat=smoothstep(.31,.72,pigment.r);
   vec3 diffuse=vec3(.635,.687,.738)*(.56+.57*top);
   vec3 key=vec3(.59,.46,.32)*directTint()*sqrt(direct)*(1.-.82*cloud);
   float shade=shadeAtWorld(world+sun*.000049);
   vec3 c=pigment*(diffuse*(.79+.21*shade)+key*shade)*(1.-.17*damp);
   c*=1.+(.19*fleck+.23*tuft+.48*hair+.31*down)*(.39+.61*coat);
   float spec=pow(max(0.,dot(normal,normalize(v+beam))),42.);
   c+=vec3(.116,.11,.105)*spec*(1.-coat)*(1.+.65*damp);
   c-=max(vec3(0.),c-.83)*.43;
   c+=vec3(1.,.82,.52)*rim*(.175-.12*cloud)*shade;
   c+=headlight(pigment,world)*2.;
   gl_FragColor=vec4(skylit(mix(c,vec3(.58,.681,.755),smoothstep(.025,.31,length(eye))*.65)),1.);
  }`})}var Rn=Math.PI*2,zn=11894080,Bn=10052914,Vn=6964013,Hn=3746339,Un=3220769,Wn=1644059;function J(e,t,n,r,i,a,o,s,c=0){e.patch(14,12,(e,l)=>{let u=Rn*l,d=Math.sqrt(1-(2*e-1)**2),f=(2*e-1)*i,p=a*d*Math.cos(u);return[t+f*Math.cos(c)-p*Math.sin(c),n+p*Math.cos(c)+f*Math.sin(c),r+o*d*Math.sin(u),s]})}function Gn(e,t,n){let r=0;for(;r<e.length-2&&t>e[r+1][0];)r++;let i=e[r],a=e[r+1],o=H((t-i[0])/(a[0]-i[0])),s=t=>{let n=e[Math.max(0,r-1)],s=e[Math.min(r+2,e.length-1)],c=(a[0]-i[0])*o*(1-o);return U(i[t],a[t],W(o))+c*((1-o)*(a[t]-n[t])/(a[0]-n[0])-o*(s[t]-i[t])/(s[0]-i[0]))},c=s(1);return[t,U(s(2),c,.5+.5*Math.cos(n)),s(3)*Math.sin(n)]}var Kn=(e,t,n)=>{let r=r=>Math.round(U(e>>r&255,t>>r&255,H(n)))<<r;return r(0)+r(8)+r(16)};function qn(e,t,n,r,i,a,o){let[s,c,l]=t;e.patch(1,3,(e,t)=>{let u=(e-.5)*i*(1-t*t);return[s+t*n[0]+u,c-r*t+Math.sin(t*3.14)*n[1],l+o*(t*n[2]+.0107*Math.sin(t*3.6)+u*.16),Pn(a,1-.19*t)]})}var Jn=[[-.862,.023,-.027,.026],[-.794,.238,-.237,.206],[-.65,.367,-.315,.324],[-.515,.412,-.301,.349],[-.309,.407,-.312,.346],[-.14,.418,-.354,.382],[.065,.459,-.373,.388],[.222,.509,-.351,.374],[.389,.553,-.31,.342],[.484,.541,-.306,.337],[.609,.453,-.259,.289],[.713,.372,-.181,.226],[.798,.114,-.061,.013]];function Yn(e,t,n){return Kn(Kn(Kn(8737067,15583626,H(.47+t*.93+.064*Math.sin(e*16+Math.sin(n*8)))),16772030,W(H((t-.126+e*.11)*2.27))),8868399,.55*W(H((.993-Math.abs(Math.cos(n)))*-121+1))*(t>0))}function Xn(){let e=new In,t=ot(978312);e.patch(84,68,(e,t)=>{let n=Rn*t,[r,i,a]=Gn(Jn,U(-.862,.798,e),n),o=.0041*Math.sin(n*6.62+e*29.6)+.0023*Math.cos(e*77.5);return[r,i+o,a+Math.sin(n)*o,Yn(r,i,n)]});for(let n of[-1,1]){J(e,-.52,-.06,.155*n,.245,.336,.179,12092493,.15),J(e,.405,-.024,.164*n,.205,.36,.203,13539406,.26);for(let r=0;r<2770;r++){let r=.06+t()*2.71,i=-.815+t()*1.535,[a,o,s]=Gn(Jn,i,r*n),c=H((r-1.15)*1.26),l=Math.exp(-((i-.35)**2)*16),u=(.045+.074*t()+.163*c)*(.64+.46*t())*(1-.23*l),d=(.026+.063*t())*(.31+.75*Math.cos(r)),f=Pn(Yn(i,o,r),.84+t()*.28);qn(e,[a,o,s],[-.017-t()*.048,-.007-t()*.01,d],u,.003+t()*.014,f,n)}for(let r=0;r<207;r++)qn(e,Gn(Jn,-.73+t()*1.18,t()*.22*n),[-.057,.027,.022],.004,.004,r%3?9986361:15121788,n)}return e.build()}var Zn=[[-.17,.301,-.264,.228],[-.018,.345,-.273,.304],[.104,.307,-.264,.27],[.26,.253,-.247,.205],[.366,.266,-.234,.21],[.452,.253,-.206,.195],[.537,.228,-.196,.188],[.606,.19,-.201,.179],[.674,.146,-.212,.155],[.755,.081,-.247,.136],[.838,-.016,-.31,.143],[.925,-.125,-.348,.134],[.975,-.19,-.337,.096],[.997,-.244,-.272,.012]];function Qn(e,t,n){let r=.052*Math.cos(3*n)+.03*Math.sin(n*6.9+t*11),i=H((e-.63+.07*Math.sin(n*4.71)-t*.23)*4.66);return Kn(Kn(Kn(12222787,16771506,H(.5+1.65*t+r)),5321507,i),2892321,H((e-.83-.031*Math.cos(n*3.1)-t*.19)*9))}function $n(){let e=new In,t=ot(48226);e.patch(88,64,(e,t)=>{let n=t*Rn,[r,i,a]=Gn(Zn,U(-.17,.997,e),n);return[r,i,a,Qn(r,i,n)]});for(let n of[-1,1]){for(let r=0;r<1310;r++){let r=-.079+t()*.932,i=t()*2.8,[a,o,s]=Gn(Zn,r,i*n);if(r>.493&&r<.679&&i>1.04&&i<1.77)continue;let c=H((.59-r)*3),l=(.023+t()*.027)*(1+2.2*c),u=Pn(Qn(r,o,i),.81+t()*.33);qn(e,[a,o,s],[-.029-t()*.024,-.004,.014+.031*Math.cos(i)],l,.003+t()*.007,u,n)}J(e,.92,-.205,.097*n,.067,.047,.034,3023649,-.701),J(e,.936,-.198,.118*n,.045,.018,.019,1052435,-.69),e.cord([[.89,-.178,.132*n],[.915,-.167,.131*n],[.942,-.193,.126*n],[.967,-.221,.113*n]],[.002,.005,.004,.002],6441536),e.cord([[.782,-.224,.084*n],[.831,-.263,.107*n],[.9,-.298,.122*n],[.959,-.309,.101*n],[.986,-.294,0]],.0046,Wn);for(let r=0;r<27;r++){let r=.84+.104*t(),i=-.229-.053*t(),a=(.102+.029*t())*n;e.cord([[r,i,a],[r+.009,i-.013,a+.018*n],[r+.015,i-.035,a+.028*n]],[.001,74e-5,12e-5],14071680,1,4)}J(e,.579,.038,.168*n,.079,.056,.02,7750946,-.26),J(e,.592,.044,.185*n,.05,.027,.013,3679266,-.24),J(e,.597,.045,.196*n,.028,.02,.011,1774353,-.14),J(e,.6,.046,.204*n,.018,.016,.004,8933412,-.14),J(e,.6,.046,.208*n,.016,.006,.002,526353,-.16),J(e,.609,.055,.21*n,.004,.003,.002,16247751),e.cord([[.527,.074,.171*n],[.568,.086,.19*n],[.615,.078,.182*n],[.664,.047,.145*n]],[.007,.022,.018,.004],14000463),e.patch(23,24,(e,t)=>{let r=Rn*t,i=Math.sqrt(Math.sin(Math.PI*e)),a=Math.cos(r)>.06;return[.359-.139*e+.033*Math.cos(r)*i,.056+.034*e+.069*Math.sin(r)*i,n*(.126+.273*e+.022*i*Math.cos(r)),a?9986869:14264675]}),e.patch(76,24,(e,t)=>{let r=Rn*t,i=.078*(1-e**1.45)*(.975+.039*Math.cos(e*138)),a=2.73*e-.24,o=.469+.027*Math.sin(Math.PI*e)-.113*e**2,s=.174-.045*Math.sin(4.8*e)+.197*e**2,c=.095+.261*Math.sin(2.376*e),l=Kn(7492675,2104089,H(e*1.62));return[o+i*Math.cos(r),s+i*Math.sin(r)*Math.cos(a),n*(c-i*Math.sin(r)*Math.sin(a)),Pn(l,1+.142*Math.cos(e*138))]})}return J(e,.857,-.308,0,.132,.036,.084,3614243,-.31),e.build()}function er(e){let t=new Dn;return t.patch(18,13,(t,n)=>{let r=Rn*n,i=e?.156*(1-.48*t)+.027*Math.sin(4*t):.067-.018*Math.sin(t*3.37),a=e?t<.3?zn:t<.7?Bn:Vn:t<.4?Vn:Hn;return[i*1.12*Math.cos(r),.081-1.147*t,i*Math.sin(r),a]}),t.build()}function tr(){let e=new Dn,t=new Dn;J(e,-.058,-.106,0,.046,.175,.043,zn,-.34),J(e,-.113,-.249,0,.049,.084,.051,Bn,-.13);for(let e of[-1,1])J(t,.026,.044,.035*e,.093,.047,.037,Un,-.076);return{body:Xn(),head:$n(),tail:e.build(),upper:er(!0),lower:er(!1),foot:t.build()}}var nr=3285537,rr=5257259,ir=12419134,ar=8609860;function or(e,t,n,r,i,a,o,s,c=0,l=!1){let u=Math.hypot(r,i);e.patch(8,10,(e,d)=>{let f=2*e-1,p=(l?.022:.006)*d*d,m=f*(a*(1-.28*d)*(1-.73*d**7)*Math.sqrt(1-d**16))*(f>0?.82:1.12)+p,h=c+.009*(1-f*f)+s*d*d-.003*f,g=.97+.073*Math.cos(55*d-15*Math.abs(f)),_=Kn(o,1445650,(d-.64)*2.57);return[t+d*r+m*i/u,h,n+d*i-m*r/u,f===0?Kn(_,ar,.44):Pn(_,g)]})}function sr(){let e=new In,t=new Dn,n=new Dn,r=new Dn,i=ot(12741);e.patch(43,28,(e,t)=>{let n=(.074+.041*Math.sin(e*Math.PI))*Math.sqrt(1-(2*e-1)**6),r=-.312+.637*e,i=Rn*t,a=.044-.068*Math.sin(e*3.68)+n*Math.cos(i),o=Kn(rr,nr,.5-.46*Math.cos(i)+.35*e);return[n*Math.sin(i),a,r,o]}),J(e,0,.052,-.198,.086,.088,.138,10249516),J(e,0,.057,-.277,.077,.076,.081,6109474);for(let t=0;t<362;t++){let t=Rn*i(),n=-.293+.43*i(),r=n<-.133,a=(r?.075:.101)*(.96+.13*i()),o=r?.059:-.008,s=Pn(r?Kn(ir,5847589,.38-.44*Math.cos(t)):rr,.71+.53*i());e.patch(2,3,(e,i)=>{let c=t+(e-.5)*.29*(1-i*i),l=a+.009*Math.sin(i*Math.PI);return[l*Math.sin(c),o+l*Math.cos(c)-(r?.027:.009)*i,n+.071*i,s]})}for(let t of[-1,1]){J(e,t*.058,.073,-.306,.016,.021,.027,2563097),J(e,t*.069,.072,-.315,.011,.012,.015,12482861),J(e,t*.077,.072,-.317,.007,.009,.01,Wn),J(e,t*.083,.075,-.32,.0026,.003,.0024,16772547),e.cord([[.058*t,.088,-.328],[.078*t,.099,-.307],[.073*t,.094,-.264]],[.009,.01,.005],9527859),e.cord([[t*.047,.049,-.306],[t*.038,.042,-.353],[t*.023,.039,-.378]],[.004,.009,.005],13866545),J(e,t*.054,-.072,.137,.034,.044,.081,rr);for(let n=0;n<3;n++)e.cord([[t*.046,-.091,.163],[t*(.044+.009*n),-.093,.208],[t*(.043+.008*n),-.098,.24],[t*.046,-.078,.254]],[.008,.007,.005,.001],n===2?4203800:10052654)}e.patch(23,18,(e,t)=>{let n=.036*Math.sqrt(1-e**2);return[n*Math.cos(Rn*t),.06-.078*e**4+n*.78*Math.sin(Rn*t),-.319-.096*e+.024*e**6,e<.37?15180086:e<.53?8348738:3156520]});for(let e=-5;e<=5;e++){let t=e/5;or(r,.041*t,0,.14*t,.32-.047*t*t,.033,e%2?nr:rr,-.031,0),or(r,.024*t,0,.103*t,.162-.028*t*t,.026,ar,-.019,.014)}t.patch(27,20,(e,t)=>{let n=t*Rn,r=.124+.034*Math.sin(Math.PI*e);return[e*.54,.038*Math.sin(n)*(1-.52*e)+.021*Math.sin(3*e),r*Math.cos(n)-.065*e,Math.cos(n)>.25?nr:Math.cos(n)<-.67?ar:rr]});for(let e=0;e<16;e++){let n=e/15;or(t,n*.522,.009-.063*n,.021+.059*n,.23-.034*n*n,.036,Pn(rr,.79+.24*i()),-.018)}for(let e of[-1,1])for(let n=0;n<3;n++)for(let r=0;r<21;r++){let a=(r+.21*n)/21,o=.024-.062*a-.052*n,s=e*(.026+n*.009)+.015*Math.sin(Math.PI*a),c=Kn(4796967,9003067,i()*.63+n*.12);or(t,a*.518,o,.054,.14-.024*n,.025,c,-.016*e,s)}n.patch(16,14,(e,t)=>{let n=.142-.086*e;return[e*.232,.023*Math.sin(Math.PI*t),-.04*e+n*(2*t-1),t<.5?ar:rr]});for(let e=0;e<10;e++){let t=e/9;or(n,.085*(1-t),-.099+.195*t,.396+.102*Math.sin(t*4.66)-.247*t*t,-.156+.346*Math.sin(t*1.916),.044,e<6?nr:rr,.095*(1-t)-.019,0,!0)}for(let e of[-1,1])for(let t=0;t<2;t++)for(let r=0;r<16;r++){let a=r/15;or(n,.033+.028*t,-.11+.213*a,.214-.05*t,-.016+.143*a,.028,Pn(rr,.85+i()*.55),.017*(1-a),(.022+t*.01)*e)}return{body:e.build(),arm:t.build(),hand:n.build(),tail:r.build()}}var cr=new k(0,-1,0);function lr(e,t,n,r){r.subVectors(n,t),e.position.copy(t),e.scale.y=r.length(),e.quaternion.setFromUnitVectors(cr,r.normalize())}function ur(e,t){let n=new z,r=new d(e.body,t),i=new d(e.head,t),a=new d(e.tail,t);n.add(r),r.add(i,a),i.position.set(.39,.144,0),a.position.set(-.772,.14,0);let o=Array.from({length:4},()=>{let r=new d(e.upper,t),i=new d(e.lower,t),a=new d(e.foot,t);return n.add(r,i,a),{upper:r,lower:i,foot:a}}),s=new nt,c=new k,l=new k,u=new k,f=new k;function p(e,t,d,p,m,h){let{p:g,watch:_}=s.sample(e,t,d,p,h),v=g.cycle;n.position.copy(g.center),n.rotation.y=-g.yaw,n.scale.setScalar(g.unit);let y=.014*Math.cos(4*Math.PI*g.gait)+.008*Math.sin(v*1.94);r.position.y=.937+y,r.rotation.z=.85*Math.atan(g.slope),r.rotation.x=-.21*Math.atan(g.across);let b=g.feeding*(1-_),x=-1.095+H(g.ground(1.05,0)-g.slope*.85,-.09,.12),S=(g.center.z-p.z)*Math.cos(g.yaw)-(g.center.x-p.x)*Math.sin(g.yaw);i.rotation.set(0,.084*Math.cos(v*1.52)+.46*_*H(S*350,-1,1),U(.158,x,b)+.038*Math.cos(v*2.62),`ZYX`),a.rotation.x=.16*Math.cos(v*2.7)+.58*Math.sin(v*7.2)*(.5+.5*Math.cos(v*1.38))**8;for(let e=0;e<4;e++){let{upper:n,lower:r,foot:i}=o[e],a=s.planted(g,t.radius/t.size,e);c.set(a.hip,.84+y+a.hip*g.slope*.82+a.width*g.across*.21,a.width),u.set(a.x,a.y+.084,a.z),l.lerpVectors(c,u,.53),l.x+=(e<2?.047:-.127)-a.lift*.91,lr(n,c,l,f),lr(r,l,u,f),i.position.set(a.x,a.y,a.z),i.rotation.z=Math.atan(g.slope),i.rotation.x=-Math.atan(g.across)}m.set(g.center.x,g.center.z,Math.cos(g.yaw)/g.unit,Math.sin(g.yaw)/g.unit)}return{root:n,pose:p}}function dr(e,t,n,r,i){let a=t?.start??i??e.center,o=t?.start.heading??e.heading;if(r===2&&t){let n=t.elapsed,r=51*n-13.5,i=Math.max(0,n-4.5),s=H((n-2.6)/2.7),c=5.15-1.35*Math.sin(1.13*n)-13*W(s)-Math.max(0,n-5.3)*3,l=a.x+.001*(Math.sin(o)*r+Math.cos(o)*c),u=a.z+.001*(-Math.cos(o)*r+Math.sin(o)*c),d=e.field.height(a.x,a.z)+.001*(cn+6.5-18.5*n+17*(i+Math.exp(-i)-1));return{x:l,y:Math.max(e.field.height(l,u)+.017,d),z:u,yaw:o-.14*Math.sin(s*Math.PI)-.031*Math.cos(1.13*n),roll:.27*Math.sin(n*1.54),pitch:-.35+.32*(1-Math.exp(-i))}}let s=t?.launch===`cloud`&&!e.landing&&r<2,c=e.landing?e.center:a,l=e.landing?e.heading:o,u=s?r?70:17:r?71:35,d=s?r?9:-6:r?9:-13,f=s?r?17:10.8:r?33:17.3,p=r%2?-1:1,m=p*(s?r?.59:.81:r?.34:.54),h=(s?2.47:2.3)+r*2.63+m*n,g=(u+Math.cos(h)*f)*.001,_=(d+Math.sin(h)*f)*.001,v=c.x+Math.sin(l)*g+Math.cos(l)*_,y=c.z-Math.cos(l)*g+Math.sin(l)*_,b=e.field.height(c.x,c.z),x=s?cn-(r?29:9):r?23:6.8,S=e.field.height(v,y),C=t?0:.013*H((3.2-S)*4.5);return{x:v,y:Math.max(S+.006+C,b+C+.001*(x+1.54*Math.sin(h+.91)+.63*Math.sin(n*1.21+r))),z:y,yaw:l+h+p*Math.PI/2,roll:-p*Math.atan(m*m*f/9.81)*.8+.052*Math.cos(h*3.18),pitch:.042+.055*Math.sin(.59*n)}}function fr(e,t){let n=new z,r=new d(e.tail,t);n.scale.setScalar(.001),r.position.z=.182,n.add(new d(e.body,t),r);let i=[-1,1].map(r=>{let i=new d(e.arm,t),a=new d(e.hand,t);return i.position.set(.042*r,.017,-.054),i.scale.x=r,a.position.set(.535,0,-.068),i.add(a),n.add(i),{arm:i,hand:a,side:r}}),a,o;function s(e,t,s,c,l){if(a!==e&&(a=e,o=e.center),!t&&o&&Math.hypot(o.x-l.x,o.z-l.z)>.46+c*.085){let e=e=>Math.round((e-c*.203)/.41)*.41+c*.203;o={x:e(l.x),z:e(l.z)}}let u=dr(e,t,s,c,o),d=s+c*4.26;n.position.set(u.x,u.y,u.z),n.rotation.set(u.pitch,-u.yaw,u.roll,`YXZ`);let f=c===2?.05:W(H((Math.cos(d*.84)-.41)*2.1)),p=d*14;for(let{arm:e,hand:t,side:n}of i)e.rotation.z=n*(.162+.037*Math.sin(d*2.22)+.64*f*Math.sin(p))-.069*u.roll,t.rotation.z=-.105+.36*f*Math.sin(p-.84)+.073*n*u.roll,e.rotation.x=.061*Math.sin(p-.74)*f,t.rotation.y=-.061-.19*f*(1-Math.cos(p));r.scale.x=1+.29*Math.abs(u.roll)+.22*f,r.rotation.x=.094+.062*Math.cos(d*1.29),r.rotation.z=-.4*u.roll}return{root:n,pose:s}}var pr=class{group=new z;light;mammal=tr();bird=sr();herd;birds;shadows;constructor(e,t,n,r){this.light=Ln(e,n,r),this.shadows=t,this.herd=t.map(()=>ur(this.mammal,this.light)),this.birds=Array.from({length:3},()=>fr(this.bird,this.light));for(let e of[...this.herd,...this.birds])this.group.add(e.root);this.group.traverse(e=>{e instanceof d&&e.layers.enable(2)})}show(e,t,n,r,i,a,o,s=Xe[e.index]){this.group.visible=r.wildlife,this.light.uniforms.cloud.value=r.state.cover,this.light.uniforms.damp.value=r.state.rain;for(let c=0;c<this.herd.length;c++){let l=this.herd[c],u=s[c],d=this.shadows[c];l.root.visible=!!(r.wildlife&&!t&&u&&(!a||c<2)),l.root.visible?l.pose(e,u,i,n,d,o):d.set(0,0,0,0)}for(let o=0;o<this.birds.length;o++){let s=this.birds[o],c=t?.launch===`cloud`&&t.airborne&&t.elapsed<22;s.root.visible=r.wildlife&&(o===2?c:!a||!o),s.root.visible&&s.pose(e,t,i,o,n)}}subjects(e,t,n){if(!this.group.visible)return;let r=e=>e.filter(e=>e.root.visible).sort((e,n)=>e.root.position.distanceToSquared(t)-n.root.position.distanceToSquared(t))[0]?.root,i=r(this.herd),a=r(this.birds);i&&i.position.distanceTo(t)<.074&&e.subject(`羚牛`,i,[1.46,1.28,3.34],[.2,.83,0],36,n),a&&a.position.distanceTo(t)<.19&&e.subject(`金雕`,a,[1.73,1.03,-2.81],[0,0,0],29,n)}dispose(){for(let e of[...Object.values(this.mammal),...Object.values(this.bird)])e.dispose();this.light.dispose()}},mr=new O,hr=new k,gr=class extends h{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type=`LineSegmentsGeometry`,this.setIndex([0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5]),this.setAttribute(`position`,new D([-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],3)),this.setAttribute(`uv`,new D([-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],2))}applyMatrix4(e){let t=this.attributes.instanceStart,n=this.attributes.instanceEnd;return t!==void 0&&(t.applyMatrix4(e),n.applyMatrix4(e),t.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(e){let t;e instanceof Float32Array?t=e:Array.isArray(e)&&(t=new Float32Array(e));let n=new r(t,6,1);return this.setAttribute(`instanceStart`,new g(n,3,0)),this.setAttribute(`instanceEnd`,new g(n,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(e){let t;e instanceof Float32Array?t=e:Array.isArray(e)&&(t=new Float32Array(e));let n=new r(t,6,1);return this.setAttribute(`instanceColorStart`,new g(n,3,0)),this.setAttribute(`instanceColorEnd`,new g(n,3,3)),this}fromWireframeGeometry(e){return this.setPositions(e.attributes.position.array),this}fromEdgesGeometry(e){return this.setPositions(e.attributes.position.array),this}fromMesh(e){return this.fromWireframeGeometry(new ne(e.geometry)),this}fromLineSegments(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new O);let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;e!==void 0&&t!==void 0&&(this.boundingBox.setFromBufferAttribute(e),mr.setFromBufferAttribute(t),this.boundingBox.union(mr))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new y),this.boundingBox===null&&this.computeBoundingBox();let e=this.attributes.instanceStart,t=this.attributes.instanceEnd;if(e!==void 0&&t!==void 0){let n=this.boundingSphere.center;this.boundingBox.getCenter(n);let r=0;for(let i=0,a=e.count;i<a;i++)hr.fromBufferAttribute(e,i),r=Math.max(r,n.distanceToSquared(hr)),hr.fromBufferAttribute(t,i),r=Math.max(r,n.distanceToSquared(hr));this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&console.error(`THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.`,this)}}toJSON(){}};N.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new R},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}},re.line={uniforms:ie.merge([N.common,N.fog,N.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		float trimSegmentAlpha( const in vec4 start, const in vec4 end ) {

			// compute the interpolation factor needed to trim the segment so it terminates
			// between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column

			// we need different nearEstimate formula for reversed and default depth buffer
			// a is positive with a reversed depth buffer so it can be used for controlling the code flow
			float nearEstimate = ( a > 0.0 ) ? ( - b / ( a + 1.0 ) ) : ( - 0.5 * b / a );

			return ( nearEstimate - start.z ) / ( end.z - start.z );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef USE_DASH

				float lineDistanceStart = dashScale * instanceDistanceStart;
				float lineDistanceEnd = dashScale * instanceDistanceEnd;

			#endif

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( start, end );
					end.xyz = mix( start.xyz, end.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceEnd = mix( lineDistanceStart, lineDistanceEnd, alpha );

					#endif

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( end, start );
					start.xyz = mix( end.xyz, start.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceStart = mix( lineDistanceEnd, lineDistanceStart, alpha );

					#endif

				}

			}

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? lineDistanceStart : lineDistanceEnd;
				vUv = uv;

			#endif

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = perspective ? normalize( mix( start.xyz, end.xyz, 0.5 ) ) : vec3( 0.0, 0.0, - 1.0 );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;

				// only shift the depth of vertices in front of the camera (#35137)
				if ( clip.w > 0.0 ) clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				float len;

				if ( isOrthographic ) {

					// View rays are parallel to the z axis so the distance reduces to camera-space XY
					vec2 lineDir = worldEnd.xy - worldStart.xy;
					float t = clamp( dot( worldPos.xy - worldStart.xy, lineDir ) / dot( lineDir, lineDir ), 0.0, 1.0 );
					len = length( worldStart.xy + lineDir * t - worldPos.xy );

				} else {

					// Find the closest points on the view ray and the line segment
					vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
					vec3 lineDir = worldEnd - worldStart;
					vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

					vec3 p1 = worldStart + lineDir * params.x;
					vec3 p2 = rayEnd * params.y;
					vec3 delta = p1 - p2;
					len = length( delta );

				}

				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};var _r=class extends l{constructor(e){super({type:`LineMaterial`,uniforms:ie.clone(re.line.uniforms),vertexShader:re.line.vertexShader,fragmentShader:re.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(e)}get color(){return this.uniforms.diffuse.value}set color(e){this.uniforms.diffuse.value=e}get worldUnits(){return`WORLD_UNITS`in this.defines}set worldUnits(e){e===!0!==this.worldUnits&&(this.needsUpdate=!0),e===!0?this.defines.WORLD_UNITS=``:delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(e){this.uniforms.linewidth&&(this.uniforms.linewidth.value=e)}get dashed(){return`USE_DASH`in this.defines}set dashed(e){e===!0!==this.dashed&&(this.needsUpdate=!0),e===!0?this.defines.USE_DASH=``:delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(e){this.uniforms.dashScale.value=e}get dashSize(){return this.uniforms.dashSize.value}set dashSize(e){this.uniforms.dashSize.value=e}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(e){this.uniforms.dashOffset.value=e}get gapSize(){return this.uniforms.gapSize.value}set gapSize(e){this.uniforms.gapSize.value=e}get opacity(){return this.uniforms.opacity.value}set opacity(e){this.uniforms&&(this.uniforms.opacity.value=e)}get resolution(){return this.uniforms.resolution.value}set resolution(e){this.uniforms.resolution.value.copy(e)}get alphaToCoverage(){return`USE_ALPHA_TO_COVERAGE`in this.defines}set alphaToCoverage(e){this.defines&&(e===!0!==this.alphaToCoverage&&(this.needsUpdate=!0),e===!0?this.defines.USE_ALPHA_TO_COVERAGE=``:delete this.defines.USE_ALPHA_TO_COVERAGE)}},vr=new x,yr=new k,br=new k,Y=new x,X=new x,xr=new x,Sr=new k,Cr=new A,Z=new a,wr=new k,Tr=new O,Er=new y,Dr=new x,Or,kr;function Ar(e,t,n){return Dr.set(0,0,-t,1).applyMatrix4(e.projectionMatrix),Dr.multiplyScalar(1/Dr.w),Dr.x=kr/n.width,Dr.y=kr/n.height,Dr.applyMatrix4(e.projectionMatrixInverse),Dr.multiplyScalar(1/Dr.w),Math.abs(Math.max(Dr.x,Dr.y))}function jr(e,t){let n=e.matrixWorld,r=e.geometry,i=r.attributes.instanceStart,a=r.attributes.instanceEnd,o=Math.min(r.instanceCount,i.count);for(let r=0,s=o;r<s;r++){Z.start.fromBufferAttribute(i,r),Z.end.fromBufferAttribute(a,r),Z.applyMatrix4(n);let o=new k,s=new k;Or.distanceSqToSegment(Z.start,Z.end,s,o),s.distanceTo(o)<kr*.5&&t.push({point:s,pointOnLine:o,distance:Or.origin.distanceTo(s),object:e,face:null,faceIndex:r,uv:null,uv1:null})}}function Mr(e,n,r){let i=n.projectionMatrix,a=e.material.resolution,o=e.matrixWorld,s=e.geometry,c=s.attributes.instanceStart,l=s.attributes.instanceEnd,u=Math.min(s.instanceCount,c.count),d=-n.near;Or.at(1,xr),xr.w=1,xr.applyMatrix4(n.matrixWorldInverse),xr.applyMatrix4(i),xr.multiplyScalar(1/xr.w),xr.x*=a.x/2,xr.y*=a.y/2,xr.z=0,Sr.copy(xr),Cr.multiplyMatrices(n.matrixWorldInverse,o);for(let n=0,s=u;n<s;n++){if(Y.fromBufferAttribute(c,n),X.fromBufferAttribute(l,n),Y.w=1,X.w=1,Y.applyMatrix4(Cr),X.applyMatrix4(Cr),Y.z>d&&X.z>d)continue;if(Y.z>d){let e=Y.z-X.z,t=(Y.z-d)/e;Y.lerp(X,t)}else if(X.z>d){let e=X.z-Y.z,t=(X.z-d)/e;X.lerp(Y,t)}Y.applyMatrix4(i),X.applyMatrix4(i),Y.multiplyScalar(1/Y.w),X.multiplyScalar(1/X.w),Y.x*=a.x/2,Y.y*=a.y/2,X.x*=a.x/2,X.y*=a.y/2,Z.start.copy(Y),Z.start.z=0,Z.end.copy(X),Z.end.z=0;let s=Z.closestPointToPointParameter(Sr,!0);Z.at(s,wr);let u=t.lerp(Y.z,X.z,s),f=u>=-1&&u<=1,p=Sr.distanceTo(wr)<kr*.5;if(f&&p){Z.start.fromBufferAttribute(c,n),Z.end.fromBufferAttribute(l,n),Z.start.applyMatrix4(o),Z.end.applyMatrix4(o);let t=new k,i=new k;Or.distanceSqToSegment(Z.start,Z.end,i,t),r.push({point:i,pointOnLine:t,distance:Or.origin.distanceTo(i),object:e,face:null,faceIndex:n,uv:null,uv1:null})}}}var Nr=class extends d{constructor(e=new gr,t=new _r({color:Math.random()*16777215})){super(e,t),this.isLineSegments2=!0,this.type=`LineSegments2`}computeLineDistances(){let e=this.geometry,t=e.attributes.instanceStart,n=e.attributes.instanceEnd,i=new Float32Array(2*t.count);for(let e=0,r=0,a=t.count;e<a;e++,r+=2)yr.fromBufferAttribute(t,e),br.fromBufferAttribute(n,e),i[r]=r===0?0:i[r-1],i[r+1]=i[r]+yr.distanceTo(br);let a=new r(i,2,1);return e.setAttribute(`instanceDistanceStart`,new g(a,1,0)),e.setAttribute(`instanceDistanceEnd`,new g(a,1,1)),this}raycast(e,t){let n=this.material.worldUnits,r=e.camera;if(r===null&&!n&&console.error(`LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.`),n===!1&&(this.material.resolution.x===0||this.material.resolution.y===0))return;let i=e.params.Line2===void 0?0:e.params.Line2.threshold||0;Or=e.ray;let a=this.matrixWorld,o=this.geometry,s=this.material;kr=s.linewidth+i,o.boundingSphere===null&&o.computeBoundingSphere(),Er.copy(o.boundingSphere).applyMatrix4(a);let c;if(c=n?kr*.5:Ar(r,Math.max(r.near,Er.distanceToPoint(Or.origin)),s.resolution),Er.radius+=c,Or.intersectsSphere(Er)===!1)return;o.boundingBox===null&&o.computeBoundingBox(),Tr.copy(o.boundingBox).applyMatrix4(a);let l;l=n?kr*.5:Ar(r,Math.max(r.near,Tr.distanceToPoint(Or.origin)),s.resolution),Tr.expandByScalar(l),Or.intersectsBox(Tr)!==!1&&(n?jr(this,t):Mr(this,r,t))}onBeforeRender(e){let t=this.material.uniforms;t&&t.resolution&&(e.getViewport(vr),this.material.uniforms.resolution.value.set(vr.z,vr.w))}},Pr=class extends gr{constructor(){super(),this.isLineGeometry=!0,this.type=`LineGeometry`}setPositions(e){let t=e.length-3,n=new Float32Array(2*t);for(let r=0;r<t;r+=3)n[2*r]=e[r],n[2*r+1]=e[r+1],n[2*r+2]=e[r+2],n[2*r+3]=e[r+3],n[2*r+4]=e[r+4],n[2*r+5]=e[r+5];return super.setPositions(n),this}setColors(e){let t=e.length-3,n=new Float32Array(2*t);for(let r=0;r<t;r+=3)n[2*r]=e[r],n[2*r+1]=e[r+1],n[2*r+2]=e[r+2],n[2*r+3]=e[r+3],n[2*r+4]=e[r+4],n[2*r+5]=e[r+5];return super.setColors(n),this}setFromPoints(e){let t=e.length-1,n=new Float32Array(6*t);for(let r=0;r<t;r++)n[6*r]=e[r].x,n[6*r+1]=e[r].y,n[6*r+2]=e[r].z||0,n[6*r+3]=e[r+1].x,n[6*r+4]=e[r+1].y,n[6*r+5]=e[r+1].z||0;return super.setPositions(n),this}fromLine(e){let t=e.geometry;return this.setPositions(t.attributes.position.array),this}},Fr=class extends Nr{constructor(e=new Pr,t=new _r({color:Math.random()*16777215})){super(e,t),this.isLine2=!0,this.type=`Line2`}},Ir=16757282,Lr=16736791,Rr=12466966,zr=16774622,Br=1122351,Vr=2111050,Hr=5796224,Ur=2*Math.PI;function Wr(){let e=new Dn;e.patch(44,44,(e,t)=>{let n=U(-.66,.228,e),r=t*Ur,i=1-.27*W(H((e-.25)*2)),a=Math.sqrt(1-(2*e-1)**8),o=.238*i*a*Math.cos(r);return[o,.125*a*Math.sin(r),n,Math.abs(o)<.14?Vr:e>.45&&e<.51?zr:Lr]}),e.patch(46,48,(e,t)=>{let n=t*Ur,r=(1-(2*e-1)**10)**.28,i=e=>Math.sign(e)*Math.abs(e)**.55,a=.161*r*i(Math.cos(n))*(1-.15*e),o=U(-.53,.105,e),s=.126+.093*r*i(Math.sin(n)),c=Math.abs(a),l=Math.abs(e-.38-c*1.44);return[a,s,o,c>.144?Br:c>.13?Ir:c>.115?Vr:l<.04?zr:l<.11?Lr:e<.15||e>.86?Vr:Br]}),e.patch(42,56,(e,t)=>{let n=t*Ur,r=Math.sqrt(1-(e*2-1)**2),i=.147*r*Math.cos(n),a=-.722+.177*(e*2-1),o=.061+.156*r*Math.sin(n),s=Math.abs(i);return[i,o,a,o<.055&&e<.69?Br:e>.84?Vr:s<.019?Lr:s<.031?Br:s>.121?Vr:zr]});for(let t of[-1,1]){for(let n=0;n<5;n++)e.patch(6,28,(e,r)=>{let i=(n+e)/5,a=(.122+.215*r)*i,o=.045+.914*r-.062*(1-i*i)*r,s=-.012+r**3*.106+.04*On(e)*r,c=e===0?Rr:n===0?Vr:r>.9?Br:r>.805?zr:n===3?Ir:Lr;return[t*a,s,o,c]});e.patch(54,28,(e,n)=>{let r=n*Ur,i=(.103-.038*e)*(1+.035*Math.sin(e*68+r*2)),a=.095+.27*e+.014*Math.sin(Math.PI*e),o=.014+.119*e**4,s=.048+.964*e,c=e-.25*Math.cos(r)*.08,l=c>.85?Br:c>.801?zr:c>.63?Lr:Math.cos(r)>.27?Br:Math.cos(r)>.04?zr:Vr;return[t*(a+i*Math.cos(r)),o+i*Math.sin(r),s,l]}),e.patch(26,28,(e,n)=>{let r=Math.sqrt(1-(e*2-1)**6),i=n*Ur;return[t*(.362+.068*r*Math.cos(i)),.174-.25*e,.966+.114*r*Math.sin(i),e>.9?Hr:n>.09&&n<.36?Br:Vr]})}return e.build()}function Gr(){let e=new Dn;for(let t=0;t<12;t++)e.patch(8,36,(e,n)=>{let r=(t+e)/12,i=.303*r+n*(1.28-.23*r),a=U(.697*r,.125+.175*r,n)+Math.sin(n*Math.PI)*U(-.057,.035,r),o=.014-.028*r+.021*On(e)+.087*n**4+.035*Math.sin(n*Math.PI),s=r+.48*n;return[a,o,i,e===0?Rr:s>1.17?Br:s>1.08?zr:s>.97?Ir:s>.44?Lr:s>.35?zr:Vr]});return e.patch(64,30,(e,t)=>{let n=t*Ur,r=(.099-.054*e)*(.985+.032*Math.cos(60*e+2*n)),i=U(-.039,.7,e),a=.002+.012*Math.sin(Math.PI*e),o=.31*e-.034*Math.sin(Math.PI*e);return[i,a+r*Math.sin(n),o+r*Math.cos(n),e>.91?Br:e>.84?zr:e>.76?Vr:e<.16?Ir:Lr]}),e.patch(22,20,(e,t)=>{let n=t*Ur,r=Math.sqrt(1-(2*e-1)**6);return[.667+.166*e,-.02*e+.037*r*Math.sin(n),.301+.077*e+.057*r*Math.cos(n),e<.2?Br:e<.35?Lr:Vr]}),e.build()}function Kr(){let e=new Dn,t=e=>5.42-.134*e*e,n=[Br,Vr,zr,Ir,Lr,Lr,Lr,zr,zr,Lr,Lr,Lr,Ir,zr,Vr,Br];for(let[r,i]of n.entries())e.patch(9,28,(e,n)=>{let a=(r+e-8)*.43,o=-1.57+2.12*n+.06*a*a;return[a,t(a)+.127*On(e)+.26*On(n)-.19*n,o,e===0||n===1?Br:n<.1?Ir:i]}),e.patch(8,3,(e,n)=>{let a=(r+e-8)*.43;return[a,t(a)+.127*On(e)-.18-.24*n,.55+.06*a*a-.24*n,n>.17?Br:i]});for(let n of[-1,1])for(let r=0;r<8;r++)e.patch(1,1,(e,i)=>{let a=r*.43+.22,o=.015*a*a+(r%2==0?.22:-.78);return[n*(U(.32,a,i)+.009*(e-.5)),U(.68,t(a)+.15,i),U(-.122,o,i),r===7?Ir:Vr]});return e.build()}var qr=class{group=new z;spine=new z;cloth=jn();torso=new d(Wr(),this.cloth);sleeve=Gr();arms=[new d(this.sleeve,this.cloth),new d(this.sleeve,this.cloth)];canopy=new d(Kr(),this.cloth);constructor(e){Object.assign(this.cloth.uniforms,e),this.spine.add(this.torso,...this.arms),this.group.add(this.spine,this.canopy),this.group.scale.setScalar(.001),this.group.visible=!1}pose(e,t,n){if(this.group.visible=t>.38,!this.group.visible)return;let r=e.flight,i=r.inflation;this.cloth.uniforms.fade.value=W(H((t-.38)/.49)),this.group.position.copy(r.position),this.group.position.y+=92e-5,this.group.rotation.y=-r.heading-e.look;let a=n?0:Math.sin(r.elapsed*4.1)*.018;this.spine.rotation.set(U(-.183-.25*r.pitch+a,1.48,i),0,-r.bank*U(.82,.22,i),`ZXY`);for(let[e,t]of this.arms.entries()){let n=e?1:-1;t.position.set(n*.175,0,-.462),t.scale.set(n,1,1-.87*i),t.rotation.set(0,n*1.27*i,n*(.037+a)-r.bank*.16,`ZXY`)}this.canopy.visible=i>.03,this.canopy.visible&&(this.canopy.scale.set(i**1.35,Math.sqrt(i),i),this.canopy.rotation.z=-.14*r.bank)}dispose(){this.cloth.dispose(),this.torso.geometry.dispose(),this.canopy.geometry.dispose(),this.sleeve.dispose()}},Jr=16,Yr=31,Xr=1024*Yr,Zr=.372,Qr=.072,$r=.479;function ei(){let e=[],t=[],n=(n,r,i,a,o)=>{if(e.push(...n,...r,...i,...r,...a,...i),o)t.push(.002,.002,.498,.002,.002,.498,.498,.002,.498,.498,.002,.498);else for(let e=0;e<6;e++)t.push(-1,-1)},r=2*Math.PI;for(let e=0;e<5;e++){let t=(e,t,n)=>[t*Math.cos(e*r/5),n,t*Math.sin(e*r/5)];n(t(e,.021,-.08),t(e+1,.021,-.08),t(e,.008,.91),t(e+1,.008,.91),!1)}for(let e=0;e<8;e++)for(let t=0;t<7;t++){let i=t*r/7+e*2.36+.144*Math.sin(t*11+e),a=e/7,o=Math.cos(i),s=Math.sin(i),c=.22+.67*a+.034*Math.cos(t*10+e*5),l=(.303-.243*a)*(.91+.135*Math.sin(i*6.7)),u=-.105+.229*a+.073*Math.sin(t+e*7),d=.124-.072*a,f=.083*Math.sin(i*4.7),p=(e,t)=>{let n=l*t,r=e*d;return[n*o-r*s,c+u*t+r*f/d,n*s+r*o]};n(p(-1,0),p(1,0),p(-1,1),p(1,1),!0)}let i=new F;return i.setAttribute(`position`,new D(e,3)),i.setAttribute(`uv`,new D(t,2)),i.computeVertexNormals(),i}function ti(e,t,n,r,i=n){let a=new h;a.setAttribute(`position`,e.getAttribute(`position`)),a.setAttribute(`normal`,e.getAttribute(`normal`)),a.setAttribute(`uv`,e.getAttribute(`uv`));let o=new V(new Float32Array(Xr*4),4).setUsage(M),s=new V(new Float32Array(Xr*3),3).setUsage(M);a.setAttribute(`root`,o),a.setAttribute(`tint`,s);let c=new l({uniforms:{...r,trees:{value:t},reach:{value:Zr},pattern:{value:n},atlas:{value:i}},side:2,vertexShader:`
   ${rt}
   attribute vec4 root;
   attribute vec3 tint;
   varying vec3 tone;
   varying vec3 local;
   varying vec2 uvLeaf,twig;
   uniform bool trees;
   uniform float reach;
   void main(){
    float d=length(root.xyz-cameraPosition);
    // 远处逐渐溶入林冠材质。最近处留出落地和转身空间，由草叶与小块岩石接管。
    float size=root.w*(1.-smoothstep(.57*reach,reach,d))*smoothstep(.024,.078,d);
    float s=sin(tint.z),c=cos(tint.z);
    mat2 turn=mat2(c,s,-s,c);
    vec3 p=position,n=normal;
    p.xz=turn*p.xz;
    n.xz=turn*n.xz;
    float h=max(0.,position.y);
    if(!trees)p*=vec3(1.,.62,.74);
    else p.xz*=.86+.44*abs(c);
    local=position;twig=uv;
    uvLeaf=vec2(p.x-.57*p.z,p.y+.41*p.z)+tint.z;
    float cosine=max(0.,dot(n,sun));
    float sky=(.43+.68*tint.y)*(.75+.25*max(0.,n.y));
    float beam=(.16+cosine)*(.41+.48*tint.y);
    vec3 rock=mix(vec3(.197,.205,.21),vec3(.644,.582,.51),.5+.39*c);
    vec3 bark=mix(vec3(.083,.153,.098),vec3(.354,.409,.188),.50+.36*s);
    if(trees)bark=mix(bark,vec3(.41,.36,.174),smoothstep(.56,.92,c)*.66);
    vec3 base=trees?(uv.x<0.?vec3(.182,.136,.096):bark*(.55+1.13*h)):rock*(.55+.63*h);
    tone=base*(vec3(.52,.68,.87)*sky+vec3(1.25,.97,.58)*directTint()*beam);
    tone+=vec3(.024,.043,.062)*(.62+.42*h);
    tone=skylit(mix(tone,vec3(.37,.51,.64),.11*smoothstep(.05,.42,d)));
    gl_Position=projectionMatrix*viewMatrix*vec4(root.xyz+p*size,1.);
   }`,fragmentShader:`
   varying vec3 tone;
   varying vec3 local;
   varying vec2 uvLeaf,twig;
   uniform bool trees;
   uniform sampler2D pattern,atlas;
   void main(){
    float branch=texture2D(pattern,uvLeaf*.162,-.58).r*.64+texture2D(pattern,uvLeaf*.481,-.58).r*.36;
    if(trees&&twig.x>0.){
     vec4 tex=texture2D(atlas,twig,-.96);
     if(tex.a<.27)discard;
     branch=.41*branch+.59*tex.r;
    }
    gl_FragColor=vec4(tone*(1.+(branch-.50)*(trees?1.48:.73)),1.);
   }`}),u=new d(a,c);u.frustumCulled=!1;let f=0;return{mesh:u,add(e,t,n,r,i,a,c){o.setXYZW(f,e,t,n,r),s.setXYZ(f,i,a,c),f++},upload(){a.instanceCount=f,u.visible=f>0,o.needsUpdate=s.needsUpdate=!0,f=0},dispose(){a.dispose(),c.dispose()}}}var ni=class{group=new z;center=new R;shade=new Uint8Array(1048576);shadows=new w(this.shade,1024,1024,v);trees;rocks;previous=new k(1/0,0,0);populated=!1;river;constructor(e,t,n=e){this.trees=ti(ei(),!0,e,t,n),this.rocks=ti(new S(1),!1,e,t),this.group.add(this.trees.mesh,this.rocks.mesh),this.shadows.magFilter=i,this.shadows.minFilter=p,this.shadows.generateMipmaps=!0}stamp(e,t,n,r,i){let a=Math.round((e-this.center.x)*1e3)+512,o=Math.round((t-this.center.y)*1e3)+512;if(a<32||a>992||o<32||o>992)return;let s=Math.max(1.22,n*285),c=r*n*1e3;for(let e=0;e<=c;e+=s*1.28){let t=a-e*.695,n=o-e*.719,r=s*(1.44-.61*e/c),l=e===0?.56:.24+.44*i;for(let e=Math.ceil(n-r);e<=n+r;e++)for(let i=Math.ceil(t-r);i<=t+r;i++){let a=((i-t)**2+(e-n)**2)/(r*r);if(a>=1)continue;let o=e*1024+i;this.shade[o]=Math.min(this.shade[o],255*(1-l*(1-a)))}}}show(e,t,n,r,i){if(this.group.visible=!r&&n<1200,!this.group.visible)return;if(this.river===i&&t.distanceToSquared(this.previous)<Qr*Qr){this.group.visible=this.populated;return}this.river=i,this.previous.copy(t);let{x:a,z:o,slope:s,sunlight:c,sky:l}=e,u=ce(a,t.x),d=ce(o,t.z);this.center.set(Math.round(t.x*1e3)*.001,Math.round(t.z*1e3)*.001),this.populated=!1,this.shade.fill(255);for(let n=Math.max(0,d-Jr);n<Math.min(o.length-1,d+Jr);n++){let r=Math.max(0,o[n]-t.z,t.z-o[n+1]);for(let d=Math.max(0,u-Jr);d<Math.min(a.length-1,u+Jr);d++){let u=d+n*a.length,f=Math.max(0,a[d]-t.x,t.x-a[d+1]),p=Math.max(0,t.y-Math.max(e.meters[u],e.meters[u+1],e.meters[u+a.length],e.meters[u+a.length+1])*.001);if(f*f+r*r+p*p>$r*$r)continue;this.populated=!0;let m=(e.meters[u+1]-e.meters[u])*.001/(a[d+1]-a[d]),h=(e.meters[u+a.length]-e.meters[u])*.001/(o[n+1]-o[n]),g=1/H(.268-.695*m-.719*h,.38,1.25),_=Math.imul(u,2654435761),v=()=>(_=Math.imul(_,1664525)+1013904223>>>0,_/4294967296),y=.23+.77*v();for(let t=0;t<Yr;t++){let t=v(),r=v(),f=e.surface(d,n,t,r),p=u+Math.round(t)+a.length*Math.round(r),m=s[p]/255,h=H((3.21-f)*4.2)*H((.79-m)*4),_=v()<h*y,b=_?(.0043+v()*.0088)*(.53+.47*h):24e-5+.00132*v()**3;if(!_&&v()>.065+y*(.31+.66*m))continue;let x=_?this.trees:this.rocks,S=U(a[d],a[d+1],t),C=U(o[n],o[n+1],r),w=c[p]/255,T=v()*6.283;_&&i&&(i.near(S,C)?.distance??1/0)<10||(x.add(S,f,C,b,w,l[p]/255,T),(_||b>76e-5)&&this.stamp(S,C,b,g,w))}}}this.group.visible=this.populated,this.populated&&(this.trees.upload(),this.rocks.upload(),this.shadows.needsUpdate=!0)}dispose(){this.trees.dispose(),this.rocks.dispose(),this.shadows.dispose()}},ri=class{views;index=0;yaw=0;pitch=0;lens;field;obstacles;near;constructor(e,t,n){this.field=t,this.obstacles=n,this.near=e.near,this.lens=e.getFocalLength(),this.views=[{name:`原景`,point:e.position.clone(),rotation:e.rotation.clone().reorder(`YXZ`),lens:this.lens}]}subject(e,t,n,r,i,a){if(!t.visible)return;let o=t.localToWorld(new k(...n)),s=t.localToWorld(new k(...r)),c=new m(i,a);c.position.copy(o),c.lookAt(s),this.views.push({name:e,point:o,focus:s,rotation:c.rotation.reorder(`YXZ`),lens:c.getFocalLength()})}select(e){this.index=e,this.lens=this.views[e].lens,this.pitch=this.yaw=0}rotate(e,t){this.yaw+=e;let n=this.views[this.index].rotation.x;this.pitch=H(this.pitch+t,-1.5-n,1.5-n)}frame(e){let t=this.views[this.index];if(e.clearViewOffset(),e.near=this.index===0?this.near:147e-6,e.setFocalLength(this.lens),e.rotation.copy(t.rotation),e.rotation.x+=this.pitch,e.rotation.y-=this.yaw,e.position.copy(t.point),t.focus){let n=t.focus.distanceTo(t.point),r=new k(0,0,n).applyQuaternion(e.quaternion).add(t.focus),i=this.obstacles?.clearance(t.focus,r)??1;e.position.lerpVectors(t.focus,r,Math.max(.33,i));let a=e.position,o=this.field.height(a.x,a.z)+31e-5;a.y<o&&(a.y=o,e.lookAt(t.focus))}e.updateMatrixWorld()}},Q=1319211,ii=3424330,$=2239024,ai=5661289,oi=11680285,si=16016930,ci=16748334,li=16759876,ui=15722701,di=2515051,fi=1062982,pi=3571850,mi=[-1,1];function hi(){let e=new In;e.shell([[0,.158,.105],[.012,.183,.13],[.04,.18,.128],[.064,.17,.125],[.11,.172,.12],[.142,.169,.117],[.17,.172,.12],[.18,.161,.115],[.21,.157,.115],[.245,.164,.128],[.27,.173,.139],[.3,.178,.144],[.34,.187,.145],[.37,.191,.15],[.4,.2,.148],[.439,.206,.144],[.47,.219,.133],[.493,.235,.123],[.514,.22,.118],[.535,.178,.113],[.55,.14,.098],[.59,.117,.098]],si,.048,.88,40),e.shell([[.114,.183,.138],[.124,.19,.14],[.216,.18,.134],[.232,.151,.115]],Q,.018,.82),e.shell([[.154,.192,.144],[.19,.19,.144]],ai,0,.82),e.oval([0,.174,-.148],[.043,.026,.014],$,.32),e.oval([.002,.174,-.162],[.016,.014,.004],ai,.35),e.cord([[0,.236,-.126],[0,.306,-.152],[0,.41,-.154],[0,.5,-.133],[0,.608,-.13]],.0064,oi),e.shell([[.49,.126,.101],[.515,.163,.147,.02],[.572,.155,.165,.029],[.61,.134,.153,.018],[.646,.125,.13],[.66,.098,.109]],ci,.052,.81),e.shell([[.621,.118,.126],[.635,.128,.124],[.665,.118,.118],[.674,.093,.091]],Q,.023);for(let t of mi){let n=[[.175*t,.217,-.025],[.166*t,.28,-.081],[.142*t,.37,-.13],[.125*t,.446,-.144],[.123*t,.525,-.118],[.128*t,.564,-.058],[.145*t,.558,.077],[.134*t,.505,.18]];e.cord(n,[.023,.026,.042,.043,.04,.047,.049,.052],Q,.36,16),e.cord(n.map(([e,t,n])=>[e,t+.01,n-.012]),.016,ii,.29,10),e.oval([.133*t,.412,-.16],[.022,.032,.012],$,.33),e.oval([.128*t,.427,-.174],[.017,.005,.004],li,.45),e.oval([.183*t,.164,-.035],[.047,.067,.108],ii,.55),e.cord([[.225*t,.191,.044],[.23*t,.194,-.03],[.217*t,.187,-.114]],.0044,Q)}return e.cord([[-.14,.381,-.166],[0,.377,-.17],[.14,.381,-.166]],.014,ii,.43,8,[0,1,0]),e.oval([.021,.38,-.176],[.016,.016,.008],Q,.45),e}function gi(){let e=new In;e.shell([[.06,.126,.104,.223],[.067,.18,.146,.248],[.143,.205,.153,.248],[.2,.19,.159,.249],[.27,.18,.141,.232],[.29,.198,.152,.238],[.34,.2,.172,.246],[.394,.209,.162,.249],[.435,.211,.164,.243],[.49,.202,.16,.237],[.54,.2,.15,.236],[.6,.213,.16,.229],[.645,.219,.175,.228],[.69,.184,.14,.231],[.71,.122,.109,.226]],di,.032,.56,48),e.oval([0,.353,.113],[.18,.279,.064],Q,.41,24),e.oval([0,.695,.231],[.235,.093,.19],fi,.52,36),e.oval([0,.723,.23],[.236,.079,.199],pi,.54,38),e.oval([0,.43,.386],[.151,.186,.062],fi,.71,30),e.shell([[.268,.094,.032,.398],[.287,.134,.052,.397],[.36,.166,.076,.391],[.43,.172,.068,.394],[.48,.178,.061,.395],[.514,.18,.054,.394]],2117729,.024,.72,32),e.cord([[-.18,.5,.411],[-.122,.5,.446],[0,.471,.469],[.132,.5,.438],[.18,.501,.413]],.007,Q);for(let t of mi){e.cord([[t*.108,.774,.046],[t*.113,.756,.063],[t*.145,.727,.14],[t*.145,.668,.427],[t*.119,.587,.419],[t*.126,.52,.439]],.016,$,.37),e.cord([[t*.132,.751,.045],[t*.129,.616,-.02],[t*.132,.543,-.051]],.011,ii,.5),e.cord([[t*.074,.775,.319],[t*.078,.828,.274],[t*0,.834,.273]],.011,Q,.4),e.cord([[t*.18,.733,.363],[t*.12,.725,.416],[0,.72,.43]],.004,Q),e.cord([[t*.192,.18,.12],[t*.201,.33,.126],[t*.206,.478,.156],[t*.197,.563,.19]],.013,fi,.68),e.oval([t*.19,.269,.25],[.08,.124,.121],fi,.63,22),e.oval([t*.213,.33,.256],[.049,.129,.075],ii,.7),t===1?(e.band([.218,.286,.27],[.24,.497,.248],.061,11583426,.053),e.band([.24,.497,.248],[.241,.52,.245],.054,Q,.037),e.band([.241,.518,.245],[.243,.537,.244],.042,li)):(e.oval([-.237,.452,.264],[.05,.124,.064],oi,.51,16),e.cord([[-.238,.55,.295],[-.247,.59,.29],[-.246,.567,.25]],.007,li)),e.oval([t*.216,.285,.262],[.068,.09,.119],di,.63,22);for(let n of[.32,.553])e.cord([[t*.184,n,.112],[t*.221,n,.147],[t*(n<.5?.286:.233),n,.255],[t*.216,n,.376],[t*.148,n-.028,.42]],.017,$,.32,10,[0,1,0]),e.oval([t*.202,n-.01,.394],[.02,.022,.016],Q,.44),e.oval([t*.196,n-.009,.41],[.011,.014,.008],ai,.46);e.cord([[t*.118,.607,.422],[t*.113,.55,.434],[t*.089,.508,.456],[t*.082,.394,.473],[t*.109,.268,.443],[t*.129,.17,.418]],.013,ii,.32);for(let n of[.573,.542])e.oval([t*.114,n,.444],[.023,.012,.01],Q,.32);e.oval([t*.115,.557,.446],[.016,.022,.009],ai,.38);for(let n of[.447,.395,.342])e.oval([t*.086,n,.471],[.009,.012,.003],1055004);e.cord([[t*.086,.447,.48],[-t*.085,.395,.482],[t*.093,.342,.482]],.004,li),e.cord([[t*.184,.708,.411],[t*.19,.676,.43],[t*.174,.638,.439]],.003,li)}e.oval([0,.584,.424],[.06,.049,.01],Q,.43,16),e.cord([[-.046,.57,.437],[-.02,.605,.437],[.006,.572,.437]],.005,ui),e.cord([[-.006,.577,.437],[.018,.613,.437],[.043,.571,.437]],.005,ui),e.cord([[-.04,.557,.436],[.044,.557,.436]],.003,li),e.oval([0,.68,.431],[.043,.008,.004],ui,.43);let t=e=>[e,.154,.424];e.band(t(-.332),t(.332),.107,11820077),e.patch(106,48,(e,t)=>{let n=t*Nn,r=.108+.0018*Math.cos(e*Nn*36)+.001*Math.cos(n*18);return[(e-.5)*.666,.154+Math.cos(n)*r,.424+Math.sin(n)*r,Pn(14579508,.98+.042*Math.cos(n*18))]});for(let n of mi){e.band(t(n*.33),t(n*.335),.106,13461557);let r=[];for(let e=0;e<=120;e++){let t=e*.24,i=.018+713e-6*e;r.push([n*.335,.154+Math.cos(t)*i,.424+Math.sin(t)*i])}e.cord(r,.0038,8862756,1,5),e.patch(3,48,(e,t)=>{let r=t*Nn;return[(.124+e*.043)*n,.154+Math.cos(r)*.113,.424+Math.sin(r)*.113,Q]}),e.cord([[.146*n,.052,.424],[.145*n,.041,.347],[.141*n,.101,.267],[.131*n,.27,.25]],.015,$,.4),e.oval([n*.146,.182,.536],[.023,.025,.011],$,.37),e.oval([n*.146,.186,.55],[.018,.006,.003],ai,.44)}return e}function _i(){let e=new In,t=12087884;e.oval([0,-.06,0],[.071,.093,.079],Q),e.shell([[-.034,.053,.061,-.039],[-.017,.075,.079,-.024],[.034,.081,.092,-.014],[.084,.092,.102],[.128,.096,.103],[.18,.082,.086],[.201,.046,.051],[.211,.008,.009]],t),e.patch(56,32,(e,t)=>{let n=e*Nn,r=Math.cos(n),i=Math.sin(n),a=Math.max(-r,0)**7,o=.088+.016*(1-t)+.004*Math.sin(17*t+i*3)+.002*Math.sin(24*t+3*r),s=.099*r-.013-.035*a*t*t+.005*Math.cos(26*t+n*3),c=-.125+t*.168+.016*a*t+.004*Math.sin(2*n+t*3),l=Math.round(t*32),u=l===26||l===8?pi:l===6?13931077:l>26?1782845:1520450;return[i*o,c,s,Pn(u,1+.09*Math.cos(23*t+2*i)+.048*Math.sin(n*38))]}),e.oval([0,.076,.033],[.098,.09,.086],2892064);for(let n of mi)e.oval([n*.091,.049,.005],[.016,.029,.02],t),e.oval([n*.047,.069,-.093],[.048,.034,.024],Q,.72),e.oval([n*.047,.069,-.1],[.042,.03,.021],1783100,.76),e.cord([[n*.014,.084,-.12],[n*.039,.086,-.122],[n*.067,.085,-.12],[n*.079,.081,-.116]],.0038,14583347),e.cord([[n*.022,.09,-.119],[n*.049,.092,-.121]],.0013,ui),e.cord([[n*.085,.076,-.103],[n*.101,.083,-.035],[n*.094,.095,.043]],.007,$);return e.cord([[-.019,.077,-.115],[.019,.077,-.115]],.006,Q),e.shell([[.097,.11,.124],[.13,.114,.126],[.16,.112,.123],[.182,.107,.119,.004],[.197,.103,.114,.007],[.209,.098,.109,.008],[.227,.084,.094,.016],[.238,.065,.083,.019],[.246,.041,.049,.02],[.254,.003,.01,.024]],14246176,.032,1,44),e.patch(112,12,(e,t)=>{let n=Math.cos(e*Nn*56),r=e*Nn;return[(.114+.0023*n)*Math.sin(r),.084+t*.068-.024*Math.cos(r),(.128+.0023*n)*Math.cos(r),Pn(ci,.94+.088*n-.17*(t===0))]}),e.shell([[.115,.121,.135],[.143,.121,.135]],$,0,1,56),e.oval([0,.13,-.131],[.041,.023,.021],Q,.47),e.oval([0,.13,-.151],[.02,.015,.006],ui),e}function vi(e,t,n){let r=new In,i=e?.076:t?.107:.083,a=[];for(let n=0;n<=28;n++){let r=n/28,o=t?1.07-.25*r:e?1.03-.35*r:.97+.12*Math.sin(r*4)-.2*r,s=n===0?.05:n===28?.12:n===1||n===27?.68:1,c=i*o*s*(1+.043*Math.cos(36*r));a.push([.045-(e?.4:.514)*r,c,c*1.058])}return r.shell(a,e?si:t?3359819:2569789,.067,.93),e&&t?(r.shell([[.014,.062,.072],[-.015,.082,.087],[-.057,.09,.093],[-.094,.083,.087],[-.112,.079,.082]],oi,.016),r.oval([n*.082,-.126,0],[.006,.035,.032],Q,.46),r.oval([n*.087,-.125,0],[.003,.015,.014],li,.6)):e?(r.shell([[-.137,.082,.087],[-.158,.08,.086],[-.209,.073,.078],[-.246,.064,.071]],ci,.025),r.shell([[-.261,.064,.07],[-.272,.066,.072],[-.305,.062,.066],[-.327,.047,.05]],$,.014),r.shell([[-.268,.066,.071],[-.278,.066,.073]],ai)):t?(r.oval([n*.095,-.216,.006],[.027,.113,.088],3160896,.49,18),r.oval([n*.108,-.136,.006],[.019,.035,.092],ii,.48),r.oval([n*.116,-.15,-.039],[.013,.008,.02],$,.32),r.oval([0,-.402,-.035],[.088,.083,.063],1976622)):(r.shell([[-.199,.088,.092],[-.214,.093,.096],[-.243,.09,.091],[-.304,.075,.081],[-.331,.077,.079],[-.357,.072,.08],[-.399,.075,.08],[-.433,.069,.072]],Q,.07),r.shell([[-.215,.096,.097],[-.23,.096,.097]],ai),r.shell([[-.34,.082,.085],[-.347,.082,.085]],oi)),r}function yi(e){let t=new In;t.oval([0,.128,.013],[.071,.101,.093],6374967,.61,22),t.oval([0,.086,-.078],[.078,.059,.152],9528644,.64,22),t.oval([0,.079,-.176],[.077,.043,.065],Q,.62),t.oval([0,.045,-.068],[.081,.025,.178],9005386,.54),t.oval([0,.028,-.067],[.082,.021,.181],1909285,.46),t.oval([0,.078,.089],[.069,.064,.023],$,.69);for(let e=0;e<9;e++)t.oval([0,.013,.087-e*.036],[.07,.013,.014],1382942,.38);t.cord([[.072*e,.056,-.064],[.071*e,.127,.015],[.068*e,.16,.066]],.013,ii);for(let e=0;e<4;e++)t.cord([[-.057,.099+e*.017,-.15+e*.026],[0,.143+e*.009,-.14+e*.026],[.057,.099+e*.017,-.15+e*.026]],.0046,li);return t}function bi(e){let t=new In;t.oval([0,0,0],[.052,.069,.06],Q,.78);for(let n=0;n<4;n++)t.oval([e*.007,.045-n*.029,-.038],[.046,.017,.032],ii,.7),t.oval([e*.028,.047-n*.029,-.034],[.026,.01,.02],$);return t.oval([-e*.038,.022,-.038],[.023,.035,.045],$,.68),t.cord([[e*.018,.069,.069],[e*.068,.048,.031],[e*.054,-.039,-.012],[0,-.069,-.032]],.009,$),t.band([0,-.147,-.031],[0,.08,-.03],.021,2170137,.018),t.oval([0,.078,-.031],[.024,.014,.028],li,.59),t}function xi(){let e=new In;e.band([0,-.03,0],[0,-.52,0],.0103,Q,.0093),e.band([0,-.52,0],[0,-.79,0],.0087,15692076,.0078),e.band([0,-.79,0],[0,-1,0],.007,ii,.0049);for(let t of[.175,.21,.321,.352])e.band([0,-t,0],[0,-t-.012,0],.011,ui);for(let t of[.494,.768])e.band([0,-t,0],[0,-t-.035,0],.013,$);return e.band([0,-.93,0],[0,-.941,0],.032,$),e.band([0,-.98,0],[0,-1,0],.01,Q,.006),e}var Si=(e=0,t=0,n=0)=>new k(e,t,n),Ci=Si(0,-1,0),wi=`
varying vec3 p,n,albedo,local;
void main(){
 vec4 point=modelMatrix*vec4(position,1.);
 p=point.xyz;
 local=position;
 n=mat3(modelMatrix)*normal*1000.;
 albedo=color;
 // 在视空间完成相对定位后再投影，避免千米级世界坐标吃掉绑带之间的毫米级深度。
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`,Ti=`
${rt}
${Je}
varying vec3 p,n,albedo,local;
uniform float weather,rain,snow;
void main(){
 vec3 normal=normalize(n),view=normalize(cameraPosition-p);
 if(dot(view,normal)<0.)normal=-normal;
 float sky=clamp(.62+.37*normal.y,.17,1.);
 float lit=max(0.,dot(normal,sun));
 float rim=pow(1.-clamp(dot(normal,view),0.,1.),3.);
 vec3 light=mix(vec3(.75,.696,.65),vec3(.98,1.08,1.19),sky);
 float fibers=sin(731.*local.x+293.*local.z)*sin(827.*local.y+501.*local.z);
 float grain=fract(sin(dot(floor(local*720.),vec3(.754,1.851,6.259)))*748.37);
 vec3 cloth=albedo*(1.+.034*fibers+.069*(grain-.5));
 cloth*=1.-rain*.15;
 cloth=mix(cloth,vec3(.73,.775,.8),snow*.58*smoothstep(.69,.99,normal.y+.14*grain));
 vec3 fill=skylit(cloth*light*(.49+.42*sky))+.08*cloth;
 vec3 key=directTint()*(1.-.75*weather)*shadeAtWorld(p+normal*.000058);
 float glint=pow(max(0.,dot(normal,normalize(view+sun))),23.+rain*47.);
 vec3 rgb=fill+key*((cloth*.52+.064)*lit+(.08+rain*.24)*glint);
 rgb+=rim*(.085+.19*max(0.,dot(-view,sun)))*mix(vec3(.28,.43,.59),vec3(1.,.93,.75),solar.x);
 vec3 emitter=vec3(1.,.91,.69)*smoothstep(.86,.96,albedo.r)*lamp.w*step(local.z,-.145)*step(.1,local.y)*step(local.y,.18);
 gl_FragColor=vec4(rgb+emitter,1.);
}`;function Ei(e,t,n,r){let i=t.clone().sub(e),a=i.length()*.5;return i.normalize(),n.addScaledVector(i,-n.dot(i)).normalize(),e.clone().lerp(t,.5).addScaledVector(n,Math.sqrt(Math.max(4e-4,r*r-a*a)))}function Di(e,t,n,r){let i=n.clone().sub(t);e.position.copy(t),e.scale.y=i.length()/r,e.quaternion.setFromUnitVectors(Ci,i.normalize())}var Oi=class{group=new z;torso=new z;shell;pack;head;limbs;constructor(e){this.shell=new l({vertexShader:wi,fragmentShader:Ti,uniforms:{...e,weather:{value:0},rain:{value:0},snow:{value:0}},vertexColors:!0,side:2}),this.group.scale.setScalar(.001),this.group.add(this.torso);let t=(e,t=this.group)=>{let n=new d(e.build(),this.shell);return n.layers.enable(2),t.add(n),n};t(hi(),this.torso),this.pack=t(gi(),this.torso),this.pack.scale.set(.96,.846,.92),this.head=t(_i(),this.torso),this.limbs=[-1,1].map(e=>({s:e,thigh:t(vi(!1,!0,e)),shin:t(vi(!1,!1,e)),boot:t(yi(e)),upper:t(vi(!0,!0,e)),arm:t(vi(!0,!1,e)),hand:t(bi(e)),pole:t(xi())}))}pose(e,t,n){let r=this.shell.uniforms;r.weather.value=n.cover,r.rain.value=n.rain,r.snow.value=n.snow;let i=e.foot,a=e.facing,o=Math.cos(a),s=Math.sin(a),c=(t,n)=>(e.path.field.height(i.x+.001*(t*o-n*s),i.z+.001*(n*o+t*s))-i.y)*1e3;this.group.position.copy(i),this.group.rotation.y=-a;let l=e.effort,u=e.immersion,d=H((Math.abs(e.velocity)-1.86)/3),f=e.phase,p=Math.sin(f),m=Math.cos(f*2),h=l*.037*Math.cos(f),g=H(e.grade,-.75,.75)*l,_=(1-l)*Math.sin(t*2.23);this.torso.position.set(-.027*l*p,.927-l*(.021+.028*d+.024*m)-Math.abs(g)*.072+.004*_,.006),this.torso.rotation.set(-.127-.165*d-.27*g+.015*l*m+.009*_,.105*l*p,-h,`YXZ`),this.torso.updateMatrix(),this.pack.position.set(h*.12,.016-.009*m*l,.021+.003*_),this.pack.rotation.set(0,-.039*l*Math.cos(f),h*.44);let v=e.path.heading+e.look-a;this.head.position.set(0,.667,-.078),this.head.rotation.set(.086+.16*g+.17*H(e.tilt,-.73,.52),-.49*Math.sin(v)+.055*Math.cos(t*.7),.008*_);for(let{s:t,thigh:n,shin:r,boot:i,upper:a,arm:o,hand:s,pole:h}of this.limbs){let v=(f/(Math.PI*2)+(t<0?.25:.75))%1,y=.548-.146*d,b=e.strideLength,x=H((v-y)/(1-y)),S=Math.sin(x*Math.PI)*l,C=l*b*(v<=y?2*v-y:y*(1-2*W(x))),w=t*(.107+.017*S),T=C+.046,E=H(Math.atan2(c(w,T-.16)-c(w,T+.08),.24),-.57,.57)-S*(.31+.38*d)*Math.cos(x*Math.PI),D=Si(w,c(w,T)+.105+S*(.158+.164*d+.075*Math.abs(g)+.071*u),T),O=Si(.102*t,0,0).applyMatrix4(this.torso.matrix),k=Ei(O,D,Si(.13*t,0,-1),.434);Di(n,O,k,.424),Di(r,k,D,.424),i.rotation.set(E,-t*.085,H(Math.atan2(c(w+.07,T)-c(w-.07,T),.14),-.4,.4)),i.position.copy(Si(0,-.105,0).applyQuaternion(i.quaternion).add(D));let A=Si(.218*t,.471,-.013).applyMatrix4(this.torso.matrix),j=Si(t*(.337+.012*p),1.008+.043*_+.04*l*m+.064*g+.038*u,-.31-C*.63),M=Ei(A,j,Si(.37*t,.14,1),.312);Di(a,A,M,.307),Di(o,M,j,.306),s.position.copy(j);let N=Si(j.x,j.y,j.z-.031),P=.403*t,F=.058-C;Di(h,N,Si(P,c(P,F)+Math.max(0,Math.sin(v*2*Math.PI))*l*.156,F),1)}}dispose(){this.group.traverse(e=>{e instanceof d&&e.geometry.dispose()}),this.shell.dispose()}},ki=class{reach=0;subject;aim=new k;end=new k;drop=0;side=.183;ahead=new k;aheadEnd=new k;frame(e,t,n,r,i){let{position:a,foot:o,yaw:s,pitch:c,roll:l}=t.pose(n);if(e.clearViewOffset(),e.near=t.third?24e-5:69e-6,e.fov=t.third?49:62,e.updateProjectionMatrix(),!t.third)return this.subject=void 0,e.position.copy(a),e.rotation.set(c,-s,l,`YXZ`),e.updateMatrixWorld(),!1;let u=t.path.field,d=t.range*.001,f=Math.sin(s),p=-Math.cos(s),m=this.aim.copy(o);m.y+=.00118;let h=this.subject!==t,g=Math.min(d,.0047),_=u.height(m.x-f*g,m.z-p*g),v=H(c+Math.atan2(_+39e-5-m.y,g)-.021,0,.83)*(1-W(H((c+.06)/.23)));h||n?this.drop=v:this.drop+=(v-this.drop)*(1-Math.exp(-r*(v>this.drop?13:5)));let y=H(c-this.drop,-1.46,1.28),b=Math.cos(y),x=Math.sin(y),S=e=>(this.end.set(m.x+d*(-f*b-p*e),m.y-d*x+d*.049,m.z+d*(-p*b+f*e)),i?.clearance(m,this.end)??1);h&&(this.side=.183);let C=H(Math.abs(t.velocity)*.29,0,1.25)*.001,w=Math.sin(t.facing)*C,T=-Math.cos(t.facing)*C;this.ahead.set(m.x+w,m.y,m.z+T),this.ahead.y=u.height(this.ahead.x,this.ahead.z)+.00118;let E=e=>{let t=S(e),n=t;return C>18e-5&&i&&(this.aheadEnd.copy(this.end).sub(m).add(this.ahead),n=i.clearance(this.ahead,this.aheadEnd)),t*.73+n*.27-.29*Math.abs(e-.183)-.33*Math.abs(e-this.side)},D=.183,O=E(D);if(O<.962&&i)for(let e of[this.side,.088,0,.282,-.12,.35,-.25,-.45,.45]){let t=E(e);t>O+.027&&(D=e,O=t)}let k=S(D);this.side+=(D-this.side)*(h?1:1-Math.exp(-r*(D===.183?5.3:15)));let A=S(this.side);if(A<.58&&k>A+.11){let e=this.side,t=D,n=Math.min(.68,k-.025);for(let r=0;r<5;r++){let r=(e+t)*.5;S(r)>n?t=r:e=r}this.side=t,A=S(t)}let j=this.end.x-m.x,M=this.end.y-m.y,N=this.end.z-m.z,P=Math.ceil(d/19e-5);for(let e=1;e<=P&&e/P<=A;e++){let t=e/P,n=m.x+t*j,r=m.z+t*N;if(n<u.x[0]||n>u.x.at(-1)||r<u.z[0]||r>u.z.at(-1)||u.height(n,r)+27e-5>m.y+t*M){A=(e-1)/P;break}}let F=d*A;h||this.reach>=F||n?this.reach=F:this.reach+=(F-this.reach)*(1-Math.exp(-r*8)),this.subject=t;let I=this.reach>98e-5;return I?e.position.lerpVectors(m,this.end,this.reach/d):e.position.copy(a),e.rotation.set(I?y:c,-s,0,`YXZ`),e.updateMatrixWorld(),I}},Ai=`
attribute vec4 current;
varying vec3 wp,n;
varying vec4 flow;
void main(){
 flow=current;
 wp=(modelMatrix*vec4(position,1.)).xyz;
 n=normal;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`,ji=`
${it}
${Je}
uniform sampler2D rockMap,earthNormal,soilMap;
uniform vec2 soilCenter;
uniform float riverTime;
uniform vec4 waveOrigins[6];
uniform vec2 waveVectors[6];
varying vec3 wp,n;
varying vec4 flow;
void main(){
 vec3 eye=cameraPosition-wp;
 float dist=length(eye);
 eye=normalize(eye);
 vec2 uv=flow.xy;
 float depth=max(0.,flow.z),shoal=1.-smoothstep(.01,.32,depth);
 float time=riverTime*(1.+rain*.24);
 vec2 a=uv*vec2(.23,.154)-vec2(0.,time*.31);
 vec2 b=uv*vec2(.64,.455)+vec2(.13*sin(uv.y*.84+time),-time*1.13);
 vec2 swell=texture2D(earthNormal,a).xy-.5;
 vec2 riffle=texture2D(earthNormal,b+.21*swell).xy-.5;
 vec2 rip=vec2(sin(uv.y*5.84-3.5*time+4.2*swell.y+sin(uv.x*9.)),cos(uv.y*9.42-6.*time+.73*sin(uv.x*11.+uv.y*3.)+3.7*riffle.x));
 // 弱化远处过小的碎波，避免沿谷飞越时出现与画面像素同频的横向白纹。
 float fine=1.-smoothstep(.008,.048,dist);
 vec2 wave=clamp(swell*1.27+riffle*1.37+.053*rip*fine,-.85,.85);
 wave+=vec2(sin(uv.y*.97+2.64*swell.x),cos(uv.x*1.614+.67*uv.y))*.052*(1.-fine);
 vec2 local=(wp.xz-soilCenter)/.096;
 float rocks=(1.-texture2D(soilMap,local+.5+wave*.006).a)*(1.-smoothstep(.37,.5,max(abs(local.x),abs(local.y))));
 // 着地圆波随水漂向下游。涟漪中心取世界坐标，转动镜头和摄影移轴时不会改变位置。
 float splash=0.;
 if(dist<.018)for(int j=0;j<6;j++){
  vec4 source=waveOrigins[j];
  float age=riverTime-source.z;
  if(age<0.||age>1.38||source.w<=0.)continue;
  vec2 delta=(wp.xz-source.xy)*1000.-age*waveVectors[j];
  float len=length(delta);
  float d=len-(.043+age*(1.19-.25*age))+.079*wave.x+.025*sin(7.*delta.x+4.*delta.y+age*3.7);
  float envelope=source.w*(1.-smoothstep(.13,1.38,age))*(1.-smoothstep(.023,.314,abs(d)));
  wave+=delta/max(.019,len)*envelope*.41*sin(37.*d);
  splash+=envelope*(.17+.21*cos(39.*d))+.31*max(0.,1.-age*2.46)*(1.-smoothstep(.046,.33,len));
 }
 float turbulence=clamp(flow.w+shoal*.55+rain*.21+.93*rocks,0.,1.);
 vec3 normal=normalize(mix(vec3(0.,1.,0.),normalize(n)*sign(n.y),.49)
       +vec3(wave.x,.0,wave.y)*(.49+turbulence*.38));
 vec3 r=reflect(-eye,normal);
 float grazing=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
 vec3 stone=texture2D(rockMap,wp.xz*970.+wave*.15).rgb;
 vec3 green=mix(vec3(.06,.178,.145),vec3(.135,.34,.275),clamp(.58+wave.x+stone.r*.34,0.,1.));
 vec3 mirror=mix(skylit(green),skyEdge(r),smoothstep(.08,.54,r.y+.1*sin(r.x*29.)));
 vec3 clear=mix(stone*vec3(.49,.71,.66),vec3(.058,.332,.346),smoothstep(0.,.55,depth));
 vec3 water=skylit(clear)*(.78+.25*normal.y+.20*swell.y+.31*riffle.x);
 water=mix(water,mirror,clamp(.18+.56*grazing+.33*wave.y,.04,.76));
 float glint=pow(max(0.,dot(r,sun)),191.);
 float scatter=pow(max(0.,dot(r,sun)),21.);
 water+=directTint()*(1.-weather*.91)*(glint*(.17+1.13*fine)+.094*scatter);
 float chop=texture2D(rockMap,b*vec2(.43,.86)+swell*.29).g;
 float thread=texture2D(rockMap,a*vec2(2.,1.2)+wave*.22).g;
 float riff=smoothstep(.46,.84,.85*chop+1.07*thread+.53*abs(riffle.x)+.28*wave.y);
 float foam=smoothstep(.21,.71,riff+.27*wave.y+.28*turbulence);
 float edge=1.-smoothstep(.006,.078,depth);
 if(depth<.031&&depth<.026*wave.y+.014*riffle.y+.004)discard;
 vec3 white=skylit(vec3(.82,.91,.90))*.93;
 water=mix(water,white,clamp((.21+.81*turbulence)*foam+edge*(.13+.52*riff)+splash+rocks*(.29+1.12*riff+.42*wave.y),.0,.93));
 water+=skylit(vec3(.155,.216,.239))*smoothstep(.08,.34,abs(wave.y)+abs(wave.x));
 water=water*(.67+.33*shadeAtWorld(wp))+headlight(clear,wp);
 water*=mix(vec3(1.),vec3(.61,.79,.73),smoothstep(.06,.29,dist));
 water=mix(water,skyEdge(-eye),smoothstep(.09,.84,dist)*(.20+fogBank*.58));
 gl_FragColor=vec4(water,1.);
}`;function Mi(e,t,n,r){let i=t.nodes,a=i[n],o=[],s=[],c=[],l=0;function u(e){let t=i[Math.max(0,e-1)],n=i[Math.min(i.length-1,e+1)];return new R(t.z-n.z,n.x-t.x).normalize()}for(let d=n;d<r;d++){let n=i[d],f=i[d+1],p=u(d),m=u(d+1),h=t.length[d+1]-t.length[d],g=Math.ceil(h/1.17),_=(n.y-f.y)*1e3/h;for(let i=0;i<g+ +(d===r-1);i++){let r=i/g,u=t.length[d]+h*r,v=p.clone().lerp(m,r).normalize(),y=U(n.x,f.x,r),b=U(n.z,f.z,r),x=e.height(y,b);for(let n=0;n<=18;n++){let r=2*n/18-1,i=r*t.width(u,Math.sign(r)),d=y+i*.001*v.x,f=b+i*.001*v.y,p=e.height(d,f),m=t.section(u,r,(p-x)*1e3),h=p+m*.001,g=H(.16+_*2.07+.13*Math.sin(u*.58+i*.47)+.095*Math.sin(u*1.79+i));o.push((d-a.x)*1e3,(h-a.y)*1e3,(f-a.z)*1e3),s.push(i,u,m,g);let S=l*19+n;n&&l&&c.push(S-18-2,S-1,S,S-18-2,S,S-18-1)}l++}}let d=new F;return d.setAttribute(`position`,new D(o,3)),d.setAttribute(`current`,new D(s,4)),d.setIndex(c),d.computeVertexNormals(),d.computeBoundingSphere(),d}var Ni=class{group=new z;shader;sections=new Map;time={value:0};waves=Array.from({length:6},()=>new x(0,0,0,0));vectors=this.waves.map(()=>new R);visitor;last=0;river;field;constructor(e,t,n){this.river=t,this.field=e,this.shader=new l({uniforms:{...n,riverTime:this.time,waveOrigins:{value:this.waves},waveVectors:{value:this.vectors}},vertexShader:Ai,fragmentShader:ji,side:2})}footprint(e,t){if(e!==this.visitor){this.visitor=e,this.last=e.steps;for(let e of this.waves)e.w=0}if(e.steps===this.last||this.time.value===t)return;this.last=e.steps;let n=e.foot,r=this.river.near(n.x,n.z);if(!r||this.river.depth(n,r)<.025)return;let i=e.steps%this.waves.length,a=e.steps%2?.112:-.112,o=Math.sin(e.facing),s=Math.cos(e.facing),c=e.strideLength*.32;this.waves[i].set(n.x+.001*(a*s+c*o),n.z+.001*(a*o-c*s),t,.47+.4*e.immersion),this.vectors[i].set(.51*Math.sin(r.direction),-.51*Math.cos(r.direction))}show(e,t,n){n&&this.footprint(n,t),this.time.value=t,this.group.visible=!0;let r=this.river.nodes;for(let t=0;t<r.length-1;t+=5){let i=Math.min(r.length-1,t+5),a=r[t+i>>1],o=this.sections.get(t),s=(e.x-a.x)**2+(e.z-a.z)**2,c=n?.53:1.23;if(o&&s>(c+.15)**2&&(this.group.remove(o),o.geometry.dispose(),this.sections.delete(t)),s>c*c||o)continue;let l=new d(Mi(this.field,this.river,t,i),this.shader);l.position.copy(r[t]),l.scale.setScalar(.001),this.group.add(l),this.sections.set(t,l)}}dispose(){for(let e of this.sections.values())e.geometry.dispose();this.sections.clear(),this.shader.dispose()}},Pi=`
uniform sampler2D earthMap;
uniform sampler2D earthNormal;
uniform sampler2D heathMap;
uniform sampler2D rockMap;
uniform bool suit;
uniform float nearDetail;
uniform sampler2D occlusion;
uniform sampler2D soilMap;
uniform vec2 soilCenter;
uniform vec2 origin;
uniform vec2 forward;
uniform float stony;
uniform vec4 herdShadow[3];
${it}
${Je}
uniform float breeze;
uniform float stride;
uniform vec3 feet;
uniform vec2 heading;
uniform sampler2D skyPattern;
// 雪色优先落在高处的缓坡，碎裂的陡壁与谷底保留底色；云影按山体位置投射，运动与镜头无关。
vec3 season(vec3 base,vec3 pos,float slope,float patchiness,float light){
 float cloud=texture2D(skyPattern,pos.xz*.0037+vec2(.00012,.000043)*breeze).r;
 float shade=smoothstep(.40,.68,cloud)*smoothstep(.11,.48,weather)*(1.-.79*weather);
 base*=1.-.39*shade;
 base*=vec3(1.)-rain*vec3(.28,.18,.07);
 vec3 ice=mix(vec3(.46,.555,.658),vec3(.945,.953,.94),clamp(.24+.85*light,0.,1.));
 float heightMask=smoothstep(2.43,3.35,pos.y+patchiness*.35);
 float coat=heightMask*smoothstep(.03,.64,.89-slope+patchiness*.72);
 return mix(base,ice*(.93+.22*patchiness),snow*coat*.88);
}
float segment(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;
 return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
// 以太阳方位和仰角将地面点投回直立平面。只有走向背光面时，脚边才会出现随步伐摆动的背包与四肢剪影。
float selfShade(vec3 pos){
 vec3 d=(pos-feet)*1000.;
 vec2 l=normalize(sun.xz);
 vec2 normal=vec2(l.y,-l.x);
 float front=-dot(l,d.xz);
 if(front<-.45||front>11.)return 1.;
 vec2 q=vec2(dot(d.xz,normal),d.y+front*clamp(sun.y/length(sun.xz),.07,2.));
 float arm=dot(heading,normal);
 float knee=dot(heading,l);
 float body=segment(q,vec2(0.,.94),vec2(.038*arm,1.36))-.206;
 float pack=segment(q,vec2(-.17*arm,.92),vec2(-.21*arm,1.37))-.15;
 float head=length(q-vec2(.066*arm,1.61))-.122;
 float silhouette=min(body,min(head,pack));
 for(int i=0;i<2;i++){
  float side=i==0?-1.:1.;
  vec2 hip=vec2(.096*knee*side,.86);
  vec2 foot=vec2(hip.x+side*stride*arm*.31,0.);
  vec2 joint=.5*(hip+foot)+vec2(.064*arm,0.);
  float leg=min(segment(q,hip,joint)-.104,segment(q,joint,foot)-.076);
  vec2 shoulder=vec2(.215*knee*side,1.35);
  vec2 hand=vec2(.29*knee*side+(.08-side*stride*.225)*arm,.77);
  float sleeve=segment(q,shoulder,hand)-.071;
  silhouette=min(silhouette,min(leg,sleeve));
 }
 float blur=.016+front*.006;
 return mix(.13,1.,smoothstep(-blur,blur,silhouette));
}
vec3 footColor(vec3 pos,float dist,vec3 farColor,float light){
 vec2 p=(pos.xz-origin)*1000.;
 vec2 plane=vec2(dot(p,vec2(-forward.y,forward.x)),dot(p,forward));
 vec2 maskUV=plane/vec2(48.,96.)+vec2(.5,.25);
 vec3 shadow=texture2D(occlusion,clamp(maskUV,vec2(.001),vec2(.999))).rgb;
 float limit=smoothstep(.0,.11,min(min(maskUV.x,maskUV.y),min(1.-maskUV.x,1.-maskUV.y)));
 shadow=mix(vec3(1.,1.,0.),shadow,limit*nearDetail);
 float bank=0.,woods=0.;
 if(!suit){
  vec2 uv=(pos.xz-soilCenter)/.096;
  vec3 mask=texture2D(soilMap,uv+.5).rgb;
  mask=mix(mask,vec3(1.),smoothstep(.36,.5,max(abs(uv.x),abs(uv.y))));
  shadow.rg*=mask.rg;
  bank=1.-mask.b;
  woods=1.-smoothstep(2.75,3.15,pos.y);
 }
 // 起跳与落地采用不同局部地块，岩土纹理固定到同一世界坐标，切换时脚下不会滑动。
 if(suit)p=pos.xz*1000.;
 vec2 a=p*vec2(.43,-.43);
 vec3 dirt=texture2D(earthMap,a).rgb;
 vec3 facet=texture2D(earthNormal,a).rgb*2.-1.;
 vec3 scrub=texture2D(heathMap,p*.32).rgb;
 vec3 broad=texture2D(heathMap,vec2(.057*p.x-.045*p.y,.04*p.x+.058*p.y)).rgb;
 float patchTone=dot(broad,vec3(.26,.62,.12));
 float variation=texture2D(heathMap,p*.014).g;
 float cover=clamp(.28*scrub.g+patchTone*.43+variation*.36,0.,1.);
 float track=smoothstep(.23,.83,shadow.b+.69*(scrub.g-.4)+.41*(dirt.r-.42)+.28*(patchTone-.42));
 vec3 turf=mix(vec3(.20,.19,.103),vec3(.64,.54,.296),smoothstep(.13,.59,cover));
 turf*=.48+scrub*1.43;
 vec3 granite=mix(scrub,vec3(dot(scrub,vec3(.34))),.69)*1.15;
 turf=mix(turf,granite,clamp(stony*1.23+(patchTone-.44)*.81,0.,1.));
 vec3 foot=mix(dirt*vec3(1.12,1.08,.98),granite,.45*stony);
 vec3 albedo=mix(turf,foot,track)*(.76+.61*patchTone);
 // 落叶、苔面、砾滩按岸线距离过渡，弱化黄褐色高山草甸，不修改原始高度。
 if(woods>.0){
  vec2 gravel=mat2(.84,.54,-.54,.84)*pos.xz*1000.;
  vec3 fine=texture2D(rockMap,gravel*.92).rgb;
  vec3 silt=texture2D(earthMap,gravel*.71+fine.rg*.13).rgb;
  vec3 moss=mix(vec3(.142,.169,.082),vec3(.32,.314,.147),smoothstep(.12,.56,cover));
  moss*=.22+.54*scrub+.69*silt+.72*fine;
  vec3 shingle=(.5*fine+.39*silt+.11*granite)*vec3(1.06,1.14,1.28)*(.71+.51*patchTone);
  float sand=smoothstep(.07,.87,bank+(dirt.r-.4)*.54+.31*facet.x);
  albedo=mix(albedo,mix(moss,shingle,sand),woods*(1.-track*.93));
 }
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 n=normalize(n+vec3(facet.x,0.,-facet.y)*mix(.35,1.1,track));
 float cosine=max(0.,dot(n,sun));
 vec3 ambient=vec3(.68,.78,.9)*(.83+.17*n.y);
 vec3 beam=vec3(1.32,1.05,.68)*sqrt(cosine)*(.33+1.53*light)*shadow.r*directTint();
 float shade=shadeAtWorld(pos);
 if(shadowsOn){beam*=shade;ambient*=.69+.31*shade;}
 else if(dist<.013&&!suit)beam*=selfShade(pos);
 vec3 close=albedo*(ambient+beam*mix(vec3(1.),vec3(.61,.76,.92),woods)*(1.-.81*weather))*shadow.g;
 close+=vec3(.046,.057,.066)*(.5+weather);
 // 潮湿的凹处更暗，湿岩保留天空反光。边走边看时反光随视线移动，雪斑留在地面。
 float wet=max(bank*.81,rain*(.24+.76*smoothstep(.2,.69,1.-patchTone)));
 float gloss=pow(max(.0,dot(reflect(normalize(pos-cameraPosition),n),sun)),17.);
 close*=1.-wet*vec3(.29,.23,.155);
 close+=vec3(.42,.54,.64)*wet*(.13+.56*gloss);
 float fresh=smoothstep(.21,.73,cover+facet.z*.21-.42*track+.14*n.y);
 vec3 frost=vec3(.74,.815,.88)*shadow.g*(.66+.31*shadow.r+.16*facet.y);
 close=mix(close,frost,snow*fresh*.89);
 // 直接在脚下的高程三角面上压暗接触区，不用水平贴片跨过斜坡。方向分量为零表示该动物未显示。
 if(!suit&&dist<.053){
  vec2 underfoot=(pos.xz-feet.xz)*1000.;
  float along=dot(underfoot,heading);
  float across=dot(underfoot,vec2(-heading.y,heading.x));
  float sole=length(vec2((along-.26*stride*sign(across))*.64,abs(across)-.103));
  close*=1.-.36*(1.-smoothstep(.025,.23,sole))-.25*(1.-smoothstep(.08,.81,length(underfoot)));
  for(int i=0;i<3;i++){
   vec4 herd=herdShadow[i];
   if(dot(herd.zw,herd.zw)<1.)continue;
   vec2 delta=pos.xz-herd.xy;
   vec2 q=vec2(dot(delta,herd.zw),dot(delta,vec2(-herd.w,herd.z)));
   float under=1.-smoothstep(.11,1.,length(q*vec2(.78,1.73)));
   vec2 shade=delta+sun.xz*.00072;
   vec2 beam=vec2(dot(shade,herd.zw),dot(shade,vec2(-herd.w,herd.z)));
   close*=1.-.48*under-.22*solar.y*(1.-weather)*(1.-smoothstep(.46,1.,length(beam*vec2(.73,1.27))));
  }
 }
 // 在近景和原来的山脉晕渲之间逐渐加大材质的取样尺度，避免中景断成一条光带。
 vec3 mids=texture2D(heathMap,p*.025).rgb;
 vec3 longSlope=texture2D(heathMap,p*.006).rgb;
 float grain=.43+.75*mids.g+.56*longSlope.r;
 vec3 highland=mix(turf,vec3(.36,.33,.24),.53)*grain;
 vec3 middle=highland*(ambient+.73*beam*(1.-.73*weather));
 middle=season(middle,pos,1.-n.y,grain-.91,light);
 middle=mix(middle,farColor*grain,.31+.53*woods);
 if(suit){
  vec2 wind=vec2(texture2D(skyPattern,p*.00041).r,texture2D(skyPattern,p*.00039+.34).r)-.5;
  vec2 cliff=p+wind*5.;
  vec3 mineral=texture2D(rockMap,cliff*.053,-.38).rgb;
  vec3 scree=texture2D(heathMap,mat2(.78,.626,-.626,.78)*cliff*.017,-.42).rgb;
  float f=clamp(.38+.95*mineral.g+.66*scree.r,.57,1.46);
  middle=mix(middle*1.13,farColor*f,.74);
  return mix(mix(close,middle,smoothstep(.009,.055,dist)),farColor,smoothstep(.12,.65,dist));
 }
 return mix(mix(close,middle,smoothstep(.016,.09,dist)),farColor,smoothstep(.10,.66,dist));
}
vec3 valleyMist(vec3 enriched,vec3 dir,float dist){
 float look=pow(clamp(dot(dir,sun),0.,1.),4.);
 float bank=clamp(.5-2.8*dir.y,0.,1.);
 vec3 low=mix(vec3(.47,.612,.72),vec3(1.,.82,.61),look);
 vec3 haze=mix(low,vec3(.76,.8,.83),weather);
 haze=mix(haze,vec3(.555,.65,.72),.93*rain);
 haze=mix(skylit(haze),skyEdge(dir),smoothstep(.7,11.,dist));
 float amount=1.-exp(-max(0.,dist-.042)*(.076+.13*bank+weather*weather*.28+fogBank*.67));
 amount+=(fogBank*.61+rain*.08+snow*.10)*(1.-amount)*smoothstep(.028,.53,dist);
 vec3 color=mix(groundLight(enriched,dist)+headlight(enriched,cameraPosition+dir*dist),haze,amount);
 // 薄云带只积在视线穿入低处谷地的部分，近山保留遮挡。风口、谷地和峰顶各有不同的能见度。
 if(dist>.095){
  float base=.095+.055*stony-.078*weather;
  float along=min(dist,base/max(.018,-dir.y));
  vec2 uv=cameraPosition.xz+dir.xz*along+vec2(breeze*.023,breeze*.006);
  float lump=texture2D(skyPattern,uv*.006).r*.59;
  lump+=texture2D(skyPattern,uv*.016).r*.26;
  lump+=texture2D(skyPattern,uv*.065).r*.15;
  float thickness=smoothstep(.29,.73,lump+.13*stony);
  float depth=smoothstep(.0,.21,-dir.y*dist-base+.12*thickness);
  vec3 fog=skylit(mix(vec3(.75,.83,.90),vec3(1.,.898,.766),look));
  color=mix(color,fog,(.29+.55*stony+.1*weather)*depth*thickness);
  float wisp=texture2D(skyPattern,uv*.009+vec2(.003*breeze,.0)).r;
  color=mix(color,fog,.48*weather*smoothstep(.12,1.32,dist)*smoothstep(.4,.8,wisp));
 }
 return color;
}`,Fi=`
uniform sampler2D aspects;
uniform sampler2D rockNormal;
uniform sampler2D forestMap;
uniform sampler2D localShadows;
uniform vec2 shadowCenter;
uniform bool showTrees;
vec3 airborneLand(vec3 pos,vec4 field,float dist,vec3 normal){
 vec4 mean=textureLod(illumination,st,2.4);
 float crest=clamp((field.a-.502)*1.35+(field.g-mean.g)*.87,-.85,.85);
 float ao=clamp(.45+.76*field.g+.15*crest,.41,1.13);
 float face=dot(normal,sun);
 // 遮日量和坡面朝向分别控制直射与天光，让阴面的支脊仍有层次。
 float sunMask=smoothstep(.045,.54,field.r+.047*crest);
 float beam=sunMask*(.358+.795*max(.0,face));
 float sky=clamp(.58+.35*normal.y+.15*dot(normal,vec3(-.65,.34,-.53))+.12*crest,.48,1.2);

 // 山脊按世界坐标取样。坡向陡变处混入侧投影，减少岩壁纵向拉伸和重复的方格纹。
 // 只错开重复的表面花纹。位移固定在世界坐标，镜头运动和分块换档时草色不会滑动。
 vec2 fieldUV=pos.xz*.056;
 vec2 warp=vec2(texture2D(skyPattern,fieldUV).r,texture2D(skyPattern,fieldUV+.47).r)-.5;
 vec2 p=pos.xz+warp*.032;
 vec2 spin=mat2(.8,.6,-.6,.8)*p;
 vec2 q=vec2(p.x-.155*pos.y,p.y+.133*pos.y);
 vec3 cover=texture2D(heathMap,spin*.35,-.38).rgb;
 float a=texture2D(heathMap,q*1.79,-.42).g;
 float b=texture2D(heathMap,spin*4.831,-.48).g;
 float coverMean=textureLod(heathMap,vec2(.5),9.).g;
 float group=(.35*cover.g+.39*a+.26*b-coverMean);
 vec3 weight=normal*normal;
 weight*=weight;
 weight/=dot(weight,vec3(1.));
 vec3 axes=pos*vec3(1.23,1.72,1.23);
 float surface=texture2D(rockMap,axes.zy,-.51).g*weight.x
              +texture2D(rockMap,axes.xz,-.51).g*weight.y
              +texture2D(rockMap,axes.xy,-.51).g*weight.z;
 float chip=texture2D(rockMap,spin*3.91,-.57).g;
 float mineral=(surface*.65+chip*.35-textureLod(rockMap,vec2(.5),9.).g);
 vec2 cut=texture2D(rockNormal,spin*1.28,-.69).xy*2.-1.;
 float fissures=dot(cut,vec2(.67,-.56));
 float slope=field.b;
 float cold=pos.y+.10*crest+.68*group+.08*face;
 float heath=smoothstep(2.82,3.24,cold);
 float rock=smoothstep(.59,.875,slope+.076*crest-.52*group+.61*mineral+.29*smoothstep(3.18,3.65,cold));
 // 林冠用两档树丛尺度的受光纹理，草甸在山脊变暖，碎石和裸岩随坡度显露。
 float fringe=texture2D(heathMap,p*6.13,-.61).g-coverMean;
 // 两个非平行的取样方向削弱低空飞越时的重复纹理，保留 DEM 本身的坡度明暗。
 float crowns=texture2D(forestMap,(p+spin*.23)*1.57,-.58).r*.61+texture2D(forestMap,spin*2.37,-.4).r*.39;
 float crown=(crowns-.394)*mix(.19,.88,smoothstep(.11,.71,dist));
 float patchwork=clamp(.49+group*3.+.105*crest+.17*face,0.,1.);
 vec3 fir=mix(vec3(.056,.143,.109),vec3(.357,.43,.194),patchwork);
 fir*=.96+1.35*crown+.72*fringe;
 vec3 grass=mix(vec3(.265,.276,.127),vec3(.788,.546,.239),patchwork);
 grass*=1.+fringe*.93+group*.58+.15*crown;
 vec3 stone=mix(vec3(.193,.203,.213),vec3(.728,.637,.502),clamp(.41+3.2*mineral+1.04*fissures+.21*crest,0.,1.));
 vec3 albedo=mix(mix(fir,grass,heath),stone,rock);
 vec3 ambient=vec3(.407,.527,.686)*sky;
 vec3 light=vec3(1.05,.806,.523)*directTint()*beam*(1.-.56*weather);
 vec3 col=albedo*(ambient+light)*ao;
 col+=vec3(.012,.025,.035)+vec3(.022,.033,.047)*sky*ao;
 col+=vec3(.073,.058,.034)*beam*(1.-rock);
 col*=clamp(1.+.09*crest+.44*fissures*rock+.16*crown,.61,1.29);
 col=season(col,pos,slope,group*1.55+mineral*.65+crest*.19,beam);
 // 在显示前压低迎光岩壁的高光，保留岩面明暗，避免截断成纯白块。
 vec3 shoulder=max(vec3(0.),col-.65);
 return min(col,vec3(.65))+.35*(1.-exp(-shoulder/.35));
}

// 云雾只取视线实际穿过的低海拔区间。山体先截断视线，飞越近处高脊时不会蒙上一层贴着镜头的灰雾。
vec3 airborneMist(vec3 color,vec3 pos,vec3 dir,float dist){
 float warmth=pow(max(0.,dot(dir,sun)),4.);
 float low=1.-smoothstep(1.15,3.26,min(pos.y,cameraPosition.y));
 float path=max(0.,dist-.24);
 // 飞行中的雾不覆盖接近地面的最后 240 米。最浓的一层也保留前方山脊的纹理。
 float depth=path*(.039+.048*low+.051*smoothstep(2.5,12.,dist)+.062*weather*weather+.115*fogBank);
 vec3 scatter=mix(vec3(.275,.475,.618),vec3(.926,.69,.411),warmth);
 vec3 haze=mix(skylit(scatter),skyEdge(dir),smoothstep(4.,31.,dist));
 haze=mix(haze,skylit(vec3(.47,.596,.69)),rain*.91);
 haze=mix(haze,skylit(vec3(.733,.81,.868)),.89*fogBank+.52*snow);
 color=mix(groundLight(color,dist),haze,1.-exp(-depth));
 float level=2.56+.43*weather+.46*fogBank;
 if(min(pos.y,cameraPosition.y)<level+.23&&dist>.2){
  float slice=clamp((cameraPosition.y-level)/max(.029,-dir.y),0.,dist);
  vec2 uv=cameraPosition.xz+dir.xz*slice+vec2(.005,.001)*breeze;
  float cloud=texture2D(skyPattern,uv*.0069).r*.49;
  cloud+=texture2D(skyPattern,uv*.0167).r*.23;
  cloud+=texture2D(skyPattern,uv*.041).r*.15;
  cloud+=texture2D(skyPattern,uv*.105).r*.085;
  cloud+=texture2D(skyPattern,uv*.27).r*.045;
  float billow=smoothstep(.443,.714,cloud+.17*weather);
  float thickness=smoothstep(-.19,.27,level-pos.y+.31*(cloud-.55))*smoothstep(.14,1.,path);
  float above=smoothstep(level-.6,level+.56,cameraPosition.y);
  float opacity=thickness*(.092+.56*billow)*(.23+.77*above);
  vec3 vapor=mix(vec3(.514,.666,.765),vec3(1.,.925,.786),clamp(.15+.49*billow+.39*warmth,0.,1.));
  vapor=mix(vapor,vec3(.504,.603,.682),.91*rain);
  color=mix(color,skylit(vapor),opacity*exp(-.039*slice));
 }
 return color;
}`,Ii=64;function Li(e){let t=Ii,n=(e,t)=>t*65+e,r=[];for(let i=0;i<t;i+=e)for(let a=0;a<t;a+=e){let o=a,s=a+e,c=i,l=i+e;if(e===1||o!==0&&s!==t&&c!==0&&l!==t){r.push(n(o,c),n(o,l),n(s,c),n(o,l),n(s,l),n(s,c));continue}let u=n(a+e/2,i+e/2),d=(t,i,a,o,s)=>{let c=s?e:1,l=n(t,i);for(let e=1;e<=c;e++){let s=n(t+(a-t)*e/c,i+(o-i)*e/c);r.push(u,l,s),l=s}};d(o,c,o,l,o===0),d(o,l,s,l,l===t),d(s,l,s,c,s===t),d(s,c,o,c,c===0)}return new T(r,1)}var Ri=`
const vec3 atlasSun=vec3(.6710,.25882,.69484);
vec3 horizon(vec3 d){
 float warm=clamp(.47+.54*dot(d,atlasSun),0.,1.);
 return mix(vec3(.642,.784,.854),vec3(1.,.766,.501),warm*warm);
}
vec3 air(vec3 d){
 float y=max(d.y,0.);
 float s=max(dot(d,atlasSun),.0);
 vec3 col=mix(horizon(d),vec3(.282,.527,.643),1.-exp(-5.6*y));
 col=mix(col,vec3(.102,.278,.425),smoothstep(.12,.86,y));
 col+=vec3(1.,.66,.32)*(.34*pow(s,19.)+.21*pow(s,680.));
 return mix(col,vec3(1.,.992,.89),smoothstep(.99991,.999957,s));
}
`;function zi(e){let t=new l({uniforms:{world:{value:e.matrixWorld},inverseClip:{value:e.projectionMatrixInverse}},depthTest:!1,depthWrite:!1,vertexShader:`
  uniform mat4 world,inverseClip;
  varying vec3 ray;
  void main(){
   gl_Position=vec4(position.xy,1.,1.);
   ray=mat3(world)*(inverseClip*gl_Position).xyz;
  }`,fragmentShader:`varying vec3 ray;uniform bool walking;${Ri}
  ${at}
  void main(){
   vec3 d=normalize(ray);
   gl_FragColor=vec4(walking?weatherSky(d):air(d),1.);
  }`}),r=new d(new n(2,2),t);return r.frustumCulled=!1,r.renderOrder=-10,r}function Bi(e){let t=e.at(-1)-e[0];return Array.from(e,(n,r)=>{let i=e[0]+t*r/(e.length-1),a=ce(e,i);return{i:a,f:(i-e[a])/(e[a+1]-e[a])}})}function Vi(e){let t=e.x.length,n=e.z.length,r=new Uint8Array(t*n*4),a=new Uint8Array(t*n*4),o=Bi(e.x),s=Bi(e.z),c=(t-1)/(e.x[t-1]-e.x[0])/t,u=(n-1)/(e.z[n-1]-e.z[0])/n,d=new x(c,u,.5/t-e.x[0]*c,.5/n-e.z[0]*u);for(let i=0;i<t*n;i++){r[i*4]=e.sunlight[i],r[i*4+1]=e.sky[i],r[i*4+2]=e.slope[i];let c=e.meters,l=i%t,u=i/t|0,d=Math.round(e.surface(o[l].i,s[u].i,o[l].f,s[u].f)*1e3);if(a[4*i+2]=d>>>8,a[4*i+3]=d&255,l>0&&l<t-1&&u>0&&u<n-1){let n=(c[i-1]-c[i+1])*.001/(e.x[l+1]-e.x[l-1]),r=(c[i-t]-c[i+t])*.001/(e.z[u+1]-e.z[u-1]),o=127/Math.sqrt(1+n*n+r*r);a[i*4]=Math.round(128+o*n),a[i*4+1]=Math.round(128+o*r)}else a[i*4]=a[i*4+1]=128;if(i%t>=3&&i%t<t-3&&i>=3*t&&i<t*(n-3)){let e=e=>c[i]-(c[i-e]+c[i+e]+c[i-t*e]+c[i+t*e])*.25;r[i*4+3]=Math.max(0,Math.min(255,128+e(1)*23+e(3)*4.5))}else r[i*4+3]=128}let f=new w(r,t,n),m=new w(a,t,n);for(let e of[f,m])e.magFilter=i,e.minFilter=p,e.generateMipmaps=!0,e.needsUpdate=!0;return new l({uniforms:{illumination:{value:f},aspects:{value:m},heightGrid:{value:d},mapBlend:{value:0},localShadows:{value:null},shadowCenter:{value:new R},showTrees:{value:!1}},vertexShader:`
  varying vec2 st;
  varying vec3 xyz;
  varying float height,exposed;
  uniform bool walking;
  uniform sampler2D aspects;
  uniform vec3 sun;
  uniform vec4 heightGrid;
  // 在真实山脊上沿日照射线逐步放大步长，估计远山投影。按顶点求解，避免每个像素都步进。
  // 地形图边界外没有数据，不重复最外缘的高程充当远山。低角度太阳采用软边过渡。
  float ridgeLight(vec3 p){
   if(!walking||sun.y<-.04||sun.y>.71)return 1.;
   vec2 axis=normalize(sun.xz);
   float inclination=sun.y/length(sun.xz);
   float shade=-1.,range=.094;
   for(int k=0;k<14;k++){
    vec2 q=(p.xz+axis*range)*heightGrid.xy+heightGrid.zw;
    if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))break;
    float h=dot(textureLod(aspects,q,0.).ba,vec2(65.28,.255));
    shade=max(shade,(h-p.y-.011)/range);
    range*=1.565;
   }
   return mix(smoothstep(shade-.047,shade+.054,inclination),1.,smoothstep(.56,.71,sun.y));
  }
  void main(){
   exposed=ridgeLight(position);
   st=uv;xyz=(modelMatrix*vec4(position,1.)).xyz;height=position.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.);
  }`,fragmentShader:`
  varying vec2 st;
  varying vec3 xyz;
  varying float height,exposed;
  uniform sampler2D illumination;
  uniform float mapBlend;
  uniform bool walking;
  ${Ri}
  ${Pi}
  ${Fi}
  // 小尺度的颜料颗粒沿用高程曲率纹理，采用不同的纸面比例，仅调节漫反射颜色。
  // 不改变真实顶点、地形法线、阴影边界、取样或拾取，放大后也不增加伪造的地物。
  float ink(vec2 a){
   vec2 q=.5+(abs(fract(a)*2.-1.)-.5)*vec2(.55,.49);
   return texture2D(illumination,q,-.65).a-.5;
  }
  void main(){
   vec4 field=texture2D(illumination,st);
   vec4 broad=texture2D(illumination,st,2.);
   vec3 diff=xyz-cameraPosition;
   vec3 dir=normalize(diff);
   float dist=length(diff);
   float slope=field.b;
   float relief=(field.a-.5)*.62;
   float ao=clamp(field.g+(field.g-broad.g)*.36,.0,1.);
   float direct=clamp(pow(field.r,1.11)+(field.r-broad.r)*.30+.13*relief,0.,1.);
   float border=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
   vec3 normal=vec3(0.,1.,0.);
   float bounce=1.;
   if(walking){
    vec2 axis=(texture2D(aspects,st,-.55).rg*255.-128.)/127.;
    normal=vec3(axis.x,sqrt(max(0.,1.-dot(axis,axis))),axis.y);
    float angle=dot(normal,sun);
    // 太阳落下后保留天空的漫反射，夜航仍可辨认背光面和近地坡度。
    direct=exposed*clamp(.18+angle*.91,0.,1.);
    field.r=direct;
    // 以山坡实际朝向估算夜空的侧向散射光，保留支脊的层次，不把午夜的太阳当作光源。
    bounce+=(1.-solar.x)*.52*(dot(normal,vec3(.57,.52,-.63))-.34)*smoothstep(.013,.21,dist);
   }
   if(walking&&suit){
    vec3 land=airborneLand(xyz,field,dist,normal);
    if(dist<.67)land=footColor(xyz,dist,land,direct);
    if(showTrees&&dist<.38){
     float local=texture2D(localShadows,.5+(xyz.xz-shadowCenter)/1.024).r;
     float shade=smoothstep(.024,.078,dist)*(1.-smoothstep(.21,.372,dist));
     land*=mix(vec3(1.),vec3(local,local*.94+.06,local*.81+.19),shade);
    }
    vec3 scene=airborneMist(land*bounce,xyz,dir,dist);
    gl_FragColor=vec4(mix(skyEdge(dir),scene,smoothstep(.0,.031,border)),1.);
    return;
   }
   float rock=clamp(.63*smoothstep(3.3,3.76,height)+smoothstep(.35,.71,slope),0.,1.);
   float grass=smoothstep(2.77,3.41,height-.21*slope);
   vec3 woodland=mix(vec3(.206,.332,.24),vec3(.47,.535,.305),smoothstep(.55,3.25,height));
   vec3 sunlit=mix(woodland,vec3(1.022,.677,.302),grass);
   sunlit=mix(sunlit,vec3(1.01,.837,.619),rock);
   vec3 shade=mix(vec3(.032,.112,.131),vec3(.179,.21,.228),grass);
   shade=mix(shade,vec3(.167,.242,.297),rock);
   vec3 base=mix(shade,sunlit,clamp(1.29*direct,0.,1.));
   base*=clamp(.44+ao*.83+.16*relief,.45,1.24);
   base+=vec3(.105,.105,.103)*relief;
   base+=vec3(.024,.044,.063)*smoothstep(.43,.92,ao);
   if(!walking&&dist<18.){
    vec2 q=xyz.xz+vec2(height*.65,-height*.45);
    float textureInk=ink(q*vec2(.044,.105))*.48+ink(vec2(q.y-q.x,q.x+q.y)*vec2(.065,.23))*.94;
    textureInk+=ink(q*vec2(.248,.54))*.69;
    base*=1.+(.73+.44*slope)*textureInk*(1.-smoothstep(6.,18.,dist));
   }
   float hazeDist=max(0.,dist-2.65)*mix(1.,.153,mapBlend);
   float valley=(1.-smoothstep(.8,3.13,height))*smoothstep(1.,14.,dist);
   float haze=1.-exp(-hazeDist*.072-.54*valley*(1.-.45*mapBlend));
   float warmth=pow(max(dot(dir,atlasSun),0.),4.);
   vec3 mist=mix(vec3(.255,.442,.554),vec3(.88,.674,.443),warmth);
   vec3 farAir=mix(mist,horizon(dir),smoothstep(9.,48.,hazeDist));
   vec3 color=mix(base,farAir,haze);
   color=mix(horizon(dir),color,smoothstep(.0,.031,border));
   if(walking){
    vec3 enriched=airborneLand(xyz,field,dist,normal);
    if(dist<.67)enriched=footColor(xyz,dist,enriched,direct);
    if(showTrees&&dist<.38){
     float shadow=texture2D(localShadows,.5+(xyz.xz-shadowCenter)/1.024).r;
     float forestShade=smoothstep(.032,.075,dist)*(1.-smoothstep(.21,.372,dist));
     enriched*=mix(1.,shadow,.82*forestShade);
    }
    color=valleyMist(enriched*bounce,dir,dist);
    color=mix(skyEdge(dir),color,smoothstep(.0,.031,border));
   }
   gl_FragColor=vec4(color,1.);
  }`})}var Hi=class{group=new z;levels=[1,2,4,8].map(Li);tiles=[];material;constructor(e,t={}){this.material=Vi(e),Object.assign(this.material.uniforms,t);let n=Ii,r=e.x.length,i=e.z.length,a=4225;for(let t=0;t<i-1;t+=n)for(let o=0;o<r-1;o+=n){let s=new Float32Array(3*a),c=new Float32Array(2*a),l=0;for(let a=t;a<=t+n;a++)for(let t=o;t<=o+n;t++)s[3*l]=e.x[t],s[3*l+1]=e.meters[a*r+t]/1e3,s[3*l+2]=e.z[a],c[2*l]=(t+.5)/r,c[2*l+1]=(a+.5)/i,l++;let u=new F;u.setAttribute(`position`,new b(s,3)),u.setAttribute(`uv`,new b(c,2)),u.setIndex(this.levels[0]),u.computeBoundingBox(),u.computeBoundingSphere();let f=new d(u,this.material);f.matrixAutoUpdate=!1,this.tiles.push(f),this.group.add(f)}}setView(e,t,n,r,i){let a=this.material.uniforms;a.showTrees.value=!!i?.group.visible,i&&(a.localShadows.value=i.shadows,a.shadowCenter.value.copy(i.center)),this.material.uniforms.mapBlend.value=n,this.group.scale.y=t;for(let n of this.tiles){let i=n.geometry.boundingBox,a=e.position,o=Math.max(0,i.min.x-a.x,a.x-i.max.x),s=Math.max(0,i.min.z-a.z,a.z-i.max.z),c=Math.max(0,a.y-t*i.max.y),l=Math.max(i.max.x-i.min.x,i.max.z-i.min.z)*.5,u=Math.sqrt(o*o+c*c+s*s)*(r?1.52:1)/Math.sqrt(l),d=this.levels[u<5.9?0:u<12?1:u<26?2:3];n.geometry.index!==d&&n.geometry.setIndex(d)}}dispose(){this.material.uniforms.illumination.value.dispose(),this.material.uniforms.aspects.value.dispose(),this.material.dispose(),this.tiles.forEach(e=>e.geometry.dispose()),this.group.clear()}};function Ui(e){let t=new Pr;t.setPositions(e.focus.flatMap(e=>[e.x,e.y,e.z]));let n=new _r({color:4533005,linewidth:4.6,depthWrite:!1,transparent:!0,opacity:.38}),r=new _r({color:16767859,linewidth:2.65,depthWrite:!1,transparent:!0}),i={value:0};for(let e of[n,r])e.onBeforeCompile=e=>{e.uniforms.overview=i,e.fragmentShader=`uniform float overview;
`+e.fragmentShader.replace(`#include <fog_fragment>`,`gl_FragColor.a *= mix(1.0 - smoothstep(8.5, 15.0, 1.0/gl_FragCoord.w), 1.0, overview);`)};let a=new Fr(t,n),o=new Fr(t,r),s=new z;return a.renderOrder=2,o.renderOrder=3,s.add(a,o),{trace:s,overview:i,dispose(){n.dispose(),r.dispose(),t.dispose()}}}var Wi=class{renderer;weather=new We(Math.random,`clear`);precipitation=new bn;animals;camera=new m(47,1,.012,180);scene=new ee;sky=zi(this.camera);meadow;river;stream;lighting=new Ye;chase=new ki;hiker;get obstacles(){return this.meadow?.obstacles}pilot;flyer;hillside;mountains;marker;field;width=1;height=1;gain=1;light=!1;constructor(e,t,n,r){this.field=t,this.river=new ht(t);let i=e.getContext(`webgl2`,{alpha:!1,antialias:!0,powerPreference:`high-performance`});if(!i)throw Error(`此设备未启用 WebGL 2`);this.renderer=new L({canvas:e,context:i,alpha:!1,antialias:!0}),r&&(this.meadow=new Qt(r,this.weather.day.uniforms,this.river,this.lighting),this.scene.add(this.meadow.cover.group),this.stream=new Ni(t,this.river,this.meadow.uniforms),this.scene.add(this.stream.group),this.animals=new pr(this.weather,this.meadow.uniforms.herdShadow.value,this.meadow.uniforms.skyPattern.value,this.lighting),this.scene.add(this.meadow.group,this.animals.group),Object.assign(this.sky.material.uniforms,this.meadow.uniforms)),this.mountains=new Hi(t,this.meadow?.uniforms),this.marker=Ui(n),this.scene.add(this.sky,this.mountains.group,this.marker.trace,this.precipitation.mesh)}watchHour(e,t){return Me(e,this.field,t,e=>this.meadow?.blocksSun(t,e)??!1)}resize(e,t){this.width=e,this.height=t,this.camera.aspect=e/t;let n=Math.min(devicePixelRatio,this.light?1:1.8,Math.sqrt((this.light?14e5:34e5)/(e*t)));this.renderer.setPixelRatio(n),this.renderer.setSize(e,t,!1)}atmosphere(e,t,n){if(!this.meadow)return;let r=this.meadow.uniforms,i=this.weather.state;r.weather.value=H(i.cover+e*.12),r.fogBank.value=i.fog,r.rain.value=i.rain,r.snow.value=i.snow,this.precipitation.show(this.camera.position,this.weather,t,this.light,n)}drawWalk(e,t,n,r=.016){this.pilot&&(this.pilot.group.visible=!1),this.flyer&&(this.flyer.group.visible=!1);let i=this.camera,{foot:a,stride:o}=e.pose(t);if(this.meadow){let t=this.meadow.uniforms;t.stride.value=o,t.feet.value.copy(a),t.heading.value.set(Math.sin(e.facing),-Math.cos(e.facing)),this.meadow.show(e.path,this.weather.drift,a,this.light),this.hiker||(this.hiker=new Oi({...this.weather.day.uniforms,...this.lighting.uniforms}),this.scene.add(this.hiker.group))}let s=this.chase.frame(i,e,t,r,this.obstacles);this.hiker&&(this.hiker.group.visible=s,s&&this.hiker.pose(e,n,this.weather.state)),this.stream?.show(a,n,e),!this.hillside&&this.meadow&&!this.light&&(this.hillside=new ni(this.meadow.uniforms.skyPattern.value,this.weather.day.uniforms,this.meadow.cover.leafMap),this.scene.add(this.hillside.group)),this.hillside?.show(this.field,i.position,0,this.light,this.river),this.atmosphere(e.path.place.mist,n,0),this.animals?.show(e.path,void 0,a,this.weather,n,this.light,this.obstacles,this.meadow?.cover.pastures.herd),this.marker.trace.visible=!1,this.meadow&&this.lighting.update(this.scene,this.renderer,e,this.weather.day.uniforms,this.meadow.cover.leafMap,n,this.light),this.mountains.setView(i,1,0,this.light,this.hillside),this.renderer.render(this.scene,i)}drawCrossing(e,t){let n=this.camera,{p:r,yaw:i,pitch:a}=e.camera(this.field);this.lighting.off(),this.hiker&&(this.hiker.group.visible=!1),this.animals&&(this.animals.group.visible=!1),e.valley?(this.hillside?.show(this.field,r,(r.y-this.field.height(r.x,r.z))*1e3,this.light,this.river),this.stream?.show(r,t)):(this.hillside&&(this.hillside.group.visible=!1),this.stream&&(this.stream.group.visible=!1)),this.meadow&&(this.meadow.group.visible=this.meadow.cover.group.visible=!1,this.meadow.uniforms.suit.value=!0,this.meadow.uniforms.nearDetail.value=0,this.meadow.uniforms.breeze.value=this.weather.drift),this.marker.trace.visible=!1,n.clearViewOffset(),n.near=.004,n.fov=58,n.position.copy(r),n.rotation.set(a,-i,0,`YXZ`),n.updateProjectionMatrix(),n.updateMatrixWorld(),this.atmosphere(.08,t,0),this.mountains.setView(n,1,0,this.light,this.hillside),this.renderer.render(this.scene,n)}drawWings(e,t,n){this.lighting.off(),this.hiker&&(this.hiker.group.visible=!1),this.stream&&(this.stream.group.visible=!1);let r=e.flight,i=this.camera;this.pilot&&this.flyer||(this.pilot=new Mn(this.weather.day.uniforms),this.flyer=new qr(this.weather.day.uniforms),i.add(this.pilot.group),this.scene.add(i,this.flyer.group));let a=Be(i,e,t);if(this.pilot.pose(r,i,t,a),this.flyer.pose(e,a,t),!this.hillside&&r.clearance<1200&&!this.light&&this.meadow&&(this.hillside=new ni(this.meadow.uniforms.skyPattern.value,this.weather.day.uniforms,this.meadow.cover.leafMap),this.scene.add(this.hillside.group)),this.hillside?.show(this.field,i.position,r.clearance,this.light),this.meadow){let t=e.site.landing?W(H((14-r.clearance)/10)):1;this.meadow.show(e.site,this.weather.drift,i.position,this.light,t),this.meadow.uniforms.stride.value=0,this.atmosphere(e.site.place.mist,n,r.surge),this.animals?.show(e.site,r,i.position,this.weather,n,this.light)}this.marker.trace.visible=!1,this.mountains.setView(i,1,0,this.light,this.hillside),this.renderer.render(this.scene,i)}draw(e,t){this.lighting.off(),this.hiker&&(this.hiker.group.visible=!1),this.stream&&(this.stream.group.visible=!1),this.precipitation.mesh.visible=!1,this.animals&&(this.animals.group.visible=!1),this.hillside&&(this.hillside.group.visible=!1),this.pilot&&(this.pilot.group.visible=!1),this.flyer&&(this.flyer.group.visible=!1),this.meadow?.hide(),this.marker.trace.visible=!0,this.camera.near=.012,this.camera.fov=47;let n=this.camera;this.gain=t,n.position.copy(_e(e,this.field,t)),n.lookAt(e.x,e.y,e.z),n.setViewOffset(this.width,this.height,(.5-e.u)*this.width,(.5-e.v)*this.height,this.width,this.height),n.updateMatrixWorld();let r=W(H((e.range-7)/13));this.mountains.setView(n,t,r,this.light),this.marker.overview.value=r,this.marker.trace.scale.y=t,this.marker.trace.position.y=.019*t+.045*r,this.renderer.render(this.scene,n)}freeze(){let e=this.camera,t=new ri(e,this.field,this.hiker?.group.visible?this.obstacles:void 0);return this.hiker&&t.subject(`徒步者`,this.hiker.group,[1.6,1.66,4.41],[0,1.02,0],39,e.aspect),this.flyer&&t.subject(`翼装`,this.flyer.group,[2.9,1.96,-4.87],[0,0,0],38,e.aspect),this.animals?.subjects(t,e.position,e.aspect),t}drawPhoto(e){e.frame(this.camera),this.pilot&&(this.pilot.group.visible=!1),this.mountains.setView(this.camera,1,0,this.light,this.hillside),this.renderer.render(this.scene,this.camera)}project(e){let t=this.camera,n=new k(e.x,e.y*this.gain+this.marker.trace.position.y,e.z),r=n.clone().project(t);if(this.marker.overview.value<.12&&n.distanceTo(t.position)>15||r.z<-1||r.z>1||Math.abs(r.x)>1||Math.abs(r.y)>1)return;let i=t.position.clone().sub(n),a=Math.min(400,Math.ceil(Math.hypot(i.x,i.z)/.04));for(let e=1;e<a;e++){let t=e/a;if(this.gain*this.field.height(n.x+i.x*t,n.z+i.z*t)>n.y+i.y*t+.004)return}return{x:(.5+.5*r.x)*this.width,y:(.5-.5*r.y)*this.height}}dispose(){this.precipitation.dispose(),this.lighting.dispose(),this.animals?.dispose(),this.hiker?.dispose(),this.pilot?.dispose(),this.flyer?.dispose(),this.hillside?.dispose(),this.stream?.dispose(),this.meadow?.dispose(),this.sky.material.dispose(),this.sky.geometry.dispose(),this.mountains.dispose(),this.marker.dispose(),this.renderer.dispose()}};function Gi(e,t,n,r,i){let a=new Map,o=()=>{let[e,t]=[...a.values()];return e&&t?Math.hypot(e.x-t.x,e.z-t.z):0},s=(e,i=!1)=>{let a=t();n({...a,range:H(a.range*e,.46,r())},i)},c=e=>{e.cancelable&&e.preventDefault()};e.addEventListener(`contextmenu`,c),e.addEventListener(`pointerdown`,t=>{i()||(t.pointerType!==`mouse`||t.button===0||t.button===2)&&(c(t),e.setPointerCapture(t.pointerId),a.set(t.pointerId,{x:t.clientX,z:t.clientY}))}),e.addEventListener(`pointermove`,e=>{let r=a.get(e.pointerId);if(!r||i())return;let c=o(),l=e.clientX-r.x,u=e.clientY-r.z;if(r.x=e.clientX,r.z=e.clientY,l||u){if(a.size===1){let e=t();n({...e,yaw:e.yaw-l*.005,pitch:H(e.pitch+u*.004,6*ue,85*ue)})}else a.size===2&&c>8&&s(H(c/Math.max(o(),8),.75,1.33))}});let l=e=>a.delete(e.pointerId);e.addEventListener(`pointercancel`,l),e.addEventListener(`pointerup`,l),e.addEventListener(`lostpointercapture`,l);let u=!1,d=1,f=K(`view`);f.addEventListener(`wheel`,e=>{if(c(e),i()||(u||a.size>=2)&&(e.ctrlKey||e.metaKey))return;let t=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?window.innerHeight:1);t!==0&&s(Math.exp(H(t*(e.ctrlKey||e.metaKey?.009:.0016),-.45,.45)))},{passive:!1,capture:!0});for(let e of[`gesturestart`,`gesturechange`,`gestureend`])f.addEventListener(e,t=>{if(c(t),i())return;u=e!==`gestureend`;let n=t.scale||1;e===`gesturechange`&&a.size<2&&s(d/n),d=e===`gestureend`?1:n},{passive:!1,capture:!0});window.addEventListener(`blur`,()=>{u=!1,d=1,a.clear()}),K(`plus`).onclick=()=>s(.72,!0),K(`minus`).onclick=()=>s(1.39,!0),K(`north`).onclick=()=>n({...t(),yaw:0},!0)}var Ki=K(`flight`),qi=K(`info`),Ji=matchMedia(`(prefers-reduced-motion: reduce)`),Yi=[...document.querySelectorAll(`[data-mode]`)],Xi=0;function Zi(e){let t=K(`notice`);t.textContent=e,t.hidden=!1,clearTimeout(Xi),Xi=window.setTimeout(()=>{t.hidden=!0},2800)}function Qi(){K(`license`).textContent=gn,K(`close`).onclick=()=>qi.close(),K(`about`).onclick=()=>qi.showModal(),qi.addEventListener(`click`,e=>{if(e.target!==qi)return;let t=qi.getBoundingClientRect();(e.clientX<t.left||e.clientX>t.right||e.clientY<t.top||e.clientY>t.bottom)&&qi.close()});let e=K(`expand`),t=document.getElementById(`expand-path`),n=t.getAttribute(`d`);e.hidden=!document.fullscreenEnabled,e.onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{if(!document.fullscreenElement&&!K(`hud`).hidden&&!document.body.matches(`.flat,.failed`)){if(e.hidden=!0,document.body.matches(`.walking`)){Zi(`当前窗口不支持系统全屏`);return}K(`cinema`).click(),Zi(`此窗口不支持系统全屏，已收起解说。点右上角眼睛恢复。`)}else Zi(`当前窗口无法切换全屏`)}},document.addEventListener(`fullscreenchange`,()=>{let r=!!document.fullscreenElement;t.setAttribute(`d`,r?`M10 4v6H4m10-6v6h6m0 4h-6v6M4 14h6v6`:n),e.title=r?`退出全屏`:`全屏`,e.setAttribute(`aria-label`,e.title)}),K(`retry`).onclick=()=>location.reload()}function $i(e,t){let n=new he(e),r;try{r=new Wi(Ki,e,n,t)}catch(e){if(!(e instanceof Error&&/webgl/i.test(e.message)))throw e;document.body.classList.add(`flat`),K(`message`).textContent=`当前设备未启用 WebGL 2，已切换到真实高程剖面。启用硬件加速后可重试三维模式。`,K(`progress`).hidden=!0,K(`retry`).hidden=!1,K(`tip`).textContent=`拖动剖面定位　空格播放或暂停`}let i=innerWidth,a=innerHeight,o=+(location.hash===`#summit`),s=1.6,c=`follow`,l=!1,u=1,d=()=>n.follow(o,s,i/a),f=d(),p=f,m,h=0,g=0,_=0,v=-1,y=on(Ki,e,n,N,Zi,r?.obstacles,r?.river,r?.weather),b=hn(Ki,e,n,y,N),x=r&&t?Fe(r,()=>(g=0,K(`notice`).hidden=!0,y.freeze(),b.pause(),K(`nature-menu`).hidden||K(`nature-toggle`).click(),b.view?`翼装飞行`:y.tour?.crossing?`飞越山谷`:y.walker.path.place.name),()=>{g=0,y.restoreAudio(),Ki.focus({preventScroll:!0}),b.paused&&Zi(`飞行已暂停，按空格继续`)},N,Zi):void 0,S=r&&t?Ge(r.weather,y.sound,N,y.awaken,()=>b.paused,(e,t)=>{let n=b.view?.flight.position.clone()??y.walker.pose(y.steady).position;b.view&&(n.y+=.00165);let i=r.watchHour(e,n);r.weather.day.seek(i,!t);let a=Ne(e,i,b.view?.flight.launch===`cloud`&&b.view.chase>.5);b.view?Le(b.view,a,t||y.steady):y.observe(a,t)}):void 0,C=Ce(n,R);C(o),v=o;let w=K(`anchors`),T=K(`cursor`),E=n.scenes.map(e=>{let t=document.createElement(`button`);return t.hidden=!0,t.className=`pin`,t.innerHTML=`<span>${e.name}</span>`,t.setAttribute(`aria-label`,`观察`+e.name),t.onclick=()=>R(e.t,!0),w.append(t),{button:t,point:n.at(e.t),t:e.t}}),D=!1,O={top:100,bottom:a-220,summary:a-260,right:i-100,near:0,far:a};function k(){i=Math.max(1,Ki.clientWidth),a=Math.max(1,Ki.clientHeight),r?.resize(i,a),A(),m=void 0,N()}function A(){let e=document.querySelector(`.camera`).getBoundingClientRect();O={top:document.querySelector(`header`).getBoundingClientRect().bottom+6,bottom:document.querySelector(`.console`).getBoundingClientRect().top-8,summary:document.querySelector(`.summary`).getBoundingClientRect().top,right:e.left-6,near:e.top-6,far:e.bottom+6}}K(`cinema`).onclick=()=>{D=!D,document.body.classList.toggle(`cinema`,D);let e=D?`展开解说`:`收起解说`;K(`cinema`).setAttribute(`aria-label`,e),K(`cinema`).setAttribute(`aria-pressed`,String(D)),K(`cinema`).title=e+`（H）`,K(`cinema-gain`).textContent=`　·　起伏 `+s+`×`,A(),N()};function j(){if(!r)return;let e=r.project(n.at(o));if(T.hidden=!e||e.y>O.bottom||e.y<O.top,e&&(T.style.transform=`translate3d(${e.x}px,${e.y}px,0)`),D)return;let t=[],s=i<720||a<521,c=[n.chapter(o),0,E.length-1,...E.keys()];for(let n of new Set(c)){let c=E[n],l=r.project(c.point);if(!l||l.x<7||l.x>i-7||l.y<O.top||l.y>O.bottom){c.button.hidden=!0;continue}let u=Math.abs(c.t-o)<.003,d=i/a<.92&&f.range>19?[[l.x<i*.45?58:-58,0],[0,-38],[0,38],[59,0],[-59,0]]:[[0,s?-38:-51]],p=s?35:45,m=d.find(([n,r])=>{let a=l.x+n,o=l.y+r;return a>p+4&&a<i-p-4&&o>O.top+15&&o<O.summary-16&&!(a+p>O.right&&o>O.near-17&&o<O.far+17)&&!t.some(e=>Math.abs(a-e.x)<p*2+7&&Math.abs(o-e.y)<38)&&!(e&&Math.abs(a-e.x)<p+12&&Math.abs(o-e.y)<23)});if(!m){c.button.hidden=!0;continue}let[h,g]=m;t.push({x:l.x+h,y:l.y+g}),c.button.hidden=!1,c.button.classList.toggle(`chosen`,u),c.button.style.setProperty(`--px`,h+`px`),c.button.style.setProperty(`--py`,g+`px`),c.button.style.setProperty(`--stem`,Math.hypot(h,g)+`px`),c.button.style.setProperty(`--direction`,Math.atan2(g,h)+`rad`),c.button.style.transform=`translate3d(${l.x}px,${l.y}px,0)`}K(`dial`).style.transform=`rotate(${-f.yaw/ue}deg)`}let M=0;function N(){clearTimeout(M),h||document.hidden||document.body.classList.contains(`failed`)||(h=requestAnimationFrame(F))}function P(e){r&&!r.light&&e&&(_=e>48?_+1:Math.max(0,_-1),_>=22&&(r.light=!0,r.resize(i,a),Zi(`已降低远景绘制密度，保留真实高程`)))}function F(e){h=0;let t=g?Math.max(0,e-g):0;if(g=e,x?.active){S?.(e,!1),x.draw(),g=0;return}let _=y.active&&!y.tour?.paused&&!b.paused&&!qi.open&&!document.hidden,w=S?.(e,_)??0,T=()=>{g=0,_&&(!Ji.matches||r?.weather.day.flowing)&&(M=window.setTimeout(N,r?.light?94:34))};if(b.view&&r){let e=b.tick(Math.min(t,100)/1e3);r.drawWings(b.view,y.steady,w),e?(P(t),N()):T();return}if(y.active&&r){let e=y.tick(t/1e3);y.tour?.crossing?r.drawCrossing(y.tour.crossing,w):r.drawWalk(y.walker,y.steady,w,Math.min(.1,t/1e3||.034)),e?(P(t),N()):T();return}l&&(o=H(o+Math.min(t,125)*u/96e3),Math.round(o*96*1e3)===96e3&&(o=1,I(!1)),P(t));let E=c===`follow`?d():c===`overview`?n.overview(s,i/a):p;if(m){let t=(e-m.start)/m.ms;f=ge(m.from,E,t),t>=1&&(m=void 0)}else f=E;o!==v&&(C(o),v=o),r?.draw(f,s),j(),l||m?N():g=0}function I(e){l=e,e&&(o>=1&&(o=0,m=void 0),c===`orbit`&&L(`follow`,!0),g=0);let t=K(`play`);t.title=(l?`暂停飞越`:o>=1?`重新播放`:`播放飞越`)+`（空格）`,t.setAttribute(`aria-label`,t.title.split(`（`)[0]),K(`play-path`).setAttribute(`d`,l?`M6 5h4v14H6zM14 5h4v14h-4z`:`M7 4 20 12 7 20Z`),N()}function ee(e){m=Ji.matches||!r?void 0:{from:f,start:performance.now(),ms:e},N()}function L(e,t){e===`orbit`&&(I(!1),p=f),c=e,K(`tip`).textContent=e===`orbit`?`自由观察　拖动旋转　按 Esc 回到跟随`:`拖动旋转　滚轮缩放　拖动剖面定位`,Yi.forEach(e=>e.setAttribute(`aria-pressed`,String(e.dataset.mode===c))),t?ee(840):(m=void 0,N())}function R(e,t=!1){o=H(e),I(!1),c===`orbit`&&L(`follow`,!1),t&&c!==`overview`?ee(780):(m=void 0,N())}function te(e){let t=n.scenes.map(e=>e.t);R((e>0?t.find(e=>e>o+1e-4):t.reverse().find(e=>e<o-1e-4))??+(e>0),!0)}for(let e of Yi)e.onclick=()=>L(e.dataset.mode,!0);K(`play`).onclick=()=>I(!l),K(`speed`).onclick=()=>{let e=[.5,1,1.5,2,4];u=e[(e.indexOf(u)+1)%e.length],K(`speed`).textContent=u+`×`},K(`previous`).onclick=()=>te(-1),K(`next`).onclick=()=>te(1),K(`relief`).onclick=()=>{let e=s;s=s===1.6?1:1.6,K(`gain`).textContent=s+`×`,f={...f,y:f.y*s/e},c===`orbit`&&(p={...p,y:p.y*s/e}),m=void 0,N()},Gi(Ki,()=>c===`orbit`&&!m?p:f,(e,t=!1)=>{c!==`orbit`&&L(`orbit`,!1),p=e,t?ee(360):(m=void 0,N())},()=>Math.max(34,n.overview(s,i/a).range),()=>y.active),K(`perspective`).onclick=()=>{if(I(!1),D&&K(`cinema`).click(),y.active){let e=y.walker.path.chapter;y.set(!1,e),R(n.scenes[e].t),L(`overview`,!1)}else y.set(!0,n.chapter(o));A(),N()},document.addEventListener(`keydown`,e=>{if(!(qi.open||e.altKey||e.ctrlKey||e.metaKey)){if(x?.active)x.key(e);else if(e.code===`KeyG`&&y.active)e.preventDefault(),e.repeat||K(`photo`).click();else if(b.view)b.key(e);else if(y.active)y.key(e);else if(e.code===`KeyH`||D&&e.key===`Escape`)e.preventDefault(),e.repeat||K(`cinema`).click();else if(e.code===`Space`){if(document.activeElement?.matches(`button:focus-visible`)&&document.activeElement!==K(`play`)&&!document.activeElement.closest(`.console`)&&document.activeElement!==K(`cinema`))return;e.preventDefault(),e.repeat||I(!l)}else[`ArrowLeft`,`ArrowRight`,`Home`,`End`].includes(e.key)?(e.preventDefault(),R(e.key===`Home`?0:e.key===`End`?1:o+(e.key===`ArrowLeft`?-1:1)*(e.shiftKey?10:2)/96)):e.key===`Escape`&&c===`orbit`&&L(`follow`,!0)}}),K(`about`).onclick=()=>{I(!1),y.pause(),b.pause(),qi.showModal()},document.addEventListener(`visibilitychange`,()=>{document.hidden?(I(!1),clearTimeout(M),S?.(0,!1)):N()}),qi.addEventListener(`close`,N),Ji.addEventListener(`change`,N),window.addEventListener(`pagehide`,e=>{I(!1),e.persisted||(re.disconnect(),clearTimeout(M),cancelAnimationFrame(h),h=0,x?.dispose(),y.dispose(),r?.dispose())}),window.addEventListener(`resize`,k),Ki.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),x?.end(),y.pause(),b.pause(),I(!1),ea(`三维画面已中断，请重新加载以恢复。`)}),K(`hud`).hidden=!1,I(!1),y.set(!!r&&!!t&&location.hash!==`#flight`,n.chapter(o));function ne(){r&&t&&(x?.end(),location.hash===`#wingsuit`?(y.active||K(`perspective`).click(),b.enter()):b.view&&b.leave())}!location.hash&&document.body.dataset.start===`wingsuit`?b.enter():ne(),window.addEventListener(`hashchange`,ne);let re=new ResizeObserver(()=>{A(),N()});if(re.observe(K(`hud`)),k(),r&&(K(`loading`).hidden=!0),!t&&r){let e=K(`perspective`);e.title=`重试加载徒步材质`,e.setAttribute(`aria-label`,e.title),e.querySelector(`span`).textContent=`重试`,e.onclick=()=>location.reload(),Zi(`近景材质未能加载，已保留空中视角。可点右上角重试。`)}}function ea(e){K(`loading`).hidden=!1,K(`message`).textContent=e,K(`progress`).hidden=!0,K(`retry`).hidden=!1,document.body.classList.add(`failed`)}async function ta(){Qi();let e=(e,t)=>{K(`message`).textContent=e,K(`progress`).value=t};try{let[t,n]=await Promise.all([le(e),Lt().catch(()=>void 0)]);e(`构建三维山脊与高程剖面`,.9),await new Promise(requestAnimationFrame),$i(t,n)}catch(e){console.error(e),ea((e instanceof Error?e.message:`地形加载中断`)+`。请检查本地文件或网络连接后重试。`)}}ta();
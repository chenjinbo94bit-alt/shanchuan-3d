import type {Place} from './types.ts';
// 这些标签只帮助识别区域格局，不是按海拔阈值计算的阶梯边界。
export const teachingLabels:Place[]=[
 {id:'step-label-1',name:'Ⅰ 青藏高原',center:[89.5,33.5],bounds:[80,28,98,36]},
 {id:'step-label-2',name:'Ⅱ 高原与盆地',center:[106,41],bounds:[100,28,114,42]},
 {id:'step-label-3',name:'Ⅲ 平原与丘陵',center:[118,30],bounds:[112,24,123,40]},
].map(p=>({...p,center:p.center as [number,number],bounds:p.bounds as [number,number,number,number],kind:'landform',aliases:[],summary:'三级阶梯区域标签，非测绘边界。',facts:[],sources:[{title:'中科院地理资源所：中国地貌',url:'https://igsnrr.cas.cn/cbkx/kpyd/zgdl/cndm/202009/t20200910_5692389.html'}],priority:0,guide:true})) as Place[];

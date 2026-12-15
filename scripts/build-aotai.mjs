import {build} from 'vite';

// 全国地图和鳌太线分别构建，进入徒步时才加载专项场景的代码与材质。
// 静态地图数据在全国页构建时只复制一次，增量构建飞越页不能清理全国页的产物。
await build({publicDir:false,build:{modulePreload:false,emptyOutDir:false,rolldownOptions:{input:'aotai.html'}}});

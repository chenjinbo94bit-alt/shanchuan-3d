# 中国山川 · Shanchuan 3D

**在线体验**　[**3D 地图**](https://chenjinbo94bit-alt.github.io/shanchuan-3d/)　·　[**鳌太线徒步**](https://chenjinbo94bit-alt.github.io/shanchuan-3d/aotai.html)　·　[**翼装飞行**](https://chenjinbo94bit-alt.github.io/shanchuan-3d/aotai.html#wingsuit)

用 Three.js 在浏览器里探索真实高程。可以从全国地势飞近珠峰，沿长江穿过三峡，也可以走进秦岭，背包徒步或展开翼装。

无需下载或登录。建议使用开启硬件加速的桌面浏览器。在线版保留真实高程、珠峰近景与三峡河道。部分河段采用全国尺度概略线形，秦岭溪流依据高程模拟。详见[在线版数据说明](docs/pages-data.md)。

[快速启动](#快速启动) · [数据与许可](THIRD_PARTY.md) · [参与共创](CONTRIBUTING.md) · [提出问题](https://github.com/chenjinbo94bit-alt/shanchuan-3d/issues)

![珠峰北壁。地形来自 Terrarium，岩雪纹理来自 2025 年 1 月的 Sentinel-2 影像。](docs/images/everest.jpg)

*浏览器实时截图。Contains modified Copernicus Sentinel data 2025.*

| 鳌山草甸 · 重装徒步 | 秦岭上空 · 翼装滑翔 |
| --- | --- |
| ![第三人称在草甸上行走，前方有羚牛](docs/images/hike.jpg) | ![俯瞰山脊与河谷，沿山脉控制飞行](docs/images/glide.jpg) |

## 快速启动

准备 **Node.js 22.18+**、**Python 3.9–3.13**（推荐 3.12，需含 venv 与 pip）、**curl** 和支持 WebGL 2 的桌面浏览器。建议开启硬件加速。无需 API Key。

首次运行前请阅读[数据使用条件](THIRD_PARTY.md)，尤其是 [HydroSHEDS 许可](https://data.hydrosheds.org/file/technical-documentation/HydroSHEDS_TechDoc_v1_4.pdf#page=24)。数据准备命令会从源站下载约 **404 MiB** 的原始数据，另需安装开发依赖。

```sh
git clone https://github.com/chenjinbo94bit-alt/shanchuan-3d.git
cd shanchuan-3d
npm ci
npm run setup
npm run dev
```

打开终端显示的本地地址，默认是 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。以后通常只需执行 `npm run dev`。如需指定 Python，首次准备前设置环境变量 `PYTHON`，例如在 macOS 或 Linux 运行 `PYTHON=python3.12 npm run setup`。

## 第一次探索

| 想做什么 | 从哪里开始 |
| --- | --- |
| 看三级阶梯 | 点「地势剖面」，沿 512 个采样点查看真实海拔。左键平移，右键旋转，滚轮缩放。 |
| 找一座山 | 搜索「五岳」「泰山」或「珠峰」，从结果打开详情。全国视角增强高差，近景可回到 1×。 |
| 看山谷和河流的关系 | 点「飞越」→「长江入海」，在时间轴跳到三峡。也可在「科考」模式选两点查看高差。 |
| 从山上走到星空下 | 点地图底部「鳌太线」。WASD 跟随视角行走，拖动转向，C 切换视角，V 换起点，J 体验一昼夜，G 摄影。 |
| 从云端滑翔 | 徒步页点「翼装飞行」。空格起飞或开伞，A / D 转向，W / S 调整俯仰，按住 Shift 加速，P 暂停。 |

也可以直达[珠峰近景](https://chenjinbo94bit-alt.github.io/shanchuan-3d/#everest)、[鳌太线徒步](https://chenjinbo94bit-alt.github.io/shanchuan-3d/aotai.html)和[翼装飞行](https://chenjinbo94bit-alt.github.io/shanchuan-3d/aotai.html#wingsuit)。

**精度和用途**　目录含 14 条山脉、20 处名山和山峰、12 组河流和水系、11 个地貌单元。山脉轴线为示意。地形由真实 DEM 采样生成，全国与局部细节的分辨率不同。地名、边界与岛屿受数据比例尺限制。地图用于地理学习和交互实验。鳌太线是虚拟场景，没有实地轨迹，不能用于导航、飞行训练或判断保护区通行条件。

## 构建在线版

在干净克隆中运行以下命令即可单独复现在线版。首次构建下载约 272 MiB 原始高程，按 SHA-256 校验并复用已有瓦片。脚本会在虚拟环境中安装压缩所需的 Pillow，无需先下载完整版河网。

```sh
npm ci
npm run build:pages
npm run test:pages
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist-pages
```

打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。`master` 保留源码，`gh-pages` 仅发布通过验证的 `dist-pages/` 内容，包含 `.nojekyll`。构建和测试命令不会自动推送。更新前请按实际部署子路径检查两个入口、搜索、长江与珠峰飞越、林下和溪流场景、翼装起飞与开伞。

## 数据准备与排错

- `npm run setup` 创建独立的 `.venv`，按[清单](public/terrain/manifest.json)核对 4,819 块地形瓦片，校验两份原始河网包，再生成河网、地势剖面、秦岭谷底参考线与三维网格。已校验过的文件会复用。
- **网络中断**时重跑同一命令。若河网站点较慢，可从官网分别下载[亚洲分区](https://data.hydrosheds.org/file/HydroRIVERS/HydroRIVERS_v10_as_shp.zip)和[西伯利亚分区](https://data.hydrosheds.org/file/HydroRIVERS/HydroRIVERS_v10_si_shp.zip)，原样放到 `.cache/hydro/as.zip` 和 `.cache/hydro/si.zip`，再执行 `npm run setup`。
- **校验不一致**时请核对[原包版本和摘要](docs/river-data.md)。上游可能发生了变化，请保留失败文件名和校验提示并提交 Issue，避免直接改写清单。
- **限制联网**时在地图「数据来源」中选择「仅使用本地数据」。普通模式可向 AWS 与 NASA GIBS 请求视窗对应的高程和历史影像。缺少细节时会回退到真实的低分辨率数据。

## 开发与共创

```sh
npm run check
npm test
npm run build
npm run preview
```

完整版构建生成 `dist/`，含全国图和鳌太线两个入口，需用 HTTP 服务从站点根目录提供。构建结果包含本机生成的地理数据，公开部署前须单独核对数据分发条件和地图使用要求。

欢迎从一次地理纠错、一个浏览器问题或一段新旅程开始。请看[贡献指南](CONTRIBUTING.md)和[现有议题](https://github.com/chenjinbo94bit-alt/shanchuan-3d/issues)。

[地形与影像](docs/data-sources.md) · [河流与水系](docs/river-data.md) · [山川条目来源](docs/catalog-sources.md) · [三级阶梯剖面](docs/terrain-presentation.md)

原创代码采用 [MIT](LICENSE)。地理数据、影像、材质和依赖分别遵循[原始来源条款](THIRD_PARTY.md)。地图使用 USGS / NOAA、Natural Earth、HydroRIVERS / HydroSHEDS、[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)、NASA GIBS 及 Copernicus Sentinel 数据。

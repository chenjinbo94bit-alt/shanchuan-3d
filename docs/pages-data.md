# 中国山川 · 在线体验数据说明

本页对应 GitHub Pages 公开版。适用于地理学习和虚拟体验。概略边界、山脉走向、模拟溪谷和场景机位均不能用于测绘、导航或现实穿越。

## 地形与辅助图层

- [Mapzen / AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 提供真实高程。源数据按层级来自 GMTED、ETOPO1、SRTM 等。SRTM terrain data courtesy of the U.S. Geological Survey. 见[来源署名](https://chenjinbo94bit-alt.github.io/shanchuan-3d/terrain-attribution.md)和[瓦片清单](https://chenjinbo94bit-alt.github.io/shanchuan-3d/terrain/manifest.json)。数据于 2026-11-26 至 2026-12-15 采集。
- 浏览器按需加载 4,819 块压缩高程。z12 保留 256 × 256 原始样点，其他层级按面积平均至 64 或 128 格并以 0.25 米编码。采样间距不等于高程精度。全国概览最高 z6，精选区域最高 z12，其他地区联网补充，缺片时回退到真实父级。
- 矢量坐标为 WGS 84 经纬度，展示采用 Web Mercator。地形高度按纬度修正投影尺度，视觉夸张不改变条目海拔。剖面沿折线从 z6 原图采样，见[剖面与阶梯](terrain-presentation.md)。
- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 公共领域数据，1∶1000 万。海岸、湖泊和行政界线采用同一来源，岛屿和线形有概括与缺失，不代表官方标准地图。山脉走向为教学示意，见[山川条目来源](catalog-sources.md)。
- [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) 的 Blue Marble 2004 和按需读取的 Global WELD 为历史合成影像。珠峰近景使用 [Sentinel-2 L2A](https://registry.opendata.aws/sentinel-2-l2a-cogs/)，Contains modified Copernicus Sentinel data 2025。见[影像清单](https://chenjinbo94bit-alt.github.io/shanchuan-3d/imagery/manifest.json)和[珠峰加工记录](https://chenjinbo94bit-alt.github.io/shanchuan-3d/imagery/everest.json)。

## 全国河网

[下载公开版 GeoJSON](https://chenjinbo94bit-alt.github.io/shanchuan-3d/data/rivers.geojson)。长江自宜宾至入海口取自 [OpenStreetMap 关系 9392345](https://www.openstreetmap.org/relation/9392345) 第 68 版（2026-07-16），按共享节点排序 65 条主干，保留三峡段及船闸，合计 4,045 个节点。该部分数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

其余河段使用 [Natural Earth 河流与湖泊中心线](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/) 2026-11-26 快照。按名称和地理范围提取 12 组河流与水系，珠江、海河保留多条支流。长江上游在宜宾附近沿原线裁切。金沙江和宜宾附近的接缝只由飞越镜头跨越，未补造连接河道。全国比例尺下存在概括，部分源头、分汊和入海段缺失，局部放大时河线和谷底可能有偏差。

## 鳌太线虚拟场景

从 130 块 z12 高程瓦片生成 2,231,361 个高程样点。主脊附近采样间距约 31.7 米。公开版用同一高程网格独立推算[模拟溪流](https://chenjinbo94bit-alt.github.io/shanchuan-3d/data/stream.json)，沿三角网边逐点下行。数据中的坐标为模型栅格下标。约 4.50 千米的溪流、石滩、水深、植被和天气只服务于画面表现，未进行实地水文测量。岩土贴图来自 [Poly Haven](https://polyhaven.com/license)，CC0。

[源码和处理脚本](https://github.com/chenjinbo94bit-alt/shanchuan-3d) · [原创代码许可](https://chenjinbo94bit-alt.github.io/shanchuan-3d/LICENSE.txt) · [Three.js 许可](https://chenjinbo94bit-alt.github.io/shanchuan-3d/three-license.txt)。第三方资料按各自条款提供。

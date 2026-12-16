# 第三方数据、素材与软件

[MIT 许可](LICENSE)覆盖本项目的原创代码。原始数据、加工后的地理文件、影像、素材与第三方软件分别沿用各自条款。下表区分克隆时获得的文件和在本地生成的文件。开源代码的许可不自动覆盖地图数据或构建产物。

## GitHub Pages 在线版

[在线数据说明](docs/pages-data.md)与[公开版生成程序](scripts/prepare-pages.py)记录了来源及处理方式。地形来自 Mapzen，按原分辨率或面积平均压缩。河道取自 Natural Earth 和 OpenStreetMap。[河网 GeoJSON](https://chenjinbo94bit-alt.github.io/shanchuan-3d/data/rivers.geojson) 中的长江宜宾至入海口部分由 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 提供，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 分发。秦岭溪流仅根据高程网格独立模拟。该构建不获取或分发 HydroRIVERS 及其河道派生文件。

## 在本地获取和生成

| 来源 | 使用方式 | 条款与署名 |
| --- | --- | --- |
| [Mapzen / AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) | 仓库附[路径与 SHA-256](public/terrain/manifest.json)。setup 下载 4,819 块 Terrarium PNG，生成 512 点剖面与秦岭网格。 | USGS、NOAA 等上游提供方的来源与许可见[完整署名](public/terrain-attribution.md)和 [Joerd 数据源表](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)。SRTM terrain data courtesy of the U.S. Geological Survey. |
| [HydroRIVERS v1.0](https://www.hydrosheds.org/products/hydrorivers) | 从官方源取得亚洲和西伯利亚两个 ZIP。在本机生成全国河网与秦岭溪流参考线。原包与这两份生成结果均未提交。 | HydroRIVERS / HydroSHEDS。获取前请阅读 [HydroSHEDS License Agreement](https://data.hydrosheds.org/file/technical-documentation/HydroSHEDS_TechDoc_v1_4.pdf#page=24) 和 [HydroRIVERS 技术说明](https://data.hydrosheds.org/file/technical-documentation/HydroRIVERS_TechDoc_v10.pdf)。 |
| [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) | 卫星增强模式按需请求 Blue Marble 与 Global WELD 历史合成影像。 | 感谢 NASA GIBS 和 ESDIS 提供影像服务。[NASA 媒体使用指南](https://www.nasa.gov/nasa-brand-center/images-and-media/)适用。 |

**HydroSHEDS v1**　由完整版脚本在本机生成的地图使用 HydroSHEDS version 1 database，© World Wildlife Fund, Inc. (2006–2022)。WWF 未评估本项目的加工结果，对其准确性、完整性、时效性与用途适合性不作保证。上游还包括 USGS、NASA、ESRI、CIAT、UNEP-WCMC、WWF、澳大利亚联邦与英国王室的授权资料。请参阅[权利声明及分发条款原文](https://data.hydrosheds.org/file/technical-documentation/HydroSHEDS_TechDoc_v1_4.pdf#page=25)和 [HydroSHEDS](https://www.hydrosheds.org/)。

引用 Lehner, B. & Grill, G. (2013). *Global river hydrography and network routing: baseline data and new approaches to study the world's large river systems*. Hydrological Processes, 27(15), 2171–2186. [DOI 10.1002/hyp.9740](https://doi.org/10.1002/hyp.9740).

## 直接随源码提供

- **OpenStreetMap**　[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[长江主干快照](scripts/input/yangtze-osm.json)源自 [relation 9392345](https://www.openstreetmap.org/relation/9392345)，2026-11-26 取得，关系版本 68。仅提取主干成员、节点及必要标签。[加工方法](docs/river-data.md)和[提取程序](scripts/prepare-rivers.py)随库提供。衍生河网中的 OSM 部分保留来源、关系版本、way 编号与许可。
- **Natural Earth**　Made with Natural Earth。[公共领域使用说明](https://www.naturalearthdata.com/about/terms-of-use/)。海岸、海陆、湖泊、边界与河流名称参考线来自 1∶1000 万矢量快照，见[索引](public/data/context-sources.json)和[河流输入](scripts/input/ne-rivers.geojson)。边界采用来源数据的概化口径。
- **NASA Blue Marble Next Generation**　Reto Stöckli，NASA Earth Observatory / Goddard Space Flight Center。[产品说明](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/)。106 张 GIBS 概览 JPEG 用于地理展示，见[影像清单](public/imagery/manifest.json)。NASA 未参与本项目或为其背书。
- **Copernicus Sentinel-2**　Contains modified Copernicus Sentinel data 2025. 珠峰纹理使用 2025-01-31 的两景 L2A 数据，经重投影、拼接、岩雪色调处理和压缩。见[法律声明](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice)和[输入窗口与摘要](public/imagery/everest.json)。
- **Poly Haven**　[CC0](https://polyhaven.com/license)。[Lichen Rock](https://polyhaven.com/a/lichen_rock)、[Stony Dirt Path](https://polyhaven.com/a/stony_dirt_path)、[Rocky Terrain](https://polyhaven.com/a/rocky_terrain) 的五张通用地表贴图位于 `src/aotai/materials/`。
- **应用截图和缩略图**　`docs/images/`、`public/views/` 与 `src/aotai/landscapes.webp` 来自本项目渲染器。地形、影像和地表素材的来源同上。地名、高程和地理介绍的参考资料见[条目来源](docs/catalog-sources.md)。
- **Three.js 与 OrbitControls**　[MIT 许可全文](public/three-license.txt)。npm 依赖版本见 [package-lock.json](package-lock.json)，地理处理依赖见 [requirements.txt](requirements.txt)，各包自带许可文件。

## 再发布前

`npm run build` 会把本地生成的河网、高程和影像写入网站，打包时还会内嵌溪流参考线。公开托管、打包或再分发这些文件之前，请检查适用的数据条件、署名、派生数据库义务与当地地图使用要求。不要将构建目录作为 MIT 源码附件上传。

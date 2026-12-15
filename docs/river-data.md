# 河流数据来源与加工说明

获取日期：2026-11-26。坐标系：WGS 84 / EPSG:4326，顺序为经度、纬度。浏览器资产为 `public/data/rivers.geojson`。河道全部来自下面三个公开地理数据源，没有手绘、用地名锚点插值造线或以平滑曲线替代原河道。

## 来源与许可

- **OpenStreetMap 长江 waterway relation 9392345**：宜宾以下至入海口的最终线几何来源，包括三峡。[关系页面](https://www.openstreetmap.org/relation/9392345)、[官方 API 全几何](https://api.openstreetmap.org/api/0.6/relation/9392345/full.json)。2026-11-26 获取，relation version 68，关系时间戳 2026-07-16T00:01:17Z。采用 65 个 `main_stream` way 的真实节点；23 个 `side_stream` 成员未纳入，避免重复支汊。署名 **© OpenStreetMap contributors**，OSM 派生部分按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供，地图应链接[版权与署名说明](https://www.openstreetmap.org/copyright)。HydroSHEDS 与 Natural Earth 独立来源部分仍按各自许可标识。

- **HydroRIVERS v1.0（2019）**：主要线几何和拓扑来源。[产品页](https://www.hydrosheds.org/products/hydrorivers)、[技术说明](https://data.hydrosheds.org/file/technical-documentation/HydroRIVERS_TechDoc_v10.pdf)。下载 [亚洲分区](https://data.hydrosheds.org/file/HydroRIVERS/HydroRIVERS_v10_as_shp.zip)及[西伯利亚分区](https://data.hydrosheds.org/file/HydroRIVERS/HydroRIVERS_v10_si_shp.zip)。适用 **HydroSHEDS License Agreement**，不是 CC BY。保留来源及引用；完整条件见 [HydroSHEDS 技术文档中的许可协议](https://data.hydrosheds.org/file/technical-documentation/HydroSHEDS_TechDoc_v1_4.pdf)。
- **Natural Earth 1:10 million rivers and lake centerlines**：用于命名及河道交叉核验；珠江两处分汊作为较粗几何补充。[获取文件](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson)，2026-11-26 master 快照（不把移动分支冒充固定发布版本）。[许可为公共领域](https://www.naturalearthdata.com/about/terms-of-use/)。

HydroSHEDS v1 © World Wildlife Fund, Inc. (2006–2022)。[授权与权利声明](https://data.hydrosheds.org/file/technical-documentation/HydroSHEDS_TechDoc_v1_4.pdf#page=25)。

推荐署名：HydroRIVERS / HydroSHEDS，Lehner, B. and Grill, G. (2013), *Global river hydrography and network routing: baseline data and new approaches to study the world's large river systems*, Hydrological Processes 27(15), 2171–2186. https://doi.org/10.1002/hyp.9740 。补充数据：Made with Natural Earth。

原始文件 SHA-256：

| 文件 | SHA-256 |
|---|---|
| HydroRIVERS 亚洲 ZIP | `29780b0a75f90024f22e7e2029e5e3045f7325cda0528db65c5cc4c864b98525` |
| HydroRIVERS 西伯利亚 ZIP | `ea7432be3b350f3e83f22750de33fd765ae61b2e1847c525175939b06ff1cb15` |
| OSM 长江 full.json | `440efa4442df1b1591b0ece42422b5313485ddeec50da6ca6542926dcaf7a23e` |
| Natural Earth GeoJSON | `bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a` |

## 提取方式

1. 读取 HydroRIVERS 原始河段、`HYRIV_ID`、`NEXT_DOWN`、`MAIN_RIV`、`UPLAND_SKM`、`ORD_CLAS`；空间范围预筛选为 72–142°E、5–56°N，保留上游面积至少 300 km²的河段及一级干流。
2. 使用 Natural Earth 命名线段的两端检索附近真实河段。候选端点须能经 `NEXT_DOWN` 连通；评估整条候选路径到命名参考线的平均距离，并限制过长绕行。**锚点只选择原有河段，绝不用于生成连接线。**端点候选上限 0.18°，平均路径距离上限 0.10°；角度距离仅为匹配筛选量，不是精度声明。对于不连通分汊，先二分命名参考线重新匹配；仍失败的小段才保留 Natural Earth 原线。
3. 珠江包含南盘江、红水河、黔江、浔江、西江、北江、东江、左右江—邕江—郁江、都柳江—融江—柳江等公开命名干支流。海河包含海河、永定河—桑干河、漳河及其在该源中的下游连接。它们表达水系，并不宣称穷尽所有支流。
4. 独立入海的长江、黄河、黑龙江、怒江、澜沧江沿源拓扑补齐到源数据的河口终点；不会越过 `NEXT_DOWN=0` 的水域空白自造延伸线。淮河、松花江等按命名范围截取，避免混入所属大流域下游。
5. 长江增加沱沱河、通天河别名；松花江增加二道江、第二松花江及 Songhua 名称；雅鲁藏布江增加马泉河、底杭河，保留大拐弯和跨境下游；辽河增加西拉木伦河。
6. HydroRIVERS 初始提取阶段，普通段仅做 0.0007°容差的 Douglas–Peucker 折点压缩并保留原端点。三峡窗口（108.5–111.4°E、29.6–31.3°N）保留 HydroRIVERS 原始折点；没有通过插值增加“细节”。坐标保留六位小数只为存储，不代表测量精度。
7. 按目标 `id`、`rank`、来源合并为 MultiLineString Feature。每个 Feature 的整数 `id` 唯一；`properties.id` 是业务河流键，允许多个 Feature 共用。`hyriv_ids` 保留原始河段标识。`rank` 是显示层级；珠江、海河一级干流为 1，其余选中支流为 2，不应将该字段解释为完整水文学等级。

## 本次结果与验收

资产 16 个 Feature、12 个河流系统，1,292,031 字节。12 个系统均包含 HydroRIVERS 河段。两个 Natural Earth 补充段均位于珠江水系；长江和三峡没有使用 Natural Earth 粗略线替代；宜宾以下最终使用 OSM。

| ID | 名称 | HydroRIVERS 河段数 | 所选河段长度合计 km | NE 补充段数 |
|---|---|---:|---:|---:|
| yangtze | 长江 | 1709 | 5843.8 | 0 |
| yellow | 黄河 | 1530 | 5428.0 | 0 |
| pearl | 珠江水系 | 1792 | 5207.1 | 2 |
| amur | 黑龙江 | 713 | 2850.1 | 0 |
| songhua | 松花江 | 504 | 1990.2 | 0 |
| liao | 辽河 | 273 | 1227.3 | 0 |
| hai | 海河水系 | 351 | 1519.4 | 0 |
| huai | 淮河 | 207 | 982.4 | 0 |
| mekong | 澜沧江—湄公河 | 1584 | 4677.2 | 0 |
| salween | 怒江—萨尔温江 | 1150 | 3105.4 | 0 |
| brahmaputra | 雅鲁藏布江—布拉马普特拉河 | 1441 | 3389.3 | 0 |
| tarim | 塔里木河 | 201 | 828.8 | 0 |

上表记录 HydroRIVERS 初始提取结果：最终长江删除宜宾以下 729 条粗河段，保留上游 980 条，并增加 OSM 连通主干；其它目标不变。上表是初始所选数据河段长度合计，不是官方河流长度，水系包含多条支流；有些源头、小支流、宽河口及现代改道并未覆盖。验收已检查：12 个业务 ID 完整、Feature ID 唯一、几何非空及坐标有限、跨目标原始河段没有重复、三峡确有原始河段。匹配逐段统计如下，可用于复查偏差较大的源头或分汊锚点。

| 目标 | 参考名称 | 河段数 | 两端距离 ° | 路径平均距离 ° / 补充来源 |
|---|---|---:|---|---|
| yangtze | Tuotuo | 70 | [0.00665, 0.0018] | 0.00737 |
| yangtze | Tongtian | 258 | [0.0018, 0.00774] | 0.00553 |
| yangtze | Jinsha | 163 | [0.00774, 0.00585] | 0.00978 |
| yangtze | Jinsha | 467 | [0.00102, 0.00246] | 0.00892 |
| yangtze | Chang Jiang | 25 | [0.00855, 0.00386] | 0.00561 |
| yangtze | Chang Jiang | 434 | [0.00246, 0.00855] | 0.00531 |
| yangtze | Yangtze | 210 | [0.00504, 0.00314] | 0.00991 |
| yangtze | Yangtze | 1 | [0.01317, 0.0149] | 0.01271 |
| yangtze | Yangtze | 65 | [0.00386, 0.00163] | 0.00714 |
| yellow | Huang | 12 | [0.00725, 0.0061] | 0.02604 |
| yellow | Huang | 10 | [0.00353, 0.00789] | 0.01041 |
| yellow | Huang | 26 | [0.00675, 0.00353] | 0.00766 |
| yellow | Huang | 1218 | [0.0061, 0.00805] | 0.00808 |
| yellow | Huang | 4 | [0.00789, 0.00725] | 0.00745 |
| yellow | Huang | 129 | [0.00633, 0.01297] | 0.00814 |
| yellow | Huang | 137 | [0.00248, 0.00051] | 0.00736 |
| pearl | Nanpan | 319 | [0.03649, 0.00362] | 0.00831 |
| pearl | Hongshui | 193 | [0.00602, 0.00083] | 0.00787 |
| pearl | Quan | 44 | [0.00083, 0.00506] | 0.00689 |
| pearl | Xun | 59 | [0.0074, 0.00847] | 0.00609 |
| pearl | Dong | 190 | [0.01041, 0.00849] | 0.00773 |
| pearl | Dong | 4 | [0.00182, 0.00882] | 0.00332 |
| pearl | Dong | 1 | [0.00849, 0.00155] | 0.00213 |
| pearl | Dong | — | — | Natural Earth 1:10m |
| pearl | You | 53 | [0.01856, 0.00401] | 0.01361 |
| pearl | You | 74 | [0.00401, 0.00145] | 0.0073 |
| pearl | Bei | 193 | [0.05745, 0.00483] | 0.00958 |
| pearl | Yong | 55 | [0.00145, 0.00201] | 0.00888 |
| pearl | Yu | 96 | [0.00201, 0.00506] | 0.00805 |
| pearl | Zuo | 111 | [0.13457, 0.00933] | 0.01412 |
| pearl | Duliu | 98 | [0.07983, 0.00534] | 0.00593 |
| pearl | Liu | 42 | [0.00727, 0.00885] | 0.00899 |
| pearl | Rong | 97 | [0.00534, 0.00727] | 0.007 |
| pearl | Xi | 107 | [0.00489, 0.01155] | 0.0078 |
| pearl | Xi | 10 | [0.00078, 2e-05] | 0.00325 |
| pearl | Xi | 14 | [0.13475, 0.0261] | 0.00866 |
| pearl | Xi | 17 | [0.07168, 0.01406] | 0.00783 |
| pearl | Xi | — | — | Natural Earth 1:10m |
| amur | Amur | 7 | [0.02328, 0.02314] | 0.03036 |
| amur | Amur | 24 | [0.04903, 0.01124] | 0.02939 |
| amur | Amur | 58 | [0.02307, 0.00358] | 0.01717 |
| amur | Amur | 81 | [0.01124, 0.02328] | 0.01008 |
| amur | Amur | 315 | [0.01174, 0.04903] | 0.0079 |
| amur | Heilong Jiang | 233 | [0.00167, 0.01174] | 0.00904 |
| songhua | Songhua | 49 | [0.00236, 0.0068] | 0.00685 |
| songhua | Songhua | 212 | [0.00358, 0.005] | 0.00523 |
| songhua | Di’er Songhua | 14 | [0.01956, 0.0123] | 0.00927 |
| songhua | Di’er Songhua | 96 | [0.01253, 0.0155] | 0.00782 |
| songhua | Di’er Songhua | 38 | [0.00963, 0.01788] | 0.00716 |
| songhua | Erdao | 31 | [0.1785, 0.00963] | 0.00503 |
| songhua | Di’er Songhua | 68 | [0.01794, 0.00358] | 0.00625 |
| liao | Liao | 72 | [0.00584, 0.0014] | 0.00422 |
| liao | Liao | 30 | [0.0014, 0.02663] | 0.00337 |
| liao | Liao | 19 | [0.0554, 0.00623] | 0.04142 |
| liao | Xar Moron | 101 | [0.09747, 0.00414] | 0.00617 |
| liao | Xiliao | 54 | [0.00414, 0.00584] | 0.00411 |
| hai | Sanggan | 2 | [0.00123, 0.00336] | 0.00638 |
| hai | Sanggan | 139 | [0.00901, 0.00131] | 0.01326 |
| hai | Sanggan | 8 | [0.00875, 0.00441] | 0.00735 |
| hai | Yongding | 46 | [0.00336, 0.00404] | 0.0078 |
| hai | Hai | 22 | [0.00404, 0.00706] | 0.00583 |
| hai | Zhang | 100 | [0.00901, 0.00482] | 0.00564 |
| huai | Hudi | 32 | [0.00572, 0.00525] | 0.01563 |
| huai | Hudi | 19 | [0.00545, 0.0832] | 0.00838 |
| huai | Hudi | 2 | [0.00545, 0.00545] | 0.00545 |
| huai | Hudi | 44 | [0.00084, 0.00622] | 0.0081 |
| huai | Hudi | 20 | [0.03798, 0.0023] | 0.02455 |
| huai | Huai | 70 | [0.0007, 0.00037] | 0.00818 |
| huai | Huai | 24 | [0.0056, 0.0015] | 0.00635 |
| mekong | Lancang | 909 | [0.00094, 0.01278] | 0.00726 |
| mekong | Mekong | 258 | [0.00161, 0.00322] | 0.00669 |
| mekong | Mekong | 102 | [0.01149, 0.00528] | 0.00463 |
| mekong | Mekong | 171 | [0.00132, 0.00449] | 0.01268 |
| mekong | Mekong | 29 | [0.00327, 0.01638] | 0.00821 |
| mekong | Mekong | 22 | [0.02302, 0.16089] | 0.06583 |
| mekong | Mekong | 16 | [0.00256, 0.00441] | 0.01344 |
| mekong | Mekong | 61 | [0.1134, 0.00976] | 0.00686 |
| salween | Nu | 224 | [0.0079, 0.00414] | 0.01256 |
| salween | Nu | 603 | [0.00414, 0.00471] | 0.00552 |
| salween | Salween | 325 | [0.00471, 0.01349] | 0.00819 |
| brahmaputra | Maquan | 209 | [0.00103, 0.01614] | 0.00682 |
| brahmaputra | Yarlung | 281 | [0.01614, 0.00923] | 0.01497 |
| brahmaputra | Dihang | 352 | [0.00923, 0.01392] | 0.01214 |
| brahmaputra | Brahmaputra | 533 | [0.01431, 0.0099] | 0.0161 |
| brahmaputra | Brahmaputra | 70 | [0.15244, 0.00817] | 0.08626 |
| tarim | Tarim | 108 | [0.0059, 0.00522] | 0.00407 |
| tarim | Tarim | 41 | [0.06809, 0.15931] | 0.01282 |
| tarim | Tarim | 52 | [0.0059, 0.06134] | 0.00511 |

## OSM 替换与重复线验证

- 核验关系 tags：`name=长江`、`waterway=river`、`wikidata=Q5413`。其 65 个主干 way 的端点图只有两个度数为 1 的端点，其余度数为 2；遍历恰好访问全部 65 个 way，形成唯一连通链。按共享原始节点合并，得到 4,045 个原始坐标点，没有对 OSM 河道简化、插值或拟合。
- 主链从宜宾 **104.6338044°E、28.7707878°N**，经三峡至入海 **122.3684686°E、30.9935035°N**。在宜宾找到对应 HydroRIVERS 河段 `40744352`，仅在原线上截断，并沿 `NEXT_DOWN` 删除所有 729 条重复下游粗河段。宜宾源数据之间约 0.002038°（约 226 米）的接续偏差保留为小缺口，未伪造连接线。
- OSM 主干按源关系包含三峡坝与葛洲坝船闸段（way `224623975`、`452417458`）。这些是公开数据中的航行连通路径，不能把船闸中心线等同于大坝泄流主槽或精确水面边界。
- 珠江两个 NE 补充段分别位于东江下游与西江河口分汊。与已有珠江 HydroRIVERS 的 0.0025°缓冲区相交比例均为 **0%**，在 0.01°缓冲区中比例分别约 **0.83% / 0.15%**，未发现整段重叠导致双线；它们仍属于概览比例尺，不适合局部工程判读。
- 本次 Overpass 可用性检查：`overpass-api.de` 普通 form POST 返回 HTTP 406；`overpass.private.coffee` 与 `overpass.kumi.systems` POST 均在 50 秒内无响应。改用 OSM 官方只读 API，关系及 full 请求均返回 200，并下载实际几何；没有将失败请求当作成功数据。

## 精度与范围边界

- HydroRIVERS 来自 **15 角秒源网格，赤道附近约 500 米**。它是依据地形、流向及汇流条件提取的模型河网，不是岸线测绘、实时河道或精确水面中心线。不得因界面支持高倍缩放而宣称几十米精度。
- 三峡最终使用 OSM 社区维护的河道原始几何，已用本项目 z12 地形瓦片做辅助采样对照（见下节）。这不赋予它统一的测绘精度，也不证明每一点均处于真实水面。数据年代、水库水位、DEM 分辨率、船闸路径均可能影响贴合。
- 原 HydroRIVERS 长江下游终点约为 120.2354°E、31.9396°N；最终已用 OSM 真实下游替换并补到入海，未通过手连延伸。塔里木河保留匹配到的命名河段，季节断流、历史河道与现代生态输水范围不能由静态数据判定，当前覆盖不等于完整下游现状。
- Natural Earth 1:10 million 两处补充线用于全国视图，不能承担三峡等局部细节。珠江分汊和人工引排水网络在单下游模型中无法全部表达。
- 中国之外的上游及下游按源线保留。河流绘制不表达领土归属或行政边界立场。

## 三峡 DEM 辅助核查

使用本项目实际落盘的 z12 Terrarium 地形瓦片，在 109.4–111.5°E、30.4–31.3°N 范围沿线约每 0.001°采样。OSM 共 2,610 点，初版 HydroRIVERS 一级主干共 2,748 点。分别读取线上的栅格高程，以及周围 ±8 像素（约 260 米）窗口中 5×5 稀疏网格的局部最低高程，检查线位偏离谷底的迹象。

| 辅助指标 | 原 HydroRIVERS | 最终 OSM |
|---|---:|---:|
| 高于邻域最低值的中位数 | 13.4 m | 3.6 m |
| 高于邻域最低值的 P95 | 131 m | 41 m |
| 线上采样高程 P95 | 209 m | 114 m |
| 线上采样最高高程 | 399 m | 274 m |

这组结果支持“OSM 与该 DEM 的谷地位置更一致”，不能证明测量精度或全线贴水。局部仍有可见偏差：例如 110.86859°E、30.89003°N 的 OSM 线位采样高程约 274 m，较邻域最低值高约 194 m。没有为了消除该误差手动移河道或修改 DEM。

邻域采样还检出少数内陆负高程异常像元；上述局部最低值统计排除了负值，避免其污染比较。原始 DEM 保持不变。SRTM 年代、水库后续蓄水及社区线位质量都可能影响这些对照，因此三峡细节应标为有真实数据支撑、仍有源数据偏差，而不能宣称已达工程级精度。

## 复现

`npm run setup` 从 HydroSHEDS 官方地址获取两个 ZIP，并按上表验证大小和 SHA-256。手动下载时，将原始文件分别命名为 `.cache/hydro/as.zip`、`.cache/hydro/si.zip`，保留压缩格式。原包、河网 GeoJSON 和谷底参考线不加入 Git。

仓库固定了两份精简输入。上表中的原始 SHA-256 对应未裁剪的源文件。

- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的 `scripts/input/yangtze-osm.json` 保留关系版本、主流成员、对应的 way 与节点及必要标签，去掉贡献者账户字段和无关对象，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。
- 来自 Natural Earth 的 `scripts/input/ne-rivers.geojson` 仅保留匹配用的命名参考线及名称。只在更新数据源时需要重新检查选线范围。

单独重建河网时，使用安装了 requirements.txt 依赖的 Python 运行 `python scripts/prepare-rivers.py`。输出为 `public/data/rivers.geojson`，逐段匹配和长江连通性记录在 `.cache/hydro/processing-report.json`、`.cache/hydro/osm-validation.json`。修改匹配条件后，请复核三峡、宜宾接续、下游出口与跨境河流，再运行测试。

# 参与中国山川

欢迎用中文或英文提交 [Issue](https://github.com/chenjinbo94bit-alt/shanchuan-3d/issues) 和 Pull Request。发现一处地名有误、某个视角跳动或某种设备打不开地图，都可以从一条简短的复现记录开始。

## 从哪里改

| 方向 | 主要入口 | 建议验证 |
| --- | --- | --- |
| 山峰、别名、地理说明 | `public/data/catalog.json`、`docs/catalog-sources.md` | 搜索别名，核对详情与定位，补充可查来源 |
| 地形、投影、着色 | `src/geo.ts`、`src/terrain.ts`、`src/surface.ts`、`src/grids.ts` | 全国与局部视角，1× 和自动倍率，瓦片缺失时的回退 |
| 地图相机和飞越 | `src/map.ts`、`src/director.ts`、`src/passage.ts` | 珠峰、三峡、拖动进度、暂停和自由接管 |
| 秦岭徒步、自然环境和翼装 | `src/aotai/`、`aotai.html` | 分别从地图和直达链接进入，切换视角、起飞、开伞、重试 |
| 数据加工 | `scripts/`、`scripts/input/`、`docs/river-data.md` | 在干净目录运行 setup，核对摘要、来源、署名和地理变化 |

## 提交一个小改动

1. Fork 仓库，从自己的副本克隆，创建一个聚焦单个问题的分支。按 [README](README.md) 安装依赖并准备数据。
2. 修改时保留原始来源和精度说明。地理纠错请写出对象、证据链接、坐标基准、版本和影响范围。新增素材请同时给出可再分发依据与署名。请勿上传个人轨迹、未获许可的地图截图、密钥或本机配置。
3. 为改变的行为补充测试。运行 `npm run check`、`npm test`、`npm run build`，再用 `npm run preview` 验证涉及的页面。若只改文档，核对链接和命令即可。请在 PR 中列出未验证的项目。
4. 提交前执行 `git diff --cached --stat` 和 `git diff --cached --check`。保留脚本和清单，跳过下载缓存、原始河网 ZIP、地形瓦片、派生数据与构建目录。提交 PR 时附上复现步骤或前后对照，注明浏览器和设备。

## 数据更新约定

- GeoJSON 坐标使用 WGS 84 经度、纬度顺序，高程以米记录。目录峰高与 DEM 采样值各有来源，请保留两者的区别。概略山脉需要标注示意。
- 普通数据恢复不得改写版本清单。若确需更新版本，在 PR 中说明原始链接、访问日期、摘要变化与复核区域。新河段须核对上下游拓扑和相邻地形。不要用虚构地形或直线补齐缺口。
- 地形更新请抽查青藏高原、四川盆地、长江三峡和华北平原。提交截图时说明视角、倍率和是否启用了联网细节。
- 原创代码按仓库的 [MIT 许可](LICENSE) 贡献。数据与素材遵循[各自的许可](THIRD_PARTY.md)。

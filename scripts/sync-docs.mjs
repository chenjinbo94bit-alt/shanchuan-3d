import {copyFile} from 'node:fs/promises';
// 数据加工记录与网页来源链接使用同一份文档，避免交付副本过期。
for(const file of ['data-sources.md','river-data.md','catalog-sources.md','terrain-presentation.md']) await copyFile(new URL(`../docs/${file}`,import.meta.url),new URL(`../public/${file}`,import.meta.url));

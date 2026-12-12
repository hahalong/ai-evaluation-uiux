// AIEV-94 R4：按龙海燕 2026-12-12 裁定（选 B）改写候选 UI/UX 单一数据源。
// 用法：node scripts/aiev94-r4-refine.mjs（幂等：B1 页整体替换界面模型，其余页按页面职责生成结构线框）。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {PAGES, NEW_PAGES, ROLES, FLOW, BRIEF, ASSET_FLOW, B1_LOOP} from './aiev94-r4-pages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, 'dist', 'aiev94-candidate', 'spec-data.js');
const ctx = {window: {}};
vm.runInNewContext(fs.readFileSync(FILE, 'utf8'), ctx);
const SPEC = JSON.parse(JSON.stringify(ctx.window.AIEV94_SPEC));

for (const [id, {entry, after, page}] of Object.entries(NEW_PAGES)) {
  const e = SPEC.entries.find(x => x.slug === entry);
  if (!e.pages.some(p => p.id === id)) e.pages.splice(e.pages.findIndex(p => p.id === after) + 1, 0, page);
}

const p0405 = SPEC.entries.flatMap(e => e.pages).find(p => p.id === 'proto-p04-05');
p0405.title = 'Office 产物检查（PDF＋文件生成）';
p0405.info = 'PDF 路径：原文与回答双栏定位；文件生成路径：需求＋输入与实际 PPTX／DOCX／XLSX 产物对照、文件可打开／结构／版面检查、获资格模型裁判逐指标判定与产物／参考双侧证据。';
p0405.exceptions = '解析器故障、文件损坏与产物错误分开；裁判缺理由或缺双侧证据为 UNKNOWN，不形成正式 PASS；执行侧不得读取参考；下载实时鉴权。';

const regionsOf = info => {
  const parts = info.replace(/[。；]$/, '').split(/[、；，]/).map(s => s.trim()).filter(Boolean);
  return parts.length >= 2 ? parts : parts.flatMap(s => s.split(/—|和/)).filter(Boolean);
};

for (const e of SPEC.entries) {
  for (const p of e.pages) {
    const flow = FLOW[p.mod] || ['—', '—'];
    const duty = ['责任与上下游', [['责任角色', (ROLES[p.mod] || ['—']).join('；')], ['上游', flow[0]], ['下游', flow[1]], ['接口', p.ops.length ? `公开 /api/v1（${p.ops.length} 个）` : '暂无直接匹配的公开接口']]];
    if (p.mod === 'P01' && p.id.startsWith('proto-r14-')) { p.source = 'P01 R14'; p.ref = 'P01 R14·L6（AIEV-2 评审版）'; }
    const hi = PAGES[p.id];
    if (hi) {
      p.tier = 'b1';
      p.brief = BRIEF[p.id];
      p.ui = {...JSON.parse(JSON.stringify(hi)), panels: [...hi.panels, duty]};
    } else {
      const prev = p.ui || {};
      p.tier = 'wire';
      p.brief = '结构线框：只表达页面区域与职责，待模块评审后细化。';
      p.ui = {type: 'wire', layout: prev.type === 'wire' ? prev.layout : (prev.type || 'list'), primary: prev.primary || p.action.label, regions: regionsOf(p.info), panels: [duty]};
    }
  }
}

const all = SPEC.entries.flatMap(e => e.pages);
SPEC.version = '2026-12-12-r5';
SPEC.assetFlow = ASSET_FLOW;
SPEC.loop = B1_LOOP;
SPEC.total = all.length;
SPEC.source = 'ZIP R2.0（未评审）＋P01 R14·L6（AIEV-2 评审版）＋两轮收敛、最终复核 R1～R3、增量复核 d963d69 返修（R4）＋R4 体验走查优化（R5）';
SPEC.depth = {b1: all.filter(p => p.tier === 'b1').length, wire: all.filter(p => p.tier === 'wire').length, ruling: '龙海燕 2026-12-12 裁定选 B：B1 核心闭环页高保真，其余页为结构线框，待模块评审后细化'};

if (Object.keys(PAGES).some(id => !BRIEF[id])) throw new Error('B1 页缺一行任务说明');
const missing = Object.keys(PAGES).filter(id => !all.some(p => p.id === id));
if (missing.length) throw new Error('B1 页面不存在：' + missing.join(','));

fs.writeFileSync(FILE, `/* AIEV-94 候选版单一数据源：${SPEC.total} 页（ZIP 82＋P01 R14·L6 7）；B1 核心 ${SPEC.depth.b1} 页高保真、${SPEC.depth.wire} 页结构线框。由 scripts/aiev94-r4-refine.mjs 生成，勿手改。 */\nwindow.AIEV94_SPEC=${JSON.stringify(SPEC)};\n`);
console.log(`total ${SPEC.total}, b1 ${SPEC.depth.b1}, wire ${SPEC.depth.wire}`);

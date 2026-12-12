/* AIEV-94 候选版合并脚本：沿用 prd-v15.js / plaza-review.js 的覆盖式扩展写法。
 * 只做三件事：全局横幅、在现有页面里挂候选子视图页签（按流程分组，可只看 B1）、按界面模型渲染 89 页（B1 核心高保真＋其余结构线框）。
 * 按 D-04 增设同级问题诊断，不修改 dist/ 下任何现有文件，不调用真实接口。 */
(() => {
  'use strict';
  const SPEC = window.AIEV94_SPEC;
  if (!SPEC || !Array.isArray(SPEC.entries)) return;

  const KEY = 'merge:r7';
  const quality=navGroups.find(g=>g.items.some(([id])=>id==='review'));
  quality.items.splice(quality.items.findIndex(([id])=>id==='review')+1,0,['diagnosis','问题诊断','branch']);
  pages.diagnosis=()=>'<section class="aiev94-box"><h2>问题诊断</h2><p>查看诊断列表，关联证据与外部缺陷，跟踪修复验证和回归候选。</p><button class="btn primary" data-aiev94="goto" data-route="diagnosis" data-page="proto-p10-01">打开诊断列表</button></section>';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  // 原型用 let/const 声明 S、pages，不挂在 window 上，这里按全局词法绑定读取
  const appState = () => (typeof S !== 'undefined' ? S : null);
  const appPages = () => (typeof pages !== 'undefined' ? pages : null);
  const byRoute = new Map(SPEC.entries.map(e => [e.route, e]));
  const pageIndex = new Map();
  for (const e of SPEC.entries) for (const p of e.pages) pageIndex.set(p.id, {entry: e, page: p});

  let memo = {};
  try { memo = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { memo = {}; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(memo)); } catch { /* 存储不可用时保持内存态 */ } };

  /* ---------- 样式：复用现有 CSS 变量与类，不引外部样式表 ---------- */
  const CSS = `
.aiev94-banner{position:relative;z-index:25;display:flex;align-items:center;gap:8px;height:34px;box-sizing:border-box;
  padding:0 18px;background:#122438;color:#eaf0f7;font-size:12px;white-space:nowrap}
.aiev94-banner b{color:#fff;font-weight:600;overflow:hidden;text-overflow:ellipsis}
.aiev94-banner .gap{margin-left:auto}
.aiev94-banner button{background:#ffffff1a;border:1px solid #ffffff33;color:#eaf0f7;border-radius:6px;padding:2px 9px;font-size:11px}
.aiev94-about{position:absolute;right:18px;top:34px;z-index:40;max-width:620px;white-space:normal;line-height:1.7;
  background:#0f1f31;color:#d6e2ef;border:1px solid #ffffff22;border-radius:8px;padding:10px 12px;font-size:11.5px;box-shadow:0 10px 30px #0004}
.aiev94-bar{border:1px solid var(--line);border-radius:var(--radius);background:#fff;box-shadow:var(--shadow);
  margin:0 0 16px;overflow:hidden}
.aiev94-bar .head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:7px 13px;background:#f7f9fc;
  border-bottom:1px solid var(--line);font-size:11px;color:var(--muted)}
.aiev94-bar .head b{color:var(--ink);font-size:12px}
.aiev94-bar .head .b1only{margin-left:auto;border:1px solid var(--line);background:#fff;border-radius:999px;padding:2px 10px;font-size:11px;color:#43536a}
.aiev94-bar .head .b1only[aria-pressed="true"]{background:#e9f7f0;border-color:#9fd8bd;color:#0b6b45;font-weight:600}
.aiev94-bar .tabs{display:flex;gap:4px;flex-wrap:wrap;align-items:center;padding:8px 11px;border-bottom:1px solid var(--line);
  margin:0;overflow:visible}
.aiev94-bar .tabs button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 11px;
  font-size:11.5px;color:#43536a;line-height:1.7}
.aiev94-bar .tabs button.wire{border-style:dashed;color:#8392a7;background:#fafbfd}
.aiev94-bar .tabs button[aria-selected="true"]{background:var(--blue);border-color:var(--blue);border-style:solid;color:#fff;font-weight:600}
.aiev94-bar .tabs button:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.aiev94-bar .tabs .grp{font-size:10.5px;color:var(--muted);margin:0 2px 0 8px;padding-left:8px;border-left:1px solid var(--line)}
.aiev94-bar .body{padding:14px 15px 16px}
.aiev94-view h2{font-size:17px;margin:0 0 4px}
.aiev94-view .meta{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 14px}
.aiev94-view .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.aiev94-view h3{font-size:12.5px;margin:0 0 5px;color:#41526b;letter-spacing:.2px}
.aiev94-view .box{border:1px solid var(--line);border-radius:9px;padding:11px 13px;margin:0 0 10px;background:#fff}
.aiev94-view .box.dim{background:#fafbfd}
.aiev94-view p{margin:0 0 6px;font-size:12.5px;line-height:1.75}
.aiev94-view .small{font-size:11.5px;color:var(--muted)}
.aiev94-view table{width:100%;border-collapse:collapse;font-size:11.5px}
.aiev94-view th{text-align:left;background:#f4f7fb;padding:6px 9px;border-bottom:1px solid var(--line);font-weight:600}
.aiev94-view td{padding:6px 9px;border-bottom:1px solid #eef2f7;vertical-align:top}
.aiev94-view code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:11px;background:#f2f5fa;
  padding:1px 4px;border-radius:4px}
.aiev94-view .seg{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 9px}
.aiev94-view .seg button{border:1px solid var(--line);background:#fff;border-radius:6px;padding:2px 9px;font-size:11px;color:#43536a}
.aiev94-view .seg button[aria-pressed="true"]{background:#eef4ff;border-color:#9dbcff;color:#1d4ed8;font-weight:600}
.aiev94-view tr.on{background:#f7faff}
.aiev94-feedback{margin:8px 0 0;padding:8px 10px;border-left:3px solid var(--teal);background:#f1fbf8;
  font-size:11.5px;color:#17414a;border-radius:0 6px 6px 0}
.aiev94-feedback[data-kind="warn"]{border-left-color:var(--orange);background:#fff8ec;color:#6b4708}
.aiev94-note{border:1px dashed var(--line);border-radius:8px;padding:9px 12px;margin:0 0 16px;
  font-size:11.5px;color:var(--muted);background:#fbfcfe}
.aiev94-loop{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 12px;font-size:11.5px}
.aiev94-loop .lbl{color:var(--muted);margin-right:4px}
.aiev94-loop button{border:1px solid var(--line);background:#fff;border-radius:7px;padding:3px 9px;font-size:11.5px;color:#43536a}
.aiev94-loop button[aria-current="step"]{background:#eef4ff;border-color:#9dbcff;color:#1d4ed8;font-weight:600}
.aiev94-loop .arrow{color:#a3b1c4}
.aiev94-loop .fold{margin-left:auto;border:0;background:none;color:var(--muted);font-size:11px}
.aiev94-flow{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 12px;padding:8px 10px;border:1px solid #d9e6fb;border-radius:9px;background:#f6f9ff;font-size:11.5px}
.aiev94-flow .ctx{color:#1d3c6a;font-weight:600;margin-right:8px}
.aiev94-flow button{border:0;background:none;color:#2457c5;padding:2px 4px;font-size:11.5px}
.aiev94-flow button[aria-current="step"]{color:#0f2a55;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.aiev94-block{margin:0 0 12px}
.aiev94-block>h3,.aiev94-box h3{font-size:12.5px;margin:0 0 6px;color:#41526b}
.aiev94-box h4{font-size:12px;margin:0 0 4px;color:#41526b}
.aiev94-form legend{grid-column:1/-1;font-size:12.5px;font-weight:600;color:#41526b;padding:0 4px}
.aiev94-form textarea{resize:vertical;font:inherit}
.aiev94-split{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.aiev94-switch{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px}
.aiev94-switch .lbl{font-size:11.5px;color:var(--muted);margin-right:4px}
.aiev94-switch small{flex-basis:100%;color:var(--muted);font-size:11px}
.aiev94-steps{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;counter-reset:s}
.aiev94-steps li{counter-increment:s;display:flex;flex-direction:column;gap:4px;border:1px solid var(--line);border-radius:9px;padding:8px 11px;background:#fff;font-size:12px;min-width:150px}
.aiev94-steps li b::before{content:counter(s) ". ";color:var(--muted)}
.aiev94-alert{padding:9px 12px;border-radius:8px;font-size:12px;line-height:1.7;border:1px solid #cfe3ff;background:#f3f8ff;color:#1d3c6a}
.aiev94-alert[data-kind="warn"]{border-color:#f5d9a8;background:#fff8ec;color:#6b4708}
.aiev94-alert[data-kind="bad"]{border-color:#f3c2c5;background:#fdf1f2;color:#8a1f27}
.aiev94-alert[data-kind="ok"]{border-color:#bfe5d3;background:#f1fbf6;color:#0b5236}
.aiev94-drop{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px;border:1.5px dashed #a9bcd6;border-radius:10px;background:#f8fbff;font-size:12.5px;text-align:center}
.aiev94-drop small{color:var(--muted);font-size:11px}
.aiev94-tree{list-style:none;margin:0;padding:0;font-size:12px;line-height:2}
.aiev94-choose{display:grid;gap:8px}
.aiev94-choose label{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px}
.aiev94-choose select{min-width:280px}
.aiev94-files .row{display:flex;gap:6px;align-items:center;margin:0 0 6px}
.aiev94-files .row select{width:110px}.aiev94-files .row input{flex:1}
.aiev94-files .rm{border:1px solid var(--line);background:#fff;border-radius:6px;width:26px;height:26px;color:#a12a31}
.aiev94-queue{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:#fff}
.aiev94-queue .pos{font-weight:600}.aiev94-queue progress{width:160px;height:8px}
.aiev94-queue select{width:auto;margin-left:auto}
.aiev94-empty{padding:16px;text-align:center;font-size:12px;color:var(--muted);border:1px dashed var(--line);border-radius:9px;background:#fbfcfe;margin:0 0 12px}
.aiev94-table tr[data-key]{cursor:pointer}.aiev94-table tr[data-key][aria-selected="true"]{background:#eef4ff}
.aiev94-link{border:0;background:none;padding:0;color:#2457c5;font-size:12px;text-decoration:underline;text-underline-offset:3px}
.aiev94-wire{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px;margin:12px 0 0}
.aiev94-wire-box{min-height:86px;border:1.5px dashed #c3cfdf;border-radius:9px;background:repeating-linear-gradient(135deg,#fafcff 0 8px,#f3f6fb 8px 16px);display:flex;align-items:flex-start;padding:9px 11px;font-size:12px;color:#51627a}
.aiev94-pagehead{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;align-items:flex-start;margin:0 0 12px}
.aiev94-eyebrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:10.5px;letter-spacing:1px;color:var(--muted)}
.aiev94-desc{color:#51627a;font-size:12.5px;margin:3px 0 0;max-width:62ch}
.aiev94-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.aiev94-actions .duty{border:0;background:none;color:var(--muted);font-size:11.5px}
.aiev94-actions .btn[aria-disabled="true"]{opacity:.55;cursor:not-allowed}
.aiev94-blocked{font-size:11px;color:#8a5200;flex-basis:100%;text-align:right}
.aiev94-dutycard{margin:0 0 12px}
.aiev94-summary{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 12px}
.aiev94-summary .aiev94-box{flex:1 1 260px}
.aiev94-kpis{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 12px}
.aiev94-kpi{border:1px solid var(--line);border-left-width:3px;border-radius:9px;padding:10px 12px;background:#fff}
.aiev94-kpi.ok{border-left-color:#2aa06b}.aiev94-kpi.bad{border-left-color:#d4444f}.aiev94-kpi.warn{border-left-color:#e0a23a}
.aiev94-kpi.warn b{color:#8a5200}.aiev94-kpi.bad b{color:#a12a31}.aiev94-kpi.ok b{color:#0b6b45}
.aiev94-kpi span{font-size:11px;color:var(--muted)}.aiev94-kpi b{display:block;font-size:20px;line-height:1.5}
.aiev94-kpi small{font-size:11px;color:var(--muted)}
.aiev94-layout{display:grid;grid-template-columns:minmax(0,1fr) 248px;gap:14px;align-items:start}
.aiev94-layout.full{grid-template-columns:minmax(0,1fr)}
.aiev94-filters{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin:0 0 12px;padding:10px 12px;
  border:1px solid var(--line);border-radius:9px;background:#fff}
.aiev94-filters .btn{margin-bottom:1px}
.aiev94-field{display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--muted);min-width:150px}
.aiev94-field small{color:var(--muted);font-size:10.5px;line-height:1.5}
.aiev94-form{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;padding:13px;border:1px solid var(--line);
  border-radius:9px;background:#fff;margin:0 0 12px}
.aiev94-table{overflow:auto;border:1px solid var(--line);border-radius:9px;background:#fff}
.aiev94-table table{width:100%;border-collapse:collapse;font-size:12px}
.aiev94-table th{position:sticky;top:0;background:#f4f7fb;text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);font-weight:600;white-space:nowrap}
.aiev94-table td{padding:8px 10px;border-bottom:1px solid #eef2f7;vertical-align:top}
.aiev94-table td .badge+.badge{margin-left:4px}
.aiev94-aside{display:grid;gap:10px}
.aiev94-box{border:1px solid var(--line);border-radius:9px;padding:10px 12px;background:#fff}
.aiev94-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:6px 0 0;font-size:11.5px}
.aiev94-kv dt{color:var(--muted)}.aiev94-kv dd{margin:0}
.badge.ok{background:#e9f7f0;color:#0b6b45}.badge.warn{background:#fff5e0;color:#8a5200}.badge.bad{background:#fdeced;color:#a12a31}
.badge.new{background:#e6f6f3;color:#0b6157}.badge.info{background:#e8f0fe;color:#1d4ed8}
.aiev94-specbox{margin:18px 0 0;border:1px solid var(--line);border-radius:9px;background:#fbfcfe}
.aiev94-specbox>summary{cursor:pointer;padding:9px 13px;font-size:12px;color:#41526b}
.aiev94-specbox[open]>summary{border-bottom:1px solid var(--line)}
.aiev94-specbox>.aiev94-view{padding:12px 14px}
@media(max-width:820px){
  .aiev94-view .grid,.aiev94-layout,.aiev94-kpis,.aiev94-form,.aiev94-split{grid-template-columns:1fr}
  .aiev94-banner{padding:0 12px;gap:6px}
  .aiev94-bar .tabs{flex-wrap:nowrap;overflow-x:auto;padding:7px 10px;scrollbar-width:thin}
  .aiev94-bar .tabs button{flex:0 0 auto}
  .aiev94-bar .head{padding:8px 11px}
  .aiev94-bar .body{padding:12px 12px 14px}
}
`;
  const style = document.createElement('style');
  style.id = 'aiev94-style';
  style.textContent = CSS;
  document.head.append(style);

  /* ---------- 全局横幅：单行，版本与来源收进浮层 ---------- */
  function banner() {
    if ($('#aiev94-banner')) return;
    const el = document.createElement('div');
    el.id = 'aiev94-banner';
    el.className = 'aiev94-banner';
    el.setAttribute('role', 'status');
    el.innerHTML = `<b>${esc(SPEC.banner)}</b><span class="gap"></span>
      <button type="button" data-aiev94="about" aria-expanded="false" aria-controls="aiev94-about">版本与来源 ⓘ</button>
      <button type="button" data-aiev94="spec">六态规范</button>
      <div class="aiev94-about" id="aiev94-about" hidden>基线 ${esc(SPEC.baseline)}<br>来源 ${esc(SPEC.source)}<br>本页为合并稿，未连接后端；B1 核心 ${SPEC.depth.b1} 页高保真、${SPEC.depth.wire} 页结构线框。</div>`;
    (document.querySelector('.shell') || document.body).prepend(el);
  }

  /* ---------- 子视图渲染 ---------- */
  const isR14 = p => p.source === 'P01 R14';
  const sourceLabel = p => isR14(p) ? `来源：${p.ref}` : `来源：ZIP R2.0（未评审）${p.ref}`;
  const tierLabel = p => p.id==='proto-p04-02'?'B2 代表场景 · B3 感知及规模':p.id==='proto-p04-06'?'B2 两层评测': p.tier === 'b1' ? 'B1 核心｜高保真界面稿' : '结构线框｜待模块评审后细化';
  const dutyOf = p => (p.ui.panels || []).find(x => x[0] === '责任与上下游');
  const kv = rows => `<dl class="aiev94-kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;

  function stateTable(active) {
    return `<table><thead><tr><th>状态</th><th>判定</th><th>页面表现</th><th>禁止行为</th></tr></thead><tbody>` +
      SPEC.states.map((s, i) => `<tr${i === active ? ' class="on"' : ''}><td>${esc(s[0])}</td><td>${esc(s[1])}</td><td>${esc(s[2])}</td><td>${esc(s[3])}</td></tr>`).join('') +
      `</tbody></table>`;
  }

  function stateBox(st) {
    return `<div class="box" data-aiev94-states><h3>页面状态（六态，可切换）</h3>
        <div class="seg" role="group" aria-label="切换页面状态">
          ${SPEC.states.map((s, i) => `<button type="button" data-aiev94="state" data-i="${i}"
            aria-pressed="${i === st ? 'true' : 'false'}">${esc(s[0])}</button>`).join('')}
        </div>
        ${stateTable(st)}</div>`;
  }

  function specView(p, st) {
    const a = p.action;
    const ops = p.ops.length
      ? `<ul style="margin:0;padding-left:16px">${p.ops.map(o => `<li><code>${esc(o.op)}</code> ${esc(o.name)}</li>`).join('')}</ul>`
      : `<p class="small">本页暂无直接匹配的公开接口。</p>`;
    const duty = dutyOf(p);
    return `<section class="aiev94-view" id="aiev94-view" aria-label="${esc(p.title)} 交互规格">
      <h2 tabindex="-1" id="aiev94-spec-title">${esc(p.title)}</h2>
      <div class="meta"><span class="badge">${esc(p.mod)} ${esc(p.modName)}</span>
        <span class="badge">${esc(sourceLabel(p))}</span>
        <span class="badge ${p.tier === 'b1' ? 'ok' : 'warn'}">${esc(tierLabel(p))}</span>
        <span class="badge">设计候选，代码未落地</span>
        <span class="badge">${esc(p.id)}</span></div>
      <div class="grid">
        <div class="box"><h3>本页必备信息</h3><p>${esc(p.info)}</p></div>
        <div class="box"><h3>主操作（演示，不写数据）</h3>
          <p><button type="button" class="btn primary" data-aiev94="act" data-page="${esc(p.id)}">${esc(a.label)}</button></p>
          <p class="small">${a.corrected ? '改正说明：' + esc(a.why) : '与页面职责一致，保留。'}</p>
          ${a.corrected ? `<p class="small">${isR14(p) ? 'R14 原交互' : 'ZIP 原主操作'}：${/^无/.test(a.orig) ? esc(a.orig) : `<s>${esc(a.orig)}</s>`}</p>` : ''}
          <div class="aiev94-feedback" data-aiev94-feedback role="status" hidden></div></div>
      </div>
      ${stateBox(st)}
      <div class="grid">
        <div class="box dim"><h3>本页专属异常规则</h3><p>${esc(p.exceptions)}</p></div>
        <div class="box dim"><h3>完成反馈</h3><p>${esc(p.feedback)}</p>
          <p class="small">结果表明「已保存／已提交」只代表写命令已被接受；未知结果须先核查，不自动重发。</p></div>
      </div>
      <div class="grid">
        <div class="box"><h3>接口（只列公开 /api/v1）</h3>${ops}
          <p class="small">${esc(p.ifaceNote)}${!isR14(p) && p.cmd ? ` ZIP 第 08 章的命令名（如 ${esc(p.cmd)}）仅作语义参考，不作为契约输入。` : ''}</p></div>
        ${duty ? `<div class="box dim"><h3>${esc(duty[0])}</h3>${kv(duty[1])}</div>` : ''}
      </div>
    </section>`;
  }

  function specOverview() {
    return `<section class="aiev94-view" aria-label="六态规范">
      <h2 tabindex="-1">页面状态规范（六态）</h2>
      <p class="small">与主 PRD 候选增补 A5 同一口径。每页文案见各子视图；本页只定义判定与禁止行为。</p>
      <div class="box">${stateTable(-1)}</div>
      <div class="box dim"><h3>跨状态通用要求</h3>
        <p>颜色同时搭配文字与图标；状态消息使用 <code>aria-live</code>；服务端鉴权先于渲染，隐藏菜单不构成鉴权。</p>
        <p>空态的「无权限」指范围不可见，「权限拒绝（403）」指动作被拒——两者文案不同，不能互相替代。</p>
        <p>校验冲突时保留本人草稿与对方变更，旧预检和旧确认随内容变化失效。</p></div>
    </section>`;
  }

  const toneOf = t => {
    const s = String(t);
    if (/^(新增)/.test(s)) return 'new';
    if (/^(更新)/.test(s)) return 'info';
    if (/^(通过|PASS|已完成|已发布|已锁定|已冻结|已交付|已签收|已获资格|已关联|已映射|有效|可访问|唯一|成功|相关|满足|合格)/.test(s)) return 'ok';
    if (/^(失败|FAIL|拒绝|阻断|阻塞|冲突|无效|无法访问|不可分派|不相关|不满足|有冲突)/.test(s)) return 'bad';
    if (/^(UNKNOWN|INCONCLUSIVE|待|复核未完成|不唯一|进行中|评审中|草稿|部分|人工执行|已采纳|未开始)/.test(s)) return 'warn';
    return '';
  };
  const ICON = {ok: '✓ ', bad: '✕ ', warn: '● ', new: '＋ ', info: '↻ ', '': ''};
  const badgeFor = t => { const k = toneOf(t); return `<span class="badge ${k}">${ICON[k]}${esc(t)}</span>`; };
  const goBtn = (o, cls = 'aiev94-link') => `<button type="button" class="${cls}" data-aiev94="goto" data-route="${esc(o.go[0])}" data-page="${esc(o.go[1])}">${esc(o.t)}${cls === 'aiev94-link' ? ' →' : ''}</button>`;
  const cell = (c, badge) => Array.isArray(c) ? c.map(badgeFor).join('') : c && typeof c === 'object' ? goBtn(c) : badge ? badgeFor(c) : esc(c);
  const rowsHtml = (rows, badges = [], link) => rows.map(r => `<tr${link ? ` data-key="${esc(r[link.key])}" tabindex="0" aria-selected="false"` : ''}>${r.map((c, i) => `<td>${cell(c, badges.includes(i))}</td>`).join('')}</tr>`).join('');

  const table = b => `<div class="aiev94-table" tabindex="0" aria-label="可横向滚动的数据表"${b.id ? ` data-aiev94-tid="${esc(b.id)}"` : ''}>
    <table${b.link ? ` data-aiev94-link="${esc(b.link.target)}"` : ''}><thead><tr>${b.cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${rowsHtml(b.rows, b.badges, b.link)}</tbody></table></div>`;

  const field = ([label, val, kind, help, opts]) => `<label class="aiev94-field"><span>${esc(label)}</span>
    ${kind === 'readonly' ? `<input class="input" value="${esc(val)}" readonly>` :
      kind === 'select' ? `<select class="input">${(opts || [val]).map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` :
        kind === 'text' && String(val).length > 26 ? `<textarea class="input" rows="2">${esc(val)}</textarea>` :
          `<input class="input" value="${esc(val)}">`}
    ${help ? `<small>${esc(help)}</small>` : ''}</label>`;

  const fileRow = (roles, [role, name]) => `<div class="row"><select class="input" aria-label="文件角色">${roles.map(r => `<option${r === role ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>
    <input class="input" value="${esc(name)}" aria-label="文件"><button type="button" class="rm" data-aiev94="rmfile" aria-label="移除 ${esc(name)}">✕</button></div>`;

  const h3 = t => t ? `<h3>${esc(t)}</h3>` : '';
  const BLOCK = {
    suggestion: b => `<details class="aiev94-box aiev94-block"><summary>${esc(b.title)}</summary><p>${esc(b.text)}</p>${goBtn(b.link)}</details>`,
    table: b => `<div class="aiev94-block">${h3(b.title)}${table(b)}</div>`,
    form: b => `<fieldset class="aiev94-form"><legend>${esc(b.title)}</legend>${b.fields.map(field).join('')}</fieldset>`,
    kv: b => `<div class="aiev94-box aiev94-block">${h3(b.title)}${kv(b.rows)}</div>`,
    split: b => `<div class="aiev94-block">${h3(b.title)}<div class="aiev94-split">${b.panes.map(([t, rows]) =>
      `<div class="aiev94-box"><h4>${esc(t)}</h4>${kv(rows)}</div>`).join('')}</div></div>`,
    seg: b => `<div class="aiev94-branchset">
      <div class="aiev94-switch" role="group" aria-label="${esc(b.label)}"><span class="lbl">${esc(b.label)}</span>
        ${b.options.map((o, i) => `<button type="button" class="btn${i === b.active ? ' primary' : ''}" data-aiev94="seg" data-i="${i}" aria-pressed="${i === b.active}">${esc(o)}</button>`).join('')}
        ${b.note ? `<small>${esc(b.note)}</small>` : ''}</div>
      ${(b.branches || []).map((blocks, i) => `<div data-aiev94-branch="${i}"${i === b.active ? '' : ' hidden'}>${blocks.map(x => BLOCK[x.k](x)).join('')}</div>`).join('')}</div>`,
    steps: b => `<ol class="aiev94-steps aiev94-block">${b.items.map(([n, s]) => `<li><b>${esc(n)}</b>${badgeFor(s)}</li>`).join('')}</ol>`,
    alert: b => `<div class="aiev94-alert aiev94-block" data-kind="${esc(b.kind)}" role="note">${esc(b.text)}</div>`,
    drop: b => `<div class="aiev94-drop aiev94-block"><b>${esc(b.text)}</b><small>${esc(b.hint || '')}</small>
      <button type="button" class="btn" data-aiev94="demo" data-msg="演示：已选择文件，未上传任何数据。">选择文件</button></div>`,
    tree: b => `<div class="aiev94-box aiev94-block">${h3(b.title)}<ul class="aiev94-tree">${b.items.map(([d, txt, k]) =>
      `<li style="padding-left:${d * 18}px">${d ? '└ ' : ''}${k ? badgeFor(k === 'ok' ? '通过' : k === 'bad' ? '失败' : '待') : ''} ${esc(txt)}</li>`).join('')}</ul></div>`,
    choose: b => `<div class="aiev94-box aiev94-block aiev94-choose">${h3(b.title)}${b.items.map(([label, opts]) =>
      `<label><span>${esc(label)}</span><select class="input" data-aiev94-choose>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>`).join('')}</div>`,
    guard: b => `<div class="aiev94-block"><button type="button" class="btn" data-aiev94="guard">${esc(b.label)}</button>
      <div class="aiev94-alert" data-kind="bad" role="alert" data-aiev94-guard hidden style="margin-top:8px">${esc(b.text)}</div></div>`,
    files: b => `<div class="aiev94-block aiev94-files">${h3(b.title)}<div class="aiev94-split">${b.panes.map(([t, roles, rows]) =>
      `<div class="aiev94-box" data-roles="${esc(JSON.stringify(roles))}"><h4>${esc(t)}</h4><div data-aiev94-filelist>${rows.map(r => fileRow(roles, r)).join('')}</div>
        <button type="button" class="btn" data-aiev94="addfile">＋ 添加文件（选角色）</button></div>`).join('')}</div></div>`,
    queue: b => `<div class="aiev94-queue aiev94-block" data-at="${b.at}" data-total="${b.total}" data-reviewed="[]" role="group" aria-label="题目队列">
      <button type="button" class="btn" data-aiev94="qprev">上一题</button>
      <span class="pos" data-aiev94-qpos>第 ${b.at} / ${b.total} 题</span>
      <progress max="${b.total}" value="${b.done}" aria-label="已提交进度"></progress><span data-aiev94-qdone>已提交 ${b.done}</span>
      <button type="button" class="btn" data-aiev94="qnext">下一题</button>
      <select class="input" data-aiev94-queue-scope aria-label="题目范围">${b.views.map(v => `<option>${esc(v)}</option>`).join('')}</select></div>`,
  };

  function filterBar(u) {
    if (!(u.filters || []).length) return '';
    return `<div class="aiev94-filters" role="group" aria-label="筛选">
      ${u.filters.map(([label, opts]) => `<label class="aiev94-field"><span>${esc(label)}</span>
        <select class="input" data-aiev94-filter>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>`).join('')}
      <button type="button" class="btn" data-aiev94="query">查询</button>
      <button type="button" class="btn ghost" data-aiev94="reset">重置</button></div>`;
  }

  function wireView(p) {
    return `<div class="aiev94-alert" data-kind="warn" role="note"><b>结构线框｜待模块评审后细化。</b>
        本页来自未评审的 ZIP 素材，按裁定只表达信息结构与页面职责，不提供示例数据，不作为可直接落码的高保真稿；模块 Owner 评审通过后再细化。</div>
      <div class="aiev94-wire" aria-label="页面结构">
        ${p.ui.regions.map(r => `<div class="aiev94-wire-box"><span>${esc(r)}</span></div>`).join('')}
      </div>`;
  }

  function loopNav(p) {
    if (p.tier !== 'b1' || !SPEC.loop) return '';
    if (memo['loop:fold']) return `<nav class="aiev94-loop" aria-label="B1 闭环快捷导航"><button type="button" class="fold" data-aiev94="loopfold">展开 B1 闭环快捷导航</button></nav>`;
    return `<nav class="aiev94-loop" aria-label="B1 闭环快捷导航"><span class="lbl">B1 闭环</span>
      ${SPEC.loop.map(([name, mods, route, page], i) => `${i ? '<span class="arrow">→</span>' : ''}<button type="button" data-aiev94="goto" data-route="${esc(route)}" data-page="${esc(page)}"${mods.split(' ').includes(p.mod) ? ' aria-current="step"' : ''}>${i + 1} ${esc(name)}（${esc(mods.replace(' ', '／'))}）</button>`).join('')}
      <button type="button" class="fold" data-aiev94="loopfold">收起</button></nav>`;
  }

  function assetFlow(p) {
    if (!isR14(p) || !SPEC.assetFlow) return '';
    return `<nav class="aiev94-flow" aria-label="资产准备流水线"><span class="ctx">当前用例集：OfficeAgent 文件生成集 v3（草稿）</span>
      ${SPEC.assetFlow.map(([name, page], i) => `${i ? '<span aria-hidden="true">›</span>' : ''}<button type="button" data-aiev94="goto" data-route="assets" data-page="${esc(page)}"${page === p.id ? ' aria-current="step"' : ''}>${esc(name)}</button>`).join('')}</nav>`;
  }

  function uiView(p) {
    if (isR14(p)) {
      const url='aiev94-candidate/cases.html#'+p.id.slice(-2);
      return `<section class="aiev94-screen" data-type="workbench"><h2 id="aiev94-view-title" tabindex="-1">${esc(p.title)}</h2>
        <p>工作区数据与外层任务示例独立 · 先选目标集。确认请进集核对版本，关联请在保存后继续。切换页签前请保存进度。
        <a href="${url}" target="_blank" rel="noopener">独立窗口操作 ↗</a></p>
        <iframe title="${esc(p.title)}" src="${url}" style="width:100%;height:82vh;border:1px solid #dae3ee;border-radius:12px"></iframe></section>`;
    }

    const u = p.ui;
    if (!u) return '';
    const wire = u.type === 'wire';
    const duty = dutyOf(p);
    const biz = (u.panels || []).filter(x => x !== duty);
    const primary = wire
      ? `<button type="button" class="btn" data-aiev94="act" data-page="${esc(p.id)}">拟定主操作：${esc(u.primary || p.action.label)}</button>`
      : u.go
        ? `<button type="button" class="btn primary" data-aiev94="goto" data-route="${esc(u.go[0])}" data-page="${esc(u.go[1])}">${esc(u.primary)}</button>`
        : `<button type="button" class="btn primary" data-aiev94="act" data-page="${esc(p.id)}"${u.blocked ? ` aria-disabled="true" data-blocked="${esc(u.blocked)}" data-block-reason="${esc(u.blocked)}"` : ''}>${esc(u.primary || p.action.label)}</button>`;
    const head = `${loopNav(p)}${assetFlow(p)}<div class="aiev94-pagehead">
      <div><div class="aiev94-eyebrow"><span>${esc(p.mod)} ${esc(p.modName)} · ${esc(p.ref)}</span><span class="badge ${p.tier === 'b1' ? 'ok' : 'warn'}">${esc(tierLabel(p))}</span></div>
        <h2 tabindex="-1" id="aiev94-view-title">${esc(p.title)}</h2>
        <p class="aiev94-desc">${esc(p.brief || p.info)}</p></div>
      <div class="aiev94-actions">
        ${duty ? `<button type="button" class="duty" data-aiev94="duty" aria-expanded="false">职责与接口 ⓘ</button>` : ''}
        ${(u.secondary || []).map(x => typeof x === 'object' ? goBtn(x, 'btn') : `<button type="button" class="btn" data-aiev94="demo" data-msg="演示：已模拟「${esc(x)}」，未调用接口、未写入数据。">${esc(x)}</button>`).join('')}
        ${primary}
        ${u.blocked ? `<span class="aiev94-blocked" data-aiev94-blocknote>⚠ ${esc(u.blocked)}</span>` : ''}
      </div></div>
      ${duty ? `<div class="aiev94-box aiev94-dutycard" data-aiev94-duty hidden><h3>${esc(duty[0])}</h3>${kv(duty[1])}</div>` : ''}
      <div class="aiev94-feedback" data-aiev94-feedback role="status" hidden></div>`;
    const kpis = (u.kpis || []).length ? `<div class="aiev94-kpis">${u.kpis.map(([n, v, s2]) =>
      `<div class="aiev94-kpi ${toneOf(v)}"><span>${esc(n)}</span><b>${esc(v)}</b><small>${esc(s2)}</small></div>`).join('')}</div>` : '';
    const main = wire ? wireView(p) : (u.blocks || []).map(b => BLOCK[b.k](b)).join('');
    const wide = wire || ['compare', 'workbench', 'import'].includes(u.type) || !biz.length;
    const panels = biz.map(([t, rows]) => `<div class="aiev94-box"><h3>${esc(t)}</h3>${kv(rows)}</div>`).join('');
    return `<section class="aiev94-screen" data-type="${esc(u.type)}" aria-label="${esc(p.title)}">
      ${head}${kpis}
      ${wide && panels ? `<div class="aiev94-summary">${panels}</div>` : ''}
      <div class="aiev94-layout${wide ? ' full' : ''}"><div class="aiev94-main">${filterBar(u)}${main}</div>
      ${wide ? '' : `<aside class="aiev94-aside">${panels}</aside>`}</div>
    </section>`;
  }

  function view(p, st, open) {
    return `${p.mod==='P08'?'<p>必要复核未完成时保持 INCONCLUSIVE。业务退回或附条件接受均不构成质量放行。</p>':''}${uiView(p)}
      <details class="aiev94-specbox"${open ? ' open' : ''}><summary>交互规格：必备信息、六态、专属异常、接口、职责（评审用）</summary>
        ${specView(p, st)}</details>`;
  }

  /* ---------- 候选子视图挂载 ---------- */
  const isBig = e => e.pages.length > 6 && e.pages.some(p => p.tier === 'wire') && e.pages.some(p => p.tier === 'b1');

  function setOnlyB1(bar, on) {
    const t = bar.querySelector('[data-aiev94="b1only"]');
    if (!t) return;
    t.setAttribute('aria-pressed', String(on));
    t.textContent = on ? '显示全部' : '仅看 B1 核心';
    bar.querySelectorAll('[data-aiev94="tab"].wire').forEach(b => { b.hidden = on; });
    bar.querySelectorAll('.tabs .grp').forEach(g => { g.hidden = on && g.dataset.allWire === '1'; });
  }

  function mount() {
    const main = $('#main');
    if (!main) return;
    const old = $('#aiev94-bar');
    if (old) old.remove();
    main.querySelectorAll('[data-aiev94-hidden]').forEach(n => { n.style.display = n.dataset.aiev94Hidden || ''; delete n.dataset.aiev94Hidden; });

    const route = appState()?.route || '';
    if(route==='tasks'){
      main.querySelector('#r6cost')?.remove();
      const card=document.createElement('details');
      card.id='r6cost';card.className='aiev94-box';
      card.innerHTML='<summary>本次费用 · B1 用量明细 / B2 预算演示</summary><p>B1 必记，不拦截。示例按调用次数 / Token / 算力秒列出</p><p>被测 3 / 900 / 18　裁判 1 / 240 / 6　重试 1 / 180 / 待核实　价格待核实</p><label>B2 运行阶段 <select><option>开始前</option><option>额度获批并开始</option><option>额度耗尽</option><option>取消或结束</option><option>结清</option></select></label> <output></output>';
      const stage=card.querySelector('select');
      stage.onchange=()=>card.querySelector('output').textContent=['预计最多 120 元，可用 100 元，差 20 元。保留草稿，调整方案或申请追加。','开始时预留 120 元，接近上限提醒。','暂停新派发，已发继续核清，追加获批后恢复。','结算中，等待在途记录。','实用 95 元，释放 25 元。'][stage.selectedIndex];
      stage.onchange();main.prepend(card);
    }
    const entry = byRoute.get(route);
    if (!entry) return;

    if (!entry.pages.length) {
      const note = document.createElement('div');
      note.className = 'aiev94-note';
      note.id = 'aiev94-bar';
      note.innerHTML = `<b>候选版：本入口沿用现有页面。</b> ${esc(entry.note || 'ZIP 未提供本入口页面，候选版不新增页面。')}
        其余入口的候选子视图见 <a href="./aiev94-candidate/full.html">合并稿</a>。`;
      main.append(note);
      return;
    }

    const bar = document.createElement('div');
    bar.className = 'aiev94-bar';
    bar.id = 'aiev94-bar';
    const chosen = entry.pages.some(p=>p.id===memo[route])?memo[route]:'';
    const big = isBig(entry);
    let groups;
    if (route === 'tasks') {
      groups = [
        {name: '现行六步', pages: []},
        {name: '场景与结果 P04/P05', pages: entry.pages.filter(p => p.tier === 'b1' && p.mod !== 'P08' && p.id !== 'proto-p04-02')},
        {name: '报告与验收 P08', pages: entry.pages.filter(p => p.tier === 'b1' && p.mod === 'P08')},
        {name: 'B2+ 扩展', pages: entry.pages.filter(p => p.tier === 'wire' || p.id==='proto-p04-02'), wire: true},
      ];
    } else if (route === 'review') {
      groups = [
        {name: '自动评分 P06', pages: entry.pages.filter(p => p.tier === 'b1')},
        {name: '后续评分线框', pages: entry.pages.filter(p => p.tier === 'wire'), wire: true},
      ];
    } else {
      groups = [{pages: entry.pages}];
    }
    const label = g => g.name ? `<span class="grp" role="presentation" data-all-wire="${g.wire ? 1 : 0}">${esc(g.name)}${g.wire ? `（${g.pages.length}）` : ''}</span>` : '';
    const tab = p => `<button type="button" role="tab" data-aiev94="tab" data-id="${esc(p.id)}"${p.tier === 'wire' || p.id==='proto-p04-02' ? ' class="wire" title="结构线框｜待模块评审后细化"' : ''}
          aria-selected="${chosen === p.id ? 'true' : 'false'}">${esc(p.title)}</button>`;
    bar.innerHTML = `<div class="head"><b>候选子视图</b>
        <span>入口「${esc(entry.name)}」· ${entry.pages.length} 页（高保真 ${entry.pages.filter(p => p.tier === 'b1').length}／线框 ${entry.pages.filter(p => p.tier === 'wire').length}）· 唯一归属见主 PRD 候选增补 A4</span>
        ${big ? `<button type="button" class="b1only" data-aiev94="b1only" aria-pressed="false">仅看 B1 核心</button>` : ''}</div>
      <div class="tabs" role="tablist" aria-label="${esc(entry.name)} 的候选子视图">
        ${route === 'tasks' ? label(groups[0]) : ''}<button type="button" role="tab" data-aiev94="tab" data-id="" aria-selected="${chosen ? 'false' : 'true'}">原型交互（现状）</button>
        ${groups.filter(g => g.pages.length).map(g => label(g) + g.pages.map(tab).join('')).join('')}
      </div>
      <div class="body" id="aiev94-body" ${chosen ? '' : 'hidden'}></div>`;
    if(route==='review'||route==='tasks'){
      const links=document.createElement('div');
      links.className='aiev94-actions';
      links.innerHTML='<button type="button" class="btn" data-aiev94="goto" data-route="diagnosis" data-page="proto-p10-02">查看／关联问题</button>';
      if(route==='tasks')links.innerHTML+='<a class="btn" href="aiev94-candidate/cases.html#04" target="_blank" rel="noopener">用例集冻结与失败回收（工作区独立数据）</a>';
      bar.querySelector('.head').append(links);
    }
    if(route==='diagnosis')bar.querySelector('[data-id=""]').textContent='诊断总览';
    main.prepend(bar);
    const chosenWire = chosen==='proto-p04-02'||pageIndex.get(chosen)?.page.tier === 'wire';
    if (big) setOnlyB1(bar, (memo['b1only:' + route] ?? true) && !chosenWire);
    if (chosen && pageIndex.has(chosen)) select(chosen, {focus: false, restore: true});
  }

  function select(id, {focus = true, restore = false} = {}) {
    const entry = byRoute.get(appState()?.route || '');
    if (!entry) return;
    const main = $('#main');
    const bar = $('#aiev94-bar');
    if (!main || !bar) return;
    memo[entry.route] = id;
    persist();
    bar.querySelectorAll('[data-aiev94="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.id === id)));
    const body = $('#aiev94-body');
    if (!id) {
      body.hidden = true;
      body.innerHTML = '';
      main.querySelectorAll('[data-aiev94-hidden]').forEach(n => { n.style.display = n.dataset.aiev94Hidden || ''; delete n.dataset.aiev94Hidden; });
      if (focus) bar.querySelector('[data-aiev94="tab"][data-id=""]')?.focus({preventScroll: true});
      return;
    }
    const item = pageIndex.get(id);
    if (!item) return;
    if ((id==='proto-p04-02'||item.page.tier === 'wire') && bar.querySelector('[data-aiev94="b1only"][aria-pressed="true"]')) setOnlyB1(bar, false);
    main.childNodes.forEach(n => {
      if (!(n instanceof HTMLElement) || ['aiev94-bar','r6cost'].includes(n.id)) return;
      if (!n.dataset.aiev94Hidden) { n.dataset.aiev94Hidden = n.style.display || ''; n.style.display = 'none'; }
    });
    body.hidden = false;
    const st = memo['state:' + id] ? Number(memo['state:' + id]) : 0;
    body.innerHTML = view(item.page, st);
    if (focus) $('#aiev94-view-title')?.focus({preventScroll: true});
    if (!restore) window.scrollTo({top: 0, behavior: 'smooth'});
  }

  window.routeCandidateCase=dir=>gotoPage('assets',dir==='new-asset'||!dir?'proto-r14-01':'proto-r14-02');
  function gotoPage(route, page) {
    memo[route] = page;
    persist();
    if ((appState()?.route || '') === route) select(page);
    else { go(route); window.scrollTo({top: 0}); }
  }

  function findBlock(blocks, id) {
    for (const b of blocks || []) {
      if (b.id === id) return b;
      for (const br of b.branches || []) { const x = findBlock(br, id); if (x) return x; }
    }
    return null;
  }

  /* ---------- 交互 ---------- */
  function say(from, html, kind = 'ok') {
    const box = from.closest('.aiev94-view, .aiev94-screen')?.querySelector('[data-aiev94-feedback]');
    if (!box) return;
    box.hidden = false;
    box.dataset.kind = kind;
    box.innerHTML = html;
  }

  function runFilter(t, reset) {
    const scr = t.closest('.aiev94-screen');
    const sels = [...scr.querySelectorAll('[data-aiev94-filter]')];
    if (reset) sels.forEach(s => { s.selectedIndex = 0; });
    scr.querySelectorAll('.aiev94-empty').forEach(n => n.remove());
    const bodies = [...scr.querySelectorAll('.aiev94-main tbody')];
    const rows = bodies.flatMap(tb => [...tb.rows]);
    const want = sels.filter(s => s.selectedIndex > 0).map(s => s.value);
    const missing = want.filter(v => !rows.some(r => r.textContent.includes(v)));
    let shown = 0;
    for (const tb of bodies) {
      const own = [...tb.rows];
      const used = want.filter(v => own.some(r => r.textContent.includes(v)));
      own.forEach(r => { const ok = !missing.length && used.every(v => r.textContent.includes(v)); r.hidden = !ok; if (ok) shown++; });
    }
    const noMatch = want.length > 0 && shown === 0;
    if (noMatch) {
      const empty = document.createElement('div');
      empty.className = 'aiev94-empty';
      empty.setAttribute('role', 'status');
      empty.innerHTML = `筛选无结果：没有符合「${esc(want.join('、'))}」的记录。<button type="button" class="aiev94-link" data-aiev94="reset">重置筛选</button>`;
      scr.querySelector('.aiev94-filters').after(empty);
    }
    say(t, reset ? '已重置筛选条件。' : noMatch ? '筛选无结果（空态示例，未调用接口）。' : `已按本地示例数据筛选：显示 ${shown} / ${rows.length} 行（未调用接口）。`, noMatch ? 'warn' : 'ok');
  }

  function updateQueue(queue, direction = 0) {
    const reviewed = JSON.parse(queue.dataset.reviewed);
    const total = Number(queue.dataset.total);
    const pendingOnly = queue.querySelector('[data-aiev94-queue-scope]').selectedIndex === 1;
    const available = Array.from({length: total}, (_, i) => i + 1)
      .filter(i => !pendingOnly || !reviewed.includes(i));
    const current = Number(queue.dataset.at);
    const next = available.find(i => i > current);
    const previous = available.findLast(i => i < current);
    const at = (direction > 0 ? next : direction < 0 ? previous : current)
      ?? current;
    const selected = available.includes(at) ? at : next ?? previous ?? 0;
    queue.dataset.at = selected;
    queue.querySelector('[data-aiev94-qpos]').textContent = selected ? `第 ${selected} / ${total} 题` : '没有未评题目';
    queue.querySelector('progress').value = reviewed.length;
    queue.querySelector('[data-aiev94-qdone]').textContent = `已提交 ${reviewed.length}`;
    return selected;
  }

  document.addEventListener('change', ev => {
    const scope = ev.target.closest('[data-aiev94-queue-scope]');
    if (scope) updateQueue(scope.closest('.aiev94-queue'));
    const s = ev.target.closest('[data-aiev94-choose]');
    if (!s) return;
    const scr = s.closest('.aiev94-screen');
    const done = [...scr.querySelectorAll('[data-aiev94-choose]')].every(x => x.selectedIndex > 0);
    const pri = scr.querySelector('.aiev94-actions [data-block-reason]');
    if (pri) {
      const note = scr.querySelector('[data-aiev94-blocknote]');
      if (done) {
        pri.removeAttribute('aria-disabled');
        delete pri.dataset.blocked;
      } else {
        pri.setAttribute('aria-disabled', 'true');
        pri.dataset.blocked = pri.dataset.blockReason;
      }
      if (note) note.hidden = done;
    }
    say(s, s.selectedIndex > 0 ? `演示：已选择「${esc(s.value)}」${done && pri ? '，冲突已全部解决，可以保存。' : '。'}` : '请逐条选择，不做自动猜测。', s.selectedIndex > 0 ? 'ok' : 'warn');
  });

  document.addEventListener('click', ev => {
    const row = ev.target.closest('tr[data-key]');
    if (row && !ev.target.closest('[data-aiev94]')) {
      const tbl = row.closest('table[data-aiev94-link]');
      const item = pageIndex.get(memo[appState()?.route || ''] || '');
      const target = item && findBlock(item.page.ui.blocks, tbl.dataset.aiev94Link);
      if (target) {
        row.parentElement.querySelectorAll('tr').forEach(r => r.setAttribute('aria-selected', String(r === row)));
        const holder = row.closest('.aiev94-screen').querySelector(`[data-aiev94-tid="${target.id}"] tbody`);
        holder.innerHTML = rowsHtml(target.data[row.dataset.key] || [['—', '—', '无数据']], target.badges);
        say(row, `已切换到 ${esc(row.dataset.key)} 的参数映射。`);
      }
      return;
    }
    const t = ev.target.closest('[data-aiev94]');
    if (!t) return;
    const kind = t.dataset.aiev94;
    if (kind === 'tab') { ev.preventDefault(); select(t.dataset.id || ''); }
    if (kind === 'goto') { ev.preventDefault(); gotoPage(t.dataset.route, t.dataset.page); return; }
    if (kind === 'b1only') {
      const on = t.getAttribute('aria-pressed') !== 'true';
      memo['b1only:' + (appState()?.route || '')] = on;
      persist();
      setOnlyB1(t.closest('.aiev94-bar'), on);
    }
    if (kind === 'loopfold') {
      memo['loop:fold'] = !memo['loop:fold'];
      persist();
      const nav = t.closest('.aiev94-loop');
      const item = pageIndex.get(memo[appState()?.route || ''] || '');
      if (nav && item) nav.outerHTML = loopNav(item.page);
    }
    if (kind === 'about') {
      const box = $('#aiev94-about');
      box.hidden = !box.hidden;
      t.setAttribute('aria-expanded', String(!box.hidden));
    }
    if (kind === 'duty') {
      const card = t.closest('.aiev94-screen').querySelector('[data-aiev94-duty]');
      card.hidden = !card.hidden;
      t.setAttribute('aria-expanded', String(!card.hidden));
    }
    if (kind === 'state') {
      const id = memo[appState()?.route || ''] || '';
      const item = pageIndex.get(id);
      if (!item) return;
      const i = Number(t.dataset.i);
      memo['state:' + id] = i;
      persist();
      const box = t.closest('[data-aiev94-states]');
      if (!box) return;
      box.outerHTML = stateBox(i);
      $(`#aiev94-body [data-aiev94-states] [data-aiev94="state"][data-i="${i}"]`)?.focus({preventScroll: true});
    }
    if (kind === 'act') {
      const item = pageIndex.get(t.dataset.page);
      if (!item) return;
      if (t.dataset.blocked) { say(t, `保存受阻：${esc(t.dataset.blocked)}`, 'warn'); return; }
      if (t.dataset.locked) { say(t, '本次提交已被服务端拒绝并锁定，请更换合规确认人后重新发起。', 'warn'); return; }
      const q = t.closest('.aiev94-screen')?.querySelector('.aiev94-queue');
      if (q && t.closest('.aiev94-actions')) {
        const current = Number(q.dataset.at);
        const reviewed = JSON.parse(q.dataset.reviewed);
        if (!current || reviewed.includes(current)) { say(t, '当前没有可提交的题目。', 'warn'); return; }
        reviewed.push(current);
        q.dataset.reviewed = JSON.stringify(reviewed);
        const at = updateQueue(q, 1);
        say(t, at && at !== current ? `演示：本题意见已锁定，已进入第 ${at} 题。` : '演示：本题意见已锁定。');
        return;
      }
      const op = item.page.ops[0]?.op || '本页无直接匹配接口';
      say(t, `演示：已模拟「${esc(t.textContent.trim())}」。未调用真实接口、未写入任何数据；对应写命令为 <code>${esc(op)}</code>，真实实现需服务端鉴权与审计。`);
    }
    if (kind === 'demo') say(t, esc(t.dataset.msg || '演示操作，未写入数据。'));
    if (kind === 'seg') {
      const set = t.closest('.aiev94-branchset');
      const i = t.dataset.i;
      set.querySelectorAll(':scope > .aiev94-switch [data-aiev94="seg"]').forEach(b => { const on = b === t; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('primary', on); });
      set.querySelectorAll(':scope > [data-aiev94-branch]').forEach(d => { d.hidden = d.dataset.aiev94Branch !== i; });
      say(t, `已切换到「${esc(t.textContent.trim())}」。`);
    }
    if (kind === 'guard') {
      const box = t.parentElement.querySelector('[data-aiev94-guard]');
      box.hidden = false;
      const pri = t.closest('.aiev94-screen').querySelector('.aiev94-actions [data-aiev94="act"]');
      if (pri) { pri.setAttribute('aria-disabled', 'true'); pri.dataset.locked = '1'; }
      t.disabled = true;
    }
    if (kind === 'addfile') {
      const pane = t.closest('[data-roles]');
      const roles = JSON.parse(pane.dataset.roles);
      pane.querySelector('[data-aiev94-filelist]').insertAdjacentHTML('beforeend', fileRow(roles, [roles[0], '新文件（待上传）']));
      say(t, '演示：已添加一行，请选择角色并上传文件；未上传任何数据。');
    }
    if (kind === 'rmfile') { const scr = t.closest('.aiev94-screen'); t.closest('.row').remove(); say(scr.querySelector('.aiev94-pagehead'), '演示：已移除该文件。'); }
    if (kind === 'qprev' || kind === 'qnext') {
      updateQueue(t.closest('.aiev94-queue'), kind === 'qnext' ? 1 : -1);
    }
    if (kind === 'query' || kind === 'reset') runFilter(t, kind === 'reset');
    if (kind === 'spec') {
      const bar = $('#aiev94-bar');
      if (bar) { select(''); }
      const main = $('#main');
      const holder = document.createElement('div');
      holder.id = 'aiev94-spec';
      holder.innerHTML = specOverview();
      main.querySelectorAll('#aiev94-spec').forEach(n => n.remove());
      main.prepend(holder);
      holder.scrollIntoView({block: 'start'});
    }
  });

  document.addEventListener('keydown', ev => {
    const r = ev.target.closest('tr[data-key]');
    if (r && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); r.click(); return; }
    const t = ev.target.closest('[data-aiev94="tab"]');
    if (!t) return;
    const tabs = [...t.parentElement.querySelectorAll('[data-aiev94="tab"]')].filter(b => !b.hidden);
    const i = tabs.indexOf(t);
    const map = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1};
    if (!(ev.key in map)) return;
    ev.preventDefault();
    const next = tabs[(map[ev.key] + tabs.length) % tabs.length];
    next.focus();
    select(next.dataset.id || '');
  });

  /* ---------- 深链 r=入口 p=子视图，便于走查与截图 ---------- */
  const qs = new URLSearchParams(location.search);
  const deepRoute = pageIndex.get(qs.get('p'))?.entry.route || qs.get('r');
  const deepPage = qs.get('p');

  /* ---------- 覆盖式挂载：沿用 plaza-review.js 的包装写法 ---------- */
  const oldRender = window.render;
  window.render = function () {
    oldRender.apply(this, arguments);
    try { mount(); } catch (err) { console.warn('[AIEV-94] 候选子视图挂载失败', err); }
  };
  // 内联脚本里的 render 是全局绑定，同步覆盖一次，保证 go()/paint() 走到包装后的实现
  try { render = window.render; } catch { /* 严格模式下退回 window.render */ }

  banner();
  render();
  if (deepRoute && appPages() && appPages()[deepRoute]) {
    if (deepPage) memo[deepRoute] = deepPage;
    go(deepRoute);
  } else {
    mount();
  }
})();

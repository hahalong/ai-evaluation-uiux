/* AIEV-94 候选版合并脚本：沿用 prd-v15.js / plaza-review.js 的覆盖式扩展写法。
 * 只做三件事：全局横幅、在现有页面里挂候选子视图页签、渲染 82 页规格。
 * 不新增一级导航，不修改 dist/ 下任何现有文件，不调用真实接口。 */
(() => {
  'use strict';
  const SPEC = window.AIEV94_SPEC;
  if (!SPEC || !Array.isArray(SPEC.entries)) return;

  const KEY = 'merge:v1';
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
.aiev94-banner{position:sticky;top:0;z-index:80;display:flex;flex-wrap:wrap;align-items:center;gap:8px;
  padding:8px 18px;background:#122438;color:#eaf0f7;font-size:12px;line-height:1.6}
.aiev94-banner b{color:#fff;font-weight:600}
.aiev94-banner .sep{opacity:.5}
.aiev94-banner .note{color:#b9c9da}
.aiev94-banner button{margin-left:auto;background:#ffffff1a;border:1px solid #ffffff33;color:#eaf0f7;
  border-radius:6px;padding:3px 9px;font-size:11px}
.aiev94-bar{border:1px solid var(--line);border-radius:var(--radius);background:#fff;box-shadow:var(--shadow);
  margin:0 0 16px;overflow:hidden}
.aiev94-bar .head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:9px 13px;background:#f7f9fc;
  border-bottom:1px solid var(--line);font-size:11px;color:var(--muted)}
.aiev94-bar .head b{color:var(--ink);font-size:12px}
.aiev94-bar .tabs{display:flex;gap:4px;flex-wrap:wrap;padding:8px 11px;border-bottom:1px solid var(--line);
  margin:0;overflow:visible}
.aiev94-bar .tabs button{border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 11px;
  font-size:11.5px;color:#43536a;line-height:1.7}
.aiev94-bar .tabs button[aria-selected="true"]{background:var(--blue);border-color:var(--blue);color:#fff;font-weight:600}
.aiev94-bar .tabs button:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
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
.aiev94-feedback{margin:8px 0 0;padding:8px 10px;border-left:3px solid var(--teal);background:#f1fbf8;
  font-size:11.5px;color:#17414a;border-radius:0 6px 6px 0}
.aiev94-feedback[data-kind="warn"]{border-left-color:var(--orange);background:#fff8ec;color:#6b4708}
.aiev94-note{border:1px dashed var(--line);border-radius:8px;padding:9px 12px;margin:0 0 16px;
  font-size:11.5px;color:var(--muted);background:#fbfcfe}
.aiev94-banner + .shell .main{padding-top:20px}
@media(max-width:820px){
  .aiev94-view .grid{grid-template-columns:1fr}
  .aiev94-banner{padding:6px 12px;gap:6px}
  .aiev94-banner .sep,.aiev94-banner .note{display:none}
  .aiev94-banner button{margin-left:0;padding:2px 8px}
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

  /* ---------- 全局横幅 ---------- */
  function banner() {
    if ($('#aiev94-banner')) return;
    const el = document.createElement('div');
    el.id = 'aiev94-banner';
    el.className = 'aiev94-banner';
    el.setAttribute('role', 'status');
    el.innerHTML = `<b>${esc(SPEC.banner)}</b><span class="sep">·</span>
      <span class="note">基线 ${esc(SPEC.baseline)}｜来源 ${esc(SPEC.source)}｜本页为合并稿，未连接后端</span>
      <button type="button" data-aiev94="spec">六态规范</button>`;
    document.body.prepend(el);
  }

  /* ---------- 子视图渲染 ---------- */
  function stateTable(active) {
    return `<table><thead><tr><th>状态</th><th>判定</th><th>页面表现</th><th>禁止行为</th></tr></thead><tbody>` +
      SPEC.states.map((s, i) => `<tr${i === active ? ' style="background:#f7faff"' : ''}><td>${esc(s[0])}</td><td>${esc(s[1])}</td><td>${esc(s[2])}</td><td>${esc(s[3])}</td></tr>`).join('') +
      `</tbody></table>`;
  }

  function view(p, st) {
    const a = p.action;
    const ops = p.ops.length
      ? `<ul style="margin:0;padding-left:16px">${p.ops.map(o => `<li><code>${esc(o.op)}</code> ${esc(o.name)}</li>`).join('')}</ul>`
      : `<p class="small">本页暂无直接匹配的公开接口。</p>`;
    return `<section class="aiev94-view" id="aiev94-view" aria-label="${esc(p.title)} 候选子视图">
      <h2 tabindex="-1" id="aiev94-view-title">${esc(p.title)}</h2>
      <div class="meta"><span class="badge">${esc(p.mod)} ${esc(p.modName)}</span>
        <span class="badge">来源：ZIP R2.0（未评审）${esc(p.ref)}</span>
        <span class="badge">设计候选，代码未落地</span>
        <span class="badge">${esc(p.id)}</span></div>
      <div class="grid">
        <div class="box"><h3>本页必备信息</h3><p>${esc(p.info)}</p></div>
        <div class="box"><h3>主操作（演示，不写数据）</h3>
          <p><button type="button" class="btn primary" data-aiev94="act" data-page="${esc(p.id)}">${esc(a.label)}</button></p>
          <p class="small">${a.corrected ? '改正说明：' + esc(a.why) : '与页面职责一致，保留。'}</p>
          ${a.corrected ? `<p class="small">ZIP 原主操作：<s>${esc(a.orig)}</s></p>` : ''}
          <div id="aiev94-feedback" class="aiev94-feedback" role="status" hidden></div></div>
      </div>
      <div class="box"><h3>页面状态（六态，可切换）</h3>
        <div class="seg" role="group" aria-label="切换页面状态">
          ${SPEC.states.map((s, i) => `<button type="button" data-aiev94="state" data-i="${i}"
            aria-pressed="${i === st ? 'true' : 'false'}">${esc(s[0])}</button>`).join('')}
        </div>
        ${stateTable(st)}</div>
      <div class="grid">
        <div class="box dim"><h3>本页专属异常规则</h3><p>${esc(p.exceptions)}</p></div>
        <div class="box dim"><h3>完成反馈</h3><p>${esc(p.feedback)}</p>
          <p class="small">结果表明「已保存／已提交」只代表写命令已被接受；未知结果须先核查，不自动重发。</p></div>
      </div>
      <div class="box"><h3>接口（只列公开 /api/v1）</h3>${ops}
        <p class="small">${esc(p.ifaceNote)} ZIP 第 08 章的命令名（如 ${esc(p.cmd || '—')}）仅作语义参考，不作为契约输入。</p></div>
    </section>`;
  }

  function specOverview() {
    return `<section class="aiev94-view" id="aiev94-view" aria-label="六态规范">
      <h2 tabindex="-1">页面状态规范（六态）</h2>
      <p class="small">与主 PRD 候选增补 A5 同一口径。每页文案见各子视图；本页只定义判定与禁止行为。</p>
      <div class="box">${stateTable(-1)}</div>
      <div class="box dim"><h3>跨状态通用要求</h3>
        <p>颜色同时搭配文字与图标；状态消息使用 <code>aria-live</code>；服务端鉴权先于渲染，隐藏菜单不构成鉴权。</p>
        <p>空态的「无权限」指范围不可见，「权限拒绝（403）」指动作被拒——两者文案不同，不能互相替代。</p>
        <p>校验冲突时保留本人草稿与对方变更，旧预检和旧确认随内容变化失效。</p></div>
    </section>`;
  }

  /* ---------- 候选子视图挂载 ---------- */
  function mount() {
    const main = $('#main');
    if (!main) return;
    const old = $('#aiev94-bar');
    if (old) old.remove();
    main.querySelectorAll('[data-aiev94-hidden]').forEach(n => { n.style.display = n.dataset.aiev94Hidden || ''; delete n.dataset.aiev94Hidden; });

    const route = appState()?.route || '';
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
    const chosen = memo[route] || '';
    bar.innerHTML = `<div class="head"><b>候选子视图</b>
        <span>入口「${esc(entry.name)}」· ${entry.pages.length} 页 · 唯一归属见主 PRD 候选增补 A4</span>
        <span class="badge">候选版，待龙海燕审核｜设计候选，代码未落地</span></div>
      <div class="tabs" role="tablist" aria-label="${esc(entry.name)} 的候选子视图">
        <button type="button" role="tab" data-aiev94="tab" data-id="" aria-selected="${chosen ? 'false' : 'true'}">原型交互（现状）</button>
        ${entry.pages.map(p => `<button type="button" role="tab" data-aiev94="tab" data-id="${esc(p.id)}"
          aria-selected="${chosen === p.id ? 'true' : 'false'}">${esc(p.title)}</button>`).join('')}
      </div>
      <div class="body" id="aiev94-body" ${chosen ? '' : 'hidden'}></div>`;
    main.prepend(bar);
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
    main.childNodes.forEach(n => {
      if (!(n instanceof HTMLElement) || n.id === 'aiev94-bar') return;
      if (!n.dataset.aiev94Hidden) { n.dataset.aiev94Hidden = n.style.display || ''; n.style.display = 'none'; }
    });
    body.hidden = false;
    const st = memo['state:' + id] ? Number(memo['state:' + id]) : 0;
    body.innerHTML = view(item.page, st);
    if (focus) $('#aiev94-view-title')?.focus({preventScroll: true});
    if (!restore) window.scrollTo({top: 0, behavior: 'smooth'});
  }

  /* ---------- 交互 ---------- */
  document.addEventListener('click', ev => {
    const t = ev.target.closest('[data-aiev94]');
    if (!t) return;
    const kind = t.dataset.aiev94;
    if (kind === 'tab') { ev.preventDefault(); select(t.dataset.id || ''); }
    if (kind === 'state') {
      const id = memo[appState()?.route || ''] || '';
      const item = pageIndex.get(id);
      if (!item) return;
      const i = Number(t.dataset.i);
      memo['state:' + id] = i;
      persist();
      const body = $('#aiev94-body');
      body.innerHTML = view(item.page, i);
    }
    if (kind === 'act') {
      const item = pageIndex.get(t.dataset.page);
      const box = $('#aiev94-feedback');
      if (!item || !box) return;
      const op = item.page.ops[0]?.op || '本页无直接匹配接口';
      box.hidden = false;
      box.dataset.kind = 'ok';
      box.innerHTML = `演示：已模拟「${esc(item.page.action.label)}」。未调用真实接口、未写入任何数据；对应写命令为 <code>${esc(op)}</code>，真实实现需服务端鉴权与审计。`;
    }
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
    const t = ev.target.closest('[data-aiev94="tab"]');
    if (!t) return;
    const tabs = [...t.parentElement.querySelectorAll('[data-aiev94="tab"]')];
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
  const deepRoute = qs.get('r');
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
  if (deepRoute && appPages() && appPages()[deepRoute]) {
    if (deepPage) memo[deepRoute] = deepPage;
    go(deepRoute);
  } else {
    mount();
  }
})();

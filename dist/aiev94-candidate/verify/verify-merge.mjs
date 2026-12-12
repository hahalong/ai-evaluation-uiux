// AIEV-94 合并稿验证（R4）：18 入口、89 子视图（B1 高保真／结构线框）、界面模型、六态保持展开、主操作反馈、筛选、ID 唯一、横幅不遮挡、键盘、控制台错误。
import fs from 'node:fs';
import { launch } from './cdp.mjs';

import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILE = `file://${path.resolve(HERE, '..', 'full.html')}`;
const b = await launch({ port: 9341, width: 1440, height: 1000 });
const out = { entries: [], pages: [], errors: [] };
const q = async expr => b.eval(expr);

try {
  await b.goto(FILE, { wait: 1200 });
  const spec = await q(`JSON.stringify({entries:AIEV94_SPEC.entries.map(e=>({slug:e.slug,route:e.route,name:e.name,pages:e.pages.length})),total:AIEV94_SPEC.total,states:AIEV94_SPEC.states.length})`);
  out.spec = JSON.parse(spec);
  out.banner = await q(`document.getElementById('aiev94-banner')?.textContent.replace(/\\s+/g,' ').trim()`);
  out.localStorageKeys = JSON.parse(await q(`JSON.stringify(Object.keys(localStorage))`));

  for (const e of out.spec.entries) {
    const r = JSON.parse(await q(`(()=>{go(${JSON.stringify(e.route)});
      const bar=document.getElementById('aiev94-bar');
      return JSON.stringify({route:${JSON.stringify(e.route)},
        ok:!!bar,
        tabs:bar?bar.querySelectorAll('[data-aiev94=tab]').length:0,
        note:bar&&bar.classList.contains('aiev94-note')?bar.textContent.replace(/\\s+/g,' ').slice(0,60):'',
        crumb:document.getElementById('crumb')?.textContent.trim()});})()`));
    out.entries.push({ ...e, ...r, expectTabs: e.pages + 1, pass: r.ok && (e.pages ? r.tabs === e.pages + 1 : r.tabs === 0) });
  }

  const ids = JSON.parse(await q(`JSON.stringify(AIEV94_SPEC.entries.flatMap(e=>e.pages.map(p=>[e.route,p.id,p.title,p.tier])))`));
  for (const [route, id, title, tier] of ids) {
    const r = JSON.parse(await q(`(()=>{go(${JSON.stringify(route)});
      const tab=document.querySelector('#aiev94-bar [data-aiev94=tab][data-id='+JSON.stringify(${JSON.stringify(id)})+']');
      if(!tab)return JSON.stringify({found:false});
      tab.click();
      const scr=document.querySelector('#aiev94-body .aiev94-screen');
      const type=scr?.dataset.type||'';
      const blocks=scr?scr.querySelectorAll('.aiev94-main .aiev94-block,.aiev94-main .aiev94-form').length:0;
      const wire=scr?scr.querySelectorAll('.aiev94-wire-box').length:0;
      const tierBadge=scr?.querySelector('.aiev94-pagehead .badge')?.textContent||'';
      const opts=[...(scr?.querySelectorAll('[data-aiev94-filter] option')||[])].map(o=>o.textContent);
      const dupIds=[...document.querySelectorAll('[id]')].map(n=>n.id).filter((x,i,a)=>a.indexOf(x)!==i);
      const act=scr?.querySelector('[data-aiev94=act]');
      if(act)act.click();
      const fb=scr?.querySelector('[data-aiev94-feedback]');
      const fbt=fb&&!fb.hidden?fb.textContent:'';
      const sec=scr?.querySelector('.aiev94-actions [data-aiev94=demo]');
      if(sec)sec.click();
      const secFb=sec?fb.textContent!==fbt:true;
      const box=document.querySelector('#aiev94-body .aiev94-specbox');
      box.open=true;
      const v=document.getElementById('aiev94-view');
      const txt=v?v.textContent.replace(/\\s+/g,' '):'';
      const need=['本页必备信息','主操作','页面状态（六态','本页专属异常规则','完成反馈','接口（只列公开 '];
      const missing=need.filter(n=>!txt.includes(n));
      const st3=v?v.querySelector('[data-aiev94=state][data-i="3"]'):null;
      if(st3)st3.click();
      const stillOpen=document.querySelector('#aiev94-body .aiev94-specbox')?.open===true;
      const pressed=document.querySelector('#aiev94-view [data-aiev94=state][data-i="3"]')?.getAttribute('aria-pressed');
      const specAct=document.querySelector('#aiev94-view [data-aiev94=act]');
      if(specAct)specAct.click();
      const specFb=document.querySelector('#aiev94-view [data-aiev94-feedback]');
      const specFbOk=!!specFb&&!specFb.hidden;
      const hidden=[...document.querySelectorAll('#main > *')].filter(n=>n.id!=='aiev94-bar'&&n.style.display==='none').length;
      const proto=document.querySelector('#aiev94-bar [data-aiev94=tab][data-id=""]');
      if(proto)proto.click();
      const restored=[...document.querySelectorAll('#main > *')].filter(n=>n.id!=='aiev94-bar'&&n.style.display==='none').length;
      return JSON.stringify({found:true,title:scr?.querySelector('h2')?.textContent||'',type,blocks,wire,tierBadge,opts:opts.slice(0,4),dupIds,missing,fb:fbt.slice(0,30),secFb,stillOpen,pressed,specFbOk,hidden,restored});
    })()`));
    const bodyOk = tier === 'b1' ? r.type !== 'wire' && r.blocks > 0 && /高保真/.test(r.tierBadge) : r.type === 'wire' && r.wire >= 2 && /结构线框/.test(r.tierBadge);
    out.pages.push({ route, id, title, tier, ...r, pass: r.found && bodyOk && r.missing.length === 0 && !!r.fb && r.secFb && r.stillOpen && r.pressed === 'true' && r.specFbOk && r.dupIds.length === 0 && r.hidden > 0 && r.restored === 0 && !r.opts.includes('宠物主动服务 v1.3.1') });
  }

  // 横幅不遮挡固定侧栏
  out.banner = { ...JSON.parse(await q(`(()=>{const b=document.getElementById('aiev94-banner').getBoundingClientRect(),s=document.querySelector('.sidebar').getBoundingClientRect();return JSON.stringify({bannerLeft:Math.round(b.left),sidebarRight:Math.round(s.right)});})()`)), text: out.banner };
  out.banner.pass = out.banner.bannerLeft >= out.banner.sidebarRight;

  // 筛选：查询后按本地示例行过滤，重置后恢复
  await b.goto(`${FILE}?r=human&p=proto-p07-01`, { wait: 900 });
  out.filter = JSON.parse(await q(`(()=>{const s=document.querySelector('[data-aiev94-filter]');const all=document.querySelectorAll('.aiev94-main tbody tr').length;
    s.value='P06 复核分流';document.querySelector('[data-aiev94=query]').click();const shown=[...document.querySelectorAll('.aiev94-main tbody tr')].filter(r=>!r.hidden).length;
    document.querySelector('[data-aiev94=reset]').click();const back=[...document.querySelectorAll('.aiev94-main tbody tr')].filter(r=>!r.hidden).length;
    return JSON.stringify({all,shown,back});})()`));
  out.filter.pass = out.filter.shown > 0 && out.filter.shown < out.filter.all && out.filter.back === out.filter.all;

  // 截图（存放于仓库外，由 SHOTS 指定目录）
  if (process.env.SHOTS) {
    fs.mkdirSync(process.env.SHOTS, { recursive: true });
    for (const [r2, p2] of [['assets','proto-r14-02'],['assets','proto-r14-05'],['assets','proto-r14-07'],['tasks','proto-p04-05'],['tasks','proto-p04-06'],['review','proto-p06-01'],['human','proto-p07-03'],['tasks','proto-p08-01'],['permissions','proto-p13-01']]) {
      await b.goto(`${FILE}?r=${r2}&p=${p2}`, { wait: 900 });
      await b.shot(path.join(process.env.SHOTS, `${p2}-1440.png`));
    }
  }

  // 键盘：焦点在页签上按 → 应移动选中项
  await b.goto(`${FILE}?r=permissions`, { wait: 900 });
  await q(`(()=>{const t=document.querySelector('#aiev94-bar [data-aiev94=tab][data-id=""]');t.click();t.focus();})()`);
  const before = await q(`document.querySelector('#aiev94-bar [aria-selected=true]')?.dataset.id || ''`);
  await b.key('ArrowRight', 'ArrowRight', 39);
  const after = await q(`document.querySelector('#aiev94-bar [aria-selected=true]')?.dataset.id || ''`);
  const afterTitle = await q(`document.getElementById('aiev94-view-title')?.textContent || ''`);
  out.keyboard = { before, after, afterTitle, pass: !!after && after !== before };

  // 六态规范入口
  await q(`document.querySelector('[data-aiev94=spec]').click()`);
  out.specPanel = await q(`document.getElementById('aiev94-spec')?.querySelectorAll('tbody tr').length || 0`);

  out.errors = b.logs.filter(l => /exception|error/i.test(l.type));
} catch (err) {
  out.fatal = err.message;
} finally {
  await b.close();
}

const bad = out.entries.filter(e => !e.pass);
const badPages = out.pages.filter(p => !p.pass);
out.summary = {
  entries: out.entries.length, entriesPass: out.entries.filter(e => e.pass).length,
  pages: out.pages.length, pagesPass: out.pages.filter(p => p.pass).length,
  b1Pass: out.pages.filter(p => p.tier === 'b1' && p.pass).length, wirePass: out.pages.filter(p => p.tier === 'wire' && p.pass).length,
  banner: out.banner?.pass, filter: out.filter?.pass,
  keyboard: out.keyboard?.pass, specPanel: out.specPanel, errors: out.errors.length, fatal: out.fatal || null,
};
fs.writeFileSync(path.join(HERE,'report.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary));
if (bad.length) console.log('BAD ENTRIES', bad.slice(0, 3));
if (badPages.length) console.log('BAD PAGES', badPages.slice(0, 3));

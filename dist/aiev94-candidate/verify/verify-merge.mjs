// AIEV-94 合并稿验证：18 入口、82 子视图、六态、主操作演示、键盘、存储隔离、控制台错误。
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

  const ids = JSON.parse(await q(`JSON.stringify(AIEV94_SPEC.entries.flatMap(e=>e.pages.map(p=>[e.route,p.id,p.title])))`));
  for (const [route, id, title] of ids) {
    const r = JSON.parse(await q(`(()=>{go(${JSON.stringify(route)});
      const tab=document.querySelector('#aiev94-bar [data-aiev94=tab][data-id='+JSON.stringify(${JSON.stringify(id)})+']');
      if(!tab)return JSON.stringify({found:false});
      tab.click();
      const v=document.getElementById('aiev94-view');
      const txt=v?v.textContent.replace(/\\s+/g,' '):'';
      const need=['本页必备信息','主操作','页面状态（六态','本页专属异常规则','完成反馈','接口（只列公开 '];
      const missing=need.filter(n=>!txt.includes(n));
      const states=v?v.querySelectorAll('[data-aiev94=state]').length:0;
      const act=v?v.querySelector('[data-aiev94=act]'):null;
      if(act)act.click();
      const fb=document.getElementById('aiev94-feedback');
      const fbt=fb&&!fb.hidden?fb.textContent:'';
      const st3=v?v.querySelector('[data-aiev94=state][data-i="3"]'):null;
      if(st3)st3.click();
      const v2=document.getElementById('aiev94-view');
      const pressed=v2?v2.querySelector('[data-aiev94=state][data-i="3"]')?.getAttribute('aria-pressed'):'';
      const tableHi=v2?v2.querySelector('tbody tr[style]')?.textContent.slice(0,20):'';
      const hidden=[...document.querySelectorAll('#main > *')].filter(n=>n.id!=='aiev94-bar'&&n.style.display==='none').length;
      const proto=document.querySelector('#aiev94-bar [data-aiev94=tab][data-id=""]');
      if(proto)proto.click();
      const restored=[...document.querySelectorAll('#main > *')].filter(n=>n.id!=='aiev94-bar'&&n.style.display==='none').length;
      return JSON.stringify({found:true,title:v?.querySelector('h2')?.textContent||'',missing,states,fb:fbt.slice(0,40),pressed,tableHi,hidden,restored});
    })()`));
    out.pages.push({ route, id, title, ...r, pass: r.found && r.missing.length === 0 && r.states === 6 && r.fb && r.pressed === 'true' && r.hidden > 0 && r.restored === 0 });
  }

  // 键盘：焦点在页签上按 → 应移动选中项
  await b.goto(`${FILE}?r=permissions`, { wait: 900 });
  await q(`document.querySelector('#aiev94-bar [data-aiev94=tab][data-id=""]').focus()`);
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
  keyboard: out.keyboard?.pass, specPanel: out.specPanel, errors: out.errors.length, fatal: out.fatal || null,
};
fs.writeFileSync(path.join(HERE,'report.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary));
if (bad.length) console.log('BAD ENTRIES', bad.slice(0, 3));
if (badPages.length) console.log('BAD PAGES', badPages.slice(0, 3));

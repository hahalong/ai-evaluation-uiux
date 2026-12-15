// AIEV-94 合并稿验证（R5）：分支切换、L4 越权演示、筛选空态、跨页跳转、仅看 B1、行联动；18 入口、89 子视图（B1 高保真／结构线框）、界面模型、六态保持展开、主操作反馈、筛选、ID 唯一、横幅不遮挡、键盘、控制台错误。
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
      const act=scr?.querySelector('.aiev94-actions [data-aiev94=act]');
      if(act)act.click();
      const fb=scr?.querySelector('[data-aiev94-feedback]');
      const fbt=act?(fb&&!fb.hidden?fb.textContent:''):'（主操作为跨页跳转）';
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

  // 横幅单行且不遮挡固定侧栏
  out.banner = { ...JSON.parse(await q(`(()=>{const b=document.getElementById('aiev94-banner').getBoundingClientRect(),s=document.querySelector('.sidebar').getBoundingClientRect();return JSON.stringify({bannerLeft:Math.round(b.left),sidebarRight:Math.round(s.right),height:Math.round(b.height)});})()`)), text: out.banner };
  out.banner.pass = out.banner.bannerLeft >= out.banner.sidebarRight && out.banner.height <= 40 && /候选版，待龙海燕审核/.test(out.banner.text);

  const scenario = async (url, expr) => { await b.goto(url, { wait: 900 }); return JSON.parse(await q(expr)); };
  out.ux = {};
  out.ux.branch = await scenario(`${FILE}?r=assets&p=proto-r14-02`, `(()=>{const vis=()=>[...document.querySelectorAll('[data-aiev94-branch]')].filter(d=>!d.hidden).map(d=>d.textContent).join('');
    const before=vis().includes('列对应关系');document.querySelector('[data-aiev94=seg][data-i="2"]').click();const after=vis().includes('入口清单读取结果')&&!vis().includes('列对应关系');return JSON.stringify({before,after,pass:before&&after});})()`);
  out.ux.officePdf = await scenario(`${FILE}?r=tasks&p=proto-p04-05`, `(()=>{document.querySelector('[data-aiev94=seg][data-i="1"]').click();const v=[...document.querySelectorAll('[data-aiev94-branch]')].filter(d=>!d.hidden).map(d=>d.textContent).join('');return JSON.stringify({pass:v.includes('原文页段')&&!v.includes('逐指标裁判结果')});})()`);
  out.ux.guard = await scenario(`${FILE}?r=assets&p=proto-r14-05`, `(()=>{const opts=[...document.querySelectorAll('.aiev94-form select option')].map(o=>o.textContent);const al=document.querySelector('[data-aiev94-guard]');const hid=al.hidden;
    document.querySelector('[data-aiev94=guard]').click();const pri=document.querySelector('.aiev94-actions [data-aiev94=act]');pri.click();const fb=document.querySelector('[data-aiev94-feedback]').textContent;
    return JSON.stringify({filtered:!opts.some(o=>o.includes('被测系统技术负责人')),hiddenByDefault:hid,shown:!al.hidden,locked:pri.getAttribute('aria-disabled')==='true'&&/锁定/.test(fb),pass:!opts.some(o=>o.includes('被测系统技术负责人'))&&hid&&!al.hidden&&/锁定/.test(fb)});})()`);
  out.ux.emptyFilter = await scenario(`${FILE}?r=assets&p=proto-r14-01`, `(()=>{const s=document.querySelector('[data-aiev94-filter]');s.selectedIndex=1;document.querySelector('[data-aiev94=query]').click();const empty=!!document.querySelector('.aiev94-empty');
    document.querySelector('.aiev94-empty [data-aiev94=reset]').click();const back=!document.querySelector('.aiev94-empty')&&[...document.querySelectorAll('.aiev94-main tbody tr')].every(r=>!r.hidden);return JSON.stringify({empty,back,pass:empty&&back});})()`);
  out.ux.resolve = await scenario(`${FILE}?r=review&p=proto-p06-01`, `(()=>{const pri=document.querySelector('.aiev94-actions [data-aiev94=act]');pri.click();const blocked=/保存受阻/.test(document.querySelector('[data-aiev94-feedback]').textContent);
    const s=document.querySelector('[data-aiev94-choose]');s.selectedIndex=1;s.dispatchEvent(new Event('change',{bubbles:true}));pri.click();const ok=/演示：已模拟/.test(document.querySelector('[data-aiev94-feedback]').textContent);return JSON.stringify({blocked,ok,pass:blocked&&ok});})()`);
  out.ux.rowLink = await scenario(`${FILE}?r=assets&p=proto-r14-03`, `(()=>{document.querySelector('tr[data-key="OG-003"]').click();const t=document.querySelector('[data-aiev94-tid="params"]').textContent;return JSON.stringify({pass:t.includes('人工执行，无需参数映射')});})()`);
  out.ux.queue = await scenario(`${FILE}?r=human&p=proto-p07-03`, `(()=>{
    document.querySelector('.aiev94-actions [data-aiev94=act]').click();
    const position=()=>document.querySelector('[data-aiev94-qpos]').textContent;
    const advanced=position().includes('第 2 / 42 题');
    document.querySelector('[data-aiev94=qprev]').click();
    const back=position().includes('第 1 / 42 题');
    const scope=document.querySelector('[data-aiev94-queue-scope]');
    scope.selectedIndex=1;scope.dispatchEvent(new Event('change',{bubbles:true}));
    return JSON.stringify({pass:advanced&&back&&position().includes('第 2 / 42 题')});
  })()`);
  out.ux.files = await scenario(`${FILE}?r=assets&p=proto-r14-07`, `(()=>{const n=()=>document.querySelectorAll('.aiev94-files .row').length;const a=n();document.querySelector('[data-aiev94=addfile]').click();const b2=n();document.querySelector('.aiev94-files .rm').click();return JSON.stringify({pass:b2===a+1&&n()===a});})()`);
  out.ux.b1only = await scenario(`${FILE}?r=tasks&p=proto-p08-01`, `(()=>{const hid=()=>[...document.querySelectorAll('#aiev94-bar [data-aiev94=tab].wire')].filter(b=>b.hidden).length;const a=hid();const total=document.querySelectorAll('#aiev94-bar [data-aiev94=tab].wire').length;
    document.querySelector('[data-aiev94=b1only]').click();const b2=hid();return JSON.stringify({a,total,b2,pass:a===total&&total>0&&b2===0});})()`);
  out.ux.goto = await scenario(`${FILE}?r=tasks&p=proto-p08-01`, `(()=>{[...document.querySelectorAll('[data-aiev94=goto]')].find(b=>b.textContent.includes('去 P07')).click();
    return JSON.stringify({route:S.route,sel:document.querySelector('#aiev94-bar [aria-selected=true]')?.dataset.id,pass:S.route==='human'&&document.querySelector('#aiev94-bar [aria-selected=true]')?.dataset.id==='proto-p07-01'});})()`);
  out.ux.loop = await scenario(`${FILE}?r=assets&p=proto-r14-02`, `(()=>{const cur=document.querySelector('.aiev94-loop [aria-current=step]')?.textContent||'';const flow=document.querySelector('.aiev94-flow [aria-current=step]')?.textContent||'';return JSON.stringify({cur,flow,pass:/资产准备/.test(cur)&&flow==='批量导入'});})()`);
  out.ux.pass = Object.values(out.ux).every(x => x.pass);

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
    for (const [r2, p2] of [['assets','proto-r14-01'],['assets','proto-r14-02'],['assets','proto-r14-03'],['assets','proto-r14-05'],['assets','proto-r14-07'],['tasks','proto-p04-05'],['tasks','proto-p04-06'],['review','proto-p06-01'],['human','proto-p07-03'],['tasks','proto-p08-01'],['permissions','proto-p13-01']]) {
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
  banner: out.banner?.pass, filter: out.filter?.pass, ux: out.ux?.pass,
  keyboard: out.keyboard?.pass, specPanel: out.specPanel, errors: out.errors.length, fatal: out.fatal || null,
};
fs.writeFileSync(path.join(HERE,'report.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary));
if (bad.length) console.log('BAD ENTRIES', bad.slice(0, 3));
if (badPages.length) console.log('BAD PAGES', badPages.slice(0, 3));

if (out.fatal || bad.length || badPages.length || out.errors.length ||
    !out.banner?.pass || !out.filter?.pass || !out.ux?.pass ||
    !out.keyboard?.pass || out.specPanel !== 6) process.exitCode = 1;

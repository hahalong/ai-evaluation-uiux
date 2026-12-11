const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const DIR=path.join(__dirname,'..','dist','aiev94-candidate');
const read=f=>fs.readFileSync(path.join(DIR,f),'utf8');
const ctx={window:{}};vm.runInNewContext(read('spec-data.js'),ctx);
const SPEC=ctx.window.AIEV94_SPEC;
const PAGES=SPEC.entries.flatMap(e=>e.pages.map(p=>({...p,entry:e.slug,route:e.route})));

test('candidate spec is a single source: 18 entries, 88 uniquely owned pages',()=>{
  assert.equal(SPEC.entries.length,18);
  assert.equal(SPEC.total,88);
  assert.equal(PAGES.length,88);
  assert.equal(SPEC.entries.reduce((n,e)=>n+e.pages.length,0),88);
  const ids=PAGES.map(p=>p.id);
  assert.equal(new Set(ids).size,88,'页面在入口间重复归属');
  assert.equal(new Set(SPEC.entries.map(e=>e.route)).size,18,'入口路由重复');
  for(const e of SPEC.entries) assert.ok(e.route&&e.name&&e.domain,e.slug);
});

test('P01 R14 整合页齐全且单独标注来源',()=>{
  const r14=PAGES.filter(p=>p.id.startsWith('proto-r14-'));
  assert.equal(r14.length,6);
  assert.deepEqual([...new Set(r14.map(p=>p.mod))],['P01']);
  for(const p of r14){assert.equal(p.source,'P01 R14');assert.ok(p.action.corrected);assert.ok(p.info.length>20);}
  const assets=SPEC.entries.find(e=>e.slug==='assets');
  assert.equal(assets.pages.length,7);
});

test('每页都有可落码的界面模型（布局、字段/列、示例行、主次操作）',()=>{
  const kinds=new Set(['list','form','import','detail','dashboard','report','compare']);
  for(const p of PAGES){
    assert.ok(p.ui,`${p.id} 缺界面模型`);
    assert.ok(kinds.has(p.ui.type),`${p.id} 布局类型异常：${p.ui.type}`);
    assert.ok((p.ui.primary||p.action.label).length>1,`${p.id} 缺主操作文案`);
    const hasTable=(p.ui.columns||[]).length>0&&(p.ui.rows||[]).length>0;
    const hasForm=(p.ui.fields||[]).length>0;
    assert.ok(hasTable||hasForm,`${p.id} 既无表格也无表单`);
    if(hasTable) assert.ok(p.ui.rows.every(r=>r.length===p.ui.columns.length),`${p.id} 示例行列数与表头不一致`);
    assert.ok((p.ui.panels||[]).length>0,`${p.id} 缺侧栏详情`);
  }
  const types=new Set(PAGES.map(p=>p.ui.type));
  for(const t of ['list','form','import','dashboard','report']) assert.ok(types.has(t),`缺少布局样例：${t}`);
});

test('每页都带必备信息、改正后主操作、六态、专属异常与公开接口',()=>{
  assert.equal(SPEC.states.length,6);
  assert.equal(SPEC.states.map(x=>x[0].split('（')[0]).join('|'),'正常|加载|空态|校验冲突|权限拒绝|依赖异常');
  for(const p of PAGES){
    assert.ok(p.info.length>8,`${p.id} 必备信息过短`);
    assert.doesNotMatch(p.info,/字段[0-9１-９]/,`${p.id} 使用占位字段`);
    assert.ok(p.action.label&&p.action.why,`${p.id} 缺主操作`);
    assert.ok(p.exceptions.length>4&&p.feedback.length>4,`${p.id} 缺异常或完成反馈`);
    for(const o of p.ops){
      assert.match(o.op,/^\w+ \/api\/v1\//,`${p.id} 出现非公开接口 ${o.op}`);
      assert.doesNotMatch(o.op,/\/internal\//);
    }
    assert.doesNotMatch(p.ifaceNote,/\/internal\/v1/);
    assert.ok(!JSON.stringify(p).includes('/internal/v1/'),`${p.id} 仍含内部接口路径`);
  }
  const corrected=PAGES.filter(p=>p.action.corrected);
  assert.ok(corrected.length>=30,`改正动作过少：${corrected.length}`);
  for(const p of corrected) assert.ok(p.action.orig&&p.action.orig!==p.action.label,`${p.id} 未记录原主操作`);
});

test('合并稿由原型复制而来，引用资源齐全、横幅与存储隔离到位',()=>{
  const full=read('full.html'), base=path.join(__dirname,'..','dist');
  assert.match(full,/<base href="\.\.\/">/,'缺少相对路径基准');
  assert.ok(full.includes('aiev94-candidate:'),'缺少 localStorage 前缀隔离');
  assert.match(SPEC.banner,/候选版，待龙海燕审核｜设计候选，代码未落地/,'横幅文案不符');
  assert.ok(read('merge.js').includes('aiev94-banner'),'缺少全局横幅挂载');
  assert.ok(full.indexOf('./aiev94-candidate/spec-data.js')<full.indexOf('./aiev94-candidate/merge.js'));
  for(const m of full.matchAll(/(?:src|href)="([^"]+)"/g)){
    const u=m[1];
    if(/^(?:https?:|data:|#|\.\.\/|\.\/aiev94-candidate\/)/.test(u)) continue;
    const p=path.join(base,u.split('?')[0]);
    assert.ok(fs.existsSync(p),`合并稿引用了不存在的资源 ${u}`);
  }
  assert.ok(fs.existsSync(path.join(DIR,'spec-data.js'))&&fs.existsSync(path.join(DIR,'merge.js')));
  for(const stale of ['index.html','state-spec.html','candidate.css','candidate.js'])
    assert.ok(!fs.existsSync(path.join(DIR,stale)),`旧独立预览 ${stale} 未清理`);
});

test('82 个子视图在现有页面内以页签挂载，18 个入口路由都存在于原型',()=>{
  const merge=read('merge.js'), index=fs.readFileSync(path.join(__dirname,'..','dist','index.html'),'utf8');
  assert.match(merge,/data-aiev94="tab"/);
  assert.match(merge,/entry\.pages\.map/);
  assert.match(merge,/role="tablist"/);
  assert.match(merge,/ArrowRight/,'缺少键盘方向键切换');
  assert.match(merge,/merge:v1/,'缺少独立存储键');
  const nav=new Set([...index.matchAll(/\['([a-z-]+)','[^']+','[a-z]+'\]/g)].map(m=>m[1]));
  const pagesSrc=/const pages=\{([\s\S]*?)\};/.exec(index)[1];
  const pageKeys=new Set([...pagesSrc.matchAll(/([a-z][a-z-]*)\s*:/g)].map(m=>m[1]));
  const ext=['prd-v15.js','plaza-review.js'].map(f=>fs.readFileSync(path.join(__dirname,'..','dist',f),'utf8')).join('\n');
  for(const e of SPEC.entries){
    assert.ok(nav.has(e.route)||pageKeys.has(e.route)||ext.includes(`'${e.route}'`)||ext.includes(`"${e.route}"`),`入口 ${e.slug} 的路由 ${e.route} 不在原型中`);
    if(!e.pages.length) assert.ok(e.note.length>6,`${e.slug} 无页面却未说明沿用理由`);
  }
});

test('dist/ 下现有文件零改动：只有 dist/aiev94-candidate/ 是新增',t=>{
  let out;
  try{ out=cp.execFileSync('git',['ls-tree','-r','--format=%(objectname) %(path)','origin/main','--','dist'],{cwd:path.join(__dirname,'..'),encoding:'utf8'}); }
  catch{ return t.skip('无 git 或无 origin/main，跳过树比对'); }
  const before=new Map(out.trim().split('\n').map(l=>{const i=l.indexOf(' ');return [l.slice(i+1),l.slice(0,i)];}));
  const after=new Map(cp.execFileSync('git',['ls-tree','-r','--format=%(objectname) %(path)','HEAD','--','dist'],{cwd:path.join(__dirname,'..'),encoding:'utf8'}).trim().split('\n').map(l=>{const i=l.indexOf(' ');return [l.slice(i+1),l.slice(0,i)];}));
  const changed=[];
  for(const [p,h] of before) if(after.get(p)!==h) changed.push(p);
  for(const p of after.keys()) if(!before.has(p)) changed.push(p);
  const outside=changed.filter(p=>!p.startsWith('dist/aiev94-candidate/'));
  assert.deepEqual(outside,[],'改动越出 dist/aiev94-candidate/');
  const added=[...after.keys()].filter(p=>!before.has(p));
  assert.ok(added.length>=3&&added.every(p=>p.startsWith('dist/aiev94-candidate/')),'新增文件只允许在 dist/aiev94-candidate/');
});

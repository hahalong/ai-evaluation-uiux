const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const DIR=path.join(__dirname,'..','dist','aiev94-candidate');
const read=f=>fs.readFileSync(path.join(DIR,f),'utf8');
const ctx={window:{}};vm.runInNewContext(read('spec-data.js'),ctx);
const SPEC=ctx.window.AIEV94_SPEC;
const PAGES=SPEC.entries.flatMap(e=>e.pages.map(p=>({...p,entry:e.slug,route:e.route})));

test('candidate spec is a single source: 19 entries, 89 uniquely owned pages',()=>{
  assert.equal(SPEC.entries.length,19);
  assert.equal(SPEC.total,89);
  assert.equal(PAGES.length,89);
  assert.equal(SPEC.entries.reduce((n,e)=>n+e.pages.length,0),89);
  const ids=PAGES.map(p=>p.id);
  assert.equal(new Set(ids).size,89,'页面在入口间重复归属');
  assert.equal(new Set(SPEC.entries.map(e=>e.route)).size,19,'入口路由重复');
  for(const e of SPEC.entries) assert.ok(e.route&&e.name&&e.domain,e.slug);
});

test('P01 R14·L6 整合页齐全且单独标注来源（含 L6 文件生成样本）',()=>{
  const r14=PAGES.filter(p=>p.id.startsWith('proto-r14-'));
  assert.equal(r14.length,7);
  assert.ok(r14.some(p=>/OfficeAgent 文件生成样本/.test(p.title)),'缺 L6 样本页');
  assert.deepEqual([...new Set(r14.map(p=>p.mod))],['P01']);
  for(const p of r14){assert.equal(p.source,'P01 R14');assert.ok(p.action.corrected);assert.ok(p.info.length>20);}
  const assets=SPEC.entries.find(e=>e.slug==='assets');
  assert.equal(assets.pages.length,8);
  const office=PAGES.find(p=>p.id==='proto-p04-05');
  assert.match(office.title,/PDF＋文件生成/);
  assert.ok(JSON.stringify(office.ui).includes('参考证据'),'Office 产物检查缺双侧证据');
});

const B1=['proto-r14-01','proto-r14-02','proto-r14-03','proto-r14-04','proto-r14-05','proto-r14-06','proto-r14-07',
  'proto-p04-01','proto-p04-02','proto-p04-05','proto-p05-02','proto-p05-03','proto-p05-06',
  'proto-p06-01','proto-p06-03','proto-p06-05','proto-p06-07',
  'proto-p07-01','proto-p07-02','proto-p07-03','proto-p07-04','proto-p07-05','proto-p07-06',
  'proto-p08-01','proto-p08-02','proto-p08-03','proto-p08-04','proto-p08-05','proto-p08-06','proto-p15-03','proto-p15-08'];

test('页面深度按裁定选 B：B1 核心 31 页高保真，其余 58 页为结构线框',()=>{
  assert.equal(SPEC.depth.b1,31);assert.equal(SPEC.depth.wire,58);
  assert.equal(JSON.stringify(PAGES.filter(p=>p.tier==='b1').map(p=>p.id).sort()),JSON.stringify([...B1].sort()));
  for(const p of PAGES.filter(p=>p.tier==='wire')){
    assert.equal(p.ui.type,'wire',p.id);
    assert.ok(p.ui.regions.length>=2,`${p.id} 线框区域过少`);
    assert.ok(!p.ui.blocks&&!p.ui.rows&&!p.ui.columns,`${p.id} 线框页不得带示例数据`);
  }
});

test('B1 页逐页专属：布局多样、表格/表单不复用、筛选项与标签匹配、徽标列显式声明',()=>{
  const kinds=new Set(['list','form','import','detail','dashboard','report','compare','editor','workbench']);
  const hi=PAGES.filter(p=>p.tier==='b1');
  const sig=new Map();
  for(const p of hi){
    assert.ok(kinds.has(p.ui.type),`${p.id} 布局类型异常：${p.ui.type}`);
    assert.ok(p.ui.blocks.length>=1,`${p.id} 无主体内容`);
    for(const b of p.ui.blocks){
      if(b.k==='table'){
        assert.ok(b.rows.length&&b.rows.every(r=>r.length===b.cols.length),`${p.id} 表格行列不一致`);
        assert.ok((b.badges||[]).every(i=>i<b.cols.length),`${p.id} 徽标列越界`);
        const k=JSON.stringify(b.cols);assert.ok(!sig.has(k),`${p.id} 与 ${sig.get(k)} 复用同一表头`);sig.set(k,p.id);
      }
      if(b.k==='form') for(const f of b.fields){assert.ok(!['名称','适用对象','生效范围','确认人'].includes(f[0])||p.id==='proto-r14-05',`${p.id} 仍用占位表单字段 ${f[0]}`);}
    }
    for(const [label,opts] of p.ui.filters||[]){assert.ok(Array.isArray(opts)&&opts.length>=2,`${p.id} 筛选「${label}」缺选项`);
      assert.ok(!opts.includes('宠物主动服务 v1.3.1')||/对象|用例集/.test(label),`${p.id} 筛选「${label}」选项与标签不符`);}
    const roles=p.ui.panels.find(x=>x[0]==='责任与上下游')[1][0][1];
    assert.ok(roles.length>2,`${p.id} 缺责任角色`);
  }
  assert.ok(new Set(hi.map(p=>p.ui.type)).size>=8,'B1 布局类型不足');
  for(const [id,re] of [['proto-p13-01',/平台管理员/],['proto-p14-01',/预算审批人/],['proto-p15-08',/审计/]]){
    const p=PAGES.find(x=>x.id===id);assert.match(p.ui.panels.find(x=>x[0]==='责任与上下游')[1][0][1],re,`${id} 责任角色错误`);
  }
  const r1405=PAGES.find(p=>p.id==='proto-r14-05');
  assert.ok(!r1405.ui.filters,'双人确认页不应挂筛选条');
  assert.match(JSON.stringify(r1405.ui),/被测系统技术负责人/);assert.match(JSON.stringify(r1405.ui),/不同自然人/);assert.match(JSON.stringify(r1405.ui),/摘要/);
});

test('R5 体验优化：一行任务说明、分支切换、L4 前端过滤与越权演示、跨页跳转、高频控件',()=>{
  const by=id=>PAGES.find(p=>p.id===id);
  for(const p of PAGES.filter(p=>p.tier==='b1')) assert.ok(p.brief&&p.brief.length<=35&&!/、.*、.*、/.test(p.brief),`${p.id} 副标题不是一行任务说明`);
  const seg=id=>by(id).ui.blocks.find(b=>b.k==='seg');
  assert.equal(seg('proto-r14-02').branches.length,3,'三路导入须有三套分支内容');
  assert.equal(seg('proto-p04-05').branches.length,2,'Office 两条路径须有两套分支内容');
  assert.match(JSON.stringify(seg('proto-p04-05').branches[1]),/原文/,'PDF 问答分支缺原文对照');
  const r05=JSON.stringify(by('proto-r14-05').ui.blocks.filter(b=>b.k==='form'));
  assert.doesNotMatch(r05,/被测系统技术负责人）/,'确认人下拉不得包含被测系统技术负责人（L4 前端过滤）');
  assert.ok(by('proto-r14-05').ui.blocks.some(b=>b.k==='guard'),'缺 L4 越权演示');
  assert.ok(!by('proto-r14-05').ui.blocks.some(b=>b.k==='alert'&&b.kind==='bad'),'正常态不应常驻红色报错');
  const gos=PAGES.flatMap(p=>JSON.stringify(p.ui).match(/"go":\["[a-z]+","proto-[a-z0-9-]+"\]/g)||[]);
  assert.ok(gos.length>=12,`跨页跳转过少：${gos.length}`);
  for(const g of gos){const [,r,id]=/"go":\["([a-z]+)","([^"]+)"\]/.exec(g);const e=SPEC.entries.find(x=>x.route===r);assert.ok(e&&e.pages.some(x=>x.id===id),`跳转目标不存在：${g}`);}
  assert.ok(by('proto-p07-03').ui.blocks.some(b=>b.k==='queue'),'盲评缺题目队列');
  assert.ok(by('proto-p06-01').ui.blocked&&by('proto-p06-01').ui.blocks.some(b=>b.k==='choose'),'评分计划缺原地解冲突');
  assert.ok(by('proto-r14-03').ui.blocks.some(b=>b.link)&&by('proto-r14-03').ui.blocks.some(b=>b.k==='choose'),'自动化关联缺行联动或行内选择');
  assert.ok(by('proto-r14-07').ui.blocks.some(b=>b.k==='files'),'L6 样本缺多文件角色控件');
  assert.equal(SPEC.loop.length,6);assert.equal(SPEC.assetFlow.length,7);
  const merge=read('merge.js');
  for(const k of ['b1only','loopfold','"about"','data-aiev94-duty','aiev94-empty','拟定主操作'])assert.ok(merge.includes(k),`merge.js 缺 ${k}`);
  assert.doesNotMatch(merge,/<span class="badge">候选版，待龙海燕审核/,'候选栏不应重复候选徽标');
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

test('89 个子视图在现有页面内以页签挂载，19 个入口路由都存在于原型',()=>{
  const merge=read('merge.js'), index=fs.readFileSync(path.join(__dirname,'..','dist','aiev94-candidate','full.html'),'utf8');
  assert.match(merge,/data-aiev94="tab"/);
  assert.match(merge,/g\.pages\.map\(tab\)/);
  assert.match(merge,/role="tablist"/);
  assert.match(merge,/ArrowRight/,'缺少键盘方向键切换');
  assert.match(merge,/merge:r12/,'缺少独立存储键');
  assert.doesNotMatch(merge,/宠物主动服务 v1\.3\.1/,'筛选项不得在渲染器中写死');
  assert.equal((merge.match(/id="aiev94-view-title"/g)||[]).length,1,'标题 ID 只能出现一次');
  assert.doesNotMatch(merge,/id="aiev94-feedback"/,'反馈区不得用重复 ID');
  assert.match(merge,/outerHTML = stateBox\(i\)/,'切换六态须只重绘状态区，保持规格区展开');
  assert.doesNotMatch(merge,/data-aiev94="noop"/,'按钮须给出演示反馈');
  const nav=new Set([...index.matchAll(/\['([a-z-]+)','[^']+','[a-z]+'\]/g)].map(m=>m[1]));
  const pagesSrc=/const pages=\{([\s\S]*?)\};/.exec(index)[1];
  const pageKeys=new Set([...pagesSrc.matchAll(/([a-z][a-z-]*)\s*:/g)].map(m=>m[1]));
  const ext=merge+['prd-v15.js','plaza-review.js'].map(f=>fs.readFileSync(path.join(__dirname,'..','dist',f),'utf8')).join('\n');
  for(const e of SPEC.entries){
    assert.ok(nav.has(e.route)||pageKeys.has(e.route)||ext.includes(`'${e.route}'`)||ext.includes(`"${e.route}"`),`入口 ${e.slug} 的路由 ${e.route} 不在原型中`);
    if(!e.pages.length) assert.ok(e.note.length>6,`${e.slug} 无页面却未说明沿用理由`);
  }
});

test('dist/ 切换默认入口为 V1.4-R1 并完整归档原版至 dist/r11-legacy.html',()=>{
  const distDir=path.join(__dirname,'..','dist');
  const distFile=(...parts)=>path.join(distDir,...parts);
  const readDist=(...parts)=>fs.readFileSync(distFile(...parts),'utf8');
  const gitBlobHash=(...parts)=>{
    const buf=fs.readFileSync(distFile(...parts));
    return crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
  };

  // 1. 默认入口 dist/index.html 承载 V1.4-R1，且包含必需资源与原版归档切换入口
  assert.ok(fs.existsSync(distFile('index.html')),'缺少默认入口 dist/index.html');
  const rootHtml=readDist('index.html');
  for(const req of [
    './aiev94-v1.4/app.css',
    './aiev94-v1.4/app.js',
    './aiev94-v1.4/roadmap-data.js',
    './case-file-import.js',
    './walkthrough-contracts.js',
    './version-tabs.css',
    '<span aria-current="page">V1.4-R1（当前默认）</span>',
    '<a href="./r11-legacy.html">原版归档（R11 / R2.1）</a>',
  ]) assert.ok(rootHtml.includes(req),'默认入口 dist/index.html 缺少 '+req);
  assert.ok(!rootHtml.includes('state-store.js'),'默认入口 dist/index.html 不应再加载旧版 state-store.js');

  // 2. 原版归档 dist/r11-legacy.html 完整存在且保留核心结构与切回默认入口的版本栏
  assert.ok(fs.existsSync(distFile('r11-legacy.html')),'缺少原版归档 dist/r11-legacy.html');
  const legacyHtml=readDist('r11-legacy.html');
  assert.ok(Buffer.byteLength(legacyHtml,'utf8')>100000,'原版归档 dist/r11-legacy.html 体积异常偏小');
  for(const req of [
    'demo-workflows.css',
    'task-r21.css',
    'state-store.js',
    './version-tabs.css',
    '<a href="./index.html">V1.4-R1（当前默认）</a>',
    '<span aria-current="page">原版归档（R11 / R2.1）</span>',
  ]) assert.ok(legacyHtml.includes(req),'原版归档 dist/r11-legacy.html 缺少 '+req);

  // 3. 预览切换样式 dist/version-tabs.css 保持与 cd06fa0 一致的精确哈希
  assert.ok(fs.existsSync(distFile('version-tabs.css')),'缺少 dist/version-tabs.css');
  assert.equal(gitBlobHash('version-tabs.css'),'ced69dbd3ecbda1c6ff10e0d51d6b926ca43e04d','预览切换样式须与 cd06fa0 一致');

  // 4. V1.4-R1 兼容目录四大核心文件及共享解析/契约脚本完整可用
  for(const file of ['app.css','app.js','index.html','roadmap-data.js']){
    const full=distFile('aiev94-v1.4',file);
    assert.ok(fs.existsSync(full)&&fs.statSync(full).size>0,'缺少离线原型文件 dist/aiev94-v1.4/'+file);
  }
  const compatHtml=readDist('aiev94-v1.4','index.html');
  for(const req of [
    './app.css',
    '../version-tabs.css',
    '<span aria-current="page">V1.4-R1（当前默认）</span>',
    '<a href="../r11-legacy.html">原版归档（R11 / R2.1）</a>',
    './roadmap-data.js',
    '../case-file-import.js',
    '../walkthrough-contracts.js',
    './app.js',
  ]) assert.ok(compatHtml.includes(req),'兼容入口 dist/aiev94-v1.4/index.html 缺少 '+req);

  const importScript=readDist('case-file-import.js');
  assert.ok(importScript.includes('async function unzip(buffer,definitions=false)'),'dist/case-file-import.js 缺少定义文件解压支持');
  const contracts=require(distFile('walkthrough-contracts.js'));
  for(const fn of ['unwrap','connection','terminal','sha256'])
    assert.equal(typeof contracts[fn],'function','dist/walkthrough-contracts.js 缺少导出 '+fn);

  // 5. R12 候选目录核心文件保持完整
  for(const file of ['full.html','merge.js','assets.js','spec-data.js','cases.html']){
    const full=distFile('aiev94-candidate',file);
    assert.ok(fs.existsSync(full)&&fs.statSync(full).size>0,'缺少 R12 候选文件 dist/aiev94-candidate/'+file);
  }
});

test('R8 关联只接受唯一匹配，输入映射不接受预期或参考',()=>{
  const html=read('assets.js');
  const source=html.slice(html.indexOf('const CaseImport='),html.indexOf('module.exports=CaseImport;')+'module.exports=CaseImport;'.length);
  const sandbox={module:{},structuredClone};
  vm.runInNewContext(source,sandbox);
  const {match,bind,validateBindings}=sandbox.module.exports;
  const rows=['TEST-010','PDF-001','PDF-002','PDF-003'].map(source_case_id=>({
    source_case_id,source_namespace:'Office-PDF',input:'测试输入',title:source_case_id
  }));
  const entries=[1,2,3,3].map((id,i)=>({case_refs:['Office-PDF:PDF-00'+id],
    selector:'item-'+i,program_version:'pdf@1',parameters:[{key:'question',required:true}]}));
  assert.deepEqual(rows.map(row=>match(row,entries,'pdf@1').status),['unmatched','unique','unique','conflict']);
  const member=bind(rows[1],entries[0]);
  assert.equal(member.binding.trial_status,'NOT_RUN');
  assert.match(validateBindings(member,entries[0]).join(),/question/);
  for(const source of ['expected.text','reference.text','inputs.text']){
    member.binding.parameter_mapping=[{target:'question',source}];
    assert.equal(validateBindings(member,entries[0]).length,source==='inputs.text'?0:1);
  }
});

test('R9 资产组件在主路由内运行，旧地址只做同页兼容跳转',()=>{
 const source=read('assets.js'),merge=read('merge.js');
 assert.match(read('full.html'),/aiev94-candidate\/assets.js/);
 assert.doesNotMatch(source+merge,/<iframe|window\.open\(|workspace-brand|workspace-nav|工作区独立数据/);
 assert.match(read('cases.html'),/location.replace/);
 assert.match(source,/series\(x\)===r.series/);
 assert.match(source,/members:M.copy\(caseSetMembers\(set\)\)/);
});

function taskGateFixture(){
  const src=read('assets.js');
  const gate=vm.runInNewContext(src.slice(src.indexOf('const taskGate='),src.indexOf('const fingerprint=taskGate.signature'))+'taskGate');
  const task={id:'demo-1',dataset_id:'d1',connection_id:'c1',goal:'核验原文',asset_bindings:{case_set_version_id:'V1'},case_set_version_ids:['V1']};
  const trial=(judgment='PASS')=>gate.record(task,{result:{judgment}});
  const both=()=>{gate.confirm(task,'technical','engineer');gate.confirm(task,'business','business')};
  return {gate,task,trial,both};
}
test('R10 未通过试评及过期试评不可确认或冻结',()=>{
  const {gate,task,trial}=taskGateFixture();
  for(const outcome of ['FAIL','BLOCK','UNKNOWN','INCONCLUSIVE']){
    trial(outcome);assert.equal(gate.passed(task),false);
    assert.throws(()=>gate.confirm(task,'business','business'));
    assert.throws(()=>gate.requireBoth(task,'engineer'));
  }
});
for(const withSet of [true,false])test('R10 两位任务确认人分别绑定当前修订，资产确认不能替代任务确认 '+(withSet?'带集':'直评'),()=>{
  const {gate,task,trial}=taskGateFixture();
  if(!withSet){task.case_set_version_ids=[];task.asset_bindings.case_set_version_id=''}
  task.technical_confirmation='demo-evaluator';task.business_confirmation='demo-business';
  trial();assert.throws(()=>gate.requireBoth(task,'engineer'),/业务负责人、评测负责人/);
  assert.throws(()=>gate.confirm(task,'technical','business'),/不能代替/);
  assert.throws(()=>gate.confirm(task,'business','engineer'),/不能代替/);
  gate.confirm(task,'business','business');assert.throws(()=>gate.requireBoth(task,'engineer'),/评测负责人/);
  const old=task.checkpoint.approvals.business;
  trial();gate.confirm(task,'technical','engineer');
  task.checkpoint.approvals.business=old;assert.throws(()=>gate.requireBoth(task,'engineer'),/业务负责人/);
  gate.confirm(task,'business','business');assert.throws(()=>gate.requireBoth(task,'business'));
  gate.requireBoth(JSON.parse(JSON.stringify(task)),'engineer');
});
for(const [field,change] of [
 ['更换用例集版本',t=>{t.case_set_version_ids=['V2'];t.asset_bindings.case_set_version_id='V2'}],
 ['移除用例集',t=>{t.case_set_version_ids=[];t.asset_bindings.case_set_version_id=''}],
 ['输入数据集',t=>t.dataset_id='d2'],['评测目标',t=>t.goal='新目标'],
 ['评测指标',t=>t.asset_bindings.metric_versions=['m2']],['输入内容',t=>t.inline_data={x:1}]
])test('R10 '+field+'使旧结果和双签失效，改回旧值仍须重试',()=>{
  const {gate,task,trial,both}=taskGateFixture();
  const original=structuredClone(task);
  trial();both();gate.requireBoth(task,'engineer');
  change(task);assert.throws(()=>gate.requireBoth(task,'engineer'));
  gate.reconcile(task);assert(task.expiredTrial.changes.includes(field));assert.equal(task.trial,null);
  Object.assign(task,original);gate.reconcile(task);assert.equal(gate.passed(task),false);
  trial();assert.equal(gate.missing(task).length,2);both();gate.requireBoth(task,'engineer');
});

function batchR12(){
  const source=read('assets.js');
  const controls={
    '#r14-representative':{value:'对象 B'},'#r14-skip-ack':{checked:false},
    '#r14-tech':{value:'evaluator'},'#r14-biz':{value:'business'}
  };
  const ctx={document:{querySelector:key=>controls[key]}};
  vm.runInNewContext(source.slice(source.indexOf('const demoPeople ='),source.indexOf('function candidateView()'))+
    '\nthis.state=r14;this.step=candidateAction;',ctx);
  ctx.step('draft');ctx.step('confirm');
  return {...ctx,controls};
}
for(const scenario of ['permission','budget','mismatch','qualification']){
  test('R12 不合格代表无法生成证据 '+scenario,()=>{
    const {step,state}=batchR12();
    state.scenario=scenario;
    step('trial');step('preflight');step('freeze');
    assert.equal(state.choice,null);
    assert.equal(state.frozen.length,0);
    assert.ok(state.events.every(e=>!e.detail.includes('TRIAL-')));
  });
}
for(const action of ['preflight','technical','freeze','reuse']){
  test('R12 代表失格撤销引用与旧确认 '+action,()=>{
    const {step,state,controls}=batchR12();
    for(const cmd of ['trial','preflight','save','technical','business'])step(cmd);
    const ref=state.choice.ref;
    state.scenario='mismatch';
    if(action==='reuse'){state.previous=state.source;state.recipe=null;state.failed=true;}
    step(action);
    assert.equal(state.choice,null);
    assert.equal(state.preflight,null);
    assert.equal(Object.keys(state.signatures).length,0);
    assert.equal(state.frozen.length,0);
    assert.ok(state.events.at(-1).detail.includes(ref));
    controls['#r14-representative'].value='对象 A';
    step('trial');assert.notEqual(state.choice.ref,ref);
    step('preflight');if(!state.recipe)step('save');
    step('technical');step('freeze');assert.equal(state.frozen.length,0);
    step('business');step('freeze');
    assert.equal(state.frozen.length,1);
    assert.equal(state.frozen[0].evidence,state.choice.ref);
  });
}

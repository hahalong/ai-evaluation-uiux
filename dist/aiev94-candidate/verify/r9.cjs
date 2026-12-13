require('fs').mkdirSync('evidence',{recursive:true})
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});const p=await b.newPage({viewport:{width:1600,height:1100}});try{
p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.stack));p.on('requestfailed',r=>errors.push(r.url()))
const nav=k=>p.locator('#nav [data-param="'+k+'"]').first().click(),act=a=>p.locator('[data-act="'+a+'"]').first().click(),txt=t=>p.getByText(t,{exact:true}).first().click(),val=(id,v)=>p.locator('#'+id).fill(v),sel=(id,v)=>p.locator('#'+id).selectOption(v),ux=a=>act('ci-ux-'+a),step=i=>p.locator('[data-act=task-step][data-step="'+i+'"]').click()
const name='合同问答回归',start=async()=>{await nav('assets');await p.locator('[data-dir=asset-group][data-key="1"]').click();await p.locator('[data-dir=asset-type][data-key=case]').click()}
const shot=async n=>{
 await p.waitForTimeout(80)
 const info=await p.evaluate(()=>[document.querySelector('#crumb').innerText,[...document.querySelectorAll('.set-meta')].map(s=>s.innerText),document.querySelectorAll('.brand').length,document.querySelectorAll('iframe').length,document.documentElement.scrollWidth])
 console.log(n,JSON.stringify(info));assert.equal(info[2],1);assert.equal(info[4],1600);assert.equal(await p.locator('#nav .navbtn.active').count(),1);assert.equal(info[3],0);assert.equal(p.context().pages().length,1);assert.deepEqual(errors,[])
 await p.screenshot({path:'evidence/'+n+'.png'})
}
await p.goto(require('url').pathToFileURL((process.env.PACK||'.')+'/dist/aiev94-candidate/full.html').href)
await nav('assets');await shot('01-assets');await p.locator('[data-dir=asset-group][data-key="1"]').click();await p.locator('[data-dir=asset-type][data-key=case]').click();await shot('02-list')
await ux('new-set');await val('set-title',name);await shot('03-create');await txt('创建并进入成员表');await shot('04-empty')
const id=(await p.locator('.version-tag').first().innerText()).split(' ·')[0]
const expectSet=async(v,n)=>assert((await p.locator('#p01').innerText()).includes(id+' · v'+v+' · '+n+' 条'))
await ux('start-import');await shot('05-import');await txt('导入表格');await ux('example');await ux('parse');await shot('06-map');await ux('preview');await shot('07-review');await ux('save-content');await shot('08-save');await ux('home')
if(!await p.locator('[data-ux-member]').count())await txt(name)
await expectSet(1,3)
for(let i=0;i<3;i++)await p.locator('[data-ux-member]').nth(i).check()
await shot('09-select');await ux('members-auto');await shot('10-program');await ux('match');await shot('11-matches');await ux('confirm-matches')
for(let i=0;i<2;i++)await p.locator('[data-ci-param]').nth(i).selectOption('inputs.text')
await shot('12-param');await ux('save-auto');await shot('13-saved');await ux('home')
if(!await p.locator('[data-ux-member]').count())await txt(name)
assert.equal(await p.locator('td .amber').count(),2)
const publish=async n=>{await act('confirm-set');for(const k of ['set-tech','set-business'])await p.locator('#'+k).check();await shot(n+'a-confirm');await act('set-publish');await shot(n+'b-release')}
await publish('14');await nav('tasks');await shot('15-tasks');await act('new-task');await val('task-goal','PDF 校验');await act('manual-assets');await sel('task-data',{index:1})
const target=p.locator('#binding-case_set_version_id')
if(!await target.isVisible())await p.locator('.optional-dependencies summary').first().click()
await target.selectOption(id);await target.scrollIntoViewIfNeeded();await shot('16-reference')
await step(2);await act('trial');await shot('17-trial');await step(3);await act('freeze');await expectSet(1,3);await shot('18-freeze')
await start();await txt(name);await ux('start-new');await val('ci-case-no','PLUS-4');await val('ci-new-0','新版独有条目');await shot('18b-edit');await ux('single');await ux('save-content');await ux('home')
if(!await p.locator('[data-ux-member]').count())await txt(name)
await expectSet(2,4);await publish('19')
await nav('tasks');await act('open-task');await step(3);await expectSet(1,3);assert(!(await p.locator('#p01').innerText()).includes('新版独有条目'));await shot('20-old')
await step(4);await txt('调整本次演示返回');await val('actual-json',(await p.locator('#actual-json').inputValue()).replaceAll('12 V','00 V'));await act('run');await shot('21-failed')
let run
for(let i=0;i<2;i++){
 await nav('runs');await shot('22'+i+'a-runs');await act('open-records')
 const item=p.locator('[data-act=retain-open][data-kind=case]').first()
 if(i)assert.equal(await item.getAttribute('data-id'),run);else run=await item.getAttribute('data-id')
 await item.click();await sel('retain-target',{label:name+' · v2 · '+id+' · 4 条 · 已发布'})
 await val('retain-title','失败追踪');await val('retain-number','FAIL-5');await shot('22'+i+'b-before')
 await act('retain-save');await expectSet(3,5);assert.equal(await p.locator('[data-ux-member]').count(),5);await shot('22'+i+'c-after')
}
await start();await shot('25-versions');await txt(name);await expectSet(3,5);assert.equal(await p.locator('tbody tr').filter({hasText:'FAIL-5'}).count(),1);await shot('26-final');await p.reload();await start();await txt(name);await expectSet(3,5);await nav('tasks');await act('open-task');await step(3);await expectSet(1,3);await shot('27-refresh');await nav('suite');await act('catalog-revise');assert.equal(await p.locator('#suite-case-sets[multiple]').count(),1);await shot('28-suite');console.log('PASS',id,run)
}catch(e){console.log(e.message.slice(0,500),e.stack.split('\n').filter(l=>l.includes('walk.cjs')),await p.locator('#p01').innerText({timeout:2000}).catch(()=>'' ).then(x=>x.slice(-650)),await p.locator('#p01 button:visible').evaluateAll(bs=>bs.map(x=>x.dataset.act).slice(-18)));process.exitCode=1}finally{await b.close()}})()

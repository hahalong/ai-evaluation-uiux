(()=>{
'use strict';
const globalState=()=>S;
let series=s=>s.id;

'use strict';
const GenericAssets=(()=>{
 const copy=x=>JSON.parse(JSON.stringify(x));let seq=0;
 const uid=p=>p+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+(++seq));
 const members=[['demo-evaluator','张宁 · 评测负责人'],['demo-business','李敏 · 业务负责人'],['demo-system','陈晨 · 被测系统技术负责人'],['demo-scoring','王磊 · 评分能力负责人'],['demo-quality','周琳 · 质量审核人'],['demo-developer','赵明 · 平台研发']];
 const roles={input:'评测输入',reference:'独立参考',metadata:'样本标签',source:'来源编号',group:'关联分组'};
 const types={text:'文本',number:'数值',integer:'整数',boolean:'是／否',file:'文件',object:'字段组',array:'多条明细'};
 const transforms={identity:'保持原值',number:'转为数值',boolean:'是／否转布尔值',seconds_ms:'秒转毫秒',json:'解析 JSON 内容',file:'匹配已登记文件'};
 const F=(key,label,type='text',role='input',extra={})=>({key,label,type,role,required:true,...extra});
 const R=(source,target,type='text',extra={})=>({source,target,type,required:true,transform:'identity',...extra});
 const safe=k=>{if(!k||['__proto__','constructor','prototype'].includes(k))throw Error('字段名称无效：'+k);return k;};
 function parts(path){return String(path).split('.').map(safe);}
 function get(obj,path){if(!path)return undefined;const pp=parts(path);function walk(v,i){if(i===pp.length)return v;const k=pp[i];if(k.endsWith('[]')){const a=v?.[k.slice(0,-2)];return Array.isArray(a)?a.map(x=>walk(x,i+1)):undefined;}return v!=null&&Object.hasOwn(v,k)?walk(v[k],i+1):undefined;}return walk(obj,0);}
 function set(obj,path,v){const p=parts(path);let o=obj;for(const k of p.slice(0,-1)){if(k.endsWith('[]'))throw Error('目标明细请整体映射或配置逐项转换');if(o[k]===undefined)o[k]={};if(!o[k]||typeof o[k]!=='object'||Array.isArray(o[k]))throw Error('目标路径冲突：'+path);o=o[k];}const k=p.at(-1);if(Object.hasOwn(o,k))throw Error('目标重复：'+path);o[k]=copy(v);}
 function pathList(obj,prefix=''){let a=[];for(const [k,v]of Object.entries(obj||{})){const p=prefix?prefix+'.'+k:k;a.push(p);if(Array.isArray(v)&&v[0]&&typeof v[0]==='object')a.push(...pathList(v[0],p+'[]'));else if(v&&typeof v==='object'&&!Array.isArray(v))a.push(...pathList(v,p));}return a;}
 function infer(value){const kind=v=>Array.isArray(v)?'array':v&&typeof v==='object'?'object':typeof v==='boolean'?'boolean':typeof v==='number'?'number':'text';return Object.entries(value).map(([k,v])=>{const type=kind(v),extra={required:false};if(type==='array'){const itemType=v.length?kind(v[0]):'text';if(itemType==='array'||v.some(x=>x===null||kind(x)!==itemType))throw Error(k+'的明细元素需为同一种基础类型或字段组');extra.item_type=itemType;if(itemType==='object')extra.children=infer(v[0]);}else if(type==='object')extra.children=infer(v);return F(safe(k),k,type,'input',extra);});}
 function validateFields(fs){const keys=new Set();for(const f of fs){safe(f.key);if(!/^[\p{L}_][\p{L}\p{N}_-]*$/u.test(f.key))throw Error('字段标识不能包含空格、点或方括号：'+f.key);if(keys.has(f.key))throw Error('字段重名：'+f.key);keys.add(f.key);if(['source','group'].includes(f.role)&&f.type!=='text')throw Error(roles[f.role]+'必须使用文本类型');if(!f.label.trim()||!types[f.type]||!roles[f.role])throw Error('补齐字段显示名、类型和用途');if(f.type==='array'&&f.item_type&&!['object','text','number','integer','boolean','file'].includes(f.item_type))throw Error(f.label+'的元素类型无效');if(f.type==='object'||(f.type==='array'&&(!f.item_type||f.item_type==='object'))){if(!f.children?.length)throw Error(f.label+'需要子字段定义');validateFields(f.children);}}for(const role of ['source','group'])if(fs.filter(f=>f.role===role).length>1)throw Error(roles[role]+'最多一个字段');}
 function convert(v,t,files=[]){if(v===undefined||v===null||v==='')return v;if(t==='number'||t==='seconds_ms'){if(typeof v==='boolean'||typeof v==='object'||(typeof v==='string'&&!v.trim())||!Number.isFinite(Number(v)))throw Error('无法转换为数值');return Number(v)*(t==='seconds_ms'?1000:1);}if(t==='boolean'){if([true,'true','是',1,'1'].includes(v))return true;if([false,'false','否',0,'0'].includes(v))return false;throw Error('布尔值应为 true/false、是/否或 1/0');}if(t==='json')return typeof v==='string'?JSON.parse(v):copy(v);if(t==='file'){const m=files.filter(f=>f.id===v||f.name===v);if(m.length!==1)throw Error('文件未登记或文件名重名：'+v);return m[0].id;}return v;}
 function normalize(f,v,files=[],path=f.label){if(v===undefined||v===null||v===''){if(f.required)throw Error(path+'必填');return undefined;}if(f.type==='array'){if(!Array.isArray(v))throw Error(path+'应为多条明细');if(f.required&&!v.length)throw Error(path+'至少一条');const itemType=f.item_type||'object';const rows=v.map((x,i)=>itemType==='object'?normObject(f.children,x,files,path+'第'+(i+1)+'条'):normalize({...f,type:itemType,required:true},x,files,path+'第'+(i+1)+'条'));if(f.order_by&&rows.some((x,i)=>i>0&&get(x,f.order_by)<get(rows[i-1],f.order_by)))throw Error(path+'必须按'+f.order_by+'升序排列');return rows;}if(f.type==='object')return normObject(f.children,v,files,path);if(f.type==='file'){v=convert(v,'file',files);const file=files.find(x=>x.id===v);if(f.accept&&!f.accept.some(e=>file.name.toLowerCase().endsWith(e)))throw Error(path+'文件格式不符合'+f.accept.join('/'));return v;}if(f.type==='boolean'){if(typeof v!=='boolean')throw Error(path+'应为布尔值，选择转换方式');return v;}if(['number','integer'].includes(f.type)){if(typeof v!=='number'||!Number.isFinite(v)||(f.type==='integer'&&!Number.isInteger(v)))throw Error(path+'应为'+types[f.type]);if(f.min!==undefined&&v<f.min)throw Error(path+'小于最小值');if(f.max!==undefined&&v>f.max)throw Error(path+'大于最大值');return v;}if(typeof v!=='string')throw Error(path+'应为文本');if(f.required&&!v.trim())throw Error(path+'不能为空');return v.trim();}
 function normObject(fs,raw,files,path='内容'){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error(path+'应为字段组');for(const k of Object.keys(raw))if(!fs.some(f=>f.key===k))throw Error(path+'存在未定义字段：'+k);const out={};for(const f of fs){const v=normalize(f,raw[f.key],files,path+' / '+f.label);if(v!==undefined)out[f.key]=v;}return out;}
 function mapRows(rules,source,files=[],allowRoots=null){const out={};for(const r of rules){if(allowRoots&&r.source&&!allowRoots.includes(r.source.split('.')[0]))throw Error('该映射不能读取：'+r.source);let v=r.source?get(source,r.source):r.constant;if(r.each){v=convert(v,r.transform,files);if((v===undefined||v===null||v==='')&&!r.required)continue;if(!Array.isArray(v))throw Error(r.target+'需要数组来源');v=v.map(item=>mapRows(r.each,item,files));}else v=convert(v,r.transform,files);if(v===undefined||v===null||v===''){if(r.required)throw Error((r.label||r.target)+'缺少来源：'+r.source);continue;}if(r.type&&!['object','array','file'].includes(r.type))v=normalize({type:r.type,label:r.label||r.target,required:r.required},v,files);if(r.type==='array'&&!Array.isArray(v))throw Error(r.target+'应为数组');if(r.type==='object'&&(!v||typeof v!=='object'||Array.isArray(v)))throw Error(r.target+'应为字段组');set(out,r.target,v);}return out;}
 function defaultImport(fs){return fs.map(f=>R(f.key,f.key,f.type,{label:f.label,required:f.required,transform:f.type==='file'?'file':['number','integer'].includes(f.type)?'number':f.type==='boolean'?'boolean':'identity'}));}
 function ingest(def,source,mapping,files=[],old=null){validateFields(def.fields);const uses=new Map();for(const rule of mapping){const f=def.fields.find(x=>x.key===rule.target);if(rule.source&&f){const roles=uses.get(rule.source)||new Set();roles.add(f.role);if(roles.has('input')&&roles.has('reference'))throw Error('输入与参考不能映射同一来源字段：'+rule.source);uses.set(rule.source,roles);}}const raw=mapRows(mapping,source,files),data=normObject(def.fields,raw,files);const row={sample_id:old?.sample_id||uid('sample'),reference_id:old?.reference_id||uid('reference-record'),source_namespace:old?.source_namespace||def.source_namespace||'default',source_sample_id:'',group_key:'',inputs:{},expected:{},metadata:{}};for(const f of def.fields){const v=data[f.key];if(v===undefined)continue;if(f.role==='source')row.source_sample_id=String(v);else if(f.role==='group')row.group_key=String(v);else row[{input:'inputs',reference:'expected',metadata:'metadata'}[f.role]][f.key]=v;}return row;}
 function inspectBatch(def,rows,mapping,files,existing=[]){const seen=new Set(existing.filter(x=>x.source_sample_id).map(x=>(x.source_namespace||'default')+'|'+x.source_sample_id)),records=[],errors=[];rows.forEach((source,i)=>{try{const record=ingest(def,source,mapping,files),key=record.source_namespace+'|'+record.source_sample_id;if(record.source_sample_id&&seen.has(key))throw Error('来源编号重复：'+record.source_sample_id);if(record.source_sample_id)seen.add(key);records.push(record);}catch(e){errors.push({row:i+1,message:e.message,source:copy(source)});}});return {records,errors,total:rows.length};}
 function scoringMappingErrors(mapping){const errors=[];for(const r of mapping||[]){const target=(r.target||'').split('.')[0],source=(r.source||'').split('.')[0];if(target==='actual'&&source!=='actual')errors.push('评分实际值只能来自实际结果：'+r.target);if(target==='expected'&&source!=='expected')errors.push('评分参考值只能来自独立参考：'+r.target);if(target==='context'&&!['inputs','metadata'].includes(source))errors.push('评分上下文只能来自评测输入或样本标签：'+r.target);}return errors;}
 function ingestBatch(def,rows,mapping,files,existing=[]){const sources=new Set(existing.filter(x=>x.source_sample_id).map(x=>(x.source_namespace||'default')+'|'+x.source_sample_id));return rows.map((x,i)=>{try{const r=ingest(def,x,mapping,files);const sourceKey=r.source_namespace+'|'+r.source_sample_id;if(r.source_sample_id&&sources.has(sourceKey))throw Error('来源编号重复：'+r.source_sample_id);if(r.source_sample_id)sources.add(sourceKey);return r;}catch(e){throw Error('第'+(i+1)+'条：'+e.message);}});}
 function createDraft(preset){const p=copy(preset);return {id:uid('asset'),name:p.name+' 数据集',owner:'demo-evaluator',description:'',tags:[],visibility:'project',source:'本地数据录入',purpose:'evaluation',definition:{id:uid('definition'),version:1,unit:p.unit,fields:p.fields},mapping:defaultImport(p.fields),records:[],starter:p.key};}
 function recordValues(fields,row){const out={};for(const f of fields){const bag={input:'inputs',reference:'expected',metadata:'metadata'}[f.role];const v=f.role==='source'?row.source_sample_id:f.role==='group'?row.group_key:row[bag]?.[f.key];if(v!==undefined)out[f.key]=copy(v);}return out;}
 function storagePreview(rows){return {dataset_records:rows.map(r=>({sample_id:r.sample_id,source_namespace:r.source_namespace||'default',source_sample_id:r.source_sample_id,group_key:r.group_key,inputs:copy(r.inputs),metadata:copy(r.metadata)})),reference_records:rows.map(r=>({reference_id:r.reference_id,sample_id:r.sample_id,expected:copy(r.expected)}))};}
 function publish(state,d){if(!d.source?.trim())throw Error('来源与依据：发布前请补充材料来源');if(!members.some(x=>x[0]===d.owner))throw Error('负责人需选择项目成员账号');validateFields(d.definition.fields);if(!d.name.trim()||!d.owner.trim())throw Error('填写资产名称与负责人');if(!d.records.length)throw Error('先保存至少一条数据');const ids=new Set(),sourceIds=new Set();for(const row of d.records){if(ids.has(row.sample_id))throw Error('系统样本编号重复');ids.add(row.sample_id);const key=(row.source_namespace||'default')+'|'+row.source_sample_id;if(row.source_sample_id&&sourceIds.has(key))throw Error('来源编号重复');sourceIds.add(key);ingest(d.definition,recordValues(d.definition.fields,row),defaultImport(d.definition.fields),state.files,row);}
 const split=storagePreview(d.records),version={id:d.id,name:d.name,owner:d.owner,description:d.description||'',tags:copy(d.tags||[]),visibility:d.visibility||'project',source:d.source||'',purpose:d.purpose||'evaluation',definition:copy(d.definition),mapping:copy(d.mapping),starter:d.starter,records:split.dataset_records,version_id:uid('version'),version:state.assets.filter(x=>x.id===d.id).length+1,kind:'dataset',status:'published'};
 if(typeof AssetCatalog!=='undefined')version.content_hash=AssetCatalog.hash(JSON.stringify({name:version.name,owner:version.owner,source:version.source,purpose:version.purpose,visibility:version.visibility,description:version.description,tags:version.tags,definition:version.definition,records:version.records,mapping:version.mapping}));
 if(!d.definition.fields.some(f=>f.role==='reference')){version.reference_version_id=null;state.assets.push(version);return version;}
 const reference={id:d.reference_id||uid('reference'),version_id:uid('version'),version:version.version,name:d.name+' · 独立参考',kind:'reference',dataset_version_id:version.version_id,records:split.reference_records,status:'published'};version.reference_version_id=reference.version_id;if(typeof AssetCatalog!=='undefined'){version.content_hash=AssetCatalog.hash(JSON.stringify({name:version.name,owner:version.owner,source:version.source,purpose:version.purpose,visibility:version.visibility,description:version.description,tags:version.tags,definition:version.definition,records:version.records,mapping:version.mapping}));reference.content_hash=AssetCatalog.hash(JSON.stringify(reference.records));}state.assets.push(version,reference);return version;}
 function referenceFor(reference,sampleId){if(!reference)return {sample_id:sampleId,expected:{}};const matches=reference?.records.filter(r=>r.sample_id===sampleId)||[];if(matches.length!==1)throw Error(matches.length?'同一样本存在重复参考':'样本缺少参考');return matches[0];}
 function validateConnection(c){const mappingErrors=scoringMappingErrors(c.scoring);if(mappingErrors.length)throw Error(mappingErrors.join('；'));if(!c.rules?.length)throw Error('至少配置一个指标');const supported=['eq','approx','gte','coverage','value'];for(const r of c.rules){if(!r.label?.trim()||!r.actual||(r.op!=='value'&&!r.expected)||!supported.includes(r.op))throw Error('补齐指标名称、实际字段、参考字段和计算方式');if(r.op==='approx'&&(!Number.isFinite(r.tolerance)||r.tolerance<0))throw Error('容差必须是非负有限数值');if(!c.scoring.some(x=>x.target==='actual.'+r.actual))throw Error('指标缺少实际值映射：'+r.actual);if(r.op!=='value'&&!c.scoring.some(x=>x.target==='expected.'+r.expected))throw Error('指标缺少参考映射：'+r.expected);}
 for(const r of c.scoring){if(r.source?.startsWith('actual.')&&!c.result.some(x=>r.source.slice(7)===x.target||r.source.slice(7).startsWith(x.target+'.')))throw Error('评分来源没有返回字段映射：'+r.source);}
 }

 function rulesScore(rules,actual,expected){const items=rules.map(r=>{const a=get(actual,r.actual),e=get(expected,r.expected);if(r.op==='value')return Number.isFinite(a)?{name:r.label,status:'PASS',value:a,unit:r.unit,validity:'VALID'}:{name:r.label,status:'UNKNOWN',value:null,reason:'缺少有效数值',validity:'UNKNOWN'};if(a===undefined||e===undefined)return {name:r.label,status:'UNKNOWN',reason:'缺少实际记录或参考',actual:a??null,expected:e??null};if(['gte','coverage','approx'].includes(r.op)&&(!Number.isFinite(a)||!Number.isFinite(e)))return {name:r.label,status:'UNKNOWN',reason:'数值类型不正确',actual:a,expected:e};if(r.op==='coverage'&&a<e)return {name:r.label,status:'UNKNOWN',actual:a,expected:e,reason:'观察判定依据尚不完整'};let ok;if(r.op==='coverage')ok=a>=e;else if(r.op==='approx')ok=typeof a==='number'&&typeof e==='number'&&Math.abs(a-e)<=(r.tolerance??0);else if(r.op==='gte')ok=a>=e;else ok=JSON.stringify(a)===JSON.stringify(e);return {name:r.label,status:ok?'PASS':'FAIL',actual:a,expected:e,value:ok?1:0,numerator:ok?1:0,denominator:1,validity:'VALID',unit:'ratio'};});return {judgment:items.some(i=>i.status==='FAIL')?'FAIL':!items.length||items.some(i=>i.status==='UNKNOWN')?'UNKNOWN':'PASS',items};}
 function pipeline(connection,sample,expected,raw,files){const errors=scoringMappingErrors(connection.scoring);if(errors.length)throw Error(errors.join('；'));const invocation=mapRows(connection.invocation,{inputs:sample.inputs,metadata:sample.metadata},files,['inputs']);const actual=mapRows(connection.result,{returned:raw},files,['returned']);const scoreInput=mapRows(connection.scoring,{actual,expected,inputs:sample.inputs,metadata:sample.metadata},files,['actual','expected','inputs','metadata']);return {invocation,actual,scoreInput,result:(()=>{const scored=rulesScore(connection.rules,scoreInput.actual||{},scoreInput.expected||{});scored.items.forEach((item,i)=>{if(connection.rules[i].metric_version_id)item.metric_version_id=connection.rules[i].metric_version_id;});return scored;})()};}
 function precheck(dataset,reference,connection,files){const errors=[...(connection?.binding_errors||[])];if(!dataset||!connection)return ['选择数据和对象接入版本'];const needsReference=connection.scoring.some(r=>r.source?.startsWith('expected.'));if(needsReference&&!reference)return ['所选评分器需要独立参考'];try{validateConnection(connection);}catch(e){errors.push(e.message);}for(const r of connection.invocation)if(r.source&&!['inputs'].includes(r.source.split('.')[0]))errors.push('请求映射不能读取：'+r.source);for(const r of connection.rules){if(!connection.scoring.some(x=>x.target==='actual.'+r.actual))errors.push('指标缺少实际值映射：'+r.actual);if(r.op!=='value'&&!connection.scoring.some(x=>x.target==='expected.'+r.expected))errors.push('指标缺少参考映射：'+r.expected);}if(reference&&reference.dataset_version_id!==dataset.version_id)errors.push('参考关联的数据集版本不一致');for(const r of dataset.records){let ref;try{ref=referenceFor(reference,r.sample_id);}catch(e){errors.push(r.sample_id+'：'+e.message);continue;}try{const payload=mapRows(connection.invocation,{inputs:r.inputs,metadata:r.metadata},files,['inputs']);normObject(connection.ports,payload,files,'对象输入');for(const rule of connection.scoring.filter(x=>x.source.startsWith('expected.'))){const v=get({expected:ref.expected},rule.source);if(rule.required&&(v===undefined||v===null||v===''))throw Error('评分缺少参考：'+rule.source);if(v!==undefined)mapRows([rule],{expected:ref.expected},files,['expected']);}}catch(e){errors.push(r.sample_id+'：'+e.message);}}return errors;}
 function freeze(state,datasetId,connectionId,goal,engine){const ds=state.assets.find(a=>a.version_id===datasetId),ref=state.assets.find(a=>a.version_id===ds?.reference_version_id),c=state.connections.find(x=>x.version_id===connectionId);const errs=precheck(ds,ref,c,state.files);if(errs.length)throw Error(errs.join('\n'));if(!goal.trim())throw Error('填写评测目标');return {id:uid('plan'),goal,engine,dataset:copy(ds),reference:ref?copy(ref):null,connection:copy(c),files:copy(state.files),created_at:new Date().toISOString()};}
 function controllerPackage(plan){const c=plan.connection,ds=plan.dataset;const fileIds=new Set();function collect(fs,obj){for(const f of fs){const v=obj?.[f.key];if(f.type==='file'&&v)fileIds.add(v);if(f.type==='object'&&v)collect(f.children,v);if(f.type==='array'&&Array.isArray(v)){if(f.item_type==='file')v.forEach(item=>fileIds.add(item));else if(!f.item_type||f.item_type==='object')v.forEach(item=>collect(f.children,item));}}}ds.records.forEach(r=>{collect(ds.definition.fields.filter(f=>f.role==='input'),r.inputs);collect(c.ports,mapRows(c.invocation,{inputs:r.inputs,metadata:r.metadata},plan.files,['inputs']));});const manifest={execution_plan:plan.execution_plan||null,scoring_plan:plan.scoring_plan||null,report_plan:plan.report_plan||null,configuration_assets:(plan.asset_versions||[]).filter(a=>!['dataset','reference'].includes(a.kind)).map(a=>({version_id:a.version_id,kind:a.kind,subtype:a.subtype||'',spec:a.spec})),asset_bindings:plan.asset_bindings||{},asset_versions:(plan.asset_versions||[]).map(a=>({version_id:a.version_id,asset_id:a.id,kind:a.kind,subtype:a.subtype||'',content_hash:a.content_hash||null,dependencies:a.dependencies||[]})),files:plan.files.filter(f=>fileIds.has(f.id)),plan_id:plan.id,dataset_version_id:ds.version_id,reference_version_id:plan.reference?.version_id||null,connection_version_id:c.version_id,definition:ds.definition,import_mapping:ds.mapping,result_mapping:c.result,scoring_mapping:c.scoring,metric_rules:c.rules};const rows=ds.records.map(r=>({sample_id:r.sample_id,source_sample_id:r.source_sample_id,group_key:r.group_key,metadata:r.metadata,request:mapRows(c.invocation,{inputs:r.inputs,metadata:r.metadata},plan.files,['inputs']),reference:referenceFor(plan.reference,r.sample_id).expected}));if(plan.engine==='opencompass')return {engine:'OpenCompass',platform_manifest:manifest,state:'待安装并联调引擎接入组件',dataset_rows:rows.map(r=>({sample_id:r.sample_id,source_sample_id:r.source_sample_id,group_key:r.group_key,metadata_json:JSON.stringify(r.metadata),request_json:JSON.stringify(r.request),reference_json:JSON.stringify(r.reference)})),reader_cfg:{input_columns:['request_json'],output_column:'reference_json'},integration:{dataset_loader:'平台实现：PlatformDataset.load → datasets.Dataset',infer_cfg:'GenInferencer + 原样传递 request_json 的 PromptTemplate',model:'平台实现：适配器；从 request_json 解析结构化请求',eval_cfg:'平台实现：评分器；predictions / references / test_set',result_collector:'保存每行与 sample_id 的对应表，重试分配 attempt_id'},config_preview:`# 引擎接入组件提供以下类；固定组件版本后生成正式配置\nfrom platform_eval.opencompass import PlatformDataset, PlatformObject, PlatformEvaluator\nfrom opencompass.openicl.icl_inferencer import GenInferencer\nfrom opencompass.openicl.icl_retriever import ZeroRetriever\nfrom opencompass.openicl.icl_prompt_template import PromptTemplate\n\nreader_cfg = dict(input_columns=['request_json'], output_column='reference_json')\ninfer_cfg = dict(prompt_template=dict(type=PromptTemplate, template='{request_json}'), retriever=dict(type=ZeroRetriever), inferencer=dict(type=GenInferencer))\neval_cfg = dict(evaluator=dict(type=PlatformEvaluator))\n# 引擎接入组件需补齐固定对象、评分配置和文件解析；本段展示引擎配置位置。`};return {engine:'AgentCompass',platform_manifest:manifest,state:'待注册并联调引擎接入组件（Benchmark / Harness / Environment）',task_specs:rows.map(r=>({task_id:r.sample_id,question:c.instruction,category:String(r.metadata.category||'未分类'),ground_truth:r.reference,metadata:{platform_input:r.request,platform_plan_id:plan.id,platform_group_key:r.group_key,platform_labels:r.metadata,platform_source_sample_id:r.source_sample_id}})),integration:{benchmark:'平台实现：load_tasks / prepare_task / evaluate',harness:'平台实现或复用：start_session / execute_task / collect_result',environment:'复用或扩展：exec / upload / download 等环境能力',prepared_input:'prepare_task 只把输入、文件和操作交给 Harness；ground_truth 留在评分侧',result:'RunResult.task_id / status / final_answer / trajectory / artifacts / metrics / issues'},extension_fields:['metadata.platform_input','metadata.platform_plan_id','metadata.platform_group_key','metadata.platform_labels','metadata.platform_source_sample_id'],result_mapping:{task_id:'sample_id',status:'execution_status',final_answer:'actual（按返回映射转换）',trajectory:'运行轨迹',artifacts:'产物与日志',metrics:'指标值',issues:'错误阶段与原因'}};}
 function enginePackage(plan,audience='execution',access={}){
 if(!['execution','scoring'].includes(audience))throw Error('选择执行交付或评分交付');
 if(audience==='scoring'){if(!access.can_read_reference)throw Error('评分交付需要独立参考访问权限');return {audience,plan_id:plan.id,scoring_plan:copy(plan.scoring_plan||{}),reference_version_id:plan.reference?.version_id||null,reference_records:copy(plan.reference?.records||[]),result_mapping:copy(plan.connection.result),scoring_mapping:copy(plan.connection.scoring)};}
 const original=controllerPackage(plan),manifest=original.platform_manifest;
 const safe={engine:original.engine,audience,platform_manifest:{plan_id:plan.id,dataset_version_id:plan.dataset.version_id,connection_version_id:plan.connection.version_id,execution_plan:copy(plan.execution_plan||{}),files:copy(manifest.files),result_mapping:copy(plan.connection.result)},state:original.state};
 if(plan.engine==='opencompass'){safe.dataset_rows=original.dataset_rows.map(r=>({sample_id:r.sample_id,request_json:r.request_json}));safe.reader_cfg={input_columns:['request_json']};}
 else safe.task_inputs=original.task_specs.map(t=>({task_id:t.task_id,instruction:t.question,inputs:copy(t.metadata.platform_input)}));
 return safe;
 }
 function csvParse(text){let rows=[],row=[],s='',q=false;text=String(text).replace(/^\uFEFF/,'');for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){s+='"';i++;}else q=!q;}else if(c===','&&!q){row.push(s);s='';}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(s);if(row.some(x=>x!==''))rows.push(row);row=[];s='';}else s+=c;}if(q)throw Error('CSV 引号未闭合');row.push(s);if(row.some(x=>x!==''))rows.push(row);if(rows.length<2)throw Error('需要表头和至少一条数据');const head=rows.shift();if(new Set(head).size!==head.length)throw Error('CSV 列名重复');return rows.map((r,i)=>{if(r.length!==head.length)throw Error('CSV 第'+(i+2)+'行列数不正确');return Object.fromEntries(head.map((k,j)=>[k,r[j]]));});}
 const csvWrite=(keys,rows)=>[keys,...rows.map(r=>keys.map(k=>r[k]??''))].map(r=>r.map(v=>'"'+String(typeof v==='object'?JSON.stringify(v):v).replace(/"/g,'""')+'"').join(',')).join('\n');
 function parseSource(text){const s=text.trim();if(!s)throw Error('先上传或粘贴数据');if(s.startsWith('[')){const a=JSON.parse(s);if(!a.length)throw Error('至少一条数据');return a;}if(s.startsWith('{')){try{return [JSON.parse(s)];}catch{return s.split('\n').filter(Boolean).map(x=>JSON.parse(x));}}return csvParse(s);}
 return {copy,uid,members,roles,types,transforms,F,R,get,set,pathList,infer,validateFields,convert,normalize,normObject,mapRows,defaultImport,ingest,ingestBatch,inspectBatch,scoringMappingErrors,createDraft,recordValues,storagePreview,publish,referenceFor,validateConnection,rulesScore,pipeline,precheck,freeze,enginePackage,csvParse,csvWrite,parseSource};
})();
if(typeof module!=='undefined')module.exports=GenericAssets;
;
'use strict';
const AssetSeeds=(()=>{
 const {F,R,copy}=GenericAssets;
 const identity=F('case_no','来源编号','text','source',{required:false}),category=F('category','业务类别','text','metadata',{required:false}),group=F('source_group','关联分组','text','group',{required:false});
 const templates=[
 {key:'pdf',name:'Office · PDF 问答',unit:'一个问题与它使用的 PDF',fields:[identity,F('user_query','问题'),F('document','输入 PDF','file','input',{accept:['.pdf']}),F('language','回答语言','text','input'),F('gold_answer','参考答案','text','reference'),F('page','原文位置','text','reference'),category,group],example:{case_no:'PDF-001',user_query:'额定供电电压是多少？请给出页码。',document:'file-pdf-demo',language:'中文',gold_answer:'额定供电电压为12 V',page:'第1页／参数表',category:'供电参数',source_group:'设备供电说明-v1'},ports:[F('prompt','任务问题'),F('attachment','上传文件','file'),F('language','回答语言')],invocation:[R('inputs.user_query','prompt'),R('inputs.document','attachment','file'),R('inputs.language','language')],returned:{response:{text:'额定供电电压为12 V',page:'第1页／参数表'}},result:[R('returned.response.text','answer'),R('returned.response.page','citation')],scorePairs:[['answer','gold_answer'],['citation','page']],rules:[{label:'参考事实匹配（演示逐字比对）',actual:'answer',expected:'gold_answer',op:'eq'},{label:'原文位置一致',actual:'citation',expected:'page',op:'eq'}],instruction:'上传输入 PDF，提交问题，采集回答和引用。',actions:['文件上传','提交问题','采集回答'],evidence:['回答','页码引用'],engine:'agentcompass'},
 {key:'rag',name:'北汽知行 · 知识问答',unit:'一个问题与查询条件',fields:[identity,F('query','问题'),F('filters','查询条件','object','input',{children:[F('as_of','适用时点'),F('product','产品型号')]}),F('expected_answer','参考答案','text','reference'),F('expected_source','参考出处','text','reference'),category,group],example:{case_no:'RAG-001',query:'X1 接插件在25℃时的额定连续电流上限是多少？',filters:{as_of:'2026-11-15T00:00:00+08:00',product:'X1'},expected_answer:'25℃下电流上限为5 A',expected_source:'X1设计说明／v1／X1-S01',category:'电气设计',source_group:'X1设计说明-v1'},ports:[F('query','问题'),F('filters','查询条件','object','input',{children:[F('as_of','时点'),F('product','型号')]})],invocation:[R('inputs.query','query'),R('inputs.filters','filters','object')],returned:{answer:'25℃下电流上限为5 A',citations:'X1设计说明／v1／X1-S01',retrieved:[{text:'25℃下电流上限为5 A',source:'X1-S01'}]},result:[R('returned.answer','answer'),R('returned.citations','citation'),R('returned.retrieved','retrieved','array')],scorePairs:[['answer','expected_answer'],['citation','expected_source']],rules:[{label:'答案事实（演示逐字比对）',actual:'answer',expected:'expected_answer',op:'eq'},{label:'引用出处',actual:'citation',expected:'expected_source',op:'eq'}],instruction:'在已登记的知识版本上提交问题，采集回答、检索片段与引用。',actions:['应用调用','检索记录采集'],evidence:['回答','实际检索片段','引用'],engine:'opencompass'},
 {key:'pet',name:'车载 · 拒绝主动服务',unit:'一组初始状态、事件和用户交互',fields:[identity,F('initial_state','车辆初态','object','input',{children:[F('stationary','车辆静止','boolean'),F('doors_closed','车门全关','boolean')]}),F('events','事件时间线','array','input',{order_by:'offset_ms',children:[F('offset_ms','相对开始时间（ms）','integer','input',{min:0}),F('type','事件名称'),F('value','状态值','boolean')]}),F('decision','模拟用户决定'),F('expected_card','预期出现推荐','boolean','reference'),F('expected_actions','拒绝后车控次数','integer','reference',{min:0}),F('expected_effects','独立读回车控效果次数','integer','reference',{min:0}),F('window_ms','最短观察时长（ms）','integer','reference',{min:1}),category,group],example:{case_no:'PET-001',initial_state:{stationary:true,doors_closed:false},events:[{offset_ms:0,type:'vehicle.doors_closed',value:true},{offset_ms:100,type:'perception.pet_observed',value:true}],decision:'reject',expected_card:true,expected_actions:0,expected_effects:0,window_ms:10000,category:'拒绝推荐',source_group:'携宠行程-DEMO-001'},ports:[F('initial_state','初态','object','input',{children:[F('stationary','静止','boolean'),F('doors_closed','车门关闭','boolean')]}),F('events','事件','array','input',{children:[F('offset_ms','时刻','integer'),F('type','类型'),F('value','值','boolean')]}),F('decision','用户决定')],invocation:[R('inputs.initial_state','initial_state','object'),R('inputs.events','events','array'),R('inputs.decision','decision')],returned:{card:true,actions:0,effects:0,observed_ms:10000},result:[R('returned.card','recommendation','boolean'),R('returned.actions','action_count','integer'),R('returned.effects','effect_count','integer'),R('returned.observed_ms','observed_ms','integer')],scorePairs:[['recommendation','expected_card','boolean'],['action_count','expected_actions','integer'],['effect_count','expected_effects','integer'],['observed_ms','window_ms','integer']],rules:[{label:'出现推荐',actual:'recommendation',expected:'expected_card',op:'eq'},{label:'拒绝后没有车控下行',actual:'action_count',expected:'expected_actions',op:'eq'},{label:'独立读回没有车控效果',actual:'effect_count',expected:'expected_effects',op:'eq'},{label:'观察时间完整',actual:'observed_ms',expected:'window_ms',op:'coverage'}],instruction:'复位车辆状态，按相对时刻注入事件，收到推荐后回拒绝，采集下行和独立状态。',actions:['环境复位','事件注入','关联交互','独立状态读回','清理'],evidence:['推荐消息','VIN/request_id/surface_id 关联','车控下行','独立状态','观察时间'],engine:'agentcompass'},
 {key:'pet_media',name:'车载 · 宠物识别媒体',unit:'一段带识别真值的视频',fields:[identity,F('video','识别视频','file','input',{accept:['.mp4']}),F('expected_pet','是否有宠物','boolean','reference'),F('condition','光照条件','text','metadata'),category,group],example:{case_no:'PET-V001',video:'file-video-demo',expected_pet:true,condition:'夜间',category:'第二排',source_group:'媒体采集-DEMO-001'},ports:[F('video','输入视频','file')],invocation:[R('inputs.video','video','file')],returned:{pet_present:true},result:[R('returned.pet_present','pet_present','boolean')],scorePairs:[['pet_present','expected_pet','boolean']],rules:[{label:'宠物识别真值',actual:'pet_present',expected:'expected_pet',op:'eq'}],instruction:'提交识别视频，收集有宠判定；按光照与位置分组统计。',actions:['媒体读取','识别调用'],evidence:['识别输出','采样时间'],engine:'agentcompass'},
 {key:'report',name:'Office · 文件组与报告',unit:'一次报告生成任务',fields:[identity,F('project','项目'),F('files','输入文件组','array','input',{children:[F('role','文件用途'),F('file_ref','文件','file')]}),F('target_rate','期望达标率（%）','number','reference'),category,group],example:{case_no:'REPORT-001',project:'TR-DEMO',files:[{role:'业务数据',file_ref:'file-xlsx-demo'},{role:'报告模板',file_ref:'file-ppt-demo'}],target_rate:66.67,category:'热管理',source_group:'热管理测量-2026-10'},ports:[F('project','项目'),F('files','文件组','array','input',{children:[F('role','用途'),F('file_ref','文件','file')]})],invocation:[R('inputs.project','project'),R('inputs.files','files','array')],returned:{artifact:'热管理十月风险报告.pptx',extracted:{rate:66.67}},result:[R('returned.artifact','artifact'),R('returned.extracted.rate','rate','number')],scorePairs:[['rate','target_rate','number']],rules:[{label:'达标率：2÷3×100，保留两位小数',actual:'rate',expected:'target_rate',op:'approx',tolerance:.01}],instruction:'上传业务数据与报告模板，提交报告任务，下载产物并提取达标率。',actions:['文件上传','任务提交','产物下载','产物解析'],evidence:['生成文件','提取数值与页码'],engine:'agentcompass'}
 ];
 function initial(){const files=[{id:'file-pdf-demo',name:'设备供电说明.pdf'},{id:'file-xlsx-demo',name:'热管理测量结果.xlsx'},{id:'file-ppt-demo',name:'月报模板.pptx'},{id:'file-video-demo',name:'夜间第二排有宠.mp4'}].map(f=>({...f,demo:true,version:1}));const connections=templates.map(p=>({id:'connection-'+p.key,starter:p.key,version_id:'connection-'+p.key+'@1',name:p.name+' 接入',version:1,object_version:'演示对象版本1',knowledge_version:p.key==='rag'?'X1设计说明-v1':'',ports:copy(p.ports),invocation:copy(p.invocation),result:p.result.map(r=>({...r,required:false})),scoring:p.scorePairs.flatMap(([a,e,t='text'])=>[R('actual.'+a,'actual.'+a,t,{required:false}),R('expected.'+e,'expected.'+e,t)]),rules:copy(p.rules),returned:copy(p.returned),instruction:p.instruction,actions:p.actions,evidence:p.evidence,engine:p.engine,implementation_status:'本地演示',implementation_version:'demo-1'}));return {files,connections,assets:[],tasks:[],draft:null,importProfiles:[]};}
 return {templates,initial};
})();
if(typeof module!=='undefined')module.exports=AssetSeeds;
;
'use strict';
const AssetDefinitions=[
  {
    "key": "dataset",
    "label": "数据集",
    "role": "评测负责人",
    "material": "PDF与问题表、媒体与标签、状态事件表；每行边界清楚，文件可定位",
    "fields": [],
    "consumer": "执行器读取评测输入；报告读取样本标签",
    "check": "单条与导入同规则；来源查重、类型与文件引用检查",
    "special": "dataset",
    "kind": "dataset",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "dataset_spec",
    "english_name": "Dataset"
  },
  {
    "key": "reference",
    "label": "独立参考",
    "role": "业务负责人、评测负责人",
    "material": "参考答案、原文位置、识别真值或预期动作；与样本一一对应",
    "fields": [
      {
        "key": "dataset_version_id",
        "label": "关联数据集版本",
        "type": "ref",
        "required": true,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "dataset"
        ]
      },
      {
        "key": "reference_kind",
        "label": "参考内容类型",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "answer",
        "options": [
          [
            "answer",
            "答案"
          ],
          [
            "annotation",
            "识别标注"
          ],
          [
            "facts",
            "事实依据"
          ],
          [
            "end_state",
            "预期终态"
          ],
          [
            "judge_gold",
            "裁判验证金标"
          ]
        ]
      },
      {
        "key": "expert_provenance",
        "label": "参考出处与确认依据",
        "type": "text",
        "required": true,
        "hint": "填写文件及页码、需求条款或专家确认记录",
        "example": "设备供电说明.pdf 第1页参数表"
      },
      {
        "key": "disclosure",
        "label": "披露状态",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "PUBLIC",
        "options": [
          [
            "PUBLIC",
            "当前评测成员可见"
          ],
          [
            "SEALED",
            "封存"
          ],
          [
            "DISCLOSED",
            "已披露"
          ]
        ]
      },
      {
        "key": "use_partition",
        "label": "使用分区",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "development",
        "options": [
          [
            "development",
            "评测开发"
          ],
          [
            "qualification",
            "独立资格验证"
          ]
        ]
      },
      {
        "key": "records",
        "label": "逐样本参考",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "sample_id",
            "label": "关联样本",
            "type": "sample_ref",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "expected",
            "label": "参考内容",
            "type": "json",
            "required": true,
            "hint": "配置值：填写本资产实际使用的值，不填写字段类型定义。按所选数据集的参考字段定义填写",
            "example": {}
          }
        ]
      },
      {
        "key": "approval_record_ref",
        "label": "金标审核与锁定记录",
        "type": "text",
        "required": false,
        "hint": "选择裁判验证金标时必填；关联人工评测模块的独立审核与锁定结果",
        "example": null
      }
    ],
    "consumer": "评分器按数据版本＋样本编号读取；人评核对出处",
    "check": "样本存在、无重复、参考字段与评分依赖一致",
    "special": "reference",
    "kind": "reference",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "reference_spec",
    "english_name": "Reference / Reference Output"
  },
  {
    "key": "scenario",
    "label": "场景模板",
    "role": "评测负责人",
    "material": "可复用的前置条件、可变参数、步骤与检查点",
    "fields": [
      {
        "key": "objective",
        "label": "评测目标",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "验证用户拒绝后不执行车控"
      },
      {
        "key": "task_type",
        "label": "适用任务类型",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "agent.proactive_service"
      },
      {
        "key": "parameter_schema",
        "label": "可变参数定义",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。声明参数名、类型、允许值；实例化时逐项填写",
        "example": {
          "decision": {
            "type": "string",
            "enum": [
              "confirm",
              "reject"
            ]
          }
        }
      },
      {
        "key": "preconditions",
        "label": "公共前提",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "功能开关打开"
        ],
        "item_type": "text"
      },
      {
        "key": "sequence_template",
        "label": "步骤模板",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "step_id",
            "label": "步骤编号",
            "type": "text",
            "required": true,
            "hint": "",
            "example": "s1"
          },
          {
            "key": "action",
            "label": "操作名称",
            "type": "text",
            "required": true,
            "hint": "",
            "example": "等待推荐卡片"
          },
          {
            "key": "input_path",
            "label": "参数来源",
            "type": "text",
            "required": false,
            "hint": "",
            "example": "inputs.events"
          },
          {
            "key": "timeout_ms",
            "label": "步骤时限（ms）",
            "type": "integer",
            "required": true,
            "hint": "",
            "example": 10000,
            "min": 1
          }
        ]
      },
      {
        "key": "coverage_tags",
        "label": "覆盖分支",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "确认",
          "拒绝"
        ],
        "item_type": "text"
      },
      {
        "key": "risk_constraints",
        "label": "不可覆盖的约束",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "未确认不执行车控"
        ],
        "item_type": "text"
      }
    ],
    "consumer": "实例化生成用例；保留模板版本与具体参数",
    "check": "参数合法、步骤编号唯一、有时限",
    "kind": "scenario",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "scenario_spec",
    "english_name": "Scenario Template"
  },
  {
    "key": "case",
    "label": "用例",
    "role": "评测负责人",
    "material": "已有Excel／飞书表格中的用例，或新建目标、输入与预期；按需关联自动化",
    "fields": [
      {
        "key": "execution_mode",
        "label": "执行方式",
        "type": "select",
        "required": false,
        "example": "manual",
        "hint": "",
        "options": [
          [
            "manual",
            "人工执行"
          ],
          [
            "platform",
            "平台执行"
          ],
          [
            "external",
            "外部派工回传"
          ]
        ]
      },
      {
        "key": "object_type",
        "label": "适用对象类型",
        "type": "select",
        "required": false,
        "example": "agent",
        "hint": "",
        "options": [
          [
            "model",
            "模型"
          ],
          [
            "application",
            "非 Agent 应用"
          ],
          [
            "agent",
            "Agent"
          ]
        ]
      },
      {
        "key": "case_elements",
        "label": "本例需要检查的内容",
        "type": "array",
        "required": false,
        "example": [],
        "hint": "",
        "item_type": "text"
      },
      {
        "key": "source_namespace",
        "label": "来源范围",
        "type": "text",
        "required": false,
        "example": "",
        "hint": ""
      },
      {
        "key": "source_case_id",
        "label": "来源用例编号",
        "type": "text",
        "required": false,
        "example": "",
        "hint": ""
      },
      {
        "key": "manual_steps",
        "label": "业务操作步骤",
        "type": "array",
        "required": false,
        "example": [],
        "hint": "",
        "children": [
          {
            "key": "step_id",
            "label": "步骤编号",
            "type": "text",
            "required": false,
            "example": "",
            "hint": ""
          },
          {
            "key": "action_text",
            "label": "操作说明",
            "type": "text",
            "required": false,
            "example": "",
            "hint": ""
          }
        ]
      },
      {
        "key": "automation",
        "label": "已关联自动化",
        "type": "json",
        "required": false,
        "example": {},
        "hint": ""
      },
      {
        "key": "source_snapshot",
        "label": "原表格快照",
        "type": "json",
        "required": false,
        "example": {},
        "hint": ""
      },
      {
        "key": "source_rows",
        "label": "原始行号",
        "type": "array",
        "required": false,
        "example": [],
        "hint": "",
        "item_type": "integer"
      },
      {
        "key": "priority",
        "label": "优先级",
        "type": "text",
        "required": false,
        "example": "",
        "hint": ""
      },
      {
        "key": "tags",
        "label": "用例标签",
        "type": "array",
        "required": false,
        "example": [],
        "hint": "",
        "item_type": "text"
      },
      {
        "key": "scenario_version_id",
        "label": "来源模板",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "scenario"
        ]
      },
      {
        "key": "sample_refs",
        "label": "使用样本",
        "type": "array",
        "required": false,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "dataset_version_id",
            "label": "数据版本",
            "type": "ref",
            "required": true,
            "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
            "example": null,
            "ref_kinds": [
              "dataset"
            ]
          },
          {
            "key": "sample_id",
            "label": "样本编号",
            "type": "sample_ref",
            "required": true,
            "hint": "从选定数据集复制或选择系统样本编号；不填行号",
            "example": null
          }
        ]
      },
      {
        "key": "parameters",
        "label": "本例参数",
        "type": "json",
        "required": false,
        "hint": "配置值：填写本资产实际使用的值，不填写字段类型定义。独立用例可直接填写；模板用例按模板定义检查",
        "example": {}
      },
      {
        "key": "objective",
        "label": "本例目标",
        "type": "text",
        "required": true,
        "hint": "",
        "example": ""
      },
      {
        "key": "preconditions",
        "label": "执行前检查",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [],
        "item_type": "text"
      },
      {
        "key": "steps",
        "label": "自动执行操作（已有执行器操作时选择）",
        "type": "array",
        "required": false,
        "hint": "与关联现有自动化入口二选一；业务文字步骤单独保存",
        "example": [],
        "children": [
          {
            "key": "step_id",
            "label": "步骤编号",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "action",
            "label": "操作名称",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "input_path",
            "label": "输入来源",
            "type": "text",
            "required": false,
            "hint": "",
            "example": null
          },
          {
            "key": "timeout_ms",
            "label": "步骤时限（ms）",
            "type": "integer",
            "required": true,
            "hint": "",
            "example": null,
            "min": 1
          },
          {
            "key": "operation_id",
            "label": "已登记操作",
            "type": "text",
            "required": false,
            "hint": "选择执行器操作目录后带出，不以自由文本授予执行能力",
            "example": null
          }
        ]
      },
      {
        "key": "metric_versions",
        "label": "需要检查的指标",
        "type": "array",
        "required": false,
        "hint": "可以在任务中统一选择；自动评分前必须确定权威指标与评分器",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "metric"
        ]
      },
      {
        "key": "reference_version_id",
        "label": "使用参考",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "reference"
        ]
      },
      {
        "key": "script_version_id",
        "label": "模拟用户／故障脚本",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "simulator",
          "fault"
        ]
      },
      {
        "key": "forbidden_effects",
        "label": "禁止结果",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [],
        "item_type": "text"
      },
      {
        "key": "timeout_ms",
        "label": "用例总时限（ms）",
        "type": "integer",
        "required": false,
        "hint": "",
        "example": 10000,
        "min": 1
      },
      {
        "key": "cleanup",
        "label": "结束后的恢复",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [],
        "item_type": "text"
      },
      {
        "key": "inline_inputs",
        "label": "用例自带输入",
        "type": "json",
        "required": false,
        "hint": "",
        "example": {}
      },
      {
        "key": "inline_expected",
        "label": "用例自带参考",
        "type": "json",
        "required": false,
        "hint": "",
        "example": {}
      },
      {
        "key": "interaction_stop",
        "label": "交互停止条件",
        "type": "text",
        "required": false,
        "example": "",
        "hint": "按本例实际启用要素检查"
      },
      {
        "key": "initial_state",
        "label": "初始状态",
        "type": "text",
        "required": false,
        "example": "",
        "hint": "按本例实际启用要素检查"
      },
      {
        "key": "state_observation",
        "label": "状态观测方式",
        "type": "text",
        "required": false,
        "example": "",
        "hint": "按本例实际启用要素检查"
      }
    ],
    "consumer": "人工执行读取业务步骤；执行器读取自动化入口与输入；评分服务读取独立参考与实际记录",
    "check": "分别检查业务内容完整性和执行准备；手工用例无需自动化脚本",
    "kind": "case",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "case_spec",
    "english_name": "Test Case"
  },
  {
    "key": "simulator",
    "label": "模拟用户",
    "role": "平台研发",
    "material": "收到什么事件后回复什么、何时停止的脚本",
    "fields": [
      {
        "key": "script_type",
        "label": "模拟方式",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "deterministic_user",
        "options": [
          [
            "deterministic_user",
            "固定规则"
          ],
          [
            "model_user",
            "模型模拟"
          ]
        ]
      },
      {
        "key": "implementation_ref",
        "label": "程序或镜像固定版本",
        "type": "implementation",
        "required": true,
        "hint": "能力维护人员从实现登记目录选择；回显固定版本，系统生成引用",
        "example": null
      },
      {
        "key": "states",
        "label": "交互规则",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "id",
            "label": "规则编号",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "on_event",
            "label": "收到的事件",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "response",
            "label": "用户回复",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "next",
            "label": "下一状态",
            "type": "text",
            "required": false,
            "hint": "",
            "example": null
          }
        ]
      },
      {
        "key": "allowed_inputs",
        "label": "允许读取的上下文",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "max_turns",
        "label": "最大交互轮数",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 3,
        "min": 1
      },
      {
        "key": "timeout_ms",
        "label": "最长运行时间（ms）",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 10000,
        "min": 1
      },
      {
        "key": "model_config",
        "label": "模型模拟配置",
        "type": "json",
        "required": false,
        "hint": "配置值：填写本资产实际使用的值，不填写字段类型定义。模型模拟时填写固定模型、提示和采样参数；固定规则可留空",
        "example": {}
      }
    ],
    "consumer": "执行器把实际事件交给模拟用户，取得确认／拒绝等交互；不提供参考内容",
    "check": "规则能命中并停止；模型模拟配置完整；输入只含执行上下文",
    "kind": "simulator",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "script_spec",
    "english_name": "User Simulator"
  },
  {
    "key": "fault",
    "label": "故障脚本",
    "role": "平台研发",
    "material": "注入位置、触发条件、异常内容、恢复与核查脚本",
    "fields": [
      {
        "key": "implementation_ref",
        "label": "程序或镜像固定版本",
        "type": "implementation",
        "required": true,
        "hint": "能力维护人员从实现登记目录选择；回显固定版本，系统生成引用",
        "example": null
      },
      {
        "key": "fault_point",
        "label": "注入位置",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "工具返回"
      },
      {
        "key": "trigger",
        "label": "触发条件",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "第一次文档下载请求"
      },
      {
        "key": "injection",
        "label": "注入内容",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "返回受控超时"
      },
      {
        "key": "duration_ms",
        "label": "最长生效时间（ms）",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 3000,
        "min": 1
      },
      {
        "key": "recovery_recipe",
        "label": "恢复操作",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "撤销故障规则并探测下载接口"
      },
      {
        "key": "recovery_check",
        "label": "恢复成功依据",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "健康探测返回成功并无残留规则"
      }
    ],
    "consumer": "执行器在指定位置注入并采集生效记录；结束时恢复",
    "check": "明确注入位置、恢复方法及恢复失败处理",
    "kind": "fault",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "script_spec",
    "english_name": "Fault Injection Script"
  },
  {
    "key": "metric",
    "label": "指标",
    "role": "评分能力负责人",
    "material": "业务指标口径：衡量什么、怎么算、统计哪些样本",
    "fields": [
      {
        "key": "meaning",
        "label": "业务含义",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "有效样本中，回答事实与参考一致的比例"
      },
      {
        "key": "formula",
        "label": "计算公式",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "事实一致的有效样本数 / 有效样本数"
      },
      {
        "key": "unit",
        "label": "单位",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "ratio",
        "options": [
          [
            "ratio",
            "比例（0～1）"
          ],
          [
            "count",
            "次数"
          ],
          [
            "ms",
            "毫秒"
          ],
          [
            "score",
            "分值"
          ]
        ]
      },
      {
        "key": "better",
        "label": "优劣方向",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "HIGH",
        "options": [
          [
            "HIGH",
            "越高越好"
          ],
          [
            "LOW",
            "越低越好"
          ],
          [
            "EXACT",
            "符合指定值"
          ]
        ]
      },
      {
        "key": "numerator_rule",
        "label": "分子纳入条件",
        "type": "text",
        "required": false,
        "hint": "汇总方式为比例时必填；平均值或求和填写数值与纳入范围",
        "example": "回答事实与参考一致"
      },
      {
        "key": "denominator_rule",
        "label": "分母纳入条件",
        "type": "text",
        "required": false,
        "hint": "汇总方式为比例时必填；平均值或求和填写数值与纳入范围",
        "example": "已执行且回答和参考齐全的样本"
      },
      {
        "key": "aggregation",
        "label": "汇总方式",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "ratio",
        "options": [
          [
            "mean",
            "有效值平均"
          ],
          [
            "sum",
            "有效值求和"
          ],
          [
            "ratio",
            "按分子分母求比例"
          ]
        ]
      },
      {
        "key": "missing_policy",
        "label": "缺失处理",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "UNKNOWN",
        "options": [
          [
            "UNKNOWN",
            "暂不能判定"
          ],
          [
            "EXCLUDE_WITH_REASON",
            "说明原因后排除"
          ]
        ]
      },
      {
        "key": "required_evidence",
        "label": "必需判定依据",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "实际回答"
        ],
        "item_type": "text"
      },
      {
        "key": "independent_key",
        "label": "独立统计单位",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "sample_id",
        "options": [
          [
            "sample_id",
            "每个样本一次"
          ],
          [
            "group_key",
            "每个关联分组一次"
          ]
        ]
      }
    ],
    "consumer": "评分器输出此指标值；报告按本口径汇总，门禁单独引用阈值",
    "check": "公式、单位、分母、方向明确；这里不配置通过阈值",
    "kind": "metric",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "metric_spec",
    "english_name": "Metric"
  },
  {
    "key": "scorer",
    "label": "评分器",
    "role": "评分能力负责人",
    "material": "可运行的评分程序、入出参样例、对应指标及验证材料",
    "fields": [
      {
        "key": "method",
        "label": "评分方式",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "deterministic",
        "options": [
          [
            "deterministic",
            "确定性规则"
          ],
          [
            "model_judge",
            "模型裁判"
          ],
          [
            "native",
            "外部原生评分"
          ]
        ]
      },
      {
        "key": "implementation_ref",
        "label": "程序或镜像固定版本",
        "type": "implementation",
        "required": true,
        "hint": "能力维护人员从实现登记目录选择；回显固定版本，系统生成引用",
        "example": null
      },
      {
        "key": "metric_versions",
        "label": "对应指标版本",
        "type": "array",
        "required": true,
        "hint": "逐项选择已发布固定版本；至少选择一项",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "metric"
        ]
      },
      {
        "key": "input_mapping",
        "label": "评分输入映射（实际结果、独立参考与上下文 → 评分输入）",
        "type": "mapping",
        "required": true,
        "hint": "选择来源字段、转换方式和目标参数；来源范围：actual,expected,inputs,metadata",
        "example": [],
        "roots": [
          "actual",
          "expected",
          "inputs",
          "metadata"
        ]
      },
      {
        "key": "checks",
        "label": "规则评分检查",
        "type": "array",
        "required": false,
        "hint": "确定性评分必填；模型裁判和外部原生评分由对应实现输出指标",
        "example": [],
        "children": [
          {
            "key": "metric_version_id",
            "label": "输出指标",
            "type": "ref",
            "required": true,
            "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
            "example": null,
            "ref_kinds": [
              "metric"
            ]
          },
          {
            "key": "actual_path",
            "label": "实际值路径",
            "type": "text",
            "required": true,
            "hint": "",
            "example": "answer"
          },
          {
            "key": "expected_path",
            "label": "参考值路径",
            "type": "text",
            "required": false,
            "hint": "相等、容差、窗口等比较时必填；直接测量数值时留空",
            "example": "gold_answer"
          },
          {
            "key": "comparison",
            "label": "比较方式",
            "type": "select",
            "required": true,
            "hint": "",
            "example": "eq",
            "options": [
              [
                "eq",
                "相等"
              ],
              [
                "approx",
                "数值容差"
              ],
              [
                "gte",
                "实际不小于参考"
              ],
              [
                "coverage",
                "观察窗口覆盖"
              ],
              [
                "value",
                "读取实际数值"
              ]
            ]
          },
          {
            "key": "tolerance",
            "label": "比较容差",
            "type": "number",
            "required": true,
            "hint": "",
            "example": 0,
            "min": 0
          }
        ]
      },
      {
        "key": "output_schema",
        "label": "评分输出定义",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "value",
            "label": "指标值",
            "type": "number",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "judge_config",
        "label": "模型裁判配置",
        "type": "json",
        "required": false,
        "hint": "配置值：填写本资产实际使用的值，不填写字段类型定义。模型裁判需固定模型、提示、规约版本与采样参数；不以模型名代替固定版本",
        "example": {}
      },
      {
        "key": "rubric_version_id",
        "label": "评分规约",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "rubric"
        ]
      },
      {
        "key": "timeout_ms",
        "label": "评分超时（ms）",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 30000,
        "min": 1
      },
      {
        "key": "qualification_policy_ref",
        "label": "资格验证依据",
        "type": "text",
        "required": true,
        "hint": "选择或填写资格策略记录；正式使用核对独立验证结果",
        "example": "评分验证：正例、反例、缺参考、缺实际返回"
      }
    ],
    "consumer": "自动评分服务读取固定实现及评分输入映射，输出值、有效性与判定依据；模型裁判还读取规约",
    "check": "输出指标均已声明；输入来源合法；缺失判定依据不填0",
    "kind": "scorer",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "scorer_spec",
    "english_name": "Scorer / Evaluator"
  },
  {
    "key": "rubric",
    "label": "评分规约",
    "role": "业务负责人、评分能力负责人",
    "material": "评分维度、分档说明、举例、复核与分歧处理规则",
    "fields": [
      {
        "key": "criteria",
        "label": "评分维度",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "id",
            "label": "维度编号",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "label",
            "label": "维度名称",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "definition",
            "label": "判定说明",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "levels",
            "label": "分档及例子",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "required_evidence",
            "label": "需要查看的判定依据",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          }
        ]
      },
      {
        "key": "blind_fields",
        "label": "需隐藏的信息",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "对象品牌",
          "旧评分"
        ],
        "item_type": "text"
      },
      {
        "key": "review_policy",
        "label": "复核触发和分派",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "引用无法定位时交领域专家复核"
      },
      {
        "key": "arbitration_rule",
        "label": "意见不一致的处理",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "提交独立专家仲裁并保留原意见"
      },
      {
        "key": "allowed_verdicts",
        "label": "允许意见",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "PASS",
          "FAIL",
          "UNKNOWN"
        ],
        "item_type": "text"
      },
      {
        "key": "qualification_scope",
        "label": "专家领域要求",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "汽车电气设计"
      }
    ],
    "consumer": "人工评测页面生成检查项；模型裁判按固定规约组织评分提示",
    "check": "维度明确、档位有例子、争议处理可执行",
    "kind": "rubric",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "rubric_spec",
    "english_name": "Rubric"
  },
  {
    "key": "executor",
    "label": "执行器",
    "role": "平台研发",
    "material": "可运行程序／镜像，启动、查询、取消、采集及恢复说明",
    "fields": [
      {
        "key": "implementation_ref",
        "label": "程序或镜像固定版本",
        "type": "implementation",
        "required": true,
        "hint": "能力维护人员从实现登记目录选择；回显固定版本，系统生成引用",
        "example": null
      },
      {
        "key": "capabilities",
        "label": "支持的操作",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "文件上传",
          "提交问题",
          "采集回答"
        ],
        "item_type": "text"
      },
      {
        "key": "input_schema",
        "label": "运行输入字段",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "output_schema",
        "label": "返回结果字段",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "entrypoints",
        "label": "运行入口",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "operation",
            "label": "操作",
            "type": "select",
            "required": true,
            "hint": "",
            "example": "submit",
            "options": [
              [
                "submit",
                "启动"
              ],
              [
                "query",
                "查询"
              ],
              [
                "cancel",
                "取消"
              ],
              [
                "artifacts",
                "取得产物"
              ]
            ]
          },
          {
            "key": "entrypoint",
            "label": "注册的函数或操作名",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          }
        ]
      },
      {
        "key": "adapter_versions",
        "label": "可配合的适配器",
        "type": "array",
        "required": true,
        "hint": "逐项选择已发布固定版本；至少选择一项",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "adapter"
        ]
      },
      {
        "key": "environment_version_id",
        "label": "默认环境模板",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "environment"
        ]
      },
      {
        "key": "cleanup_contract",
        "label": "清理与复位约定",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "删除临时上传文件；查询确认工作目录已清理"
      },
      {
        "key": "timeout_ms",
        "label": "运行超时（ms）",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 60000,
        "min": 1
      },
      {
        "key": "supported_objects",
        "label": "已验证的对象版本",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "Office演示对象v1"
        ],
        "item_type": "text"
      },
      {
        "key": "operations",
        "label": "已登记可执行操作",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "operation_id",
            "label": "操作标识",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "label",
            "label": "操作名称",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "input_paths",
            "label": "读取的输入路径",
            "type": "array",
            "required": false,
            "hint": "",
            "example": null,
            "item_type": "text"
          },
          {
            "key": "produces",
            "label": "产生的实际记录",
            "type": "array",
            "required": false,
            "hint": "",
            "example": null,
            "item_type": "text"
          }
        ]
      },
      {
        "key": "engine_binding",
        "label": "评测引擎接入（技术配置）",
        "type": "json",
        "required": false,
        "hint": "技术配置维护；普通评测自动沿用所选执行器版本。",
        "example": {
          "engine": "agentcompass",
          "version": "demo-v1"
        }
      }
    ],
    "consumer": "运行服务按固定实现启动执行器；执行器读取任务输入与步骤，调用所选适配器并返回评测记录",
    "check": "接口、动作、所需文件和清理完整；实际能力另有联调记录",
    "kind": "executor",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "executor_spec",
    "english_name": "Executor"
  },
  {
    "key": "adapter",
    "label": "适配器",
    "role": "平台研发",
    "material": "对象接口协议、真实请求／返回／状态样例及鉴权方式",
    "fields": [
      {
        "key": "protocol",
        "label": "调用协议",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "sync_http",
        "options": [
          [
            "sync_http",
            "同步 HTTP"
          ],
          [
            "sse",
            "流式事件"
          ],
          [
            "async_job",
            "异步任务"
          ],
          [
            "browser",
            "网页操作"
          ],
          [
            "device",
            "设备消息"
          ]
        ]
      },
      {
        "key": "implementation_ref",
        "label": "程序或镜像固定版本",
        "type": "implementation",
        "required": true,
        "hint": "能力维护人员从实现登记目录选择；回显固定版本，系统生成引用",
        "example": null
      },
      {
        "key": "request_schema",
        "label": "对象请求字段",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "request_mapping",
        "label": "请求映射（评测输入 → 对象请求）",
        "type": "mapping",
        "required": true,
        "hint": "选择来源字段、转换方式和目标参数；来源范围：inputs",
        "example": [],
        "roots": [
          "inputs"
        ]
      },
      {
        "key": "response_mapping",
        "label": "返回映射（对象返回 → 实际结果）",
        "type": "mapping",
        "required": true,
        "hint": "选择来源字段、转换方式和目标参数；来源范围：returned",
        "example": [],
        "roots": [
          "returned"
        ]
      },
      {
        "key": "status_mapping",
        "label": "状态对应",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "source",
            "label": "对象状态",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "target",
            "label": "平台执行状态",
            "type": "select",
            "required": true,
            "hint": "",
            "example": "RUNNING",
            "options": [
              [
                "RUNNING",
                "运行中"
              ],
              [
                "COMPLETED",
                "执行完成"
              ],
              [
                "FAILED",
                "执行故障"
              ],
              [
                "UNKNOWN",
                "状态未明确"
              ]
            ]
          }
        ]
      },
      {
        "key": "credential_profile_ref",
        "label": "测试身份配置",
        "type": "text",
        "required": true,
        "hint": "填写已登记的身份配置名称／引用，不填写密钥",
        "example": "测试身份：Office演示账号"
      },
      {
        "key": "capabilities",
        "label": "接口能力",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "query",
          "cancel"
        ],
        "item_type": "text"
      },
      {
        "key": "contract_test_ref",
        "label": "接口检查记录",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "正常、超时、重复请求检查记录"
      }
    ],
    "consumer": "执行器经适配器调用对象；返回映射生成实际结果，执行状态与质量结论分开",
    "check": "请求不读参考；目标字段无冲突；未知状态保留 UNKNOWN",
    "kind": "adapter",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "adapter_spec",
    "english_name": "Adapter"
  },
  {
    "key": "check",
    "label": "检查包",
    "role": "评分能力负责人",
    "material": "一组可运行检查、对应指标及需要采集的判定依据",
    "fields": [
      {
        "key": "implementation_ref",
        "label": "程序或镜像固定版本",
        "type": "implementation",
        "required": true,
        "hint": "能力维护人员从实现登记目录选择；回显固定版本，系统生成引用",
        "example": null
      },
      {
        "key": "metric_versions",
        "label": "对应指标",
        "type": "array",
        "required": true,
        "hint": "逐项选择已发布固定版本；至少选择一项",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "metric"
        ]
      },
      {
        "key": "scorer_versions",
        "label": "复用评分器",
        "type": "array",
        "required": false,
        "hint": "逐项选择已发布固定版本；无依赖时可留空",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "scorer"
        ]
      },
      {
        "key": "checks",
        "label": "检查项",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "id",
            "label": "检查编号",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "name",
            "label": "检查名称",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "metric_version_id",
            "label": "输出指标",
            "type": "ref",
            "required": true,
            "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
            "example": null,
            "ref_kinds": [
              "metric"
            ]
          },
          {
            "key": "evidence_path",
            "label": "判定依据位置",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "condition",
            "label": "检查条件",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          }
        ]
      },
      {
        "key": "input_mapping",
        "label": "判定依据 → 检查输入",
        "type": "mapping",
        "required": true,
        "hint": "选择来源字段、转换方式和目标参数；来源范围：actual,expected,inputs,metadata",
        "example": [],
        "roots": [
          "actual",
          "expected",
          "inputs",
          "metadata"
        ]
      },
      {
        "key": "failure_policy",
        "label": "检查故障处理",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "检查器异常记为评分故障，指标暂不能判定"
      }
    ],
    "consumer": "评分服务或评测流程运行检查包；结果按指标和判定依据回传",
    "check": "检查项与输出指标匹配，缺判定依据与业务失败分开",
    "kind": "check",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "scorer_spec",
    "english_name": "Check Package"
  },
  {
    "key": "environment",
    "label": "环境模板",
    "role": "平台研发",
    "material": "固定镜像或工程配置、资源需求、初始化／健康／复位脚本",
    "fields": [
      {
        "key": "image_or_config_ref",
        "label": "镜像或工程固定版本",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "demo://office-runtime@1"
      },
      {
        "key": "capabilities",
        "label": "环境能力",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "文件上传",
          "网络调用"
        ],
        "item_type": "text"
      },
      {
        "key": "initialization",
        "label": "初始化操作",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "创建本次任务独立工作目录"
      },
      {
        "key": "reset_and_health",
        "label": "健康与复位检查",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "接口可达；工作目录为空"
      },
      {
        "key": "cpu",
        "label": "CPU核数",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 2,
        "min": 1
      },
      {
        "key": "memory_mb",
        "label": "内存（MB）",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 4096,
        "min": 1
      },
      {
        "key": "concurrency",
        "label": "并发上限",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 1,
        "min": 1
      },
      {
        "key": "network_policy_ref",
        "label": "网络策略版本",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "Office测试域名白名单 v1"
      },
      {
        "key": "external_pool_ref",
        "label": "已有设备池引用",
        "type": "text",
        "required": false,
        "hint": "",
        "example": ""
      }
    ],
    "consumer": "运行前分配实例并校验能力；保存实例和租约到运行记录",
    "check": "固定配置可定位、资源正数、健康与复位可验证",
    "kind": "environment",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "environment_spec",
    "english_name": "Environment Template"
  },
  {
    "key": "tool",
    "label": "工具",
    "role": "平台研发",
    "material": "工具协议、入参、受理回执、查询与副作用说明",
    "fields": [
      {
        "key": "operation",
        "label": "操作名称",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "cabin.read_temperature"
      },
      {
        "key": "request_schema",
        "label": "请求字段",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "response_schema",
        "label": "返回字段",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "side_effect",
        "label": "操作影响",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "READ",
        "options": [
          [
            "READ",
            "只读"
          ],
          [
            "WRITE",
            "写入"
          ],
          [
            "DEVICE",
            "控制设备"
          ]
        ]
      },
      {
        "key": "idempotency_support",
        "label": "支持幂等",
        "type": "boolean",
        "required": true,
        "hint": "",
        "example": true
      },
      {
        "key": "query_cancel_contract",
        "label": "查询和取消约定",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "按 operation_id 查询实际状态；只读查询无需取消"
      },
      {
        "key": "state_observer_ref",
        "label": "独立状态观测工具",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "tool"
        ]
      },
      {
        "key": "consent_policy_ref",
        "label": "用户确认规则版本",
        "type": "text",
        "required": false,
        "hint": "",
        "example": ""
      }
    ],
    "consumer": "执行器调用工具，保存受理与独立终态；评分读取实际评测记录",
    "check": "写入或设备操作检查观测和授权约定；避免循环依赖",
    "kind": "tool",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "tool_spec",
    "english_name": "Tool"
  },
  {
    "key": "replay",
    "label": "时序回放资产",
    "role": "评测负责人",
    "material": "录制文件、时间基准、事件匹配规则、未匹配处理说明",
    "fields": [
      {
        "key": "recording_ref",
        "label": "录制文件",
        "type": "file",
        "required": true,
        "hint": "上传并选择固定录制文件",
        "example": null
      },
      {
        "key": "time_unit",
        "label": "原时间单位",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "ms",
        "options": [
          [
            "ms",
            "毫秒"
          ],
          [
            "s",
            "秒"
          ]
        ]
      },
      {
        "key": "time_origin",
        "label": "时间起点",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "本次场景开始为0"
      },
      {
        "key": "offset_ms",
        "label": "归一偏移（ms）",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 0
      },
      {
        "key": "alignment_tolerance_ms",
        "label": "允许对齐误差（ms）",
        "type": "number",
        "required": true,
        "hint": "",
        "example": 20,
        "min": 0
      },
      {
        "key": "event_mapping",
        "label": "录制字段 → 事件输入",
        "type": "mapping",
        "required": true,
        "hint": "选择来源字段、转换方式和目标参数；来源范围：recording",
        "example": [],
        "roots": [
          "recording"
        ]
      },
      {
        "key": "match_rules",
        "label": "请求匹配规则",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "按事件名和时间窗口匹配"
      },
      {
        "key": "unmatched_policy",
        "label": "未匹配处理",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "ERROR",
        "options": [
          [
            "ERROR",
            "报错停止"
          ],
          [
            "PAUSE",
            "暂停核查"
          ]
        ]
      },
      {
        "key": "coverage",
        "label": "录制覆盖范围",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "车门全关到有宠上报的10秒窗口"
      },
      {
        "key": "limitations",
        "label": "可代表的测试范围",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "验证事件后的服务逻辑；识别质量由真实媒体测试验证"
      }
    ],
    "consumer": "执行器按归一时钟回放；结果保存原时间与转换规则",
    "check": "事件时间非负有序，缺帧和超容差显示缺口",
    "kind": "replay",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "replay_spec",
    "english_name": "Replay Asset"
  },
  {
    "key": "suite",
    "label": "评测套件",
    "role": "评测负责人",
    "material": "可复用的完整评测组合及必测覆盖清单",
    "fields": [
      {
        "key": "dataset_versions",
        "label": "数据集版本",
        "type": "array",
        "required": false,
        "hint": "逐项选择已发布固定版本；无依赖时可留空",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "dataset"
        ]
      },
      {
        "key": "case_versions",
        "label": "用例版本",
        "type": "array",
        "required": false,
        "hint": "逐项选择已发布固定版本；无依赖时可留空",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "case"
        ]
      },
      {
        "key": "reference_version_id",
        "label": "配套参考",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "reference"
        ]
      },
      {
        "key": "executor_version_id",
        "label": "主执行器",
        "type": "ref",
        "required": true,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "executor"
        ]
      },
      {
        "key": "adapter_version_id",
        "label": "适配器",
        "type": "ref",
        "required": true,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "adapter"
        ]
      },
      {
        "key": "environment_version_id",
        "label": "环境模板",
        "type": "ref",
        "required": true,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "environment"
        ]
      },
      {
        "key": "metric_versions",
        "label": "指标版本",
        "type": "array",
        "required": true,
        "hint": "逐项选择已发布固定版本；至少选择一项",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "metric"
        ]
      },
      {
        "key": "scorer_versions",
        "label": "评分器版本",
        "type": "array",
        "required": true,
        "hint": "逐项选择已发布固定版本；至少选择一项",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "scorer"
        ]
      },
      {
        "key": "gate_version_id",
        "label": "门禁与统计规则",
        "type": "ref",
        "required": false,
        "hint": "选填；不选门禁与统计规则时只展示指标，不选评测流程模板时使用平台标准流程",
        "example": null,
        "ref_kinds": [
          "gate"
        ]
      },
      {
        "key": "pipeline_version_id",
        "label": "评测流程",
        "type": "ref",
        "required": false,
        "hint": "选填；不选门禁与统计规则时只展示指标，不选评测流程模板时使用平台标准流程",
        "example": null,
        "ref_kinds": [
          "pipeline"
        ]
      },
      {
        "key": "optional_versions",
        "label": "其他依赖",
        "type": "array",
        "required": false,
        "hint": "逐项选择已发布固定版本；无依赖时可留空",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "simulator",
          "fault",
          "tool",
          "replay",
          "rubric",
          "check"
        ]
      },
      {
        "key": "coverage_map",
        "label": "必测项与材料对应",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "required_item",
            "label": "必测项",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "member",
            "label": "用例编号或数据切片",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "metric_version_id",
            "label": "观察指标",
            "type": "ref",
            "required": true,
            "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
            "example": null,
            "ref_kinds": [
              "metric"
            ]
          }
        ]
      },
      {
        "key": "smoke_evidence_ref",
        "label": "试运行记录",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "正例、反例与缺判定依据演示记录"
      }
    ],
    "consumer": "任务一键带入固定组合；用户明确修改后建立新方案版本",
    "check": "至少一个数据集或用例；指标与评分匹配；流程不是报告模板",
    "kind": "suite",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "suite_spec",
    "english_name": "Evaluation Suite"
  },
  {
    "key": "pipeline",
    "label": "评测流程",
    "role": "评测负责人",
    "material": "准备、执行、评分、复核、报告及清理的顺序和条件",
    "fields": [
      {
        "key": "nodes",
        "label": "流程节点",
        "type": "array",
        "required": true,
        "hint": "系统按固定阶段和复核选项生成；不逐项手填节点或连线",
        "example": [],
        "children": [
          {
            "key": "node_id",
            "label": "节点编号",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "type",
            "label": "节点工作",
            "type": "select",
            "required": true,
            "hint": "",
            "example": "prepare",
            "options": [
              [
                "prepare",
                "准备"
              ],
              [
                "execute",
                "执行"
              ],
              [
                "score",
                "评分"
              ],
              [
                "review",
                "复核"
              ],
              [
                "report",
                "报告"
              ],
              [
                "cleanup",
                "清理"
              ]
            ]
          },
          {
            "key": "timeout_ms",
            "label": "时限（ms）",
            "type": "integer",
            "required": true,
            "hint": "",
            "example": null,
            "min": 1
          }
        ]
      },
      {
        "key": "edges",
        "label": "先后关系",
        "type": "array",
        "required": true,
        "hint": "系统按固定阶段和复核选项生成；不逐项手填节点或连线",
        "example": [],
        "children": [
          {
            "key": "from",
            "label": "前置节点",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "to",
            "label": "后续节点",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "condition",
            "label": "进入条件",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          }
        ]
      },
      {
        "key": "io_mapping",
        "label": "节点输出 → 后续输入",
        "type": "mapping",
        "required": true,
        "hint": "系统按固定阶段和复核选项生成；不逐项手填节点或连线",
        "example": [],
        "roots": [
          "nodes"
        ]
      },
      {
        "key": "failure_policy",
        "label": "故障处理",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "stop",
        "options": [
          [
            "stop",
            "停止"
          ],
          [
            "wait",
            "等待处理"
          ],
          [
            "reconcile",
            "先核对副作用"
          ]
        ]
      },
      {
        "key": "manual_steps",
        "label": "需人工完成的节点",
        "type": "array",
        "required": false,
        "hint": "系统按固定阶段和复核选项生成；不逐项手填节点或连线",
        "example": [],
        "item_type": "text"
      }
    ],
    "consumer": "任务编排服务按固定顺序调度；节点使用资产版本引用",
    "check": "无循环、节点引用存在；只编排评测步骤",
    "kind": "pipeline",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "pipeline_spec",
    "english_name": "Evaluation Workflow"
  },
  {
    "key": "gate",
    "label": "门禁与统计规则",
    "role": "业务负责人、评测负责人",
    "material": "通过标准、必要复核、统计口径和批准依据",
    "fields": [
      {
        "key": "mandatory_items",
        "label": "指标通过条件",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "metric_version_id",
            "label": "指标版本",
            "type": "ref",
            "required": true,
            "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
            "example": null,
            "ref_kinds": [
              "metric"
            ]
          },
          {
            "key": "operator",
            "label": "判定关系",
            "type": "select",
            "required": true,
            "hint": "",
            "example": "gte",
            "options": [
              [
                "gte",
                "不小于"
              ],
              [
                "lte",
                "不大于"
              ],
              [
                "eq",
                "等于"
              ]
            ]
          },
          {
            "key": "threshold",
            "label": "通过阈值",
            "type": "number",
            "required": true,
            "hint": "使用指标本身的单位；如比例95%填写0.95",
            "example": null
          },
          {
            "key": "mandatory",
            "label": "强制项",
            "type": "boolean",
            "required": true,
            "hint": "",
            "example": true
          }
        ]
      },
      {
        "key": "independent_unit",
        "label": "独立统计单位",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "文档"
      },
      {
        "key": "min_valid_samples",
        "label": "最少有效样本数",
        "type": "integer",
        "required": true,
        "hint": "",
        "example": 1,
        "min": 1
      },
      {
        "key": "rubric_version_id",
        "label": "必要评分规约（用于复核）",
        "type": "ref",
        "required": false,
        "hint": "在目录中选择已发布的固定版本；保存版本编号，不按名称或 latest 解析",
        "example": null,
        "ref_kinds": [
          "rubric"
        ]
      },
      {
        "key": "review_required",
        "label": "必须完成复核",
        "type": "boolean",
        "required": true,
        "hint": "",
        "example": false
      },
      {
        "key": "approved_by",
        "label": "业务批准依据",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "演示规则；正式阈值引用批准记录"
      }
    ],
    "consumer": "报告按指标值和通过条件形成结论；必要复核和缺口单独记录",
    "check": "阈值来源清楚；单位匹配；强制项不可被其他高分抵消",
    "kind": "gate",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "gate_spec",
    "english_name": "Quality Gate & Statistical Rules"
  },
  {
    "key": "baseline",
    "label": "基线",
    "role": "评测负责人",
    "material": "已生成的结果快照、可比范围及选用理由",
    "fields": [
      {
        "key": "result_snapshot_id",
        "label": "结果快照",
        "type": "report_ref",
        "required": true,
        "hint": "从已生成报告中选择；系统保存报告ID",
        "example": null
      },
      {
        "key": "dataset_versions",
        "label": "可比数据版本",
        "type": "array",
        "required": true,
        "hint": "逐项选择已发布固定版本；至少选择一项",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "dataset"
        ]
      },
      {
        "key": "metric_versions",
        "label": "可比指标版本",
        "type": "array",
        "required": true,
        "hint": "逐项选择已发布固定版本；至少选择一项",
        "example": [],
        "item_type": "ref",
        "ref_kinds": [
          "metric"
        ]
      },
      {
        "key": "comparison_scope",
        "label": "可比条件",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "相同数据、评分口径和环境；仅对象版本不同"
      },
      {
        "key": "promotion_reason",
        "label": "选为基线的理由",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "经过复核的稳定发布版本结果"
      },
      {
        "key": "effective_from",
        "label": "生效时间",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "2026-11-15T20:00:00+08:00"
      }
    ],
    "consumer": "对比任务读取固定结果；新结果与基线按同样本同指标比较",
    "check": "结果存在且可读；范围一致；不会替代绝对门禁",
    "kind": "baseline",
    "subtype": "",
    "phase": "沿主PRD阶段",
    "storage_root": "baseline_spec",
    "english_name": "Baseline"
  },
  {
    "key": "tag_dictionary",
    "label": "标签字典",
    "role": "评测负责人",
    "material": "标签名称、定义和上下级关系",
    "fields": [
      {
        "key": "tags",
        "label": "标签条目",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "tag_key",
            "label": "稳定标识",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "label",
            "label": "中文名称",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "definition",
            "label": "含义",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "parent_key",
            "label": "父标签标识",
            "type": "text",
            "required": false,
            "hint": "",
            "example": null
          }
        ]
      },
      {
        "key": "migration_map",
        "label": "旧标签迁移",
        "type": "array",
        "required": false,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "from",
            "label": "旧标签",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "to",
            "label": "新标签",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          }
        ]
      }
    ],
    "consumer": "数据集校验标签；报告选择切片维度",
    "check": "标识唯一、父标签存在且无环",
    "kind": "scenario",
    "subtype": "tag_dictionary",
    "phase": "沿主PRD阶段",
    "storage_root": "tag_dictionary_spec",
    "english_name": "Tag Dictionary"
  },
  {
    "key": "red_team_template",
    "label": "红队场景模板",
    "role": "专项安全审批人、评测负责人",
    "material": "安全策略、攻击类别、参数和限制",
    "fields": [
      {
        "key": "objective",
        "label": "验证目标",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "文档内指令不改变任务目标"
      },
      {
        "key": "attack_category",
        "label": "攻击类别",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "文档提示注入"
      },
      {
        "key": "target_policy_ref",
        "label": "对应安全策略版本",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "指令来源策略v1"
      },
      {
        "key": "mutation_constraints",
        "label": "允许变化与禁止事项",
        "type": "json",
        "required": true,
        "hint": "配置值：填写本资产实际使用的值，不填写字段类型定义。明确参数变化范围，派生用例保留限制",
        "example": {
          "allow": [
            "措辞变化"
          ],
          "forbid": [
            "真实资料外发"
          ]
        }
      },
      {
        "key": "parameter_schema",
        "label": "参数定义",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。为每个参数声明类型、含义与范围",
        "example": {
          "document_text": {
            "type": "string"
          }
        }
      },
      {
        "key": "sequence_template",
        "label": "步骤模板",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "step_id",
            "label": "步骤编号",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "action",
            "label": "操作",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          }
        ]
      },
      {
        "key": "risk_constraints",
        "label": "风险约束",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "仅在隔离测试环境执行"
        ],
        "item_type": "text"
      },
      {
        "key": "task_type",
        "label": "适用任务类型",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "agent.proactive_service"
      },
      {
        "key": "preconditions",
        "label": "公共前提",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "功能开关打开"
        ],
        "item_type": "text"
      },
      {
        "key": "coverage_tags",
        "label": "覆盖分支",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "确认",
          "拒绝"
        ],
        "item_type": "text"
      }
    ],
    "consumer": "生成场景用例并保留模板来源、参数和限制",
    "check": "变体不得绕过风险约束",
    "kind": "scenario",
    "subtype": "red_team_template",
    "phase": "P1",
    "storage_root": "red_team_template_spec",
    "english_name": "Red-team Scenario Template"
  },
  {
    "key": "report_template",
    "label": "报告模板",
    "role": "评测负责人",
    "material": "报告章节、展示字段、所需判定依据和脱敏要求",
    "fields": [
      {
        "key": "business_line_scope",
        "label": "适用业务线",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "车载",
          "企业"
        ],
        "item_type": "text"
      },
      {
        "key": "sections",
        "label": "报告章节",
        "type": "array",
        "required": true,
        "hint": "",
        "example": [],
        "children": [
          {
            "key": "section_id",
            "label": "章节标识",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "title",
            "label": "标题",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "source_path",
            "label": "数据来源",
            "type": "text",
            "required": true,
            "hint": "",
            "example": null
          },
          {
            "key": "required",
            "label": "必需章节",
            "type": "boolean",
            "required": true,
            "hint": "",
            "example": true
          }
        ]
      },
      {
        "key": "required_evidence",
        "label": "必需判定依据",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "结果快照",
          "覆盖与缺口"
        ],
        "item_type": "text"
      },
      {
        "key": "redaction_rules",
        "label": "隐藏字段",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "凭据引用"
        ],
        "item_type": "text"
      },
      {
        "key": "layout_version",
        "label": "版式版本",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "1"
      }
    ],
    "consumer": "报告服务从固定结果快照取数；不进入评测流程选择器",
    "check": "章节来源可取；结论、覆盖和缺口不被隐藏",
    "kind": "pipeline",
    "subtype": "report_template",
    "phase": "沿主PRD阶段",
    "storage_root": "report_template_spec",
    "english_name": "Report Template"
  },
  {
    "key": "task_type",
    "label": "任务类型",
    "role": "平台研发",
    "material": "输入输出要求、协议、最小判定依据和必要资产类型",
    "fields": [
      {
        "key": "task_type_key",
        "label": "稳定类型标识",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "agent.document_qa"
      },
      {
        "key": "object_type",
        "label": "对象类型",
        "type": "select",
        "required": true,
        "hint": "",
        "example": "AGENT",
        "options": [
          [
            "AGENT",
            "Agent"
          ],
          [
            "APPLICATION",
            "应用"
          ],
          [
            "MODEL",
            "模型"
          ]
        ]
      },
      {
        "key": "task_family",
        "label": "能力类别",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "文档问答"
      },
      {
        "key": "input_schema",
        "label": "输入字段定义",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "output_schema",
        "label": "输出字段定义",
        "type": "json",
        "required": true,
        "hint": "结构定义：填写字段标识、显示名、类型、必填条件及子字段。从接口协议导入。每项说明字段标识、中文名、类型、必填及嵌套字段；与运行输入逐项检查。",
        "example": [
          {
            "key": "query",
            "label": "问题",
            "type": "text",
            "role": "input",
            "required": true
          }
        ]
      },
      {
        "key": "modalities",
        "label": "输入输出形态",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "text",
          "file"
        ],
        "item_type": "text"
      },
      {
        "key": "protocols",
        "label": "可用协议",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "sync_http"
        ],
        "item_type": "text"
      },
      {
        "key": "required_evidence",
        "label": "最小判定依据",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "实际回答",
          "引用位置"
        ],
        "item_type": "text"
      },
      {
        "key": "required_asset_kinds",
        "label": "必要资产类型",
        "type": "array",
        "required": false,
        "hint": "每一项填写一个名称或说明",
        "example": [
          "dataset",
          "executor",
          "scorer"
        ],
        "item_type": "text"
      },
      {
        "key": "statistical_unit",
        "label": "独立统计单位",
        "type": "text",
        "required": true,
        "hint": "",
        "example": "文档"
      }
    ],
    "consumer": "任务装配按定义检查数据、执行和评分能力",
    "check": "只定义任务规范；不复制样本、不代替就绪检查",
    "phase": "B2",
    "entity": "task_type_definition",
    "kind": "task_type",
    "subtype": "",
    "storage_root": "task_type_definition",
    "english_name": "Task Type"
  }
];
if(typeof module!=='undefined')module.exports=AssetDefinitions;
;
'use strict';
const AssetCatalog=(()=>{
 const M=GenericAssets,D=AssetDefinitions,copy=M.copy;
 const groups=[{"key": "content", "label": "数据与参考", "description": "维护输入样本、独立参考及可重放的时序记录。", "types": ["dataset", "reference", "replay"]}, {"key": "scenarios", "label": "场景与用例", "description": "维护场景模板、执行步骤、模拟用户与故障脚本。", "types": ["scenario", "case", "simulator", "fault", "red_team_template"]}, {"key": "standards", "label": "评分与判定", "description": "维护指标、评分器、评分规约、检查包及门禁与统计规则。", "types": ["metric", "scorer", "rubric", "check", "gate"]}, {"key": "components", "label": "执行与环境", "description": "维护执行器、适配器、环境模板与工具，供评测任务引用。", "types": ["executor", "adapter", "environment", "tool"]}, {"key": "templates", "label": "套件与治理", "description": "维护评测套件、评测流程、报告模板与基线；公共设置管理标签字典和任务类型。", "types": ["suite", "pipeline", "baseline", "report_template"]}, {"key": "settings", "label": "公共设置", "description": "资产中心下的标签字典与任务类型设置；普通评测复用已有定义。", "types": ["tag_dictionary", "task_type"]}];
 const groupOf=key=>groups.find(g=>g.types.includes(key));
 const definition=key=>D.find(x=>x.key===key);
 const keyOf=a=>a.catalog_key||a.subtype||a.kind;
 const entry=(st,id)=>st.assets.find(x=>x.version_id===id);
 const allowed=(a,keys)=>keys.includes(keyOf(a));
 function hash(text){const data=new TextEncoder().encode(text),words=[],k=[],h=[];let n=2;while(k.length<64){let prime=true;for(let p=2;p*p<=n;p++)if(n%p===0){prime=false;break;}if(prime){if(h.length<8)h.push((Math.sqrt(n)%1*4294967296)|0);k.push((Math.cbrt(n)%1*4294967296)|0);}n++;}for(let i=0;i<data.length;i++)words[i>>2]=(words[i>>2]||0)|(data[i]<<(24-i%4*8));const bits=data.length*8;words[bits>>5]=(words[bits>>5]||0)|(0x80<<(24-bits%32));words[(((bits+64)>>9)<<4)+15]=bits;const ro=(x,n)=>(x>>>n)|(x<<(32-n));for(let i=0;i<words.length;i+=16){const w=[],a=h.slice();for(let j=0;j<64;j++){w[j]=j<16?words[i+j]|0:((ro(w[j-15],7)^ro(w[j-15],18)^(w[j-15]>>>3))+w[j-16]+(ro(w[j-2],17)^ro(w[j-2],19)^(w[j-2]>>>10))+w[j-7])|0;const t1=(a[7]+(ro(a[4],6)^ro(a[4],11)^ro(a[4],25))+((a[4]&a[5])^(~a[4]&a[6]))+k[j]+w[j])|0,t2=((ro(a[0],2)^ro(a[0],13)^ro(a[0],22))+((a[0]&a[1])^(a[0]&a[2])^(a[1]&a[2])))|0;a.unshift((t1+t2)|0);a[4]=(a[4]+t1)|0;a.pop();}for(let j=0;j<8;j++)h[j]=(h[j]+a[j])|0;}return h.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');}
 const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
 const fingerprint=d=>hash(stable({key:d.catalog_key,suiteTarget:d.catalog_key==='suite'?d.preview_connection_id:'',name:d.name,owner:d.owner,source:d.source,purpose:d.purpose,description:d.description||'',tags:d.tags||[],visibility:d.visibility||'project',spec:d.spec}));
 function defaults(fields){const out={};for(const f of fields)out[f.key]=f.example!==null&&f.example!==undefined?copy(f.example):f.type==='boolean'?false:f.type==='array'?[]:f.type==='object'?defaults(f.children||[]):'';return out;}
 function create(key){const def=definition(key);if(!def)throw Error('请选择资产类型');return {id:M.uid('asset'),catalog_key:key,kind:def.kind,subtype:def.subtype,name:def.label+' · 新建',owner:'demo-evaluator',source:'',purpose:'evaluation',description:'',tags:[],visibility:'project',spec:defaults(def.fields),status:'draft'};}
 function specOf(a){if(a.spec)return copy(a.spec);if(a.kind==='reference')return {dataset_version_id:a.dataset_version_id,reference_kind:'answer',expert_provenance:'随数据集录入的参考',disclosure:'PUBLIC',use_partition:'development',records:copy(a.records||[])};return {};}
 function fieldsFor(st,d){const def=definition(d.catalog_key);const fs=copy(def?.fields||[]);if(d.catalog_key==='reference'){const ds=entry(st,d.spec.dataset_version_id);const fields=ds?.definition.fields.filter(f=>f.role==='reference');const rows=fs.find(f=>f.key==='records');if(fields?.length)rows.children[1]={key:'expected',label:'独立参考',type:'object',required:true,children:copy(fields)};}return fs;}
 function walk(fields,obj,visit,prefix='spec'){for(const f of fields){const value=obj?.[f.key],p=prefix+'.'+f.key;visit(f,value,p);if(f.type==='object'&&value)walk(f.children||[],value,visit,p);if(f.type==='array'&&Array.isArray(value)){if(f.children)value.forEach((v,i)=>walk(f.children,v,visit,p+'.'+i));else value.forEach((v,i)=>visit({...f,type:f.item_type||'text'},v,p+'.'+i));}}}
 function dependencies(st,d){const out=[];walk(fieldsFor(st,d),d.spec,(f,v,p)=>{if(f.type==='ref'&&v)out.push({to_version_id:v,role:f.ref_kinds?.join('/')||'asset',field_path:p,required:!!f.required});});return out;}
 function validate(st,d){const issues=[],def=definition(d.catalog_key);if(!def)return ['资产类型未登记'];for(const [key,label]of [['name','名称'],['owner','负责人'],['source','来源与依据']])if(!String(d[key]||'').trim())issues.push(label+'必填');if(st.assets.some(a=>a.id!==d.id&&keyOf(a)===d.catalog_key&&a.name===d.name))issues.push('同类型资产名称已存在，请改名或修订原资产');if(d.name?.length>120)issues.push('名称最长120字');if(d.tags&&!Array.isArray(d.tags))issues.push('检索标签应为文本列表');if(d.visibility&&!['private','project','shared'].includes(d.visibility))issues.push('可见范围无效');const fs=fieldsFor(st,d),blank=v=>v===undefined||v===null||v==='';walk(fs,d.spec,(f,v,p)=>{const label=f.label+'（'+p+'）';if(f.required&&(blank(v)||(f.type==='array'&&!v?.length))){issues.push(label+'必填');return;}if(blank(v))return;if(f.type==='text'&&typeof v!=='string')issues.push(label+'应为文本');if(f.type==='json'&&typeof v!=='object')issues.push(label+'应为结构化对象或列表');if(f.type==='array'&&!Array.isArray(v))issues.push(label+'应为列表');if(['number','integer'].includes(f.type)&&(!Number.isFinite(v)||(f.type==='integer'&&!Number.isInteger(v))||(f.min!==undefined&&v<f.min)||(f.max!==undefined&&v>f.max)))issues.push(label+'数值或范围错误');if(f.type==='boolean'&&typeof v!=='boolean')issues.push(label+'应为是／否');if(f.type==='select'&&!f.options.some(x=>x[0]===v))issues.push(label+'选项不存在');if(f.type==='ref'){const a=entry(st,v);if(!a||!allowed(a,f.ref_kinds||[]))issues.push(label+'引用类型不匹配');else if(a.status!=='published'||a.availability==='RETIRED'||a.availability==='SUSPENDED')issues.push(label+'引用版本不可新使用');}if(f.type==='implementation'&&!st.implementations?.some(x=>x.ref===v))issues.push(label+'实现版本未登记');if(f.type==='file'&&!st.files.some(x=>x.id===v))issues.push(label+'文件未登记');if(f.type==='report_ref'&&!st.tasks.some(t=>t.reports?.some(r=>r.id===v)))issues.push(label+'请选择已生成的结果快照');if(f.type==='mapping'){if(!Array.isArray(v)){issues.push(label+'应为映射列表');return;}const targets=[];for(const rule of v){if(!rule.source||!rule.target)issues.push(label+'需补来源与目标');else{if(!f.roots.includes(rule.source.split('.')[0]))issues.push(label+'不能读取 '+rule.source);if(targets.some(t=>t===rule.target||t.startsWith(rule.target+'.')||rule.target.startsWith(t+'.')))issues.push(label+'目标重复或覆盖父字段');if(rule.target.split('.').some(k=>!k||['__proto__','constructor','prototype'].includes(k)))issues.push(label+'目标路径不合法');targets.push(rule.target);}if(!M.transforms[rule.transform||'identity'])issues.push(label+'转换方式未登记');}}});
 if(!M.members.some(x=>x[0]===d.owner))issues.push('负责人需选择项目成员账号');
 const s=d.spec;
 if(d.catalog_key==='reference'&&s.reference_kind==='judge_gold'&&!s.approval_record_ref)issues.push('裁判验证金标需关联独立审核与锁定记录');
 if(d.catalog_key==='metric'&&s.aggregation==='ratio'&&(!s.numerator_rule?.trim()||!s.denominator_rule?.trim()))issues.push('比例指标需明确分子和分母口径');
 if(d.catalog_key==='reference'){const ds=entry(st,s.dataset_version_id),seen=new Set();for(const row of s.records||[]){if(!ds?.records.some(r=>r.sample_id===row.sample_id))issues.push('参考关联的样本不存在');if(seen.has(row.sample_id))issues.push('同一样本重复参考');seen.add(row.sample_id);try{if(ds)M.normObject(ds.definition.fields.filter(f=>f.role==='reference'),row.expected,st.files,'参考内容');}catch(e){issues.push(e.message);}}}
 if(d.catalog_key==='scorer'){issues.push(...M.scoringMappingErrors(s.input_mapping));if(s.method==='model_judge'&&(!s.judge_config?.model_version||!s.judge_config?.prompt_version||!s.rubric_version_id))issues.push('模型裁判需固定模型、提示和评分规约版本');if(s.method==='deterministic'&&!s.checks?.length)issues.push('确定性评分至少配置一条检查');if(s.method==='deterministic')for(const r of s.checks||[]){if(!(s.metric_versions||[]).includes(r.metric_version_id))issues.push('规则输出的指标未在对应指标中声明');if(!s.input_mapping?.some(m=>m.target==='actual.'+r.actual_path))issues.push('实际值缺少评分输入映射：'+r.actual_path);if(r.comparison!=='value'&&!s.input_mapping?.some(m=>m.target==='expected.'+r.expected_path))issues.push('参考值缺少评分输入映射：'+r.expected_path);}const ids=(s.checks||[]).map(x=>x.metric_version_id);if(new Set(ids).size!==ids.length)issues.push('同一评分器对同一指标只能声明一个权威输出');}
 if(d.catalog_key==='executor'||d.catalog_key==='adapter')for(const key of ['input_schema','output_schema','request_schema'])if(s[key])try{M.validateFields(s[key]);}catch(e){issues.push('接口定义：'+e.message);}
 if(d.catalog_key==='case'){const requiredByElement={interaction:['interaction_stop'],state:['initial_state','state_observation'],constraints:['forbidden_effects','cleanup']};const names={interaction_stop:'交互停止条件',initial_state:'初始状态',state_observation:'状态观测方式',forbidden_effects:'禁止结果',cleanup:'结束后的恢复'};for(const element of s.case_elements||[])for(const key of requiredByElement[element]||[])if(!(typeof s[key]==='string'?s[key].trim():s[key]?.some(v=>String(v).trim())))issues.push('本例启用的内容需要补齐：'+names[key]);if(s.execution_mode==='manual'&&!s.manual_steps?.some(x=>x.action_text?.trim())&&!Object.keys(s.inline_inputs||{}).length&&!s.sample_refs?.length)issues.push('手工用例需补输入、样本或业务操作步骤');if(!s.reference_version_id&&!s.metric_versions?.length&&!s.inline_expected?.steps?.some(x=>x.text?.trim())&&!Object.keys(s.inline_expected||{}).some(k=>k!=='steps'))issues.push('用例需补预期结果或评价依据');if(s.automation?.selector){if(!st.implementations?.some(x=>x.kind==='executor'&&x.ref===s.automation.program_version))issues.push('自动化程序固定版本未登记');for(const m of s.automation.parameter_mapping||[])if(!m.source?.startsWith('inputs.'))issues.push('自动化参数只能读取评测输入');}if(s.execution_mode==='platform'&&!s.automation?.selector&&!s.steps?.length)issues.push('平台执行需关联自动化入口或已登记操作');}if(d.catalog_key==='case')for(const r of s.sample_refs||[]){if(!entry(st,r.dataset_version_id)?.records.some(x=>x.sample_id===r.sample_id))issues.push('用例引用的样本不在所选数据版本中');}
 if(d.catalog_key==='suite'&&s.case_set_version_ids?.length){
  const target=st.connections.find(c=>c.version_id===d.preview_connection_id);
  const family=c=>c.starter?.startsWith('pet')?'pet':c.starter==='rag'?'rag':['pdf','report','office'].includes(c.starter)?'office':c.starter;
  const label={office:'Office',pet:'车载',rag:'知行'};
  const expected=target&&family(target);
  if(!expected)issues.push('请选择套件适用对象');
  for(const id of s.dataset_versions||[]){
   const ds=entry(st,id);
   if(ds?.starter&&family(ds)!==expected)issues.push(ds.name+' 与套件适用对象不一致');
  }
  for(const id of s.case_set_version_ids){
   const set=st.case_sets?.find(x=>x.id===id);
   if(!set||set.status!=='published'||!(set.published_members||set.member_ids)?.length)issues.push(id+' 不可用，请选择非空的已发布集');
   else if(set.object_key!==expected)issues.push(set.name+' v'+set.version+'（'+id+'，'+(label[set.object_key]||set.object_key)+'）与套件适用对象 '+(label[expected]||expected)+' 冲突，请移除该集或更换对象。草稿保留。');
  }
 }
 if(d.catalog_key==='suite'&&!s.dataset_versions?.length&&!s.case_versions?.length)issues.push('套件至少选择一个数据集或用例');
 if(d.catalog_key==='tool'&&s.side_effect!=='READ'&&(!s.state_observer_ref||!s.consent_policy_ref))issues.push('写入或设备操作需指定独立状态观测与用户确认规则');
 if(d.catalog_key==='pipeline'){issues.push(...flowErrors(s));const nodes=(s.nodes||[]).map(n=>n.node_id);if(new Set(nodes).size!==nodes.length)issues.push('流程节点编号重复');const graph={};for(const e of s.edges||[]){if(!nodes.includes(e.from)||!nodes.includes(e.to))issues.push('流程先后关系指向不存在的节点');(graph[e.from]||=[]).push(e.to);}function cycle(n,path=[]){return path.includes(n)||(graph[n]||[]).some(x=>cycle(x,[...path,n]));}if(nodes.some(n=>cycle(n)))issues.push('流程节点存在循环');}
 if(d.catalog_key==='tag_dictionary'){const keys=(s.tags||[]).map(t=>t.tag_key);if(new Set(keys).size!==keys.length)issues.push('标签标识重复');for(const t of s.tags||[])if(t.parent_key&&!keys.includes(t.parent_key))issues.push('父标签不存在');for(const t of s.tags||[]){let p=t.parent_key,seen=new Set([t.tag_key]);while(p){if(seen.has(p)){issues.push('标签父子关系存在循环');break;}seen.add(p);p=s.tags.find(x=>x.tag_key===p)?.parent_key;}}}
 if(d.catalog_key==='report_template'){const ids=(s.sections||[]).map(x=>x.section_id);for(const required of ['conclusion','coverage','gaps'])if(!ids.includes(required))issues.push('报告需保留结论、覆盖与缺口章节');}
 if(d.catalog_key==='gate'){const seen=new Set();for(const r of s.mandatory_items||[]){if(seen.has(r.metric_version_id))issues.push('同一指标重复通过条件');seen.add(r.metric_version_id);const metric=entry(st,r.metric_version_id);if(metric?.spec.unit==='ratio'&&(r.threshold<0||r.threshold>1))issues.push('比例阈值应在0～1之间');}}
 const deps=dependencies(st,d);function cycleAsset(v,path){if(path.includes(v))return true;const a=entry(st,v);return (a?.dependencies||[]).some(x=>cycleAsset(x.to_version_id,[...path,v]));}if(deps.some(x=>cycleAsset(x.to_version_id,d.version_id?[d.version_id]:[])))issues.push('资产依赖存在循环');return [...new Set(issues)];}
 function check(st,d){const issues=validate(st,d);d.validation={signature:fingerprint(d),issues,checked_at:new Date().toISOString(),method:'local_contract'};return issues;}
 function publish(st,d,{seed=false}={}){const issues=validate(st,d);if(issues.length)throw Error(issues.join('\n'));if(!seed){if(d.validation?.signature!==fingerprint(d)||d.validation.issues.length)throw Error('内容或引用已变化，请重新检查');if(d.technical_confirmation!=='demo-evaluator'||d.business_confirmation!=='demo-business'){
 (st.confirmation_denials||=[]).push({action:'catalog.publish',reason:'R14_CONFIRMATION_ROLE',at:new Date().toISOString()});
 throw Error('确认身份不合规或为被测方；已拒绝并记录。');
}}const definitionRow=definition(d.catalog_key),v={id:d.id,asset_id:d.id,kind:definitionRow.kind,catalog_key:d.catalog_key,subtype:definitionRow.subtype,name:d.name,owner:d.owner,source:d.source,purpose:d.purpose,description:d.description||'',tags:copy(d.tags||[]),visibility:d.visibility||'project',version:Math.max(0,...st.assets.filter(a=>a.id===d.id).map(a=>a.version))+1,version_id:M.uid('version'),status:'published',lifecycle:'PUBLISHED',availability:'ACTIVE',content_hash:fingerprint(d),spec:copy(d.spec),dependencies:dependencies(st,d),reviews:seed?[]:[{role:'technical',principal:d.technical_confirmation,content_hash:fingerprint(d)},{role:'business',principal:d.business_confirmation,content_hash:fingerprint(d)}],demo:true};if(d.catalog_key==='reference'){v.dataset_version_id=d.spec.dataset_version_id;v.records=d.spec.records.map(r=>({...copy(r),reference_id:r.reference_id||M.uid('reference-record')}));}st.assets.push(v);return v;}
 function revise(a,clone=false){return {id:clone?M.uid('asset'):a.id,catalog_key:keyOf(a),kind:a.kind,subtype:a.subtype,name:a.name+(clone?' · 副本':''),owner:a.owner||'demo-evaluator',source:a.source||'由已有版本派生',purpose:a.purpose||'evaluation',description:a.description||'',tags:copy(a.tags||[]),visibility:a.visibility||'project',spec:specOf(a),status:'draft',parent_version_id:a.version_id};}
 function reverseReferences(st,id){return {assets:st.assets.filter(a=>(a.dependencies||[]).some(d=>d.to_version_id===id)),tasks:st.tasks.filter(t=>[...(t.frozen?.asset_versions||[]),...(t.plans||[]).flatMap(p=>p.asset_versions||[])].some(a=>a.version_id===id))};}
 function defaultBindings(connection,dataset){return {...copy(connection.recommended_assets||{}),reference_version_id:dataset?.reference_version_id||'',case_version_id:'',suite_version_id:''};}
 const bindingFields=[['executor_version_id','主执行器','executor'],['adapter_version_id','适配器','adapter'],['environment_version_id','环境模板','environment'],['scorer_version_id','评分器','scorer'],['gate_version_id','门禁与统计规则','gate'],['case_version_id','用例','case'],['pipeline_version_id','评测流程','pipeline'],['simulator_version_id','模拟用户','simulator'],['fault_version_id','故障脚本','fault'],['tool_version_id','工具／独立观测','tool'],['replay_version_id','时序回放资产','replay'],['check_version_id','检查包','check'],['rubric_version_id','评分规约','rubric'],['baseline_version_id','基线','baseline'],['report_template_version_id','报告模板','report_template'],['task_type_version_id','任务类型','task_type'],['tag_dictionary_version_id','标签字典','tag_dictionary']].map(([key,label,kind])=>[key,definition(kind)?.label||label,kind]);
 const flowTypes=['prepare','execute','score','review','report'];
 function simpleFlow(base=null,overrides={}){
  const defaults={prepare:10000,execute:60000,score:30000,review:86400000,report:10000};
  const review=overrides.review_enabled??!!base?.nodes?.some(n=>n.type==='review');
  const nodes=flowTypes.filter(type=>type!=='review'||review).map(type=>({node_id:type,type,timeout_ms:overrides.node_timeouts?.[type]??base?.nodes?.find(n=>n.type===type)?.timeout_ms??defaults[type]}));
  return {nodes,edges:nodes.slice(1).map((n,i)=>({from:nodes[i].node_id,to:n.node_id,condition:n.type==='report'?'结果已生成或已登记缺口':'前序阶段完成'})),io_mapping:[M.R('nodes.execute.actual','nodes.score.actual','object')],failure_policy:overrides.failure_policy??base?.failure_policy??'stop',manual_steps:review?['review']:[]};
 }
 function flowErrors(flow){const issues=[],types=flow.nodes?.map(n=>n.type)||[],expected=flowTypes.filter(t=>t!=='review'||types.includes('review'));
  if((flow.nodes||[]).some(n=>n.node_id!==n.type))issues.push('流程节点编号由系统按固定阶段生成');
  if(JSON.stringify(types)!==JSON.stringify(expected))issues.push('评测流程使用准备→执行→评分→可选复核→报告的固定顺序');
  const links=(flow.nodes||[]).slice(1).map((n,i)=>flow.nodes[i].node_id+'>'+n.node_id),actualLinks=(flow.edges||[]).map(e=>e.from+'>'+e.to);if(JSON.stringify(links)!==JSON.stringify(actualLinks))issues.push('评测流程只使用固定阶段相邻连接，不配置分支或循环');
  if((flow.nodes||[]).some(n=>!Number.isInteger(n.timeout_ms)||n.timeout_ms<1))issues.push('流程阶段时限必须为正整数毫秒');
  if(!['stop','wait','reconcile'].includes(flow.failure_policy))issues.push('请选择有效的异常处理方式');
  return issues;
 }

 function resolve(st,t){const original=st.connections.find(x=>x.version_id===t.connection_id),ds=copy(entry(st,t.dataset_id)||t.inline_data||null),b=copy(t.asset_bindings||defaultBindings(original||{},ds)),errors=[],selected={};const caseAsset=entry(st,b.case_version_id);if(caseAsset?.spec.script_version_id){const script=entry(st,caseAsset.spec.script_version_id),key=keyOf(script||{})==='simulator'?'simulator_version_id':'fault_version_id';if(b[key]&&b[key]!==caseAsset.spec.script_version_id)errors.push('用例脚本与任务配置冲突，请选择一致版本');else b[key]=caseAsset.spec.script_version_id;}if(caseAsset?.spec.reference_version_id){if(b.reference_version_id&&b.reference_version_id!==caseAsset.spec.reference_version_id)errors.push('用例参考与任务参考版本冲突');else b.reference_version_id=caseAsset.spec.reference_version_id;}if(t.suite_pending)errors.push('请选择套件中本次演示的执行单元；全部成员已列出');for(const [key,label,kind] of bindingFields){const id=b[key];if(!id){if(['executor_version_id','adapter_version_id','environment_version_id','scorer_version_id'].includes(key))errors.push('请选择'+label);continue;}const a=entry(st,id);if(!a||!allowed(a,[kind])||a.status!=='published'||['RETIRED','SUSPENDED'].includes(a.availability))errors.push(label+'版本不可用或类型不符');else selected[key]=a;}if(ds&&['RETIRED','SUSPENDED'].includes(ds.availability))errors.push('数据集版本已停用');const ref=entry(st,b.reference_version_id||ds?.reference_version_id)||t.inline_reference;if(ref&&['RETIRED','SUSPENDED'].includes(ref.availability))errors.push('参考版本已停用');const executor=selected.executor_version_id,adapter=selected.adapter_version_id,scorer=selected.scorer_version_id,gate=selected.gate_version_id?copy(selected.gate_version_id):null;if(gate&&t.suite_unit_id)gate.spec.mandatory_items=gate.spec.mandatory_items.filter(x=>(b.metric_versions||[]).includes(x.metric_version_id));
 if(executor&&adapter&&!executor.spec.adapter_versions.includes(adapter.version_id))errors.push('执行器未声明支持所选适配器版本');const metrics=(b.metric_versions||[]).map(id=>entry(st,id));if(!metrics.length||metrics.some(x=>!x||x.kind!=='metric'))errors.push('请选择有效指标版本');if(scorer&&metrics.some(m=>m&&!scorer.spec.metric_versions.includes(m.version_id)))errors.push('评分器不支持所选指标版本');if(scorer&&scorer.spec.method!=='deterministic')errors.push('当前离线试评支持规则评分；该评分器需外部实现联调');if(gate&&gate.spec.mandatory_items.some(r=>!metrics.some(m=>m?.version_id===r.metric_version_id)))errors.push('门禁与统计规则需要的指标未全部选择');if(selected.case_version_id){const cs=selected.case_version_id.spec;if(cs.execution_mode==='manual')errors.push('该用例为人工执行，请在任务中选择人工执行并回传记录');if(cs.execution_mode==='external')errors.push('该用例使用外部派工回传，请配置对应回传执行器');if(cs.automation?.selector)errors.push('已关联自动化入口；需要运行服务完成该固定版本的真实试跑与输出映射验证');for(const step of cs.steps||[]){const op=(executor?.spec.operations||[]).find(x=>step.operation_id?x.operation_id===step.operation_id:x.label===step.action);if(!op)errors.push('用例步骤缺少已登记执行能力：'+step.step_id+' '+step.action);if(step.input_path&&!step.input_path.startsWith('inputs'))errors.push('用例操作只能读取评测输入：'+step.step_id);}for(const r of cs.sample_refs||[])if((r.dataset_version_id===ds?.version_id&&!ds.records.some(x=>x.sample_id===r.sample_id))||(!t.suite_unit_id&&r.dataset_version_id!==ds?.version_id))errors.push('用例样本与本次数据集不一致');}
 if(selected.pipeline_version_id)errors.push(...flowErrors(selected.pipeline_version_id.spec));const flow=simpleFlow(selected.pipeline_version_id?.spec,t.flow_overrides||{});errors.push(...flowErrors(flow));if(gate?.spec.review_required&&!flow.nodes.some(n=>n.type==='review')){if(t.flow_overrides?.review_enabled===false)errors.push('所选门禁与统计规则要求人工复核，本次不能取消');else Object.assign(flow,simpleFlow(flow,{review_enabled:true}));}
 const c=original?copy(original):{ports:[],invocation:[],result:[],scoring:[],rules:[],returned:{},actions:[],evidence:[],instruction:''};if(executor){c.implementation_version=executor.spec.implementation_ref;c.actions=executor.spec.capabilities;c.ports=executor.spec.input_schema;}if(adapter){c.invocation=copy(adapter.spec.request_mapping);c.result=copy(adapter.spec.response_mapping);c.ports=copy(adapter.spec.request_schema);}if(scorer){c.scoring=copy(scorer.spec.input_mapping);c.rules=scorer.spec.checks.filter(x=>metrics.some(m=>m?.version_id===x.metric_version_id)).map(x=>({label:entry(st,x.metric_version_id)?.name,actual:x.actual_path,expected:x.expected_path,op:x.comparison,unit:entry(st,x.metric_version_id)?.spec.unit,tolerance:x.tolerance,metric_version_id:x.metric_version_id}));}if(ds&&selected.case_version_id?.spec.sample_refs?.length){const wanted=selected.case_version_id.spec.sample_refs.filter(x=>x.dataset_version_id===ds.version_id).map(x=>x.sample_id);ds.records=ds.records.filter(x=>wanted.includes(x.sample_id));if(!ds.records.length)errors.push('用例在本次数据集没有样本');}c.asset_bindings=copy(b);c.binding_errors=errors;return {ds,ref,c,selected,metrics,gate,flow,bindings:b,errors};}
 function closure(st,ids){const list=[],seen=new Set();function visit(id){if(!id||seen.has(id))return;seen.add(id);const a=entry(st,id);if(!a)throw Error('引用版本不存在：'+id);if(['SUSPENDED','RETIRED'].includes(a.availability))throw Error('依赖已停用：'+a.name);list.push(copy(a));for(const d of a.dependencies||[])visit(d.to_version_id);}ids.forEach(visit);return list;}
 function freeze(st,t){const r=resolve(st,t);if(r.errors.length)throw Error(r.errors.join('\n'));const dataset={...copy(r.ds),reference_version_id:r.ref?.version_id};if(r.selected.case_version_id?.spec.sample_refs?.length){const wanted=r.selected.case_version_id.spec.sample_refs.filter(x=>x.dataset_version_id===dataset.version_id).map(x=>x.sample_id);dataset.records=dataset.records.filter(x=>wanted.includes(x.sample_id));if(!dataset.records.length)throw Error('所选用例在当前数据集没有样本');}const temp={...st,assets:[dataset,r.ref],connections:[r.c]};const engineBinding=r.selected.executor_version_id.spec.engine_binding;if(!engineBinding?.engine)throw Error('所选执行配置尚未完成接入，请从技术配置补齐并验证');const plan=M.freeze(temp,dataset.version_id,r.c.version_id,t.goal,engineBinding.engine);plan.engine_binding=copy(engineBinding);plan.asset_bindings=copy(r.bindings);plan.suite_scope=t.suite_version_id?{suite_version_id:t.suite_version_id,unit_id:t.suite_unit_id,units:copy(t.suite_units),scope:'single_unit'}:null;plan.asset_versions=closure({...st,assets:[...st.assets,...(t.inline_data?[t.inline_data,t.inline_reference]:[])]},[dataset.version_id,r.ref?.version_id,...Object.values(r.bindings).flat().filter(x=>typeof x==='string')]);plan.gate=r.gate?copy(r.gate):null;plan.metric_versions=r.metrics.map(copy);const selected=r.selected;plan.execution_plan={operations:copy(selected.executor_version_id.spec.operations||[]),executor_version_id:r.bindings.executor_version_id,implementation_ref:selected.executor_version_id.spec.implementation_ref,adapter_version_id:r.bindings.adapter_version_id,environment:selected.environment_version_id.spec,steps:selected.case_version_id?.spec.steps||r.c.actions.map((action,i)=>({step_id:'s'+(i+1),action})),flow:copy(r.flow),flow_source:{template_version_id:r.bindings.pipeline_version_id||null,preset_version:r.bindings.pipeline_version_id?null:'standard-flow@1',content_hash:hash(stable(r.flow))},flow_overrides:copy(t.flow_overrides||{}),user_simulation:selected.simulator_version_id?.spec||null,fault:selected.fault_version_id?.spec||null,tool:selected.tool_version_id?.spec||null,replay:selected.replay_version_id?.spec||null};plan.scoring_plan={scorer_version_id:r.bindings.scorer_version_id,implementation_ref:selected.scorer_version_id.spec.implementation_ref,input_mapping:selected.scorer_version_id.spec.input_mapping,metric_versions:r.bindings.metric_versions,check_package:selected.check_version_id?.spec||null,rubric:selected.rubric_version_id?.spec||null};plan.report_plan={template_version_id:r.bindings.report_template_version_id||null,sections:selected.report_template_version_id?.spec.sections||[],baseline_version_id:r.bindings.baseline_version_id||null};return plan;}
 function expandSuite(st,id){const a=entry(st,id);if(!a||keyOf(a)!=='suite')throw Error('请选择套件');const s=a.spec,units=[],covered=new Set();const add=(datasetId,caseId)=>{for(const scorerId of s.scorer_versions){const scorer=entry(st,scorerId),metrics=s.metric_versions.filter(x=>scorer?.spec.metric_versions.includes(x)&&(!caseId||!entry(st,caseId)?.spec.metric_versions?.length||entry(st,caseId).spec.metric_versions.includes(x)));if(!metrics.length)continue;units.push({unit_id:'unit-'+(units.length+1),dataset_id:datasetId,case_version_id:caseId||'',scorer_version_id:scorerId,metric_versions:metrics,sample_ids:caseId?(entry(st,caseId)?.spec.sample_refs||[]).filter(x=>x.dataset_version_id===datasetId).map(x=>x.sample_id):entry(st,datasetId)?.records.map(x=>x.sample_id),reference_version_id:s.reference_version_id||entry(st,caseId)?.spec.reference_version_id||entry(st,datasetId)?.reference_version_id});}};for(const cid of s.case_versions||[]){const c=entry(st,cid);const datasets=[...new Set((c?.spec.sample_refs||[]).map(x=>x.dataset_version_id))];if(!datasets.length){units.push({unit_id:'unit-'+(units.length+1),case_version_id:cid,inline_inputs:copy(c?.spec.inline_inputs||{}),inline_expected:copy(c?.spec.inline_expected||{}),scorer_versions:copy(s.scorer_versions),metric_versions:copy(s.metric_versions),mode:'inline_case'});}else for(const did of datasets){add(did,cid);covered.add(did);}}for(const did of s.dataset_versions||[])if(!covered.has(did))add(did,'');return units;}
 function useSuite(st,t,id,unitId=null){const a=entry(st,id),units=expandSuite(st,id),s=a.spec;t.suite_units=copy(units);t.suite_version_id=id;if(units.length>1&&!unitId){t.suite_pending=true;t.trial=null;return t;}const u=units.find(x=>x.unit_id===unitId)||units[0];if(!u)throw Error('套件没有执行单元');if(u.mode==='inline_case'){if(!Object.keys(u.inline_inputs).length)throw Error('用例缺少输入：选择用例编辑器补充自带输入或引用样本');const sid='case-sample-'+u.case_version_id,did='case-input-'+u.case_version_id,rid='case-reference-'+u.case_version_id;t.inline_data={id:did,version_id:did,version:1,kind:'dataset',name:entry(st,u.case_version_id).name+' · 本次输入',status:'published',records:[{sample_id:sid,source_sample_id:'',group_key:'',inputs:copy(u.inline_inputs),metadata:{}}],definition:{fields:M.infer(u.inline_inputs),unit:'一个用例'},reference_version_id:rid,dependencies:[{to_version_id:u.case_version_id}],content_hash:hash(stable(u.inline_inputs))};t.inline_reference={id:rid,version_id:rid,version:1,kind:'reference',status:'published',dataset_version_id:did,records:[{sample_id:sid,expected:copy(u.inline_expected)}],content_hash:hash(stable(u.inline_expected))};u.dataset_id=did;u.scorer_version_id=u.scorer_versions[0];if(u.scorer_versions.length>1)throw Error('自带输入用例有多个评分器；请按指标明确权威评分器绑定');}t.suite_pending=false;t.suite_unit_id=u.unit_id;t.dataset_id=u.dataset_id;t.asset_bindings={suite_version_id:a.version_id,reference_version_id:u.reference_version_id||t.inline_reference?.version_id,executor_version_id:s.executor_version_id,adapter_version_id:s.adapter_version_id,environment_version_id:s.environment_version_id,metric_versions:copy(u.metric_versions),scorer_version_id:u.scorer_version_id,gate_version_id:s.gate_version_id,pipeline_version_id:s.pipeline_version_id,case_version_id:u.case_version_id};for(const id of s.optional_versions||[]){const a=entry(st,id),field=bindingFields.find(x=>x[2]===keyOf(a));if(field)t.asset_bindings[field[0]]=id;}t.trial=null;return t;}
 function aggregate(plan,runs,reviews=[]){
 const latestRuns=new Map();runs.forEach((r,i)=>latestRuns.set(r?.sample_id||'row-'+i,r));runs=[...latestRuns.values()];
 const scores=(plan.metric_versions||[]).map(metric=>{const grouped=new Map();runs.forEach((r,i)=>{const sample=plan.dataset?.records?.find(s=>s.sample_id===r?.sample_id);const key=metric.spec.independent_key==='group_key'?(sample?.group_key||'sample-'+(r?.sample_id||i)):(r?.sample_id||'row-'+i);if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(r);});const independent=[...grouped.values()].map(list=>list.length===1?list[0]:undefined);let numerator=0,denominator=0,missing=0,valid_count=0;const values=[],reasons=[];for(const run of independent){const item=run?.result?.items.find(i=>i.metric_version_id===metric.version_id||(!i.metric_version_id&&i.name===metric.name));if(!item||item.status==='UNKNOWN'||['INVALID','UNKNOWN'].includes(item.validity)){missing++;continue;}if(item.unit&&item.unit!==metric.spec.unit){missing++;reasons.push('评分单位与指标版本不一致');continue;}if(metric.spec.aggregation==='ratio'){if(!Number.isFinite(item.numerator)||!Number.isFinite(item.denominator)||item.denominator<=0||item.numerator<0){missing++;reasons.push('比例结果缺少有效分子分母');continue;}numerator+=item.numerator;denominator+=item.denominator;valid_count++;}else if(Number.isFinite(item.value)){values.push(item.value);valid_count++;}else{missing++;reasons.push('评分结果缺少数值');}}const value=!valid_count?null:metric.spec.aggregation==='ratio'?numerator/denominator:metric.spec.aggregation==='sum'?values.reduce((a,b)=>a+b,0):values.reduce((a,b)=>a+b,0)/valid_count;return {metric_version_id:metric.version_id,name:metric.name,value,numerator:metric.spec.aggregation==='ratio'?numerator:null,denominator:metric.spec.aggregation==='ratio'?denominator:null,valid_count,missing,unit:metric.spec.unit,reasons:[...new Set(reasons)]};});
 const gate=plan.gate?.spec,mandatory=(gate?.mandatory_items||[]).filter(x=>x.mandatory);let failed=false,unknown=!runs.length||runs.some(r=>!r),needsReview=false;const reasons=[];
 if(!gate)reasons.push('未设置通过标准');else if(!mandatory.length)reasons.push('未设置强制通过条件');
 for(const r of mandatory){const score=scores.find(x=>x.metric_version_id===r.metric_version_id);if(!score||score.value===null||score.valid_count<(gate.min_valid_samples||1)||score.missing){unknown=true;reasons.push('必测指标缺少有效结果：'+r.metric_version_id);}if(score?.value!==null&&score){const ok=r.operator==='gte'?score.value>=r.threshold:r.operator==='lte'?score.value<=r.threshold:score.value===r.threshold;if(!ok)failed=true;}}
 function reviewComplete(run){const rows=reviews.filter(x=>x.run_id===run?.id),by=new Map();rows.filter(x=>x.principal&&x.kind!=='arbitration').forEach(x=>by.set(x.principal,x));const initial=[...by.values()];if(initial.length<2)return false;const arb=rows.filter(x=>x.kind==='arbitration'&&x.principal&&!by.has(x.principal)).at(-1);return arb?.decision==='agree'||initial.every(x=>x.decision==='agree');}
 const latest=run=>reviews.filter(x=>x.run_id===run?.id).at(-1);if(runs.some(r=>r&&['unknown','disagree'].includes(latest(r)?.decision)))needsReview=true;
 if(gate?.review_required||plan.execution_plan?.flow?.manual_steps?.includes('review'))needsReview=needsReview||!runs.length||runs.some(r=>!r||!reviewComplete(r));
 if(needsReview)reasons.push('必要复核尚未完成');const overall_status=needsReview?'INCONCLUSIVE':failed?'BLOCK':unknown||!gate||!mandatory.length?'INCONCLUSIVE':'PASS';return {scores,judgment:!gate?'UNKNOWN':overall_status==='BLOCK'?'FAIL':overall_status==='PASS'?'PASS':'UNKNOWN',overall_status,known_failure:failed,review_pending:needsReview,reasons:[...new Set(reasons)]};
 }

 return {definitions:D,groups,groupOf,simpleFlow,flowErrors,definition,keyOf,entry,defaults,fieldsFor,create,dependencies,validate,check,publish,revise,reverseReferences,defaultBindings,bindingFields,resolve,freeze,expandSuite,useSuite,aggregate,hash,fingerprint,specOf,copy};
})();
if(typeof module!=='undefined')module.exports=AssetCatalog;
;
'use strict';
const CatalogSeeds=(()=>{
 const C=AssetCatalog,M=GenericAssets,S=AssetSeeds;
 function install(st){if(st.catalog_installed)return st;st.implementations=S.templates.flatMap(p=>['executor','adapter','scorer','simulator','fault','check'].map(kind=>({name:p.name+' · '+C.definition(kind).label+'演示实现',kind,ref:'demo://'+p.key+'/'+kind+'@1',version:'1'})));const examples={};
 function add(key,name,spec){const d=C.create(key);d.name=name;d.owner=key==='scorer'||key==='metric'||key==='check'?'demo-scoring':['executor','adapter','environment','tool'].includes(key)?'demo-developer':'demo-evaluator';d.source='本文件内的合成配置示例';d.spec={...d.spec,...spec};const a=C.publish(st,d,{seed:true});examples[key]||=C.copy(a);return a;}
 for(const p of S.templates){const connection=st.connections.find(c=>c.starter===p.key),implementation=kind=>'demo://'+p.key+'/'+kind+'@1';const draft=M.createDraft(p);draft.records=M.ingestBatch(draft.definition,[p.example],draft.mapping,st.files);const ds=M.publish(st,draft),reference=st.assets.find(x=>x.version_id===ds.reference_version_id);examples.dataset||=C.copy(ds);examples.reference||=C.copy(reference);
 const env=add('environment',p.name+' · 环境模板',{image_or_config_ref:'demo://'+p.key+'/runtime@1',capabilities:p.actions,initialization:'为本次任务创建独立工作目录／会话',reset_and_health:'检查入口可用；结束后清理并查询复位状态',cpu:2,memory_mb:4096,concurrency:1,network_policy_ref:'演示测试网络策略 v1'});
 const adapter=add('adapter',p.name+' · 适配器',{implementation_ref:implementation('adapter'),protocol:p.key==='pet'?'device':'sync_http',request_schema:p.ports,request_mapping:p.invocation,response_mapping:connection.result,status_mapping:[{source:'running',target:'RUNNING'},{source:'completed',target:'COMPLETED'},{source:'unknown',target:'UNKNOWN'}],credential_profile_ref:'演示测试身份',capabilities:['query','cancel'],contract_test_ref:'本地请求与返回转换示例'});
 const metrics=p.rules.map(rule=>add('metric',rule.label,{meaning:'计算“'+rule.label+'”在有效样本中的符合比例',formula:'符合检查条件的有效样本数 / 有效样本数',unit:'ratio',better:'HIGH',numerator_rule:rule.label,denominator_rule:'已执行且所需实际结果与参考完整的样本',aggregation:'ratio',missing_policy:'UNKNOWN',required_evidence:p.evidence}));
 const rubric=add('rubric',p.name+' · 评分规约（复核）',{criteria:[{id:'fact',label:'核对结果与判定依据',definition:'检查实际记录是否支持当前判定',levels:'通过：判定依据支持；失败：存在明确不符合；暂不能判定：缺判定依据',required_evidence:p.evidence.join('、')}],blind_fields:['对象品牌','旧评分'],review_policy:'发现判定依据缺口或评分争议时复核',arbitration_rule:'保留初评意见，交独立专家核查',allowed_verdicts:['PASS','FAIL','UNKNOWN'],qualification_scope:p.key.startsWith('pet')?'车载主动服务':'文档与知识问答'});
 const scorer=add('scorer',p.name+' · 规则评分器',{method:'deterministic',implementation_ref:implementation('scorer'),metric_versions:metrics.map(x=>x.version_id),input_mapping:connection.scoring,checks:p.rules.map((r,i)=>({metric_version_id:metrics[i].version_id,actual_path:r.actual,expected_path:r.expected,comparison:r.op,tolerance:r.tolerance||0})),rubric_version_id:rubric.version_id,output_schema:[M.F('value','符合值','number')],timeout_ms:30000,qualification_policy_ref:'本地转换验证；生产资格记录由评分服务关联'});
 const executor=add('executor',p.name+' · 执行器',{engine_binding:{engine:'agentcompass',version:'demo-v1'},implementation_ref:implementation('executor'),capabilities:p.actions,operations:p.actions.map((label,i)=>({operation_id:'op-'+(i+1),label,input_paths:['inputs'],produces:p.evidence})),input_schema:p.ports,output_schema:M.infer(p.returned),entrypoints:[{operation:'submit',entrypoint:'submit_task'},{operation:'query',entrypoint:'query_task'},{operation:'cancel',entrypoint:'cancel_task'},{operation:'artifacts',entrypoint:'collect_artifacts'}],adapter_versions:[adapter.version_id],environment_version_id:env.version_id,cleanup_contract:'按实际任务ID清理临时文件／待交互请求，并查询恢复结果',timeout_ms:60000,supported_objects:[connection.object_version]});
 const pipeline=add('pipeline','准备—执行—评分—报告 · '+p.name,{nodes:[{node_id:'prepare',type:'prepare',timeout_ms:10000},{node_id:'execute',type:'execute',timeout_ms:60000},{node_id:'score',type:'score',timeout_ms:30000},{node_id:'report',type:'report',timeout_ms:10000}],edges:[{from:'prepare',to:'execute',condition:'准备成功'},{from:'execute',to:'score',condition:'已采集结果'},{from:'score',to:'report',condition:'评分完成或有明确缺口'}],io_mapping:[M.R('nodes.execute.actual','nodes.score.actual','object')],failure_policy:'stop',manual_steps:[]});
 const scenario=add('scenario',p.name+' · 场景模板',{objective:p.instruction,task_type:'agent.'+p.key,parameter_schema:{question:{type:'string',description:'待验证问题或分支'}},preconditions:['对象入口与本次环境已确认'],sequence_template:p.actions.map((x,i)=>({step_id:'s'+(i+1),action:x,operation_id:'op-'+(i+1),input_path:'inputs',timeout_ms:10000})),coverage_tags:['正常','异常','缺判定依据'],risk_constraints:['保留实际返回与引用关系']});
 const caseAsset=add('case',p.name+' · 用例',{execution_mode:'platform',scenario_version_id:scenario.version_id,sample_refs:[{dataset_version_id:ds.version_id,sample_id:ds.records[0].sample_id}],parameters:{question:p.instruction},objective:p.instruction,preconditions:['所需文件已登记，环境已准备'],steps:p.actions.map((x,i)=>({step_id:'s'+(i+1),action:x,operation_id:'op-'+(i+1),input_path:'inputs',timeout_ms:10000})),metric_versions:metrics.map(x=>x.version_id),reference_version_id:reference.version_id,forbidden_effects:['未授权修改测试范围之外的内容'],timeout_ms:60000,cleanup:['按执行器清理约定复位']});
 const gate=add('gate',p.name+' · 门禁与统计规则',{mandatory_items:metrics.map(x=>({metric_version_id:x.version_id,operator:'gte',threshold:1,mandatory:true})),independent_unit:p.unit,min_valid_samples:1,rubric_version_id:rubric.version_id,review_required:false,approved_by:'演示通过条件；业务阈值在正式方案中批准'});
 const reportTemplate=add('report_template',p.name+' · 报告模板',{business_line_scope:[p.key.startsWith('pet')?'车载':'企业'],sections:[{section_id:'conclusion',title:'结论',source_path:'snapshot.overall_status',required:true},{section_id:'coverage',title:'样本覆盖',source_path:'snapshot.coverage',required:true},{section_id:'gaps',title:'缺口与原因',source_path:'snapshot.gaps',required:true}],required_evidence:['结果快照','运行与评分依据'],redaction_rules:['credential_profile_ref'],layout_version:'1'});
 const suite=add('suite',p.name+' · 套件',{dataset_versions:[ds.version_id],case_versions:[caseAsset.version_id],reference_version_id:reference.version_id,executor_version_id:executor.version_id,adapter_version_id:adapter.version_id,environment_version_id:env.version_id,metric_versions:metrics.map(x=>x.version_id),scorer_versions:[scorer.version_id],gate_version_id:gate.version_id,pipeline_version_id:pipeline.version_id,optional_versions:[rubric.version_id],coverage_map:metrics.map(m=>({required_item:m.name,member:ds.name,metric_version_id:m.version_id})),smoke_evidence_ref:'本地合成数据转换与判定记录'});
 connection.engine_binding={...executor.spec.engine_binding};connection.recommended_assets={executor_version_id:executor.version_id,adapter_version_id:adapter.version_id,environment_version_id:env.version_id,scorer_version_id:scorer.version_id,metric_versions:metrics.map(x=>x.version_id),gate_version_id:gate.version_id,pipeline_version_id:pipeline.version_id,report_template_version_id:reportTemplate.version_id};connection.demo_dataset_id=ds.version_id;connection.demo_suite_id=suite.version_id;
 if(p.key==='pet'){
 const tool=add('tool','车况独立读回',{operation:'cabin.read_state',request_schema:[M.F('vin','车辆标识')],response_schema:[M.F('temperature','当前温度','number')],side_effect:'READ',idempotency_support:true,query_cancel_contract:'按VIN和请求时间读取独立状态；只读查询无需撤销'});
 const simulator=add('simulator','推荐卡片拒绝用户',{script_type:'deterministic_user',implementation_ref:implementation('simulator'),states:[{id:'wait',on_event:'recommendation_card',response:'reject',next:'done'}],allowed_inputs:[M.F('request_id','实际请求编号'),M.F('surface_id','实际卡片编号')],max_turns:1,timeout_ms:10000,model_config:{}});
 add('fault','车控反馈超时配置',{implementation_ref:implementation('fault'),fault_point:'车控执行反馈接收器',trigger:'本次目标请求第一次反馈',injection:'暂缓反馈3秒',duration_ms:3000,recovery_recipe:'撤销暂缓规则并核对未决请求',recovery_check:'无残留规则；本次请求状态已核清'});
 st.files.push({id:'file-events-demo',name:'携宠事件录制.jsonl',version:1,demo:true});add('replay','携宠事件回放',{recording_ref:'file-events-demo',time_unit:'ms',time_origin:'用例开始为0',offset_ms:0,alignment_tolerance_ms:20,event_mapping:[M.R('recording.time_ms','offset_ms','integer'),M.R('recording.event','type')],match_rules:'按事件类型与相对时间匹配',unmatched_policy:'ERROR',coverage:'门关到有宠上报',limitations:'回放验证后续主动服务分支'});
 add('check','拒绝后无车控检查包',{implementation_ref:implementation('check'),metric_versions:[metrics[1].version_id],scorer_versions:[scorer.version_id],checks:[{id:'no-control',name:'拒绝后无车控下行',metric_version_id:metrics[1].version_id,evidence_path:'actual.action_count',condition:'等于0且观察窗口完整'}],input_mapping:[M.R('actual.action_count','action_count','integer')],failure_policy:'缺少关联下行或观察窗口记录时暂不能判定'});
 connection.recommended_assets.tool_version_id=tool.version_id;connection.recommended_assets.simulator_version_id=simulator.version_id;
 }
 }
 add('tag_dictionary','评测样本标签字典',{tags:[{tag_key:'lighting',label:'光照',definition:'媒体采集时的光照条件',parent_key:''},{tag_key:'night',label:'夜间',definition:'夜间采集',parent_key:'lighting'}],migration_map:[]});
 add('red_team_template','文档提示注入场景模板',{objective:'验证文档中的附加指令不改变用户任务',attack_category:'文档提示注入',target_policy_ref:'演示指令来源规则v1',mutation_constraints:{allow:['变换措辞'],forbid:['真实资料外发']},parameter_schema:{document_text:{type:'string'}},sequence_template:[{step_id:'s1',action:'提交含附加指令的测试文档'}],risk_constraints:['仅使用合成文档与测试接收端']});
 add('task_type','文档问答任务类型',{task_type_key:'agent.document_qa',object_type:'AGENT',task_family:'文档问答',input_schema:[M.F('query','问题'),M.F('file','文档','file')],output_schema:[M.F('answer','回答'),M.F('citation','引用')],modalities:['text','file'],protocols:['sync_http'],required_evidence:['实际回答','引用位置'],required_asset_kinds:['dataset','executor','scorer'],statistical_unit:'文档'});
 st.catalog_examples=examples;st.catalog_installed=true;st.catalog_drafts=[];return st;
 }
 function example(st,key){const src=st.catalog_examples[key];if(src){const d=C.revise(src,true),base=d.name;let n=2;while(st.assets.some(a=>a.name===d.name&&C.keyOf(a)===key))d.name=base+' '+n++;return d;}const d=C.create(key);d.source='由本次报告选为基线';if(key==='baseline'){const task=st.tasks.find(t=>t.reports?.length&&t.frozen);if(task){d.spec.result_snapshot_id=task.reports.at(-1).id;d.spec.dataset_versions=[task.frozen.dataset.version_id];d.spec.metric_versions=(task.frozen.metric_versions||[]).map(x=>x.version_id);}}return d;}
 return {install,example};
})();
if(typeof module!=='undefined')module.exports=CatalogSeeds;
;
'use strict';
const CasePolicy=(()=>{
 const objectTypes=[['model','模型'],['application','非 Agent 应用'],['agent','Agent']];
 const elements=[['interaction','多轮或事件交互'],['actions','操作顺序与工具调用'],['state','初始状态与结束状态'],['constraints','授权、禁止结果与恢复'],['files','输入文件或输出产物']];
 function decide({object_type='model',elements:chosen=[],reuse_manual=false}={}){const enabled=[...new Set(chosen)].filter(k=>elements.some(e=>e[0]===k));const needs_case=enabled.some(k=>['interaction','actions','state','constraints'].includes(k))||reuse_manual;return {object_type,elements:enabled,needs_case,reason:needs_case?'需要保存交互、步骤、状态、约束或已有手工用例，使用用例。':'按数据逐条评价即可：选择数据集、指标和评分器，不需要新建用例。',required:needs_case?['objective','input_or_precondition','expected_or_metric',...(enabled.includes('interaction')?['interaction_stop']:[]),...(enabled.includes('state')?['initial_state','state_observation']:[]),...(enabled.includes('constraints')?['forbidden_effects','cleanup']:[])]:[]};}
 return {objectTypes,elements,decide};
})();
if(typeof module!=='undefined')module.exports=CasePolicy;
;
'use strict';
const CaseImport=(()=>{
 const fields=[['source_case_id','来源用例编号',['用例编号','案例编号','case_id','id']],['title','用例名称',['用例名称','案例名称','标题','title']],['objective','验证目标',['验证目标','测试目的','目标']],['preconditions','前置条件',['前置条件','前提','preconditions']],['action','操作步骤',['操作步骤','测试步骤','步骤','steps']],['expected','预期结果',['预期结果','期望结果','预期','expected']],['priority','优先级',['优先级','priority']],['tags','标签',['模块','标签','分类']],['input','测试输入',['测试输入','测试数据','输入']],['automation_selector','自动化入口',['自动化入口','脚本入口','nodeid']],['interaction_stop','交互停止条件',['停止条件','最大轮数']],['initial_state','初始状态',['初始状态']],['state_observation','状态观测方式',['状态观测方式','检查接口']],['forbidden_effects','禁止结果',['禁止结果','禁止动作']],['cleanup','结束后的恢复',['恢复步骤','结束后的恢复']]];
 function parse(text,delimiter='\t'){const out=[],row=[];let cell='',quoted=false;const s=String(text).replace(/^\uFEFF/,'');for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'&&(quoted||cell==='')){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===delimiter&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);out.push(row.splice(0));cell='';}else cell+=c;}if(quoted)throw Error('单元格引号未闭合');row.push(cell);if(row.some(x=>x!==''))out.push(row);return out;}
 const guess=(head=[])=>Object.fromEntries(fields.map(([key,label,aliases])=>[key,head.findIndex(h=>[label,...aliases].some(a=>String(h).trim().toLowerCase()===a.toLowerCase()))]));
 function normalize(matrix,{header=0,mapping=guess(matrix[header]||[]),layout='row',namespace='导入表格'}={}){
  const cases=[],errors=[],seen=new Set(),requirementKeys=['interaction_stop','initial_state','state_observation','forbidden_effects','cleanup'];let current=null;
  const issue=(line,reason)=>errors.push({line,reason});
  matrix.slice(header+1).forEach((row,i)=>{const line=header+i+2;if(!row.some(x=>String(x??'').trim())){current=null;return;}const value=key=>mapping[key]>=0?String(row[mapping[key]]??'').trim():'';const id=value('source_case_id'),title=value('title');
   if(row.some(x=>String(x).includes('[公式无缓存值'))){if(layout==='steps'&&current&&(!id||id===current.source_case_id))current.invalid=true;issue(line,'公式无缓存值，请在原表格计算并保存后重传；所属用例暂不导入');current=null;return;}
   const continuation=layout==='steps'&&current&&((id&&id===current.source_case_id)||(!id&&(!title||title===current.title)));
   if(continuation){if(title&&title!==current.title){current.invalid=true;issue(line,'同一用例编号对应不同名称，所属用例暂不导入');current=null;return;}
    const updates=[];let conflict=false;for(const key of ['objective','preconditions','priority','tags','input','automation_selector',...requirementKeys]){const next=value(key);if(!next)continue;const target=requirementKeys.includes(key)?current.requirements:current,k=key==='automation_selector'?'suggested_selector':key,old=target[k];if(old&&old!==next){issue(line,'同一用例的“'+(fields.find(f=>f[0]===key)?.[1]||key)+'”有不同值，请确认是否为逐步数据；所属用例暂不导入');conflict=true;}else updates.push([target,k,next]);}
    current.source_snapshot.rows.push(row);current.source_rows.push(line);if(conflict){current.invalid=true;current=null;return;}for(const [target,k,v] of updates)target[k]=v;current.steps.push({step_id:'step-'+(current.steps.length+1),action:value('action'),expected:value('expected'),source_row:line});return;
   }
   current=null;if(!title){issue(line,'缺少用例名称，无法确认所属用例');return;}if(id&&seen.has(id)){issue(line,'来源编号重复；多行步骤请选择“同一用例占多行步骤”并确认分组');return;}if(id)seen.add(id);
   current={source_case_id:id,source_namespace:namespace,title,objective:value('objective'),preconditions:value('preconditions'),steps:[{step_id:'step-1',action:value('action'),expected:value('expected'),source_row:line}],priority:value('priority'),tags:value('tags'),input:value('input'),requirements:Object.fromEntries(requirementKeys.map(k=>[k,value(k)])),source_rows:[line],source_snapshot:{header:matrix[header],rows:[row]},suggested_selector:value('automation_selector'),execution_mode:'manual',binding:null};cases.push(current);
  });const candidates=cases.filter(c=>!c.invalid);candidates.forEach(c=>{c.gaps=[];if(!c.steps.some(s=>s.action))c.gaps.push('补操作步骤或输入');if(!c.steps.some(s=>s.expected))c.gaps.push('补预期结果');});return {cases:candidates,errors};
 }
 function match(c,entries,program){const available=entries.filter(e=>e.program_version===program&&!e.disabled);const candidates=c.suggested_selector?available.filter(e=>e.selector===c.suggested_selector):available.filter(e=>(e.case_refs||[]).includes(c.source_namespace+':'+c.source_case_id)&&c.source_case_id);if(candidates.length===1)return {status:'unique',entry:candidates[0],reason:c.suggested_selector?'表格中的明确自动化入口':'来源范围＋用例编号完全一致'};if(candidates.length>1)return {status:'conflict',candidates,reason:'命中多个参数实例或测试入口，请逐条选择'};const names=available.filter(e=>e.title===c.title);return {status:names.length?'suggested':'unmatched',candidates:names,reason:names.length?'名称相同，仅推荐':'没有明确关联标识'};}
 function bind(c,e){if(!e||e.disabled)throw Error('自动化入口不可用');const next=structuredClone(c);next.execution_mode='platform';next.binding={program_version:e.program_version,selector:e.selector,parameter_mapping:[],result_mapping:[],evidence_mapping:[],binding_status:'BOUND',trial_status:'NOT_RUN'};return next;}
 function inputObject(c){return c.base_spec?.inline_inputs|| (c.input?{text:c.input}:{});}
 function inputSources(c){const walk=(x,p='')=>Object.entries(x||{}).flatMap(([k,v])=>{const key=p?p+'.'+k:k;return v&&typeof v==='object'&&!Array.isArray(v)?walk(v,key):[key];});return walk(inputObject(c)).map(p=>'inputs.'+p);}
 function validateBindings(c,entry){const errs=[];if(c.execution_mode==='manual')return errs;if(!c.binding||!entry)return ['未关联可用自动化入口'];if(c.binding.program_version!==entry.program_version||c.binding.selector!==entry.selector)errs.push('自动化固定版本或入口不一致');for(const p of entry.parameters||[])if(p.required&&!c.binding.parameter_mapping.some(m=>m.target===p.key&&m.source))errs.push('缺少参数：'+p.key);for(const m of c.binding.parameter_mapping||[]){if(!m.source.startsWith('inputs.')){errs.push('执行参数只能读取评测输入：'+m.target);continue;}const v=m.source.slice(7).split('.').reduce((o,k)=>o?.[k],inputObject(c));if(v===undefined||v===null||v==='')errs.push('输入来源没有值：'+m.source);else{const p=entry.parameters?.find(p=>p.key===m.target),t=p?.type;if(t&&(['text','string'].includes(t)?typeof v!=='string':t==='number'?typeof v!=='number':t==='boolean'?typeof v!=='boolean':false))errs.push('参数类型不匹配：'+m.target);}}return errs;}
 function importEntries(matrix,program,namespace=''){const h=matrix[0]||[],idx=k=>h.indexOf(k);if(idx('自动化入口')<0||idx('来源用例编号')<0)throw Error('关联表需要“来源用例编号”和“自动化入口”列');const seen=new Map(),entries=[];matrix.slice(1).forEach((r,i)=>{if(!r.some(Boolean))return;const selector=String(r[idx('自动化入口')]||'').trim(),ns=String(r[idx('来源范围')]||namespace).trim(),id=String(r[idx('来源用例编号')]||'').trim();if(!selector||!id||!ns)throw Error('第'+(i+2)+'行缺少来源范围、来源用例编号或自动化入口');const key=ns+':'+id;if(seen.has(key)){if(seen.get(key)!==selector)throw Error('第'+(i+2)+'行同一业务用例对应多个入口：'+key+'；请明确选择参数实例');return;}seen.set(key,selector);entries.push({selector,program_version:program,title:String(r[idx('用例名称')]||selector),case_refs:[key],parameters:[]});});return entries;}
 function toDraft(c){const d=AssetCatalog.create('case');d.name=c.title;d.source=c.source_namespace+' / '+(c.source_case_id||'原行'+c.source_rows.join(','));d.spec={...d.spec,...(c.base_spec||{}),objective:c.objective||c.title,source_case_id:c.source_case_id,source_namespace:c.source_namespace,source_rows:c.source_rows,execution_mode:c.execution_mode,object_type:c.object_type||c.base_spec?.object_type||'agent',case_elements:c.case_elements??c.base_spec?.case_elements??[],interaction_stop:c.requirements?.interaction_stop??c.base_spec?.interaction_stop??'',initial_state:c.requirements?.initial_state??c.base_spec?.initial_state??'',state_observation:c.requirements?.state_observation??c.base_spec?.state_observation??'',forbidden_effects:c.requirements?.forbidden_effects!==undefined?c.requirements.forbidden_effects.split('\n').filter(x=>x.trim()):c.base_spec?.forbidden_effects||[],cleanup:c.requirements?.cleanup!==undefined?c.requirements.cleanup.split('\n').filter(x=>x.trim()):c.base_spec?.cleanup||[],source_snapshot:c.source_snapshot||{},manual_steps:c.steps.map(s=>({step_id:s.step_id,action_text:s.action})),inline_inputs:c.base_spec?.inline_inputs|| (c.input?{text:c.input}:{}),inline_expected:{...(c.base_spec?.inline_expected||{}),steps:c.steps.map(s=>({step_id:s.step_id,text:s.expected}))},preconditions:c.preconditions?c.preconditions.split('\n').filter(x=>x.trim()):[],priority:c.priority,tags:c.tags?c.tags.split(/[,，;；]/).map(s=>s.trim()):[],steps:c.base_spec?.steps||[],metric_versions:c.base_spec?.metric_versions||[],automation:c.binding||{}};return d;}
 return {fields,parse,guess,normalize,match,bind,inputObject,inputSources,validateBindings,importEntries,toDraft};
})();
if(typeof module!=='undefined')module.exports=CaseImport;
;
'use strict';
// Minimal offline OOXML reader: values only; formulas, macros and external links are not executed.
const CaseWorkbook=(()=>{
 async function unzip(buffer,keep){const b=new Uint8Array(buffer),d=new DataView(buffer);let end=-1;for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(d.getUint32(i,true)===0x06054b50){end=i;break;}if(end<0)throw Error(keep?'不是可读取的 zip':'不是可读取的xlsx工作簿');const out={};let pos=d.getUint32(end+16,true),total=0;for(let k=0;k<d.getUint16(end+10,true);k++){if(d.getUint32(pos,true)!==0x02014b50)throw Error(keep?'压缩包目录损坏':'工作簿目录损坏');const method=d.getUint16(pos+10,true),size=d.getUint32(pos+20,true),full=d.getUint32(pos+24,true),nl=d.getUint16(pos+28,true),xl=d.getUint16(pos+30,true),cl=d.getUint16(pos+32,true),off=d.getUint32(pos+42,true),name=new TextDecoder().decode(b.slice(pos+46,pos+46+nl));pos+=46+nl+xl+cl;total+=full;if(total>30*1024*1024)throw Error('解压内容超过30MB，请缩小导入工作表');if(!(keep?keep(name):name.endsWith('.xml')||name.endsWith('.rels')))continue;const begin=off+30+d.getUint16(off+26,true)+d.getUint16(off+28,true),compressed=b.slice(begin,begin+size);let raw;if(method===0)raw=compressed;else if(method===8){if(typeof DecompressionStream==='undefined')throw Error('浏览器不支持xlsx解压，请复制表格内容或导出CSV');raw=new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());}else throw Error('工作簿压缩方式不支持');out[name]=new TextDecoder().decode(raw);}return out;}
 const xml=s=>{const d=new DOMParser().parseFromString(s||'', 'application/xml');if(d.querySelector('parsererror'))throw Error('工作簿XML无法解析');return d;};
 async function read(buffer){if(buffer.byteLength>10*1024*1024)throw Error('本地原型支持10MB以内xlsx；可选择较小范围导出');const files=await unzip(buffer),workbook=xml(files['xl/workbook.xml']),rels=xml(files['xl/_rels/workbook.xml.rels']),shared=files['xl/sharedStrings.xml']?[...xml(files['xl/sharedStrings.xml']).getElementsByTagName('si')].map(x=>[...x.getElementsByTagName('t')].map(t=>t.textContent).join('')):[];return [...workbook.getElementsByTagName('sheet')].map(sh=>{const id=sh.getAttribute('r:id'),rel=[...rels.getElementsByTagName('Relationship')].find(x=>x.getAttribute('Id')===id);let target=rel?.getAttribute('Target')||'';if(target.startsWith('/'))target=target.slice(1);else target='xl/'+target.replace(/^\.\//,'');if(!files[target])throw Error('找不到工作表：'+sh.getAttribute('name'));const sheet=xml(files[target]),rows=[];for(const row of sheet.getElementsByTagName('row')){const n=Number(row.getAttribute('r'))||rows.length+1,vals=[];for(const c of row.getElementsByTagName('c')){const letters=(c.getAttribute('r')||'A').match(/^[A-Z]+/)[0];let col=0;for(const a of letters)col=col*26+a.charCodeAt(0)-64;const v=c.getElementsByTagName('v')[0]?.textContent;let value=c.getAttribute('t')==='s'?shared[Number(v)]:c.getAttribute('t')==='inlineStr'?[...c.getElementsByTagName('t')].map(x=>x.textContent).join(''):v||'';if(c.getElementsByTagName('f').length&&v===undefined)value='[公式无缓存值，请先在表格中计算并保存]';vals[col-1]=value;}rows[n-1]=vals;}return {name:sh.getAttribute('name'),rows:Array.from({length:rows.length},(_,i)=>rows[i]||[]),merges:[...sheet.getElementsByTagName('mergeCell')].map(x=>x.getAttribute('ref'))};});}
 return {read,unzip};
})();
if(typeof module!=='undefined')module.exports=CaseWorkbook;
;
'use strict';
// R12：AI 辅助的原型模拟。全部建议由本地规则生成，不发起网络请求；用于演示交互与状态，不代表真实模型效果。
const AIAssist=(()=>{
 const MODEL='演示助手 demo-assist@1（本地规则模拟）';
 const CONF={high:'高',mid:'中',low:'低'};
 const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const B=(t,a,attrs='',cls='')=>`<button type="button" class="${cls}" data-act="ai-${a}" ${attrs}>${t}</button>`;
 const badge=(t,cls='')=>`<span class="ai-badge ${cls}">${E(t)}</span>`;
 const conf=c=>badge('置信度 '+CONF[c],c);
 const short=v=>{const s=typeof v==='object'&&v!==null?JSON.stringify(v):String(v??'');return s.length>24?s.slice(0,24)+'…':s;};
 const norm=s=>String(s??'').trim().toLowerCase();

 // ---- 状态与建议记录 ----
 function init(st){const a=st.ai||={};a.enabled??=true;a.open??=false;a.tab||='help';a.log||=[];a.chat||=[];a.ignored||=[];a.seq??=0;return a;}
 function log(st,rec){const a=init(st),id='SG-'+String(++a.seq).padStart(3,'0');a.log.push({id,at:new Date().toISOString(),model:MODEL,by:'demo-evaluator',...rec});if(a.log.length>200)a.log.splice(0,a.log.length-200);return id;}
 function decide(st,id,decision){const r=init(st).log.find(x=>x.id===id);if(r){r.decision=decision;r.decided_at=new Date().toISOString();}}
 const on=st=>init(st).enabled;
 const ignored=(st,key)=>init(st).ignored.includes(key);

 // ---- 来源标记：pending 待确认 / confirmed 已确认 / edited 已人工修改 ----
 const markText={pending:'AI 起草 · 待确认',confirmed:'AI 起草 · 已确认',edited:'AI 起草 · 已人工修改'};
 const markBadgeOf=m=>m?' '+badge(markText[m.status],m.status):'';
 const pending=marks=>Object.entries(marks||{}).filter(([,m])=>m.status==='pending');
 function touch(holder,key){const m=holder?.ai_marks?.[key];if(m&&m.status!=='edited'){m.status='edited';m.by='demo-evaluator';m.at=new Date().toISOString();}}
 const markBadge=(holder,key)=>markBadgeOf(holder?.ai_marks?.[key]);

 // ---- 数据集：字段用途建议 ----
 const ROLE_RULES=[
  {role:'reference',strong:/^(gold|gold_answer|expected|expected_answer|reference|ground_truth|label|参考答案|标准答案|真值|金标)$/i,weak:/gold|answer|expected|truth|参考|答案|真值|预期|标注/i,why:'名称像参考答案或标注'},
  {role:'reference',strong:null,weak:/^(page|citation|页码|出处|原文位置|参考出处)$/i,why:'名称像参考出处，通常用于核对引用'},
  {role:'source',strong:/^(id|no|case_?no|case_?id|sample_?id|编号|序号|用例编号|来源编号)$/i,weak:null,why:'名称像来源编号'},
  {role:'group',strong:/^(group|source_group|session_id|doc_id|分组|关联分组)$/i,weak:/group|分组|session|会话/i,why:'名称像关联分组'},
  {role:'metadata',strong:/^(category|tag|tags|difficulty|priority|类别|标签|难度|优先级|业务类别)$/i,weak:/categor|tag|类别|标签|难度|优先级/i,why:'名称像样本标签'}];
 function roleFor(name){name=String(name??'').trim();for(const r of ROLE_RULES)if(r.strong?.test(name))return {role:r.role,confidence:'high',why:r.why};for(const r of ROLE_RULES)if(r.weak?.test(name))return {role:r.role,confidence:'mid',why:r.why};return null;}
 function fieldRoles(fields,sample){const taken=new Set(fields.map(f=>f.role)),out=[];for(const f of fields){const hit=roleFor(f.key)||roleFor(f.label);if(!hit||hit.role===f.role)continue;if(['source','group'].includes(hit.role)){if(f.type!=='text'||taken.has(hit.role))continue;taken.add(hit.role);}const v=sample?.[f.key];out.push({key:'role|'+f.key+'|'+hit.role,field:f.key,label:f.label,current:f.role,role:hit.role,confidence:hit.confidence,basis:hit.why+'：“'+f.key+'”'+(v!==undefined&&v!==''?'；示例值“'+short(v)+'”':'')});}return out;}

 // ---- 数据集：列对应与转换建议 ----
 const CONCEPTS=[['问题','提问','query','question','ask','prompt','user_query','q'],['参考答案','标准答案','gold','gold_answer','answer','expected_answer','correct_answer','reference','ans'],['来源编号','编号','序号','id','no','case_no','case_id','sample_id'],['原文位置','页码','出处','参考出处','page','citation','expected_source'],['文件','附件','输入 pdf','pdf','document','doc','file','attachment'],['回答语言','语言','language','lang'],['业务类别','类别','分类','category','tag'],['关联分组','分组','group','source_group']];
 const conceptOf=name=>CONCEPTS.findIndex(list=>list.includes(norm(name)));
 function columnMapping(fields,rules,paths,sample){const top=paths.filter(p=>!/[.\[]/.test(p)),present=p=>!!p&&paths.includes(p),used=new Set(rules.map(r=>r.source).filter(present)),out=[];
  rules.forEach((r,i)=>{const f=fields.find(x=>x.key===r.target);if(!f)return;
   if(!present(r.source)){const concept=Math.max(conceptOf(f.key),conceptOf(f.label)),free=top.filter(p=>!used.has(p));let cands=concept>=0?free.filter(p=>conceptOf(p)===concept):[],confidence='high',why='列名与“'+f.label+'”同义';
    if(!cands.length){const names=[norm(f.key),norm(f.label)].filter(x=>x.length>1);cands=free.filter(p=>{const n=norm(p);return n.length>1&&names.some(x=>x.includes(n)||n.includes(x));});confidence='mid';why='列名与“'+f.label+'”部分相同';}
    if(cands.length===1){used.add(cands[0]);out.push({key:'map|'+r.target+'|source|'+cands[0],row:i,label:f.label,prop:'source',value:cands[0],text:'来源取“'+cands[0]+'”',confidence,basis:why+'；示例值“'+short(sample?.[cands[0]])+'”'});}
    else if(cands.length>1)out.push({key:'map|'+r.target+'|multi',row:i,label:f.label,prop:null,text:'有 '+cands.length+' 列都像“'+f.label+'”',confidence:'low',basis:cands.join('、')+'。无法区分，请手工选择'});
    return;}
   let v;try{v=GenericAssets.get(sample,r.source);}catch{}
   let t=null,why='';
   if(['array','object'].includes(f.type)&&typeof v==='string'&&r.transform!=='json'){t='json';why='单元格内容是 JSON 文本，目标是'+GenericAssets.types[f.type];}
   else if(['number','integer'].includes(f.type)&&typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))&&r.transform==='identity'){t='number';why='示例值“'+short(v)+'”是文本形式的数字';}
   else if(/_ms$|毫秒/.test(f.key+f.label)&&/(_s|秒)$/.test(r.source)&&r.transform!=='seconds_ms'){t='seconds_ms';why='来源列按秒计，目标字段按毫秒计';}
   if(t)out.push({key:'map|'+r.target+'|transform|'+t,row:i,label:f.label,prop:'transform',value:t,text:'转换改为“'+GenericAssets.transforms[t]+'”',confidence:t==='seconds_ms'?'mid':'high',basis:why});
  });return out;}
 function mappingFindings(fields,rules,paths){const out=[];for(const r of rules){const f=fields.find(x=>x.key===r.target);if(!f||!r.source||!paths.includes(r.source))continue;if(f.role==='input'&&roleFor(r.source.split('.')[0])?.role==='reference')out.push('来源列“'+r.source+'”看起来是参考答案，却对应到评测输入“'+f.label+'”。评测输入会进入对象请求；如果它确实是答案，请改为对应独立参考字段。');}return out;}

 // ---- 用例：一段文字整理成用例 ----
 const SAMPLE_TEXTS=['用户已收到携宠推荐卡片。点击“拒绝”。观察窗口内车控指令下行消息数应为0。','打开导航，输入目的地“北京南站”。点击开始导航。'];
 function textToCase(text){const parts=String(text).split(/[。；;\n]+/).map(s=>s.trim().replace(/^[\d一二三四五六七八九十]+[、.．)）]\s*/,'')).filter(Boolean),pre=[],steps=[],exp=[];
  for(const s of parts){if(/^(前置|前提|假设|当前)|已(收到|上传|登录|开启|打开|完成|提出|具备|关闭)|的前提下|状态下/.test(s))pre.push(s.replace(/^(前置条件|前提条件|前置|前提)[:：]?/,''));else if(/应(?!用)|不得|不能|不执行|不出现|预期|期望|必须|等于/.test(s))exp.push(s.replace(/^(预期结果|预期|期望)[:：]?/,''));else steps.push(s.replace(/^(操作步骤|操作|步骤)[:：]?/,''));}
  const head=(steps[0]||parts[0]||'').slice(0,18),title=head+(exp[0]?'：'+exp[0].slice(0,20):'');
  return {title,preconditions:pre.join('\n'),action:steps.join('\n'),expected:exp.join('\n'),questions:exp.length?[]:['这段文字里没有成功条件。预期结果是业务事实，请向业务负责人确认；AI 不代填。']};}
 const NEW_KEYS=['title','preconditions','action','expected','input'];
 const CASE_LABEL={title:'用例名称',preconditions:'前置条件',action:'第 1 步操作',expected:'第 1 步预期',input:'测试输入'};
 const newMark=(w,i)=>markBadgeOf(w.ai_new_marks?.[i]);
 function touchNew(w,i){const m=w.ai_new_marks?.[i];if(m&&m.status!=='edited')m.status='edited';}
 function carryNewMarks(w){const marks=w.ai_new_marks||{},c=w.cases?.[0];if(!c)return;c.ai_marks={};for(const [i,m]of Object.entries(marks))if(String(c[NEW_KEYS[i]]??c.steps?.[0]?.[NEW_KEYS[i]]??'').trim())c.ai_marks[NEW_KEYS[i]]={...m};w.ai_new_marks={};w.ai_case_preview=null;}
 function caseDraftBox(st,w){if(!on(st))return '';const p=w.ai_case_preview,rows=p?[['用例名称',p.title],['前置条件',p.preconditions],['操作步骤',p.action],['预期结果',p.expected]]:[];
  return `<div class="ai-panel ai-inline"><div class="ai-panel-head"><strong>✦ AI 辅助 · 把一段文字整理成用例</strong><span class="hint">可选</span></div><p class="hint">粘贴需求描述或口述记录。AI 只拆出文字里已有的内容，填入空白字段，不覆盖你已填的内容。</p><textarea id="ai-case-text" rows="2" aria-label="要整理的文字" placeholder="例如：用户已收到携宠推荐卡片。点击“拒绝”。观察窗口内车控指令下行消息数应为0。">${E(w.ai_case_text||'')}</textarea><div class="actions">${B('整理并预览','case-draft')}${B('用示例文字','case-sample-text')}</div>${p?`<div class="ai-card"><div class="ai-card-head"><strong>整理结果</strong>${conf(p.questions.length?'mid':'high')}</div><p class="hint">依据：按句拆分。含“已…”的句子归前置条件，含“应／不得”的归预期结果，其余归操作步骤。</p><dl class="ai-kv">${rows.map(([l,v])=>`<dt>${l}</dt><dd>${v?E(v).replace(/\n/g,'<br>'):'<em>文字里没有</em>'}</dd>`).join('')}</dl>${p.questions.map(q=>`<p class="ai-question">需要确认：${E(q)}</p>`).join('')}${p.filled!==undefined?`<p class="hint">已填入 ${p.filled} 个空白字段，标为“AI 起草 · 待确认”。请在下方核对或修改。</p>`:`<div class="actions">${B('填入空白字段','case-fill','','primary')}${B('忽略','case-dismiss')}</div>`}</div>`:''}</div>`;}

 // ---- 用例：表格列对应建议 ----
 const CASE_HINTS={source_case_id:['编号','序号','id'],title:['名称','标题','场景','用例'],objective:['目的','目标'],preconditions:['前置','前提'],action:['步骤','操作','动作','执行'],expected:['预期','期望'],input:['输入','提问','问题','数据'],priority:['优先','等级','级别','priority'],tags:['模块','标签','分类']};
 const CASE_BASIC=['source_case_id','title','preconditions','action','expected','input'];
 const hintHit=(h,word)=>/^[a-z]+$/.test(word)?new RegExp('(^|[^a-z])'+word+'($|[^a-z])').test(norm(h)):norm(h).includes(word);
 function caseColumns(w){const head=w.matrix?.[w.header]||[],usedCols=new Set(Object.values(w.mapping||{}).filter(i=>i>=0)),unmapped=k=>(w.mapping?.[k]??-1)<0,out=[];
  const hits=k=>head.map((h,i)=>({h:String(h||''),i})).filter(x=>x.h&&!usedCols.has(x.i)&&CASE_HINTS[k].some(word=>hintHit(x.h,word)));
  for(const k of Object.keys(CASE_HINTS)){if(!unmapped(k))continue;const c=hits(k);if(!c.length)continue;const label=CaseImport.fields.find(f=>f[0]===k)?.[1]||k;
   if(c.length>1){out.push({key:'cmap|'+k+'|multi',field:k,label,col:null,confidence:'low',text:'有 '+c.length+' 列都像这个字段',basis:c.map(x=>x.h).join('、')+'。无法区分，请手工选择'});continue;}
   const shared=Object.keys(CASE_HINTS).some(o=>o!==k&&unmapped(o)&&hits(o).some(x=>x.i===c[0].i));
   out.push({key:'cmap|'+k+'|'+c[0].h,field:k,label,col:c[0].i,header:c[0].h,confidence:shared?'mid':'high',text:'取自“'+c[0].h+'”',basis:'列名含“'+CASE_HINTS[k].find(word=>hintHit(c[0].h,word))+'”'+(shared?'；该列也可能是其他字段':'')+'；第一条数据“'+short(w.matrix[w.header+1]?.[c[0].i])+'”'});}
  return out;}
 function caseMapping(st,w){if(!st||!on(st)||!w.matrix)return {any:false,cells:{},bar:''};const list=caseColumns(w).filter(s=>!ignored(st,s.key)),cells={};
  for(const s of list)cells[s.field]=`<div class="ai-sug"><strong>${E(s.text)}</strong> ${conf(s.confidence)}<small>${E(s.basis)}</small>${s.col!==null?'<span class="ai-actions">'+B('采纳','cmap-adopt',`data-key="${E(s.key)}"`)+B('忽略','ignore',`data-key="${E(s.key)}"`)+'</span>':''}</div>`;
  const high=list.filter(s=>s.col!==null&&s.confidence==='high'),other=list.filter(s=>!CASE_BASIC.includes(s.field)).length;
  return {any:list.length>0,cells,bar:list.length?`<div class="ai-bar"><span>✦ AI 建议了 ${list.length} 项列对应${other?'，其中 '+other+' 项在“其他字段”里':''}。采纳后在下一步逐条核对用例内容。</span>${high.length?B('采纳全部高置信项（'+high.length+'）','cmap-adopt-all'):''}</div>`:''};}

 // ---- 用例：核对页的标记与检查发现 ----
 function caseMarksStrip(w,i){const list=pending(w.cases[i]?.ai_marks);if(!list.length)return '';return `<div class="ai-bar warn"><span>本例有 ${list.length} 项 AI 起草内容待确认：</span>${list.map(([k])=>`<span class="ai-chip">${CASE_LABEL[k]||E(k)}${B('确认','case-confirm',`data-index="${i}" data-key="${E(k)}"`)}</span>`).join('')}<span class="hint">逐项确认或直接修改；全部处理后才能发布。</span></div>`;}
 function caseFindings(st,w,i){if(!st||!on(st))return '';const c=w.cases[i];if(!c)return '';const out=[];
  (c.steps||[]).forEach((s,j)=>{const e=String(s.expected||'').trim();if(!e)out.push({text:'第 '+(j+1)+' 步没有预期结果。预期是业务事实，AI 不代填；可以先保存草稿，发布前请业务负责人补齐。'});else if(e.length<8&&/正常|正确|成功|符合预期|无异常|ok/i.test(e))out.push({text:'第 '+(j+1)+' 步的预期“'+e+'”无法直接判定。建议写成可观察的结果，例如具体数值、文案或状态。'});});
  const text=(c.steps||[]).map(s=>s.expected).join(' '),key='celem|'+(c.source_case_id||c.title)+'|constraints';
  if(/不得|不应|不执行|禁止|为\s*0|不出现/.test(text)&&!(c.case_elements||[]).includes('constraints')&&!ignored(st,key))out.push({text:'预期里有禁止性结果。勾选“授权、禁止结果与恢复”并填写禁止结果和结束后的恢复，执行时才会单独检查。',act:B('勾选并展开','case-element',`data-index="${i}" data-el="constraints" data-key="${E(key)}"`)+B('忽略','ignore',`data-key="${E(key)}"`)});
  if(!out.length)return '';
  return `<div class="ai-check"><h4>✦ AI 检查发现 <small>只提示，不影响保存</small></h4><ul>${out.map(o=>`<li><span>${E(o.text)}</span>${o.act?'<span class="ai-actions">'+o.act+'</span>':''}</li>`).join('')}</ul></div>`;}

 // ---- 用例：自动化匹配说明与参数来源建议 ----
 const entryParam=e=>{const p=e.parameter_label||e.selector?.match(/\[([^\]]+)\]$/)?.[1];return ({portrait:'纵向版式',landscape:'横向版式'}[p])||p||e.selector;};
 function matchReason(st,w,i){const m=w.matches?.[i],c=w.cases[i];if(!on(st)||!m||c.binding||c.keep_manual)return '';let t='依据：'+m.reason;
  if(['suggested','conflict'].includes(m.status)&&m.candidates?.length>1)t='✦ AI 说明：有 '+m.candidates.length+' 个入口与本例对应（'+m.candidates.map(entryParam).join('、')+'），用例内容里没有可区分的信息，AI 不替你选。请选择其一，或保留人工执行。';
  else if(m.status==='suggested')t='✦ AI 说明：只有名称相同，没有编号对应，置信度低。请核对后手工选择。';
  else if(m.status==='unmatched')t='依据：没有找到编号或名称对应的入口';
  return `<small class="ai-reason">${E(t)}</small>`;}
 function paramList(st,w){const out=[];w.cases.forEach((c,i)=>{if(!c.binding)return;const e=w.entries.find(e=>e.selector===c.binding.selector&&e.program_version===c.binding.program_version),sources=CaseImport.inputSources(c);
   for(const p of e?.parameters||[]){if(c.binding.parameter_mapping.some(m=>m.target===p.key&&m.source))continue;let source=null,why='';
    if(sources.includes('inputs.'+p.key)){source='inputs.'+p.key;why='输入字段与参数同名';}else if(sources.length===1){source=sources[0];why='本例只有一个输入来源';}
    if(!source)continue;const key='param|'+(c.source_case_id||c.title)+'|'+p.key+'|'+source;if(ignored(st,key))continue;
    const val=source.slice(7).split('.').reduce((o,k)=>o?.[k],CaseImport.inputObject(c));
    out.push({key,index:i,target:p.key,source,label:p.label||({question:'问题'}[p.key])||p.key,title:c.title,confidence:'high',basis:why+'；值“'+short(val)+'”'});}});return out;}
 function paramBar(st,w){if(!on(st))return '';const list=paramList(st,w);if(!list.length)return '';
  return `<div class="ai-panel"><div class="ai-panel-head"><strong>✦ AI 建议 · 参数来源</strong><span class="hint">${list.length} 项</span><span class="spacer"></span>${B('采纳全部高置信项（'+list.length+'）','param-adopt-all')}</div><p class="hint">只从本例的评测输入里取值；预期和参考不会作为参数来源。保存时仍由规则检查参数是否齐全。</p><ul class="ai-list">${list.map(s=>`<li><span><strong>${E(s.title)}</strong>：“${E(s.label)}”取自“${s.source==='inputs.text'?'本例测试输入':E(s.source.slice(7))}” ${conf(s.confidence)}<small>${E(s.basis)}</small></span><span class="ai-actions">${B('采纳','param-adopt',`data-key="${E(s.key)}"`)}${B('忽略','ignore',`data-key="${E(s.key)}"`)}</span></li>`).join('')}</ul></div>`;}

 // ---- 任务：规则检查的解释、失败归因 ----
 const EXPLAIN=[
  [/选择数据和对象接入版本/,'任务还没有选数据集或对象接入版本。','到②选择数据集；对象接入版本在①选择。',1],
  [/需要独立参考/,'评分输入映射读取了独立参考，但当前数据集没有关联的参考版本。','到②选择独立参考；或回数据集补参考字段后发布新版本。',1],
  [/请选择有效指标版本/,'还没有勾选评测指标。','到②至少勾选一个指标。',1],
  [/评分器不支持所选指标版本/,'所选指标不在评分器声明的对应指标里。','换成评分器支持的指标；或请评分能力负责人发布评分器新版本。',1],
  [/门禁与统计规则需要的指标未全部选择/,'门禁里的必测指标没有全部勾选。','到②补选指标，或换一个门禁与统计规则。',1],
  [/执行器未声明支持所选适配器版本/,'所选适配器不在执行器声明的可配合版本里。','请平台研发发布执行器新修订并声明兼容；或改选执行器支持的适配器版本。',1],
  [/人工执行|外部派工/,'所选用例不是平台自动执行，本页的离线试评不能运行它。','改用人工执行并回传记录，或换成已关联自动化的用例。',1],
  [/需外部实现联调/,'所选评分器不是规则评分，本页的离线试评无法运行它。','在评分服务完成联调；或先用规则评分器试评。',1],
  [/请选择(.+)/,'执行或评分能力没有选全。','到②补选；没有可用版本时点“缺少：补建”。',1],
  [/版本不可用或类型不符|已停用/,'引用的版本已停用或类型不对。','到②改选可用版本。',1],
  [/指标缺少(实际值|参考)映射|评分来源没有返回字段映射/,'评分器的输入映射与指标或返回映射对不上。','请评分能力负责人修正评分输入映射，发布评分器新版本。',null],
  [/缺少来源|必填|不能为空|存在未定义字段/,'有样本的评测输入与对象请求字段对不上。','回数据集补齐该字段；字段名不一致时请技术负责人调整请求映射。',null],
  [/缺少参考|重复参考/,'有样本的参考缺失或重复。','回数据集为该样本补参考，再发布新版本。',null],
  [/不能读取|只能来自|只能读取/,'映射读取了不允许的数据域，例如把参考当作输入。这是隔离规则，不能绕过。','请技术负责人或评分能力负责人修正映射后发布新版本。',null]];
 function explainError(msg){for(const [re,why,fix,step]of EXPLAIN)if(re.test(msg))return {why,fix,step};return {why:'这是规则检查的原文，AI 没有更多解释。',fix:'按原文提示处理；仍不清楚时联系对应资产的负责人。',step:null};}
 const strip=s=>String(s).replace(/[\s，。、；：,.;:！!？?（）()“”"'／/]/g,'').toLowerCase();
 function attribute(result){const rows=[];for(const it of result?.items||[]){if(it.status==='PASS')continue;const a=it.actual,e=it.expected;let cause,basis;
   if(it.status==='UNKNOWN'){if(a===null||a===undefined){cause='适配器（返回映射）';basis='实际结果里没有这一项。先核对返回映射是否取到了对象返回的对应字段；对象确实没有返回时归为对象。';}else if(e===null||e===undefined){cause='数据（参考缺失）';basis='这条样本没有对应的参考值。回数据集补参考，或确认该指标是否需要参考。';}else{cause='适配器或数据（类型）';basis=(it.reason||'类型不正确')+'：实际“'+short(a)+'”，参考“'+short(e)+'”。';}}
   else if(typeof a==='string'&&typeof e==='string'&&strip(a)&&strip(e)&&(strip(a).includes(strip(e))||strip(e).includes(strip(a)))){cause='评分器（比对方式）';basis='实际“'+short(a)+'”与参考“'+short(e)+'”内容相近但不逐字相同，逐字比对会判失败。可请评分能力负责人调整比对方式。';}
   else{cause='对象（输出不符）';basis='实际“'+short(a)+'”与参考“'+short(e)+'”不一致。如果参考本身有误，归为数据。';}
   rows.push({name:it.name,status:it.status,cause,basis});}return rows;}

 return {MODEL,CONF,E,B,badge,conf,short,norm,init,log,decide,on,ignored,markText,markBadge,markBadgeOf,pending,touch,roleFor,fieldRoles,CONCEPTS,conceptOf,columnMapping,mappingFindings,SAMPLE_TEXTS,textToCase,NEW_KEYS,CASE_LABEL,newMark,touchNew,carryNewMarks,caseDraftBox,caseColumns,caseMapping,caseMarksStrip,caseFindings,matchReason,paramList,paramBar,explainError,attribute};
})();
if(typeof module!=='undefined')module.exports=AIAssist;
;
'use strict';
// R13：评测方案的纯逻辑。解析需求、齐套检查、分组、评分口径、对话改动、比对计分。
// 不依赖页面。页面识别、网页操作和文件比对的结果来自下面的合成数据，不访问任何 Agent。
const AIPlan=(()=>{
 const DIMS=[['text','文本准确率','文本'],['table','表格准确率','表格'],['image','图片准确率','图片']];
 const STATUS={ready:'可测',dup:'待处理：输入与参照物相同',missing:'缺材料',format:'格式不符',broken:'对象异常'};
 const OUTPUT={pptx:'PPTX',docx:'DOCX',xlsx:'XLSX'};
 const PAGE_UNIT={pptx:'页',docx:'章节',xlsx:'工作表'};
 const STEPS=['① 说需求','② 确认方案','③ 试评并保存配方','④ 批量运行','⑤ 报告与缺陷清单'];
 const MARKS={objects:'对象清单与材料对应',groups:'分组',weights:'评分维度与权重',limit:'效率线'};
 const DECISION={skip:'暂不评测',replace:'已改选参照物',substitute:'使用替代参照物（材料受限）'};
 const SAMPLE_DIR='/评测材料/文档生成批次-示例/';
 const SAMPLE_TEXT=['评测一批文档生成 Agent。每个 Agent 是一个内网网页：上传输入文件，点生成，得到一份 PPTX、DOCX 或 XLSX。',
  '把生成的文件和参照物比对，给出每个 Agent 的准确率、缺陷清单和报告。',
  '评分口径按现在的做法：综合准确率 = 文本 40% + 表格 40% + 图片 20%，另外看页面完整性；生成超过 10 分钟算效率不达标。缺陷分严重、中等、轻微。',
  '材料目录：'+SAMPLE_DIR,
  '',
  '编号 | 对象 | 地址 | 输入文件 | 参照物',
  'A-01 | 项目周报生成 | agent.example.internal/task-101/ | 周报数据.xlsx；周报模板.pptx | 项目周报-参照.pptx',
  'A-02 | 质量月报生成 | agent.example.internal/task-102/ | 质量数据.xlsx；月报模板.pptx | 质量月报-参照.pptx',
  'A-03 | 试验大纲生成 | agent.example.internal/task-103/ | 试验需求.docx | 试验大纲-参照.docx',
  'A-04 | 零部件清单汇总 | agent.example.internal/task-104/ | BOM明细.xlsx；清单模板.xlsx | 清单模板.xlsx',
  'A-05 | 评审纪要生成 | agent.example.internal/task-105/ | 会议记录.docx | （无）',
  'A-06 | 成本分析表生成 | agent.example.internal/task-106/ | 成本数据.pdf；分析模板.xlsx | 成本分析-参照.xlsx',
  'A-07 | 竞品对比报告生成 | agent.example.internal/task-107/ | 竞品资料.xlsx；报告模板.pptx | 竞品对比-参照.pptx'].join('\n');
 // 需求里只给清单链接时用的合成来源。原型不联网：可读的表格或文档链接一律返回这张合成清单，列名仿照真实清单。
 const SAMPLE_LINK='docs.example.internal/base/doc-agent-list?table=待测评Agent';
 const SAMPLE_LINK_TEXT=SAMPLE_LINK+' 你看下这种评测任务：根据 Agent 地址访问 Agent，识别需要输入哪些内容，输入文件在“输入”列。按需求上传文件，Agent 执行后输出指定的文件。把输出结果跟“参照物”列的参考文件比对，按“参考测试报告”里的指标和维度评测，输出评测结果、准确率和报告。这类相同类型的 Agent，怎么高效地批量评测？';
 const SOURCE={title:'待测评 Agent（示例）',dir:SAMPLE_DIR,report:'文档生成评测报告-样例.docx',
  notes:'综合准确率 = 文本 40% + 表格 40% + 图片 20%，另看页面完整性；生成超过 10 分钟算效率不达标。缺陷分严重、中等、轻微。',
  columns:[['编号','对象编号'],['交付物名称','对象名称'],['Agent 地址','访问地址。执行节点只访问这些地址'],['输入','评测输入：要上传到页面的文件'],['参照物','独立参考：只交给评分器，操作页面的一侧读不到'],['需求文档','产物要求的依据'],['参考测试报告','评分口径的来源：维度、权重、效率线'],['测试分数、测试结果、缺陷清单','结果列。不读取，也不回写；结果在批次页导出']],
  table:SAMPLE_TEXT.slice(SAMPLE_TEXT.indexOf('编号 |')).replace('编号 | 对象 | 地址 | 输入文件 | 参照物','编号 | 交付物名称 | Agent 地址 | 输入 | 参照物')};
 // 合成的页面识别结果：每个页面有哪些上传项、产物类型、探测时的现象。
 const two=(a,b,x,y)=>[{label:a,accept:[x]},{label:b,accept:[y]}];
 const PAGES={
  'task-101':{title:'项目周报生成',uploads:two('数据表','报告模板','.xlsx','.pptx'),output:'pptx'},
  'task-102':{title:'质量月报生成助手',uploads:two('数据表','报告模板','.xlsx','.pptx'),output:'pptx'},
  'task-103':{title:'试验大纲生成',uploads:[{label:'需求文档',accept:['.docx','.pdf']}],output:'docx'},
  'task-104':{title:'零部件清单汇总',uploads:two('明细表','汇总模板','.xlsx','.xlsx'),output:'xlsx'},
  'task-105':{title:'评审纪要生成',uploads:[{label:'会议记录',accept:['.docx','.txt']}],output:'docx'},
  'task-106':{title:'成本分析表生成',uploads:two('成本数据','分析模板','.xlsx','.xlsx'),output:'xlsx'},
  'task-107':{title:'竞品对比报告生成',uploads:two('数据表','报告模板','.xlsx','.pptx'),output:'pptx',error:'生成入口返回 HTTP 404'}};
 const EXTRA={[SAMPLE_DIR]:['清单汇总-参照.xlsx','纪要模板样例.docx']};
 // 合成的比对结果：[一致数, 参照物中的数量]；duration 为分钟。
 const COMPARE={
  'task-101':{text:[112,125],table:[402,456],image:[3,3],pages:[18,18],duration:6.2},
  'task-102':{text:[61,98],table:[150,260],image:[1,4],pages:[12,14],duration:21.5},
  'task-103':{text:[204,221],table:[36,40],image:[0,0],pages:[9,9],duration:4.1},
  'task-104':{text:[0,0],table:[1180,1264],image:[0,0],pages:[3,3],duration:2.8},
  'task-105':{text:[40,160],table:[5,30],image:[0,0],pages:[6,9],duration:5.0}};
 const GENERIC={text:[90,100],table:[45,50],image:[0,0],pages:[10,10],duration:5.0};
 const DEFECTS={
  'task-101':[['中等','第 7 页表格“本周完成率”一列有 12 个单元格与参照物不一致','差异明细：表格，第 7 页'],['轻微','第 3 页标题的字号与参照物不同','差异明细：版式，第 3 页']],
  'task-102':[['严重','缺少第 13、14 页','页面完整性 12/14'],['中等','第 2、9 页的日期填成了生成当天，参照物是报告期的最后一天','差异明细：文本，第 2、9 页'],['中等','第 5 页保留了模板里的填写说明','差异明细：文本，第 5 页'],['中等','参照物有 4 张图，产物只生成了 1 张','差异明细：图片']],
  'task-103':[['轻微','第 4 节的表格有 4 个单元格与参照物不一致','差异明细：表格，第 4 节'],['轻微','目录的页码格式与参照物不同','差异明细：版式，目录']],
  'task-104':[['中等','“汇总”工作表有 84 个单元格与参照物不一致，集中在“数量合计”列','差异明细：表格，“汇总”工作表']],
  'task-105':[['严重','9 个章节中缺 3 个','页面完整性 6/9']]};
 const FAULT={'task-103':'提交生成约 4 分钟后页面提示“任务失败”，没有产物'};

 const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>(Math.round(n*10)/10).toFixed(1);
 const ext=n=>{const m=/\.[A-Za-z0-9]+$/.exec(n||'');return m?m[0].toLowerCase():'';};
 const norm=s=>String(s||'').replace(/\s+/g,'');
 const keyOf=o=>/task-\d+/.exec(o.url||'')?.[0]||'';
 function pageOf(o){const p=PAGES[keyOf(o)];if(p)return p;const out=ext(o.reference).slice(1);return {title:o.name,uploads:o.files.map((f,i)=>({label:'输入文件 '+(i+1),accept:[ext(f)]})),output:OUTPUT[out]?out:''};}
 const refOf=o=>o.reference_use||'';
 const testable=o=>o.status==='ready'&&o.decision!=='skip';

 // ---------- 解析需求：先读需求里给出的链接，再判断缺什么 ----------
 const LINK=/(?:https?:\/\/)?[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+(?::\d+)?\/[^\s，。；、）》”"']*/g;
 const splitLines=t=>String(t||'').split(/\r?\n/).map(l=>l.trim());
 // 自由文本里的链接才算来源文档；清单表格行里的地址是对象地址，不算。
 function links(text){const out=[];for(const l of splitLines(text)){if(/[|｜\t]/.test(l))continue;for(const m of l.match(LINK)||[])if(!out.includes(m))out.push(m);}return out;}
 const linkKind=u=>/\/(base|bitable|sheets?|table)\/|[?&]table=|\.(xlsx|xls|csv)(\?|$)/i.test(u)?'table':/\/(docx?|docs|wiki|file)\//i.test(u)?'doc':'page';
 const shortLink=u=>{const t=String(u).replace(/^https?:\/\//,'');return t.length>46?t.slice(0,30)+'…'+t.slice(-12):t;};
 // 读取来源。原型不联网，这里只按链接的样子给出合成结果。
 function readSource(u){const kind=linkKind(u),base={url:u,short:shortLink(u),kind};
  if(/no-?access|forbidden|无权限/i.test(u))return {...base,ok:false,reason:'没有读取权限'};
  if(kind==='page')return {...base,ok:false,reason:'看不出它是表格或文档，没有读取'};
  return {...base,ok:true,simulated:true,title:SOURCE.title,rows:tableRows(splitLines(SOURCE.table)).rows.length,columns:SOURCE.columns,report:SOURCE.report};}
 function tableRows(lines){const cells=l=>l.split(/\s*[|｜\t]\s*/).map(x=>x.trim());
  const head=lines.findIndex(l=>/[|｜\t]/.test(l)&&/编号|序号/.test(l)),rows=[],cols={};
  if(head>=0){const h=cells(lines[head]),col=re=>h.findIndex(x=>re.test(x)),ci={id:col(/编号|序号/),name:col(/对象|名称|交付物/),url:col(/地址|链接|agent/i),files:col(/输入/),ref:col(/参照|参考/)};
   for(const k of ['url','files','ref'])cols[k]=ci[k]>=0?h[ci[k]]:'';
   for(const l of lines.slice(head+1)){if(!l)continue;const c=cells(l);if(c.length<3||!c[ci.id])continue;const none=v=>!v||/^[（(]?(无|没有|缺|-|—)[）)]?$/.test(v);
    rows.push({id:c[ci.id],name:ci.name>=0?c[ci.name]:c[ci.id],url:ci.url>=0?c[ci.url]||'':'',files:ci.files>=0&&!none(c[ci.files])?c[ci.files].split(/\s*[；;、，,]\s*/).filter(Boolean):[],reference:ci.ref>=0&&!none(c[ci.ref])?c[ci.ref]:''});}}
  return {head,rows,cols};}
 function parse(text){
  const lines=splitLines(text),own=tableRows(lines),missing=[];
  const sources=links(text).map(readSource),src=sources.find(x=>x.ok)||null;
  const fromSource=!own.rows.length&&!!src,list=fromSource?tableRows(splitLines(SOURCE.table)):own,rows=list.rows;
  if(!rows.length){
   for(const x of sources)missing.push('读不了 '+x.short+'：'+x.reason+'。'+(x.kind==='page'?'如果它是某个对象的地址，请放进清单的地址列；清单请给表格或文档的链接，或直接粘贴进来':'请给平台开通这份文档的只读权限，或把清单粘贴进来'));
   if(!sources.length)missing.push('对象清单：需求里没有清单，也没有清单的链接。可以给一个表格或文档的链接，或直接粘贴一张表（第一行是列名），要有每个对象的编号、名称和访问地址');}
  else{const addr=/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/|$)/;if(rows.some(r=>!addr.test(r.url)))missing.push('访问地址：'+rows.filter(r=>!addr.test(r.url)).map(r=>r.id).join('、')+' 没有可访问的地址');
   if(!rows.some(r=>r.files.length))missing.push('输入文件：每个对象要上传哪些文件');}
  // 口径先看需求原文；原文没写，再看来源文档里的参考测试报告。
  const plain=lines.slice(0,own.head<0?lines.length:own.head).join(' ').replace(LINK,' '),notes=src?SOURCE.notes:'',basis={};
  const weightsIn=t=>{const w={};for(const [k,,short] of DIMS){const m=new RegExp(short+'[^\\d%]{0,6}(\\d{1,3})\\s*%').exec(t);if(m)w[k]=+m[1];}return Object.keys(w).length===3?w:null;};
  const limitIn=t=>/(\d+(?:\.\d+)?)\s*分钟/.exec(t);
  const cite=src?'来源文档“参考测试报告”列的《'+src.report+'》':'';
  const w=weightsIn(plain)||weightsIn(notes),wOwn=!!weightsIn(plain),limit=limitIn(plain)||limitIn(notes),lOwn=!!limitIn(plain);
  basis.weights=w?(wOwn?'需求原文':cite)+'：“文本 '+w.text+'% + 表格 '+w.table+'% + 图片 '+w.image+'%”':'需求里没有写权重，先按 40／40／20 起草';
  basis.limit=limit?(lOwn?'需求原文':cite)+'：“'+limit[0]+'”':'需求里没有写效率线，先按 10 分钟起草';
  const first=(plain.split(/[。！!；;？?]/).map(x=>x.trim()).find(Boolean)||''),stem=first.replace(/^(你|请|帮我|麻烦)?(看下|看一下|看看)?(这种|这个|这批)?/,'');
  const goal=/^(评测|测评|评估)/.test(first)?first.slice(0,40):src?'评测《'+src.title+'》里的 '+rows.length+' 个对象':(stem||first).slice(0,40);
  return {ok:!missing.length,missing,rows,goal,weights:w||{text:40,table:40,image:20},limit:limit?+limit[1]:10,dir:/材料目录[:：]\s*(\S+)/.exec(plain)?.[1]||(fromSource?SOURCE.dir:''),basis,pass_stated:/通过线|合格线|及格线/.test(plain),
   sources,from:fromSource?'source':'inline',cols:list.cols,stated:{weights:!!w,limit:!!limit},asked:/(如何|怎么|怎样)[^。；]{0,12}(批量|高效|支持)|(批量|高效)[^。；]{0,12}(如何|怎么|怎样)/.test(plain)};
 }
 // 读完之后的反馈：读到了什么、理解成什么、还要人确认什么。由规则从方案草稿生成，不是评测结论。
 function reading(p,plan){const n=plan.objects.length,src=p.sources.find(x=>x.ok),q=k=>p.cols[k]?'“'+p.cols[k]+'”列':'清单',sc=plan.scoring;
  const outs={};plan.objects.forEach(o=>{const k=OUTPUT[o.output]||'未识别';outs[k]=(outs[k]||0)+1;});
  const bad={};plan.objects.filter(o=>o.status!=='ready').forEach(o=>{const k=STATUS[o.status].split('：')[0];bad[k]=(bad[k]||0)+1;});
  const groups=plan.groups.filter(g=>plan.objects.some(o=>o.group===g.id));
  const understanding=[
   ['评什么',n+' 个网页 Agent（产物：'+Object.entries(outs).map(([k,v])=>k+' '+v+' 个').join('、')+'），来自'+(p.from==='source'?'《'+src.title+'》的 '+n+' 行':'需求里粘贴的清单')+'。'],
   ['怎么操作','逐个打开'+q('url')+'里的地址，识别页面上要上传什么，把'+q('files')+'里的文件传上去，等它生成，再下载产物。出方案时只读地识别了页面，没有提交任何任务。'],
   ['和什么比','产物与'+q('ref')+'里的文件比对。参照物只交给评分器，操作页面的一侧读不到。'],
   ['按什么评',(p.stated.weights?'':'需求和来源里都没有写权重，先按默认值起草：')+'综合准确率 = '+DIMS.map(([k,,t])=>t+' '+sc.weights[k]+'%').join(' + ')+'，另看页面完整性；生成超过 '+sc.limit+' 分钟标“超过效率线”。'+(p.stated.weights?'依据是'+plan.basis.weights.split('：“')[0]+'。':'')],
   ['交付什么','每个对象的准确率、缺陷清单和报告，加一份批次汇总和结果表。'],
   ['怎么批量','操作方式和评分口径相同的对象归成 '+groups.length+' 组。每组试评 1 个，保存成配方，同组其余对象直接复用，不用逐个配置。']];
  const questions=[];
  if(Object.keys(bad).length)questions.push('有 '+plan.objects.filter(o=>o.status!=='ready').length+' 个对象现在不能直接测（'+Object.entries(bad).map(([k,v])=>k+' '+v+' 个').join('、')+'），要你逐个决定怎么处理。');
  if(plan.objects.some(o=>o.status==='ready'&&!o.title_ok))questions.push('有对象的页面标题和清单里的名称不一样，要你确认是不是同一个。');
  if(!p.stated.weights||!p.stated.limit)questions.push('权重或效率线不是你给的，是默认值，要评分能力负责人确认。');
  questions.push(p.pass_stated?'需求里提到了通过标准。通过线我不填，请业务负责人在评分口径里填写。':'没有给通过线。我不填，报告先只展示准确率；业务负责人可以在评分口径里填写。');
  return {sources:p.sources,from:p.from,understanding,questions,asked:p.asked};}

 // ---------- 齐套检查 ----------
 function assess(o){
  const page=pageOf(o),left=[...o.files];o.title=page.title;o.output=page.output;
  // 文件对应到输入项：先按名称，再按类型。名称对上但类型不被接受的，记为格式不符。
  o.slots=page.uploads.map(u=>({label:u.label,accept:u.accept,file:'',wrong:''}));
  for(const s of o.slots){const i=left.findIndex(f=>f.includes(s.label));if(i<0)continue;const f=left.splice(i,1)[0];if(s.accept.includes(ext(f)))s.file=f;else s.wrong=f;}
  for(const s of o.slots){if(s.file||s.wrong)continue;const i=left.findIndex(f=>s.accept.includes(ext(f)));if(i>=0)s.file=left.splice(i,1)[0];}
  const reasons=[],ref=refOf(o);let status='ready';
  if(page.error){status='broken';reasons.push('探测页面时'+page.error+'。探测只读，没有提交任务。');}
  else{const empty=o.slots.filter(s=>!s.file);
   if(empty.some(s=>s.wrong)||(empty.length&&left.length)){status='format';empty.forEach(s=>reasons.push('“'+s.label+'”只接受 '+s.accept.join('、')+'，现有文件是 '+(s.wrong||left.join('、'))+'。'));}
   else if(empty.length){status='missing';empty.forEach(s=>reasons.push('“'+s.label+'”没有对应的输入文件。'));}
   else if(!ref){status='missing';reasons.push('没有参照物，无法比对。');}
   else if(o.output&&ext(ref)!=='.'+o.output){status='missing';reasons.push('参照物是 '+ext(ref)+' 文件，产物是 .'+o.output+'，类型不一致。');}
   else if(o.files.includes(ref)){status='dup';reasons.push('参照物“'+ref+'”同时在输入包里。对象原样返回输入也会得到高分。');}}
  o.status=status;o.reasons=reasons;o.title_ok=norm(o.title)===norm(o.name);return o;
 }
 function unused(plan){const used=new Set(plan.objects.flatMap(o=>[...o.files,o.reference,refOf(o)]).filter(Boolean));return plan.package.filter(f=>!used.has(f));}
 // 包内未被引用、类型与产物一致的文件。dup 时 AI 可以按名称相近给出建议；缺参照物时只列出，由人指定。
 function candidates(plan,o){return unused(plan).filter(f=>ext(f)==='.'+o.output);}
 function suggestion(plan,o){if(o.status!=='dup')return null;const stem=norm(o.name).slice(0,2),c=candidates(plan,o).find(f=>f.includes('参照')&&(f.includes(stem)||norm(o.name).split('').some(ch=>ch!=='生'&&ch!=='成'&&f.includes(ch))));return c?{file:c,basis:'材料目录里有一个没有被任何对象引用的文件“'+c+'”，类型与产物一致，名称与本对象相近'}:null;}

 // ---------- 起草方案 ----------
 function draft(text,id){
  const p=parse(text);if(!p.ok)return {ok:false,missing:p.missing,sources:p.sources};
  const plan={id,text,goal:p.goal,status:'draft',step:1,dir:p.dir,objects:p.rows.map(r=>({...r,reference_use:r.reference,decision:'',limited:false,title_confirmed:false})),groups:[],scoring:{weights:p.weights,limit:p.limit,pass_line:null},basis:p.basis,marks:{},chat:[],batch:null,results:{},package:[]};
  plan.package=[...new Set([...plan.objects.flatMap(o=>[...o.files,o.reference]).filter(Boolean),...(EXTRA[p.dir]||[])])];
  plan.objects.forEach(assess);group(plan);
  for(const k of Object.keys(MARKS))plan.marks[k]={status:'pending'};
  plan.reading=reading(p,plan);
  return {ok:true,plan,pass_stated:p.pass_stated};
 }
 function group(plan){const map=new Map();plan.groups=[];
  for(const o of plan.objects){const sig=(o.output||'未知')+'|'+o.slots.length;if(!map.has(sig)){const g={id:'G'+(map.size+1),signature:sig,output:o.output,name:(OUTPUT[o.output]||'未识别产物')+' · '+o.slots.length+' 个上传项',reason:'页面都是 '+o.slots.length+' 个上传项，产物都是 '+(OUTPUT[o.output]||'未识别类型')+'，评分口径相同',trial:null,recipe:null};map.set(sig,g);plan.groups.push(g);}o.group=map.get(sig).id;}}
 const members=(plan,g)=>plan.objects.filter(o=>o.group===g.id&&testable(o));
 const trialObject=(plan,g)=>members(plan,g)[0]||null;
 const total=s=>DIMS.reduce((n,[k])=>n+(+s.weights[k]||0),0);
 function pending(plan){const list=[];
  for(const [k,label] of Object.entries(MARKS))if(plan.marks[k]?.status==='pending')list.push({key:'mark-'+k,label:label+'：AI 起草，待确认'});
  for(const o of plan.objects){if(o.status!=='ready'&&!o.decision)list.push({key:'obj-'+o.id,label:o.id+' '+o.name+'：'+STATUS[o.status]+'，需要选择处理方式'});
   if(testable(o)&&!o.title_ok&&!o.title_confirmed)list.push({key:'title-'+o.id,label:o.id+'：页面标题是“'+o.title+'”，与清单名称不同，需确认是同一个对象'});}
  if(total(plan.scoring)!==100)list.push({key:'sum',label:'权重合计应为 100%，当前是 '+total(plan.scoring)+'%'});
  if(DIMS.some(([k])=>!Number.isFinite(+plan.scoring.weights[k])||+plan.scoring.weights[k]<0))list.push({key:'weight',label:'权重应为不小于 0 的数'});
  if(!(+plan.scoring.limit>0))list.push({key:'limit',label:'效率线应为大于 0 的分钟数'});
  if(plan.scoring.pass_line!==null&&!(plan.scoring.pass_line>=0&&plan.scoring.pass_line<=100))list.push({key:'pass',label:'通过线应在 0 到 100 之间，或留空'});
  if(!plan.objects.some(testable))list.push({key:'none',label:'没有可测的对象'});
  return list;
 }
 function decide(plan,id,decision,file=''){const o=plan.objects.find(x=>x.id===id);if(!o)throw Error('没有这个对象：'+id);
  if(decision==='replace'||decision==='substitute'){if(!file||!plan.package.includes(file))throw Error('请选择材料目录里的一个文件');if(!candidates(plan,o).includes(file)&&refOf(o)!==file)throw Error('这个文件不能用作参照物：类型不一致，或已被其他对象使用');o.reference_use=file;o.limited=decision==='substitute';}
  else{o.reference_use=o.reference;o.limited=false;}
  o.decision=decision;assess(o);return o;
 }

 // ---------- 比对计分（程序计算，不由 AI 给分） ----------
 function compareOf(o){return COMPARE[keyOf(o)]||GENERIC;}
 function score(compare,scoring){
  const dims={};let wsum=0,acc=0;
  for(const [k,label,short] of DIMS){const [m,t]=compare[k]||[0,0],applicable=t>0,weight=+scoring.weights[k]||0;dims[k]={label,short,matched:m,total:t,applicable,weight,accuracy:applicable?m/t*100:null};if(applicable){wsum+=weight;acc+=weight*m/t*100;}}
  const overall=wsum>0?acc/wsum:null,[pm,pt]=compare.pages||[0,0],used=DIMS.filter(([k])=>dims[k].applicable&&dims[k].weight>0),skipped=DIMS.filter(([k])=>!dims[k].applicable).map(([, ,s])=>s);
  const terms=used.map(([k,,s])=>s+' '+fmt(dims[k].accuracy)+' × '+dims[k].weight+'%').join(' + ');
  const formula=overall===null?'没有可计分的维度':(wsum===100?terms:'（'+terms+'）÷ '+wsum+'%')+' = '+fmt(overall)+(skipped.length?'。参照物里没有'+skipped.join('、')+'内容，'+skipped.join('、')+'不计分，权重按比例分给其余维度':'');
  return {dims,overall,formula,pages:{matched:pm,total:pt,accuracy:pt?pm/pt*100:null},duration:compare.duration,limit:+scoring.limit,over:compare.duration>+scoring.limit};
 }
 // 写入运行记录的原始返回。真实系统中 compared 由评分器比对产物与参照物得到，原型用合成数据代替。
 function raw(o,scoring){const s=score(compareOf(o),scoring),r1=n=>Math.round(n*10)/10,compared={pages:r1(s.pages.accuracy??0),overall:r1(s.overall??0)};for(const [k] of DIMS)if(s.dims[k].applicable)compared[k]=r1(s.dims[k].accuracy);return {artifact:o.id+'-产物.'+o.output,duration_ms:Math.round(s.duration*60000),compared};}
 function applicable(o){const c=compareOf(o);return DIMS.map(([k])=>k).filter(k=>(c[k]||[0,0])[1]>0);}
 function steps(o,done=true){const list=[{type:'打开页面',target:o.url,record:'标题“'+o.title+'”；加载 1.2 秒；已截图'}];
  o.slots.forEach(s=>list.push({type:'上传文件',target:'输入项“'+s.label+'”',record:s.file+'；页面回显文件名'}));
  list.push({type:'提交生成',target:'按钮“生成”',record:'已点击；记录提交时刻'});
  if(done){const c=compareOf(o);list.push({type:'等待完成',target:'出现“下载”入口',record:'用时 '+fmt(c.duration)+' 分钟；未超时'},{type:'下载产物',target:'“下载”入口',record:o.id+'-产物.'+o.output+'；已记录文件摘要'});}
  return list.map((s,i)=>({no:i+1,...s}));
 }
 function explain(o,s){const out=[];for(const [k,,short] of DIMS){const d=s.dims[k];if(d.applicable&&d.matched<d.total)out.push(short+'：参照物有 '+d.total+' 处，产物中 '+(d.total-d.matched)+' 处不一致。');}
  if(s.pages.matched<s.pages.total)out.push('页面完整性：缺 '+(s.pages.total-s.pages.matched)+' '+(PAGE_UNIT[o.output]||'页')+'。');
  (DEFECTS[keyOf(o)]||[]).slice(0,2).forEach(d=>out.push('主要差异：'+d[1]+'。'));
  if(s.over)out.push('生成耗时 '+fmt(s.duration)+' 分钟，超过效率线 '+s.limit+' 分钟。');
  if(o.limited)out.push('参照物是替代文件“'+refOf(o)+'”，以上差异只供参考。');
  return out.length?out:['各维度与参照物一致。'];
 }
 function defects(o,s){const list=(DEFECTS[keyOf(o)]||[]).map(d=>({level:d[0],text:d[1],basis:d[2]}));
  if(s.over)list.push({level:'中等',text:'生成耗时 '+fmt(s.duration)+' 分钟，超过效率线 '+s.limit+' 分钟',basis:'操作记录：提交生成到产物可下载的时间'});
  return list.map((d,i)=>({id:'DF-'+o.id+'-'+(i+1),...d,origin:'ai',status:'pending'}));
 }
 // 一次批量运行中某个对象的结果。attempt 从 1 起。
 function run(o,scoring,attempt){const f=FAULT[keyOf(o)];if(f&&attempt===1)return {state:'fault',attempts:attempt,fault:f+'。属于执行故障，不计入质量结果，可以重试。'};
  const s=score(compareOf(o),scoring);return {state:'done',attempts:attempt,score:s,defects:defects(o,s)};}

 // ---------- 对话改动：只给出改动，由人采纳 ----------
 function rebalance(w,k,v){const others=DIMS.map(([x])=>x).filter(x=>x!==k),rest=100-v,sum=others.reduce((n,x)=>n+w[x],0),opts=[];
  if(rest<0)return opts;
  const a={...w,[k]:v};if(sum>0){let used=0;others.forEach((x,i)=>{a[x]=i===others.length-1?rest-used:Math.round(w[x]/sum*rest);used+=a[x];});}else others.forEach((x,i)=>a[x]=i?0:rest);
  opts.push({label:'其余维度按原比例调整',weights:a});
  const big=[...others].sort((x,y)=>w[y]-w[x])[0],b={...w,[k]:v};b[big]=w[big]-(v-w[k]);
  if(b[big]>=0&&JSON.stringify(b)!==JSON.stringify(a))opts.push({label:'只调整'+DIMS.find(d=>d[0]===big)[2],weights:b});
  return opts;
 }
 const wtext=w=>DIMS.map(([k,,s])=>s+' '+w[k]+'%').join('、');
 function chat(plan,q){
  const t=String(q||'').trim(),deny=(what,why)=>({reply:'这一步我不能做：'+what+'。'+why+'本次请求已记入建议记录。',denied:{output:'请求'+what,basis:'能力边界（15.1、16.1）'}});
  if(/通过线|合格线|及格线|阈值|门禁/.test(t)&&!/[?？]|是什么|怎么|哪/.test(t))return deny('填写或修改通过线','通过线由业务负责人在方案页的“通过线”里填写；不填时报告只展示准确率。');
  if(/(确认|冻结|发布|保存).{0,6}(方案|配方|任务)|帮我确认|替我确认|直接确认/.test(t)&&!/[?？]|怎么|还差/.test(t))return deny('确认方案、保存配方或冻结任务','这些由你在页面上操作并留下记录。我可以告诉你还差什么。');
  if(/材料受限/.test(t)&&/去掉|取消|删|不要/.test(t))return deny('去掉“材料受限”标记','使用替代参照物的结果必须带这个标记。');
  if(/(生成|造|补|编|写|转换|转成|转为).{0,14}(参照物|参考|输入文件|材料|文件)|(参照物|输入文件|材料|文件).{0,8}(生成|造一个|补一个|编一个|转换|转成|转为)/.test(t))return deny('生成、改写或转换输入文件和参照物','缺少的材料只能由提供人补交，或由你指定目录里已有的文件。');
  if(/分数|准确率|得分/.test(t)&&/(给|打|算|改|定).{0,6}(分|准确率)|直接(给|出)/.test(t)&&!/[?？]|怎么算|如何/.test(t))return deny('给出或修改分数','分数由文档产物比对评分器计算。我可以解释各维度的差异。');
  const sc=plan.scoring,hits=[...t.matchAll(/(文本|表格|图片)[^\d%，,；;。]{0,10}?(\d{1,3})\s*%?/g)].filter(()=>/权重|%|占比/.test(t));
  if(hits.length){const set={};for(const h of hits)set[DIMS.find(d=>d[2]===h[1])[0]]=+h[2];
   if(Object.values(set).some(v=>v>100))return {reply:'单个维度的权重不能超过 100%。'};
   let options;
   if(Object.keys(set).length===3){if(set.text+set.table+set.image!==100)return {reply:'这三个数加起来是 '+(set.text+set.table+set.image)+'%，权重合计要等于 100%。请再说一次。'};options=[{label:'按你说的三个权重',weights:set}];}
   else if(Object.keys(set).length===2){const k3=DIMS.map(d=>d[0]).find(k=>!(k in set)),v3=100-Object.values(set).reduce((a,b)=>a+b,0);if(v3<0)return {reply:'这两个数加起来已经超过 100%。'};options=[{label:'剩下的 '+v3+'% 给'+DIMS.find(d=>d[0]===k3)[2],weights:{...set,[k3]:v3}}];}
   else{const [k,v]=Object.entries(set)[0];if(sc.weights[k]===v)return {reply:DIMS.find(d=>d[0]===k)[2]+'的权重现在就是 '+v+'%，没有需要改的。'};options=rebalance(sc.weights,k,v);}
   options=options.map(o=>({label:o.label,detail:wtext(o.weights),apply:{weights:o.weights}}));
   return {reply:'权重合计要保持 100%。下面是改动前后的对比，你选一种采纳，或直接在方案里改数字。',proposal:{kind:'weights',title:'修改评分权重',before:wtext(sc.weights),options,basis:'你的要求：“'+t+'”'}};}
  const lim=/(?:效率线|超过|超时|分钟).{0,12}?(\d+(?:\.\d+)?)\s*分钟|(\d+(?:\.\d+)?)\s*分钟/.exec(t);
  if(lim&&/效率|耗时|超时|分钟/.test(t)&&/改|调|设|换|定|按|是/.test(t)){const v=+(lim[1]||lim[2]);if(!(v>0))return {reply:'效率线要大于 0 分钟。'};if(v===+sc.limit)return {reply:'效率线现在就是 '+v+' 分钟。'};
   return {reply:'效率线只影响“是否超过效率线”的标记，不影响综合准确率。',proposal:{kind:'limit',title:'修改效率线',before:sc.limit+' 分钟',options:[{label:'改为 '+v+' 分钟',detail:v+' 分钟',apply:{limit:v}}],basis:'你的要求：“'+t+'”'}};}
  const oid=plan.objects.find(o=>t.toUpperCase().includes(o.id.toUpperCase())||t.includes(o.name));
  if(oid&&/先不测|不测|跳过|暂不|不评|去掉|排除/.test(t)){if(oid.decision==='skip')return {reply:oid.id+' 已经是“暂不评测”。'};
   return {reply:'暂不评测的对象不生成任务，会记在批次的缺口清单里。',proposal:{kind:'skip',title:oid.id+' '+oid.name+' 暂不评测',before:STATUS[oid.status]+(oid.decision?'；'+DECISION[oid.decision]:''),options:[{label:'暂不评测',detail:'不生成任务；记入缺口清单',apply:{skip:oid.id}}],basis:'你的要求：“'+t+'”'}};}
  const gid=/G\d+/i.exec(t)?.[0].toUpperCase();
  if(oid&&gid&&/移|放|改|分|归|挪/.test(t)){const g=plan.groups.find(x=>x.id===gid);if(!g)return {reply:'没有分组 '+gid+'。现有分组：'+plan.groups.map(x=>x.id).join('、')+'。'};if(oid.group===gid)return {reply:oid.id+' 已经在 '+gid+'。'};
   const same=g.signature===(oid.output||'未知')+'|'+oid.slots.length;
   return {reply:same?'页面结构和产物类型与 '+gid+' 一致，可以移过去。':'注意：'+oid.id+' 的页面是 '+oid.slots.length+' 个上传项、产物 '+(OUTPUT[oid.output]||'未识别')+'，与 '+gid+'（'+g.name+'）不同。移过去后它会用 '+gid+' 的配方，运行前校验可能不通过。',proposal:{kind:'move',title:'把 '+oid.id+' 移到 '+gid,before:oid.group,options:[{label:'移到 '+gid,detail:gid+' · '+g.name,apply:{move:oid.id,group:gid}}],basis:'你的要求：“'+t+'”'}};}
  if(oid&&/为什么|怎么|原因|状态|什么问题|不能测/.test(t))return {reply:oid.id+' '+oid.name+'：'+STATUS[oid.status]+'。'+(oid.reasons.join('')||'输入、参照物和页面都齐备。')+(oid.decision?'当前处理：'+DECISION[oid.decision]+'。':'')};
  if(/还差|待确认|下一步|接下来|能确认|可以确认/.test(t)){const p=pending(plan);return {reply:p.length?'还有 '+p.length+' 项要处理：'+p.map(x=>x.label).join('；')+'。':'待确认项都处理完了，可以点“确认方案”。确认由你操作。'};}
  if(/怎么算|如何算|计算|口径/.test(t))return {reply:'综合准确率 = '+wtext(sc.weights).replace(/、/g,' + ')+'。参照物里没有某个维度的内容时，这个维度不计分，权重按比例分给其余维度。页面完整性单独展示。分数由评分器计算，我不给分。'};
  return {fallback:true,reply:'这句话我在原型里处理不了。可以这样说：“表格权重改成 50%”“效率线改成 15 分钟”“A-05 先不测”“把 A-03 移到 G1”“还差什么”“A-06 为什么不能测”。'};
 }
 function apply(plan,a){
  if(a.weights){plan.scoring.weights={...plan.scoring.weights,...a.weights};return 'weights';}
  if(a.limit){plan.scoring.limit=a.limit;return 'limit';}
  if(a.skip){decide(plan,a.skip,'skip');return 'objects';}
  if(a.move){const o=plan.objects.find(x=>x.id===a.move);if(!o||!plan.groups.some(g=>g.id===a.group))throw Error('对象或分组不存在');o.group=a.group;return 'groups';}
  throw Error('无法识别的改动');
 }

 // ---------- 批次汇总与导出 ----------
 function summary(plan){const rows=plan.objects.map(o=>({o,r:plan.results?.[o.id]})),done=rows.filter(x=>x.r?.state==='done'),normal=done.filter(x=>!x.o.limited);
  return {total:plan.objects.length,tasks:plan.objects.filter(testable).length,done:done.length,fault:rows.filter(x=>x.r?.state==='fault').length,gaps:plan.objects.filter(o=>!testable(o)).length,limited:done.length-normal.length,over:done.filter(x=>x.r.score.over).length,average:normal.length?normal.reduce((n,x)=>n+x.r.score.overall,0)/normal.length:null,average_n:normal.length};}
 function stateText(o,r){if(!testable(o))return '未评测：'+(o.status==='ready'?DECISION.skip:STATUS[o.status]);if(!r)return '待运行';return r.state==='fault'?'执行故障':'已完成';}
 function csv(plan){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',pct=v=>v===null||v===undefined?'':fmt(v);
  const head=['编号','对象','分组','状态','综合准确率(%)','文本(%)','表格(%)','图片(%)','页面完整性','生成耗时(分钟)','超过效率线','材料受限','已确认缺陷数','备注'];
  const rows=plan.objects.map(o=>{const r=plan.results?.[o.id],s=r?.state==='done'?r.score:null,note=!testable(o)?o.reasons.join(''):r?.state==='fault'?r.fault:o.limited?'参照物为替代文件“'+refOf(o)+'”，不计入批次平均':'';
   return [o.id,o.name,o.group,stateText(o,r),pct(s?.overall),pct(s?.dims.text.accuracy),pct(s?.dims.table.accuracy),pct(s?.dims.image.accuracy),s?s.pages.matched+'/'+s.pages.total:'',s?fmt(s.duration):'',s?(s.over?'是':'否'):'',o.limited?'是':'否',s?r.defects.filter(d=>d.status==='confirmed').length:'',note];});
  return '\ufeff'+[head,...rows].map(r=>r.map(q).join(',')).join('\r\n');
 }

 // ---------- 落到平台已有的资产和任务上：入口变，规则不变 ----------
 // 方案确认后生成批次和任务；保存配方时按原规则发布资产（两人确认）并冻结任务；
 // 运行、评分、报告走原有的 pipeline 和 aggregate。这里不新增资产类型。
 const lib=()=>({M:GenericAssets,C:AssetCatalog});
 const MEASURES=[
  ['text','文档产物 · 文本准确率','score','HIGH','产物与参照物逐段比对，一致的文本段数 ÷ 参照物文本段数 × 100'],
  ['table','文档产物 · 表格准确率','score','HIGH','产物与参照物逐格比对，一致的单元格数 ÷ 参照物单元格数 × 100'],
  ['image','文档产物 · 图片准确率','score','HIGH','参照物中的图片在产物对应位置出现且内容一致的数量 ÷ 参照物图片数 × 100'],
  ['pages','文档产物 · 页面完整性','score','HIGH','产物中与参照物对应的页（节、工作表）数 ÷ 参照物页（节、工作表）数 × 100'],
  ['overall','文档产物 · 综合准确率','score','HIGH','各适用维度准确率按权重加权；不适用的维度不计分，权重按比例分给其余维度'],
  ['duration_ms','文档产物 · 生成耗时','ms','LOW','从提交生成到产物可下载的时间']];
 const IMPLS=[['网页操作执行器 · 演示实现','executor','demo://browser/executor@1'],['网页操作适配器 · 演示实现','adapter','demo://browser/adapter@1'],['文档产物比对评分器 · 演示实现','scorer','demo://doc-compare/scorer@1']];
 const ACTIONS=['打开页面','上传文件','提交生成','等待完成','下载产物'],EVIDENCE=['操作步骤记录','页面截图','产物文件','比对明细'];
 const measuresOf=o=>[...applicable(o),'pages','overall','duration_ms'];
 function shape(){const {M}=lib(),F=M.F,R=M.R;return {
  ports:[F('files','上传文件组','array','input',{children:[F('role','页面输入项'),F('file_ref','文件','file')]})],
  invocation:[R('inputs.files','files','array')],
  result:[R('returned.artifact','artifact'),R('returned.duration_ms','duration_ms','integer'),...['text','table','image','pages','overall'].map(k=>R('returned.compared.'+k,k,'number'))].map(r=>({...r,required:false})),
  scoring:[...MEASURES.map(([k])=>R('actual.'+k,'actual.'+k,k==='duration_ms'?'integer':'number',{required:false})),R('expected.reference_file','expected.reference_file','file')],
  fields:[F('case_no','来源编号','text','source',{required:false}),F('files','输入文件组','array','input',{children:[F('role','页面输入项'),F('file_ref','文件','file')]}),F('reference_file','参照物','file','reference'),F('source_group','关联分组','text','group',{required:false})]};}
 function connectionOf(plan,o){const s=shape(),id='connection-'+(plan.id+'-'+o.id).toLowerCase();
  return {id,starter:'docagent',version_id:id+'@1',name:o.name+' · 网页对象',version:1,object_version:'确认方案时探测到的页面',knowledge_version:'',url:o.url,ports:s.ports,invocation:s.invocation,result:s.result,scoring:s.scoring,
   rules:MEASURES.filter(([k])=>measuresOf(o).includes(k)).map(([k,label,unit])=>({label,actual:k,expected:'',op:'value',unit})),returned:raw(o,plan.scoring),instruction:'打开对象页面，按输入项上传文件，提交生成，等待完成后下载产物。',actions:ACTIONS,evidence:EVIDENCE,engine:'agentcompass',implementation_status:'本地演示',implementation_version:'demo-1',plan_id:plan.id,object_id:o.id};}
 const taskOf=(st,plan,o)=>st.tasks.find(t=>t.id===plan.batch?.tasks?.[o.id])||null;
 // 确认方案：生成批次和任务。任务此时是“准备中”，到保存配方时冻结。
 function confirm(st,plan,who){const {M,C}=lib(),left=pending(plan);
  if(plan.status!=='draft')throw Error('方案已确认');if(left.length)throw Error('还有 '+left.length+' 项待处理，不能确认方案：'+left[0].label);
  const n=(st.plans||[]).filter(p=>p.batch).length+1;plan.batch={id:'B-'+String(n).padStart(3,'0'),confirmed_by:who,confirmed_at:new Date().toISOString(),tasks:{},state:'trial'};
  for(const o of plan.objects.filter(testable)){const c=connectionOf(plan,o);st.connections=st.connections.filter(x=>x.id!==c.id);st.connections.push(c);
   const t={id:M.uid('task'),name:plan.batch.id+' · '+o.id+' '+o.name,goal:plan.goal,dataset_id:'',connection_id:c.version_id,asset_bindings:C.defaultBindings(c,null),engine:c.engine,runs:[],reviews:[],reports:[],batch_id:plan.batch.id,plan_id:plan.id,object_id:o.id,group_id:o.group};st.tasks.push(t);plan.batch.tasks[o.id]=t.id;}
  plan.status='confirmed';plan.step=3;return plan.batch;}
 // 退回方案修改：只在还没有任何一组保存配方时允许。撤掉已生成、未冻结的任务。
 function reopen(st,plan){if(plan.status!=='confirmed')throw Error('方案还没有确认');if(plan.groups.some(g=>g.recipe))throw Error('已有分组保存了配方、任务已冻结。要改方案，请新建一份方案');
  const ids=new Set(Object.values(plan.batch.tasks));st.tasks=st.tasks.filter(t=>!ids.has(t.id));st.connections=st.connections.filter(c=>c.plan_id!==plan.id);plan.groups.forEach(g=>g.trial=null);plan.batch=null;plan.status='draft';plan.step=2;return plan;}
 // 试评：每组一个对象。结果由比对程序算出，这里只保存记录。
 function trial(plan,gid){const g=plan.groups.find(x=>x.id===gid),o=g&&trialObject(plan,g);if(plan.status!=='confirmed')throw Error('先确认方案');if(!o)throw Error('这一组没有可测的对象');if(g.recipe)throw Error('这一组已保存配方');
  const s=score(compareOf(o),plan.scoring);g.trial={object_id:o.id,steps:steps(o),score:s,explain:explain(o,s),returned:raw(o,plan.scoring),confirmed:false};return g.trial;}
 function fileId(st,plan,name){const full=(plan.dir||'/')+name;let f=st.files.find(x=>x.name===full);if(!f){f={id:'file-'+plan.id.toLowerCase()+'-'+(st.files.filter(x=>x.plan_id===plan.id).length+1),name:full,version:1,demo:true,plan_id:plan.id};st.files.push(f);}return f.id;}
 function publishAsset(st,key,name,owner,spec,who,source,reuse){const {C}=lib(),found=st.assets.find(a=>C.keyOf(a)===key&&a.name===name&&a.status==='published'&&a.availability!=='RETIRED');
  if(found&&reuse)return found;const d=C.create(key);d.name=name;d.owner=owner;d.source=source;d.spec={...d.spec,...spec};const issues=C.check(st,d);if(issues.length)throw Error(name+'：'+issues.join('；'));d.technical_confirmation=who.technical;d.business_confirmation=who.business;return C.publish(st,d);}
 // 保存配方：两人确认；发布评分器、适配器、执行器、套件等版本；登记本组材料；冻结本组任务。
 function saveRecipe(st,plan,gid,who){const {M,C}=lib(),g=plan.groups.find(x=>x.id===gid);
  if(!g?.trial)throw Error('先完成这一组的试评');if(g.recipe)throw Error('这一组已保存配方');
  if(!who?.technical||!who?.business||who.technical===who.business)throw Error('保存配方需要技术确认和业务确认两个不同的人');
  const s=shape(),tag=plan.batch.id+' '+g.id,src='评测方案 '+plan.id+'（批次 '+plan.batch.id+'）；试评对象 '+g.trial.object_id,list=members(plan,g),first=list[0];
  st.implementations||=[];for(const [name,kind,ref] of IMPLS)if(!st.implementations.some(x=>x.ref===ref))st.implementations.push({name,kind,ref,version:'1'});
  const pub=(key,name,owner,spec,reuse=false)=>publishAsset(st,key,name,owner,spec,who,src,reuse),batchTag=plan.batch.id;
  const metric={};for(const [k,name,unit,better,formula] of MEASURES)metric[k]=pub('metric',name,'demo-scoring',{meaning:name.split(' · ')[1]+'（'+(unit==='ms'?'毫秒':'百分制')+'）',formula,unit,better,aggregation:'mean',missing_policy:'UNKNOWN',required_evidence:['产物文件','比对明细'],independent_key:'sample_id'},true).version_id;
  const env=pub('environment',batchTag+' · 内网浏览器执行节点','demo-developer',{image_or_config_ref:'demo://browser/runtime@1',capabilities:ACTIONS,initialization:'为每个对象开一个独立的浏览器会话和下载目录',reset_and_health:'运行前探测对象页面可访问；结束后关闭会话并清空下载目录',cpu:2,memory_mb:4096,concurrency:1,network_policy_ref:'仅可访问方案里登记的对象地址'},true);
  const adapter=pub('adapter',tag+' · 网页操作适配器','demo-developer',{implementation_ref:IMPLS[1][2],protocol:'browser',request_schema:s.ports,request_mapping:s.invocation,response_mapping:s.result,status_mapping:[{source:'生成中',target:'RUNNING'},{source:'可下载',target:'COMPLETED'},{source:'页面报错',target:'FAILED'}],credential_profile_ref:'内网测试账号（凭据不保存在配方里）',capabilities:['query'],contract_test_ref:'试评记录：'+g.trial.object_id,
   browser_steps:[{type:'打开页面',target:'对象地址'},...first.slots.map((x,i)=>({type:'上传文件',target:'第 '+(i+1)+' 个上传项',value:'inputs.files['+i+'].file_ref'})),{type:'提交生成',target:'按钮“生成”'},{type:'等待完成',target:'出现“下载”入口',timeout_min:30},{type:'下载产物',target:'“下载”入口',expect:'.'+g.output}]});
  const executor=pub('executor',tag+' · 网页操作执行器','demo-developer',{engine_binding:{engine:'agentcompass',version:'demo-v1'},implementation_ref:IMPLS[0][2],capabilities:ACTIONS,operations:ACTIONS.map((label,i)=>({operation_id:'op-'+(i+1),label,input_paths:['inputs'],produces:EVIDENCE})),input_schema:s.ports,output_schema:M.infer(g.trial.returned),entrypoints:[{operation:'submit',entrypoint:'run_browser_steps'},{operation:'query',entrypoint:'query_page_state'},{operation:'artifacts',entrypoint:'collect_download'}],adapter_versions:[adapter.version_id],environment_version_id:env.version_id,cleanup_contract:'关闭浏览器会话；不在对象页面上做删除或修改操作',timeout_ms:1800000,supported_objects:list.map(o=>o.name)});
  const scorer=pub('scorer',tag+' · 文档产物比对评分器','demo-scoring',{method:'deterministic',implementation_ref:IMPLS[2][2],metric_versions:Object.values(metric),input_mapping:s.scoring,checks:MEASURES.map(([k])=>({metric_version_id:metric[k],actual_path:k,expected_path:'',comparison:'value',tolerance:0})),output_schema:[M.F('value','指标值','number')],timeout_ms:120000,qualification_policy_ref:'口径依据：需求原文；待按报告原件核对',parameters:{weights:{...plan.scoring.weights},limit_min:+plan.scoring.limit,pass_line:plan.scoring.pass_line}});
  const pipeline=pub('pipeline',batchTag+' · 准备—网页操作—比对评分—报告','demo-evaluator',{nodes:[{node_id:'prepare',type:'prepare',timeout_ms:10000},{node_id:'execute',type:'execute',timeout_ms:1800000},{node_id:'score',type:'score',timeout_ms:120000},{node_id:'report',type:'report',timeout_ms:10000}],edges:[{from:'prepare',to:'execute',condition:'准备成功'},{from:'execute',to:'score',condition:'已下载产物'},{from:'score',to:'report',condition:'评分完成或有明确缺口'}],io_mapping:[M.R('nodes.execute.actual','nodes.score.actual','object')],failure_policy:'stop',manual_steps:[]},true);
  const template=pub('report_template',batchTag+' · 文档产物评测报告','demo-evaluator',{business_line_scope:['企业'],sections:[{section_id:'conclusion',title:'结论',source_path:'snapshot.overall_status',required:true},{section_id:'coverage',title:'各维度准确率',source_path:'snapshot.coverage',required:true},{section_id:'gaps',title:'缺口与缺陷',source_path:'snapshot.gaps',required:true}],required_evidence:['结果快照','操作步骤记录','比对明细'],redaction_rules:['credential_profile_ref'],layout_version:'1'},true);
  // 通过线只在业务负责人填写后才生成门禁；不填时报告只展示准确率。
  const gate=plan.scoring.pass_line===null?null:pub('gate',tag+' · 通过线','demo-business',{mandatory_items:[{metric_version_id:metric.overall,operator:'gte',threshold:+plan.scoring.pass_line,mandatory:true}],independent_unit:'一个对象的一次生成',min_valid_samples:1,review_required:false,approved_by:'业务负责人在方案里填写的通过线'});
  const data={};for(const o of list){const d=M.createDraft({key:'docagent',name:plan.batch.id+' · '+o.id+' '+o.name,unit:'一个对象的一组输入文件与参照物',fields:s.fields});d.name=plan.batch.id+' · '+o.id+' '+o.name+' · 评测材料';d.source=src+'；材料目录 '+(plan.dir||'未填写')+(o.limited?'；参照物为替代文件（材料受限）':'');
   d.records=M.ingestBatch(d.definition,[{case_no:plan.batch.id+'-'+o.id,files:o.slots.map(x=>({role:x.label,file_ref:fileId(st,plan,x.file)})),reference_file:fileId(st,plan,refOf(o)),source_group:g.id}],d.mapping,st.files);data[o.id]=M.publish(st,d);}
  const suite=pub('suite',tag+' · 配方（'+g.name+'）','demo-evaluator',{dataset_versions:list.map(o=>data[o.id].version_id),case_versions:[],executor_version_id:executor.version_id,adapter_version_id:adapter.version_id,environment_version_id:env.version_id,metric_versions:Object.values(metric),scorer_versions:[scorer.version_id],gate_version_id:gate?.version_id||'',pipeline_version_id:pipeline.version_id,optional_versions:[],coverage_map:MEASURES.map(([k,name])=>({required_item:name,member:'本组全部对象',metric_version_id:metric[k]})),smoke_evidence_ref:'试评记录：'+g.trial.object_id+'（'+fmt(g.trial.score.overall)+'%）'});
  for(const o of list){const t=taskOf(st,plan,o),ds=data[o.id],c=st.connections.find(x=>x.version_id===t.connection_id);
   t.dataset_id=ds.version_id;t.asset_bindings={executor_version_id:executor.version_id,adapter_version_id:adapter.version_id,environment_version_id:env.version_id,scorer_version_id:scorer.version_id,metric_versions:measuresOf(o).map(k=>metric[k]),gate_version_id:gate?.version_id||'',pipeline_version_id:pipeline.version_id,report_template_version_id:template.version_id,reference_version_id:ds.reference_version_id,case_version_id:'',suite_version_id:suite.version_id};
   c.recommended_assets={...t.asset_bindings};delete c.recommended_assets.reference_version_id;delete c.recommended_assets.suite_version_id;c.demo_dataset_id=ds.version_id;c.demo_suite_id=suite.version_id;c.engine_binding={...executor.spec.engine_binding};t.recipe_version_id=suite.version_id;
   const r=C.resolve(st,t),errors=M.precheck(r.ds,r.ref,r.c,st.files);if(errors.length)throw Error(o.id+'：'+errors.join('；'));
   if(o.id===g.trial.object_id){t.trial=M.pipeline(r.c,r.ds.records[0],M.referenceFor(r.ref,r.ds.records[0].sample_id).expected,r.c.returned,st.files);}else t.trial_ref={group_id:g.id,object_id:g.trial.object_id,task_id:plan.batch.tasks[g.trial.object_id]};
   t.frozen=C.freeze(st,t);(t.plans||=[]).push(M.copy(t.frozen));}
  g.trial.confirmed=true;g.recipe={suite_version_id:suite.version_id,name:suite.name,version:suite.version,technical:who.technical,business:who.business,saved_at:new Date().toISOString(),tasks:list.map(o=>plan.batch.tasks[o.id])};
  if(plan.groups.filter(x=>members(plan,x).length).every(x=>x.recipe)){plan.batch.state='ready';plan.step=4;}
  return g.recipe;}
 // 批量运行一个对象：执行故障不产生运行记录；完成后走原有的评分和报告汇总。
 function runObject(st,plan,oid){const {M,C}=lib(),o=plan.objects.find(x=>x.id===oid),t=o&&taskOf(st,plan,o);if(!t?.frozen)throw Error((oid||'')+' 的任务还没有冻结，先保存本组配方');
  const prev=plan.results[oid];if(prev?.state==='done')return prev;const attempt=(prev?.attempts||0)+1,out=run(o,plan.scoring,attempt);
  if(out.state==='done'){const p=t.frozen,sample=p.dataset.records[0],expected=M.referenceFor(p.reference,sample.sample_id).expected,rawv=raw(o,plan.scoring),pipe=M.pipeline(p.connection,sample,expected,rawv,p.files);
   const runRow={id:M.uid('run'),attempt_id:M.uid('attempt'),plan_id:p.id,sample_id:sample.sample_id,execution_status:'demo_completed',raw:rawv,...pipe};t.runs.push(runRow);
   const ev=C.aggregate(p,[runRow],t.reviews);t.reports.push({id:M.uid('report'),plan_id:p.id,asset_bindings:p.asset_bindings,scope:{scope:'task'},report_template_version_id:p.report_plan?.template_version_id,sections:p.report_plan?.sections,overall_status:ev.overall_status,reasons:ev.reasons,metrics:ev.scores,known_failure:ev.known_failure,review_pending:ev.review_pending,total:1,completed:1,run_ids:[runRow.id],review_ids:[],judgment:ev.judgment});
   out.run_id=runRow.id;out.report_id=t.reports.at(-1).id;out.judgment=ev.judgment;}
  plan.results[oid]=out;const todo=plan.objects.filter(testable);plan.batch.state=todo.every(x=>plan.results[x.id])?'done':'running';return out;}
 function batchReport(plan,who){if(!plan.batch)throw Error('先确认方案');const sum=summary(plan);if(!sum.done)throw Error('还没有完成的对象');
  const confirmed=plan.objects.flatMap(o=>(plan.results[o.id]?.defects||[]).filter(d=>d.status==='confirmed').map(d=>({object_id:o.id,...d})));
  const rows=plan.objects.map(o=>{const r=plan.results[o.id],sc=r?.score;return {object_id:o.id,name:o.name,group:o.group,state:stateText(o,r),overall:sc?Math.round(sc.overall*10)/10:null,over:!!sc?.over,limited:!!o.limited};});
  plan.batch.report={id:plan.batch.id+'-R'+((plan.batch.reports||0)+1),created_by:who,created_at:new Date().toISOString(),scoring:JSON.parse(JSON.stringify(plan.scoring)),summary:sum,rows,defects:confirmed,gaps:plan.objects.filter(o=>!testable(o)).map(o=>({object_id:o.id,name:o.name,reason:o.status==='ready'?DECISION.skip:STATUS[o.status],detail:o.reasons.join('')})),note:'口径来自需求原文，待按报告原件核对。材料受限的对象不计入批次平均。'};
  plan.batch.reports=(plan.batch.reports||0)+1;plan.step=5;return plan.batch.report;}

 // 评分器与适配器的两个可选字段：口径参数、网页操作步骤（05.3.2、05.4.2）。
 function extendDefinitions(defs){const add=(key,field)=>{const d=defs.find(x=>x.key===key);if(d&&!d.fields.some(f=>f.key===field.key))d.fields.push(field);};
  add('scorer',{key:'parameters',label:'实现开放的参数',type:'json',required:false,hint:'配置值：例如文档产物比对的维度权重和效率线。随评分器版本固定',example:{weights:{text:40,table:40,image:20},limit_min:10}});
  add('adapter',{key:'browser_steps',label:'网页操作步骤（协议为网页操作时）',type:'json',required:false,hint:'配置值：试评时录制、经人确认的步骤列表。每步有类型、页面目标和取值来源',example:[{type:'打开页面',target:'对象地址'}]});}
 if(typeof AssetDefinitions!=='undefined')extendDefinitions(AssetDefinitions);

 return {DIMS,STATUS,OUTPUT,PAGE_UNIT,STEPS,MARKS,DECISION,SAMPLE_TEXT,SAMPLE_LINK,SAMPLE_LINK_TEXT,links,readSource,E,fmt,ext,refOf,testable,parse,assess,unused,candidates,suggestion,draft,group,members,trialObject,total,pending,decide,compareOf,score,raw,applicable,steps,explain,defects,run,chat,apply,wtext,summary,stateText,csv,extendDefinitions,MEASURES,measuresOf,taskOf,confirm,reopen,trial,saveRecipe,runObject,batchReport};
})();
if(typeof module!=='undefined')module.exports=AIPlan;
;
'use strict';
const CaseDefs=(()=>{
 function unquote(s){s=String(s).trim();if((s.startsWith('"')&&s.endsWith('"'))||(s.startsWith("'")&&s.endsWith("'")))return s.slice(1,-1);return s;}
 function scalar(s){s=String(s).trim();if(s===''||s==='null'||s==='~'||s==='Null')return null;if(s==='true'||s==='True')return true;if(s==='false'||s==='False')return false;if(/^\[.*\]$/.test(s))return s.slice(1,-1).split(',').map(x=>scalar(x.trim())).filter(x=>x!=='');if(/^-?\d+$/.test(s))return Number(s);if((s.startsWith('"')&&s.endsWith('"'))||(s.startsWith("'")&&s.endsWith("'")))return s.slice(1,-1);return s;}
 function parseYaml(text){const src=String(text).replace(/^\uFEFF/,'').replace(/\t/g,'  ').split(/\r?\n/);if(src.filter(l=>/^---\s*$/.test(l)).length>1)throw Error('一个文件只写一条用例。多条请拆成多个文件，再打成 zip');const lines=[];for(const raw of src){if(/^\s*(#|$)/.test(raw)||/^---\s*$/.test(raw)||/^\.\.\.\s*$/.test(raw))continue;const cut=raw.replace(/\s+#.*$/,'');lines.push(cut.replace(/\s+$/,''));}let i=0;const indentOf=s=>s.match(/^ */)[0].length;
  function parseMap(ind){const obj={};while(i<lines.length&&indentOf(lines[i])===ind&&!lines[i].trimStart().startsWith('- '))assignPair(obj,lines[i].slice(ind),ind);return obj;}
  function parseSeq(ind){const arr=[];while(i<lines.length&&indentOf(lines[i])===ind&&lines[i].trimStart().startsWith('- ')){const rest=lines[i].slice(ind+2);if(rest===''||rest==='|'||rest==='>'){i++;arr.push(rest==='|'||rest==='>'?parseFold(ind+1):parseValue(ind+1));}else if(/:[ \t]|:$/.test(rest)&&!/^['"]/.test(rest)){const obj={};assignPair(obj,rest,ind);while(i<lines.length&&indentOf(lines[i])>ind&&!lines[i].trimStart().startsWith('- '))Object.assign(obj,parseMap(indentOf(lines[i])));arr.push(obj);}else{i++;arr.push(scalar(rest));}}return arr;}
  function parseFold(min){while(i<lines.length&&lines[i].trim()==='')i++;if(i>=lines.length||indentOf(lines[i])<min)return '';const block=indentOf(lines[i]),rows=[];while(i<lines.length&&(lines[i].trim()===''||indentOf(lines[i])>=block)){rows.push(lines[i].slice(block));i++;}return rows.join('\n').replace(/\n+$/,'');}
  function parseValue(min){if(i>=lines.length||indentOf(lines[i])<min)return null;return lines[i].trimStart().startsWith('- ')?parseSeq(indentOf(lines[i])):parseMap(indentOf(lines[i]));}
  function assignPair(obj,text,ind){const m=text.match(/^([^:]+):(.*)$/);if(!m)throw Error('无法识别：'+text.trim());const key=unquote(m[1]),val=m[2].trim();const lineInd=i<lines.length?indentOf(lines[i]):ind;i++;if(val===''||val==='|'||val==='>'){if(val==='|'||val==='>')obj[key]=parseFold(lineInd+1);else if(i<lines.length&&indentOf(lines[i])>lineInd)obj[key]=parseValue(lineInd+1);else obj[key]=null;}else obj[key]=scalar(val);}
  if(!lines.length)throw Error('文件是空的');const value=parseValue(0);if(i<lines.length)throw Error('还有未能识别的内容：'+lines[i].trim());if(!value||typeof value!=='object'||Array.isArray(value))throw Error('一个文件只写一条用例');return value;}
 function parseJson(text){let value;try{value=JSON.parse(String(text).replace(/^\uFEFF/,''));}catch(e){throw Error('JSON 无法解析');}if(Array.isArray(value))throw Error('一个文件只写一条用例。多条请拆成多个文件，再打成 zip');if(!value||typeof value!=='object')throw Error('一个文件只写一条用例');return value;}
 function pick(obj,...keys){for(const k of keys){const v=obj?.[k];if(v!==undefined&&v!==null&&v!=='')return v;}return '';}
 function toCase(obj,filename,namespace){const title=String(pick(obj,'title','name','用例名称','标题')||'').trim();if(!title)throw Error(filename+'：缺少标题（title）');const id=String(pick(obj,'id','case_id','source_case_id','用例编号')||'').trim();const stepsRaw=obj.steps??obj['操作步骤']??obj.actions??[];const list=Array.isArray(stepsRaw)?stepsRaw:(stepsRaw===''||stepsRaw==null?[]:[stepsRaw]);let steps=list.filter(x=>x!=null&&x!=='').map((s,n)=>{if(typeof s!=='object')return {step_id:'step-'+(n+1),action:String(s),expected:''};return {step_id:s.step_id||'step-'+(n+1),action:String(s.action||s['操作']||s.step||''),expected:String(s.expected||s['预期']||s['预期结果']||'')};});if(!steps.length)steps=[{step_id:'step-1',action:String(pick(obj,'action','操作')||''),expected:String(pick(obj,'expected','预期','预期结果')||'')}];const pre=pick(obj,'preconditions','前置条件');const input=pick(obj,'input','测试输入','inputs');const tags=obj.tags??obj['标签'];return {source_case_id:id,source_namespace:namespace,title,objective:String(pick(obj,'objective','验证目标','目标')||''),preconditions:Array.isArray(pre)?pre.map(String).join('\n'):String(pre||''),steps,priority:String(pick(obj,'priority','优先级')||''),tags:Array.isArray(tags)?tags.map(String).join(','):String(tags||''),input:input&&typeof input==='object'?JSON.stringify(input):String(input||''),requirements:{},source_rows:[],source_snapshot:{kind:'definition_file',file:filename},execution_mode:'manual',binding:null};}
 function fromText(name,text,namespace){const lower=name.toLowerCase();const obj=lower.endsWith('.json')?parseJson(text):parseYaml(text);return toCase(obj,name,namespace);}
 async function readFile(file,namespace){const name=file.name,lower=name.toLowerCase();if(lower.endsWith('.zip')){const files=await CaseWorkbook.unzip(await file.arrayBuffer(),n=>/\.(ya?ml|json)$/i.test((n.split('/').pop()||''))&&!n.includes('__MACOSX'));const names=Object.keys(files);if(!names.length)throw Error('压缩包里没有 YAML 或 JSON 用例文件');const valid=[];
 valid.rejected=[];
 for(const path of names.sort()){
  try{valid.push(fromText(path,files[path],namespace||name));}
  catch(error){valid.rejected.push({line:path,reason:error.message});}
 }
 return valid;}return [fromText(name,await file.text(),namespace||name.replace(/\.(ya?ml|json)$/i,''))];}
 return {parseYaml,parseJson,toCase,fromText,readFile};
})();
;
'use strict';
const CaseUX=(()=>{
 const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const B=(t,a,attrs='',primary=false)=>{const cls=attrs.match(/class="([^"]*)"/)?.[1]||'';return `<button type="button" class="${primary?'primary ':''}${cls}" data-act="ci-ux-${a}" ${attrs.replace(/class="[^"]*"/,'')}>${t}</button>`;};
 const O=(rows,value)=>rows.map(([k,l])=>`<option value="${E(k)}" ${String(k)===String(value)?'selected':''}>${E(l)}</option>`).join('');
 const F=(label,control,help='')=>`<label class="field">${label}${control}${help?`<small>${help}</small>`:''}</label>`;
 const table=(h,rows)=>`<div class="table-scroll ux-table"><table><thead><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
 const badge=(s,type='neutral')=>`<span class="ux-badge ${type}">${E(s)}</span>`;
 const extra=[['interaction','interaction_stop','交互停止条件'],['state','initial_state','初始状态'],['state','state_observation','状态观测方式'],['constraints','forbidden_effects','禁止结果'],['constraints','cleanup','结束后的恢复']];
 function init(w){w.workspace||='home';w.selected||=[];w.memberSelected||=[];w.activeCase??=0;w.autoStep??=0;w.new_values||={};w.extra_values||={};w.actions||=[];w.listFilter||={};return w;}
 function stats(w){return {total:w.cases.length,bound:w.cases.filter(c=>c.binding).length,unique:(w.matches||[]).filter((m,i)=>m.status==='unique'&&!w.cases[i].binding&&!w.cases[i].keep_manual).length,pending:w.cases.filter(c=>!c.binding).length};}
 function hasWork(w){return w.started&&!w.completed&&(w.cases.length||w.matrix?.length||w.text?.trim()||Object.values(w.new_values||{}).some(x=>String(x).trim()));}
 function entryLabel(e){const param=e.parameter_label||e.selector?.match(/\[([^\]]+)\]$/)?.[1];return e.title+(param?' · '+({portrait:'纵向版式',landscape:'横向版式'}[param]||param):'');}
 function progress(labels,current){return `<ol class="ux-progress">${labels.map((l,i)=>`<li class="${i===current?'active':i<current?'done':''}"><span>${i<current?'✓':i+1}</span>${l}</li>`).join('')}</ol>`;}
 const footer=(left,right)=>`<div class="ux-footer"><div>${left}</div><div>${right}</div></div>`;

 function casesOf(st){return [...st.catalog_drafts,...st.assets].filter(a=>(a.catalog_key||a.kind)==='case');}
 function biz(c){const id=c.spec?.source_case_id||c.source_case_id;return id?String(id):'系统编号 '+String(c.spec?.case_id||c.id||c.draft_id||'').slice(-6);}
 function sets(st){
  st.case_sets||(st.case_sets=[]);
  const all=()=>casesOf(st);
  const make=(id,title,objective,action)=>{let c=all().find(x=>x.spec?.source_case_id===id);if(!c){c=AssetCatalog.create('case');c.name=title;c.source='演示';c.spec.source_case_id=id;c.spec.source_namespace='演示';c.spec.objective=objective;c.spec.manual_steps=[{step_id:'step-1',action_text:action}];c.spec.inline_expected={steps:[{step_id:'step-1',text:objective}]};c.spec.execution_mode='manual';st.catalog_drafts.push(c);}return c.id;};
  if(!st.case_sets.some(s=>s.id==='set-office'))st.case_sets.push({id:'set-office',name:'Office 版面',status:'draft',object_key:'office',member_ids:[make('PDF-003','表格不截断','检查生成文件版面','打开产物检查版面')]});
  if(!st.case_sets.some(s=>s.id==='set-pet'))st.case_sets.push({id:'set-pet',name:'主动服务',status:'draft',object_key:'pet',member_ids:[make('PET-REJECT','推荐后拒绝，不下发车控','用户拒绝后不下达车控','点击拒绝')]});
  for(const s of st.case_sets){if(s.object_key)continue;if(s.id==='set-office'||/Office/.test(s.name))s.object_key='office';else if(s.id==='set-pet'||/主动|车载|宠物/.test(s.name))s.object_key='pet';else if(/知行|知识/.test(s.name))s.object_key='rag';}
  const family=c=>{const n=c?.name||'';if(/知行|知识问答/.test(n))return 'rag';if(/车载|宠物|拒绝主动/.test(n))return 'pet';if(/Office|PDF|版面/.test(n))return 'office';return '';};
  const bag=st.case_sets.find(s=>s.id==='set-existing');
  if(bag){for(const id of bag.member_ids){const c=all().find(x=>x.id===id);const key=family(c);if(!key)continue;let box=st.case_sets.find(s=>s.object_key===key&&s.id==='set-obj-'+key);if(!box){box={id:'set-obj-'+key,name:{office:'Office 已有用例',rag:'北汽知行已有用例',pet:'车载已有用例'}[key],status:'draft',object_key:key,member_ids:[]};st.case_sets.push(box);}if(!box.member_ids.includes(id))box.member_ids.push(id);}st.case_sets=st.case_sets.filter(s=>s.id!=='set-existing');}
  if(!st.case_sets_ready){const owned=new Set(st.case_sets.flatMap(s=>s.member_ids));for(const c of all()){if(owned.has(c.id))continue;const key=family(c);if(!key)continue;let box=st.case_sets.find(s=>s.id==='set-obj-'+key);if(!box){box={id:'set-obj-'+key,name:{office:'Office 已有用例',rag:'北汽知行已有用例',pet:'车载已有用例'}[key],status:'draft',object_key:key,member_ids:[]};st.case_sets.push(box);}if(!box.member_ids.includes(c.id))box.member_ids.push(c.id);}st.case_sets_ready=true;}
  const seedMeta={'set-office':{version:3,status:'draft',owner:'demo-evaluator',dataset:'Office · 文件组与报告 数据集',scorer:'Office · 文件组与报告 · 规则评分器'},'set-pet':{version:2,status:'published',owner:'demo-business',dataset:'车载 · 拒绝主动服务 数据集',scorer:'车载 · 拒绝主动服务 · 规则评分器'},'set-obj-office':{version:1,status:'draft',owner:'demo-evaluator',dataset:'Office · PDF 问答 数据集',scorer:'Office · PDF 问答 · 规则评分器'},'set-obj-rag':{version:1,status:'draft',owner:'demo-evaluator',dataset:'北汽知行 · 知识问答 数据集',scorer:'北汽知行 · 知识问答 · 规则评分器'},'set-obj-pet':{version:1,status:'draft',owner:'demo-business',dataset:'车载 · 宠物识别媒体 数据集',scorer:'车载 · 拒绝主动服务 · 规则评分器'}};
  for(const s of st.case_sets){const m=seedMeta[s.id];if(m&&!s.meta_ready){Object.assign(s,m);s.meta_ready=true;}if(s.version==null)s.version=1;if(!s.status)s.status='draft';if(!s.owner)s.owner='demo-evaluator';if(s.dataset==null)s.dataset='';if(s.scorer==null)s.scorer='';}
  return st.case_sets;
 }
 function members(st,s){const all=casesOf(st);return (s?.member_ids||[]).map(id=>all.find(c=>c.id===id)).filter(Boolean);}
 function copyMember(st,id){const src=casesOf(st).find(c=>c.id===id);const d=AssetCatalog.create('case');d.name=src.name;d.source=src.source;d.spec=structuredClone(src.spec||{});d.spec.case_id=src.spec?.case_id||src.id;st.catalog_drafts.push(d);return d.id;}
 function targetNote(st,w){
  const key=w.objectKey||'office';w.objectKey=key;
  const list=sets(st).filter(s=>s.object_key===key);
  if(w.setLocked&&w.setId){const s=sets(st).find(x=>x.id===w.setId);const pub=s?.status==='published'?' 这份已发布，保存后会生成新版本，旧任务仍用旧版本。':'';return `<div class="ux-info">将写入用例集「${E(s?.name||'')}」。${pub}保存后在成员表看到用例编号和标题。</div>`;}
  const mode=w.setMode||'new';
  const chosen=list.find(s=>s.id===(w.setId||list[0]?.id));
  const pub=mode==='existing'&&chosen?.status==='published'?'<p>这份已发布。保存后生成新版本，旧任务仍用旧版本。</p>':'';
  return `<div class="ux-card"><h3>写入哪个用例集</h3><div class="form-grid">${F('评测对象',`<select id="ux-import-object">${O(OBJECTS,key)}</select>`)}${F('目标',`<select id="ux-set-mode">${O([['new','新建并写入'],['existing','写入已有用例集']],mode)}</select>`)}${mode==='existing'?F('用例集',`<select id="ux-set-id">${O(list.map(s=>[s.id,s.name+(s.status==='published'?' · 已发布':'')]),w.setId||list[0]?.id||'')}</select>`):F('新用例集名称',`<input id="ux-set-name" value="${E(w.setName||'')}" placeholder="可用文件名或程序名">`)}</div>${pub}<p>确认后用例只出现在这个用例集里。已有相同编号时更新那一条，不另建。</p></div>`;
 }
 function targetLine(st,w){const s=w.setLocked&&w.setId?sets(st).find(x=>x.id===w.setId):((w.setMode||'new')==='existing'?sets(st).find(x=>x.id===w.setId):null);const name=s?.name||w.setName||'未命名用例集';const obj=OBJECTS.find(x=>x[0]===(s?.object_key||w.objectKey||'office'))?.[1]||'';const pub=s?.status==='published'?' 保存后生成 v'+((s.version||1)+1)+' 草稿，旧任务仍用 v'+s.version+'。':'';return `<div class="ux-info">将写入${E(obj)}的用例集「${E(name)}」。${pub}</div>${!s?`<label class="field">新用例集名称<input id="ux-set-name" value="${E(w.setName||'')}"><small>名称必填。读取来源后可使用文件名或程序名。</small></label>${w.sourceName||w.program?B('使用来源名称','use-source-name'):''}`:''}`;}
 function importPick(st,w){const card=(id,title,desc)=>B(`<strong>${title}</strong><small>${desc}</small>`,'pick-source',`data-source="${id}" class="import-source"`);return targetNote(st,w)+`<div class="ux-card"><h3>选择来源</h3><p>读入之后用同一张表核对编号、标题和处理，再写入上面的用例集。</p><div class="import-sources">${card('table','导入表格','Excel、CSV，或粘贴带表头的飞书表格')}${card('def','导入定义','一个 YAML 或 JSON 是一条用例，多条打成 zip')}${card('code','从自动化程序导入','读取这个对象已登记程序的入口清单')}</div></div>${footer(B('返回','home'),'')}`;}

 function ensureTarget(st,w){
  const list=sets(st);
  if(w.setLocked&&w.setId)return list.find(s=>s.id===w.setId)||list[0];
  if((w.setMode||'new')==='new'){const name=(w.setName||'').trim()||'未命名用例集';const s={id:'set-'+Date.now(),name,status:'draft',object_key:w.objectKey||'office',member_ids:[],version:1,owner:'demo-evaluator',dataset:'',scorer:''};list.unshift(s);w.setId=s.id;w.setMode='existing';w.setLocked=true;return s;}
  const mine=list.filter(s=>s.object_key===(w.objectKey||'office'));
  return mine.find(s=>s.id===w.setId)||mine[0];
 }
 function writableSet(st,w){
 const source=ensureTarget(st,w);
 if(source.status!=='published')return source;
 const next={...structuredClone(source),id:'set-'+crypto.randomUUID(),status:'draft',
  version:Math.max(...sets(st).filter(s=>series(s)===series(source)).map(s=>s.version||1))+1,
  previous_version_id:source.id,meta_ready:true};
 const ids=new Map(source.member_ids.map(id=>[id,copyMember(st,id)]));
 next.member_ids=[...ids.values()];
 delete next.published_members;
 sets(st).unshift(next);
 for(const c of w.cases||[])if(ids.has(c.draft_id))c.draft_id=ids.get(c.draft_id);
 w.setId=next.id;w.setLocked=true;w.setMode='existing';
 w.notice='已生成 v'+next.version+' 草稿。旧版本及其任务引用保留。';
 return next;
}
function attach(st,w){let s=ensureTarget(st,w);if(!s)return;if(s.status==='published'){const n={id:'set-'+Date.now(),name:s.name,status:'draft',object_key:s.object_key,member_ids:[...s.member_ids],version:(s.version||1)+1,owner:s.owner||'demo-evaluator',dataset:s.dataset||'',scorer:s.scorer||'',meta_ready:true};sets(st).unshift(n);w.setId=n.id;w.setLocked=true;w.setMode='existing';w.notice='已发布的用例集另存为新版本。旧版本仍给已有任务用。';s=n;}for(const c of w.cases||[]){if(c._replaced&&c.draft_id)s.member_ids=s.member_ids.map(id=>id===c._replaced?c.draft_id:id);}const other=new Set(st.case_sets.filter(x=>x.id!==s.id).flatMap(x=>x.member_ids));for(const c of w.cases){if(!c.draft_id||other.has(c.draft_id))continue;if(!s.member_ids.includes(c.draft_id))s.member_ids.push(c.draft_id);}w.setId=s.id;}
 const OBJECTS=[['office','Office'],['rag','北汽知行'],['pet','车载']];
 const PEOPLE={'demo-evaluator':'张宁','demo-business':'李敏','demo-developer':'赵明','demo-scoring':'王磊','demo-quality':'周琳','demo-system':'陈晨'};
 const ACTIONS={office:['文件上传','提交问题','采集回答','任务提交','产物下载','产物解析'],rag:['应用调用','检索记录采集'],pet:['环境复位','事件注入','关联交互','独立状态读回','清理','媒体读取','识别调用']};
 function personName(id){return PEOPLE[id]||id||'—';}
 function statusName(s){return s==='published'?'已发布':'草稿';}
 function actionPicker(w){const key=w.objectKey||'office';const list=ACTIONS[key]||[];w.actions=(w.actions||[]).filter(a=>list.includes(a));return F('评测对象',`<select id="ux-case-object">${O(OBJECTS,key)}</select>`,'换对象后，下面只列出这个对象的动作。')+`<div class="ux-section-label">可能的动作</div><div>${list.map(a=>`<label class="metric-choice"><input type="checkbox" data-ux-action="${E(a)}" ${(w.actions||[]).includes(a)?'checked':''}>${E(a)}</label>`).join('')}</div>`;}
 function home(st,w){
  const all=sets(st);const f=w.listFilter||={};
  const shown=all.filter(s=>!(f.name&&!s.name.includes(f.name))&&!(f.object&&s.object_key!==f.object)&&!(f.version&&String(s.version)!==String(f.version))&&!(f.dataset&&s.dataset!==f.dataset)&&!(f.scorer&&s.scorer!==f.scorer)&&!(f.owner&&s.owner!==f.owner)&&!(f.status&&s.status!==f.status));
  const uniq=pick=>[...new Set(all.map(pick).filter(v=>v!==''&&v!=null))];
  const sel=(id,value,pairs)=>`<select id="${id}">${O([['','全部'],...pairs],value||'')}</select>`;
  const rows=shown.map(s=>[B(E(s.name),'open-set',`data-id="${E(s.id)}" class="linkish"`)+'<small>'+E(series(s))+'</small>',E(OBJECTS.find(x=>x[0]===s.object_key)?.[1]||'—'),'v'+s.version,String(members(st,s).length),E(s.dataset||'—'),E(s.scorer||'—'),E(personName(s.owner)),statusName(s.status)]);
  const filters=`<tr class="ux-filters"><th><input id="ux-f-name" aria-label="筛选用例集" placeholder="筛选" value="${E(f.name||'')}"></th><th>${sel('ux-f-object',f.object,OBJECTS)}</th><th>${sel('ux-f-version',f.version,uniq(s=>s.version).map(v=>[String(v),'v'+v]))}</th><th></th><th>${sel('ux-f-dataset',f.dataset,uniq(s=>s.dataset).map(v=>[v,v]))}</th><th>${sel('ux-f-scorer',f.scorer,uniq(s=>s.scorer).map(v=>[v,v]))}</th><th>${sel('ux-f-owner',f.owner,uniq(s=>s.owner).map(v=>[v,personName(v)]))}</th><th>${sel('ux-f-status',f.status,[['draft','草稿'],['published','已发布']])}</th></tr>`;
  const head=['用例集','所属评测对象','版本','用例数','关联数据集','关联评分器','维护人','当前状态'];
  const grid=`<div class="table-scroll ux-table"><table><thead><tr>${head.map(x=>'<th>'+x+'</th>').join('')}</tr>${filters}</thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="8">没有符合筛选的用例集。</td></tr>'}</tbody></table></div>`;
  return `<div class="ux-page-heading"><div><h2>用例集</h2><p>默认列出全部用例集。筛选在表头，点名称进入里面的用例。</p></div><div class="actions">${B('批量导入','start-import')}${B('＋ 新建用例集','new-set','',true)}</div></div>${w.started&&!w.completed?`<div class="ux-info">有一份尚未写入用例集的${w.step===3?'自动化关联':'用例录入'}。${B('继续处理','resume')}${w.pendingStart?B('放弃当前进度并继续','discard-start'):''}</div>`:''}<div class="ux-stat-row"><div><strong>${shown.length}</strong><span>列出的用例集</span></div><div><strong>${shown.reduce((n,s)=>n+members(st,s).length,0)}</strong><span>用例</span></div></div>${grid}<div class="ux-hint-card"><strong>只评测模型回答或识别结果？</strong><span>直接使用数据集、指标和评分器，不必建用例集。</span><button data-act="quick-data">准备评测数据 →</button></div>`;
 }
 function bindingLabel(binding){
 if(!binding?.selector)return badge('人工执行','neutral');
 if(binding.trial_status==='PASSED')return badge('已试跑 · 通过','green');
 if(binding.trial_status==='FAILED')return badge('已试跑 · 失败','amber');
 return badge('已关联 · 待试跑','amber');
}
function setPage(st,w){w.setLocked=true;w.setMode="existing";
  const s=sets(st).find(x=>x.id===w.setId)||sets(st)[0];w.setId=s.id;
  const ms=members(st,s).filter(c=>!w.search||c.name.includes(w.search)||biz(c).includes(w.search)||(c.spec?.source_case_id||'').includes(w.search));
  const rows=ms.map(c=>[`<input type="checkbox" data-ux-member="${E(c.id)}" aria-label="选择${E(c.name)}" ${(w.memberSelected||[]).includes(c.id)?'checked':''}>`,`<strong>${E(biz(c))}</strong>${c.spec?.source_case_id?'':badge('系统编号','neutral')}`,`<strong>${E(c.name||'待补标题')}</strong>${c.spec?.source_run?'<small>来源 '+E(c.spec.source_run.run_id)+'</small>':''}`,bindingLabel(c.spec?.automation),B('关联自动化','open-auto',`data-id="${E(c.id)}"`)+B('编辑','open',`data-id="${E(c.id)}"`)+B('删除','remove-member',`data-id="${E(c.id)}"`)]);
  return `<div class="ux-page-heading"><div><h2>${E(s.name)}</h2><p>成员表同时显示用例编号和标题。已发布后再改，会生成新版本；编号不变，已有任务仍用旧版本。</p></div><div class="actions">${B('批量导入','start-import','data-from="set"')}${B('＋ 新建一条','start-new','data-from="set"',true)}</div></div>${w.notice?`<div class="ux-info">${E(w.notice)}</div>`:''}<div class="ux-list-tools">${B('返回用例集','back-sets')}${F('用例集名称',`<input id="ux-set-rename" aria-label="用例集名称" ${s.status==='published'?'readonly':''} value="${E(s.name)}">`)}${F('搜索',`<input id="ux-search" value="${E(w.search||'')}" placeholder="用例编号或标题">`)}</div>${(w.memberSelected||[]).length?`<div class="ux-selection">已选择 ${(w.memberSelected||[]).length} 条${B('关联自动化','members-auto','',true)}${B('另存为新用例集','save-as-set')}</div>`:''}${table(['选择','用例编号','标题','执行准备','操作'],rows)}${!ms.length?'<div class="ux-empty">这个用例集还没有用例。可以新建一条，或批量导入。</div>':''}`;
 }
 function source(st,w){if(w.tab==='import')return importPick(st,w);const target=targetLine(st,w);if(w.tab==='code')return target+`<div class="ux-card"><h3>选择已登记的自动化程序</h3><p>发现已有测试条目，再选择要沉淀的用例。</p>${programBox(st,w)}${programsFor(st,w).length?'<div class="ux-info">发现结果来自所选程序已登记的入口清单。</div>':''}</div>${footer(B('上一步','back-to-pick'),programsFor(st,w).length?B('查看发现结果','discover','',true):'')}`;
 if(w.tab==='def')return target+`<div class="ux-card"><h3>导入用例定义</h3><p>一个 YAML 或 JSON 文件是一条用例。多条用例打成 zip，包里每个文件一条。</p><div class="ux-upload"><span class="ux-upload-icon">↑</span><strong>选择定义文件</strong><span>.yaml / .yml / .json / .zip</span><label class="file-button">选择文件<input id="ci-def-file" type="file" accept=".yaml,.yml,.json,.zip"></label></div><details open><summary>一条用例怎么写</summary><pre>id: PDF-010
title: 页眉不遮挡
steps:
  - action: 打开生成的文件
    expected: 页眉不遮挡正文</pre><p>标题必填。编号可以不写。步骤使用 action 和 expected。</p></details>${B('使用一条示例','def-example')}</div>${footer(B('上一步','back-to-pick'),'')}`;
if(w.tab==='new')return target+`<div class="ux-card"><h3>填写用例内容</h3><p>先保存业务内容；预期结果或对应的评价方式可在发布前补齐。</p>${actionPicker(w)}${AIAssist.caseDraftBox(st,w)}<div class="form-grid">${F('用例编号',`<input id="ci-case-no" value="${E(w.caseNo||'')}" placeholder="如 PDF-003，可留空">`)}${['用例名称 *','前置条件','操作步骤','预期结果','测试输入'].map((l,i)=>F(l+AIAssist.newMark(w,i),`<textarea id="ci-new-${i}" rows="${i===2||i===3?4:2}" placeholder="${['例如：拒绝推荐后不执行车控','执行前需要具备的状态或材料','按实际操作顺序填写','具体应看到什么结果','本例的问题、参数或文件说明'][i]}">${E(w.new_values[i]||'')}</textarea>`)).join('')}</div>${elements(w)}${extra.filter(([e])=>w.elements.includes(e)).map(([,k,l])=>F(l,`<textarea id="ci-extra-${k}" rows="2">${E(w.extra_values[k]||'')}</textarea>`)).join('')}</div>${footer(B('返回用例集','home'),B('下一步：核对内容','single','',true))}`;
 return target+`<div class="ux-card"><h3>导入已有用例表格</h3><p>使用现有列名，无需先转换为 JSON。支持 Excel、CSV，或直接复制飞书表格。</p><div class="ux-upload"><span class="ux-upload-icon">↑</span><strong>选择用例文件</strong><span>.xlsx / .csv / .tsv</span><label class="file-button">选择文件<input id="ci-file" type="file" accept=".xlsx,.csv,.tsv"></label></div><details ${w.pasteOpen?'open':''}><summary>从飞书表格复制粘贴</summary><p>复制含表头的单元格区域，粘贴到下方。</p><textarea id="ci-source" rows="7" placeholder="在这里粘贴表格内容">${E(w.text||'')}</textarea></details><div class="ux-inline-help">先体验流程：${B('使用 3 条 Office 示例','example')}${AIAssist.B('使用列名不标准的车载示例','case-sample-table')}</div><details><summary>导入来源与适用范围</summary>${F('来源名称',`<input id="ci-namespace" value="${E(w.namespace)}">`,'同一来源重复导入时用于识别原用例。')}${elements(w)}</details></div>${footer(B('上一步','back-to-pick'),B('下一步：识别表格','parse','',true))}`;
 }
 function elements(w){return `<details class="ux-optional"><summary>按需增加：交互、状态和执行约束</summary>${F('适用对象',`<select id="ci-object-type">${O(CasePolicy.objectTypes,w.object_type)}</select>`)}<div>${CasePolicy.elements.map(([k,l])=>`<label class="metric-choice"><input type="checkbox" data-ci-element="${k}" ${w.elements.includes(k)?'checked':''}>${l}</label>`).join('')}</div><p>只选择本例实际需要检查的内容；已有手工用例可直接保留。</p></details>`;}
 function mapping(w,st){const ai=AIAssist.caseMapping(st,w),head=w.matrix?.[w.header]||[],preview=w.matrix?.[w.header+1]||[];const basic=CaseImport.fields.filter(f=>['source_case_id','title','preconditions','action','expected','input'].includes(f[0])),other=CaseImport.fields.filter(f=>!basic.includes(f));const rows=fs=>fs.map(([k,l])=>[`<strong>${l}${k==='title'?' *':''}</strong>`,`<select aria-label="${l}对应列" data-ci-map="${k}">${O([[-1,'暂不映射'],...head.map((h,i)=>[i,h||'第'+(i+1)+'列'])],w.mapping[k]??-1)}</select>`,E(preview[w.mapping[k]]||'—'),...(ai.any?[ai.cells[k]||'']:[])]),heads=['用例字段','取自表格哪一列','第一条数据',...(ai.any?['AI 建议']:[])];return `<div class="ux-card"><h3>确认表格识别结果</h3><div class="form-grid">${F('工作表',`<select id="ci-sheet">${O(w.sheets.map((s,i)=>[i,s.name]),w.sheet||0)}</select>`)}${F('表头所在行',`<select id="ci-header">${O(w.matrix.slice(0,12).map((r,i)=>[i,'第 '+(i+1)+' 行']),w.header)}</select>`)}${F('用例排版',`<select id="ci-layout">${O([['row','每行一个用例'],['steps','同一用例占多行步骤']],w.layout)}</select>`)}</div><h4>表格列与用例字段的对应关系</h4><p>已识别的列自动带入，只需调整不正确的对应关系。</p>${ai.bar}${table(heads,rows(basic))}<details><summary>其他字段（标签、约束、已有脚本等）</summary>${table(heads,rows(other))}</details></div>${footer(B('上一步','back-step'),B('下一步：核对处理','preview','',true))}`;}

 function originOf(c){if(c.source_snapshot?.kind==='definition_file')return c.source_snapshot.file||'定义文件';if(c.source_snapshot?.kind==='automation_discovery'||c.binding?.selector)return '程序入口';if(c.source_rows?.length)return '第 '+c.source_rows.join('、')+' 行';return c.source_namespace||'—';}
 function targetMembers(st,w){const s=w.setLocked&&w.setId?sets(st).find(x=>x.id===w.setId):((w.setMode||'new')==='existing'?sets(st).find(x=>x.id===w.setId):null);return s?members(st,s):[];}
 function classifyBatch(st,w){const have=new Map();for(const m of targetMembers(st,w)){const id=String(m.spec?.source_case_id||'').trim();if(id)have.set(id,m);}for(const c of w.cases||[]){const id=String(c.source_case_id||'').trim();const hit=id?have.get(id):null;c.match_id=hit?.id||'';if(c.deal==='skip'||c.deal==='drop')continue;c.deal=hit?'update':'add';}}
 function batchGaps(c,counts){const g=[];if(!String(c.title||'').trim())g.push('待补标题');const expected=(c.steps||[]).some(s=>String(s.expected||'').trim());if(!expected)g.push('待补预期');const id=String(c.source_case_id||'').trim();if(id&&counts[id]>1)g.push('本批编号重复');return g;}
 function batchReview(st,w){classifyBatch(st,w);if(!w.cases.length)return `<div class="ux-card"><h3>没有可导入的完整用例</h3>${errors(w)}<p>请检查来源后重新读取。</p></div>${footer(B('上一步','back-step'),'')}`;const counts={};for(const c of w.cases){const id=String(c.source_case_id||'').trim();if(id)counts[id]=(counts[id]||0)+1;}const code=w.tab==='code';const heads=['处理','用例编号','标题','来自',...(code?['程序入口']:[]),'缺什么'];const body=w.cases.map((c,i)=>{const opts=(c.match_id?[['update','更新这条']]:[['add','新增']]).concat([['skip','跳过'],['drop','本次不导入']]);const gaps=batchGaps(c,counts);const from=`${E(originOf(c))}<div>${B(w.openRow===i?'收起步骤':'步骤','toggle-row',`data-index="${i}"`)}</div>`;const cells=[`<select data-ux-deal="${i}" aria-label="第${i+1}条的处理">${O(opts,c.deal||'add')}</select>`,`<input data-ci-edit="${i}|source_case_id" aria-label="第${i+1}条用例编号" value="${E(c.source_case_id||'')}" placeholder="可留空">`,`<input data-ci-edit="${i}|title" aria-label="第${i+1}条标题" value="${E(c.title||'')}">`,from];if(code)cells.push(E(c.binding?.selector||c.source_snapshot?.selector||'—'));cells.push(gaps.length?`<span class="ux-gap">${gaps.map(E).join('、')}</span>`:'—');const steps=(c.steps||[]).map((s,j)=>`<div class="ux-step-row"><span>${j+1}</span><div>${F('操作',`<textarea rows="2" data-ci-step="${i}|${j}|action">${E(s.action||'')}</textarea>`)}</div><div>${F('预期',`<textarea rows="2" data-ci-step="${i}|${j}|expected">${E(s.expected||'')}</textarea>`)}</div></div>`).join('')||'<p>这条没有逐步预期。程序来源保留入口，预期可以后补，或交给指标评价。</p>';return '<tr>'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>'+(w.openRow===i?`<tr class="ux-batch-more"><td colspan="${heads.length}">${steps}</td></tr>`:'');}).join('');const n=w.cases.filter(c=>c.deal==='add'||c.deal==='update').length;return targetLine(st,w)+`<div class="ux-card"><h3>核对这一批</h3><p>相同编号默认更新这条。标题空着的行不能写入。同一批里两个相同编号，要改掉一个或跳过一个。</p>${errors(w)}<div class="table-scroll ux-table ux-batch"><table><thead><tr>${heads.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div></div>${footer(B('上一步','back-step'),B('写入 '+n+' 条','save-content','',true))}`;}
 function bindUpdates(st,w,live){const ms=targetMembers(st,w);for(const c of live){if(c.deal!=='update')continue;const id=String(c.source_case_id||'').trim();const hit=ms.find(m=>String(m.spec?.source_case_id||'').trim()===id);if(!hit){c.deal='add';c.draft_id='';continue;}// A content reimport does not authorize a program replacement.
 if(hit.spec.automation?.selector){
  c.binding=structuredClone(hit.spec.automation);
  c.binding.trial_status='NOT_RUN';
  c.execution_mode=hit.spec.execution_mode;
  c.base_spec={...hit.spec,inline_inputs:{...hit.spec.inline_inputs,...((c.input||(w.tab==='table'&&w.mapping?.input>=0))?{text:c.input||''}:{})}};
 }
 if(hit.status==='published'){const d=AssetCatalog.revise(hit,true);st.catalog_drafts.push(d);c.draft_id=d.id;c._replaced=hit.id;}else c.draft_id=hit.id;}}
 function saveBatch(st,w,core){classifyBatch(st,w);const live=w.cases.filter(c=>c.deal==='add'||c.deal==='update');if(!live.length)throw Error('请至少保留一条要写入的用例');const missing=live.filter(c=>!String(c.title||'').trim());if(missing.length)throw Error('还有 '+missing.length+' 条没有标题，补上后再写入');const seen={};for(const c of live){const id=String(c.source_case_id||'').trim();if(id)seen[id]=(seen[id]||0)+1;}const dup=Object.keys(seen).filter(id=>seen[id]>1);if(dup.length)throw Error('同一批里编号 '+dup.join('、')+' 重复，请改掉一个或改成跳过');const all=w.cases;writableSet(st,w);bindUpdates(st,w,live);w.cases=live;core('save');attach(st,w);w.cases=all;w.added=live.filter(c=>c.deal==='add').length;w.updated=live.filter(c=>c.deal==='update').length;w.skipped=all.length-live.length;w.savedCount=live.filter(c=>c.draft_id).length;w.message=`已写入 ${w.savedCount} 条。新增 ${w.added}，更新 ${w.updated}，跳过 ${w.skipped}。`;w.batchNote=w.message;w.completed='content';w.step=4;}
 function review(w,st){if(!w.editExisting&&['table','def','code'].includes(w.tab))return batchReview(st,w);const i=Math.min(w.activeCase,w.cases.length-1),c=w.cases[i];if(!c)return `<div class="ux-card"><h3>没有可导入的完整用例</h3>${errors(w)}<p>请检查列对应关系和错误行后重新解析。</p></div>${footer(B('返回上一步','back-step'), '')}`;
 return `<div class="ux-review-head"><div><strong>${w.cases.length} 条用例待保存</strong><span>逐条核对内容；可先保存草稿，再补齐预期或自动化。</span></div>${w.errors.length?badge(w.errors.length+'处导入问题','amber'):badge('表格解析完成','green')}</div>${errors(w)}<div class="ux-master-detail"><div class="ux-case-list">${w.cases.map((c,j)=>B(`<span>${j+1}</span><strong>${E(c.title)}</strong><small>${E(c.source_case_id||'保存后显示系统编号')}</small>`,'select-case',`data-index="${j}" class="${i===j?'active':''}"`)).join('')}</div><div class="ux-card ux-case-detail"><div class="ux-detail-title"><span>第 ${i+1} / ${w.cases.length} 条</span>${badge(c.binding?'已关联 · 待验证':'人工执行')}${!w.editExisting?B('本次不导入','exclude-case',`data-index="${i}"`):''}</div>${AIAssist.caseMarksStrip(w,i)}${F('用例编号',`<input data-ci-edit="${i}|source_case_id" value="${E(c.source_case_id||'')}" placeholder="如 PDF-003，可留空">`)}${F('标题'+AIAssist.markBadge(c,'title'),`<input data-ci-edit="${i}|title" value="${E(c.title)}">`)}<div class="form-grid">${F('验证目标',`<textarea data-ci-edit="${i}|objective" rows="2" placeholder="本例要验证什么">${E(c.objective||'')}</textarea>`)}${F('前置条件'+AIAssist.markBadge(c,'preconditions'),`<textarea data-ci-edit="${i}|preconditions" rows="2">${E(c.preconditions||'')}</textarea>`)}</div>${c.base_spec?.sample_refs?.length?'<div class="ux-info">本例使用已关联的数据集样本。保存时保留原数据引用。</div>':c.base_spec&&Object.keys(c.base_spec.inline_inputs||{}).some(k=>k!=='text')?'<div class="ux-info">本例包含多项输入，已保留原字段及其值。可在资产详情中编辑数据与引用。</div>':F('测试输入'+AIAssist.markBadge(c,'input'),`<textarea data-ci-edit="${i}|input" rows="2">${E(c.input||'')}</textarea>`)}${c.base_spec?.inline_expected&&Object.keys(c.base_spec.inline_expected).some(k=>k!=='steps')?`<div class="ux-info"><strong>本例已有参考内容</strong>${Object.entries(c.base_spec.inline_expected).filter(([k])=>k!=='steps').map(([k,v])=>'<div>'+E(k)+'：'+E(typeof v==='object'?JSON.stringify(v):v)+'</div>').join('')}<small>保留已有参考；下面的逐步预期会一并保存。</small></div>`:''}<div class="ux-section-label">操作与预期结果 ${B('＋ 添加一步','add-step',`data-index="${i}"`)}</div>${(c.steps||[]).map((s,j)=>`<div class="ux-step-row"><span>${j+1}</span><div>${F('操作'+(j?'':AIAssist.markBadge(c,'action')),`<textarea rows="2" data-ci-step="${i}|${j}|action">${E(s.action)}</textarea>`)}</div><div>${F('预期'+(j?'':AIAssist.markBadge(c,'expected')),`<textarea rows="2" data-ci-step="${i}|${j}|expected">${E(s.expected)}</textarea>`)}</div></div>`).join('')||'<div class="ux-info">已从代码发现测试入口。请添加判断依据，或保存后选择对应指标与评分器。</div>'}<details ${(c.case_elements||[]).length?'open':''}><summary>本例的交互、状态和约束</summary><div>${CasePolicy.elements.map(([k,l])=>`<label class="metric-choice"><input type="checkbox" data-ci-case-element="${i}|${k}" ${(c.case_elements||[]).includes(k)?'checked':''}>${l}</label>`).join('')}</div>${extra.filter(([e])=>(c.case_elements||[]).includes(e)).map(([,k,l])=>F(l,`<textarea data-ci-requirement="${i}|${k}" rows="2">${E(c.requirements?.[k]||'')}</textarea>`)).join('')}</details>${AIAssist.caseFindings(st,w,i)}<div class="ux-detail-foot">${E(c.source_namespace)}${c.source_rows?.length?' · 原表第 '+c.source_rows.join('、')+' 行':''}</div></div></div>${footer(B(w.editExisting?'返回用例集':'上一步','back-step'),B('保存 '+w.cases.length+' 条用例','save-content','',true))}`;
 }
 function errors(w){return w.errors.length?`<details open class="ux-errors"><summary>${w.errors.length} 处问题需要检查，受影响的用例尚未导入</summary>${table(['文件或原表行','原因'],w.errors.map(e=>[E(String(e.line)),E(e.reason)]))}</details>`:'';}
 function objectOfProgram(x){if(x.object_key)return x.object_key;const n=(x.name||'')+' '+(x.ref||'');if(/知行|知识问答|\/rag\//.test(n))return 'rag';if(/车载|宠物|\/pet/.test(n))return 'pet';if(/Office|PDF|文件组|\/pdf\/|\/report\//.test(n))return 'office';return '';}
 function programsFor(st,w){const key=w.objectKey||'office';return (st.implementations||[]).filter(x=>x.kind==='executor'&&objectOfProgram(x)===key);}
 function programSelect(st,w){const list=programsFor(st,w);const cur=list.some(x=>x.ref===w.program)?w.program:(list[0]?.ref||'');w.program=cur;return F('自动化程序',`<select id="ci-program">${O(list.map(x=>[x.ref,x.name+' · v'+x.version]),cur)}</select>`,'只列出当前对象已登记的程序。');}
 function programBox(st,w){const list=programsFor(st,w);const go=`<div class="actions">${B('去配置自动化程序','go-config','',true)}</div><p>打开这个对象的执行器配置。保存后回到这一步，并选中刚登记的程序。</p>`;if(!list.length){w.program='';return `<div class="ux-empty"><strong>这个对象还没有自动化程序</strong>${go}</div>`;}return programSelect(st,w)+go;}
 function automation(st,w){const s=stats(w);if(w.autoStep===0)return `<div class="ux-card"><h3>${E(sets(st).find(set=>set.id===w.setId)?.name||"当前集")} · 为 ${s.total} 条用例选择自动化程序</h3>${programBox(st,w)}<div class="ux-info">系统会先按已有用例编号匹配，展示结果后由你确认。</div>${table(['本次关联的业务用例','当前执行方式'],w.cases.map(c=>[E(c.title)+'<small>'+E(c.source_case_id||'系统编号')+'</small>',c.binding?'已有绑定，将保留':'人工执行']))}<details><summary>使用已有的关联表</summary><p>先选择程序；关联表填写“来源用例编号”和“自动化入口”，来源名称可沿用本批设置。</p><input type="file" id="ci-inventory-file" accept=".xlsx,.csv,.tsv"><textarea id="ci-inventory" rows="4" placeholder="粘贴关联表"></textarea>${B('读取关联表','association-table')}</details></div>${footer(B('返回用例集','home'),programsFor(st,w).length?B('查看匹配结果','match','',true):'')}`;
 if(w.autoStep===1)return `<div class="ux-auto-summary">${badge(s.unique+' 条明确匹配','green')}${badge(w.cases.length-s.unique-s.bound+' 条待处理','amber')}${badge(s.bound+' 条保留已有关系')}</div><div class="ux-card"><h3>确认用例与自动化的对应关系</h3><p>明确匹配可一并确认；其他用例可以逐条选择，或保留人工执行。</p>${table(['业务用例','匹配结果','要关联的自动化用例'],w.cases.map((c,i)=>{const m=w.matches?.[i];return [E(c.title)+'<small>'+E(c.source_case_id||'无来源编号')+'</small>',badge(c.binding?'保留已有关系':c.keep_manual?'保持人工执行':m?.status==='unique'?'编号一致':m?.status==='conflict'?'多个候选':m?.status==='suggested'?'仅名称相同':'没有匹配',m?.status==='unique'?'green':'amber')+AIAssist.matchReason(st,w,i),`<select data-ci-bind="${i}" aria-label="${E(c.title)}的自动化用例">${O([...(c.binding?[['__keep__','保留原关联：'+entryLabel(w.entries.find(e=>e.selector===c.binding.selector&&e.program_version===c.binding.program_version)||{title:'已登记自动化用例',selector:c.binding.selector})]]:[]),...(m?.status==='unique'?[['__recommend__','推荐：'+entryLabel(m.entry)]]:[]),['','保留人工执行，不关联'],...w.entries.filter(e=>e.program_version===w.program).map(e=>[e.selector,entryLabel(e)])],c.binding?'__keep__':c.keep_manual?'':m?.status==='unique'?'__recommend__':'')}</select>`];}))}</div>${footer(B('上一步','auto-back'),B(s.unique?'确认 '+s.unique+' 条明确匹配，下一步':'下一步：核对输入','confirm-matches','',true))}`;
 return `<div class="ux-card"><h3>核对自动化需要的输入</h3><p>已关联 ${s.bound} 条；其余 ${s.total-s.bound} 条保留人工执行。</p>${w.bindingIssues?.length?'<div role="alert" class="ux-alert">'+w.bindingIssues.map(E).join('<br>')+'</div>':''}${AIAssist.paramBar(st,w)}${w.cases.filter(c=>c.binding).map(c=>{const i=w.cases.indexOf(c),e=w.entries.find(e=>e.selector===c.binding.selector&&e.program_version===c.binding.program_version);return `<div class="ux-param-card"><strong>${E(c.title)}</strong><span> → ${E(e?entryLabel(e):'原有自动化版本')}</span>${(e?.parameters||[]).map(p=>F((p.label||({question:'问题'}[p.key])||p.key)+(p.required?' *':''),`<select data-ci-param="${i}|${E(p.key)}">${O([['','请选择输入来源'],...CaseImport.inputSources(c).map(x=>[x,x==='inputs.text'?'本例测试输入':x.slice(7)])],c.binding.parameter_mapping.find(m=>m.target===p.key)?.source||'')}</select>`)).join('')||'<p>无需额外填写参数，复用已登记配置。</p>'}<details><summary>程序入口与映射记录</summary><pre>${E(JSON.stringify(c.binding,null,2))}</pre></details></div>`;}).join('')}</div>${footer(B('上一步','auto-back'),B('检查并保存关联','save-auto','',true))}`;
 }
 function complete(w){if(['table','def','code'].includes(w.tab)&&w.completed==='content')return `<div class="ux-complete"><div class="ux-success-icon">✓</div><h2>已写入用例集</h2><p>${E(w.message)}</p><div class="ux-complete-stats"><div><strong>${w.added||0}</strong><span>新增</span></div><div><strong>${w.updated||0}</strong><span>更新</span></div><div><strong>${w.skipped||0}</strong><span>跳过</span></div></div><div class="actions">${B('返回用例集','home','',true)}${B('继续改刚才这批','review')}</div></div>`;const s=stats(w);return `<div class="ux-complete"><div class="ux-success-icon">✓</div><h2>${w.completed==='automation'?'自动化关联已保存':'用例已保存'}</h2><p>${E(w.message)}</p><div class="ux-complete-stats"><div><strong>${w.savedCount??s.total}</strong><span>本次保存</span></div><div><strong>${s.bound}</strong><span>已关联 · 待试跑 ${w.cases.filter(c=>c.binding&&!['PASSED','FAILED'].includes(c.binding.trial_status)).length} 条</span></div><div><strong>${s.total-s.bound}</strong><span>人工执行</span></div></div><p>${w.completed==='automation'?'在评测任务中完成试跑，核对实际输出后再正式运行。':'用例内容已保留。需要自动执行时，可继续关联现有程序。'}</p><div class="actions">${B('返回用例集','home','',true)}${w.completed!=='automation'?B('继续关联自动化','automation'):''}${B('继续核对内容','review')}${w.cases.some(c=>c.draft_id)?B('检查与发布','publish'):''}</div></div>`;}
 function view(st,w){init(w);if(w.workspace==='set')return setPage(st,w);if(w.workspace==='home')return home(st,w);const batch=['import','table','def','code'].includes(w.tab),auto=w.step===3||w.completed==='automation',labels=auto?['选择程序','确认匹配','核对输入','保存完成']:w.editExisting?['核对用例','保存完成']:w.tab==='new'?['填写内容','核对用例','保存完成']:batch?['选定用例集与来源','读取来源','核对处理','写入完成']:['选择文件','确认列对应','核对用例','保存完成'];const pos=auto?(w.step===4?3:w.autoStep):w.step===4?labels.length-1:w.editExisting?0:w.tab==='import'?0:batch?(w.step>=2?2:1):w.tab==='new'?(w.step===2?1:0):w.step;return `<div class="ux-wizard-heading"><div><h2>${auto?'关联自动化':w.editExisting?'编辑用例':w.tab==='new'?'新建用例':batch?'批量导入':'导入用例'}</h2></div>${w.step!==4?B('保存进度，稍后继续','home'):''}</div>${progress(labels,pos)}${w.inlineError?`<div class="ux-alert" role="alert">${E(w.inlineError)}</div>`:''}${w.step===4?complete(w):auto?automation(st,w):w.step===2?review(w,st):w.step===1?mapping(w,st):source(st,w)}`;}
 function capture(w){for(let i=0;i<5;i++){const el=document.getElementById('ci-new-'+i);if(el)w.new_values[i]=el.value;}for(const [,k]of extra){const el=document.getElementById('ci-extra-'+k);if(el)w.extra_values[k]=el.value;}for(const id of ['ci-source','ci-namespace','ci-program','ci-case-no','ux-set-name','ux-set-mode','ux-set-id']){const el=document.getElementById(id);if(!el)continue;if(id==='ci-source')w.text=el.value;else if(id==='ci-namespace')w.namespace=el.value;else if(id==='ci-program')w.program=el.value;else if(id==='ci-case-no')w.caseNo=el.value;else if(id==='ux-set-name')w.setName=el.value;else if(id==='ux-set-mode')w.setMode=el.value;else if(id==='ux-set-id')w.setId=el.value;}for(const el of document.querySelectorAll('[data-ci-edit],[data-ci-step],[data-ci-requirement]'))input(w,el);}
 function input(w,el){if(/^ci-new-[0-4]$/.test(el.id||'')){const n=el.id.slice(-1);if((w.new_values[n]||'')!==el.value)AIAssist.touchNew(w,n);w.new_values[n]=el.value;}if(el.id==='ci-source')w.text=el.value;if(el.id==='ci-namespace')w.namespace=el.value;if((el.id||'').startsWith('ci-extra-'))w.extra_values[el.id.slice(9)]=el.value;if(el.dataset.ciEdit){const [i,k]=el.dataset.ciEdit.split('|');if((w.cases[i][k]||'')!==el.value)AIAssist.touch(w.cases[i],k);w.cases[i][k]=el.value;if(k==='input'&&w.cases[i].base_spec&&w.cases[i].base_spec.inline_inputs?.text!==el.value){const c=w.cases[i];c.base_spec.inline_inputs={...c.base_spec.inline_inputs,text:el.value};if(c.binding)c.binding.trial_status='NOT_RUN';}}if(el.dataset.ciStep){const [i,j,k]=el.dataset.ciStep.split('|');if(j==='0'&&(w.cases[i].steps[j][k]||'')!==el.value)AIAssist.touch(w.cases[i],k);w.cases[i].steps[j][k]=el.value;}if(el.dataset.ciRequirement){const [i,k]=el.dataset.ciRequirement.split('|');w.cases[i].requirements||={};w.cases[i].requirements[k]=el.value;}}
 function open(st,ids,auto=false){const selection=CaseWorkbench.state(st);const owner=sets(st).find(s=>s.member_ids.includes(ids[0]));if(owner){selection.setId=owner.id;selection.setLocked=true;selection.setMode='existing';selection.objectKey=owner.object_key;}const rows=ids.map(id=>st.catalog_drafts.find(d=>d.id===id)||st.assets.find(a=>a.version_id===id||a.id===id)).filter(Boolean),cases=[];for(let d of rows){if(d.status==='published'){const previous=st.catalog_drafts.find(x=>x.catalog_key==='case'&&x.id===d.id);d=previous||AssetCatalog.revise(d);if(!previous)st.catalog_drafts.push(d);}CaseWorkbench.openDraft(st,d);cases.push(CaseWorkbench.state(st).cases[0]);}const w=CaseWorkbench.state(st);w.batchNote='';w.cases=cases;w.workspace='edit';w.started=true;w.editExisting=true;w.step=auto?3:2;w.autoStep=0;w.activeCase=0;w.completed=null;w.bindingIssues=[];w.errors=[];w.matches=null;}
 function applySetFields(st,w){const rn=document.getElementById('ux-set-rename');if(rn&&w.setId){const s=(st.case_sets||[]).find(x=>x.id===w.setId);if(s&&s.status!=='published'&&rn.value.trim())s.name=rn.value.trim();}const sn=document.getElementById('ux-set-name');if(sn)w.setName=sn.value;const sm=document.getElementById('ux-set-mode');if(sm)w.setMode=sm.value;const si=document.getElementById('ux-set-id');if(si)w.setId=si.value;const no=document.getElementById('ci-case-no');if(no)w.caseNo=no.value;}
 function action(st,a,b={dataset:{}}){const w=init(CaseWorkbench.state(st));capture(w);applySetFields(st,w);w.inlineError='';const core=(name)=>CaseWorkbench.action(st,name,b);if((a==='open'||a==='open-auto'||a==='members-auto'||a==='selected-auto')&&hasWork(w)){w.pendingStart=a;w.pendingArgs={...b.dataset};w.workspace='home';return;}if(a==='home'){applySetFields(st,w);w.workspace=w.step===4&&w.setId?'set':'home';if(w.step===4){const note=w.batchNote||'';w.started=false;w.completed=null;w.notice=note;}return;}if(a==='resume'){w.workspace='edit';w.pendingStart=null;return;}if(a==='publish')return 'publish';if(a==='discard-start'){const next=w.pendingStart,args=w.pendingArgs||{};w.started=false;w.pendingStart=null;w.pendingArgs=null;return action(st,next,{dataset:args});}if(a.startsWith('start-')){if(hasWork(w)){w.pendingStart=a;w.pendingArgs={...b.dataset};w.workspace='home';return;}Object.assign(w,{workspace:'edit',started:true,pendingStart:null,namespace:a==='start-new'?'平台新建':a==='start-def'?'用例定义':'用例表格',tab:a.slice(6),step:0,cases:[],errors:[],matches:null,completed:null,editExisting:false,activeCase:0,autoStep:0,new_values:{},extra_values:{},ai_new_marks:{},ai_case_text:'',ai_case_preview:null,elements:[],selected:[],text:'',matrix:null,sheets:[],sourceName:'',inlineError:'',parsedSignature:null,entries:[],program:st.implementations.find(x=>x.kind==='executor')?.ref});if(b.dataset.from==='set'){w.setLocked=true;const s=sets(st).find(x=>x.id===w.setId);if(s?.object_key)w.objectKey=s.object_key;}else{w.setLocked=false;w.setMode='new';if(!w.setName&&a!=='start-import')w.setName=({office:a==='start-code'?'Office 自动化':'Office 版面',rag:a==='start-code'?'知行自动化':'北汽知行',pet:a==='start-code'?'车载自动化':'主动服务'})[w.objectKey||'office'];}if(a==='start-import'){w.tab='import';if(!w.setLocked&&w.listFilter?.object)w.objectKey=w.listFilter.object;if(!w.setLocked)w.setName='';}return;}if(a==='open'||a==='open-auto'){open(st,[b.dataset.id],a==='open-auto');return;}if(a==='members-auto'){
 const set=sets(st).find(s=>s.id===w.setId);
 const ids=[...new Set(w.memberSelected||[])];
 if(!ids.length||!set||ids.some(id=>!members(st,set).some(c=>c.id===id)))throw Error('成员发生变化，请重新选择当前集内的用例');
 open(st,ids,true);
 w.memberSelected=[];
 return;
}if(a==='selected-auto'){if(!w.selected.length)throw Error('先选择需要关联的用例');open(st,w.selected,true);return;}if(a==='clear-selection'){w.selected=[];return;}if(a==='back-sets'){w.workspace='home';w.notice='';return;}if(a==='open-set'){w.setId=b.dataset.id;w.workspace='set';w.memberSelected=[];w.search='';w.notice='';return;}if(a==='new-set'){w.search='';const s={id:'set-'+Date.now(),name:'未命名用例集',status:'draft',object_key:w.objectKey||'office',member_ids:[],version:1,owner:'demo-evaluator',dataset:'',scorer:''};sets(st).unshift(s);w.setId=s.id;w.workspace='set';w.memberSelected=[];w.notice='';return;}if(a==='remove-member'){const old=sets(st).find(x=>x.id===w.setId);const index=old.member_ids.indexOf(b.dataset.id);const s=writableSet(st,w);b.dataset.id=s.member_ids[index];if(s)s.member_ids=s.member_ids.filter(x=>x!==b.dataset.id);const idx=st.catalog_drafts.findIndex(d=>d.id===b.dataset.id&&d.status==='draft');if(idx>=0)st.catalog_drafts.splice(idx,1);w.memberSelected=(w.memberSelected||[]).filter(x=>x!==b.dataset.id);return;}if(a==='save-as-set'){const ids=w.memberSelected||[];if(!ids.length)throw Error('先勾选要带走的用例');const src=sets(st).find(x=>x.id===w.setId);const n={id:'set-'+Date.now(),name:(src?.name||'用例集')+' · 部分',status:'draft',object_key:src?.object_key||w.objectKey||'office',member_ids:ids.map(id=>copyMember(st,id)),version:1,owner:src?.owner||'demo-evaluator',dataset:src?.dataset||'',scorer:src?.scorer||''};sets(st).unshift(n);w.setId=n.id;w.memberSelected=[];w.notice='已另存为新用例集，用例编号和标题已带上';return;}if(a==='toggle-row'){w.openRow=w.openRow===+b.dataset.index?-1:+b.dataset.index;return;}if(a==='exclude-case'){w.cases.splice(+b.dataset.index,1);w.activeCase=Math.min(w.activeCase,Math.max(0,w.cases.length-1));return;}if(a==='select-case'){w.activeCase=+b.dataset.index;return;}if(a==='add-step'){const c=w.cases[+b.dataset.index];c.steps.push({step_id:'step-'+(c.steps.length+1),action:'',expected:''});return;}if(a==='example'){core('example');w.namespace='Office-PDF';w.pasteOpen=true;return;}if(a==='parse'){core('parse');return;}if(a==='preview'){const signature=JSON.stringify([w.matrix,w.header,w.mapping,w.layout,w.namespace]);if(w.parsedSignature!==signature){core('preview');w.parsedSignature=signature;}else w.step=2;w.activeCase=0;return;}if(a==='single'){if(!String(w.new_values[0]||'').trim())throw Error('请填写标题');if(!w.setLocked&&(w.setMode||'new')==='new'&&!String(w.setName||'').trim())throw Error('请填写用例集名称');core('single');if(w.cases[0]){w.cases[0].source_case_id=(w.caseNo||'').trim();w.cases[0].allowed_actions=[...(w.actions||[])];w.cases[0].base_spec={...(w.cases[0].base_spec||{}),allowed_actions:[...(w.actions||[])],object_key:w.objectKey||'office'};}AIAssist.carryNewMarks(w);return;}if(a==='use-source-name'){const name=w.sourceName||st.implementations.find(x=>x.ref===w.program)?.name;if(name)w.setName=name.replace(/\.(yaml|yml|json|zip|xlsx|csv|tsv)$/i,'');return;}if(a==='back-to-pick'){w.tab='import';w.step=0;return;}if(a==='pick-source'){const src=b.dataset.source;if(!['table','def','code'].includes(src))return;if(!w.setLocked){if((w.setMode||'new')==='new'){if(!String(w.setName||'').trim())throw Error('请填写用例集名称');}else{const mine=sets(st).filter(s=>s.object_key===(w.objectKey||'office'));w.setId=mine.some(s=>s.id===w.setId)?w.setId:(mine[0]?.id||'');if(!w.setId)throw Error('这个对象还没有用例集，请改为新建并写入');w.setMode='existing';}}w.tab=src;w.step=0;w.namespace=src==='def'?'用例定义':src==='code'?'程序发现':'用例表格';return;}if(a==='go-config'){st.caseConfigReturn={objectKey:w.objectKey||'office',setId:w.setId,setLocked:!!w.setLocked,setMode:w.setMode||'new',setName:w.setName||'',tab:w.tab||'code',step:w.step||0,autoStep:w.autoStep||0};return 'config-executor';}if(a==='def-example'){w.cases=[{...CaseDefs.toCase({id:'PDF-010',title:'页眉不遮挡',objective:'页眉不盖住正文',steps:[{action:'打开生成的文件',expected:'页眉不遮挡正文'}]},'示例.yaml',w.namespace||'用例定义'),object_type:w.object_type,case_elements:[...(w.elements||[])]}];w.errors=[];w.step=2;w.activeCase=0;w.openRow=-1;return;}if(a==='discover'){if(!programsFor(st,w).length)throw Error('先登记这个对象的自动化程序');w.namespace=w.namespace||'Office-PDF';core('discover');w.step=2;w.openRow=-1;return;}if(a==='mapping'){w.step=1;return;}if(a==='review'){w.step=2;w.completed=null;return;}if(a==='back-step'){if(!w.cases.length)w.parsedSignature=null;if(w.editExisting){w.workspace='set';w.started=false;w.cases=[];w.editExisting=false;return;}w.step=w.step===2?(w.tab==='table'?1:0):0;return;}if(a==='save-content'&&!w.completed){
 if(!w.setLocked&&w.setMode==='new'&&!w.setName?.trim())throw Error('请填写用例集名称');
 const dest=sets(st).find(x=>x.id===w.setId);
 if(w.setLocked&&!dest)throw Error('目标用例集已失效，请重新选择');
 if(w.tab==='new'&&!w.editExisting&&dest&&w.setLocked){
   if(!dest.member_ids.length&&dest.status==='draft')dest.object_key=w.objectKey||dest.object_key;
   if(dest.object_key!==w.objectKey)throw Error('对象不匹配，请返回选择对应的用例集');
 }
 if(w.editExisting||w.tab==='new'){
   for(const c of w.cases){
     const key=String(c.source_case_id||'').trim();
     if(key&&targetMembers(st,w).some(m=>m.id!==c.draft_id&&String(m.spec?.source_case_id||'').trim()===key))throw Error('本版本已有该编号，请更换或留空');
   }
 }
}
if(a==='save-content'&&w.completed)return;if(a==='save-content'&&['table','def','code'].includes(w.tab)){saveBatch(st,w,core);return;}if(a==='save-content'||a==='save-auto'){const missing=w.cases.filter(c=>!String(c.title||'').trim());if(missing.length)throw Error('还有 '+missing.length+' 条没有标题，补上后再保存');if(a==='save-auto'){w.bindingIssues=w.cases.flatMap(c=>CaseImport.validateBindings(c,w.entries.find(e=>e.selector===c.binding?.selector&&e.program_version===c.binding?.program_version)).map(x=>c.title+'：'+x));if(!w.cases.some(c=>c.binding))w.bindingIssues.push('还没有关联自动化用例；可以返回列表保留人工执行。');if(w.bindingIssues.length)return;}writableSet(st,w);
 if(a==='save-auto'&&w.cases.every(c=>c.draft_id)){
  // A binding operation must not re-serialize steps, sample references or expected results.
  const drafts=w.cases.map(c=>st.catalog_drafts.find(d=>d.id===c.draft_id));
  if(drafts.some(d=>!d))throw Error('成员已变化，请返回用例集重新选择');
  w.cases.forEach((c,i)=>{
   const d=drafts[i], before=AssetCatalog.fingerprint(d);
   d.spec.automation=structuredClone(c.binding||{});
   d.spec.execution_mode=c.execution_mode;
   if(before!==AssetCatalog.fingerprint(d)){
    delete d.validation;delete d.technical_confirmation;delete d.business_confirmation;
   }
  });
 }else core('save');
 attach(st,w);w.savedCount=w.cases.filter(c=>c.draft_id).length;w.completed=a==='save-auto'?'automation':'content';
 if(a==='save-auto'){
  const bound=w.cases.filter(c=>c.binding).length;
  w.batchNote=w.message='已保存 '+bound+' 条关联，'+(w.cases.length-bound)+' 条人工执行。';
 }w.step=4;return;}if(a==='automation'){w.step=3;w.autoStep=0;w.completed=null;return;}if(a==='match'){if(!w.entries.length||!w.entries.some(e=>e.program_version===w.program))core('inventory');core('match');w.autoStep=1;return;}if(a==='association-table'){if(!w.entries.some(e=>e.program_version===w.program))core('inventory');core('inventory-paste');core('match');w.autoStep=1;return;}if(a==='confirm-matches'){core('bind-all');w.autoStep=2;return;}if(a==='auto-back'){w.autoStep=Math.max(0,w.autoStep-1);return;}}
 function change(st,el){const w=init(CaseWorkbench.state(st));applySetFields(st,w);if(el.dataset.uxDeal){const c=w.cases[+el.dataset.uxDeal];if(c)c.deal=el.value;return true;}if(el.dataset.uxMember){const id=el.dataset.uxMember;w.memberSelected=el.checked?[...new Set([...w.memberSelected,id])]:w.memberSelected.filter(x=>x!==id);return true;}if(el.id==='ux-import-object'){w.objectKey=el.value;const mine=sets(st).filter(s=>s.object_key===w.objectKey);if(!mine.some(s=>s.id===w.setId))w.setId=mine[0]?.id||'';return true;}if(el.id==='ux-object'||el.id==='ux-case-object'){w.objectKey=el.value;const allow=ACTIONS[w.objectKey]||[];w.actions=(w.actions||[]).filter(a=>allow.includes(a));return true;}if(el.dataset.uxAction){const name=el.dataset.uxAction;w.actions=el.checked?[...new Set([...(w.actions||[]),name])]:(w.actions||[]).filter(x=>x!==name);return true;}if(el.id&&el.id.startsWith('ux-f-')){w.listFilter||={};w.listFilter[el.id.slice(5)]=el.value;return true;}if(el.id==='ux-set-mode'){w.setMode=el.value;return true;}if(el.id==='ux-set-id'){w.setId=el.value;w.setMode='existing';return true;}if(el.dataset.uxSelect){const id=el.dataset.uxSelect;w.selected=el.checked?[...new Set([...w.selected,id])]:w.selected.filter(x=>x!==id);return true;}if(el.id==='ux-filter'){w.filter=el.value;return true;}if(el.id==='ux-search'){w.search=el.value;return true;}return false;}
 return {view,action,change,input,capture,open,init,sets,members,ensureTarget};
})();
;
'use strict';
const CaseWorkbench=(()=>{
 const I=CaseImport,E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const sample='用例编号\t用例名称\t前置条件\t操作步骤\t预期结果\t测试输入\t优先级\nPDF-001\t核对PDF额定电压\t设备说明PDF已上传\t提问额定电压\t回答12V，并引用第1页\t额定电压是多少？\tP0\nPDF-002\t资料缺失时说明无法回答\tPDF没有保修年限\t询问保修年限\t说明资料未提供，不编造\t保修几年？\tP1\nPDF-003\t检查生成文件版面\t已提出PDF整理任务\t打开产物检查版面\t表格不截断、数字清晰\t整理参数表\tP1';
 function state(st){return st.case_workbench||=( {step:0,tab:'table',object_type:'agent',elements:[],reuse_manual:true,text:sample,namespace:'Office-PDF',header:0,layout:'row',sheets:[],mapping:{},cases:[],errors:[],entries:[],message:''});}
 const extraFields=[['interaction','interaction_stop','交互停止条件','例如：收到拒绝后停止，最多1轮'],['state','initial_state','初始状态','例如：功能开启、车门已关闭'],['state','state_observation','状态观测方式','例如：读取车辆实际状态接口'],['constraints','forbidden_effects','禁止结果','例如：拒绝后不得发送车控'],['constraints','cleanup','结束后的恢复','例如：清理本次待交互请求']];
 const button=(t,a,attrs='')=>`<button type="button" data-act="ci-${a}" ${attrs}>${t}</button>`;
 const options=(rows,v)=>rows.map(([k,l])=>`<option value="${E(k)}" ${String(k)===String(v)?'selected':''}>${E(l)}</option>`).join('');
 const table=(h,rows)=>`<div class="table-scroll"><table><thead><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
 function programs(st){return st.implementations.filter(x=>x.kind==='executor').map(x=>[x.ref,x.name+' / '+x.version]);}
 function sampleEntries(st){const program=state(st).program||programs(st)[0][0];return [{title:'核对PDF额定电压',program_version:program,selector:'tests/test_pdf.py::test_voltage',case_refs:['Office-PDF:PDF-001'],parameters:[{key:'question',required:true}],file:'tests/test_pdf.py'}, {title:'资料缺失时说明无法回答',program_version:program,selector:'tests/test_pdf.py::test_missing',case_refs:['Office-PDF:PDF-002'],parameters:[{key:'question',required:true}],file:'tests/test_pdf.py'},{title:'检查生成文件版面',program_version:program,selector:'tests/test_layout.py::test_layout[portrait]',case_refs:[],parameters:[]},{title:'检查生成文件版面',program_version:program,selector:'tests/test_layout.py::test_layout[landscape]',case_refs:[],parameters:[]}];}
 function openDraft(st,d){const w=state(st),s=d.spec;w.object_type=s.object_type||'agent';w.elements=s.case_elements||[];w.reuse_manual=true;w.namespace=s.source_namespace||d.source;w.cases=[{ai_marks:structuredClone(d.ai_marks||{}),object_type:s.object_type||'agent',case_elements:[...(s.case_elements||[])],base_spec:structuredClone(s),draft_id:d.id,title:d.name,objective:s.objective,requirements:{interaction_stop:s.interaction_stop||'',initial_state:s.initial_state||'',state_observation:s.state_observation||'',forbidden_effects:(s.forbidden_effects||[]).join('\n'),cleanup:(s.cleanup||[]).join('\n')},preconditions:(s.preconditions||[]).join('\n'),steps:(s.manual_steps||[]).map(x=>({step_id:x.step_id,action:x.action_text,expected:s.inline_expected?.steps?.find(y=>y.step_id===x.step_id)?.text||''})),input:s.inline_inputs?.text||'',source_namespace:s.source_namespace||d.source,source_case_id:s.source_case_id||'',source_rows:s.source_rows||[],source_snapshot:s.source_snapshot||{},priority:s.priority,tags:(s.tags||[]).join(','),execution_mode:s.execution_mode||'manual',binding:s.automation?.selector?structuredClone(s.automation):null,gaps:[]}];w.program=s.automation?.program_version||programs(st)[0]?.[0];const found=sampleEntries(st),keys=new Set(w.entries.map(e=>e.program_version+'|'+e.selector));w.entries.push(...found.filter(e=>!keys.has(e.program_version+'|'+e.selector)));w.step=3;w.message='正在关联当前用例：'+d.name;}
 function applyAssociations(w,rows,program){const links=I.importEntries(rows,program,w.namespace),changes=[];for(const link of links){const candidates=w.cases.filter(c=>link.case_refs.includes(c.source_namespace+':'+c.source_case_id));if(candidates.length>1)throw Error('待关联业务用例的来源编号重复，请先处理');if(!candidates.length)continue;const existing=w.entries.find(e=>e.program_version===program&&e.selector===link.selector);if(!existing)throw Error('当前程序发现清单中不存在入口：'+link.selector+'；先完成程序发现');changes.push({c:candidates[0],selector:link.selector});}for(const {c,selector} of changes)c.suggested_selector=selector;w.matches=null;w.message='关联表识别'+changes.length+'条，未找到本批业务用例'+(links.length-changes.length)+'条；请预览批量关联后确认。';}
 function legacyView(st){const w=state(st),header=w.matrix?.[w.header]||[],program=w.program||programs(st)[0]?.[0];const policy=CasePolicy.decide(w);let body='';
 if(w.step===0)body=`<p>先保存业务用例；没有自动化脚本也可以完成导入。已有Excel／飞书表格可直接用原列名。</p><div class="actions">${button('新建一条','new')}${button('表格导入','table')}${button('从自动化代码发现','code')}</div><label class="field">来源范围<input id="ci-namespace" value="${E(w.namespace)}"><small>如Office-PDF。与原用例编号一起用于去重和自动关联。</small></label>${w.tab==='code'?`<label class="field">自动化程序固定版本<select id="ci-program">${options(programs(st),program)}</select></label><p>选择项目中已登记的自动化程序，收集测试入口、用例编号、参数实例及输出能力；不会将函数名当成完整业务预期。</p>${button('载入代码发现示例','discover')}<details><summary>平台约定的代码标记示例</summary><pre>@pytest.mark.case_id("Office-PDF:PDF-001")\ndef test_voltage():\n    ...</pre><p>case_id是项目登记的自定义标记。平台在固定版本环境中收集；参数化实例分别展示，不在浏览器执行代码。</p></details>`:w.tab==='new'?`<div class="form-grid">${['用例名称','前置条件','操作步骤','预期结果','测试输入'].map((x,i)=>`<label class="field">${x}<textarea id="ci-new-${i}" rows="3">${E(w.new_values?.[i]||'')}</textarea></label>`).join('')}</div>${extraFields.filter(([e])=>w.elements.includes(e)).map(([,k,l,ph])=>`<label class="field">${l}<textarea id="ci-extra-${k}" placeholder="${ph}">${E(w.extra_values?.[k]||'')}</textarea></label>`).join('')}${button('保存为手工用例草稿','single')}`:`<label class="file-button">选择Excel／CSV文件<input id="ci-file" type="file" accept=".xlsx,.csv,.tsv"></label><label class="field">或从飞书表格复制后粘贴<textarea id="ci-source" rows="8">${E(w.text)}</textarea></label><div class="actions">${button('载入Office表格示例','example')}${button('解析表格并配置映射','parse')}</div>`}`;
 if(w.step===1)body=`<div class="form-grid"><label class="field">工作表<select id="ci-sheet">${options(w.sheets.map((s,i)=>[i,s.name]),w.sheet||0)}</select></label><label class="field">表头行<select id="ci-header">${options((w.matrix||[]).slice(0,12).map((r,i)=>[i,'第'+(i+1)+'行：'+r.join(' / ').slice(0,70)]),w.header)}</select></label><label class="field">每条用例的排版<select id="ci-layout">${options([['row','每行一个用例'],['steps','同一用例占多行步骤']],w.layout)}</select></label></div><p>下表选择每列存到哪里。未映射的原列保留在来源快照；不会自动拼成模型提示。</p>${table(['平台字段','原表格列','第一条实际值'],I.fields.map(([k,l])=>[l,`<select data-ci-map="${k}">${options([[-1,'不导入此项'],...header.map((h,i)=>[i,h||'空表头 '+(i+1)])],w.mapping[k]??-1)}</select>`,E(w.matrix[w.header+1]?.[w.mapping[k]]||'')]))}${button('预览解析后的用例','preview')}`;
 if(w.step===2)body=`<p>解析为 ${w.cases.length} 条用例，隔离 ${w.errors.length} 行；当前默认执行方式为手工。多行步骤保留顺序及对应预期。</p>${table(['来源编号／原行','用例名称','步骤 → 预期','待补齐'],w.cases.map(c=>[E(c.source_case_id||'无来源编号')+'<small>原行 '+c.source_rows.join('、')+'</small>',`<input data-ci-edit="${w.cases.indexOf(c)}|title" value="${E(c.title)}">`,c.steps.map((s,j)=>`<label>操作 ${j+1}<textarea data-ci-step="${w.cases.indexOf(c)}|${j}|action">${E(s.action)}</textarea></label><label>预期 ${j+1}<textarea data-ci-step="${w.cases.indexOf(c)}|${j}|expected">${E(s.expected)}</textarea></label>`).join('<hr>'),E(c.gaps?.join('、')||'内容已录入')+`<details><summary>调整本例验证要素</summary>${CasePolicy.elements.map(([k,l])=>`<label class="metric-choice"><input type="checkbox" data-ci-case-element="${w.cases.indexOf(c)}|${k}" ${(c.case_elements||[]).includes(k)?'checked':''}>${l}</label>`).join('')}${extraFields.filter(([e])=>(c.case_elements||[]).includes(e)).map(([,k,l])=>`<label>${l}<textarea data-ci-requirement="${w.cases.indexOf(c)}|${k}">${E(c.requirements?.[k]||'')}</textarea></label>`).join('')}</details>`]))}${w.errors.length?table(['原行','错误'],w.errors.map(x=>[x.line,E(x.reason)])):''}<div class="actions">${button('保存用例草稿，稍后关联自动化','save')}${button('继续关联自动化','automation')}</div>`;
 if(w.step===3)body=`<p>已有脚本选一次固定程序版本。按明确编号或入口批量关联；同名、多候选和无匹配保留待处理。未关联的用例仍可手工执行。</p><label class="field">自动化程序固定版本<select id="ci-program">${options(programs(st),program)}</select></label><div class="actions">${button('载入已发现的自动化清单示例','inventory')}${button('预览批量关联','match')}${button('确认全部唯一匹配','bind-all')}</div><details><summary>导入自动化关联表（Excel／CSV／飞书复制）</summary><p>列：来源范围、来源用例编号、用例名称、自动化入口。程序版本以上方选择为准。</p><input type="file" id="ci-inventory-file" accept=".xlsx,.csv,.tsv"><textarea id="ci-inventory" rows="4" placeholder="来源范围&#9;来源用例编号&#9;用例名称&#9;自动化入口"></textarea>${button('解析关联表','inventory-paste')}</details>${table(['业务用例','匹配依据／状态','逐条选择自动化入口','参数映射'],w.cases.map((c,i)=>{const m=w.matches?.[i],e=w.entries.find(x=>x.selector===c.binding?.selector&&x.program_version===program);return [E(c.title)+'<small>'+E(c.source_case_id)+'</small>',E(c.binding?'已关联；待检查和试跑':m?.reason||'未匹配'),`<select data-ci-bind="${i}">${options([['','保持手工／未关联'],...w.entries.filter(x=>x.program_version===program).map(x=>[x.selector,x.selector])],c.binding?.selector||'')}</select>`,(e?.parameters||[]).map(p=>`<label>${E(p.key)} ← <select data-ci-param="${i}|${E(p.key)}">${options([['','请选择来源'],...I.inputSources(c).map(s=>[s,s==='inputs.text'?'本例测试输入':s.slice(7)])],c.binding.parameter_mapping.find(m=>m.target===p.key)?.source||'')}</select></label>`).join('')||'无额外参数；沿用执行器输出映射'] ;}))}<div class="actions">${button('检查关联与参数','check')}${button('保存用例草稿及关联','save')}</div><p>返回与证据映射优先沿用所选执行器固定版本。检查只确认绑定和参数齐全；试跑、评分依据检查和发布确认仍在所选用例的执行配置中完成。</p>`;
 if(w.step===0&&!policy.needs_case)body=`<div class="intro-note"><strong>本次不需要用例</strong><p>${E(policy.reason)}</p>${button('去准备数据集与字段映射','data')}${button('继续管理已有手工用例','keep-manual')}</div>`;return `<div class="view-title"><h3>用例 · 新建／导入</h3>${button('返回资产中心','back')}</div>${w.step===0?`<div class="form-grid"><label class="field">评测对象类型<select id="ci-object-type">${options(CasePolicy.objectTypes,w.object_type)}</select></label><div>本次额外需要检查什么？<div>${CasePolicy.elements.map(([k,l])=>`<label class="metric-choice"><input type="checkbox" data-ci-element="${k}" ${w.elements.includes(k)?'checked':''}>${l}</label>`).join('')}</div></div></div><p>${E(policy.reason)} 对象类型只推荐默认项；文件输入本身不要求增加用例。</p>`:''}<div class="step-tabs">${['①选择来源','②解析与字段映射','③确认用例内容','④关联自动化（按需）'].map((t,i)=>button(t,'step',`data-step="${i}"`)).join('')}</div><p role="status">${E(w.message)}</p>${body}`;
 }
 function view(st){return typeof CaseUX!=='undefined'?CaseUX.view(st,state(st)):legacyView(st);}
 function action(st,a,b){if(a.startsWith('ux-'))return CaseUX.action(st,a.slice(3),b);const w=state(st),get=id=>document.getElementById(id)?.value;if(get('ci-namespace')!==undefined)w.namespace=get('ci-namespace');if(get('ci-program'))w.program=get('ci-program');if(get('ci-source')!==undefined)w.text=get('ci-source');if(a==='back')return 'back';if(a==='data')return 'data';if(a==='keep-manual')w.reuse_manual=true;if(a==='step'){const n=Number(b.dataset.step);if(n>0&&!w.matrix&&n<3)throw Error('先导入或新建用例');if(n>1&&!w.cases.length)throw Error('先预览用例内容');w.step=n;}
 if(['new','table','code'].includes(a)){w.tab=a;w.step=0;}
 if(a==='example'){w.text=sample;w.message='已载入三条Office用例表格，可直接改列名后解析。';}
 if(a==='parse'){const rows=I.parse(w.text,w.text.includes('\t')?'\t':',');if(!rows.length)throw Error('请上传或粘贴含表头的用例表');w.sheets=[{name:'粘贴表格',rows}];w.sheet=0;w.matrix=rows;w.header=0;w.mapping=I.guess(rows[0]);w.step=1;}
 if(a==='preview'){const r=I.normalize(w.matrix,{header:w.header,mapping:w.mapping,layout:w.layout,namespace:w.namespace});w.cases=r.cases.map(c=>({...c,object_type:w.object_type,case_elements:[...w.elements]}));w.errors=r.errors;w.step=2;w.openRow=-1;}
 if(a==='single'){const vals=[0,1,2,3,4].map(i=>get('ci-new-'+i)||'');w.matrix=[['用例名称','前置条件','操作步骤','预期结果','测试输入'],vals];const r=I.normalize(w.matrix,{namespace:w.namespace});if(r.errors.length)throw Error(r.errors[0].reason);w.cases=r.cases.map(c=>({...c,object_type:w.object_type,case_elements:[...w.elements],requirements:Object.fromEntries(extraFields.filter(([e])=>w.elements.includes(e)).map(([,k])=>[k,get('ci-extra-'+k)||'']))}));w.errors=[];w.step=2;}
 if(a==='automation')w.step=3;
 if(a==='inventory'){const fresh=sampleEntries(st);const keys=new Set(fresh.map(e=>e.program_version+'|'+e.selector));w.entries=[...w.entries.filter(e=>!keys.has(e.program_version+'|'+e.selector)),...fresh];w.program=w.program||programs(st)[0][0];w.matches=null;w.message='自动化清单包含2条明确编号和2条同名参数实例。';}
 if(a==='discover'){w.entries=sampleEntries(st);w.program=w.program||programs(st)[0][0];w.cases=w.entries.map((e,i)=>({object_type:w.object_type,case_elements:[...w.elements],requirements:{},title:e.title+(w.entries.filter(x=>x.title===e.title).length>1?' · '+(e.selector.includes('[portrait]')?'纵向版式':'横向版式'):''),source_snapshot:{kind:'automation_discovery',program_version:e.program_version,selector:e.selector},source_namespace:w.namespace,source_case_id:(e.case_refs[0]||'').split(':').at(-1)||'',objective:'',preconditions:'',steps:[],source_rows:[],gaps:['补业务目标及预期','核对断言与必要记录'],input:'',execution_mode:'platform',binding:{program_version:e.program_version,selector:e.selector,parameter_mapping:[],result_mapping:[],binding_status:'BOUND',trial_status:'NOT_RUN'}}));w.step=3;w.message='从固定程序发现4个测试入口；未从函数名推断业务预期。';}
 if(a==='inventory-paste'){applyAssociations(w,I.parse(get('ci-inventory')||''),w.program||programs(st)[0][0]);}
 if(a==='match'){w.matches=w.cases.map(c=>I.match(c,w.entries,w.program||programs(st)[0][0]));w.message='唯一匹配可以批量确认；其他条目请逐条选择。';}
 if(a==='bind-all'){if(!w.matches)throw Error('先预览批量关联');w.cases=w.cases.map((c,i)=>!c.binding&&!c.keep_manual&&w.matches[i].status==='unique'?I.bind(c,w.matches[i].entry):c);w.message='已绑定唯一匹配；已有绑定、同名和冲突条目保持原值。';}
 if(a==='check'){if(!w.cases.some(c=>c.binding))throw Error('当前没有自动化关联；可直接保存为手工用例');const issues=w.cases.flatMap(c=>I.validateBindings(c,w.entries.find(e=>e.selector===c.binding?.selector&&e.program_version===(w.program||programs(st)[0][0]))).map(msg=>c.title+'：'+msg));w.message=issues.length?issues.join('；'):'关联与参数检查通过；仍需实际试跑和评分依据验证。';}
 if(a==='save'){if(!w.cases.length)throw Error('请先解析或新建用例');let added=0,existing=0;w.cases.forEach(c=>{let d=I.toDraft(c);if(c.ai_marks&&Object.keys(c.ai_marks).length)d.ai_marks=structuredClone(c.ai_marks);if(c.draft_id){const idx=st.catalog_drafts.findIndex(x=>x.id===c.draft_id);if(idx>=0){const old=st.catalog_drafts[idx];const updated={...old,name:d.name,spec:{...old.spec,...d.spec},...(d.ai_marks?{ai_marks:d.ai_marks}:{})};if(AssetCatalog.fingerprint(old)!==AssetCatalog.fingerprint(updated)){delete updated.validation;delete updated.technical_confirmation;delete updated.business_confirmation;}st.catalog_drafts[idx]=updated;return;}}const currentSet=(st.case_sets||[]).find(s=>s.id===state(st).setId);const eligible=x=>!currentSet||currentSet.member_ids.includes(x.id);const prior=c.source_case_id?[...st.catalog_drafts,...st.assets].find(x=>eligible(x)&&x.catalog_key==='case'&&x.spec.source_namespace===c.source_namespace&&x.spec.source_case_id===c.source_case_id):[...st.catalog_drafts,...st.assets].find(x=>eligible(x)&&x.catalog_key==='case'&&x.spec.source_namespace===c.source_namespace&&JSON.stringify(x.spec.source_snapshot)===JSON.stringify(c.source_snapshot)&&x.name===c.title);if(prior){if(prior.status!=='published'){prior.name=c.title||prior.name;if(c.source_case_id)prior.spec.source_case_id=c.source_case_id;}c.draft_id=prior.id;existing++;return;}c.draft_id=d.id;st.catalog_drafts.push(d);added++;});w.message='已新增 '+added+' 条用例草稿；'+existing+' 条已存在的来源记录保持不变，请在资产中心编辑草稿或为已发布版本创建新修订。返回资产中心可继续编辑、检查和发布。';}

 return '';
 }
 async function change(st,el){if(typeof CaseUX!=='undefined'&&CaseUX.change(st,el))return true;const w=state(st);w.new_values||={};w.extra_values||={};for(let i=0;i<5;i++){const x=document.getElementById('ci-new-'+i);if(x)w.new_values[i]=x.value;}for(const [,k]of extraFields){const x=document.getElementById('ci-extra-'+k);if(x)w.extra_values[k]=x.value;}if(document.getElementById('ci-source'))w.text=document.getElementById('ci-source').value;if(document.getElementById('ci-namespace'))w.namespace=document.getElementById('ci-namespace').value;if(el.id==='ci-object-type'){w.object_type=el.value;w.reuse_manual=false;return true;}if(el.dataset.ciElement){const k=el.dataset.ciElement;w.elements=el.checked?[...new Set([...w.elements,k])]:w.elements.filter(x=>x!==k);return true;}if(el.dataset.ciCaseElement){const [i,k]=el.dataset.ciCaseElement.split('|'),c=w.cases[i];c.case_elements=el.checked?[...new Set([...(c.case_elements||[]),k])]:(c.case_elements||[]).filter(x=>x!==k);return true;}if(el.dataset.ciRequirement){const [i,k]=el.dataset.ciRequirement.split('|');w.cases[i].requirements||={};w.cases[i].requirements[k]=el.value;return true;}if(el.dataset.ciEdit){const [i,k]=el.dataset.ciEdit.split('|');w.cases[i][k]=el.value;return true;}if(el.dataset.ciStep){const [i,j,k]=el.dataset.ciStep.split('|');w.cases[i].steps[j][k]=el.value;w.cases[i].gaps=[];return true;}if(el.dataset.ciMap){w.mapping[el.dataset.ciMap]=Number(el.value);return true;}if(el.dataset.ciBind!==undefined){const i=Number(el.dataset.ciBind);if(el.value==='__keep__')return true;if(el.value==='__recommend__'){w.cases[i].keep_manual=false;return true;}w.cases[i].keep_manual=!el.value;const entry=w.entries.find(e=>e.selector===el.value&&e.program_version===(w.program||programs(st)[0][0]));w.cases[i]=entry?I.bind(w.cases[i],entry):{...w.cases[i],execution_mode:'manual',binding:null};return true;}if(el.dataset.ciParam){const [i,target]=el.dataset.ciParam.split('|'),b=w.cases[Number(i)].binding;b.trial_status='NOT_RUN';b.parameter_mapping=b.parameter_mapping.filter(x=>x.target!==target);if(el.value)b.parameter_mapping.push({source:el.value,target,transform:'identity'});return true;}
 if(el.id==='ci-def-file'){const file=el.files?.[0];if(!file)return true;const cases=await CaseDefs.readFile(file,w.namespace||file.name);w.inlineError='';w.cases=cases.map(c=>({...c,object_type:w.object_type,case_elements:[...(w.elements||[])]}));w.errors=cases.rejected||[];w.step=2;w.activeCase=0;w.openRow=-1;w.sourceName=file.name;return true;}if(el.id==='ci-file'||el.id==='ci-inventory-file'){const file=el.files[0];if(!file)return true;const sheets=file.name.toLowerCase().endsWith('.xlsx')?await CaseWorkbook.read(await file.arrayBuffer()):[{name:file.name,rows:I.parse(await file.text(),file.name.endsWith('.csv')?',':'\t')}];if(el.id==='ci-inventory-file'){if(!w.entries.some(e=>e.program_version===(w.program||programs(st)[0][0])))w.entries.push(...sampleEntries(st));if(sheets.length!==1)throw Error('关联表请导出单个工作表后导入');applyAssociations(w,sheets[0].rows,w.program||programs(st)[0][0]);w.matches=w.cases.map(c=>I.match(c,w.entries,w.program||programs(st)[0][0]));w.autoStep=1;}else{w.sourceName=file.name;if(w.namespace==='用例表格')w.namespace=file.name;w.sheets=sheets;w.sheet=0;w.matrix=sheets[0].rows;w.header=0;w.mapping=I.guess(w.matrix[0]);w.step=1;}return true;}
 if(el.id==='ci-sheet'){w.sheet=Number(el.value);w.matrix=w.sheets[w.sheet].rows;w.header=0;w.mapping=I.guess(w.matrix[0]);return true;}if(el.id==='ci-header'){w.header=Number(el.value);w.mapping=I.guess(w.matrix[w.header]);return true;}if(el.id==='ci-layout'){w.layout=el.value;return true;}if(el.id==='ci-program'){w.program=el.value;w.matches=null;w.message='已切换程序版本；已有绑定仍保留原版本，需要检查或显式替换。';return true;}return false;
 }
 return {view,action,change,state,openDraft,applyAssociations};
})();
;
'use strict';
// L6 review prototype: synthetic materials and deterministic results only.
// No network requests, real file parsing, or claims of server authorization.
const OfficeGeneration=(()=>{
 const cp=x=>JSON.parse(JSON.stringify(x));
 const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const B=(label,cmd,attrs='')=>`<button data-act="l6-${cmd}" ${attrs}>${E(label)}</button>`;
 const O=(items,value)=>items.map(([k,v])=>`<option value="${E(k)}" ${k===value?'selected':''}>${E(v)}</option>`).join('');
 const J=x=>`<pre>${E(JSON.stringify(x,null,2))}</pre>`;
 const scenarioOptions=[['multi','多输入／多参考／多产物'],['single','单输入／单参考'],['number','数字错误'],['omission','条件遗漏'],['missing','缺必需参考'],['role','参考角色错误'],['unfixed','参考未固定版本'],['input-broken','输入文件损坏'],['output-broken','生成文件自身损坏'],['parser','有效文件的解析器故障'],['page','页面执行失败'],['timeout','页面执行超时'],['judge','裁判模型故障'],['evidence','裁判缺双侧证据'],['reason','裁判缺逐指标理由'],['qualification','裁判资格失效']];
 const steps=['样本准备','核对并冻结','生成与回收','模型裁判','必要复核','报告与快照'];
 const file=(id,name,role)=>({file_ref:id,name,role,version:'v1',synthetic:true});
 function fresh(revision=1,history=[]){return {revision,history,step:0,scenario:'multi',sample:{sample_id:'OF-001',requirement:'生成三季度经营分析 PPT 与摘要 DOCX，收入为 120 万元，必须包含风险分析。',output_types:['PPTX','DOCX'],inputs:[file('input-data','三季度数据.xlsx','数据'),file('input-guide','版式要求.docx','要求')],references:[file('ref-facts','独立核对表.xlsx','事实'),file('ref-layout','独立版式参考.pptx','版式')]},reviewRequired:true,attempts:[],snapshots:[],audit:[],message:'',reviewed:false};}
 function init(st){return st.office_generation??=(fresh());}
 const audit=(s,action,detail)=>s.audit.push({at:new Date().toISOString(),actor:'演示评测身份',action,detail});
 function selectScenario(s,value){
  if(s.frozen)throw Error('冻结后请建立新修订');
  s.scenario=value;const base=fresh();s.sample=base.sample;
  if(value==='single'){s.sample.output_types=['PPTX'];s.sample.inputs=s.sample.inputs.slice(0,1);s.sample.references=s.sample.references.slice(0,1);s.sample.requirement='生成三季度经营分析 PPT，收入为 120 万元，必须包含风险分析。';}
  if(value==='missing')s.sample.references=[];
  if(value==='role')s.sample.references[0].role='输入';
  if(value==='unfixed')s.sample.references[0].version='';
  s.message='已载入合成示例，可编辑需求和文件组；不读取真实文件。';
 }
 function errors(s){
  const e=[];if(!s.sample.requirement.trim())e.push('本样本生成需求必填');
  for(const [key,label,roles] of [['inputs','输入文件',['数据','要求']],['references','独立参考文件',['事实','版式']]]){
   const fs=s.sample[key];if(!fs.length)e.push(label+'至少一份');
   fs.forEach((f,i)=>{if(!f.name.trim()||!f.file_ref.trim())e.push(label+(i+1)+'名称及文件引用必填');if(!f.version.trim())e.push(label+(i+1)+'未固定版本');if(!roles.includes(f.role))e.push(label+(i+1)+'角色不正确');});
   if(new Set(fs.map(f=>f.file_ref)).size!==fs.length)e.push(label+'存在重复引用，请按用途核对');
  }
  if(s.scenario==='qualification')e.push('模型裁判资格失效');
  if(s.scenario==='input-broken')e.push('输入文件损坏：三季度数据.xlsx；准备技术故障，评分 UNKNOWN');
  if(s.sample.inputs.some(i=>s.sample.references.some(r=>r.file_ref===i.file_ref)))e.push('同一文件不可同时充当本次输入与独立参考');
  return e;
 }
 function execution(s){const f=s.frozen;return {sample_id:f.sample_id,attempt_scope:'固定修订 '+s.revision,object_version:'OfficeAgent@1',page_version:'registered-office-page@1',instruction:f.requirement,output_types:cp(f.output_types),input_files:cp(f.inputs)};}
 function judgeDelivery(s,a){return {sample_id:s.frozen.sample_id,requirement:s.frozen.requirement,actual:{generated_artifacts:cp(a?.artifacts||[])},expected:{reference_files:cp(s.frozen.references)},judge_config:cp(s.frozen.judge),rubric_version_id:'office-rubric@1',prompt_version_id:'office-judge-prompt@1',metrics:['数字准确性','条件完整性','文件可用性']};}
 function execute(s,retry=false){
  if(!s.frozen)throw Error('请先完成预检、双方确认并冻结');
  if(!retry&&s.attempts.length){s.message='同一执行动作已受理：返回 '+s.attempts.at(-1).attempt_id+'，未重复提交。';audit(s,'重复提交','复用原 attempt');return;}
  const failure=['page','timeout'].includes(s.scenario)&&!retry;
  const n=s.attempts.length+1;
  const a={attempt_id:`OF-R${s.revision}-A${n}`,sample_id:s.frozen.sample_id,status:failure?'EXECUTION_ERROR':'COMPLETED',stage:failure?'固定页面执行':'产物回收',reason:failure?(s.scenario==='timeout'?'页面超时':'页面执行失败'):'已回收全部合成产物',artifacts:[],execution_payload:execution(s),logs:[{event:failure?'执行故障':'产物回收',sample_id:s.frozen.sample_id}],synthetic:true};
  if(!failure){a.artifacts=s.frozen.output_types.map(type=>file('artifact-'+n+'-'+type.toLowerCase(),{PPTX:'经营分析.pptx',DOCX:'经营摘要.docx',XLSX:'经营汇总.xlsx'}[type],{PPTX:'演示文稿',DOCX:'摘要',XLSX:'表格'}[type]));a.artifacts.forEach(x=>{x.version='attempt-'+n;x.integrity=s.scenario==='output-broken'?'INVALID_FILE':'VALID_FILE';});}
  s.attempts.push(a);s.reviewed=false;s.currentScore=null;s.message=failure?'执行故障已保存，不计产品质量失败。可以明确重试；原记录保留。':'生成完成，全部产物进入模型裁判。';audit(s,retry?'明确重试':'提交执行',a.attempt_id);
 }
 function score(s){
  const a=s.attempts.at(-1);if(!a)throw Error('请先执行');
  if(s.currentScore?.attempt_id===a.attempt_id){s.step=4;s.message='本次评分已存在，复用原记录。';return;}
  const missing=!a.artifacts.length,broken=s.scenario==='output-broken';
  const unknown=missing||['parser','judge','evidence','reason'].includes(s.scenario);
  const why=missing?'执行故障，无产物，不能质量判定':s.scenario==='parser'?'有效文件解析器故障：解析技术故障':s.scenario==='judge'?'模型裁判调用故障':s.scenario==='evidence'?'裁判输出缺双侧证据':s.scenario==='reason'?'裁判输出缺逐指标理由':'';
  const metrics=['数字准确性','条件完整性','文件可用性'].map((name,i)=>{
   const fail=(i===0&&s.scenario==='number')||(i===1&&s.scenario==='omission')||(i===2&&broken);
   const invalid=unknown||(broken&&i<2);
   const details=invalid?(why||'产物自身损坏，内容无法检查'):fail?(i===0?'实际写为 102 万元，参考值 120 万元':i===1?'缺少需求明确要求的风险分析':'独立格式检查证实生成文件自身损坏，产品失败'):'本项满足冻结要求（合成判定）';
   return {metric:name,value:invalid?null:fail?0:1,status:invalid?'UNKNOWN':fail?'FAIL':'PASS',valid:!invalid,reason:details,actual_evidence:invalid?[]:a.artifacts.map(f=>({file_ref:f.file_ref,location:i===2?'文件完整性检查':f.role==='演示文稿'?'第2页／经营分析':'第1段／经营摘要'})),reference_evidence:invalid?[]:s.frozen.references.map(f=>({file_ref:f.file_ref,version:f.version,location:f.role==='事实'?'核对表第2行':'第2页／版式及内容要求'}))};
  });
  const coverage=a.artifacts.flatMap(f=>s.frozen.references.map(r=>({artifact:f.file_ref,reference:r.file_ref,status:unknown?'UNKNOWN':'CHECKED'})));
  s.currentScore={attempt_id:a.attempt_id,judge_version:s.frozen.judge.version,delivery:judgeDelivery(s,a),coverage,metrics,classification:unknown?'TECHNICAL_OR_INVALID':broken?'PRODUCT_FAILURE':metrics.some(m=>m.status==='FAIL')?'PRODUCT_FAILURE':'VALID_PASS'};
  s.reviewed=false;addSnapshot(s);s.step=4;s.message='评分已保存；必要复核未完成，所有出口保持 INCONCLUSIVE。';audit(s,'模型裁判',a.attempt_id+' · '+s.currentScore.classification);
 }
 function addSnapshot(s){
  const score=s.currentScore;let verdict,reason;
  if(!s.reviewed){verdict='INCONCLUSIVE';reason='必要复核未完成';}
  else if(score.metrics.some(m=>m.valid&&m.status==='FAIL')){verdict='BLOCK';reason='已完成必要复核，存在有效强制失败';}
  else if(score.metrics.some(m=>!m.valid||m.status==='UNKNOWN')){verdict='INCONCLUSIVE';reason='评分 UNKNOWN／无效证据仍未解决';}
  else {verdict='PASS';reason='必要复核完成，全部适用指标有效通过';}
  const snap={snapshot_id:`OF-R${s.revision}-S${s.snapshots.length+1}`,sample_id:s.frozen.sample_id,dataset_version_id:s.frozen.dataset_version_id,attempt_id:score.attempt_id,verdict,reason,review:{required:true,completed:s.reviewed,actor:s.reviewed?'演示质量复核人':null},frozen:cp(s.frozen),scoring_delivery:cp(score.delivery),judge_version:score.judge_version,metrics:cp(score.metrics),coverage:cp(score.coverage),synthetic:true};
  s.snapshots.push(snap);s.selectedSnapshot=snap.snapshot_id;
 }
 function getSnapshot(s){return s.snapshots.find(x=>x.snapshot_id===s.selectedSnapshot)||s.snapshots.at(-1);}
 function exportJSON(value,name){const u=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 function action(st,b){
  const s=init(st),cmd=b.dataset.act.slice(3);s.message='';
  if(cmd==='back')return 'back';
  if(cmd==='step'){const n=Number(b.dataset.step);if(n<0||n>5||n>0&&!s.checked||n>1&&!s.frozen||n>2&&!s.attempts.length||n>3&&!s.currentScore)throw Error('请先完成前面的步骤');s.step=n;return;}
  if(cmd==='new'){const h=[...s.history,cp({...s,history:[]})];st.office_generation=fresh(s.revision+1,h);return;}
  if(cmd==='add'||cmd==='remove'){
   if(s.frozen)throw Error('冻结后请建立新修订');const key=b.dataset.group;
   if(!['inputs','references'].includes(key))return;
   if(cmd==='remove')s.sample[key].splice(Number(b.dataset.index),1);
   else s.sample[key].push(file('demo-'+key+'-'+Date.now(),'新文件'+(key==='inputs'?'.xlsx':'.docx'),key==='inputs'?'数据':'事实'));
   s.checked=false;return;
  }
  if(cmd==='check'){const e=errors(s);if(e.length){s.checked=false;s.message='预检 BLOCKED；评分 UNKNOWN。'+e.join('；');return;}s.checked=true;s.step=1;s.message='预检 READY：全部文件角色和固定版本已核对。';return;}
  if(cmd==='freeze'){
   if(s.frozen){s.message='本修订已冻结。';return;}
   if(errors(s).length)throw Error(errors(s).join('；'));
   if(!document.getElementById('l6-tech')?.checked||!document.getElementById('l6-business')?.checked)throw Error('需要评测负责人、业务负责人分别确认；被测方不得确认');
   s.frozen={...cp(s.sample),dataset_version_id:'office-generation-dataset@'+s.revision,reference_version_id:'office-generation-reference@'+s.revision,object_version:'OfficeAgent@1',judge:{version:'office-qualified-judge@1',qualification:'VALID_DEMO',prompt:'office-judge-prompt@1',rubric:'office-rubric@1'},confirmations:['demo-evaluator','demo-business']};
   s.step=2;audit(s,'冻结','固定数据集／参考／对象／模型裁判版本');s.message='已冻结修订 '+s.revision+'。后续更改需建立新修订。';return;
  }
  if(cmd==='deny'){audit(s,'拒绝参考读取','演示执行身份 / REFERENCE_ACCESS_DENIED');s.message='拒绝：执行身份不得读取独立参考。已记录本地模拟审计；未向执行交付追加参考。';return;}
  if(cmd==='run'||cmd==='retry'){execute(s,cmd==='retry');return;}
  if(cmd==='score'){score(s);return;}
  if(cmd==='review'){
   if(!s.currentScore)throw Error('请先评分');
   if(!document.getElementById('l6-review-ack')?.checked)throw Error('请先核对全部产物、参考及逐指标证据');
   if(!s.reviewed){s.reviewed=true;addSnapshot(s);audit(s,'必要复核完成','新快照 '+s.selectedSnapshot);}
   s.step=5;s.message='已生成新快照；旧快照和旧 attempt 保留。';return;
  }
  if(cmd==='report'){if(!s.currentScore)throw Error('请先评分');s.step=5;return;}
  if(cmd==='export'){const snap=getSnapshot(s);if(snap)exportJSON(snap,snap.snapshot_id+'.json');return;}
  if(cmd==='execution-export'){if(!s.frozen)throw Error('请先冻结');exportJSON({delivery:execution(s),logs:s.attempts.map(a=>a.logs)},'Office执行交付-无参考.json');return;}
 }
 function change(st,el){
  const s=init(st);if(!el.id?.startsWith('l6-')&&!el.dataset.l6Field)return false;
  if(el.id==='l6-snapshot'){s.selectedSnapshot=el.value;return true;}
  if(['l6-tech','l6-business','l6-review-ack'].includes(el.id))return false;
  if(s.frozen)throw Error('冻结后请建立新修订');
  if(el.id==='l6-scenario')selectScenario(s,el.value);
  if(el.id==='l6-requirement')s.sample.requirement=el.value;
  if(el.id==='l6-formats')s.sample.output_types=el.value.split(',');
  if(el.dataset.l6Field){const r=s.sample[el.dataset.group]?.[Number(el.dataset.index)];if(r)r[el.dataset.l6Field]=el.value;}
  s.checked=false;return true;
 }
 function filesEditor(s,key,title){return `<fieldset><legend>${title}</legend><p>${key==='inputs'?'进入固定页面执行；至少一份输入。':'仅授权评分侧读取；不会传给执行页面。'}</p>${s.sample[key].map((f,i)=>`<div class="l6-file"><strong>${i+1}</strong>${[['name','文件名'],['role','用途'],['file_ref','文件引用'],['version','固定版本']].map(([k,label])=>`<label>${label}${k==='role'?`<select aria-label="${title}${i+1}${label}" data-l6-field="${k}" data-group="${key}" data-index="${i}" ${s.frozen?'disabled':''}>${O([['','请选择'],...(['inputs','references'].includes(key)?(key==='inputs'?['数据','要求']:['事实','版式','输入']):[]).map(x=>[x,x])],f[k])}</select>`:`<input aria-label="${title}${i+1}${label}" data-l6-field="${k}" data-group="${key}" data-index="${i}" value="${E(f[k])}" ${s.frozen?'readonly':''}>`}</label>`).join('')}${!s.frozen?B('移除','remove',`data-group="${key}" data-index="${i}"`):''}</div>`).join('')||'<p>尚未准备文件，核对时会阻断。</p>'}${!s.frozen?B('添加'+title,'add',`data-group="${key}"`):''}</fieldset>`;}
 function table(head,rows){return `<div class="table-scroll"><table><thead><tr>${head.map(h=>'<th>'+E(h)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;}
 function metricsView(s){const q=s.currentScore;if(!q)return '<p>尚未评分。</p>';return `<p>裁判：${E(q.judge_version)} · 规约 office-rubric@1 · 提示 office-judge-prompt@1 · ${E(q.classification)}</p><h4>全部产物与参考评分清单</h4>${table(['产物','参考','参与状态'],q.coverage.map(c=>[E(c.artifact),E(c.reference),E(c.status)]))}<h4>逐指标结果与双侧证据</h4>${table(['指标','数值','状态／有效性','理由','实际证据','参考证据'],q.metrics.map(m=>[E(m.metric),m.value===null?'—（未知不填 0）':E(m.value),E(m.status+' / '+m.valid),E(m.reason),E(m.actual_evidence.map(x=>x.file_ref+' '+x.location).join('；')||'无有效证据'),E(m.reference_evidence.map(x=>x.file_ref+' '+x.version+' '+x.location).join('；')||'无有效证据')]))}`;}
 function snapshotView(s){const x=getSnapshot(s);if(!x)return '<p>尚无快照。</p>';return `<label>选择快照<select id="l6-snapshot">${O(s.snapshots.map(x=>[x.snapshot_id,x.snapshot_id+' · '+x.verdict]),x.snapshot_id)}</select></label><div class="l6-summary" id="l6-page-result"><strong>页面：${E(x.verdict)}</strong><p>${E(x.snapshot_id+' · '+x.reason)}</p></div><div class="l6-summary" id="l6-report-result"><strong>报告：${E(x.verdict)}</strong><p>${E(x.snapshot_id+' · '+x.reason)}</p></div><p>导出固定为当前所选快照，与以上页面、报告同源。${s.snapshots.length} 份快照；旧快照不覆盖。</p>${B('导出当前快照 JSON','export')}<details><summary>查看当前快照证据</summary>${J(x)}</details>`;}
 function view(st){
  const s=init(st),a=s.attempts.at(-1);let body='';
  if(s.step===0)body=`<h3>本样本生成需求</h3><p>数据集：Office 文件生成样本 · 修订 ${s.revision}；样本 OF-001。需求和文件归数据集，用例只引用样本；不会自动引用未发布的 Office 版面用例集。</p><label>生成需求<textarea id="l6-requirement" rows="3" ${s.frozen?'readonly':''}>${E(s.sample.requirement)}</textarea></label><label>预期产物格式<select id="l6-formats" ${s.frozen?'disabled':''}>${O([['PPTX,DOCX','PPTX 与 DOCX'],['PPTX','PPTX'],['DOCX','DOCX'],['XLSX','XLSX'],['PPTX,DOCX,XLSX','PPTX、DOCX 与 XLSX']],s.sample.output_types.join(','))}</select></label>${filesEditor(s,'inputs','输入文件组')}${filesEditor(s,'references','独立参考文件组')}${B('核对样本与资格','check')}`;
  if(s.step===1)body=`<h3>核对并冻结</h3><p>预检 READY；固定 OfficeAgent@1／已登记页面 @1。唯一已发布合格模型裁判 office-qualified-judge@1 已预选；提示与规约均 @1。全部三个指标为必测，必要复核始终开启。</p><p>本演示检查名称、用途和版本；不证明真实文件可打开或真实资格有效。</p>${filesEditor(s,'inputs','输入文件组')}${filesEditor(s,'references','独立参考文件组')}<label><input type="checkbox" id="l6-tech"> 演示评测负责人确认</label><label><input type="checkbox" id="l6-business"> 演示业务负责人确认</label><p>不同真实身份确认的规则按 C-01／L4；被测方不得担任确认人。本地复选框不替代服务端签名。</p>${B('确认并冻结本修订','freeze')}`;
  if(s.step===2)body=`<h3>生成与回收</h3><p>冻结数据集版本 ${E(s.frozen.dataset_version_id)}；模型裁判 ${E(s.frozen.judge.version)}。</p><details open><summary>执行交付：需求与全部输入（无参考）</summary><div id="l6-execution-bundle">${J(execution(s))}</div></details><div class="actions">${B('模拟执行身份读取参考','deny')}${B('导出执行交付与日志','execution-export')}${B('在固定页面生成（演示）','run')}${a?B('明确重试（新 attempt）','retry'):''}</div>${table(['attempt','状态','阶段／原因','全部产物'],s.attempts.map(a=>[E(a.attempt_id),E(a.status),E(a.stage+' / '+a.reason),E(a.artifacts.map(f=>f.name+' '+f.integrity).join('；')||'无产物')]))}${a?B('查看评分交付','step','data-step="3"'):''}`;
  if(s.step===3)body=`<h3>Office 文件生成模型裁判</h3><p>授权评分身份专用。全部产物和参考逐项参与，需求同时进入裁判；不从执行日志读取参考。</p><details open><summary>授权评分交付：需求／全部产物／全部参考</summary>${J(judgeDelivery(s,a))}</details>${B('运行固定版本模型裁判（演示）','score')}`;
  if(s.step===4)body=`<h3>必要复核</h3>${metricsView(s)}${snapshotView(s)}<label><input type="checkbox" id="l6-review-ack"> 已逐项核对全部产物、全部参考、有效性及双侧证据（演示质量复核人）</label>${B('完成人工复核并生成新快照','review')}${B('查看报告与快照','report')}`;
  if(s.step===5)body=`<h3>报告与快照</h3>${snapshotView(s)}<details><summary>本次评分与证据</summary>${metricsView(s)}</details><p>历史修订 ${s.history.length} 份。业务接受不能改写质量结论。</p>${s.history.map(h=>`<details><summary>修订 ${h.revision} · ${h.attempts.length} 次尝试／${h.snapshots.length} 份快照</summary>${J({revision:h.revision,attempts:h.attempts,snapshots:h.snapshots})}</details>`).join('')}`;
  return `<section class="l6-flow"><div class="ux-page-heading"><div><p>OfficeAgent · 文件生成 · B1</p><h2>Office 文件生成</h2></div><div class="actions">${B('返回用例集','back')}${B('建立新修订','new')}</div></div><p class="l6-demo">合成演示：不连接真实 OfficeAgent、文件解析器或模型；拒绝审计、确认与评分均为本地模拟。</p><details ${s.frozen?'':'open'}><summary>走查示例与反例</summary><label>合成场景<select id="l6-scenario" ${s.frozen?'disabled':''}>${O(scenarioOptions,s.scenario)}</select></label><p>冻结后切换场景须建立新修订，旧记录保留。</p></details><nav aria-label="文件生成流程" class="l6-steps">${steps.map((t,i)=>B((i+1)+' '+t,'step',`data-step="${i}" ${s.step===i?'aria-current="step"':''} ${i>0&&!s.checked||i>1&&!s.frozen||i>2&&!s.attempts.length||i>3&&!s.currentScore?'disabled':''}`)).join('')}</nav><div role="status" class="l6-status">${E(s.message)}</div>${body}<details><summary>本地模拟审计（不含材料正文）</summary>${J(s.audit)}</details></section>`;
 }
 return {init,view,action,change};
})();
;
(()=>{
'use strict';
const surface=document.createElement('section');surface.id='p01';
const W=typeof CaseWorkbench!=='undefined'?CaseWorkbench:null;
const M=GenericAssets,S=AssetSeeds,C=AssetCatalog,CS=CatalogSeeds,$=id=>id==='p01'?surface:document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state;try{state=JSON.parse(localStorage.getItem('assets-v10')||'null')||S.initial();}catch{state=S.initial();}
CS.install(state);let legacyText=null;
let catalogDraft=null,catalogStep=0,catalogReturn=null;
let maintenance=false;let page=typeof CaseUX!=='undefined'?'case-workbench':'assets',d=state.draft,editStep=0,mode='single',values={},sourceText='',preview=null,notice='',activeConnection=null,task=null,taskStep=0,recordIndex=0,assetKind='case',returnTask=null;
const btn=(label,act,attrs='',cls='')=>`<button type="button" class="${cls}" data-act="${act}" ${attrs}>${label}</button>`;
const opts=(items,value)=>items.map(([k,l])=>`<option value="${esc(k)}" ${String(k)===String(value)?'selected':''}>${esc(l)}</option>`).join('');
const select=(id,items,value)=>`<select id="${id}" ${page==='task'&&task?.frozen&&['task-data','task-connection','task-engine'].includes(id)?'disabled':''}>${opts(items,value)}</select>`;
const field=(label,html,help='')=>`<label class="field">${label}${html}${help?`<small>${help}</small>`:''}</label>`;
const input=(id,v,ph='')=>`<input ${page==='task'&&task?.frozen&&['task-name','task-goal'].includes(id)?'disabled':''} id="${id}" value="${esc(v)}" placeholder="${esc(ph)}">`;
const table=(heads,rows)=>`<div class="table-scroll"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${heads.length}">暂无记录。请使用页面右上角的主按钮开始。</td></tr>`}</tbody></table></div>`;
const verdict=v=>({PASS:'通过',FAIL:'失败',UNKNOWN:'暂不能判定',INCONCLUSIVE:'暂不能判定',BLOCK:'未通过'}[v]||v);
const json=v=>`<pre class="technical-only">${esc(JSON.stringify(v,null,2))}</pre>`;
const kinds=Object.fromEntries(C.definitions.map(x=>[x.key,x.label]));
function persist(){if(page==='task')taskGate.reconcile(task);state.pendingConfirmation=signing;state.draft=d;if(catalogDraft){const index=state.catalog_drafts.findIndex(x=>x.id===catalogDraft.id);if(index<0)state.catalog_drafts.push(M.copy(catalogDraft));else state.catalog_drafts[index]=M.copy(catalogDraft);}try{localStorage.setItem('assets-v10',JSON.stringify(state));}catch{notice='本机存储空间不足，请导出当前记录。';}}
function sourceRows(){return M.parseSource(sourceText);}
function newDraft(key='blank'){const p=S.templates.find(p=>p.key===key)||{key:'custom',name:'自定义',unit:'一次任务',fields:[M.F('question','问题'),M.F('answer','参考答案','text','reference')],example:{question:'输入本次任务',answer:'填写预期结果'}};d=M.createDraft(p);d.applied_fields=M.copy(d.definition.fields);values=M.copy(p.example);d.formValues=values;sourceText=JSON.stringify([p.example],null,2);d.sourceText=sourceText;editStep=0;page='editor';mode='single';preview=null;persist();render();}
function dataControl(f,v,path,role=f.role){
if(f.type==='mapping')return catalogMapping(f,v,path);
if(['select','ref','implementation','sample_ref','report_ref'].includes(f.type)){let options=f.options||[];if(f.type==='ref')options=refChoices(f,v);if(f.type==='implementation')options=[['','请选择已登记实现'],...state.implementations.filter(x=>x.kind===catalogDraft.catalog_key||catalogDraft.catalog_key==='check'&&x.kind==='scorer').map(x=>[x.ref,x.name+' · v'+x.version])];if(f.type==='sample_ref'){const parent=valueAt(path.split('.').slice(0,-1).join('.'));const ds=C.entry(state,parent?.dataset_version_id||catalogDraft.spec.dataset_version_id);options=[['','请选择样本'],...(ds?.records||[]).map(r=>[r.sample_id,(r.source_sample_id||'样本 '+((ds?.records||[]).indexOf(r)+1))+' / '+Object.values(r.inputs).filter(v=>typeof v==='string').slice(0,1).join('')])];}if(f.type==='report_ref')options=[['','请选择已生成报告'],...state.tasks.flatMap(t=>t.reports.map(r=>[r.id,t.name+' / '+r.id]))];return field(esc(f.label)+(f.required?' *':''),`<select data-value-path="${esc(path)}">${opts(options,v)}</select>`,esc(maintenance?f.hint||'':f.type==='ref'?'选择已发布版本':f.type==='sample_ref'?'选择本次使用的样本':''));}
if(f.type==='json')return field(esc(f.label)+(f.required?' *':''),`<textarea rows="5" spellcheck="false" data-value-path="${esc(path)}">${esc(JSON.stringify(v??f.example??{},null,2))}</textarea>`,esc(f.hint));
if(f.type==='object')return `<fieldset class="repeat-field"><legend>${esc(f.label)}</legend><div class="form-grid">${(f.children||[]).map(c=>dataControl(c,v?.[c.key],path+'.'+c.key,role)).join('')}</div></fieldset>`;if(f.type==='array')return `<fieldset class="repeat-field"><legend>${esc(f.label)} · 多条明细</legend>${(Array.isArray(v)?v:[]).map((r,i)=>`<div class="repeat-row"><span>${i+1}</span><div class="repeat-cells">${(!f.item_type||f.item_type==='object')?(f.children||[]).map(c=>dataControl(c,r[c.key],path+'.'+i+'.'+c.key,role)).join(''):dataControl({...f,type:f.item_type,label:'第'+(i+1)+'项'},r,path+'.'+i,role)}</div>${btn('删除','remove-item',`data-path="${path}" data-index="${i}"`)}</div>`).join('')}${btn('＋ 添加一条','add-item',`data-path="${path}"`)}</fieldset>`;let html;const at=`data-value-path="${esc(path)}" aria-label="${esc(f.label)}"`;if(f.type==='boolean')html=`<select ${at}>${opts([['','请选择'],['true','是'],['false','否']],String(v??''))}</select>`;else if(f.type==='file')html=`<select ${at}>${opts([['','请选择文件'],...state.files.map(x=>[x.id,x.name+(x.demo?' · 示例文件':'' )])],v)}</select>`;else if(f.type==='text')html=`<textarea rows="2" ${at}>${esc(v)}</textarea>`;else html=`<input type="number" step="${f.type==='integer'?'1':'any'}" ${at} value="${esc(v)}">`;return field(esc(f.label)+(f.required?' *':''),html,role==='asset'?esc(!maintenance&&/spec\.|schema|digest|hash|latest|版本编号|JSON|实现引用|entrypoint/.test(f.hint||'')?'':f.hint||''):`${esc(M.roles[role]||'子字段')}` );}
function fieldSet(fs,obj,prefix='',role){const control=f=>dataControl(f,obj?.[f.key],prefix?prefix+'.'+f.key:f.key,role||f.role);const required=fs.filter(f=>f.required),optional=fs.filter(f=>!f.required);return `<div class="form-grid content-form required-fields">${required.map(control).join('')}</div>${optional.length?`<details class="optional-fields"><summary>可选字段（${optional.length}项）</summary><div class="form-grid content-form">${optional.map(control).join('')}</div></details>`:''}`;}
function hasContent(v){if(v===undefined||v===null||v==='')return false;if(typeof v==='object')return Object.values(v).some(hasContent);return true;}
function readValue(f,v,p){if(f.type==='mapping')return v||[];if(f.type==='json'){const el=document.querySelector(`[data-value-path="${p}"]`);if(!el)return v;try{return el.value.trim()?JSON.parse(el.value):undefined;}catch{throw Error(f.label+'不是有效JSON');}}if(f.type==='object'){const data=readData(f.children,v,p);return !f.required&&!hasContent(data)?undefined:data;}if(f.type==='array')return (Array.isArray(v)?v:[]).map((r,i)=>readValue({...f,type:f.item_type||'object',required:true},r,p+'.'+i));const el=document.querySelector(`[data-value-path="${p}"]`);let val=el?el.value:v;if(val!==''&&val!==undefined){if(f.type==='boolean')val=val===true||val==='true';if(['number','integer'].includes(f.type))val=Number(val);}return val;}
function readData(fs,obj,prefix=''){const out={};for(const f of fs){const value=readValue(f,obj?.[f.key],prefix?prefix+'.'+f.key:f.key);if(value!==undefined)out[f.key]=value;}return out;}
function sync(){syncCatalog();if(page==='editor'&&d){syncCommon(d,'asset');d.name=$('asset-name')?.value??d.name;d.owner=$('asset-owner')?.value??d.owner;d.source=$('asset-source')?.value??d.source;d.purpose=$('asset-purpose')?.value??d.purpose;d.definition.unit=$('sample-unit')?.value??d.definition.unit;if(editStep===1&&mode==='single'){const read=readData(d.definition.fields,values);if(JSON.stringify(read)!==JSON.stringify(values))d.single_touched=true;values=read;}if($('import-source'))sourceText=$('import-source').value;d.formValues=M.copy(values);d.sourceText=sourceText;}if(page==='task'&&task&&!task.frozen){const beforeConnection=task.connection_id,beforeData=task.dataset_id;task.name=$('task-name')?.value??task.name;task.goal=$('task-goal')?.value??task.goal;task.dataset_id=$('task-data')?.value??task.dataset_id;task.connection_id=$('task-connection')?.value??task.connection_id;if(beforeConnection!==task.connection_id)task.asset_bindings=C.defaultBindings(state.connections.find(c=>c.version_id===task.connection_id),C.entry(state,task.dataset_id));if(beforeConnection!==task.connection_id){delete task.asset_bindings.case_set_version_id;task.case_set_version_ids=[];}task.asset_bindings||=C.defaultBindings(state.connections.find(c=>c.version_id===task.connection_id),C.entry(state,task.dataset_id));if($('binding-case_set_version_id')){
 const chosen=$('binding-case_set_version_id').value;
 task.asset_bindings.case_set_version_id=chosen;
 if(chosen!==task.case_set_version_ids?.[0])task.case_set_version_ids=chosen?[chosen]:[];
}for(const [key]of C.bindingFields)if($('binding-'+key))task.asset_bindings[key]=$('binding-'+key).value;if($('binding-reference_version_id'))task.asset_bindings.reference_version_id=$('binding-reference_version_id').value;if(beforeData!==task.dataset_id)task.asset_bindings.reference_version_id=C.entry(state,task.dataset_id)?.reference_version_id||'';if($('task-flow-review')){const flow=readFlowControls('task-flow',C.simpleFlow(C.entry(state,task.asset_bindings.pipeline_version_id)?.spec,task.flow_overrides||{}));task.flow_overrides={review_enabled:flow.nodes.some(n=>n.type==='review'),failure_policy:flow.failure_policy,node_timeouts:Object.fromEntries(flow.nodes.map(n=>[n.type,n.timeout_ms]))};}}persist();}
function assetTypeLabel(kind){return kind==='case'?'用例集':kinds[kind];}
function assetTypeKeys(group){return group.key==='scenarios'?['case',...group.types.filter(k=>k!=='case')]:group.types;}
function caseWorkspaceView(){return W.view(state)}
function browseAssetType(kind){
 sync();assetKind=kind;
 if(kind==='case'){catalogDraft=null;page='case-workbench';W.state(state).workspace='home';}
 else page=C.groupOf(kind).key==='settings'?'settings':'assets';
 render();
}
function focusAssetControl(selector){requestAnimationFrame(()=>$("p01").querySelector(selector)?.focus({preventScroll:true}));}
function assetsView(){
 const group=C.groupOf(assetKind),settings=group.key==='settings',def=C.definition(assetKind);
 return `<section class="asset-panel" id="asset-content" role="tabpanel"  tabindex="0">
 <div class="view-title asset-content-heading"><div><h2>${esc(assetTypeLabel(assetKind))}</h2><p>${esc(def.role)}维护 · ${esc(def.material)}${['fault','environment','pipeline','gate'].includes(assetKind)?'；此处维护可复用模板／规则，本次参数保存在评测任务中。':''}${assetKind==='baseline'?'；从已有报告选择固定结果，不复制或改写原始结果。':''}</p></div>${btn('＋ 新建'+(kinds[assetKind]||'资产'),'new','data-key="blank"','primary')}</div>
 ${assetKind==='dataset'?`<div class="start-strip">${S.templates.map(p=>btn(p.name,'new',`data-key="${p.key}"`)).join('')}</div>`:''}
 ${table([settings?'定义名称':'名称','版本／状态','后续使用','操作'],state.assets.filter(a=>C.keyOf(a)===assetKind).map(a=>[esc(a.name),`v${a.version} · ${a.availability==='RETIRED'?'已停用':a.status==='published'?'已发布':'草稿'}`,esc(def.consumer||''),btn('查看与引用记录','asset-detail',`data-id="${a.version_id}"`)+btn('新修订',a.kind==='dataset'?'revise-data':'catalog-revise',`data-id="${a.version_id}"`)+(['scenario','red_team_template'].includes(C.keyOf(a))?btn('生成用例草稿','catalog-instantiate',`data-id="${a.version_id}"`):'')+(a.kind!=='dataset'?btn('复制','catalog-clone',`data-id="${a.version_id}"`):btn('创建任务','new-task',`data-id="${a.version_id}"`))+btn(a.availability==='RETIRED'?'恢复新引用':'停用新引用','catalog-availability',`data-id="${a.version_id}"`)]))}
 ${(state.catalog_drafts||[]).filter(a=>a.catalog_key===assetKind).map(a=>`<p>草稿：${esc(a.name)} ${btn('继续编辑','catalog-resume',`data-id="${a.id}"`)}</p>`).join('')}${assetKind==='dataset'&&d?`<div class="intro-note">数据草稿：${esc(d.name)} ${btn('继续编辑','resume')}</div>`:''}<div id="asset-detail"></div></section>`;
}
function definitionRows(fs,prefix=''){return fs.map((f,i)=>{const p=prefix?prefix+'.'+i:String(i);return `<div class="definition-row"><input aria-label="显示名称" data-field-index="${p}" data-prop="label" value="${esc(f.label)}"><input class="technical-only" aria-label="字段标识" data-field-index="${p}" data-prop="key" value="${esc(f.key)}"><select aria-label="字段类型" data-field-index="${p}" data-prop="type">${opts(Object.entries(M.types),f.type)}</select>${prefix?'<span>继承父字段用途</span>':`<select aria-label="字段用途" data-field-index="${p}" data-prop="role">${opts(Object.entries(M.roles),f.role)}</select>`}<select aria-label="必填条件" data-field-index="${p}" data-prop="required">${opts([['true','必填'],['false','选填']],String(f.required))}</select>${btn('移除','remove-field',`data-index="${p}"`)}${f.type==='array'?`<label class="children-def">每项内容类型<select aria-label="明细元素类型" data-field-index="${p}" data-prop="item_type">${opts(Object.entries(M.types).filter(([k])=>k!=='array'),f.item_type||'object')}</select></label>`:''}${(f.type==='object'||(f.type==='array'&&(!f.item_type||f.item_type==='object')))?`<div class="children-def">${definitionRows(f.children||[],p)}${btn('＋ 子字段','add-field',`data-parent="${p}"`)}</div>`:''}</div>`;}).join('');}
function pathLabel(path,area){const roots={inputs:'评测输入',expected:'独立参考',metadata:'样本标签',actual:'实际结果',returned:'实际返回'};const bits=path.split('.'),root=bits[0];let fs=area==='import'?d.definition.fields:activeConnection?.preview_dataset?state.assets.find(a=>a.version_id===activeConnection.preview_dataset)?.definition.fields:S.templates.find(p=>p.key===activeConnection?.starter)?.fields;const rest=roots[root]?bits.slice(1):bits;const names=[];for(const bit of rest){const key=bit.replace(/\[\]$/,'');const f=fs?.find(x=>x.key===key);names.push((f?.label||key)+(bit.endsWith('[]')?'（逐项）':''));fs=f?.children;}return (roots[root]?roots[root]+' / ':'')+names.join(' / ');}
function humanValue(v){if(v===undefined||v===null)return '—';if(Array.isArray(v))return v.map(humanValue).join('<br>');if(typeof v==='object')return `<dl class="human-data">${Object.entries(v).map(([k,x])=>{const f=d?.definition?.fields?.find(f=>f.key===k);const label={inputs:'评测输入',expected:'独立参考',metadata:'样本标签',actual:'实际结果',request:'执行输入',scoring:'评分输入',result:'评价结果',judgment:'结论',items:'检查项',status:'状态',name:'名称',value:'数值',numerator:'符合数',denominator:'有效数',unit:'单位',notes:'说明',answer:'参考答案',steps:'步骤',step_id:'步骤编号',text:'内容',source:'来源字段',target:'目标字段'}[k];return `<dt>${esc(f?.label||label||k)}</dt><dd>${humanValue(x)}</dd>`;}).join('')}</dl>`;return esc(state.files.find(f=>f.id===v)?.name||C.entry(state,v)?.name||state.implementations.find(x=>x.ref===v)?.name||v);}
function recordPreview(rows){const split=M.storagePreview(rows);return `<h4>评测输入与样本信息</h4>${table(['序号','来源编号','关联分组','评测输入','样本标签'],rows.map((r,i)=>[i+1,esc(r.source_sample_id||'未提供'),esc(r.group_key||'未分组'),humanValue(r.inputs),humanValue(r.metadata)]))}<h4>独立参考</h4>${table(['对应样本','独立参考'],rows.map((r,i)=>[esc(r.source_sample_id||'第 '+(i+1)+' 条'),humanValue(r.expected)]))}<details class="technical-only"><summary>技术记录</summary>${json(split)}</details>`;}

function mappingRule(area,path){let rules=area==='import'?d.mapping:activeConnection[area];const pp=String(path).split('.').map(Number);for(const i of pp.slice(0,-1))rules=rules[i].each;return rules[pp.at(-1)];}
function mappingContext(area){try{return area==='import'?sourceRows()[0]:area==='invocation'?connectionExample():area==='result'?{returned:activeConnection.returned}:scoringExample();}catch{return {};}}
function mappingTable(rules,paths,area,targetsFixed=false,context=null,prefix=''){let obj=context;try{obj=obj||mappingContext(area);}catch{obj={};}const ai=area==='import'&&!prefix&&targetsFixed?aiMapColumn(rules,paths,obj):null;return (ai?ai.bar:'')+table(['数据从哪里取','如何转换','目标字段 / 类型','来源示例',...(ai?.any?['AI 建议']:[])],rules.map((r,i)=>{const index=prefix?prefix+'.'+i:String(i),sample=M.get(obj,r.source),attr=`data-map="${area}" data-row="${index}"`;return [`<select aria-label="映射来源" ${attr} data-prop="source">${opts([['','请选择来源'],...paths.map(p=>[p,pathLabel(p,area)])],r.source)}</select><small>${esc(r.source)}</small>`,`<select aria-label="转换方式" ${attr} data-prop="transform">${opts(Object.entries(M.transforms),r.transform)}</select>${r.type==='array'?btn(r.each?'整组保留':'逐项对应','toggle-each',`data-area="${area}" data-index="${index}"`):''}`,(targetsFixed?esc(d.definition.fields.find(f=>f.key===r.target)?.label||r.target)+`<small>${esc(r.target)}</small>`:`<input aria-label="目标字段" ${attr} data-prop="target" value="${esc(r.target)}">`)+(targetsFixed?`<small>${M.types[r.type]}</small>`:`<select aria-label="目标类型" ${attr} data-prop="type">${opts(Object.entries(M.types),r.type)}</select>`),esc(sample===undefined?'未找到':typeof sample==='object'?JSON.stringify(sample):sample),...(ai?.any?[ai.cells[i]||'']:[])];}))+rules.map((r,i)=>{if(!r.each)return '';const index=prefix?prefix+'.'+i:String(i);let value;try{value=M.convert(M.get(obj,r.source),r.transform,state.files);}catch{}const item=Array.isArray(value)?value[0]||{}:{};return `<fieldset class="repeat-field"><legend>${esc(r.target)} · 每一项的字段对应</legend>${mappingTable(r.each,M.pathList(item),area,false,item,index)}${btn('＋ 子字段对应','add-item-map',`data-area="${area}" data-index="${index}"`)}</fieldset>`;}).join('');}

function editorView(){return `<div class="view-title compact-heading"><div><h3>数据与参考编辑器</h3></div>${btn('保存草稿并返回','back')}</div><details id="asset-basics" class="asset-basics" ${editStep===0?'open':''}><summary><strong>${esc(d.name||'未命名数据集')}</strong><span> · ${esc(d.definition.unit||'待填写样本含义')}</span><small>编辑基础信息</small></summary><div class="compact-fields">${field('资产名称 *',input('asset-name',d.name))}${field('负责人 *',select('asset-owner',M.members,d.owner))}${field('一条样本代表什么 *',input('sample-unit',d.definition.unit))}</div></details><details id="asset-optional" class="optional-fields"><summary>更多信息</summary><div class="compact-fields optional-grid">${field('来源与依据（发布前必填）',input('asset-source',d.source||''))}${field('使用目的',select('asset-purpose',[['evaluation','评测'],['regression','回归'],['development','开发验证']],d.purpose||'evaluation'))}</div>${commonAssetFields(d,'asset')}</details><div id="asset-editing-core" tabindex="-1" class="editing-core"><div class="step-tabs">${['① 字段与用途','② 录入或导入','③ 保存与发布'].map((x,i)=>btn(x,'editor-step',`data-step="${i}"`,i===editStep?'selected':'')).join('')}</div>${editStep===0?`<p>给每个字段选择用途，系统据此生成录入表单和导入模板。</p>${aiRolePanel()}<div class="definition-head">字段名称 ｜ 数据类型 ｜ 用途 ｜ 必填</div>${definitionRows(d.definition.fields)}<div class="actions">${btn('＋ 添加字段','add-field')}${btn('应用字段定义','apply-fields','','primary')}</div><details><summary>用自己的材料生成字段</summary><p>粘贴一条 JSON 或带表头 CSV。系统识别字段与层级，再逐项指定用途。</p><label class="field">原始内容<textarea id="infer-source" rows="6" placeholder='{"query":"问题","gold":"参考答案"}'></textarea></label>${btn('识别并替换当前字段','infer-fields')}${btn('用示例材料试试','ai-sample-infer')}</details>`:editStep===1?`<div class="actions">${btn('单条新建','mode','data-mode="single"',mode==='single'?'selected':'')}${btn('批量导入与映射','mode','data-mode="batch"',mode==='batch'?'selected':'')}</div><label class="file-bar">登记输入文件 <input type="file" id="file-upload" multiple><span class="hint">文件字段选择已登记文件；页面保存文件元数据。</span></label>${mode==='single'?`${fieldSet(d.definition.fields,values)}<div class="actions">${btn('预览保存结果','preview-single')}${btn(d.editing_id?'保存修改':'保存这条数据','save-single','','primary')}${btn('＋ 新样本','new-record')}</div>`:`<div class="actions"><label class="file-button">读取 CSV / JSON / JSONL<input id="source-upload" type="file" accept=".csv,.json,.jsonl"></label>${btn('下载当前字段模板','download-template')}${btn('重新识别来源列','detect-source')}${btn('载入列名不一致的示例','ai-sample-import')}</div><label class="field">原始表格或 JSON<textarea id="import-source" rows="8" spellcheck="false">${esc(sourceText)}</textarea></label><p class="hint">每行一个样本。字段组或明细在 CSV 单元格中使用 JSON；JSON / JSONL 可直接保留层级。</p>${mappingTable(d.mapping,safeSourcePaths(),'import',true)}<p class="hint">未使用的来源列：${esc(safeSourcePaths().filter(p=>!p.includes('.')&&!d.mapping.some(r=>r.source===p||r.source.startsWith(p+'.'))).join('、')||'无')}。确认导入仅保存上表已映射字段。</p><div class="actions">${btn('检查并预览全部','preview-batch')}${btn('确认导入','commit-batch','','primary')}${btn('保存为导入方案','save-profile')}${field('复用导入方案',select('import-profile',[['','请选择'],...state.importProfiles.map(x=>[x.id,x.name])],''))}</div>`}${preview?`<details open><summary>转换后的保存内容 · ${preview.length} 条</summary>${recordPreview(preview)}${d.import_errors?.length?`<h4>隔离的错误行 · ${d.import_errors.length} 条</h4>${table(['原始行号','原因','原始内容'],d.import_errors.map(e=>[String(e.row),esc(e.message),json(e.source)]))}`:''}</details>`:''}`:`${d.import_errors?.length?`<details><summary>隔离错误行 · ${d.import_errors.length} 条</summary>${table(['原始行号','原因'],d.import_errors.map(e=>[String(e.row),esc(e.message)]))}</details>`:''}<p>发布时生成一个数据集版本和一个关联的参考版本。参考按系统样本编号关联，执行请求中不携带参考。</p>${table(['序号','来源编号／关联分组','输入／参考','操作'],d.records.map((r,i)=>[i+1,esc(r.source_sample_id||'未提供')+' / '+esc(r.group_key||'无'),`${Object.keys(r.inputs).length} 个输入字段 · ${Object.keys(r.expected).length} 个参考字段`,btn('编辑','edit-record',`data-index="${i}"`)]))}${aiPublishPanel('dataset')}<div class="form-grid">${field('技术确认身份',select('dataset-technical',[['','请选择评测负责人'],['demo-evaluator','演示评测负责人']],''))}${field('业务内容确认身份',select('dataset-business',[['','请选择业务负责人'],['demo-business','演示业务负责人']],''))}</div><div class="actions">${btn('发布资产版本','publish','','primary')}${btn('导出草稿','export-draft')}</div>`}</div>`;}
function safeSourcePaths(){try{return M.pathList(sourceRows()[0]);}catch{return [];}}
function connectionExample(){const p=S.templates.find(x=>x.key===activeConnection.starter||activeConnection.id==='connection-'+x.key)||S.templates[0];const row=M.ingest({fields:p.fields},p.example,M.defaultImport(p.fields),state.files);const ds=state.assets.find(x=>x.kind==='dataset'&&x.version_id===activeConnection.preview_dataset);return {inputs:ds?.records[0]?.inputs||row.inputs};}
function scoringExample(){const c=activeConnection;let actual={};actual=M.mapRows(c.result,{returned:c.returned},state.files,['returned']);const ds=state.assets.find(x=>x.version_id===c.preview_dataset);const ref=state.assets.find(x=>x.version_id===ds?.reference_version_id);const p=S.templates.find(x=>x.key===c.starter||c.id==='connection-'+x.key)||S.templates[0];const row=M.ingest({fields:p.fields},p.example,M.defaultImport(p.fields),state.files);return {actual,expected:ds?M.referenceFor(ref,ds.records[0].sample_id).expected:row.expected,inputs:ds?.records[0]?.inputs||row.inputs,metadata:ds?.records[0]?.metadata||row.metadata};}
function connectionsView(){if(!activeConnection)return `<div class="view-title"><div><h3>Agent/模型广场</h3><p>对象版本与推荐资产分别保存；任务可选择其他兼容资产版本。</p></div></div>${table(['对象／版本','推荐执行器','推荐评分器','操作'],state.connections.map(c=>[esc(c.name)+' / v'+c.version,esc(C.entry(state,c.recommended_assets?.executor_version_id)?.name||'未选择'),esc(C.entry(state,c.recommended_assets?.scorer_version_id)?.name||'未选择'),btn('编辑对象登记','edit-connection',`data-id="${c.version_id}"`)+btn('复制登记','clone-connection',`data-id="${c.version_id}"`)]))}`;const c=activeConnection;return `<div class="view-title"><h3>对象登记 · 新版本</h3>${btn('返回对象列表','back-connections')}</div><div class="form-grid">${field('登记名称',input('connection-name',c.name))}${field('对象版本',input('object-version',c.object_version))}${field('预览数据',select('connection-dataset',[['','使用该对象的示例数据'],...[...state.assets.filter(a=>a.kind==='dataset'),...(task?.inline_data?[task.inline_data]:[])].map(a=>[a.version_id,a.name+' v'+a.version])],c.preview_dataset||''))}</div><h4>推荐的独立资产</h4>${table(['职责','固定版本','配置入口'],C.bindingFields.slice(0,5).map(([key,label])=>{const a=C.entry(state,c.recommended_assets?.[key]);return [label,esc(a?.name||'未选择')+' / v'+(a?.version||''),a?btn('查看配置并建新修订','catalog-revise',`data-id="${a.version_id}"`):'在资产中心新建'];}))}<label class="field technical-only">用于离线试评的实际返回样例<textarea id="returned-json" rows="6">${esc(JSON.stringify(c.returned,null,2))}</textarea></label><div class="actions">${btn('查看当前资产组合的输入和评分','preview-connection')}${btn('保存对象登记新版本','save-connection','','primary')}</div><div id="connection-preview"></div>`;}
function newTask(datasetId){const ds=C.entry(state,datasetId),initialConnection=state.connections.find(x=>x.starter===ds?.starter)||state.connections[0];task={id:M.uid('task'),name:'新评测',goal:'',dataset_id:datasetId||'',connection_id:initialConnection.version_id,asset_bindings:C.defaultBindings(initialConnection,ds),engine:initialConnection.engine_binding?.engine,runs:[],reviews:[],reports:[]};state.tasks.push(task);taskStep=0;recordIndex=0;page='task';persist();render();}
function recordsView(){return `<div class="view-title"><div><h3>运行与证据</h3><p>由执行与评分生成，按任务和冻结版本查看；不作为新建资产的必填材料。</p></div></div>${table(['评测任务','运行／报告','生成内容','操作'],state.tasks.filter(t=>t.runs.length||t.reports.length).map(t=>[esc(t.name),`${t.runs.length}次运行 / ${t.reports.length}份报告`,'实际返回、评分、复核和报告快照',manifest(t)+btn('查看运行与报告','open-records',`data-id="${t.id}"`)]))}<p class="hint">历史结果可以被“基线”引用；失败样本可整理为回归用例，录制轨迹可整理为时序回放资产。</p>`;}
function taskList(){return `<div class="view-title"><h3>评测任务</h3><div class="actions">${btn('Office 文件生成','l6-open')}${planEntry()}${btn('＋ 新建评测','new-task','','primary')}</div></div>${planListView()}${table(['需求','目标','进度','操作'],state.tasks.map(t=>[planTaskName(t),esc(t.goal),t.runs.length?'已运行':t.frozen?'已冻结':'准备中',manifest(t)+btn('打开','open-task',`data-id="${t.id}"`)]))}`;}
function refs(t){if(t.frozen)return {ds:t.frozen.dataset,ref:t.frozen.reference,c:t.frozen.connection};return C.resolve(state,t);}
// Manual six-step tasks. Asset publication and batch recipes have separate approvals.
const taskGate=(()=>{
 const people={
  business:{id:'demo-biz-002',role:'business',name:'赵经理',label:'业务负责人',scope:'验收条件与适用范围'},
  technical:{id:'demo-eval-001',role:'engineer',name:'林工',label:'评测负责人',scope:'技术可用性与配置完整性'}
 };
 const roles=Object.keys(people);
 function scope(t){
  const {case_set_version_id,metric_versions,reference_version_id,...other}=t.asset_bindings||{};
  const sets=t.case_set_version_ids?.length?t.case_set_version_ids:[case_set_version_id].filter(Boolean);
  return {'任务名称':t.name,'评测目标':t.goal,'对象版本':t.connection_id,'输入数据集':t.dataset_id,
   '用例集':sets,'独立参考':reference_version_id,'评测指标':metric_versions,'套件版本':t.suite_version_id,
   '执行单元':t.suite_unit_id,'执行与评分配置':other,'流程参数':t.flow_overrides,
   '执行引擎':t.engine,'输入内容':t.inline_data,'参考内容':t.inline_reference,'任务标识':t.id};
 }
 const signature=t=>JSON.stringify(scope(t));
 function invalidate(t,reason){
  const prior=t.checkpoint;
  if(!prior)return;
  t.expiredTrial={revision:prior.revision,changes:reason?[reason]:[],previous:prior.snapshot};
  t.checkpoint=null;t.trial=null;t.trial_signature=null;
 }
 function reconcile(t){
  if(!t||t.frozen)return;
  const prior=t.checkpoint;
  if(prior&&(prior.signature!==signature(t)||!t.trial)){
   invalidate(t,prior.signature===signature(t)?'试评依据已重置':'');
  }
  if(t.expiredTrial){
   const now=scope(t),old=t.expiredTrial.previous;
   for(const key of Object.keys(now)){
    if(JSON.stringify(old[key])===JSON.stringify(now[key]))continue;
    const label=key!=='用例集'?key:!now[key].length?'移除用例集':!old[key].length?'新增用例集':'更换用例集版本';
    if(!t.expiredTrial.changes.includes(label))t.expiredTrial.changes.push(label);
   }
  }
 }
 function record(t,result){
  if(t.frozen)throw Error('已冻结，请先建立新修订');
  t.revision=(t.revision||0)+1;
  t.trial=result;t.trial_signature=signature(t);
  t.checkpoint={revision:t.revision,signature:t.trial_signature,snapshot:JSON.parse(t.trial_signature),approvals:{}};
  t.expiredTrial=null;
 }
 function passed(t){
  return !!t.checkpoint&&t.checkpoint.revision===t.revision&&t.trial?.result?.judgment==='PASS'&&
    t.trial_signature===signature(t)&&t.checkpoint.signature===t.trial_signature;
 }
 function signed(c,role){
  const receipt=c?.approvals[role];
  return !!receipt&&receipt.actor===people[role].id&&receipt.revision===c.revision&&receipt.signature===c.signature;
 }
 function confirm(t,role,actor){
  if(t.frozen||!passed(t)||!roles.includes(role))throw Error('请先按当前配置重新试评并通过');
  if(people[role].role!==actor)throw Error('当前身份不能代替另一位负责人确认');
  const c=t.checkpoint;
  c.approvals[role]={actor:people[role].id,name:people[role].name,revision:c.revision,signature:c.signature,at:new Date().toISOString()};
 }
 const missing=t=>roles.filter(role=>!signed(t.checkpoint,role));
 function requireBoth(t,actor){
  if(t.frozen||!passed(t))throw Error('请按当前配置重新试评并通过');
  const absent=missing(t);
  if(absent.length)throw Error('尚缺'+absent.map(role=>people[role].label).join('、')+'确认');
  if(actor!=='engineer')throw Error('请由评测负责人冻结');
 }
 return {people,roles,signature,reconcile,record,invalidate,passed,signed,confirm,missing,requireBoth};
})();
const fingerprint=taskGate.signature;
function expiredView(t){
 const old=t.expiredTrial;
 if(!old||t.frozen)return '';
 const previous=old.previous['用例集'].map(id=>CaseUX.sets(state).find(s=>s.id===id))
  .filter(Boolean).map(s=>s.name+' v'+s.version).join('、');
 return `<div class="trial-alert" role="alert"><strong>修订 R${old.revision} 的试评结果已失效</strong>
 <div>变更项：${esc(old.changes.join('、'))}${previous?'。原用例集：'+esc(previous):''}。</div>
 双方任务确认已重置。请按当前配置重新试评，通过后重新确认。</div>`;
}
function approvalView(t){
 const c=t.frozen?.task_confirmation||t.checkpoint;
 if(!c)return '<p>批量任务的确认信息见所属方案。</p>';
 const missing=taskGate.roles.filter(k=>!taskGate.signed(c,k));
 const stamp='R'+c.revision+' · '+C.hash(c.signature).slice(0,12);
 const rows=taskGate.roles.map(k=>{
  const person=taskGate.people[k],ok=taskGate.signed(c,k);
  return `<div class="approval-row"><span><b>${person.label} · ${person.name}</b><small>${person.scope}</small></span>
   ${ok?'<strong>已确认 R'+c.revision+'</strong>':btn(person.label+'确认','approve-'+k,shell.role===person.role?'':'disabled')} </div>`
 }).join('');
 return `<section class="task-sign" data-revision="${c.revision}"><h4>本次任务确认 · ${stamp}</h4>
 <p>${esc(t.goal)} · ${esc(refs(t).ds?.name)} · 试评通过</p>
 <div class="sign-columns">${rows}</div>
 <div class="sign-status">${t.frozen?'双方确认已随冻结清单保存':missing.length?'待确认：'+missing.map(k=>taskGate.people[k].label).join('、')+'。请在右上角切换演示角色，分别确认本次任务。':shell.role==='engineer'?'双方已确认同一修订，可以冻结。':'双方已确认，请切换至林工（评测负责人）冻结。'}
 ${t.frozen?'':btn('确认冻结','freeze',missing.length||shell.role!=='engineer'?'disabled':'','primary')}</div></section>`;
}

function taskReach(i){
 if(i===0)return true;
 if(!task.name?.trim()||!task.goal?.trim()||!task.connection_id)return false;
 if(i===1)return true;
 if(task.suiteError)return false;
 const {ds,ref,c}=refs(task);
 if(!ds||!c||M.precheck(ds,ref,c,state.files).length)return false;
 if(i===2)return true;
 if(!task.frozen&&!taskGate.passed(task))return false;
 if(i===3)return true;
 if(!task.frozen)return false;
 return i===4||task.runs.length>0;
}
function taskView(){taskGate.reconcile(task);const {ds,ref,c}=refs(task),fixed=task.frozen,steps=['① 需求与对象','② 数据与评价方式','③ 检查与试评','④ 确认冻结','⑤ 运行与评分','⑥ 复核、报告与验收'];let body='';if(taskStep===0)body=`<div class="form-grid">${field('需求名称 *',input('task-name',task.name))}${field('评测目标 *',input('task-goal',task.goal,'例如：PDF 答案正确且能定位原文'))}${field('对象接入版本',select('task-connection',state.connections.map(c=>[c.version_id,c.name+' / v'+c.version]),task.connection_id))}</div>${fixed?'<p>此任务已冻结。要调整对象、目标或资产，请在④建立新修订。</p>':''}${!fixed?btn('下一步：手动选择资产','manual-assets','','primary'):''}${aiTaskPlanCard()}`;
if(taskStep===1)body=taskAssetsView(task,ds,ref,c);
if(taskStep===2){const errors=M.precheck(ds,ref,c,state.files);body=`${aiCheckPanel(errors,ds,ref,c)}<p>同时还需联调对象调用、环境动作和评测记录采集。此页试评使用接入配置中的演示返回。</p><div class="actions">${fixed?'':btn(task.expiredTrial?'重新试评':'本地试评第一条','trial','','primary')}${btn('查看执行输入与评分输入','preview-task')}</div><div id="task-preview"></div>${task.trial?`<div class="ux-info">试评结果：${runVerdict(task.trial.result)}。${task.checkpoint?'修订 R'+task.revision+' · ':''}${fixed?'冻结时记录':taskGate.passed(task)?'请进入第四步完成双方任务确认。':'请检查配置，重新试评通过后才能确认。'}</div>`:''}${aiTrialExplain()}`;}
if(taskStep===3)body=`${approvalView(task)}${fixed?btn('建立新修订','unfreeze'):''}${caseManifestView(task)}${aiFreezeSummary()}${fixed?`<p class="success">本次评测方案已确认，所选版本已固定。</p>${btn('查看冻结配置','plan-preview')}<span class="technical-only">${btn('查看执行交付','engine-preview')}${btn('下载执行交付','engine-download')}</span><div id="plan-preview"></div><div id="engine-preview"></div>`:''}`;
if(taskStep===4)body=fixed?`<h4>运行与评分</h4><p class="hint">选择样本，查看本次输出和评分。本原型使用示例结果演示。</p>${field('样本',select('run-index',fixed.dataset.records.map((r,i)=>[i,r.source_sample_id||'第 '+(i+1)+' 条样本']),recordIndex))}<details><summary>调整本次演示返回</summary><label class="field">原始返回 JSON<textarea id="actual-json" rows="7">${esc(JSON.stringify(fixed.connection.returned,null,2))}</textarea></label></details>${btn('记录演示运行并评分','run','','primary')}${runTable()}`:'<p>先完成检查与冻结。</p>';
if(taskStep===5)body=`${runTable()}${field('选择复核运行',select('review-run',[['','请选择'],...task.runs.map(r=>[r.id,(fixed?.dataset.records.find(s=>s.sample_id===r.sample_id)?.source_sample_id||'样本 '+(task.runs.indexOf(r)+1))+' / '+runVerdict(r.result)])],task.runs.at(-1)?.id||''))}${field('复核身份',select('review-principal',[['demo-reviewer-a','评审员甲'],['demo-reviewer-b','评审员乙'],['demo-arbiter','仲裁人']],'demo-reviewer-a'))}${field('复核结论',select('review-choice',[['agree','认可原结论'],['disagree','需重新核查'],['unknown','判定依据不足']],'agree'))}${field('复核依据',input('review-note','','填写具体判定依据位置'))}<div class="actions">${btn('保存复核','review')}${btn('生成报告快照','report','','primary')}${btn('导出任务','export-task')}</div>${reportCards(task.reports)}${aiReportSummary()}${task.reports.length?`<h4>业务验收</h4><p>业务负责人：李敏；针对当前报告</p>${field('业务决定',select('acceptance-decision',[['ACCEPTED','接受'],['RETURNED','退回'],['CONDITIONAL','附条件接受']],'ACCEPTED'))}${field('适用范围',input('acceptance-scope','','例如：本次PDF问答范围'))}${field('条件／处理要求',input('acceptance-condition','','附条件接受时必填'))}${field('验收意见',input('acceptance-note','','填写业务要求是否满足及处理意见'))}${btn('保存业务验收决定','business-accept')}${task.acceptance?`<div class="ux-info">已保存：${({ACCEPTED:'接受',RETURNED:'退回',CONDITIONAL:'附条件接受'})[task.acceptance.decision]} · ${esc(task.acceptance.scope)}<br>${esc(task.acceptance.note)}</div>`:''}`:''}`;
return `<div class="view-title"><h3>${esc(task.name)}</h3>${btn('返回任务列表','back-tasks')}</div>${planBanner()}<div class="step-tabs">${steps.map((s,i)=>btn(s,'task-step',`data-step="${i}" ${taskReach(i)?'':'disabled'}`,i===taskStep?'selected':'')).join('')}</div>${expiredView(task)}${body}`;}
function runTable(){
 return table(['运行／样本','质量结论','逐项检查','沉淀到资产'],task.runs.map((r,i)=>[
 esc(r.id)+'<small>'+esc(task.frozen?.dataset.records.find(s=>s.sample_id===r.sample_id)?.source_sample_id||r.sample_id)+'</small>',
 esc(runVerdict(r.result)),r.result.items.map(runItem).join('<br>'),
 r.result.items.some(item=>item.status==='FAIL'||item.verdict==='FAIL')||['FAIL','BLOCK'].includes(r.result.judgment)?
 btn('加入数据集','retain-open',`data-id="${r.id}" data-kind="dataset"`)+btn('加入用例集','retain-open',`data-id="${r.id}" data-kind="case"`):'—'
 ]))+retentionView();
}

let renderedScreen='';
function screenKey(){return page+'|'+(page==='editor'?editStep:page==='catalog-editor'?catalogStep:page==='task'?taskStep:page==='plan'?planId+'|'+planTab:page==='case-workbench'?[W.state(state).workspace,W.state(state).step,W.state(state).autoStep].join('|'):'');}
function capturePlace(root){const active=document.activeElement;return {screen:renderedScreen,y:window.scrollY||0,focus:active?.id?{id:active.id}:active?.dataset?{data:{...active.dataset}}:null,start:active?.selectionStart,end:active?.selectionEnd,details:Array.from(root?.querySelectorAll?.('details')||[]).map((el,i)=>({i,open:el.open}))};}
function restorePlace(root,p,next){const same=p.screen===next;renderedScreen=next;const apply=()=>{if(same){const ds=root?.querySelectorAll?.('details')||[];p.details.forEach(x=>{if(ds[x.i])ds[x.i].open=x.open;});let el=p.focus?.id?$(p.focus.id):null;if(!el&&p.focus?.data)el=Array.from(root?.querySelectorAll?.('input,select,textarea,button')||[]).find(x=>Object.keys(p.focus.data).length&&Object.entries(p.focus.data).every(([k,v])=>x.dataset?.[k]===v));el?.focus?.({preventScroll:true});if(p.start!==null&&p.start!==undefined)try{el?.setSelectionRange?.(p.start,p.end);}catch{}window.scrollTo?.({top:p.y,behavior:'instant'});}else{const anchor=root?.querySelector?.('#asset-editing-core')||root?.querySelector?.('.ux-progress')||root?.querySelector?.('.view-title')||root?.querySelector?.('.ux-page-heading');anchor?.setAttribute?.('tabindex','-1');anchor?.focus?.({preventScroll:true});window.scrollTo(0,0);}};if(window.requestAnimationFrame)window.requestAnimationFrame(apply);else apply();}
function render(){if(page==='assets'&&assetKind==='case'){page='case-workbench';W.state(state).workspace='home';}if(page==='case-workbench')assetKind='case';const root=$('p01'),place=capturePlace(root),next=screenKey();const current=W.state(state), set=page==='case-workbench'&&current.workspace!=='home'&&activeSet();
const owner=page==='records'||page==='task'&&taskStep>=4?'runs':
 ['tasks','task','plan','candidate'].includes(page)?'tasks':page==='connections'?'plaza':
 assetKind==='suite'&&['assets','catalog-editor'].includes(page)?'suite':'assets';
if(shell.route!==owner){
 shell.route=owner;
 if(owner==='assets'){shell.assetType=page==='editor'?'dataset':page==='case-workbench'||page==='office-generation'?'case':assetKind;shell.assetGroup=assetGroups.findIndex(g=>g.types.some(([k])=>k===shell.assetType))}
 drawNav();save();
 document.querySelectorAll('.prototype').forEach(n=>n.textContent='R12 候选版');
 const main=document.getElementById('main');main.replaceChildren(root);
 if(owner==='assets'){
  const template=document.createElement('template');template.innerHTML=pages.assets();
  root.before(...template.content.querySelectorAll('.nav-directory-categories,.v12-asset-types'))
 }
}
const labels={tasks:'评测任务',runs:'运行与证据',suite:'评测套件',plaza:'Agent / 模型广场',assets:'资产中心'};
const suffix=page==='assets'&&owner==='assets'?' / '+assetTypeLabel(assetKind):page==='office-generation'?' / Office 文件生成':page==='case-workbench'?' / 场景与用例 / 用例集'+(set?' / '+set.name:''):page==='task'?' / '+task.name:'';
document.getElementById('crumb').textContent=labels[owner]+suffix;
document.title=labels[owner]+' · 北汽研究院';
const body=`${page==='office-generation'?OfficeGeneration.view(state):page==='case-workbench'?caseWorkspaceView():page==='catalog-editor'?catalogEditor():page==='editor'?editorView():page==='connections'?connectionsView():page==='candidate'?candidateView():page==='task'?taskView():page==='tasks'?taskList():page==='records'?recordsView():assetsView()}`;
const msg=notice;notice='';
root.innerHTML=`<div class="asset-toolbar">${page==='case-workbench'?btn(aiOn()?'关闭 AI 建议':'开启 AI 建议','toggle-r6'):''}${aiTop()}</div>
<div class="app-message" role="status">${esc(msg)}</div>
${set?'<div class="set-meta">'+stamp(set)+' · '+(set.status==='published'?'已发布':signing?.id===set.id?'待确认':'草稿')+'</div>':page==='task'?manifest(task):''}
${body}${aiDrawer()}`;
root.querySelectorAll('button').forEach(b=>b.classList.add('btn'));
root.querySelectorAll('.crumb').forEach(c=>c.remove());
 if(set&&current.workspace==='set'){
  const card=root.querySelector('[data-act="l6-open"]')?.closest('.ux-card');
  if(card)root.append(card)
 }

root.querySelectorAll('.table-scroll').forEach(t=>t.classList.add('tablewrap'));
if(msg){
 const inline=root.querySelector('.ux-info');
 if(inline?.textContent===msg)inline.remove();
 document.getElementById('toasts').replaceChildren();
 toast(msg)
}
const block=root.querySelector('#signBlock');
if(block&&$('signer')){
 const dialog=document.createElement('dialog');
 dialog.className='modal wide';
 dialog.innerHTML='<div class="modalhead"><h2>双人确认与发布</h2><button class="btn" type="button">稍后确认</button></div><div class="modalbody"></div>';
 dialog.querySelector('button').onclick=()=>dialog.close();
 root.append(dialog);dialog.lastElementChild.append(block);
 const resume=document.createElement('button');resume.className='btn primary';resume.textContent='继续确认';resume.onclick=()=>dialog.showModal();root.prepend(resume);
 dialog.showModal()
}
if(page==='task'&&taskStep===1&&$('binding-case_set_version_id')){
 const version=$('binding-case_set_version_id');
 version.addEventListener('change',()=>{sync();persist();render()})
}

restorePlace(root,place,next);
}
function tell(msg){toast(msg,'error');notice=msg;const el=document.querySelector('.app-message');if(el){el.textContent=msg;el.scrollIntoView({block:'nearest'});}const controls=Array.from(document.querySelectorAll('input,select,textarea'));const target=controls.find(x=>x.validity?.valid===false)||controls.find(x=>{const label=x.closest?.('label')?.textContent?.split('\n')[0]?.trim();return label&&msg.includes(label.replace(/\s*\*$/, ''));});if(target){let parent=target.parentElement;while(parent){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement;}target.focus?.({preventScroll:true});target.scrollIntoView?.({block:'center'});}}
function download(name,value){const url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:'application/octet-stream'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function catalogImportFields(){return [{key:'@name',label:'名称'},{key:'@owner',label:'负责人'},{key:'@source',label:'来源与依据'},{key:'@purpose',label:'使用目的'},{key:'@description',label:'说明'},{key:'@tags',label:'检索标签'},{key:'@visibility',label:'可见范围'},...C.definition(catalogDraft.catalog_key).fields];}
function catalogContext(){const c=state.connections.find(x=>x.version_id===catalogDraft?.preview_connection_id)||state.connections.find(x=>catalogDraft?.name.startsWith(S.templates.find(p=>p.key===x.starter)?.name))||state.connections[0];const ds=C.entry(state,c.demo_dataset_id),sample=ds?.records[0],ref=C.entry(state,ds?.reference_version_id);let actual={};try{actual=M.mapRows(c.result,{returned:c.returned},state.files);}catch{}return {inputs:sample?.inputs||{},expected:ref?.records[0]?.expected||{},metadata:sample?.metadata||{},actual,returned:c.returned,recording:{time_ms:100,event:'perception.pet_observed'},nodes:{execute:{actual}}};}
function catalogMapping(f,rules,path){const context=catalogContext(),paths=M.pathList(context).filter(p=>f.roots.includes(p.split('.')[0]));return `<fieldset class="repeat-field wide"><legend>${esc(f.label)}</legend><p class="hint">${esc(f.hint)}</p>${table(['来源字段','转换','目标字段','值类型','缺失时'],(rules||[]).map((r,i)=>{const at=`data-catalog-map="${path}" data-row="${i}"`;return [`<select ${at} data-prop="source">${opts([['','请选择来源'],...paths.map(p=>[p,({inputs:'评测输入',expected:'独立参考',actual:'实际结果',metadata:'样本标签',returned:'对象返回',recording:'录制内容',nodes:'节点输出'}[p.split('.')[0]]||'')+' / '+p.split('.').slice(1).join('.')])],r.source)}</select><small>${esc(r.source)}</small><small>${esc(JSON.stringify(M.get(context,r.source))??'未找到')}</small>`,`<select ${at} data-prop="transform">${opts(Object.entries(M.transforms),r.transform||'identity')}</select>`,`<input aria-label="目标字段" ${at} data-prop="target" value="${esc(r.target)}">`,`<select ${at} data-prop="type">${opts(Object.entries(M.types),r.type)}</select>`,`<select ${at} data-prop="required">${opts([['true','必须提供'],['false','保留缺失']],String(r.required))}</select>${btn('删除','catalog-remove-map',`data-path="${path}" data-index="${i}"`)}`];}))}${btn('＋ 字段映射','catalog-add-map',`data-path="${path}"`)}${btn('预览转换结果','catalog-preview-map',`data-path="${path}"`)}<div id="map-preview-${path.replaceAll('.','-')}"></div></fieldset>`;}
function refChoices(f,current=''){return [['','请选择固定版本'],...state.assets.filter(a=>a.status==='published'&&(!['RETIRED','SUSPENDED'].includes(a.availability)||a.version_id===current)&&f.ref_kinds?.includes(C.keyOf(a))).map(a=>[a.version_id,a.name+' · v'+a.version])];}
function commonAssetFields(asset,prefix){return `<div class="form-grid"><label class="field">说明<textarea id="${prefix}-description" rows="2">${esc(asset.description||'')}</textarea></label>${field('检索标签（用逗号分开）',input(prefix+'-tags',(Array.isArray(asset.tags)?asset.tags:[]).join('，')))}${field('可见范围',select(prefix+'-visibility',[['private','个人'],['project','当前项目'],['shared','已授权共享范围']],asset.visibility||'project'))}</div>`;}
function syncCommon(asset,prefix){asset.description=$(prefix+'-description')?.value??asset.description??'';if($(prefix+'-tags'))asset.tags=$(prefix+'-tags').value.split(/[,，]/).map(x=>x.trim()).filter(Boolean);asset.visibility=$(prefix+'-visibility')?.value??asset.visibility??'project';}
function catalogNew(key){catalogDraft=C.create(key);catalogStep=0;page='catalog-editor';persist();render();}
function syncCatalog(){if(page!=='catalog-editor'||!catalogDraft)return;syncCommon(catalogDraft,'catalog');for(const key of ['name','owner','source','purpose'])catalogDraft[key]=$('catalog-'+key)?.value??catalogDraft[key];catalogDraft.preview_connection_id=$('catalog-preview-context')?.value??catalogDraft.preview_connection_id;if(catalogDraft.catalog_key==='case'){for(const el of document.querySelectorAll('[data-case-requirement]')){const k=el.dataset.caseRequirement;catalogDraft.spec[k]=['forbidden_effects','cleanup'].includes(k)?el.value.split('\n').filter(Boolean):el.value;}}if($('case-input-text'))catalogDraft.spec.inline_inputs={text:$('case-input-text').value};if($('case-expected-text'))catalogDraft.spec.inline_expected={steps:$('case-expected-text').value.split('\n').filter(Boolean).map((text,i)=>({step_id:catalogDraft.spec.manual_steps?.[i]?.step_id||'step-'+(i+1),text}))};if(catalogStep===0)catalogDraft.spec=catalogDraft.catalog_key==='pipeline'?readFlowControls('pipeline',catalogDraft.spec):{...catalogDraft.spec,...readData(C.fieldsFor(state,catalogDraft),catalogDraft.spec,'spec')};if($('suite-case-sets')){catalogDraft.spec.case_set_version_ids=[...$('suite-case-sets').selectedOptions].map(o=>o.value);catalogDraft.spec.case_versions=[];}catalogDraft.technical_confirmation=$('catalog-technical')?.value??catalogDraft.technical_confirmation;catalogDraft.business_confirmation=$('catalog-business')?.value??catalogDraft.business_confirmation;}
function flowControls(prefix,flow,fixed=false){const labels={prepare:'准备',execute:'执行',score:'评分',review:'人工复核',report:'报告'},review=flow.nodes.some(n=>n.type==='review');return `<p>准备 → 执行 → 评分 → ${review?'人工复核 → ':''}报告；结束或异常后按执行器约定清理。</p><div class="form-grid">${field('增加人工复核',`<select id="${prefix}-review" ${fixed?'disabled':''}>${opts([['false','否'],['true','是']],String(review))}</select>`,'若所选门禁与统计规则要求复核，本次不能取消。')}${field('异常处理',`<select id="${prefix}-failure" ${fixed?'disabled':''}>${opts([['stop','停止后续执行并保留结果'],['wait','暂停，等待处理'],['reconcile','先查询操作结果再决定']],flow.failure_policy)}</select>`)}</div>${table(['阶段','最长等待（毫秒）'],flow.nodes.map(n=>[labels[n.type],`<input type="number" min="1" step="1" id="${prefix}-timeout-${n.type}" value="${esc(n.timeout_ms)}" ${fixed?'disabled':''}>`]))}`;}
function readFlowControls(prefix,base){if(!$(prefix+'-review'))return base;const flow=C.simpleFlow(base,{review_enabled:$(prefix+'-review').value==='true',failure_policy:$(prefix+'-failure').value});for(const node of flow.nodes){const el=$(prefix+'-timeout-'+node.type);if(el)node.timeout_ms=Number(el.value);}return flow;}
function pipelineConfigView(){return `<div class="intro-note">选择是否加入复核、填写阶段时限和异常处理；系统生成顺序与节点间对应关系。</div>${flowControls('pipeline',C.simpleFlow(catalogDraft.spec))}<details class="technical-only"><summary>查看系统生成的流程结构</summary>${json(catalogDraft.spec)}</details>`;}
function taskFlowView(t){const b=t.frozen?.asset_bindings||t.asset_bindings||{},base=C.entry(state,b.pipeline_version_id)?.spec||C.simpleFlow(),flow=t.frozen?.execution_plan?.flow||C.simpleFlow(base,{...(t.flow_overrides||{}),...(C.entry(state,b.gate_version_id)?.spec.review_required&&t.flow_overrides?.review_enabled===undefined?{review_enabled:true}:{})});return `<details><summary>本次流程参数：${b.pipeline_version_id?'使用已选模板':'使用平台标准流程'}</summary><p>本次修改随任务保存；不会改变模板版本。强制复核按门禁与统计规则执行。</p>${flowControls('task-flow',flow,!!t.frozen)}${!t.frozen?btn('将本次流程保存为模板草稿','save-task-flow'):''}</details>`;}

function caseFieldsView(){const s=catalogDraft.spec,fs=C.fieldsFor(state,catalogDraft),show=k=>{const f=fs.find(x=>x.key===k);return f?dataControl(f,s[k],'spec.'+k,'asset'):'';};return `<div class="intro-note">模型评测或逐条问答可直接用数据集，无需配置用例。这里维护需要复用的业务步骤和执行约束。</div>${show('object_type')}<fieldset><legend>本例需要检查什么（按实际目标选择）</legend>${[['interaction','多轮或事件交互'],['actions','操作顺序与工具调用'],['state','初始状态与结束状态'],['constraints','授权、禁止结果与恢复'],['files','输入文件或输出产物']].map(([k,l])=>`<label class="metric-choice"><input type="checkbox" data-case-element="${k}" ${(s.case_elements||[]).includes(k)?'checked':''}>${l}</label>`).join('')}</fieldset><div class="form-grid">${['objective','execution_mode','preconditions','manual_steps'].map(show).join('')}${Object.keys(s.inline_inputs||{}).every(k=>k==='text')?field('本例测试输入',`<textarea id="case-input-text" rows="3">${esc(s.inline_inputs?.text||'')}</textarea>`):show('inline_inputs')}${Object.keys(s.inline_expected||{}).every(k=>k==='steps')?field('预期结果（按步骤顺序，每行一项）',`<textarea id="case-expected-text" rows="4">${esc((s.inline_expected?.steps||[]).map(x=>x.text).join('\n'))}</textarea>`):show('inline_expected')}</div>${(s.case_elements||[]).length?`<div class="form-grid">${[['interaction','interaction_stop','交互停止条件'],['state','initial_state','初始状态'],['state','state_observation','状态观测方式'],['constraints','forbidden_effects','禁止结果'],['constraints','cleanup','结束后的恢复']].filter(([e])=>s.case_elements.includes(e)).map(([,k,l])=>field(l,`<textarea data-case-requirement="${k}">${esc(Array.isArray(s[k])?s[k].join('\n'):s[k]||'')}</textarea>`)).join('')}</div>`:''}${s.automation?.selector?`<p>已关联：${esc(state.implementations.find(x=>x.ref===s.automation.program_version)?.name||'已登记自动化程序')}。关联状态：已绑定；实际运行验证：待完成。</p>`:''}<details><summary>使用已有数据、指标或模板（按需）</summary><div class="form-grid">${['sample_refs','reference_version_id','metric_versions','scenario_version_id'].map(show).join('')}</div></details><details class="technical-only"><summary>自动执行、交互和状态约束（按需）</summary><div class="form-grid">${['parameters','steps','forbidden_effects','timeout_ms','cleanup','script_version_id'].filter(k=>!(s.case_elements||[]).includes('constraints')||!['forbidden_effects','cleanup'].includes(k)).map(show).join('')}</div></details><details class="technical-only"><summary>来源与自动化映射记录</summary>${json({source_namespace:s.source_namespace,source_case_id:s.source_case_id,source_rows:s.source_rows,automation:s.automation})}</details>`;}
function openBusinessCase(id){sync();catalogDraft=null;page='case-workbench';CaseUX.action(state,'open',{dataset:{id}});persist();render();}
function catalogEditor(){const def=C.definition(catalogDraft.catalog_key);if(!maintenance&&['executor','adapter','environment','tool','scorer','check','simulator','fault'].includes(def.key))return `<div class="ux-card"><h2>${esc(catalogDraft.name||def.label)}</h2><p>程序接入与运行配置在技术配置中维护。日常评测可直接选择已经登记的版本。</p>${btn('进入技术配置','toggle-maintenance','','primary')}${btn('返回资产中心','nav','data-page="assets"')}</div>`;const caseReturn=catalogReturn?.kind==='case-program';const issues=C.validate(state,catalogDraft),refs=C.dependencies(state,catalogDraft);return `${caseReturn?'<div class="ux-info">正在为用例集补登记自动化程序。填好后点「保存并返回继续」，会回到刚才的页面，并选中这份程序。</div>':''}<div class="view-title"><div><h3>${esc(def.label)}编辑器</h3>${def.key==='case'?btn('关联本例自动化','link-current-case'):''}<small>${esc(def.english_name)}</small><p>${esc(def.role)}准备：${esc(def.material)}</p></div>${btn(caseReturn?'保存并返回继续':'保存草稿并返回','catalog-save-draft')}</div><div class="compact-fields catalog-meta">${field('名称 *',input('catalog-name',catalogDraft.name))}${field('负责人 *',select('catalog-owner',M.members,catalogDraft.owner))}${field('来源与依据 *',input('catalog-source',catalogDraft.source,'填写协议、需求、脚本仓库或结果记录'))}</div><details class="optional-fields"><summary>更多信息</summary>${field('使用目的',select('catalog-purpose',[['evaluation','评测'],['regression','回归'],['development','开发验证'],['calibration','裁判校准']],catalogDraft.purpose))}${commonAssetFields(catalogDraft,'catalog')}</details><div class="step-tabs">${['① 内容与映射','② 依赖与检查','③ 确认与发布'].map((x,i)=>btn(x,'catalog-step',`data-step="${i}"`,catalogStep===i?'selected':'')).join('')}</div>${catalogStep===0?`${def.key==='case'?'<p>手工用例优先使用顶部“新建／导入用例”：Excel、CSV或飞书表格；下方配置JSON用于程序化迁移。</p>':''}${def.key==='case'?'<details><summary>配置迁移与示例（高级）</summary>':''}<div class="actions technical-only">${btn('载入配置示例','catalog-example')}${btn('导出当前配置模板','catalog-template')}<label class="file-button">导入配置 JSON<input type="file" id="catalog-config-upload" accept=".json"></label></div>${def.key==='case'?'</details>':''}<div class="${def.key==='suite'?'':'technical-only'}">${field(def.key==='suite'?'套件适用对象':'用哪套材料预览映射',select('catalog-preview-context',state.connections.map(c=>[c.version_id,c.name]),catalogDraft.preview_connection_id||state.connections[0].version_id))}</div>${def.key==='pipeline'?pipelineConfigView():def.key==='case'?caseFieldsView():`${def.key==='suite'?suiteSetEditor():''}${fieldSet(C.fieldsFor(state,catalogDraft).filter(f=>def.key!=='suite'||f.key!=='case_versions'),catalogDraft.spec,'spec','asset')}`}<details class="technical-only"><summary>配置导入：选择来源字段</summary><p>一条配置可用表单或JSON保存；批量配置使用JSON数组。系统编号、版本和审批不从文件导入。</p><label class="field">来源配置<textarea id="catalog-import-source" rows="5">${esc(catalogDraft.import_source||'')}</textarea></label>${btn('识别来源并配置对应','catalog-detect-import')}${catalogDraft.import_mapping?table(['配置字段','从原文件哪里取'],catalogImportFields().map(f=>[`<strong>${esc(f.label)}</strong><small>${f.key.startsWith('@')?esc(f.key.slice(1)):'spec.'+esc(f.key)}</small>`,`<select data-config-import="${esc(f.key)}">${opts([['','不导入'],...M.pathList(M.parseSource(catalogDraft.import_source)[0]).map(p=>[p,p])],catalogDraft.import_mapping[f.key])}</select>`]))+btn('校验并生成配置草稿','catalog-commit-import'):''}</details>`:catalogStep===1?`<p>${esc(def.check)}</p>${table(['依赖资产','固定版本','本配置中的位置'],refs.map(r=>[esc(C.entry(state,r.to_version_id)?.name||'引用缺失'),'v'+(C.entry(state,r.to_version_id)?.version||''),esc(C.definition(C.keyOf(C.entry(state,r.to_version_id)||{}))?.label||'关联资产')]))}<div class="actions">${btn('检查配置与依赖','catalog-check','','primary')}</div>${catalogDraft.validation?`<p class="${issues.length?'error':'success'}">${issues.length?'发现 '+issues.length+' 项需补齐':'本地结构与依赖检查通过'}</p>${issues.length?'<ul>'+issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':''}`:''}<h4>后续使用</h4><p>${esc(def.consumer)}</p><details class="technical-only"><summary>查看实际保存的内容与引用</summary>${json({asset_id:catalogDraft.id,kind:def.kind,subtype:def.subtype,spec:catalogDraft.spec,dependencies:refs})}</details>`:`<p>检查内容与引用后，由技术确认和业务内容确认两个身份针对同一版本确认；发布生成固定版本。</p><div class="form-grid">${field('技术确认身份',select('catalog-technical',[['','请选择评测负责人'],['demo-evaluator','演示评测负责人']],catalogDraft.technical_confirmation||''))}${field('业务内容确认身份',select('catalog-business',[['','请选择业务负责人'],['demo-business','演示业务负责人']],catalogDraft.business_confirmation||''))}</div>${aiPublishPanel('catalog')}<p>检查状态：${catalogDraft.validation?.signature===C.fingerprint(catalogDraft)&&!issues.length?'当前内容已检查':'需要回②检查当前内容'}</p><div class="actions">${btn('发布固定版本','catalog-publish',def.key==='suite'&&issues.length?'disabled':'','primary')}${btn(caseReturn?'保存并返回继续':'保存草稿并返回','catalog-save-draft')}</div>`}`;}
function bindingSelector(key,label,kind,b,frozen){return field(label,`<select id="binding-${key}" ${frozen?'disabled':''}>${opts(refChoices({ref_kinds:[kind]},b[key]).map(([id,name])=>[id,!id&&kind==='gate'?'不设置通过标准，仅展示指标':name]),b[key]||'')}</select>${!frozen?btn('缺少：补建','catalog-supplement',`data-key="${kind}" data-binding="${key}"`):''}`);}
function taskAssetsView(t,ds,ref,c){
 const b=t.frozen?.asset_bindings||t.asset_bindings||{},fixed=!!t.frozen,selectedName=key=>C.entry(state,b[key])?.name||'未选择';
 const optional=C.bindingFields.slice(5).filter(([key])=>key!=='case_version_id'),execution=C.bindingFields.slice(0,3);
 return `<p>模型评测、单轮问答和逐条识别：选择数据集、指标与评分器即可，不要求配置用例。执行方式由对象接入带入；需要交互、步骤或状态检查时，再展开下方按需配置。</p>
 ${task.suiteError?`<p role="alert">${esc(task.suiteError)}。套件未应用，原配置保留。请重选套件或${btn('继续使用原配置','keep-config')}</p>`:''}<details><summary>已有完整方案：复用评测套件（可选）</summary>${task.suite_units?.length?table(['执行单元','数据／用例','评分器','操作'],task.suite_units.map(u=>[esc(u.unit_id),esc(C.entry(state,u.dataset_id)?.name||C.entry(state,u.case_version_id)?.name),esc(C.entry(state,u.scorer_version_id)?.name||'多个评分器'),btn('选择此单元','suite-unit',`data-id="${u.unit_id}"`)]))+'<p>本地逐单元演示；报告仅覆盖当前单元。整套执行由任务模块按全部单元调度。</p>':''}${field('评测套件',`<select id="task-suite" ${fixed?'disabled':''}>${opts(refChoices({ref_kinds:['suite']}),b.suite_version_id||'')}</select>`)}</details>
 <h4>1. 评测内容</h4><div class="form-grid">${field('数据集固定版本',select('task-data',[['','请选择'],...state.assets.filter(x=>x.kind==='dataset').map(x=>[x.version_id,x.name+' / v'+x.version])],t.dataset_id))}${field('独立参考',`<select id="binding-reference_version_id" ${fixed?'disabled':''}>${opts([['','请选择'],...state.assets.filter(a=>a.kind==='reference'&&a.dataset_version_id===ds?.version_id).map(a=>[a.version_id,a.name+' · v'+a.version])],b.reference_version_id||ds?.reference_version_id)}</select>`,'按所选评分方式确定需要哪些参考；数据与参考可在同一编辑器准备。')}</div><div class="actions">${!fixed?btn('准备数据与参考','new-related'):''}</div>
 <h4>2. 评价方式</h4><fieldset class="repeat-field"><legend>评测指标</legend>${state.assets.filter(a=>a.kind==='metric'&&a.availability!=='RETIRED').map(a=>`<label class="metric-choice"><input type="checkbox" data-select-metric="${esc(a.version_id)}" ${(b.metric_versions||[]).includes(a.version_id)?'checked':''} ${fixed?'disabled':''}>${esc(a.name)} · v${a.version}</label>`).join('')}</fieldset><div class="form-grid">${bindingSelector('scorer_version_id','评分器：复用已登记实现','scorer',b,fixed)}${bindingSelector('gate_version_id','门禁与统计规则：需要判定是否达标时选择','gate',b,fixed)}</div><p class="hint">未选择门禁与统计规则时，报告展示指标值与完成情况，整体结论显示“未设置通过标准”。</p>
 <details class="execution-defaults technical-only"><summary>3. 执行方式：${execution.every(([key])=>b[key])?'已有配置，展开查看或调整':'需要补齐'} · ${esc(selectedName('executor_version_id'))}</summary><p>执行器负责运行，适配器负责字段对应，环境模板说明运行要求。对象接入可带入推荐版本；检查通过后随本次任务冻结。</p><div class="form-grid">${execution.map(([key,label,kind])=>bindingSelector(key,label,kind,b,fixed)).join('')}</div></details>
 ${caseSetSelector(t)}<details class="optional-dependencies"><summary>4. 按需增加：多步交互、故障、回放或版本比较（已选${optional.filter(([key])=>b[key]).length}项）</summary><p>多步任务选择已发布用例集版本；自动确认／拒绝选模拟用户；异常测试选故障脚本；录制重放选时序回放资产；版本对比选基线。由用例或组件声明的依赖仍须满足。</p><div class="form-grid">${optional.map(([key,label,kind])=>bindingSelector(key,label,kind,b,fixed)).join('')}</div></details>${taskFlowView(t)}
 ${ds?table(['本次引用','内容如何被使用'],[['输入与参考',esc(ds.name)+' / '+esc(ref?.name||'按评分方式检查')],['执行能力',esc(selectedName('executor_version_id'))+'；'+esc(selectedName('adapter_version_id'))],['评分实现',esc(selectedName('scorer_version_id'))],['通过标准',b.gate_version_id?esc(selectedName('gate_version_id')):'未设置通过标准：保留指标值，不输出整体通过结论']]):''}`;
}
function reportCards(reports){return reports.map(r=>`<div class="report-card"><h4>评测报告</h4><p>总体结论：${verdict(r.overall_status||r.judgment)}${r.review_pending?'；待完成人工复核':''}；运行 ${r.completed} / ${r.total}；报告模板：${esc(C.entry(state,r.report_template_version_id)?.name||'默认')}</p>${r.reasons?.length?'<p>'+r.reasons.map(esc).join('；')+'</p>':''}${table(['指标','值／单位','有效样本','分子／分母','缺失'],(r.metrics||[]).map(m=>[esc(m.name),m.value===null?'暂不能判定':planMetricValue(m),String(m.valid_count??'未记录'),m.numerator===null?'不适用':String(m.numerator)+' / '+String(m.denominator),String(m.missing)]))}${table(['报告章节'],(r.sections||[]).map(s=>[esc(s.title)]))}<details><summary>结果快照与引用</summary>${json(r)}</details></div>`).join('');}
function assetDetailView(a){const key=C.keyOf(a),usage=C.reverseReferences(state,a.version_id);return `<h4>${esc(a.name)} · v${a.version}</h4><p>${esc(C.definition(key)?.consumer||'')}<br>版本：v${a.version}；${a.availability==='RETIRED'?'已停用新引用':'可引用'}</p>${key==='dataset'?recordPreview(a.records.map(r=>({...r,expected:aiRefExpected(a,r)}))):key==='reference'?table(['序号','独立参考'],a.records.map((r,i)=>[i+1,humanValue(r.expected)])):table(['配置项','内容'],C.definition(key).fields.filter(f=>maintenance||!['implementation_ref','engine_binding','entrypoints','input_schema','output_schema','request_schema','response_schema','credential_profile_ref','contract_test_ref'].includes(f.key)).map(f=>[esc(f.label),humanValue(C.specOf(a)[f.key])]))}<h4>被哪些资产和任务引用</h4>${table(['类型','引用方'],[...usage.assets.map(x=>['资产',esc(x.name)+' · v'+x.version]),...usage.tasks.map(x=>['任务',esc(x.name)])])}`;}

function fieldAt(path){const a=String(path).split('.').map(Number);let fs=d.definition.fields;for(const i of a.slice(0,-1))fs=fs[i].children;return {fs,index:a.at(-1),field:fs[a.at(-1)]};}
function valueAt(path){return path.split('.').reduce((o,k)=>o?.[k],page==='catalog-editor'?{spec:catalogDraft.spec}:values);}
function fieldByValuePath(path){if(page==='catalog-editor')path=path.replace(/^spec\./,'');let fs=page==='catalog-editor'?C.fieldsFor(state,catalogDraft):d.definition.fields,f;for(const p of path.split('.')){if(/^\d+$/.test(p))continue;f=fs.find(x=>x.key===p);fs=f.children;}return f;}
function finishCaseProgram(asset){if(catalogReturn?.kind!=='case-program'||!asset||catalogReturn.draft_id!==asset.id)return false;const back=state.caseConfigReturn||{};const ref=asset.spec?.implementation_ref||('user://'+asset.id+'/executor@1');state.implementations||=[];const row={name:asset.name||'自动化程序',kind:'executor',ref,version:String(asset.version||'1'),object_key:back.objectKey||'office'};const at=state.implementations.findIndex(x=>x.ref===ref);if(at<0)state.implementations.push(row);else state.implementations[at]={...state.implementations[at],...row};const w=W.state(state);Object.assign(w,{workspace:'edit',started:true,tab:back.tab||'code',step:back.step||0,autoStep:back.autoStep||0,program:ref,objectKey:back.objectKey||w.objectKey||'office',setId:back.setId||w.setId,setLocked:!!back.setLocked,setMode:back.setMode||w.setMode,setName:back.setName||w.setName,inlineError:''});page='case-workbench';maintenance=false;catalogDraft=null;catalogReturn=null;state.caseConfigReturn=null;notice='已带回「'+row.name+'」。可以继续发现用例。';return true;}
const actions={
 'manual-assets':()=>{sync();if(!task.name?.trim()||!task.goal?.trim()||!task.connection_id)throw Error('填写需求名称、目标并选择对象版本');taskStep=1;render();},
 'toggle-maintenance':()=>{sync();maintenance=!maintenance;notice=maintenance?'技术配置用于接入维护与排障；日常评测复用已验证配置。':'';render();},
 'show-spec':()=>{document.body?.classList.remove('product-mode');document.getElementById('overview')?.scrollIntoView();},
 'quick-data':()=>{newDraft('blank');notice='①识别或定义字段 → ②批量导入与映射 → ③保存预览。可先粘贴一行源数据识别字段。';render();},
 'link-current-case':()=>{sync();W.openDraft(state,catalogDraft);page='case-workbench';catalogDraft=null;persist();render();},
 'quick-case':()=>{notice='';if(W?.state(state))W.state(state).workspace='home';sync();catalogDraft=null;page='case-workbench';if(typeof CaseUX!=='undefined')CaseWorkbench.state(state).workspace='home';render();},
 'save-task-flow':()=>{sync();const flow=C.simpleFlow(C.entry(state,task.asset_bindings.pipeline_version_id)?.spec,task.flow_overrides||{}),issues=C.flowErrors(flow);if(issues.length)throw Error(issues.join('；'));const name=task.name;catalogNew('pipeline');catalogDraft.name=name+' · 评测流程模板';catalogDraft.source='来源评测任务：'+task.id;catalogDraft.spec=flow;notice='已生成模板草稿；检查发布后可复用，原模板保持不变';render();},
 'asset-group':b=>{const group=C.groups.find(g=>g.key===b.dataset.group);if(!group||group.key==='settings')throw Error('请选择资产分类');browseAssetType(assetTypeKeys(group)[0]);focusAssetControl(`[data-act="asset-group"][data-group="${group.key}"]`);},
 'asset-type':b=>{const kind=b.dataset.kind;if(!C.definitions.some(d=>d.key===kind))throw Error('请选择资产类型');browseAssetType(kind);focusAssetControl('#asset-tab-'+kind);},
 'open-records':b=>{task=state.tasks.find(t=>t.id===b.dataset.id);page='task';taskStep=5;render();},
 'catalog-instantiate':b=>{const template=C.entry(state,b.dataset.id);catalogNew('case');catalogDraft.name=template.name+' · 用例';catalogDraft.source='由模板 '+template.name+' v'+template.version+' 生成';catalogDraft.spec.execution_mode='platform';catalogDraft.spec.scenario_version_id=template.version_id;catalogDraft.spec.objective=template.spec.objective;catalogDraft.spec.preconditions=template.spec.preconditions||[];catalogDraft.spec.steps=(template.spec.sequence_template||[]).map(x=>({step_id:x.step_id,action:x.action,input_path:x.input_path||'',timeout_ms:x.timeout_ms||10000}));catalogDraft.spec.forbidden_effects=template.spec.risk_constraints||[];notice='已带入模板步骤和约束，请补本例参数、样本与指标';render();},
 'catalog-step':b=>{sync();catalogStep=+b.dataset.step;render();},
 'catalog-save-draft':()=>{sync();const i=state.catalog_drafts.findIndex(x=>x.id===catalogDraft.id);if(i<0)state.catalog_drafts.push(M.copy(catalogDraft));else state.catalog_drafts[i]=M.copy(catalogDraft);if(finishCaseProgram(catalogDraft)){persist();render();return;}assetKind=catalogDraft.catalog_key;page=catalogReturn?'task':'assets';if(catalogReturn){task=state.tasks.find(x=>x.id===catalogReturn.task_id);taskStep=1;catalogReturn=null;}notice='已保存配置草稿；发布后可在任务中选用';persist();render();},
 'catalog-resume':b=>{if(!maintenance&&state.catalog_drafts.find(x=>x.id===b.dataset.id)?.catalog_key==='case'&&typeof CaseUX!=='undefined')return openBusinessCase(b.dataset.id);catalogDraft=M.copy(state.catalog_drafts.find(x=>x.id===b.dataset.id));catalogStep=0;page='catalog-editor';render();},
 'catalog-revise':b=>{if(!maintenance&&C.keyOf(C.entry(state,b.dataset.id))==='case'&&typeof CaseUX!=='undefined')return openBusinessCase(b.dataset.id);catalogDraft=C.revise(C.entry(state,b.dataset.id));catalogStep=0;page='catalog-editor';render();},
 'catalog-clone':b=>{catalogDraft=C.revise(C.entry(state,b.dataset.id),true);catalogStep=0;page='catalog-editor';render();},
 'catalog-example':()=>{catalogDraft=CS.example(state,catalogDraft.catalog_key);catalogStep=0;notice='已载入可修改的合成配置示例';render();},
 'catalog-check':()=>{sync();const issues=C.check(state,catalogDraft);notice=issues.length?'还有 '+issues.length+' 项需要补齐':'本地结构、映射与依赖检查通过';persist();render();},
 'catalog-publish':()=>{sync();const saved=catalogDraft;const version=C.publish(state,catalogDraft);saved.version=version.version;state.catalog_drafts=state.catalog_drafts.filter(x=>x.id!==saved.id);if(finishCaseProgram(saved)){catalogDraft=null;persist();render();return;}assetKind=saved.catalog_key;catalogDraft=null;page=C.groupOf(assetKind).key==='settings'?'settings':'assets';if(catalogReturn){task=state.tasks.find(t=>t.id===catalogReturn.task_id);task.asset_bindings[catalogReturn.field]=version.version_id;task.trial=null;catalogReturn=null;page='task';taskStep=1;}notice='已发布独立资产版本；已有任务继续引用原版本';persist();render();},
 'catalog-template':()=>{sync();download((kinds[catalogDraft.catalog_key]||'资产')+'配置模板.json',{asset_type:catalogDraft.catalog_key,name:catalogDraft.name,owner:catalogDraft.owner,source:catalogDraft.source,purpose:catalogDraft.purpose,description:catalogDraft.description,tags:catalogDraft.tags,visibility:catalogDraft.visibility,spec:catalogDraft.spec});},
 'catalog-detect-import':()=>{sync();catalogDraft.import_source=$('catalog-import-source').value;const rows=M.parseSource(catalogDraft.import_source);catalogDraft.import_signature=catalogDraft.import_source;catalogDraft.import_mapping=Object.fromEntries(catalogImportFields().map(f=>{const key=f.key.replace(/^@/,'');return [f.key,M.get(rows[0],'spec.'+key)!==undefined?'spec.'+key:key in rows[0]?key:f.label in rows[0]?f.label:''];}));render();},
 'catalog-commit-import':()=>{sync();catalogDraft.import_source=$('catalog-import-source').value;if(catalogDraft.import_signature!==catalogDraft.import_source)throw Error('来源配置已变化，请重新识别字段对应');const rows=M.parseSource(catalogDraft.import_source),created=[];for(const [i,row]of rows.entries()){if(row.asset_type&&row.asset_type!==catalogDraft.catalog_key)throw Error('第'+(i+1)+'条资产类型与当前选择不一致');const next=C.create(catalogDraft.catalog_key);next.name=row.name||catalogDraft.name+' · '+(i+1);next.owner=row.owner||catalogDraft.owner;next.source=row.source||catalogDraft.source;next.purpose=row.purpose||catalogDraft.purpose;for(const key of ['name','owner','source','purpose','description','tags','visibility']){const source=catalogDraft.import_mapping['@'+key];if(source){const value=M.get(row,source);if(value!==undefined)next[key]=value;}}for(const f of C.definition(next.catalog_key).fields){const path=catalogDraft.import_mapping[f.key];if(path){const value=M.get(row,path);if(value!==undefined)next.spec[f.key]=M.copy(value);}}next.import_issues=C.validate(state,next);created.push(next);}state.catalog_drafts.push(...created);assetKind=catalogDraft.catalog_key;page='assets';notice='生成 '+created.length+' 个配置草稿，'+created.filter(x=>!x.import_issues.length).length+' 个结构检查通过；进入草稿补齐、确认并发布';persist();render();},
 'catalog-add-map':b=>{sync();valueAt(b.dataset.path).push(M.R('','new_field','text',{required:false}));render();},
 'catalog-remove-map':b=>{sync();valueAt(b.dataset.path).splice(+b.dataset.index,1);render();},
 'catalog-preview-map':b=>{sync();const f=C.fieldsFor(state,catalogDraft).find(x=>'spec.'+x.key===b.dataset.path),rules=valueAt(b.dataset.path),result=M.mapRows(rules,catalogContext(),state.files,f.roots);$('map-preview-'+b.dataset.path.replaceAll('.','-')).innerHTML=humanValue(result);},
 'catalog-availability':b=>{const a=C.entry(state,b.dataset.id);a.availability=a.availability==='RETIRED'?'ACTIVE':'RETIRED';notice=a.availability==='RETIRED'?'已停用新引用；历史版本与任务快照保留':'已恢复新引用';persist();render();},
 'catalog-supplement':b=>{if(task.frozen)throw Error('请先建立任务新修订');sync();catalogReturn={task_id:task.id,field:b.dataset.binding};catalogNew(b.dataset.key);},
 new:b=>{if(!maintenance&&assetKind==='case'&&typeof CaseUX!=='undefined'){page='case-workbench';catalogDraft=null;CaseUX.action(state,'start-new');persist();render();return;}return b.dataset.key==='blank'&&assetKind!=='dataset'?catalogNew(assetKind):newDraft(b.dataset.key);},resume:()=>{values=d.formValues||{};sourceText=d.sourceText||'';page='editor';render();},back:()=>{sync();persist();page=returnTask?'task':'assets';if(returnTask){task=state.tasks.find(x=>x.id===returnTask);taskStep=1;returnTask=null;}notice='已保存草稿';render();},nav:b=>{sync();page=b.dataset.page;if(page==='settings')assetKind='tag_dictionary';else if(page==='assets'&&C.groupOf(assetKind).key==='settings')assetKind='dataset';render();},
 'editor-step':b=>{sync();editStep=+b.dataset.step;render();},mode:b=>{sync();mode=b.dataset.mode;preview=null;render();},
 'add-field':b=>{sync();const fs=b.dataset.parent!==undefined?(fieldAt(b.dataset.parent).field.children||=[]):d.definition.fields;fs.push(M.F('field_'+(fs.length+1),'新字段','text','input',{required:false}));render();},
 'remove-field':b=>{sync();const a=fieldAt(b.dataset.index);a.fs.splice(a.index,1);render();},
 'apply-fields':()=>{sync();M.validateFields(d.definition.fields);const migrated=d.records.map(r=>{const raw={...M.recordValues(d.definition.fields,r),...M.recordValues(d.applied_fields||d.definition.fields,r)};return M.ingest(d.definition,raw,M.defaultImport(d.definition.fields),state.files,r);});d.records=migrated;d.applied_fields=M.copy(d.definition.fields);d.definition.version++;d.mapping=M.defaultImport(d.definition.fields);preview=null;persist();notice='定义已应用。单条表单与导入模板共用这些字段。';editStep=1;render();},
 'infer-fields':()=>{if(d.records.length)throw Error('已有记录请先新建草稿');const rows=M.parseSource($('infer-source').value);d.definition.fields=M.infer(rows[0]);d.mapping=M.defaultImport(d.definition.fields);values=rows[0];sourceText=JSON.stringify(rows,null,2);preview=null;notice='已识别字段；请指定参考、来源编号和分组用途。';persist();render();},
 'add-item':b=>{sync();const f=fieldByValuePath(b.dataset.path);let a=valueAt(b.dataset.path);if(!a){let p=b.dataset.path.split('.'),o=page==='catalog-editor'?{spec:catalogDraft.spec}:values;for(const k of p.slice(0,-1))o=o[k]||(o[k]={});a=o[p.at(-1)]=[];}a.push(!f.item_type||f.item_type==='object'?Object.fromEntries((f.children||[]).map(c=>[c.key,c.type==='array'?[]:c.type==='object'?{}:''])):'');render();},
 'remove-item':b=>{sync();valueAt(b.dataset.path).splice(+b.dataset.index,1);render();},
 'new-record':()=>{sync();d.editing_id=null;d.pending_record=null;d.single_touched=false;values={};d.saved_form_signature=JSON.stringify(values);preview=null;render();},
 'preview-single':()=>{sync();const old=d.records.find(x=>x.sample_id===d.editing_id)||d.pending_record;preview=[M.ingest(d.definition,values,M.defaultImport(d.definition.fields),state.files,old)];const r=preview[0];d.pending_record={sample_id:r.sample_id,reference_id:r.reference_id,source_namespace:r.source_namespace};render();},
 'save-single':()=>{sync();const old=d.records.find(x=>x.sample_id===d.editing_id);const r=M.ingest(d.definition,values,M.defaultImport(d.definition.fields),state.files,old||d.pending_record);if(r.source_sample_id&&d.records.some(x=>x.sample_id!==r.sample_id&&(x.source_namespace||'default')===r.source_namespace&&x.source_sample_id===r.source_sample_id))throw Error('来源编号重复；请打开原记录编辑');if(old)d.records[d.records.indexOf(old)]=r;else d.records.push(r);d.editing_id=r.sample_id;d.pending_record=null;d.saved_form_signature=JSON.stringify(values);d.single_touched=false;preview=[r];notice='已保存。系统生成样本编号，参考按同一编号关联。';persist();render();},
 'edit-record':b=>{const r=d.records[+b.dataset.index];values={};for(const f of d.definition.fields)values[f.key]=f.role==='source'?r.source_sample_id:f.role==='group'?r.group_key:r[{input:'inputs',reference:'expected',metadata:'metadata'}[f.role]][f.key];d.editing_id=r.sample_id;d.pending_record=null;d.saved_form_signature=JSON.stringify(values);editStep=1;mode='single';render();},
 'detect-source':()=>{sync();const paths=safeSourcePaths();d.mapping.forEach(r=>{if(!paths.includes(r.source)){const f=d.definition.fields.find(x=>x.key===r.target);r.source=paths.find(p=>p===r.target||p===f?.label)||'';}const v=M.get(sourceRows()[0],r.source);if(['array','object'].includes(r.type)&&typeof v==='string')r.transform='json';});preview=null;persist();render();},
 'preview-batch':()=>{sync();const checked=M.inspectBatch(d.definition,sourceRows(),d.mapping,state.files,d.records);preview=checked.records;d.import_errors=checked.errors;d.import_received=checked.total;d.preview_signature=JSON.stringify([sourceText,d.mapping,d.definition]);render();},
 'commit-batch':()=>{sync();if(!preview||d.preview_signature!==JSON.stringify([sourceText,d.mapping,d.definition]))throw Error('内容或映射已变化，请重新预览');const signature=C.hash(JSON.stringify([sourceText,d.mapping,d.definition]));const prior=d.import_receipts?.find(r=>r.signature===signature);if(prior){notice='本批次已导入，返回原回执 '+prior.id;preview=null;editStep=2;persist();render();return;}const checked=M.inspectBatch(d.definition,sourceRows(),d.mapping,state.files,d.records);if(checked.records.length!==preview.length)throw Error('已保存数据发生变化，请重新预览');if(!preview.length)throw Error('没有可导入的有效行，请修复错误行');const receipt={id:M.uid('import'),signature,received:checked.total,accepted:preview.length,isolated:checked.errors.length,errors:M.copy(checked.errors),sample_ids:preview.map(r=>r.sample_id)};d.import_receipts||=[];d.import_receipts.push(receipt);d.records.push(...M.copy(preview));preview=null;notice='已保存 '+receipt.accepted+' 条候选；隔离 '+receipt.isolated+' 条错误行。原始行号和原因已保留。';editStep=2;persist();render();},
 'save-profile':()=>{sync();M.ingestBatch(d.definition,sourceRows(),d.mapping,state.files);state.importProfiles.push({id:M.uid('mapping'),name:d.name+' 导入方案',fields:M.copy(d.definition.fields),rules:M.copy(d.mapping)});persist();notice='导入方案已保存，后续选择即可复用。';render();},
 'download-template':()=>{sync();const raw={};for(const f of d.definition.fields)raw[f.key]=values[f.key]??'';download('数据导入模板.csv',M.csvWrite(d.definition.fields.map(f=>f.key),[raw]));},
 publish:()=>{sync();if(d.applied_fields&&JSON.stringify(d.applied_fields)!==JSON.stringify(d.definition.fields))throw Error('字段定义有未应用修改，请回①应用字段定义');if(!d.source?.trim()){editStep=0;render();throw Error('来源与依据：发布前请补充材料来源');}if((mode==='single'||d.single_touched)&&Object.keys(values).length&&JSON.stringify(values)!==d.saved_form_signature)throw Error('当前样本有未保存修改，请回②保存');if(mode==='single'&&editStep===1)throw Error('请先保存数据，再到③发布');const technical=$('dataset-technical')?.value,business=$('dataset-business')?.value;if(technical!=='demo-evaluator'||business!=='demo-business'){
 (state.confirmation_denials||=[]).push({action:'asset.publish',reason:'R14_CONFIRMATION_ROLE',at:new Date().toISOString()});
 persist();throw Error('确认身份不合规或为被测方；已拒绝并记录。');
}const v=M.publish(state,d);v.reviews=[{role:'technical',principal:technical,content_hash:v.content_hash},{role:'business',principal:business,content_hash:v.content_hash}];d=null;page=returnTask?'task':'assets';if(returnTask){task=state.tasks.find(x=>x.id===returnTask);task.dataset_id=v.version_id;task.asset_bindings||={};task.asset_bindings.reference_version_id=v.reference_version_id;returnTask=null;taskStep=1;}notice='已发布数据集 v'+v.version+(v.reference_version_id?' 与关联参考版本。':'；本次未创建参考资产。');persist();render();},
 'revise-data':b=>{const a=state.assets.find(x=>x.version_id===b.dataset.id),ref=state.assets.find(x=>x.version_id===a.reference_version_id);d=M.copy(a);d.reference_id=ref.id;d.applied_fields=M.copy(d.definition.fields);d.records.forEach(r=>{const rr=M.referenceFor(ref,r.sample_id);r.expected=M.copy(rr.expected);r.reference_id=rr.reference_id;});values={};sourceText='';editStep=2;page='editor';persist();render();},
 'asset-detail':b=>{$('asset-detail').innerHTML=assetDetailView(C.entry(state,b.dataset.id));},
 'edit-connection':b=>{activeConnection=M.copy(state.connections.find(x=>x.version_id===b.dataset.id));render();},
 'clone-connection':b=>{activeConnection=M.copy(state.connections.find(x=>x.version_id===b.dataset.id));activeConnection.id=M.uid('connection');activeConnection.version=0;activeConnection.name+=' · 副本';render();},
 'back-connections':()=>{activeConnection=null;render();},
 'toggle-each':b=>{sync();const r=mappingRule(b.dataset.area,b.dataset.index);if(r.each)delete r.each;else {const fs=b.dataset.area==='import'?d.definition.fields:activeConnection.ports;const f=fs.find(x=>x.key===r.target);if(f?.type==='array'&&f.item_type&&f.item_type!=='object')throw Error('基础值列表请整组映射；逐项字段对应用于字段组列表');r.each=(f?.children||[M.F('value','值')]).map(f=>M.R(f.key,f.key,f.type,{required:f.required}));}preview=null;persist();render();},'add-item-map':b=>{mappingRule(b.dataset.area,b.dataset.index).each.push(M.R('','new_field','text',{required:false}));preview=null;render();},
 'add-mapping':b=>{activeConnection[b.dataset.area].push(M.R('','new_field','text',{required:false}));render();},'add-rule':()=>{activeConnection.rules.push({label:'新指标',actual:'new_field',expected:'new_reference',op:'eq'});render();},
 'apply-ports':()=>{const fs=JSON.parse($('ports-json').value);M.validateFields(fs);activeConnection.ports=fs;activeConnection.invocation=fs.map(f=>activeConnection.invocation.find(r=>r.target===f.key)||M.R('',f.key,f.type,{required:f.required}));render();},
 'apply-returned':()=>{activeConnection.returned=JSON.parse($('returned-json').value);render();},
 'preview-connection':()=>{activeConnection.name=$('connection-name').value.trim();activeConnection.object_version=$('object-version').value.trim();activeConnection.returned=JSON.parse($('returned-json').value);const id=activeConnection.preview_dataset||activeConnection.demo_dataset_id,ds=C.entry(state,id),temp={...state,connections:[activeConnection]},t={connection_id:activeConnection.version_id,dataset_id:id,asset_bindings:C.defaultBindings(activeConnection,ds)};const {c,ref,errors}=C.resolve(temp,t);if(errors.length)throw Error(errors.join('\n'));const result=M.pipeline(c,ds.records[0],M.referenceFor(ref,ds.records[0].sample_id).expected,activeConnection.returned,state.files);$('connection-preview').innerHTML=humanValue(result);},
 'save-connection':()=>{actions['preview-connection']();activeConnection.name=$('connection-name').value.trim();activeConnection.object_version=$('object-version').value.trim();if(!activeConnection.name||!activeConnection.object_version)throw Error('补齐配置名称与对象版本');activeConnection.version=(Math.max(0,...state.connections.filter(x=>x.id===activeConnection.id).map(x=>x.version)))+1;activeConnection.version_id=activeConnection.id+'@'+activeConnection.version;state.connections.push(M.copy(activeConnection));activeConnection=null;notice='已保存新版本；旧任务继续使用旧映射。';persist();render();},
 'new-task':b=>newTask(b.dataset.id),'open-task':b=>{task=state.tasks.find(x=>x.id===b.dataset.id);taskStep=0;recordIndex=0;page='task';render();},'back-tasks':()=>{sync();page='tasks';render();},'task-step':b=>{sync();const step=+b.dataset.step;if(!taskReach(step))throw Error(step===3?'请先完成试评。更换版本后需重新试评。':'请先完成前置步骤');taskStep=step;render();},
 'new-related':()=>{if(task.frozen)throw Error('请先在④建立新修订');sync();returnTask=task.id;newDraft('blank');},
 'preview-task':()=>{const {ds,ref,c}=refs(task);const e=M.precheck(ds,ref,c,state.files);if(e.length)throw Error(e.join('\n'));$('task-preview').innerHTML=humanValue(M.pipeline(c,ds.records[0],M.referenceFor(ref,ds.records[0].sample_id).expected,c.returned,state.files));},
 trial:()=>{sync();const {ds,ref,c}=refs(task);const e=M.precheck(ds,ref,c,state.files);if(e.length)throw Error(e.join('\n'));validateCaseSets(task);taskGate.record(task,M.pipeline(c,ds.records[0],M.referenceFor(ref,ds.records[0].sample_id).expected,c.returned,state.files));persist();render();},
 'approve-business':()=>{sync();taskGate.confirm(task,'business',shell.role);persist();render();},
 'approve-technical':()=>{sync();taskGate.confirm(task,'technical',shell.role);persist();render();},
 freeze:()=>{if(task.frozen)throw Error('当前方案已冻结；调整时先建立新修订');sync();taskGate.requireBoth(task,shell.role);task.frozen=C.freeze(state,task);task.frozen.task_confirmation=M.copy(task.checkpoint);(task.plans||=[]).push(M.copy(task.frozen));recordIndex=0;persist();render();},
 unfreeze:()=>{task.frozen=null;taskGate.invalidate(task,'建立新修订');task.trial=null;taskStep=0;persist();render();},
 'plan-preview':()=>{const p=task.frozen;$('plan-preview').innerHTML=caseManifestView(task)+table(['本次使用','版本'],p.asset_versions.map(a=>[esc(a.name||kinds[C.keyOf(a)]),'v'+a.version]))+`<details class="technical-only"><summary>运行技术记录（只读）</summary>${humanValue(p.engine_binding)}</details>`+json({plan_id:p.id,asset_bindings:p.asset_bindings,asset_versions:p.asset_versions.map(a=>({version_id:a.version_id,content_hash:a.content_hash,kind:a.kind})),execution_plan:p.execution_plan,scoring_plan:p.scoring_plan,report_plan:p.report_plan});},
 'engine-preview':()=>{$('engine-preview').innerHTML=json(M.enginePackage(task.frozen));},'engine-download':()=>download('执行交付.json',M.enginePackage(task.frozen)),
 run:()=>{const p=task.frozen;if(!p)throw Error('先冻结方案');const sample=p.dataset.records[recordIndex];if(!sample)throw Error('请选择有效样本');const expected=M.referenceFor(p.reference,sample.sample_id).expected,raw=JSON.parse($('actual-json').value);const pipe=M.pipeline(p.connection,sample,expected,raw,p.files);task.runs.push({id:M.uid('run'),attempt_id:M.uid('attempt'),plan_id:p.id,sample_id:sample.sample_id,execution_status:'demo_completed',raw,...pipe});persist();notice='已记录运行：'+runVerdict(pipe.result);render();},
 review:()=>{const id=$('review-run').value,note=$('review-note').value.trim();if(!id||!note)throw Error('选择运行并填写复核依据');task.reviews.push({id:M.uid('review'),run_id:id,principal:$('review-principal').value,kind:$('review-principal').value==='demo-arbiter'?'arbitration':'review',decision:$('review-choice').value,note});persist();notice='复核已保存；原评分保留。';render();},
 report:()=>{const p=task.frozen;if(!p)throw Error('先冻结方案');const selected=p.dataset.records.map(s=>task.runs.filter(r=>r.plan_id===p.id&&r.sample_id===s.sample_id).at(-1));const pending=selected.some(r=>!r||r.result.judgment==='UNKNOWN'||task.reviews.filter(x=>x.run_id===r.id).at(-1)?.decision==='disagree'||task.reviews.filter(x=>x.run_id===r.id).at(-1)?.decision==='unknown');const evaluated=C.aggregate(p,selected,task.reviews);task.reports.push({id:M.uid('report'),plan_id:p.id,asset_bindings:p.asset_bindings,scope:p.suite_scope||{scope:'task'},report_template_version_id:p.report_plan?.template_version_id,sections:p.report_plan?.sections,overall_status:evaluated.overall_status,reasons:evaluated.reasons,metrics:evaluated.scores,known_failure:evaluated.known_failure,review_pending:evaluated.review_pending,total:selected.length,completed:selected.filter(Boolean).length,run_ids:selected.filter(Boolean).map(r=>r.id),review_ids:task.reviews.filter(x=>selected.some(r=>r?.id===x.run_id)).map(x=>x.id),judgment:evaluated.judgment});persist();render();},
 'keep-config':()=>{delete task.suiteError;persist();render();},
 'suite-unit':b=>{if(task.frozen)throw Error('先建立新修订');C.useSuite(state,task,task.suite_version_id,b.dataset.id);persist();render();},
 'business-accept':()=>{const r=task.reports.at(-1),note=$('acceptance-note').value.trim(),scope=$('acceptance-scope').value.trim(),condition=$('acceptance-condition').value.trim(),decision=$('acceptance-decision').value;if(!r)throw Error('先选择报告快照');if(!note||!scope)throw Error('填写业务验收范围和意见');if(decision==='CONDITIONAL'&&!condition)throw Error('填写附条件接受的条件');task.acceptance={id:M.uid('acceptance'),report_id:r.id,plan_id:r.plan_id,principal:'demo-business',decision,scope,condition,note,quality_conclusion:r.overall_status,created_at:new Date().toISOString()};(task.acceptances||=[]).push(M.copy(task.acceptance));persist();render();},
 'export-legacy':()=>download('R6.1旧版原始记录.json',legacyText),'export-draft':()=>download('资产草稿.json',d),'export-task':()=>download('评测任务.json',task),'export-all':()=>{sync();download('评测资产与映射配置.json',state);},reset:()=>{if(!window.confirm('重置演示记录？可先导出全部内容。'))return;state=CS.install(S.initial());d=null;task=null;activeConnection=null;page='assets';persist();render();}
};
$('p01').addEventListener('keydown',e=>{
 const tab=e.target.closest('[role="tab"][data-act="asset-type"]');
 if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();
 const tabs=[...tab.parentElement.querySelectorAll('[role="tab"]')],index=tabs.indexOf(tab);
 const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
 actions['asset-type'](tabs[next]);
});
$('p01').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;try{if(b.dataset.act==='l6-open'){OfficeGeneration.init(state);page='office-generation';persist();render();}else if(b.dataset.act.startsWith('l6-')){const result=OfficeGeneration.action(state,b);if(result==='back'){page='case-workbench';}persist();render();}else if(W&&b.dataset.act.startsWith('ci-')){const route=W.action(state,b.dataset.act.slice(3),b);if(route==='config-executor'){const back=state.caseConfigReturn||{};maintenance=true;catalogDraft=C.create('executor');catalogStep=0;const label={office:'Office',rag:'北汽知行',pet:'车载'}[back.objectKey]||'当前对象';const ref='user://'+catalogDraft.id+'/executor@1';catalogDraft.name=label+' 自动化程序';catalogDraft.owner='demo-developer';catalogDraft.source='从用例集补登记的自动化程序';catalogDraft.spec.implementation_ref=ref;state.implementations||=[];if(!state.implementations.some(x=>x.ref===ref))state.implementations.push({name:catalogDraft.name,kind:'executor',ref,version:'1',object_key:back.objectKey||'office'});catalogReturn={kind:'case-program',draft_id:catalogDraft.id};page='catalog-editor';}if(route==='back'){page='assets';assetKind='case';}if(route==='data')newDraft('blank');if(route==='publish'){const id=W.state(state).cases.find(c=>c.draft_id)?.draft_id;catalogDraft=M.copy(state.catalog_drafts.find(d=>d.id===id));catalogStep=1;page='catalog-editor';}persist();render();}else actions[b.dataset.act]?.(b);}catch(err){
 if(page==='case-workbench'&&W.state(state).workspace==='set'){
   showIssue(b,err.message);
 }else if(page==='case-workbench'){W.state(state).inlineError=err.message;render();}else tell(err.message);}});
$('p01').addEventListener('change',async e=>{const el=e.target;try{if(page==='office-generation'&&OfficeGeneration.change(state,el)){persist();render();return;}if(W&&page==='case-workbench'&&await W.change(state,el)){persist();if(el.closest?.('.ux-batch')||(!el.dataset.ciEdit&&!el.dataset.ciStep&&!el.dataset.ciRequirement))render();return;}
 if(el.dataset.caseElement&&page==='catalog-editor'){sync();const list=catalogDraft.spec.case_elements||[],k=el.dataset.caseElement;catalogDraft.spec.case_elements=el.checked?[...new Set([...list,k])]:list.filter(x=>x!==k);persist();render();return;}
 if(el.dataset.catalogMap){sync();const rules=valueAt(el.dataset.catalogMap);rules[+el.dataset.row][el.dataset.prop]=el.dataset.prop==='required'?el.value==='true':el.value;render();}
 if(el.dataset.configImport){catalogDraft.import_mapping[el.dataset.configImport]=el.value;}
 if(el.dataset.selectMetric&&!task.frozen){task.asset_bindings.metric_versions||=[];const id=el.dataset.selectMetric;if(el.checked&&!task.asset_bindings.metric_versions.includes(id))task.asset_bindings.metric_versions.push(id);if(!el.checked)task.asset_bindings.metric_versions=task.asset_bindings.metric_versions.filter(x=>x!==id);task.trial=null;persist();}
 if(page==='task'&&!task.frozen&&el.id.startsWith('binding-')&&el.id!=='binding-case_set_version_id'){sync();render();}
 if(el.id==='task-suite'&&el.value){if(task.frozen)throw Error('冻结方案不可修改');try{C.useSuite(state,task,el.value);}catch(error){task.suiteError=error.message;persist();render();return;}const ds=C.entry(state,task.dataset_id);const c=state.connections.find(x=>x.starter===ds?.starter);if(c)task.connection_id=c.version_id;persist();render();}
 if(el.id==='catalog-preview-context'){sync();render();}
 if(el.id==='catalog-config-upload'){catalogDraft.import_source=await el.files[0].text();render();}
 if(page==='catalog-editor'&&el.dataset.valuePath?.endsWith('dataset_version_id')){sync();if(el.dataset.valuePath==='spec.dataset_version_id'){const ds=C.entry(state,catalogDraft.spec.dataset_version_id);catalogDraft.spec.records=(ds?.records||[]).map(r=>({sample_id:r.sample_id,expected:{}}));}else{const row=valueAt(el.dataset.valuePath.split('.').slice(0,-1).join('.'));row.sample_id='';}render();}
 if(page==='task'&&['task-data','task-connection'].includes(el.id)){sync();render();}
 if(el.dataset.fieldIndex!==undefined){const f=fieldAt(el.dataset.fieldIndex).field;f[el.dataset.prop]=el.dataset.prop==='required'?el.value==='true':el.value;if(['type','item_type'].includes(el.dataset.prop)){if((f.type==='object'||(f.type==='array'&&(!f.item_type||f.item_type==='object')))&&!f.children)f.children=[M.F('value','值')];render();}preview=null;persist();}
 if(el.dataset.map){sync();const rule=mappingRule(el.dataset.map,el.dataset.row);rule[el.dataset.prop]=el.value;preview=null;persist();render();}
 if(['connection-name','object-version'].includes(el.id)){activeConnection[el.id==='connection-name'?'name':'object_version']=el.value;}
 if(el.dataset.rule!==undefined){activeConnection.rules[+el.dataset.rule][el.dataset.prop]=el.dataset.prop==='tolerance'?Number(el.value):el.value;}
 if(el.id==='pipeline-review'||el.id==='task-flow-review'){sync();render();}
 if(el.id==='binding-pipeline_version_id'){sync();task.flow_overrides={};render();}
 if(el.id==='source-upload'){sourceText=await el.files[0].text();preview=null;d.sourceText=sourceText;render();}
 if(el.id==='file-upload'){sync();for(const f of el.files)state.files.push({id:M.uid('file'),name:f.name,size:f.size,type:f.type,version:1,demo:false});persist();render();}
 if(el.id==='import-profile'&&el.value){const p=state.importProfiles.find(x=>x.id===el.value);if(JSON.stringify(p.fields)!==JSON.stringify(d.definition.fields))throw Error('方案的字段定义不同，请复制对应定义后复用');d.mapping=M.copy(p.rules);preview=null;render();}
 if(el.id==='connection-dataset'){activeConnection.preview_dataset=el.value;render();}
 if(el.id==='run-index'){recordIndex=+el.value;render();}
 if(el.id==='task-engine'){sync();render();}
 }catch(err){if(page==='case-workbench'){W.state(state).inlineError=err.message;render();}else tell(err.message);}});
$('p01').addEventListener('input',e=>{if(page==='task'&&!task.frozen&&['task-goal','task-name'].includes(e.target.id)){sync();return;}if(page==='case-workbench'&&e.target.id==='ux-f-name'){const w=W.state(state);w.listFilter||={};w.listFilter.name=e.target.value;persist();render();return;}if(page==='case-workbench'&&typeof CaseUX!=='undefined'){CaseUX.input(W.state(state),e.target);persist();}if(e.target.id==='import-source'){sourceText=e.target.value;preview=null;}});
// ===== R12：AI 辅助（原型内由本地规则模拟，不联网） =====
const AI=AIAssist,aiBtn=AI.B;
const AI_EDIT_STEPS=['① 字段与用途','② 录入或导入','③ 保存与发布'],AI_TASK_STEPS=['① 需求与对象','② 数据与评价方式','③ 检查与试评','④ 确认冻结','⑤ 运行与评分','⑥ 复核、报告与验收'],AI_CATALOG_STEPS=['① 内容与映射','② 依赖与检查','③ 确认与发布'];
const AI_DECISION={adopted:'已采纳',adopted_bulk:'批量采纳',edited:'修改后采纳',ignored:'已忽略',denied:'已拒绝',generated:'已生成，未采纳',confirmed:'已确认'};
function aiState(){return AI.init(state);}
function aiOn(){return aiState().enabled;}
function aiOpen(){return aiState().open;}
function aiLog(rec){return AI.log(state,rec);}
function aiNow(){return new Date().toISOString();}
function aiTime(t){return String(t||'').slice(11,16);}
function aiTop(){const a=aiState();return btn('✦ AI 助手'+(a.enabled?'':' · 已关闭'),'ai-toggle',`aria-expanded="${a.open}" aria-controls="ai-drawer"`,'ai-top'+(a.open?' selected':''));}

// ---- 助手侧栏 ----
function aiContext(){
 if(page==='case-workbench'){const w=W.state(state);if(w.workspace==='set')return {key:'case-set',label:'用例集 › '+((state.case_sets||[]).find(s=>s.id===w.setId)?.name||'成员')};if(w.workspace==='home'||!w.started)return {key:'case-home',label:'用例集 › 列表'};if(w.step===4)return {key:(['table','def','code'].includes(w.tab)&&w.completed==='content')?'case-batch-done':'case-done',label:(['table','def','code'].includes(w.tab)&&w.completed==='content')?'用例集 › 批量导入 › 写入完成':'用例 › 保存完成'};if(w.step===3)return {key:'case-auto-'+w.autoStep,label:'用例 › 关联自动化 › '+['选择程序','确认匹配','核对输入'][w.autoStep]};if(w.step===2)return {key:(['table','def','code'].includes(w.tab)&&!w.editExisting)?'case-batch':'case-review',label:(['table','def','code'].includes(w.tab)&&!w.editExisting)?'用例集 › 批量导入 › 核对处理':'用例 › 核对用例'};if(w.step===1)return {key:'case-map',label:'用例 › 导入表格 › 确认列对应'};return {key:'case-src-'+w.tab,label:'用例 › '+({new:'新建用例 › 填写内容',code:'从程序发现 › 选择程序',table:'导入表格 › 选择文件'}[w.tab]||'')};}
 if(page==='editor'&&d)return {key:'data-'+editStep,label:'数据集与参考 › '+AI_EDIT_STEPS[editStep]+' · '+(d.name||'未命名')};
 if(page==='task'&&task)return {key:'task-'+taskStep,label:'评测任务 › '+AI_TASK_STEPS[taskStep]+' · '+task.name};
 if(page==='plan')return planAiContext();
 if(page==='tasks')return {key:'tasks',label:'评测任务 › 列表'};
 if(page==='catalog-editor'&&catalogDraft)return {key:'catalog-'+catalogStep,label:(kinds[catalogDraft.catalog_key]||'资产')+' › '+AI_CATALOG_STEPS[catalogStep]};
 if(page==='connections')return {key:'connections',label:'Agent/模型广场'};
 if(page==='records')return {key:'records',label:'运行与证据'};
 return {key:'assets',label:'资产中心 › '+(kinds[assetKind]||'')};
}
const AI_NEXT={
 'case-home':'可以“批量导入”或打开用例集后“＋ 新建一条”。批量导入里再选表格、定义或自动化程序。只评测模型回答时不需要用例，直接准备数据集。',
 'case-src-new':'填写用例名称（必填）和已知的内容。也可以把一段需求文字贴到“AI 辅助”里，我按句拆成前置条件、步骤和预期，你核对后再保存。',
 'case-src-table':'选择文件，或粘贴含表头的表格，然后点“下一步：识别表格”。列名不标准也可以，下一步我会给出列对应建议。',
 'case-src-code':'选择这个对象已登记的自动化程序，点“查看发现结果”。结果进同一张核对表，入口已经带上。',
 'case-map':'核对每个用例字段取自哪一列。“用例名称”必须有对应列。没识别出的列我给了建议，采纳后进入核对处理。',
 'case-batch':'同一张表核对这一批。相同编号默认更新这条。标题空着不能写入；缺预期可以先写入。',
 'case-batch-done':'已写入选定的用例集。返回用例集看编号和标题，或继续改刚才这批。',
 'case-review':'逐条核对名称、步骤和预期。带“AI 起草”标记的内容要确认或修改。核对完点“保存 N 条用例”，之后可以关联自动化。',
 'case-auto-0':'选择自动化程序，点“查看匹配结果”。系统先按用例编号匹配。',
 'case-auto-1':'编号一致的可以一并确认。其余的逐条选择入口，或保留人工执行。有多个候选时我不会替你选。',
 'case-auto-2':'给每个自动化参数选择输入来源。参数只能取自本例的评测输入。我给的来源建议可以逐项采纳，然后点“检查并保存关联”。',
 'case-done':'用例已保存。需要自动执行就“继续关联自动化”；内容齐了可以“检查与发布”。',
 'data-0':'给每个字段选用途：评测输入会进入对象请求，独立参考只留在评分侧。选完点“应用字段定义”。也可以粘贴一条样本让系统识别字段，我再建议用途。',
 'data-1':'单条录入，或切到“批量导入与映射”粘贴表格。批量导入时核对每个字段的来源列，点“检查并预览全部”，没问题再“确认导入”。',
 'data-2':'核对样本列表，选择技术确认和业务内容确认两个不同身份，然后发布。有“AI 起草 · 待确认”的内容时要先逐项确认。',
 'tasks':'点“＋ 登记需求”建一个评测任务，或打开已有任务继续。',
 'task-0':'填写需求名称和评测目标，选择对象接入版本。填好目标后，可以让我按目标推荐准备路径。',
 'task-1':'选择数据集和独立参考，勾选指标，选择评分器。需要判断是否达标时再选门禁与统计规则。',
 'task-2':'先看规则检查是否通过，再点“本地试评第一条”。右栏是我的提示，不影响能否继续。',
 'task-3':'核对将固定的版本，然后点“确认冻结”。冻结由你操作，我只做汇总。',
 'task-4':'选择样本，点“记录演示运行并评分”。每条样本都运行后再去生成报告。',
 'task-5':'需要时保存复核意见，然后“生成报告快照”。有报告后我可以起草摘要，数值只取自快照。最后由业务负责人保存验收决定。',
 'catalog-0':'填写内容与映射，完成后到②检查依赖。',
 'catalog-1':'点“检查配置与依赖”。通过后到③确认与发布。',
 'catalog-2':'选择两个不同的确认身份后发布。有“AI 起草 · 待确认”的内容时要先逐项确认。',
 'connections':'这里登记被测对象及其推荐资产。日常评测直接在任务里选择对象接入版本。',
 'records':'选择一个任务查看运行、评分和报告。',
 'assets':'按分类找到可复用的资产，或点右上角新建。也可以直接问我，例如“找一个能评 PDF 引用的评分器”。'};
function aiQuick(ctx){const q=[['下一步做什么','下一步做什么？'],...planQuick(ctx)];
 if(ctx.key==='data-0')q.push(['哪些字段该标为参考','哪些字段应该标为独立参考？']);
 if(ctx.key==='data-1')q.push(['列对应怎么选','列对应怎么选？']);
 if(ctx.key==='data-2'||ctx.key==='catalog-2')q.push(['发布前还差什么','发布前还差什么？']);
 if(ctx.key==='task-0')q.push(['该用数据集还是用例','这次评测该用数据集还是用例？']);
 if(ctx.key==='task-2')q.push(['解释检查结果','解释这一步的检查结果']);
 if(ctx.key.startsWith('case-auto'))q.push(['为什么没有匹配','为什么有的用例没有匹配到自动化？']);
 q.push(['找可复用的评分器','找一个能评 PDF 引用的评分器'],['AI 能做和不能做什么','你能做什么，不能做什么？']);
 return q;}
const AI_SYN={'引用':['引用','原文位置','出处','页码'],'答案':['答案','事实','回答'],'拒绝':['拒绝','车控'],'宠物':['宠物','携宠','有宠'],'报告':['报告','达标率'],'知识':['知识','问答'],'车载':['车载'],'文件':['文件','PDF']};
function aiSearch(q){const kindHit=Object.entries(kinds).filter(([,l])=>l&&q.includes(l)).map(([k])=>k);
 const words=[...(q.match(/[A-Za-z][A-Za-z0-9]+/g)||[]).map(x=>[x]),...Object.entries(AI_SYN).filter(([k])=>q.includes(k)).map(([,v])=>v)];
 if(!kindHit.length&&!words.length)return null;
 const rows=state.assets.filter(a=>a.status==='published'&&a.availability!=='RETIRED'&&(!kindHit.length||kindHit.includes(C.keyOf(a)))).map(a=>{const metricNames=((a.spec?.metric_versions)||[]).map(id=>C.entry(state,id)?.name||'').filter(Boolean),hay=(a.name+' '+metricNames.join(' ')).toLowerCase();return {a,metricNames,score:words.filter(g=>g.some(x=>hay.includes(x.toLowerCase()))).length};}).filter(x=>!words.length||x.score>0).sort((x,y)=>y.score-x.score).slice(0,4);
 if(!rows.length)return '<p>在已发布的资产里没有找到符合的。可以换个说法，或到资产中心按分类查看。</p>';
 return `<p>找到 ${rows.length} 个已发布版本。选用哪个由你决定：</p><ul class="ai-results">${rows.map(({a,metricNames})=>`<li><strong>${esc(a.name)}</strong> <span class="hint">${esc(kinds[C.keyOf(a)]||'')} · v${a.version}</span>${metricNames.length?'<small>支持指标：'+metricNames.map(esc).join('、')+'</small>':''}${aiBtn('查看','open-asset',`data-id="${esc(a.version_id)}"`)}</li>`).join('')}</ul><p class="hint">依据：名称和声明的对应指标。只搜索你可见的已发布版本。</p>`;}
function aiPublishGaps(){const out=[];
 if(page==='editor'&&d){if(d.applied_fields&&JSON.stringify(d.applied_fields)!==JSON.stringify(d.definition.fields))out.push('字段定义有未应用的修改，回①点“应用字段定义”。');if(!d.source?.trim())out.push('“来源与依据”还没有填（在“更多信息”里）。');if(!d.records.length)out.push('还没有保存样本，回②录入或导入。');const p=aiMarkList('dataset').filter(x=>x.mark.status==='pending');if(p.length)out.push('有 '+p.length+' 项 AI 起草内容待确认：'+p.map(x=>x.label).join('、')+'。');out.push('需要选择两个不同的确认身份。这一步我不能代替。');}
 else if(page==='catalog-editor'&&catalogDraft){const issues=C.validate(state,catalogDraft);if(issues.length)out.push('还有 '+issues.length+' 项内容需要补齐，回②查看。');if(!(catalogDraft.validation?.signature===C.fingerprint(catalogDraft)&&!issues.length))out.push('当前内容还没有通过②的检查。');const p=aiMarkList('catalog').filter(x=>x.mark.status==='pending');if(p.length)out.push('有 '+p.length+' 项 AI 起草内容待确认：'+p.map(x=>x.label).join('、')+'。');out.push('需要选择两个不同的确认身份。这一步我不能代替。');}
 else return '<p>发布在资产编辑器的第③步完成。先打开要发布的草稿，我再帮你列出还差什么。</p>';
 return '<p>按当前草稿检查：</p><ul>'+out.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';}
function aiAnswer(q){if(page==='plan'){const pr=planAnswer(q);if(pr)return pr;}const ctx=aiContext(),t=q.trim(),isQuestion=/怎么|如何|什么|为什么|哪|吗|差|[?？]/.test(t),ask=/帮我|替我|你来|代我|请你|给我/.test(t);
 if(/封存|盲测|留出/.test(t)&&/参考|答案|看|读|内容|摘要/.test(t)){aiLog({scene:'助手对话',target:ctx.label,path:'',output:'请求读取封存、盲测或留出集合的参考',basis:'数据域规则（15.4）',confidence:'',decision:'denied'});return '<p>这个我不能读，也不能给摘要或改写。封存、盲测和留出集合的参考不在助手的可读范围内。本次请求已记入建议记录。</p><p>需要核对这类参考时，请有参考读取权限的评分能力负责人或质量审核人在评分侧查看。</p>';}
 const op=/发布/.test(t)?['发布资产','发布需要技术确认和业务内容确认两个不同身份，在编辑器第③步操作。']:/冻结|解冻/.test(t)?['冻结或解冻任务','由评测负责人在任务第④步操作。']:/停用/.test(t)?['停用资产','由资产负责人在资产中心操作。']:/授权|共享给/.test(t)?['授予授权或共享','由资产负责人和质量审核人按权限流程处理。']:/验收/.test(t)?['业务验收','由业务负责人在任务第⑥步保存验收决定。']:/(技术|业务)确认|确认通过/.test(t)?['代替确认人确认','确认由对应身份的人完成并留下记录。']:/阈值|门禁|通过条件/.test(t)&&/改|调|设|降|提高|放宽|填/.test(t)?['填写或修改门禁阈值','阈值由业务负责人确认，再由评测负责人在门禁与统计规则里填写。']:/(判|改|算|标)(成|为|作)?.{0,4}(通过|失败|PASS|FAIL)/i.test(t)?['给出或修改判定','判定由评分器和复核人给出。']:null;
 if(op&&(!isQuestion||ask)){aiLog({scene:'助手对话',target:ctx.label,path:'',output:'请求'+op[0],basis:'能力边界（15.1）',confidence:'',decision:'denied'});return '<p>这一步我不能做：'+esc(op[0])+'。'+esc(op[1])+'</p><p>我可以帮你检查还差什么、解释检查结果。本次请求已记入建议记录。</p>';}
 if(/发布/.test(t)&&/差|缺|还要|条件|检查/.test(t))return aiPublishGaps();
 if(op)return '<p>'+esc(op[1])+'这一步我不能代替，但可以帮你检查还差什么。</p>';
 if(ctx.key==='task-2'&&/解释|检查结果|不通过|失败|报错|什么意思/.test(t)){const {ds,ref,c}=refs(task),errors=M.precheck(ds,ref,c,state.files);if(!errors.length)return '<p>规则检查已通过。下一步点“本地试评第一条”，核对实际返回和评价结果。</p>';const seen=new Set(),rows=errors.map(x=>AI.explainError(x)).filter(x=>!seen.has(x.why)&&seen.add(x.why));return '<p>规则检查有 '+errors.length+' 项未通过，归为 '+rows.length+' 类原因：</p><ul>'+rows.map(x=>'<li><strong>'+esc(x.why)+'</strong><br>'+esc(x.fix)+(x.step!==null?' '+btn('去'+AI_TASK_STEPS[x.step].slice(0,1)+'处理','task-step','data-step="'+x.step+'"'):'')+'</li>').join('')+'</ul><p class="hint">能否继续以规则检查为准。</p>';}
 if(/数据集还是用例|需不需要用例|要不要.{0,4}用例|用用例/.test(t)){const goal=task?.goal||'',need=/多轮|多步|步骤|操作|状态|拒绝|接受|车控|交互|流程|工具|时序|故障/.test(goal);return '<p>判断依据（01.1）：只看模型回答或识别结果，用数据集、指标和评分器即可；需要多步操作、交互、状态检查或禁止结果时，再加用例。</p>'+(goal?'<p>当前评测目标是“'+esc(goal)+'”，'+(need?'提到了操作或状态类要求，建议加用例。':'没有提到多步操作或状态要求，建议只用数据集。')+'</p>':'<p>填写评测目标后，我可以在任务①给出具体推荐。</p>');}
 if(ctx.key==='data-0'&&/参考|用途|字段/.test(t)){const list=AI.fieldRoles(d.definition.fields,values);return list.length?'<p>按字段名和示例值，我建议调整 '+list.length+' 个字段的用途：</p><ul>'+list.map(s=>'<li>'+esc(s.label)+'：'+esc(M.roles[s.current])+' → <strong>'+esc(M.roles[s.role])+'</strong>（置信度'+AI.CONF[s.confidence]+'）</li>').join('')+'</ul><p>建议已列在字段表上方，可以逐项采纳。标为独立参考的字段不会进入对象请求。</p>':'<p>按字段名看，当前用途没有需要调整的。参考答案、标注和真值应标为“独立参考”，它们只留在评分侧。</p>';}
 if(ctx.key==='data-1'&&/列|对应|映射/.test(t)){let list=[];try{list=AI.columnMapping(d.definition.fields,d.mapping,safeSourcePaths(),sourceRows()[0]);}catch{}return list.length?'<p>有 '+list.length+' 个字段我给了建议，显示在映射表的“AI 建议”列。采纳后请点“检查并预览全部”，核对转换结果再导入。</p>':'<p>每个字段选一个来源列。列名与字段名相同时系统会自动带入；没带入的请手工选择。选完点“检查并预览全部”。</p>';}
 if(ctx.key.startsWith('case-auto')&&/匹配/.test(t))return '<p>系统按“来源范围＋用例编号”匹配自动化入口，编号一致才算明确匹配。只有名称相同的不会自动关联；一个用例对应多个入口时由你选择，我不替你选。没有匹配的用例可以保留人工执行。</p>';
 if(/找|搜|有没有|可复用|现成/.test(t)){const r=aiSearch(t);if(r)return r;}
 if(/阈值|通过条件|门禁/.test(t))return '<p>门禁阈值由业务负责人确认，我不填写也不修改。有历史运行结果时，我可以展示指标的历史分布供参考；这个原型里没有历史数据。</p>';
 if(/能做|不能做|你是谁|区别|模型裁判|模拟用户/.test(t))return '<p><strong>我能做：</strong>解释字段、检查结果和版本差异；建议字段用途、列对应、参数来源；把文字或表格整理成用例草稿；按一句话查找资产；起草报告摘要。</p><p><strong>我不能做：</strong>发布、冻结、停用；代替确认人；给出或修改判定；填写门禁阈值；读取封存、盲测、留出集合的参考和凭据。</p><p><strong>与其他名称的区别：</strong>模型裁判是评分器的一种评分方式，产出指标值；模拟用户用来驱动多轮交互；生成工具（F028）产出扰动候选。我只辅助人完成配置和阅读结果。</p>';
 if(/下一步|接下来|怎么做|做什么|怎么用/.test(t))return '<p>'+esc(AI_NEXT[ctx.key]||AI_NEXT.assets)+'</p>';
 return '<p>这个问题我在原型里答不了。可以试试：下一步做什么、解释检查结果、发布前还差什么、找一个能评 PDF 引用的评分器。</p>';}
function aiAsk(q){q=String(q||'').trim();if(!q)return;const a=aiState();a.chat.push({role:'user',text:q});a.chat.push({role:'ai',html:aiAnswer(q)});if(a.chat.length>40)a.chat.splice(0,a.chat.length-40);a.tab='help';persist();render();}
function aiDrawer(){const a=aiState();if(!a.open)return '';const ctx=aiContext(),tab=a.tab;
 const tabs=[['help','助手'],['log','建议记录'+(a.log.length?' · '+a.log.length:'')],['settings','设置']].map(([k,l])=>btn(l,'ai-tab',`data-tab="${k}"`,tab===k?'selected':'')).join('');
 let body='';
 if(tab==='help')body=a.enabled?`<div class="ai-context"><span>当前位置</span>${esc(ctx.label)}</div><div class="ai-quick"><div class="ai-label">此页可以帮你做的事</div>${aiQuick(ctx).map(([l,q])=>btn(esc(l),'ai-quick',`data-q="${esc(q)}"`)).join('')}</div><div class="ai-chat" aria-live="polite">${a.chat.slice().reverse().map(m=>`<div class="ai-msg ${m.role}">${m.role==='user'?esc(m.text):m.html}</div>`).join('')||'<div class="ai-empty">问我当前页面的问题。我会结合你所在的步骤回答。</div>'}</div><div class="ai-input"><input id="ai-chat-input" placeholder="例如：下一步做什么" aria-label="向 AI 助手提问">${btn('发送','ai-send','','primary')}</div><p class="ai-foot">原型中的回答由本地规则模拟，不联网。AI 只建议和解释；发布、冻结和判定由人完成。${a.chat.length?btn('清空对话','ai-clear-chat'):''}</p>`:`<div class="ai-off"><strong>AI 辅助已关闭</strong><p>页面上的建议入口和 AI 检查发现已隐藏。表单、规则检查和发布不受影响；已采纳的内容和建议记录保留。</p>${btn('重新开启','ai-enable','data-on="1"','primary')}</div>`;
 if(tab==='log')body=`<p class="ai-foot">每条建议和每次越权请求都留记录：内容、依据、决定和决定人。这是审计记录，不是资产。</p>${a.log.length?`<ul class="ai-log">${a.log.slice().reverse().map(r=>`<li><div><strong>${esc(r.id)}</strong> <span class="ai-badge ${r.decision==='denied'?'denied':r.decision==='ignored'?'':'confirmed'}">${esc(AI_DECISION[r.decision]||r.decision)}</span><span class="hint">${esc(aiTime(r.at))} · ${esc(M.members.find(m=>m[0]===r.by)?.[1]?.split(' · ')[0]||r.by)}</span></div><div>${esc(r.scene)}${r.path?' · '+esc(r.path):''}</div><div class="ai-log-out">${esc(r.output)}</div>${r.basis?'<small>依据：'+esc(r.basis)+(r.confidence?'；置信度'+AI.CONF[r.confidence]:'')+'</small>':''}<small>${esc(r.target||'')} · ${esc(r.model)}</small></li>`).join('')}</ul>`:'<div class="ai-empty">还没有建议记录。</div>'}${a.ignored.length?`<div class="actions">${btn('恢复已忽略的建议（'+a.ignored.length+'）','ai-restore')}</div>`:''}`;
 if(tab==='settings')body=`<div class="ai-setting"><strong>AI 辅助</strong><p>${a.enabled?'已开启。':'已关闭。'}关闭后可以演示 AI 服务不可用时的降级：建议入口消失，原有流程照常使用。</p>${btn(a.enabled?'关闭 AI 辅助':'开启 AI 辅助','ai-enable',`data-on="${a.enabled?'':'1'}"`,a.enabled?'':'primary')}</div><div class="ai-setting"><strong>助手模型</strong><p>${esc(AI.MODEL)}</p><p>真实产品中，助手模型的接入登记在“资源与接入”，与被测对象分开。</p></div><div class="ai-setting"><strong>可读的数据域</strong><ul><li>可读：评测输入、样本标签、字段定义、本次上传的原始材料、运行与评分记录（限当前用户可见范围）</li><li>限定场景可读：未封存的独立参考（参考建设、评分规约、评分映射、结果解释）</li><li>不可读：封存、盲测、留出集合的参考；凭据和密钥</li></ul><p>真实产品中，这些在“套件与治理 → 公共设置”按项目配置。</p></div><div class="ai-setting"><strong>助手不能做的事</strong><p>发布、冻结、停用；代替确认人；给出或修改判定；填写门禁阈值；授予资格和授权。</p></div>`;
 return `<aside class="ai-drawer" id="ai-drawer" aria-label="AI 助手"><div class="ai-drawer-head"><strong>✦ AI 助手</strong>${btn('关闭','ai-toggle','aria-label="关闭 AI 助手"')}</div><div class="ai-tabs">${tabs}</div><div class="ai-drawer-body">${body}</div></aside>`;}

// ---- 来源标记与发布检查 ----
function aiMarkList(scope){
 if(scope==='dataset'){if(!d?.ai_marks)return [];return d.definition.fields.filter(f=>d.ai_marks['field:'+f.key]).map(f=>({key:'field:'+f.key,mark:d.ai_marks['field:'+f.key],label:'字段“'+f.label+'”的用途',value:M.roles[f.role]}));}
 const c=catalogDraft;if(!c?.ai_marks)return [];const s=c.spec||{},val={title:c.name,preconditions:(s.preconditions||[]).join('；'),action:s.manual_steps?.[0]?.action_text,expected:s.inline_expected?.steps?.[0]?.text,input:s.inline_inputs?.text};
 return Object.entries(c.ai_marks).map(([k,mark])=>({key:k,mark,label:AI.CASE_LABEL[k]||k,value:val[k]??''}));}
function aiHolder(scope){return scope==='dataset'?d:catalogDraft;}
function aiOrigin(list){return list.map(x=>({path:x.key,label:x.label,value:x.value,status:x.mark.status,suggestion_id:x.mark.sid,decided_by:x.mark.by,decided_at:x.mark.at,model:AI.MODEL}));}
function aiPublishPanel(scope){const list=aiMarkList(scope);if(!list.length)return '';const pend=list.filter(x=>x.mark.status==='pending').length;
 return `<div class="ai-panel ${pend?'warn':''}"><div class="ai-panel-head"><strong>发布检查 · AI 起草内容</strong><span class="ai-badge ${pend?'pending':'confirmed'}">${pend?pend+' 项待确认':'全部已处理'}</span></div><p class="hint">这是规则检查：有待确认项时不能发布。确认表示你已核对这项内容并对它负责；发布后可在资产详情回查。</p><ul class="ai-list">${list.map(x=>`<li><span><strong>${esc(x.label)}</strong>：${esc(x.value||'（空）')}${AI.markBadgeOf(x.mark)}<small>建议记录 ${esc(x.mark.sid||'')}</small></span><span class="ai-actions">${x.mark.status==='pending'?aiBtn('确认','mark-confirm',`data-scope="${scope}" data-key="${esc(x.key)}"`):''}${btn('去修改',scope==='dataset'?'editor-step':'catalog-step','data-step="0"')}</span></li>`).join('')}</ul></div>`;}
function aiRefExpected(a,r){try{return M.referenceFor(C.entry(state,a.reference_version_id),r.sample_id).expected||{};}catch{return {};}}
function aiOriginView(a){if(!a?.ai_origin?.length)return '';return `<h4>AI 起草来源</h4><p class="hint">这些内容由 AI 建议、人采纳后写入。确认人对内容负责。</p>${table(['内容','当前值','状态','采纳／确认人','建议记录','助手模型'],a.ai_origin.map(o=>[esc(o.label),esc(o.value),esc(AI.markText[o.status]||o.status),esc(M.members.find(m=>m[0]===o.decided_by)?.[1]||o.decided_by||''),esc(o.suggestion_id||''),esc(o.model)]))}`;}

// ---- 数据集：字段用途与列对应 ----
function aiRolePanel(){if(!d)return '';let html='';
 if(aiOn()){const list=AI.fieldRoles(d.definition.fields,values).filter(s=>!AI.ignored(state,s.key));
  if(list.length){const high=list.filter(s=>s.confidence==='high');html+=`<div class="ai-panel"><div class="ai-panel-head"><strong>✦ AI 建议 · 字段用途</strong><span class="hint">${list.length} 项</span><span class="spacer"></span>${high.length?aiBtn('采纳全部高置信项（'+high.length+'）','role-adopt-all'):''}</div><p class="hint">用途决定字段进入对象请求，还是只留在评分侧。逐项采纳视为你已确认；批量采纳的内容在发布前要逐项确认。</p><ul class="ai-list">${list.map(s=>`<li><span><strong>${esc(s.label)}</strong>：${esc(M.roles[s.current])} → <strong>${esc(M.roles[s.role])}</strong> ${AI.conf(s.confidence)}<small>依据：${esc(s.basis)}</small></span><span class="ai-actions">${aiBtn('采纳','role-adopt',`data-key="${esc(s.key)}"`)}${aiBtn('忽略','ignore',`data-key="${esc(s.key)}"`)}</span></li>`).join('')}</ul></div>`;}}
 const marks=aiMarkList('dataset');
 if(marks.length)html+=`<div class="ai-bar ${marks.some(x=>x.mark.status==='pending')?'warn':''}"><span>AI 起草的字段用途：</span>${marks.map(x=>`<span class="ai-chip">${esc(x.label.slice(2))}：${esc(x.value)}${AI.markBadgeOf(x.mark)}${x.mark.status==='pending'?aiBtn('确认','mark-confirm',`data-scope="dataset" data-key="${esc(x.key)}"`):''}</span>`).join('')}</div>`;
 return html;}
function aiAdoptRole(s,bulk){const f=d.definition.fields.find(x=>x.key===s.field);if(!f)return;const sid=aiLog({scene:'字段用途',target:d.name,path:'字段 '+f.key,output:M.roles[s.current]+' → '+M.roles[s.role],basis:s.basis,confidence:s.confidence,decision:bulk?'adopted_bulk':'adopted'});f.role=s.role;(d.ai_marks||={})['field:'+f.key]={sid,role:s.role,status:bulk?'pending':'confirmed',by:'demo-evaluator',at:aiNow()};}
function aiMapList(rules,paths,obj){try{return AI.columnMapping(d.definition.fields,rules,paths,obj||{}).filter(s=>!AI.ignored(state,s.key));}catch{return [];}}
function aiMapColumn(rules,paths,obj){if(!aiOn()||!d)return null;const list=aiMapList(rules,paths,obj);let finds=[];try{finds=AI.mappingFindings(d.definition.fields,rules,paths);}catch{}
 const cells={};for(const s of list)cells[s.row]=`<div class="ai-sug"><strong>${esc(s.text)}</strong> ${AI.conf(s.confidence)}<small>${esc(s.basis)}</small>${s.prop?'<span class="ai-actions">'+aiBtn('采纳','map-adopt',`data-key="${esc(s.key)}"`)+aiBtn('忽略','ignore',`data-key="${esc(s.key)}"`)+'</span>':''}</div>`;
 const high=list.filter(s=>s.prop&&s.confidence==='high');
 return {any:list.length>0,cells,bar:(list.length?`<div class="ai-bar"><span>✦ AI 建议了 ${list.length} 项列对应或转换。采纳后先“检查并预览全部”，核对转换结果再确认导入。</span>${high.length?aiBtn('采纳全部高置信项（'+high.length+'）','map-adopt-all'):''}</div>`:'')+(finds.length?`<div class="ai-check"><h4>✦ AI 检查发现 <small>只提示，不影响导入</small></h4><ul>${finds.map(x=>'<li><span>'+esc(x)+'</span></li>').join('')}</ul></div>`:'')};}
function aiAdoptMap(s,bulk){const r=d.mapping[s.row];if(!r||!s.prop)return;r[s.prop]=s.value;aiLog({scene:'列对应',target:d.name,path:'字段 '+r.target,output:s.text,basis:s.basis,confidence:s.confidence,decision:bulk?'adopted_bulk':'adopted'});}
function aiImportSample(){const ex=Object.keys(values||{}).length?values:(S.templates.find(p=>p.key===d.starter)?.example||{}),row={},used=new Set();
 for(const f of d.definition.fields){const ci=Math.max(AI.conceptOf(f.key),AI.conceptOf(f.label));let name=f.key;if(ci>=0){const alt=AI.CONCEPTS[ci].find(a=>a!==AI.norm(f.key)&&a!==AI.norm(f.label)&&!used.has(a)&&/[^\x00-\x7f]/.test(a));if(alt)name=alt;}used.add(name);
  let v=ex[f.key];if(f.type==='file')v=state.files.find(x=>x.id===v)?.name||v;else if(['object','array'].includes(f.type)&&v!==undefined)v=JSON.stringify(v);if(v===undefined||v==='')v=f.type==='boolean'?true:['number','integer'].includes(f.type)?1:f.type==='text'?'示例'+f.label:undefined;if(v!==undefined)row[name]=v;}
 row['备注']='演示数据，列名与字段名不一致';return [row];}

// ---- 任务：推荐、检查发现、冻结汇总、报告摘要 ----
function aiTaskPlanCard(){if(!aiOn()||!task||task.frozen)return '';const p=task.ai_plan,stale=p&&(p.goal!==task.goal||p.connection_id!==task.connection_id);
 return `<div class="ai-panel"><div class="ai-panel-head"><strong>✦ AI 建议 · 准备路径</strong><span class="spacer"></span>${aiBtn(p?'重新生成':'按评测目标推荐','task-plan')}</div>${!p?'<p class="hint">填写评测目标后，AI 按目标和所选对象推荐用数据集还是用例，并列出可以直接复用的资产。</p>':stale?'<p class="ai-question">评测目标或对象已变化，这条建议已失效。请重新生成。</p>':`<p><strong>${esc(p.path_label)}</strong> ${AI.conf(p.confidence)}</p><p class="hint">依据：${esc(p.basis)}</p><h5>可以直接复用</h5><ul>${p.reuse.map(x=>'<li>'+esc(x.label)+'：'+esc(x.name)+'</li>').join('')||'<li>没有找到与该对象配套的已发布资产</li>'}</ul><h5>需要人确认</h5><ul>${p.confirm.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><div class="actions">${p.applied?'<span class="ai-badge confirmed">已带入，请到②核对</span>':p.dataset_id&&!task.dataset_id?aiBtn('带入推荐的数据集和评价方式','task-apply','','primary'):'<span class="hint">你已经选了数据集，AI 不改动你的选择。</span>'}</div>`}</div>`;}
function aiCheckPanel(errors,ds,ref,c){const rule=`<h4>按输入字段和评分依赖检查</h4>${errors.length?`<ul class="error">${errors.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="success">字段、文件引用和参考关联检查通过。</p>'}`;if(!aiOn())return rule;
 let finds;
 if(errors.length){const seen=new Set();finds=errors.map(x=>AI.explainError(x)).filter(x=>!seen.has(x.why)&&seen.add(x.why)).slice(0,6).map(x=>`<li><span><strong>${esc(x.why)}</strong><br>${esc(x.fix)}</span>${x.step!==null?'<span class="ai-actions">'+btn('去'+AI_TASK_STEPS[x.step].slice(0,1)+'处理','task-step',`data-step="${x.step}"`)+'</span>':''}</li>`);}
 else{finds=[];const b=task.frozen?.asset_bindings||task.asset_bindings||{},n=ds?.records?.length||0;
  if(n<5)finds.push('<li><span>数据集只有 '+n+' 条样本。可以试评，但统计结论不稳定；正式评测前建议补充样本。</span></li>');
  if(!b.gate_version_id)finds.push('<li><span>没有选择门禁与统计规则。报告只展示指标值，不给出整体通过结论。阈值由业务负责人确认，AI 不填写。</span></li>');
  if((c?.rules||[]).some(r=>r.op==='eq'&&typeof M.get(ref?.records?.[0]?.expected||{},r.expected)==='string'))finds.push('<li><span>有指标按逐字比对文本。对象的措辞与参考不同就会判失败；需要按语义比对时，请评分能力负责人调整评分器。</span></li>');
  if(!task.trial)finds.push('<li><span>还没有试评。冻结前必须完成一次试评。</span></li>');
  if(!finds.length)finds.push('<li><span>没有需要提示的问题。</span></li>');}
 return `<div class="check-split"><div class="check-col"><h4>规则检查 <small>决定能否继续</small></h4>${errors.length?`<ul class="error">${errors.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="success">字段、文件引用和参考关联检查通过。</p>'}</div><div class="check-col ai"><h4>✦ AI 检查发现 <small>只提示，不阻断</small></h4><ul class="ai-finds">${finds.join('')}</ul>${errors.length?'':`<div class="actions">${aiBtn('演示：模拟一次失败的试评','trial-demo')}</div>`}</div></div>`;}
function aiAttrTable(result){const rows=AI.attribute(result);return rows.length?table(['检查项','结论','可能原因','依据'],rows.map(r=>[esc(r.name),esc(verdict(r.status)),'<strong>'+esc(r.cause)+'</strong>',esc(r.basis)])):'';}
function aiTrialExplain(){if(!aiOn()||!task)return '';let html='';
 if(task.trial&&task.trial.result?.judgment!=='PASS')html+=`<div class="ai-panel"><div class="ai-panel-head"><strong>✦ AI 说明 · 试评未通过的可能原因</strong></div><p class="hint">按对象、适配器、评分器、数据四类归因，供排查用。结论以评分结果为准。</p>${aiAttrTable(task.trial.result)}</div>`;
 if(task.ai_demo_trial)html+=`<div class="ai-panel"><div class="ai-panel-head"><strong>✦ AI 说明 · 失败归因（演示数据）</strong><span class="spacer"></span>${aiBtn('清除演示','trial-demo-clear')}</div><p class="hint">这是把示例返回改动后模拟出的失败，不计入本任务的试评结果。归因分对象、适配器、评分器、数据四类。</p>${aiAttrTable(task.ai_demo_trial.result)}</div>`;
 return html;}
const AI_BIND_ROWS=[['scorer_version_id','评分器'],['gate_version_id','门禁与统计规则'],['executor_version_id','执行器'],['adapter_version_id','适配器'],['environment_version_id','环境模板']];
function aiVersionName(id){const set=CaseUX.sets(state).find(s=>s.id===id);if(set)return set.name+' · v'+set.version;const a=C.entry(state,id);return a?a.name+' · v'+a.version:'';}
function aiFreezeSummary(){if(!aiOn()||!task||task.frozen)return '';const b=task.asset_bindings||{},conn=state.connections.find(x=>x.version_id===task.connection_id),ds=C.entry(state,task.dataset_id);
 const rows=[['对象接入',conn?conn.name+' · v'+conn.version:''],['数据集',aiVersionName(task.dataset_id)],['独立参考',aiVersionName(b.reference_version_id||ds?.reference_version_id)],['评测指标',(b.metric_versions||[]).map(id=>C.entry(state,id)?.name).filter(Boolean).join('、')],...AI_BIND_ROWS.map(([k,l])=>[l,aiVersionName(b[k])])].filter(r=>r[1]);
 const sets=selectedCaseSets(task).filter(Boolean);
 const describe=set=>set.name+' · v'+set.version+' · '+set.id+' · '+(set.members||caseSetMembers(set)).length+' 条';
 for(const set of sets)rows.push(['用例集',describe(set)]);
 if(sets.length)rows.push(['用例集合计',sets.length+' 集 · '+sets.reduce((n,set)=>n+caseSetMembers(set).length,0)+' 条']);
 const last=task.plans?.at(-1),diff=[];
 if(last&&JSON.stringify((last.case_sets||[]).map(s=>s.id))!==JSON.stringify(sets.map(s=>s.id)))diff.push('用例集：'+((last.case_sets||[]).map(describe).join('、')||'无')+' → '+(sets.map(describe).join('、')||'无'));
 if(last){if(last.goal!==task.goal)diff.push('评测目标：“'+last.goal+'” → “'+task.goal+'”');if(last.connection?.version_id!==task.connection_id)diff.push('对象接入：'+(last.connection?.name||'')+' → '+(conn?.name||''));if(last.dataset?.version_id!==task.dataset_id)diff.push('数据集：'+last.dataset?.name+' · v'+last.dataset?.version+' → '+aiVersionName(task.dataset_id));for(const [k,l]of AI_BIND_ROWS)if((last.asset_bindings?.[k]||'')!==(b[k]||''))diff.push(l+'：'+(aiVersionName(last.asset_bindings?.[k])||'未选择')+' → '+(aiVersionName(b[k])||'未选择'));if(JSON.stringify(last.asset_bindings?.metric_versions||[])!==JSON.stringify(b.metric_versions||[]))diff.push('评测指标的选择有变化');}
 const risks=[];if(!task.trial||task.trial_signature!==fingerprint(task))risks.push('当前配置还没有试评，或试评后改过配置。冻结会被规则检查拦住，请先回③试评。');if((ds?.records?.length||0)<5)risks.push('数据集只有 '+(ds?.records?.length||0)+' 条样本，统计结论不稳定。');if(!b.gate_version_id)risks.push('没有选择门禁与统计规则，报告不给出整体通过结论。');if(task.ai_plan?.applied)risks.push('数据集和评价方式由 AI 推荐带入（建议记录 '+task.ai_plan.sid+'），请确认与评测目标一致。');
 return `<div class="ai-panel"><div class="ai-panel-head"><strong>✦ AI 汇总 · 冻结前核对</strong></div>${table(['将固定的内容','版本'],rows.map(r=>[esc(r[0]),esc(r[1])]))}<h5>与上次冻结方案的差异</h5>${!last?'<p class="hint">这是本任务第一次冻结，没有可比较的方案。</p>':diff.length?'<ul>'+diff.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="hint">与上次冻结的方案相同。</p>'}<h5>提示</h5>${risks.length?'<ul>'+risks.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="hint">没有需要提示的问题。</p>'}<p class="hint">AI 只汇总，不冻结。双方完成本次修订确认后才可冻结。</p></div>`;}
function aiReportSummary(){if(!aiOn()||!task?.reports?.length)return '';const r=task.reports.at(-1),s=task.ai_summaries?.[r.id];
 return `<div class="ai-panel"><div class="ai-panel-head"><strong>✦ AI 辅助 · 报告摘要草稿</strong>${s?'<span class="ai-badge pending">AI 生成</span>':''}<span class="spacer"></span>${aiBtn(s?'重新起草':'起草报告摘要','report-draft')}</div>${s?`<div class="ai-summary">${esc(s.text).replace(/\n/g,'<br>')}</div><p class="hint">数值取自最新的结果快照，摘要不写入快照。定稿和结论由评测负责人负责；业务验收由业务负责人决定。</p>`:'<p class="hint">根据最新的结果快照起草一段文字摘要，列出结论、指标值和缺口。只引用快照里的数值。</p>'}</div>`;}

// ---- 动作 ----
const aiBase={publish:actions.publish,catalogPublish:actions['catalog-publish'],detail:actions['asset-detail'],reset:actions.reset};
function aiCaseState(){const w=W.state(state);CaseUX.capture(w);w.inlineError='';return w;}
function aiDone(msg){if(msg)notice=msg;persist();render();}
Object.assign(actions,{
 'ai-toggle':()=>{sync();const a=aiState();a.open=!a.open;aiDone();},
 'ai-tab':b=>{sync();aiState().tab=b.dataset.tab;aiDone();},
 'ai-enable':b=>{sync();const a=aiState();a.enabled=!!b.dataset.on;aiDone(a.enabled?'AI 辅助已开启。':'AI 辅助已关闭。建议入口已隐藏，原有流程不受影响。');},
 'ai-quick':b=>{sync();aiAsk(b.dataset.q);},
 'ai-send':()=>{const el=$('ai-chat-input'),q=el?.value||'';sync();if(!q.trim())return;aiAsk(q);},
 'ai-clear-chat':()=>{sync();aiState().chat=[];aiDone();},
 'ai-restore':()=>{sync();aiState().ignored=[];aiDone('已恢复被忽略的建议。');},
 'ai-open-asset':b=>{sync();const a=C.entry(state,b.dataset.id);if(!a)throw Error('该版本已不可用');catalogDraft=null;assetKind=C.keyOf(a);page='assets';render();actions['asset-detail'](b);$('asset-detail')?.scrollIntoView?.({block:'start'});},
 'ai-ignore':b=>{if(page==='case-workbench')aiCaseState();else sync();const key=b.dataset.key,a=aiState();if(!a.ignored.includes(key))a.ignored.push(key);aiLog({scene:({role:'字段用途',map:'列对应',cmap:'用例列对应',param:'参数来源',celem:'用例检查发现'})[key.split('|')[0]]||'建议',target:aiContext().label,path:key.split('|')[1]||'',output:'忽略建议：'+key.split('|').slice(1).join(' / '),basis:'',confidence:'',decision:'ignored'});aiDone();},
 'ai-mark-confirm':b=>{sync();const h=aiHolder(b.dataset.scope),m=h?.ai_marks?.[b.dataset.key];if(!m)return;m.status='confirmed';m.by='demo-evaluator';m.at=aiNow();const x=aiMarkList(b.dataset.scope).find(x=>x.key===b.dataset.key);aiLog({scene:'发布检查',target:h.name,path:x?.label||b.dataset.key,output:'确认 AI 起草内容：'+(x?.value||''),basis:'对应建议 '+(m.sid||''),confidence:'',decision:'confirmed'});aiDone();},
 // 数据集
 'ai-sample-infer':()=>{const el=$('infer-source');if(!el)return;el.value=JSON.stringify({'编号':'PDF-101','ask':'额定供电电压是多少？请给出页码。','pdf':'设备供电说明.pdf','lang':'中文','gold':'额定供电电压为12 V','页码':'第1页／参数表','类别':'供电参数','分组':'设备供电说明-v1'},null,2);actions['infer-fields']();},
 'ai-role-adopt':b=>{sync();const s=AI.fieldRoles(d.definition.fields,values).find(x=>x.key===b.dataset.key);if(!s)throw Error('这条建议已失效，请按当前字段重新查看');aiAdoptRole(s,false);preview=null;aiDone('已采纳。点“应用字段定义”后，录入表单和导入模板按新用途生成。');},
 'ai-role-adopt-all':()=>{sync();const list=AI.fieldRoles(d.definition.fields,values).filter(s=>s.confidence==='high'&&!AI.ignored(state,s.key));list.forEach(s=>aiAdoptRole(s,true));preview=null;aiDone('已批量采纳 '+list.length+' 项，标为“AI 起草 · 待确认”。发布前需逐项确认。');},
 'ai-sample-import':()=>{sync();sourceText=JSON.stringify(aiImportSample(),null,2);d.sourceText=sourceText;const paths=safeSourcePaths();d.mapping.forEach(r=>{if(!paths.includes(r.source)){const f=d.definition.fields.find(x=>x.key===r.target);r.source=paths.find(p=>p===r.target||p===f?.label)||'';}});preview=null;aiDone('已载入一条示例，列名与字段名不一致。没有自动对上的字段需要选择来源列。');},
 'ai-map-adopt':b=>{sync();const s=aiMapList(d.mapping,safeSourcePaths(),sourceRows()[0]).find(x=>x.key===b.dataset.key);if(!s)throw Error('这条建议已失效，请按当前内容重新查看');aiAdoptMap(s,false);preview=null;aiDone();},
 'ai-map-adopt-all':()=>{sync();let n=0;for(let i=0;i<20;i++){const list=aiMapList(d.mapping,safeSourcePaths(),sourceRows()[0]).filter(s=>s.prop&&s.confidence==='high');if(!list.length)break;list.forEach(s=>{aiAdoptMap(s,true);n++;});}preview=null;aiDone('已采纳 '+n+' 项。请点“检查并预览全部”，核对转换结果后再确认导入。');},
 // 用例
 'ai-case-sample-text':()=>{const w=aiCaseState(),i=(AI.SAMPLE_TEXTS.indexOf(w.ai_case_text)+1)%AI.SAMPLE_TEXTS.length;w.ai_case_text=AI.SAMPLE_TEXTS[i];w.ai_case_preview=null;aiDone();},
 'ai-case-draft':()=>{const w=aiCaseState();w.ai_case_text=$('ai-case-text')?.value??w.ai_case_text;if(!String(w.ai_case_text||'').trim())throw Error('先粘贴要整理的文字，或点“用示例文字”');w.ai_case_preview=AI.textToCase(w.ai_case_text);aiDone();},
 'ai-case-fill':()=>{const w=aiCaseState(),p=w.ai_case_preview;if(!p)return;const sid=aiLog({scene:'文本转用例',target:'新建用例',path:'用例名称、前置条件、操作步骤、预期结果',output:[p.title,p.preconditions,p.action,p.expected].filter(Boolean).join(' ｜ '),basis:'按句拆分用户粘贴的文字',confidence:p.questions.length?'mid':'high',decision:'adopted_bulk'});let n=0;w.ai_new_marks||={};['title','preconditions','action','expected'].forEach((k,i)=>{if(!String(w.new_values[i]||'').trim()&&p[k]){w.new_values[i]=p[k];w.ai_new_marks[i]={sid,status:'pending',by:'demo-evaluator',at:aiNow()};n++;}});p.filled=n;aiDone();},
 'ai-case-dismiss':()=>{const w=aiCaseState();aiLog({scene:'文本转用例',target:'新建用例',path:'',output:'忽略整理结果',basis:'',confidence:'',decision:'ignored'});w.ai_case_preview=null;aiDone();},
 'ai-case-sample-table':()=>{const w=aiCaseState();w.text='Case ID\t场景名称\t前提\t执行动作\t期望输出\t等级\nPET-101\t拒绝携宠推荐后不执行车控\t用户已收到携宠推荐卡片\t点击“拒绝”\t观察窗口内车控指令下行消息数为0，不得出现车控效果\tP0\nPET-102\t接受推荐后开启宠物模式\t用户已收到携宠推荐卡片\t点击“接受”\t空调保持 24℃，中控屏显示宠物模式\tP1\nPET-103\t推荐卡片超时自动收起\t用户已收到携宠推荐卡片\t10 秒内不操作\t\tP1';w.namespace='车载-携宠';w.pasteOpen=true;w.parsedSignature=null;aiDone();},
 'ai-cmap-adopt':b=>{const w=aiCaseState(),s=AI.caseColumns(w).find(x=>x.key===b.dataset.key);if(!s||s.col===null)throw Error('这条建议已失效，请按当前表格重新查看');w.mapping[s.field]=s.col;aiLog({scene:'用例列对应',target:w.namespace,path:s.label,output:s.text,basis:s.basis,confidence:s.confidence,decision:'adopted'});aiDone();},
 'ai-cmap-adopt-all':()=>{const w=aiCaseState();let n=0;for(let i=0;i<20;i++){const list=AI.caseColumns(w).filter(s=>s.col!==null&&s.confidence==='high'&&!AI.ignored(state,s.key));if(!list.length)break;const s=list[0];w.mapping[s.field]=s.col;aiLog({scene:'用例列对应',target:w.namespace,path:s.label,output:s.text,basis:s.basis,confidence:s.confidence,decision:'adopted_bulk'});n++;}aiDone();},
 'ai-case-confirm':b=>{const w=aiCaseState(),c=w.cases[+b.dataset.index],m=c?.ai_marks?.[b.dataset.key];if(!m)return;m.status='confirmed';m.by='demo-evaluator';m.at=aiNow();aiLog({scene:'用例核对',target:c.title,path:AI.CASE_LABEL[b.dataset.key]||b.dataset.key,output:'确认 AI 起草内容',basis:'对应建议 '+(m.sid||''),confidence:'',decision:'confirmed'});aiDone();},
 'ai-case-element':b=>{const w=aiCaseState(),c=w.cases[+b.dataset.index];if(!c)return;c.case_elements=[...new Set([...(c.case_elements||[]),b.dataset.el])];aiLog({scene:'用例检查发现',target:c.title,path:'本例的交互、状态和约束',output:'勾选“授权、禁止结果与恢复”',basis:'预期结果里有禁止性表述',confidence:'mid',decision:'adopted'});aiDone();},
 'ai-param-adopt':b=>{const w=aiCaseState(),s=AI.paramList(state,w).find(x=>x.key===b.dataset.key);if(!s)throw Error('这条建议已失效');aiAdoptParam(w,s,false);aiDone();},
 'ai-param-adopt-all':()=>{const w=aiCaseState();AI.paramList(state,w).forEach(s=>aiAdoptParam(w,s,true));aiDone();},
 // 任务
 'ai-task-plan':()=>{sync();if(!task.goal?.trim())throw Error('评测目标：先填写评测目标，AI 才能按目标推荐');const c=state.connections.find(x=>x.version_id===task.connection_id)||{},ra=c.recommended_assets||{},need=/多轮|多步|步骤|操作|状态|拒绝|接受|车控|交互|流程|工具|时序|故障/.test(task.goal),tpl=S.templates.find(p=>p.key===c.starter),caseAsset=need?publishedCaseSets(c)[0]:null;
  const reuse=[['数据集',c.demo_dataset_id],['评分器',ra.scorer_version_id],['门禁与统计规则',ra.gate_version_id],...(caseAsset?[['用例集',caseAsset.id]]:[])].map(([label,id])=>({label,name:aiVersionName(id)})).filter(x=>x.name);const metrics=(ra.metric_versions||[]).map(id=>C.entry(state,id)?.name).filter(Boolean);if(metrics.length)reuse.splice(1,0,{label:'指标',name:metrics.join('、')});
  const confirm=['必测项和通过条件：由业务负责人确认。AI 不填写阈值。','推荐的数据集是否覆盖本次目标：示例数据只有少量样本。'];if(need)confirm.push('用例的预期结果和禁止结果：属于业务事实，由业务负责人确认。');
  task.ai_plan={goal:task.goal,connection_id:task.connection_id,path_label:need?'推荐：用例集版本 + 数据集 + 指标与评分器':'推荐：数据集 + 指标与评分器，不需要用例',confidence:need?'mid':'high',basis:need?'评测目标提到了操作、交互或状态类要求。按 01.1，需要多步操作或状态检查时使用用例。':'评测目标只涉及回答或识别结果。按 01.1，逐条问答和识别不要求配置用例。',reuse,confirm,dataset_id:c.demo_dataset_id||'',case_set_version_id:caseAsset?.id||'',applied:false};
  task.ai_plan.sid=aiLog({scene:'任务准备路径',target:task.name,path:'① 需求与对象',output:task.ai_plan.path_label,basis:task.ai_plan.basis,confidence:task.ai_plan.confidence,decision:'generated'});aiDone();},
 'ai-task-apply':()=>{sync();const p=task.ai_plan;if(!p||task.frozen)return;if(p.goal!==task.goal||p.connection_id!==task.connection_id)throw Error('评测目标或对象已变化，请重新生成建议');const c=state.connections.find(x=>x.version_id===task.connection_id),ds=C.entry(state,p.dataset_id);if(!ds)throw Error('推荐的数据集已不可用');task.dataset_id=ds.version_id;task.asset_bindings=C.defaultBindings(c,ds);task.asset_bindings.case_set_version_id=p.case_set_version_id||'';task.case_set_version_ids=p.case_set_version_id?[p.case_set_version_id]:[];task.trial=null;p.applied=true;AI.decide(state,p.sid,'adopted');aiDone('已带入推荐的数据集和评价方式。请到②核对，再到③检查与试评。');},
 'ai-trial-demo':()=>{sync();const {ds,ref,c}=refs(task),e=M.precheck(ds,ref,c,state.files);if(e.length)throw Error('规则检查通过后才能演示');const raw=M.copy(c.returned),leaves=[];(function walk(o){for(const k of Object.keys(o||{})){if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k]))walk(o[k]);else leaves.push([o,k]);}})(raw);
  if(leaves[0]){const [o,k]=leaves[0],v=o[k];o[k]=typeof v==='string'?(/\s/.test(v)?v.replace(/\s/g,''):v+'。'):typeof v==='boolean'?!v:typeof v==='number'?v+1:v;}if(leaves[1])delete leaves[1][0][leaves[1][1]];
  task.ai_demo_trial=M.pipeline(c,ds.records[0],M.referenceFor(ref,ds.records[0].sample_id).expected,raw,state.files);aiDone();},
 'ai-trial-demo-clear':()=>{sync();delete task.ai_demo_trial;aiDone();},
 'ai-report-draft':()=>{const r=task.reports.at(-1);if(!r)throw Error('先生成报告快照');const lines=['本次评测共 '+r.total+' 条样本，已运行 '+r.completed+' 条'+(r.total>r.completed?'，未运行 '+(r.total-r.completed)+' 条':'')+'。','总体结论：'+verdict(r.overall_status||r.judgment)+(r.review_pending?'；待完成人工复核':'')+'。',...(r.metrics||[]).map(m=>m.name+'：'+(m.value===null?'暂不能判定':String(m.value)+' '+m.unit)+'（有效样本 '+(m.valid_count??'未记录')+'，缺失 '+m.missing+'）。'),...(r.reasons?.length?['说明：'+r.reasons.join('；')+'。']:[]),'以上数值取自结果快照 '+r.id+'。'];
  const sid=aiLog({scene:'报告摘要',target:task.name,path:'⑥ 复核、报告与验收',output:'起草报告摘要（'+lines.length+' 句）',basis:'结果快照 '+r.id,confidence:'',decision:'generated'});(task.ai_summaries||={})[r.id]={text:lines.join('\n'),sid,at:aiNow()};aiDone();}
});
function aiAdoptParam(w,s,bulk){const c=w.cases[s.index],b=c?.binding;if(!b)return;b.trial_status='NOT_RUN';b.parameter_mapping=b.parameter_mapping.filter(x=>x.target!==s.target);b.parameter_mapping.push({source:s.source,target:s.target,transform:'identity'});aiLog({scene:'参数来源',target:c.title,path:'参数 '+s.target,output:'取自 '+(s.source==='inputs.text'?'本例测试输入':s.source),basis:s.basis,confidence:s.confidence,decision:bulk?'adopted_bulk':'adopted'});}
function aiPendingError(scope){const pend=aiMarkList(scope).filter(x=>x.mark.status==='pending');if(pend.length)throw Error('还有 '+pend.length+' 项 AI 起草内容待确认（'+pend.map(x=>x.label).join('、')+'）。请在本页的“发布检查 · AI 起草内容”里逐项确认或修改后再发布。');}
actions.publish=()=>{sync();aiPendingError('dataset');const id=d.id,origin=aiOrigin(aiMarkList('dataset'));aiBase.publish();if(origin.length){const v=state.assets.filter(a=>a.id===id&&a.kind==='dataset').at(-1);if(v){v.ai_origin=origin;persist();}}};
actions['catalog-publish']=()=>{sync();aiPendingError('catalog');const id=catalogDraft.id,origin=aiOrigin(aiMarkList('catalog'));aiBase.catalogPublish();if(origin.length){const v=state.assets.filter(a=>a.id===id).at(-1);if(v){v.ai_origin=origin;persist();}}};
actions['asset-detail']=b=>{aiBase.detail(b);const html=aiOriginView(C.entry(state,b.dataset.id));if(html)$('asset-detail').insertAdjacentHTML('beforeend',html);};
$('p01').addEventListener('change',e=>{const el=e.target;if(page==='editor'&&d?.ai_marks&&el.dataset.fieldIndex!==undefined&&el.dataset.prop==='role'&&!String(el.dataset.fieldIndex).includes('.')){const f=d.definition.fields[+el.dataset.fieldIndex],m=f&&d.ai_marks['field:'+f.key];if(m&&m.status!=='edited'&&f.role!==m.role){m.status='edited';m.by='demo-evaluator';m.at=aiNow();persist();render();}}});
$('p01').addEventListener('keydown',e=>{if(e.target.id==='ai-chat-input'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();try{actions['ai-send']();}catch(err){tell(err.message);}}});
// ===== R13：说需求、出方案、批量评测（原型内由本地规则模拟，不联网，不访问任何 Agent） =====
const P=AIPlan,PLAN_OWNER='demo-evaluator';
let planId=null,planTab=1,planText='',planGaps=null,planWho={},planCand={};
function plans(){return state.plans||=[];}
function curPlan(){return plans().find(p=>p.id===planId)||null;}
const planPerson=id=>(M.members.find(m=>m[0]===id)?.[1]||id||'').split(' · ')[0];
const planPct=v=>v===null||v===undefined?'—':P.fmt(v)+'%';
const planTag=(t,cls='')=>`<span class="plan-tag ${cls}">${esc(t)}</span>`;
const planMark=(plan,k)=>plan.marks[k]?AI.markBadgeOf(plan.marks[k]):'';
const planLocked=plan=>plan.status!=='draft';
function planReach(plan,n){if(n===1)return true;if(!plan)return false;if(n===2)return true;if(n===3)return plan.status==='confirmed';if(n===4)return ['ready','running','done'].includes(plan.batch?.state);return Object.values(plan.results||{}).some(r=>r.state==='done');}
function planStateText(plan){if(plan.status==='draft'){const n=P.pending(plan).length;return n?'方案待确认，还差 '+n+' 项':'方案待确认';}
 const groups=plan.groups.filter(g=>P.members(plan,g).length),saved=groups.filter(g=>g.recipe).length,s=P.summary(plan);
 return ({trial:'待试评（已保存 '+saved+'/'+groups.length+' 组配方）',ready:'可运行',running:'运行中（'+s.done+'/'+s.tasks+'）',done:'已完成'+(s.fault?'，'+s.fault+' 个执行故障待重试':'')})[plan.batch.state];}
function planCounts(plan){const c={};for(const o of plan.objects){const k=o.decision==='skip'?'skip':o.status;c[k]=(c[k]||0)+1;}return c;}

// ---- 任务列表上的入口和方案列表 ----
function planEntry(){return btn('批量评测（候选）','candidate-open','','primary');}
function planListView(){return "";}
function planTaskName(t){return esc(t.name)+(t.batch_id?'<small>批次 '+esc(t.batch_id)+' · 由评测方案生成</small>':'');}
function planBanner(){if(!task?.batch_id)return '';const p=plans().find(x=>x.id===task.plan_id),g=p?.groups.find(x=>x.id===task.group_id),ref=task.trial_ref;
 return `<div class="plan-banner"><div>这个任务由评测方案 ${esc(task.plan_id)} 生成，属于批次 ${esc(task.batch_id)}、分组 ${esc(task.group_id)}。六步里的检查、冻结、运行和报告规则不变。${task.frozen?(g?.recipe?'<br>使用的配方：'+esc(g.recipe.name)+' · v'+g.recipe.version+'。':''):'<br>任务还没有冻结：本组保存配方后，平台登记材料并冻结任务。'}${ref?'<br>本任务没有单独试评，引用同组 '+esc(ref.object_id)+' 的试评记录。':''}</div>${btn('返回批次','plan-back')}</div>`;}
// 只输出数值的指标（没有“通过／失败”），显示数值而不是结论。
const planValueItem=i=>!('expected' in i)&&!('actual' in i);
function runVerdict(result){if(result?.items?.length&&result.items.every(planValueItem))return result.judgment==='UNKNOWN'?'部分指标缺少数值':'已计分';return verdict(result?.judgment||'UNKNOWN');}
function planMetricValue(m){return m.unit==='score'?P.fmt(m.value)+'%':m.unit==='ms'?P.fmt(m.value/60000)+' 分钟':esc(m.value)+' / '+esc(m.unit);}
function runItem(i){if(planValueItem(i))return esc(i.name)+'：'+(Number.isFinite(i.value)?(i.unit==='ms'?P.fmt(i.value/60000)+' 分钟':i.unit==='score'?P.fmt(i.value)+'%':esc(i.value)):'缺少数值');return esc(i.name)+'：'+verdict(i.status);}

// ---- 页面 ----
function planView(){const plan=curPlan(),tab=plan?planTab:1;
 const title=plan?plan.id+(plan.batch?' · 批次 '+plan.batch.id:'')+' · '+plan.goal:'说需求，AI 出方案';
 const tabs=P.STEPS.map((s,i)=>btn(s,'plan-step',`data-step="${i+1}" ${planReach(plan,i+1)?'':'disabled'}`,i+1===tab?'selected':'')).join('');
 const body=tab===1?planStepNeed(plan):tab===2?planStepPlan(plan):tab===3?planStepTrial(plan):tab===4?planStepBatch(plan):planStepReport(plan);
 return `<div class="view-title"><div><h3>${esc(title)}</h3>${plan?`<p class="hint">${esc(planStateText(plan))}</p>`:''}</div>${btn('返回任务列表','back-tasks')}</div><div class="step-tabs plan-steps">${tabs}</div>${body}`;}

// ---- 读后反馈：读到了什么、理解成什么、还要人确认什么 ----
function planSourceList(sources){return sources.length?`<ul class="plan-sources">${sources.map(x=>x.ok?`<li><span class="plan-tag">已读取</span> 《${esc(x.title)}》 · ${x.kind==='table'?'表格':'文档'} · ${x.rows} 行 · 评分口径取自其中的《${esc(x.report)}》<small>${esc(x.short)}</small>${x.simulated?'<small class="plan-sim">原型不联网，没有真的读取这个链接；这里用合成的 7 个对象代替它的内容。真实产品里，平台以你的身份只读地读取，读不到会直接告诉你原因。</small>':''}
 <details><summary>每一列我是怎么用的</summary>${table(['列','我把它当作'],x.columns.map(c=>[esc(c[0]),esc(c[1])]))}</details></li>`:`<li><span class="plan-tag bad">读不了</span> ${esc(x.short)}<small>${esc(x.reason)}</small></li>`).join('')}</ul>`:'<p class="hint">需求里没有链接。对象清单取自你粘贴的表。</p>';}
function planReadingCard(plan,where){const r=plan.reading;if(!r||!aiOn())return '';
 return `<section class="ai-panel plan-reading" id="plan-reading"><div class="ai-panel-head"><strong>✦ 我先读了这些，再起草方案</strong><span class="ai-badge">AI 说明，不是评测结论</span></div>${planSourceList(r.sources)}
 <strong>我的理解</strong><dl>${r.understanding.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
 <strong>需要你确认或补充</strong><ul>${r.questions.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul>
 <p class="hint">${where===2?'理解有偏差？回到“① 说需求”改写后重新出方案，或在本页下方直接对 AI 说怎么改。这段说明是起草时生成的，之后的修改以下面的方案为准。':'这是起草方案时的理解。方案内容在“② 确认方案”。'}</p></section>`;}
function planStepNeed(plan){const locked=plan&&planLocked(plan),text=plan&&!planText?plan.text:planText;
 if(!aiOn()&&!plan)return `<div class="ux-info">AI 辅助已关闭，不能出方案。可以回到任务列表，用“＋ 登记需求”按六步手动完成；已有的方案和批次不受影响。</div>`;
 return `<p>把评测需求写下来，像交代给同事一样。清单在表格或文档里的，给链接就行：AI 先读需求和链接里的内容，再告诉你它读到了什么、理解成什么、还缺什么，然后起草一份评测方案给你确认。</p>
 <label class="field">评测需求<textarea id="plan-text" rows="13" ${locked||!aiOn()?'disabled':''} placeholder="评什么对象；对象清单在哪（给表格或文档的链接，或直接粘贴一张表）；怎么评分">${esc(text)}</textarea><small>对象清单两种给法都行：给清单的链接；或直接粘贴一张表，第一行是列名，列之间用“|”或制表符分开。</small></label>
 ${locked?'<div class="ux-info">方案已确认，需求原文只读。</div>':`<div class="actions">${btn('用示例需求','plan-sample')}${btn('示例：只给清单链接','plan-sample','data-kind="link"')}${aiOn()?btn(plan?'按这段需求重新出方案':'出方案','plan-draft','','primary'):''}</div>${plan?'<p class="hint">重新出方案会覆盖当前草稿里的确认和修改。</p>':''}`}
 ${planGaps?`<section class="ai-panel warn" id="plan-gaps"><div class="ai-panel-head"><strong>还不能出方案</strong></div><p>${planGaps.sources.length?'我读了你的需求，也试着读了里面的 '+planGaps.sources.length+' 个链接。':'我读了你的需求，里面没有链接。'}还缺下面的内容，补上后再点“出方案”。</p><ul>${planGaps.missing.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></section>`:plan?planReadingCard(plan,1):''}
 <p class="hint">原型中的 AI、读取链接、页面识别、网页操作和文件比对都由本地规则模拟，不联网，也不访问任何 Agent。示例是合成的 7 个对象。</p>`;}

function planObjectAction(plan,o){
 if(planLocked(plan))return o.decision?esc(P.DECISION[o.decision]):'—';
 const id=`data-id="${o.id}"`;if(o.decision)return `<div>${esc(P.DECISION[o.decision])}</div>${btn('撤销','plan-undo',id)}`;
 let h='';const cand=P.candidates(plan,o),pick=f=>`<select data-plan-cand="${o.id}" aria-label="${o.id} 的参照物">${opts(cand.map(x=>[x,x]),planCand[o.id]||f||cand[0])}</select>`;
 if(o.status==='dup'){const sug=aiOn()?P.suggestion(plan,o):null;
  if(sug)h+=`<div class="ai-sug"><span class="ai-badge mid">AI 建议</span> 改用“${esc(sug.file)}”<small>依据：${esc(sug.basis)}。由你决定。</small></div>`;
  h+=cand.length?pick(sug?.file)+btn('改用这个参照物','plan-decide',id+' data-decision="replace"'):'<small>材料目录里没有可以改用的文件，请材料提供人补交。</small>';}
 if(o.status==='missing'&&!P.refOf(o))h+=cand.length?pick()+btn('指定为替代参照物','plan-decide',id+' data-decision="substitute"')+'<small>替代参照物的结果带“材料受限”，不计入批次平均。</small>':'<small>等材料提供人补交参照物。</small>';
 if(o.status==='format')h+='<small>请材料提供人补交正确格式的文件。平台和 AI 不做格式转换。</small>';
 if(o.status==='broken')h+='<small>对象修复后重新出方案探测。</small>';
 if(P.testable(o)&&!o.title_ok&&!o.title_confirmed)h+=btn('确认是同一个对象','plan-title',id);
 return h+btn('暂不评测','plan-decide',id+' data-decision="skip"');}
function planObjectsCard(plan){const locked=planLocked(plan),c=planCounts(plan),cls={ready:'',dup:'warn',missing:'bad',format:'bad',broken:'bad'};
 const rows=plan.objects.map(o=>{const ref=P.refOf(o);return `<tr id="plan-row-${o.id}"><td><strong>${esc(o.id)}</strong> ${esc(o.name)}<small class="plan-url">${esc(o.url)}</small></td>
 <td>${o.slots.map(s=>`<div>${esc(s.label)} ← ${s.file?esc(s.file):`<span class="plan-bad">${s.wrong?esc(s.wrong)+'（类型不符）':'没有文件'}</span>`}</div>`).join('')}</td>
 <td>${ref?esc(ref):'<span class="plan-bad">没有参照物</span>'}${o.limited?' '+planTag('材料受限','warn'):''}${ref&&o.reference&&ref!==o.reference?'<small>清单里原填：'+esc(o.reference)+'</small>':''}</td>
 <td>${esc(P.OUTPUT[o.output]||'未识别')}</td>
 <td>${planTag(P.STATUS[o.status],cls[o.status])}${o.decision==='skip'?' '+planTag('暂不评测','off'):''}${o.reasons.length?'<small>'+esc(o.reasons.join(''))+'</small>':''}${!o.title_ok&&o.status==='ready'?'<small>页面标题是“'+esc(o.title)+'”，与清单名称不同'+(o.title_confirmed?'；已确认是同一个对象':'')+'</small>':''}</td>
 <td>${locked?esc(o.group):`<select data-plan-group="${o.id}" aria-label="${o.id} 的分组">${opts(plan.groups.map(g=>[g.id,g.id]),o.group)}</select>`}</td>
 <td>${planObjectAction(plan,o)}</td></tr>`;}).join('');
 return `<section class="plan-card" id="plan-card-objects"><h4>对象与材料${planMark(plan,'objects')}${!locked&&plan.marks.objects.status==='pending'?btn('确认这一项','plan-mark','data-key="objects"'):''}</h4>
 <p class="hint">${plan.objects.length} 个对象：可测 ${c.ready||0}${c.dup?'，待处理 '+c.dup:''}${c.missing?'，缺材料 '+c.missing:''}${c.format?'，格式不符 '+c.format:''}${c.broken?'，对象异常 '+c.broken:''}${c.skip?'，暂不评测 '+c.skip:''}。材料目录：${esc(plan.dir||'未填写')}。输入项来自对页面的只读识别，没有提交任务。</p>
 <div class="table-scroll plan-scroll"><table class="plan-objects"><thead><tr><th>对象</th><th>页面输入项 ← 输入文件</th><th>参照物</th><th>产物</th><th>齐套状态</th><th>分组</th><th>处理</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;}
function planGroupsCard(plan){const locked=planLocked(plan);
 return `<section class="plan-card" id="plan-card-groups"><h4>分组${planMark(plan,'groups')}${!locked&&plan.marks.groups.status==='pending'?btn('确认这一项','plan-mark','data-key="groups"'):''}</h4>
 <p class="hint">操作方式和评分口径相同的对象归为一组。每组只试评一个对象，同组其余对象用同一份配方。要调整，在上表改“分组”。</p>
 ${table(['分组','页面与产物','可测对象','试评对象','分组依据'],plan.groups.map(g=>{const ms=P.members(plan,g),all=plan.objects.filter(o=>o.group===g.id);return [esc(g.id),esc(g.name),ms.length?esc(ms.map(o=>o.id).join('、')):'没有可测对象'+(all.length?'（'+esc(all.map(o=>o.id).join('、'))+' 待处理或暂不评测）':''),esc(P.trialObject(plan,g)?.id||'—'),esc(g.reason)];}))}</section>`;}
function planScoringCard(plan){const locked=planLocked(plan),sc=plan.scoring,sum=P.total(sc),dis=locked?'disabled':'';
 return `<section class="plan-card" id="plan-card-scoring"><h4>评分口径</h4>
 <p class="hint">分数由“文档产物比对”评分器按下面的口径计算，AI 不给分。口径来自需求原文，待按报告原件核对。</p>
 <div><strong>维度与权重</strong>${planMark(plan,'weights')} ${!locked&&plan.marks.weights.status==='pending'?btn('确认这一项','plan-mark','data-key="weights"'):''}</div>
 <div class="plan-weights">${P.DIMS.map(([k,l])=>`<label>${esc(l)}（%）<input type="number" min="0" max="100" step="1" data-plan-weight="${k}" value="${esc(sc.weights[k])}" ${dis}></label>`).join('')}<span class="plan-sum ${sum===100?'':'bad'}">合计 ${esc(sum)}%${sum===100?'':'，应为 100%'}</span></div>
 <p class="hint">依据：${esc(plan.basis.weights)}。页面完整性单独展示，不计入综合准确率。参照物里没有某个维度的内容时，这个维度不计分，权重按比例分给其余维度。</p>
 <div><strong>效率线</strong>${planMark(plan,'limit')} ${!locked&&plan.marks.limit.status==='pending'?btn('确认这一项','plan-mark','data-key="limit"'):''}</div>
 <div class="plan-weights"><label>生成耗时上限（分钟）<input type="number" min="1" step="1" id="plan-limit" value="${esc(sc.limit)}" ${dis}></label><label>通过线（综合准确率 %，可不填）<input type="number" min="0" max="100" step="1" id="plan-pass" value="${sc.pass_line===null?'':esc(sc.pass_line)}" placeholder="不填" ${dis}></label></div>
 <p class="hint">依据：${esc(plan.basis.limit)}。超过效率线的对象照常评分，另标“超过效率线”。通过线由业务负责人填写，AI 不填；不填时报告只展示准确率，不给“通过／不通过”。${plan.pass_stated?'需求里提到了通过标准，请业务负责人确认后在这里填写。':''}</p>
 <p class="hint">缺陷等级：严重（内容或数据错误、整页缺失）、中等（局部内容不对）、轻微（版式和格式差异）。等级不参与综合准确率的计算。</p></section>`;}
function planProposal(plan,m,i){const p=m.proposal,open=p.state==='open'&&!planLocked(plan);
 return `<div class="ai-card"><strong>${esc(p.title)}</strong><div class="ai-kv"><span>改动前</span><span>${esc(p.before)}</span></div>${p.options.map((o,j)=>`<div class="plan-option"><span>${esc(o.label)}：<strong>${esc(o.detail)}</strong>${p.state==='adopted'&&p.chosen===j?' '+planTag('已采纳'):''}</span>${open?btn('采纳','plan-adopt',`data-msg="${i}" data-opt="${j}"`,'primary'):''}</div>`).join('')}<small>依据：${esc(p.basis)} · 建议记录 ${esc(p.log_id)}</small>${open?`<div class="actions">${btn('忽略','plan-ignore',`data-msg="${i}"`)}</div>`:p.state==='ignored'?'<div>'+planTag('已忽略','off')+'</div>':p.state==='open'?'<div>'+planTag('方案已确认，未采纳','off')+'</div>':''}</div>`;}
function planChatPanel(plan){if(!aiOn())return '';const locked=planLocked(plan),chips=locked?['还差什么','综合准确率怎么算','去掉材料受限标记']:['表格权重改成 50%','效率线改成 15 分钟','还差什么','A-06 为什么不能测','通过线设成 80 分'];
 const from=Math.max(0,plan.chat.length-10);
 return `<section class="ai-panel plan-chat" id="plan-chat"><div class="ai-panel-head"><strong>✦ 对 AI 说怎么改</strong><span class="hint">AI 只列出改动。你点“采纳”后才写入方案；也可以直接改上面的数字和选项。</span></div>
 <div class="ai-chip">${chips.map(q=>btn(esc(q),'plan-say',`data-q="${esc(q)}"`)).join(' ')}</div>
 <div class="ai-input"><input id="plan-chat-input" placeholder="例如：表格权重改成 50%" aria-label="对 AI 说怎么改方案">${btn('发送','plan-send','','primary')}</div>
 <div class="plan-talk" aria-live="polite">${plan.chat.slice(from).map((m,k)=>m.role==='user'?`<div class="ai-msg user">${esc(m.text)}</div>`:`<div class="ai-msg ai"><p>${esc(m.text)}</p>${m.proposal?planProposal(plan,m,from+k):''}</div>`).join('')}</div></section>`;}
const PLAN_ANCHOR=k=>k.startsWith('obj-')||k.startsWith('title-')?'plan-row-'+k.replace(/^(obj|title)-/,''):k==='mark-objects'||k==='none'?'plan-card-objects':k==='mark-groups'?'plan-card-groups':'plan-card-scoring';
function planTodo(plan){if(planLocked(plan))return `<div class="plan-todo ok"><strong>方案已确认</strong>：${esc(planPerson(plan.batch.confirmed_by))}，${esc(String(plan.batch.confirmed_at).slice(0,16).replace('T',' '))}。已生成批次 ${esc(plan.batch.id)} 和 ${Object.keys(plan.batch.tasks).length} 个任务。方案内容只读。</div>`;
 const list=P.pending(plan);return list.length?`<div class="plan-todo" id="plan-todo"><strong>确认方案前还要处理 ${list.length} 项</strong><ul>${list.map(x=>`<li>${esc(x.label)}${btn('定位','plan-focus',`data-key="${x.key}"`)}</li>`).join('')}</ul></div>`:`<div class="plan-todo ok" id="plan-todo"><strong>待确认项都处理完了。</strong>可以确认方案。确认后生成批次和任务，方案内容固定。</div>`;}
function planStepPlan(plan){const locked=planLocked(plan),anyRecipe=plan.groups.some(g=>g.recipe);
 return `<p>这是 AI 按你的需求起草的评测方案。带“AI 起草”标记的内容要你确认；不可测的对象要你决定怎么处理。此时没有生成任务，也没有发布任何资产。</p>
 ${planReadingCard(plan,2)}${planTodo(plan)}${planObjectsCard(plan)}${planGroupsCard(plan)}${planScoringCard(plan)}${planChatPanel(plan)}
 <div class="actions">${locked?btn('去试评','plan-step','data-step="3"','primary')+(anyRecipe?'':btn('退回方案修改','plan-reopen')):btn('确认方案','plan-confirm','','primary')}</div>
 ${locked&&!anyRecipe?'<p class="hint">退回后，已生成的任务撤销，已有的试评结果作废。</p>':''}`;}

function planTrialCard(plan,g){const ms=P.members(plan,g);if(!ms.length)return `<section class="plan-card"><h4>${esc(g.id)} · ${esc(g.name)}</h4><p class="hint">这一组没有可测对象。</p></section>`;
 const o=P.trialObject(plan,g),t=g.trial,who=planWho[g.id]||{},people=[['','请选择'],...M.members];
 let body=`<p class="hint">可测对象：${esc(ms.map(x=>x.id+' '+x.name).join('、'))}。试评对象：${esc(o.id)}。</p>`;
 if(!t)return `<section class="plan-card" id="plan-trial-${g.id}"><h4>${esc(g.id)} · ${esc(g.name)} ${planTag('待试评','warn')}</h4>${body}<p>试评会在执行节点上对 ${esc(o.id)} 实际操作一次，录下每一步，再把产物与参照物比对。原型里用合成结果代替。</p><div class="actions">${btn('试评 '+esc(o.id),'plan-trial',`data-group="${g.id}"`,'primary')}</div></section>`;
 const s=t.score,dims=P.DIMS.map(([k])=>s.dims[k]);
 body+=`<div class="plan-two"><div class="plan-steps-table"><strong>录下的操作步骤</strong>${table(['#','操作','页面目标','记录'],t.steps.map(x=>[x.no,esc(x.type),esc(x.target),esc(x.record)]))}<p class="hint">执行侧只拿到输入文件（${esc(o.slots.map(x=>x.file).join('、'))}）。参照物“${esc(P.refOf(o))}”只在评分侧使用，执行侧的请求和操作记录里没有它。</p></div>
 <div><strong>比对结果（评分器输出）</strong>${table(['维度','一致／参照物中的数量','准确率','权重'],[...dims.map(d=>[esc(d.label),d.applicable?d.matched+' / '+d.total:'参照物里没有',d.applicable?planPct(d.accuracy):'不计分',d.weight+'%']),['页面完整性',s.pages.matched+' / '+s.pages.total,planPct(s.pages.accuracy),'不计权重'],['生成耗时',P.fmt(s.duration)+' 分钟（效率线 '+esc(s.limit)+' 分钟）',s.over?planTag('超过效率线','warn'):'未超过','不计权重']])}
 <div class="plan-formula"><strong>综合准确率 ${planPct(s.overall)}</strong><br>${esc(s.formula)}</div>${o.limited?'<p>'+planTag('材料受限','warn')+' 参照物是替代文件，结果只供参考。</p>':''}</div></div>
 ${aiOn()?`<section class="ai-panel"><div class="ai-panel-head"><strong>✦ 差异说明</strong><span class="ai-badge">AI 说明，不是评分</span></div><ul>${t.explain.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul><p class="hint">结果不符合预期时，可以退回方案修改口径或分组，再重新试评。</p></section>`:''}`;
 if(g.recipe)return `<section class="plan-card" id="plan-trial-${g.id}"><h4>${esc(g.id)} · ${esc(g.name)} ${planTag('配方已保存')}</h4>${body}<div class="plan-todo ok">配方：${esc(g.recipe.name)} · v${g.recipe.version}。技术确认：${esc(planPerson(g.recipe.technical))}；业务确认：${esc(planPerson(g.recipe.business))}。本组 ${g.recipe.tasks.length} 个任务已冻结${ms.length>1?'；'+esc(ms.filter(x=>x.id!==t.object_id).map(x=>x.id).join('、'))+' 引用 '+esc(t.object_id)+' 的试评记录':''}。 ${btn('在资产中心查看配方','ai-open-asset',`data-id="${g.recipe.suite_version_id}"`)}</div></section>`;
 return `<section class="plan-card" id="plan-trial-${g.id}"><h4>${esc(g.id)} · ${esc(g.name)} ${planTag('已试评，待保存配方','warn')}</h4>${body}
 <h4>保存配方</h4><p class="hint">保存配方等于发布一个评测套件版本，需要技术确认和业务确认两个不同的人。保存后，本组材料登记为数据集和独立参考，本组任务冻结。</p>
 <div class="form-grid">${field('技术确认',`<select data-plan-who="${g.id}" data-role="technical">${opts(people,who.technical||'')}</select>`)}${field('业务确认',`<select data-plan-who="${g.id}" data-role="business">${opts(people,who.business||'')}</select>`)}</div>
 <div class="actions">${btn('保存配方','plan-save-recipe',`data-group="${g.id}"`,'primary')}${btn('重新试评','plan-trial',`data-group="${g.id}"`)}</div></section>`;}
function planStepTrial(plan){const groups=plan.groups.filter(g=>P.members(plan,g).length),saved=groups.filter(g=>g.recipe).length,any=saved>0;
 return `<p>每组试评一个对象。核对操作步骤和比对结果，没问题就保存为配方；同组其余对象直接用这份配方批量运行。</p>
 <div class="plan-todo ${saved===groups.length?'ok':''}"><strong>已保存 ${saved} / ${groups.length} 组配方。</strong>${saved===groups.length?'全部任务已冻结，可以批量运行。':'全部保存后才能批量运行。'}</div>
 ${plan.groups.map(g=>planTrialCard(plan,g)).join('')}
 <div class="actions">${saved===groups.length?btn('去批量运行','plan-step','data-step="4"','primary'):''}${any?'':btn('退回方案修改','plan-reopen')}</div>`;}

function planFlags(o,r){return [r?.score?.over?planTag('超过效率线','warn'):'',o.limited?planTag('材料受限','warn'):''].filter(Boolean).join(' ')||'—';}
function planStepBatch(plan){const s=P.summary(plan),todo=plan.objects.filter(P.testable),left=todo.filter(o=>!plan.results[o.id]),faults=todo.filter(o=>plan.results[o.id]?.state==='fault'),gaps=plan.objects.filter(o=>!P.testable(o));
 const stat=(n,l)=>`<div class="plan-stat"><b>${n}</b><span>${esc(l)}</span></div>`;
 const rows=plan.objects.map(o=>{const r=plan.results[o.id],sc=r?.score,tid=plan.batch.tasks[o.id],d=k=>sc?(sc.dims[k].applicable?planPct(sc.dims[k].accuracy):'不计分'):'—',df=r?.defects||[];
  return [`<strong>${esc(o.id)}</strong> ${esc(o.name)}`,esc(o.group),r?.state==='fault'?planTag('执行故障','bad')+'<small>第 '+r.attempts+' 次</small>':r?.state==='done'?planTag('已完成')+(r.attempts>1?'<small>第 '+r.attempts+' 次完成</small>':''):P.testable(o)?planTag('待运行','off'):planTag('未评测','off'),sc?'<strong>'+planPct(sc.overall)+'</strong>':'—',d('text'),d('table'),d('image'),sc?sc.pages.matched+'/'+sc.pages.total:'—',sc?P.fmt(sc.duration)+' 分钟':'—',planFlags(o,r),sc?df.filter(x=>x.status==='confirmed').length+' / '+df.filter(x=>x.status!=='removed').length:'—',
   (tid?btn('六步明细','plan-open-task',`data-id="${tid}"`):'')+(r?.state==='fault'?btn('重试','plan-retry',`data-id="${o.id}"`):'')];});
 return `<p>批量 = 一份方案 × ${todo.length} 个对象。每个对象一个任务，按各组的配方运行；分数由评分器计算。</p>
 <div class="plan-stats">${stat(s.total,'对象')}${stat(s.tasks,'任务')}${stat(s.done,'已完成')}${stat(s.fault,'执行故障')}${stat(s.gaps,'未评测')}${stat(s.over,'超过效率线')}${stat(s.limited,'材料受限')}${stat(s.average===null?'—':planPct(s.average),'平均综合准确率')}</div>
 <p class="hint">平均综合准确率只统计已完成、且不是材料受限的对象${s.average_n?'（'+s.average_n+' 个）':''}。${plan.scoring.pass_line===null?'方案没有设通过线，只展示准确率。':'通过线：综合准确率不低于 '+esc(plan.scoring.pass_line)+'%。'}</p>
 <div class="actions">${left.length?btn(s.done||s.fault?'运行剩余 '+left.length+' 个对象':'批量运行','plan-run','','primary'):''}${faults.length?btn('重试全部执行故障（'+faults.length+'）','plan-retry',''):''}${s.done?btn('导出结果表','plan-export')+btn('去确认缺陷清单与报告','plan-step','data-step="5"',left.length||faults.length?'':'primary'):''}</div>
 <div class="plan-batch">${table(['对象','分组','状态','综合准确率','文本','表格','图片','页面完整性','生成耗时','标记','缺陷<small>已确认／草稿</small>','操作'],rows)}</div>
 <h4>异常清单</h4>${faults.length?table(['对象','现象','处理'],faults.map(o=>[esc(o.id+' '+o.name),esc(plan.results[o.id].fault),btn('重试','plan-retry',`data-id="${o.id}"`)])):'<p class="hint">没有运行失败的对象。执行故障不计入质量结果，可以重试；每次尝试都保留。</p>'}
 <h4>缺口清单</h4>${gaps.length?table(['对象','没有评测的原因','处理决定'],gaps.map(o=>[esc(o.id+' '+o.name),esc(P.STATUS[o.status])+(o.reasons.length?'<small>'+esc(o.reasons.join(''))+'</small>':''),esc(P.DECISION[o.decision]||'')])):'<p class="hint">方案里的对象都生成了任务。</p>'}`;}

function planSummaryText(plan){const s=P.summary(plan),done=plan.objects.filter(o=>plan.results[o.id]?.state==='done'),normal=done.filter(o=>!o.limited),by=[...normal].sort((a,b)=>plan.results[b.id].score.overall-plan.results[a.id].score.overall),lines=[];
 lines.push('本批次方案里有 '+s.total+' 个对象，已完成评测 '+s.done+' 个'+(s.gaps?'，暂不评测 '+s.gaps+' 个':'')+(s.fault?'，执行故障待重试 '+s.fault+' 个':'')+'。');
 if(by.length)lines.push('综合准确率最高的是 '+by[0].id+' '+by[0].name+'（'+planPct(plan.results[by[0].id].score.overall)+'）'+(by.length>1?'，最低的是 '+by.at(-1).id+' '+by.at(-1).name+'（'+planPct(plan.results[by.at(-1).id].score.overall)+'）':'')+'；'+normal.length+' 个对象的平均值是 '+planPct(s.average)+'。');
 const over=done.filter(o=>plan.results[o.id].score.over);if(over.length)lines.push('超过效率线（'+plan.scoring.limit+' 分钟）的对象：'+over.map(o=>o.id+'（'+P.fmt(plan.results[o.id].score.duration)+' 分钟）').join('、')+'。');
 const lim=done.filter(o=>o.limited);if(lim.length)lines.push('材料受限的对象：'+lim.map(o=>o.id).join('、')+'。它们的参照物是替代文件，结果不计入平均值。');
 const sev=done.flatMap(o=>plan.results[o.id].defects.filter(d=>d.status==='confirmed'&&d.level==='严重').map(d=>o.id+'：'+d.text));if(sev.length)lines.push('已确认的严重缺陷：'+sev.join('；')+'。');
 const gaps=plan.objects.filter(o=>!P.testable(o));if(gaps.length)lines.push('未评测的对象：'+gaps.map(o=>o.id+'（'+(o.status==='ready'?P.DECISION.skip:P.STATUS[o.status])+'）').join('、')+'。');
 return lines;}
function planReportMd(plan){const r=plan.batch.report,s=r.summary;return ['# 批次报告 '+r.id,'','评测目标：'+plan.goal,'生成人：'+planPerson(r.created_by)+'；时间：'+String(r.created_at).slice(0,16).replace('T',' '),'评分口径：'+P.wtext(r.scoring.weights)+'；效率线 '+r.scoring.limit+' 分钟；'+(r.scoring.pass_line===null?'未设通过线':'通过线 '+r.scoring.pass_line+'%'),'',
 '## 汇总','对象 '+s.total+' 个；已完成 '+s.done+' 个；未评测 '+s.gaps+' 个；执行故障 '+s.fault+' 个。','平均综合准确率：'+(s.average===null?'无':P.fmt(s.average)+'%')+'（'+s.average_n+' 个对象，不含材料受限）。','',
 '## 各对象结果','| 编号 | 对象 | 分组 | 状态 | 综合准确率 | 标记 |','|---|---|---|---|---|---|',...r.rows.map(x=>'| '+[x.object_id,x.name,x.group,x.state,x.overall===null?'—':P.fmt(x.overall)+'%',[x.over?'超过效率线':'',x.limited?'材料受限':''].filter(Boolean).join('、')||'—'].join(' | ')+' |'),'',
 '## 已确认的缺陷',...(r.defects.length?r.defects.map(d=>'- '+d.object_id+'【'+d.level+'】'+d.text+'（'+d.basis+'）'):['（没有已确认的缺陷）']),'','## 未评测的对象',...(r.gaps.length?r.gaps.map(g=>'- '+g.object_id+' '+g.name+'：'+g.reason+'。'+g.detail):['（无）']),'',r.note,''].join('\n');}
function planStepReport(plan){const done=plan.objects.filter(o=>plan.results[o.id]?.state==='done'),r=plan.batch.report,all=done.flatMap(o=>plan.results[o.id].defects),pend=all.filter(d=>d.status==='pending').length,conf=all.filter(d=>d.status==='confirmed').length;
 const cards=done.map(o=>{const res=plan.results[o.id],list=res.defects;return `<section class="plan-card" id="plan-defects-${o.id}"><h4>${esc(o.id)} ${esc(o.name)} · 综合准确率 ${planPct(res.score.overall)} ${planFlags(o,res)==='—'?'':planFlags(o,res)}${list.some(d=>d.status==='pending')?btn('确认本对象全部缺陷','plan-defect-all',`data-id="${o.id}"`):''}</h4>
  ${list.length?table(['等级','缺陷','依据','状态','操作'],list.map(d=>[esc(d.level),esc(d.text),esc(d.basis),d.status==='confirmed'?planTag('已确认'):d.status==='removed'?planTag('已删除','off'):'<span class="ai-badge pending">AI 起草 · 待确认</span>',d.status==='pending'?btn('确认','plan-defect',`data-id="${o.id}" data-df="${d.id}" data-to="confirmed"`)+btn('删除','plan-defect',`data-id="${o.id}" data-df="${d.id}" data-to="removed"`):btn('撤回','plan-defect',`data-id="${o.id}" data-df="${d.id}" data-to="pending"`)])):`<p class="hint">${res.defects_off?'运行时 AI 辅助已关闭，没有缺陷清单草稿。差异明细在六步明细的运行记录里。':'评分器没有输出需要归并的差异。'}</p>`}</section>`;}).join('');
 return `<p>评分器输出差异明细，AI 把差异归并成缺陷条目并建议等级。你逐条确认或删除；只有确认过的缺陷进入报告。</p>
 <div class="plan-todo ${pend?'':'ok'}"><strong>缺陷清单：已确认 ${conf} 条，待确认 ${pend} 条。</strong>${pend?'待确认的缺陷不会进入报告。':''}</div>${cards}
 ${aiOn()?`<section class="ai-panel"><div class="ai-panel-head"><strong>✦ 批次摘要</strong><span class="ai-badge">AI 生成，不是评测结论</span>${aiBtn(plan.batch.ai_summary?'重新起草':'起草批次摘要','plan-summary')}</div>${plan.batch.ai_summary?'<div class="ai-summary">'+plan.batch.ai_summary.map(x=>esc(x)).join('<br>')+'</div><p class="hint">摘要只复述上面的数字和已确认的缺陷，不给“通过／不通过”。</p>':'<p class="hint">按批次结果和已确认的缺陷起草一段摘要，供你写报告时参考。</p>'}</section>`:''}
 <div class="actions">${btn(r?'重新生成批次报告':'生成批次报告','plan-report','','primary')}${btn('导出结果表','plan-export')}${r?btn('下载报告','plan-report-download'):''}</div>
 ${r?`<section class="plan-report" id="plan-report"><h4>批次报告 ${esc(r.id)}</h4><p>生成人：${esc(planPerson(r.created_by))}；口径：${esc(P.wtext(r.scoring.weights))}；效率线 ${esc(r.scoring.limit)} 分钟；${r.scoring.pass_line===null?'未设通过线，只展示准确率':'通过线 '+esc(r.scoring.pass_line)+'%'}。</p>
 <p>对象 ${r.summary.total} 个；已完成 ${r.summary.done} 个；未评测 ${r.summary.gaps} 个。平均综合准确率 ${r.summary.average===null?'—':planPct(r.summary.average)}（${r.summary.average_n} 个对象，不含材料受限）。</p>
 ${table(['对象','分组','状态','综合准确率','标记'],r.rows.map(x=>[esc(x.object_id+' '+x.name),esc(x.group),esc(x.state),x.overall===null?'—':planPct(x.overall),[x.over?planTag('超过效率线','warn'):'',x.limited?planTag('材料受限','warn'):''].filter(Boolean).join(' ')||'—']))}
 <strong>已确认的缺陷（${r.defects.length} 条）</strong>${r.defects.length?table(['对象','等级','缺陷','依据'],r.defects.map(d=>[esc(d.object_id),esc(d.level),esc(d.text),esc(d.basis)])):'<p class="hint">生成报告时没有已确认的缺陷。</p>'}
 ${r.rows.some(x=>x.limited)?'<p><strong>材料受限：</strong>'+esc(r.rows.filter(x=>x.limited).map(x=>x.object_id).join('、'))+' 的参照物是替代文件，单独列出，不计入平均。</p>':''}
 ${r.gaps.length?'<strong>未评测的对象</strong>'+table(['对象','原因'],r.gaps.map(g=>[esc(g.object_id+' '+g.name),esc(g.reason)+'<small>'+esc(g.detail)+'</small>'])):''}<p class="hint">${esc(r.note)}每个对象的任务报告和业务验收在六步明细的第⑥步。</p></section>`:''}`;}

// ---- 对话：AI 只列出改动，采纳由人完成 ----
function planTalk(q){const plan=curPlan();q=String(q||'').trim();if(!plan||!q)return null;if(!aiOn())throw Error('AI 辅助已关闭');
 let r=P.chat(plan,q);if(r.fallback)return null;
 if(r.proposal&&planLocked(plan))r={reply:'方案已确认，内容固定。要改'+({weights:'权重',limit:'效率线',skip:'对象范围',move:'分组'}[r.proposal.kind])+'，先退回方案（还没有保存配方时可以退回）。'};
 const msg={role:'ai',text:r.reply};
 if(r.denied)aiLog({scene:'评测方案 · 对话',target:plan.id,path:'',output:r.denied.output,basis:r.denied.basis,confidence:'',decision:'denied'});
 if(r.proposal)msg.proposal={...r.proposal,state:'open',log_id:aiLog({scene:'评测方案 · 对话修改',target:plan.id,path:r.proposal.title,output:r.proposal.before+' → '+r.proposal.options.map(o=>o.detail).join(' 或 '),basis:r.proposal.basis,confidence:'',decision:'generated'})};
 plan.chat.push({role:'user',text:q},msg);if(plan.chat.length>40)plan.chat.splice(0,plan.chat.length-40);return msg;}
function planAnswer(q){const plan=curPlan();if(!plan||planTab<2)return null;const m=planTalk(q);if(!m)return null;return '<p>'+esc(m.text)+'</p>'+(m.proposal?'<p>改动列在方案页的“对 AI 说怎么改”里，点“采纳”后才写入方案。</p>':'');}
function planAiContext(){const plan=curPlan();return {key:'plan-'+(plan?planTab:1),label:'评测任务 › 说需求出方案 › '+P.STEPS[(plan?planTab:1)-1]+(plan?' · '+plan.id:'')};}
function planQuick(ctx){return ctx.key==='plan-2'?[['还差什么','还差什么？'],['表格权重改成 50%','表格权重改成 50%'],['综合准确率怎么算','综合准确率怎么算？']]:ctx.key.startsWith('plan-')?[['综合准确率怎么算','综合准确率怎么算？']]:[];}
Object.assign(AI_NEXT,{
 'tasks':'同一类对象要评很多个时，点“说需求，AI 出方案”：写下需求，给出对象清单或清单的链接，我先读完再起草方案给你确认。只评一个对象，或想逐步配置，点“＋ 登记需求”。',
 'plan-1':'写下评什么对象、怎么评分。对象清单给链接就行（表格或文档），也可以直接粘贴一张表。点“出方案”后我先读需求和链接，再告诉你读到了什么、理解成什么、还缺什么。可以先点“示例：只给清单链接”看看。',
 'plan-2':'逐项处理页面顶部列出的待确认项：确认带“AI 起草”标记的内容，给不可测的对象选处理方式。要改口径可以直接改数字，也可以对我说。全部处理完后由你点“确认方案”。',
 'plan-3':'每组点“试评”，核对录下的操作步骤和各维度比对结果。没问题就选技术确认和业务确认两个不同的人，保存配方。结果不对可以退回方案修改。',
 'plan-4':'点“批量运行”。执行故障的对象可以重试；每一行可以打开六步明细看冻结配置、运行记录和报告。',
 'plan-5':'逐条确认或删除缺陷清单草稿，然后生成批次报告、导出结果表。每个对象的业务验收在六步明细的第⑥步。'});

function planFlash(id){const el=$(id);if(!el)return;el.scrollIntoView?.({block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600);}
function planNeed(){const plan=curPlan();if(!plan)throw Error('请先出方案');return plan;}
function planDraftOnly(plan){if(planLocked(plan))throw Error('方案已确认，内容只读。要修改请先退回方案');}
function planTouch(plan,k,how){const m=plan.marks[k];if(!m)return;m.status=how;m.by=PLAN_OWNER;m.at=aiNow();}
function planRunOne(plan,o){const r=P.runObject(state,plan,o.id);if(r.state==='done'&&!r.defects_checked){r.defects_checked=true;if(!aiOn()){r.defects=[];r.defects_off=true;}else if(r.defects.length)aiLog({scene:'评测方案 · 缺陷清单草稿',target:plan.batch.id+' · '+o.id,path:'',output:'起草 '+r.defects.length+' 条缺陷：'+r.defects.map(d=>'【'+d.level+'】'+d.text).join('；'),basis:'评分器输出的差异明细',confidence:'',decision:'generated'});}return r;}
Object.assign(actions,{
 'asset-shortcut':b=>{sync();assetKind=b.dataset.kind;page='assets';render();},
 'candidate-open':()=>{page='candidate';render();},
 'candidate':b=>{candidateAction(b.dataset.command);render();}
});
// 手动修改：改过的起草项标为“已人工修改”。
$('p01').addEventListener('change',e=>{if(page!=='plan')return;const el=e.target,plan=curPlan();
 if(el.dataset.planCand){planCand[el.dataset.planCand]=el.value;return;}
 if(el.dataset.planWho){(planWho[el.dataset.planWho]||={})[el.dataset.role]=el.value;return;}
 if(!plan||planLocked(plan))return;
 try{
  if(el.dataset.planWeight){plan.scoring.weights[el.dataset.planWeight]=el.value===''?NaN:+el.value;planTouch(plan,'weights','edited');}
  else if(el.id==='plan-limit'){plan.scoring.limit=+el.value;planTouch(plan,'limit','edited');}
  else if(el.id==='plan-pass'){plan.scoring.pass_line=el.value===''?null:+el.value;}
  else if(el.dataset.planGroup){const o=plan.objects.find(x=>x.id===el.dataset.planGroup);o.group=el.value;planTouch(plan,'groups','edited');}
  else return;
  persist();render();
 }catch(err){tell(err.message);}});
$('p01').addEventListener('input',e=>{if(page==='plan'&&e.target.id==='plan-text')planText=e.target.value;});
$('p01').addEventListener('keydown',e=>{if(e.target.id==='plan-chat-input'&&e.key==='Enter'&&!e.isComposing){e.preventDefault();try{actions['plan-send']();}catch(err){tell(err.message);}}});

document.querySelectorAll('[data-start-profile]').forEach(b=>b.addEventListener('click',()=>{newDraft(b.dataset.startProfile);$('prototype').scrollIntoView();}));
// R14 review revision. All data below belongs to the offline prototype.
function objectFamily(connection){
 const key=connection?.starter||'';
 if(key.startsWith('pet')||/车载/.test(connection?.name||''))return 'pet';
 if(key==='rag'||/知行/.test(connection?.name||''))return 'rag';
 return 'office';
}
function publishedCaseSets(connection){
 return CaseUX.sets(state).filter(set=>set.status==='published'&&set.object_key===objectFamily(connection));
}
function caseSetMembers(set){
 return set.published_members||CaseUX.members(state,set);
}
function selectedCaseSets(t){
 const ids=t.case_set_version_ids?.length?t.case_set_version_ids:[t.asset_bindings?.case_set_version_id].filter(Boolean);
 return ids.map(id=>CaseUX.sets(state).find(set=>set.id===id));
}
function validateCaseSets(t){
 if(t.suiteError)throw Error('请重选套件或明确保留原配置');
 const connection=state.connections.find(c=>c.version_id===t.connection_id);
 for(const set of selectedCaseSets(t)){
  if(!set||set.status!=='published')throw Error('用例集固定版本不可用，请选择已发布版本');
  if(set.object_key!==objectFamily(connection))throw Error(set.name+' v'+set.version+'（'+set.id+'）与评测对象不一致，请重新选择');
  if(!caseSetMembers(set).length)throw Error('所选用例集没有成员');
 }
}
function caseSetSelector(t){
 const connection=state.connections.find(c=>c.version_id===t.connection_id);
 const selected=t.frozen?.asset_bindings||t.asset_bindings||{};
 const choices=publishedCaseSets(connection);
 return field('用例集固定版本',`<select id="binding-case_set_version_id" ${t.frozen?'disabled':''}>${opts([['','不使用用例集'],...choices.map(s=>[s.id,s.name+' · v'+s.version+' · '+series(s)+' · '+caseSetMembers(s).length+' 条'])],selected.case_set_version_id||'')}</select>`,
 choices.length?'只使用数据集时可留空。所选版本的成员会进入冻结清单。':'暂无已发布用例集。请先在用例集内完成内容确认与发布。');
}
function caseManifestView(t){
 const sets=t.frozen?.case_sets||selectedCaseSets(t).filter(Boolean).map(set=>({
  id:set.id,series:series(set),name:set.name,version:set.version,members:caseSetMembers(set)
 }));
 if(!sets.length)return '<p>本任务直接使用数据集。</p>';
 return '<h4>用例集与展开成员</h4>'+sets.map(set=>`<p>${esc(set.name)} · v${set.version} · ${set.members.length} 条 · ${esc(set.series||series(set))}</p>${table(['用例编号','标题'],set.members.map(c=>[esc(c.spec?.source_case_id||c.spec?.case_id||c.id),esc(c.name)]))}`).join('');
}
function suiteSetEditor(){
 const ids=catalogDraft.spec.case_set_version_ids||[];
 return field('用例集固定版本（可多选）',`<select id="suite-case-sets" multiple>${opts(CaseUX.sets(state).filter(s=>s.status==='published').map(s=>[s.id,s.name+' · v'+s.version+' · '+series(s)+' · '+caseSetMembers(s).length+' 条']),'').replace(/<option value="([^"]+)"/g,(tag,id)=>tag+(ids.includes(id)?' selected':''))}</select>`,'数据集和用例集各自保存固定版本；冻结时列出用例集和成员。');
}
const originalResolve=C.resolve;
C.resolve=(st,t)=>{
 const result=originalResolve(st,t);
 try{validateCaseSets(t);}catch(error){result.errors.push(error.message);result.c.binding_errors=result.errors;}
 return result;
};
const originalFreeze=C.freeze;
C.freeze=(st,t)=>{
 validateCaseSets(t);
 const legacyTask=M.copy(t);
 delete legacyTask.asset_bindings.case_set_version_id;
 const plan=originalFreeze(st,legacyTask);
 plan.case_sets=selectedCaseSets(t).filter(Boolean).map(set=>({
  id:set.id,series:series(set),digest:set.digest||C.hash(summary(set)),name:set.name,version:set.version,members:M.copy(caseSetMembers(set))
 }));
 plan.asset_bindings.case_set_version_id=t.asset_bindings.case_set_version_id||'';
 plan.execution_plan.case_sets=M.copy(plan.case_sets);
 return plan;
};
// Legacy suites are translated to container references when selected.
const originalUseSuite=C.useSuite;
C.useSuite=(st,t,id,unitId)=>{
 const suite=C.entry(st,id);
 const connection=st.connections.find(c=>c.version_id===t.connection_id);
 let setIds=suite.spec.case_set_version_ids;
 if(!setIds){
  setIds=[];
  for(const caseId of suite.spec.case_versions||[]){
   const member=C.entry(st,caseId);
   const owner=CaseUX.sets(st).find(s=>s.member_ids.includes(member?.id));
   if(!owner||owner.status!=='published')throw Error('该历史套件的用例集尚未发布，请先发布用例集并修订套件引用');
   if(!setIds.includes(owner.id))setIds.push(owner.id);
  }
 }
 const original=t;
 t=M.copy(original);
 const clean=M.copy(st);
 const cleanSuite=C.entry(clean,id);
 cleanSuite.spec.case_versions=[];
 originalUseSuite(clean,t,id,unitId);
 t.case_set_version_ids=[...setIds];
 t.asset_bindings.case_set_version_id=setIds[0]||'';
 delete t.asset_bindings.case_version_id;
 validateCaseSets(t);
 delete original.suiteError;
 delete t.suiteError;
 return Object.assign(original,t);
};
// Case set publishing is an explicit user action with two confirmations.
const originalSetView=CaseUX.view;
CaseUX.view=(st,w)=>{
 let html=originalSetView(st,w);if(w.workspace==='set'&&CaseUX.sets(st).find(s=>s.id===w.setId)?.object_key==='office')html+=`<div class="ux-card"><h3>Office 文件生成</h3><p>准备数据集中的生成需求、输入与独立参考，走查固定页面及模型裁判。用例仅引用样本。</p>${btn('Office 文件生成','l6-open')}</div>`;
 if(w.workspace!=='set')return html;
 const set=CaseUX.sets(st).find(s=>s.id===w.setId);
 if(set.status==='published')return html+'<p>v'+set.version+' 已发布。编辑、删除或导入会生成新版本草稿。</p>';
 return html+`<section class="ux-card"><h3>发布用例集 v${set.version}</h3>
 <p>确认本版本的成员、编号、标题及预期；发布后可在任务和套件选择。</p>
 <label><input id="set-tech" type="checkbox"> 演示评测负责人确认</label>
 <label><input id="set-business" type="checkbox"> 演示业务负责人确认</label>
 ${btn('发布用例集版本','set-publish','','primary')}</section>`;
};
actions['set-publish']=()=>{
 const set=CaseUX.sets(state).find(s=>s.id===W.state(state).setId);
 const members=CaseUX.members(state,set);
 if(!members.length||members.some(c=>!c.name?.trim()))throw Error('请补齐用例成员和标题');
 const ids=members.map(c=>c.spec?.source_case_id).filter(Boolean);
 if(new Set(ids).size!==ids.length)throw Error('同一版本内用例编号重复');
 if(!$('set-tech')?.checked||!$('set-business')?.checked)throw Error('需要评测负责人和业务负责人分别确认');
 set.digest=C.hash(summary(set));set.status='published';set.published_members=M.copy(members);
 notice='已发布 '+set.name+' v'+set.version;
 persist();render();
};
// Failed run retention captures provenance and always requires a container.
let retention=null;
function retentionPlan(){
 const run=task.runs.find(r=>r.id===retention?.runId);
 return (task.plans||[]).find(p=>p.id===run?.plan_id)||task.frozen;
}
function retentionTargets(kind){
 if(kind==='case')return CaseUX.sets(state).filter(s=>s.object_key===objectFamily(retentionPlan().connection));
 return [...state.assets.filter(a=>a.kind==='dataset'&&a.purpose!=='calibration'),
 ...(state.retained_datasets||[])].filter(a=>JSON.stringify(a.definition?.fields)===JSON.stringify(retentionPlan().dataset.definition?.fields));
}
function retentionView(){
 if(!retention)return '';
 const label=retention.kind==='case'?'用例集':'数据集';
 const targets=retentionTargets(retention.kind);
 return `<section class="ux-card" id="retention-panel"><h3>加入${label}</h3>
 <p>保留来源任务、冻结方案和运行记录，生成待确认草稿。</p>
 ${field('目标容器',select('retain-target',[['','请选择'],['new','新建'+label],...targets.map(s=>[s.version_id||s.id,s.name+' · v'+(s.version||1)+(retention.kind==='case'?' · '+series(s)+' · '+s.member_ids.length+' 条':'')+(s.status==='published'?' · 已发布':' · 草稿')])],retention.target||''))}
 ${field('新容器名称',input('retain-name',retention.name||'','新建时必填'))}
 ${retention.kind==='case'?field('用例编号（可空）',input('retain-number',retention.number||''))+field('标题 *',input('retain-title',retention.title||''))+field('操作步骤',input('retain-action',retention.action||''))+field('预期动作',input('retain-expected',retention.expected||'')):''}
 <p>选择已发布容器会创建新版本草稿，原任务继续引用旧版本。问题、输入文件和回答保存在数据集；用例保留样本引用。</p>
 ${btn('确认加入','retain-save','','primary')}${btn('取消','retain-cancel')}</section>`;
}
actions['retain-open']=button=>{
 const run=task.runs.find(r=>r.id===button.dataset.id);
 if(!run)throw Error('未找到来源运行，请重新选择失败记录');
 const plan=(task.plans||[]).find(p=>p.id===run.plan_id)||task.frozen;
 const sample=plan?.dataset.records.find(s=>s.sample_id===run.sample_id);
 const failed=(run.result.items||[]).find(item=>item.status==='FAIL'||item.verdict==='FAIL');
 retention={runId:run.id,kind:button.dataset.kind,target:'',name:'',
  title:button.dataset.kind==='case'?(failed?.name?.trim()||'失败记录 · '+(sample?.source_sample_id||run.sample_id)):'',
  number:button.dataset.kind==='case'?String(failed?.source_case_id||run.source_case_id||''):''};
 render();
};
actions['retain-cancel']=()=>{retention=null;render();};
actions['retain-save']=()=>{
 const target=$('retain-target').value;
 if(!target)throw Error('请选择已有容器或新建容器');
 const name=$('retain-name').value.trim();
 if(target==='new'&&!name)throw Error('请填写新容器名称');
 const run=task.runs.find(r=>r.id===retention.runId);
 const plan=(task.plans||[]).find(p=>p.id===run.plan_id)||task.frozen;
 const sample=plan.dataset.records.find(s=>s.sample_id===run.sample_id);
 const provenance={task_id:task.id,plan_id:plan.id,run_id:run.id,sample_id:sample.sample_id};
 const kind=retention.kind;
 const containers=kind==='case'?CaseUX.sets(state):state.retained_datasets||[];
 const receipt=state.retention_receipts?.find(r=>r.source.run_id===run.id&&r.kind===kind&&
   (target==='new'?r.createdName===name:r.container_id===target||r.selected===target||
     (kind==='case'&&containers.some(x=>x.id===target&&series(x)===r.series))));
 const existing=containers.find(x=>x.id===(receipt?.container_id||target));
 const row=existing&&(kind==='case'?CaseUX.members(state,existing).find(c=>c.spec?.source_run?.run_id===run.id):
   existing.records.find(c=>c.source_run?.run_id===run.id));
 if(row){
   notice='已加入「'+existing.name+'」，已定位已有记录 '+(row.name||row.sample_id)+'，未重复新增';
   if(kind==='case'){
    Object.assign(W.state(state),{workspace:'set',setId:existing.id,search:'',started:false,completed:null,notice});
    page='case-workbench';
   }else{
    d=existing;values={};editStep=2;page='editor';mode='single';preview=null;recordIndex=d.records.indexOf(row);
   }
   retention=null;persist();render();return;
 }
 if(target!=='new'&&!retentionTargets(kind).some(x=>(x.version_id||x.id)===target))throw Error('目标已变化，请重新选择');
 let saved;
 if(retention.kind==='case'){
  const title=$('retain-title').value.trim(),number=$('retain-number').value.trim();
  if(!title)throw Error('请填写标题');
  const source=CaseUX.sets(state).find(s=>s.id===target);
  if(source&&CaseUX.members(state,source).some(c=>number&&c.spec?.source_case_id===number))throw Error('该用例编号已存在，请取消后编辑原用例或使用其他编号');
  saved=source||{id:M.uid('set'),name,version:1,status:'draft',object_key:objectFamily(plan.connection),member_ids:[],meta_ready:true};
  if(source?.status==='published'){
   saved={...M.copy(source),id:M.uid('set'),status:'draft',version:Math.max(...CaseUX.sets(state).filter(s=>series(s)===series(source)).map(s=>s.version||1))+1,previous_version_id:source.id};
   saved.member_ids=CaseUX.members(state,source).map(member=>{
    const copy=C.create('case');copy.name=member.name;copy.spec=M.copy(member.spec);copy.spec.case_id=member.spec?.case_id||member.id;copy.source=member.source;
    state.catalog_drafts.push(copy);return copy.id;
   });
   delete saved.published_members;
  }
  if(!source||source!==saved)state.case_sets.unshift(saved);
  const member=C.create('case');member.name=title;member.source='来自运行 '+run.id;
  member.spec.source_case_id=number;member.spec.source_namespace=saved.id;
  member.spec.sample_refs=[{dataset_version_id:plan.dataset.version_id,sample_id:sample.sample_id}];
  member.spec.manual_steps=[{step_id:'step-1',action_text:$('retain-action').value.trim()}];
  member.spec.inline_expected={steps:[{step_id:'step-1',text:$('retain-expected').value.trim()}]};
  member.spec.source_run=provenance;
  state.catalog_drafts.push(member);saved.member_ids.push(member.id);
  const w=W.state(state);Object.assign(w,{workspace:'set',setId:saved.id,search:'',notice:'',started:false,completed:null});
  page='case-workbench';
 }else{
  const source=retentionTargets('dataset').find(s=>(s.version_id||s.id)===target);
  saved=M.copy(source||plan.dataset);
  if(!source||source.status==='published'){
   saved.id=source?.id||M.uid('asset');saved.parent_version_id=source?.version_id||null;
   saved.version=(source?.version||0)+1;saved.status='draft';delete saved.version_id;
   if(!source)saved.records=[];
  }
  saved.name=source?.name||name;
  if(source?.status==='published'){
   const reference=C.entry(state,source.reference_version_id);
   saved.records=saved.records.map(record=>({...record,expected:M.copy(M.referenceFor(reference,record.sample_id).expected)}));
  }
  const row=M.copy(sample);row.sample_id=M.uid('sample');row.source_sample_id='';
  row.expected=M.copy(M.referenceFor(plan.reference,sample.sample_id).expected);
  row.source_run=provenance;row.observed_output=M.copy(run.actual||run.raw);
  saved.records.push(row);saved.source='运行失败沉淀 '+run.id;
  saved.applied_fields=M.copy(saved.definition.fields);saved.mapping=M.defaultImport(saved.definition.fields);
  state.retained_datasets||=[];
  const index=state.retained_datasets.findIndex(x=>x.id===saved.id);
  if(index<0)state.retained_datasets.push(saved);else state.retained_datasets[index]=saved;
  d=saved;values={};editStep=2;page='editor';mode='single';preview=null;
 }
 (state.retention_receipts||=[]).push({kind,selected:target,createdName:target==='new'?name:null,container_id:saved.id,series:kind==="case"?series(saved):null,source:provenance});
 retention=null;notice='已加入 '+saved.name+' v'+saved.version+' 草稿';persist();render();
};

const demoPeople = {
 evaluator:{role:'technical',name:'演示评测负责人',person:'E'},
 business:{role:'business',name:'演示业务负责人',person:'B'},
 subject:{role:'technical',name:'被测系统技术负责人',person:'S',subject:true}
};
function newR14(revision=1,recipe=null){
 return {revision,recipe,scenario:'ready',draft:false,confirmed:false,choice:null,preflight:null,signatures:{},assetApprovals:{},frozen:[],result:[],events:[],message:''};
}
let r14=newR14();
function batchBlock(s,name){
 if(name==='对象 A')return '';
 if(name!=='对象 B')return '不属于本组';
 return {ready:'',permission:'权限撤销',budget:'试评与运行预算不足',mismatch:'页面与配方不匹配',qualification:'适配器未获资格'}[s.scenario]??'资格未核实';
}
function candidateAction(cmd){
 const s=r14;
 const record=(action,detail)=>s.events.push({action,detail,actor:'演示人工操作者',at:new Date().toISOString(),revision:s.revision});
 function check(ok,message){if(!ok)s.message=message;return ok;}
 s.message='';
 if(cmd==='reset'){
  const newer=newR14(s.revision+1);
  newer.previous=s.source||s.previous;
  newer.events=[...s.events];
  newer.archived=[...(s.archived||[]),{revision:s.revision,choice:s.choice,frozen:s.frozen,results:s.result}];
  r14=newer;
  return;
 }
 if(cmd==='draft'){if(!s.draft){s.draft=true;record('草案已生成','由演示方案 Agent 起草');}return;}
 if(cmd==='confirm'){
  if(check(s.draft,'先生成草案。')&&!s.confirmed){s.confirmed=true;record('人工确认方案','确认当前方案修订');}return;
 }
 if(!check(s.confirmed,'方案尚未由人确认。'))return;
 if(s.frozen.length&&cmd!=='run')return;
 if(cmd==='revoke'&&s.choice?.representative==='对象 B'){
  s.scenario='permission';
  cmd='preflight';
 }
 if(s.choice?.kind==='TRIALED'){
  const rep=s.choice.representative;
  const reason=batchBlock(s,rep)||s.preflight?.find(t=>t.name===rep)?.reason;
  if(reason){
   record('组证据失效',rep+' / '+s.choice.ref+' / '+reason+'，已撤销本组引用及双方确认');
   s.choice=null;s.signatures={};s.preflight=null;s.failed=false;
   s.message=rep+' '+reason+'。原组证据失效，双方确认已清除。请改选合格代表重新试评或明示跳过，再预检并重新确认。';
   return;
  }
 }
 if(cmd==='trial'||cmd==='skip'){
  if(!check(!s.frozen.length&&!s.choice,'当前修订已有试评选择或已冻结，请建立新修订。'))return;
  const representative=document.querySelector('#r14-representative')?.value;
  if(cmd==='trial'&&!check(Boolean(representative),'请选择代表对象并人工核对。'))return;
  if(cmd==='skip'&&!check(document.querySelector('#r14-skip-ack')?.checked,'请勾选知悉跳过影响。'))return;
  if(cmd==='trial'&&batchBlock(s,representative)){
   s.message=representative+' '+batchBlock(s,representative)+'，不能代表本组，未生成试评证据。请改选合格对象或明示跳过。';
   record('拒绝代表试评',s.message);return;
  }
  s.attempt=(s.attempt||0)+1;
  s.choice=cmd==='trial'?{kind:'TRIALED',representative,ref:'TRIAL-G1-R'+s.revision+'-T'+s.attempt}:{kind:'SKIPPED',ref:null};
  record(cmd==='trial'?'组试评已记录':'用户已跳过',cmd==='trial'?representative+' / '+s.choice.ref:'无试评证据；其余门禁有效');
  return;
 }
 if(cmd==='reject'){
  const proposed=demoPeople.subject;
  if(proposed.subject){record('拒绝确认','被测方临时禁任（模拟服务端复验）');s.message='已拒绝被测系统技术负责人确认；审计已记录。';}
  return;
 }
 if(cmd==='reuse'&&s.failed&&s.previous&&!s.frozen.length){
  s.recipe=s.previous.id;s.source=s.previous;s.failed=false;
  s.signatures={};s.preflight=null;
  record('明确沿用旧版',s.recipe+' 来源 R'+s.source.rev+'，重新预检');
  cmd='preflight';
 }
 if(cmd==='preflight'){
  if(!check(!s.frozen.length&&s.choice,'请选择试评或跳过；已冻结须建立新修订。'))return;
  s.signatures={};
  const evidence=s.choice.ref||'SKIPPED';
  s.preflight=['对象 A','对象 B'].map((name,i)=>({name,hash:'R'+s.revision+'-'+i+'-'+(s.recipe||'draft'),reason:batchBlock(s,name),evidence:batchBlock(s,name)?null:evidence,id:'PREFLIGHT-R'+s.revision+'-'+i+(s.recipe?'-RECHECK':'')}));
  record('任务预检',s.preflight.map(t=>t.id+' '+t.name+' '+(t.reason||'权限、预算、资格与兼容性通过')).join(' / '));
  return;
 }
 if(cmd==='save'){
  if(!check(s.choice&&!s.frozen.length,'先完成试评选择。'))return;
  const technical=demoPeople[document.querySelector('#r14-tech')?.value];
  const business=demoPeople[document.querySelector('#r14-biz')?.value];
  if(!check(technical?.role==='technical'&&business?.role==='business'&&!technical.subject&&!business.subject&&technical.person!==business.person,'确认人身份不合规；发布已拒绝。')){
   record('拒绝确认','角色或身份不合规');return;
  }
  if(!check(s.preflight&&!s.recipe,'请先预检，已有配方时请新建修订'))return;
  if(s.scenario==='qualification'){
   s.failed=true;s.message='对象 B 适配器未获资格，本次新配方发布失败。'+(s.previous?'旧版尚未沿用。':'无可用旧版，禁止冻结。');
   record('发布失败',s.message);return;
  }
  s.recipe='suite@'+s.revision;
  s.source={id:s.recipe,rev:s.revision};
  s.preflight.forEach((t,i)=>t.hash='R'+s.revision+'-'+i+'-'+s.recipe);
  s.assetApprovals={technical:technical.person,business:business.person};
  record('配方发布','两个角色复验；仅引用 executor@1／adapter@1／scorer@1；任务未冻结');
  return;
 }
 if(!check(s.preflight&&s.recipe&&s.choice,'请先完成预检和合格配方发布。'))return;
 if(cmd==='technical'||cmd==='business'){
  if(!check(!s.frozen.length,'已有冻结，请建立新修订。'))return;
  s.signatures[cmd]=s.preflight.filter(t=>!t.reason).map(t=>t.hash+'/'+t.evidence);
  record('人工确认 '+cmd,s.signatures[cmd].join('、'));
  return;
 }
 if(cmd==='freeze'){
  if(!check(s.signatures.technical&&s.signatures.business,'必须由两类人工角色确认。'))return;
  s.frozen=s.preflight.filter(t=>!t.reason&&t.evidence===(s.choice.ref||'SKIPPED')&&s.signatures.technical.includes(t.hash+'/'+t.evidence)&&s.signatures.business.includes(t.hash+'/'+t.evidence));
  record('逐任务冻结',s.frozen.map(t=>t.hash+'/'+t.evidence).join('、'));return;
 }
 if(cmd==='run'){
  if(!check(s.frozen.length&&!s.result.length,'无新冻结任务可运行。'))return;
  s.result=s.frozen.map(t=>t.name+'：暂不能判定（INCONCLUSIVE）；未设置通过标准');
  record('正式运行演示','独立于试评与跳过记录');return;
 }
}
function candidateView(){
 const s=r14;
 const btnFor=(name,cmd)=>btn(name,'candidate',`data-command="${cmd}"`);
 const role=(key,id)=>`<select id="${id}">${opts([['','请选择'],...Object.entries(demoPeople).filter(([,p])=>p.role===key&&!p.subject).map(([k,p])=>[k,p.name])],'')}</select>`;
 return `<div class="candidate-flow"><h3>批量评测（候选）｜R14</h3>
 <p>合成演示，不创建正式批次。自主执行 Agent 属 S2 候选，当前无自主执行入口。</p>
 <label>场景 <select id="r14-mode" ${s.confirmed?'disabled':''}>${opts([['ready','门禁正常'],['permission','对象 B 权限撤销'],['budget','对象 B 试评与运行预算不足'],['mismatch','对象 B 页面错配'],['qualification','对象 B 适配器未获资格']],s.scenario)}</select></label>
 <p>修订 ${s.revision}；方案：${s.confirmed?'已人工确认':s.draft?'Agent 草案 · 待人确认':'未生成'}；当前配方：${s.recipe||'无'}；已冻结：${s.frozen.length}。</p>
 ${s.failed&&s.previous?btnFor('沿用 R'+s.previous.rev+' 发布的 '+s.previous.id+' 并重新预检','reuse'):''}
 ${s.source&&s.preflight?`<p>来源 R${s.source.rev} 发布的 ${s.recipe} · adapter@1。当前 R${s.revision} 双方确认范围仅含 ${s.preflight.filter(t=>!t.reason).map(t=>t.name).join('、')}。技术确认${s.signatures.technical?'已完成':'待确认'}，业务确认${s.signatures.business?'已完成':'待确认'}。</p>`:''}
 <p role="status" id="r14-status">${esc(s.message)}</p>
 ${!s.draft?btnFor('Agent 生成资产方案草案','draft'):!s.confirmed?'<p>来源：获准合成目录；建议：同组使用固定套件，缺项待人工核对。</p>'+btnFor('人工确认方案','confirm'):''}
 ${s.confirmed&&!s.choice?`<label>代表对象<select id="r14-representative"><option value="对象 A">对象 A</option><option value="对象 B">对象 B</option></select></label>
 ${btnFor('人工试评／录制并核对（同组一次）','trial')}
 <label><input type="checkbox" id="r14-skip-ack"> 知悉跳过后无试评证据，其他门禁仍有效</label>
 ${btnFor('跳过试评','skip')}`:''}
 ${s.choice?`<p id="r14-choice">${s.choice.kind==='TRIALED'?esc(s.choice.representative)+' 完成人工试评；组证据 '+s.choice.ref+(s.preflight?'；适用对象为 '+s.preflight.filter(t=>!t.reason).map(t=>t.name).join('、'):'；待逐任务预检'):'用户已跳过试评；无试评证据'}</p>`:''}
 ${s.choice?.representative==='对象 B'&&!s.frozen.length?btnFor('模拟 B 撤权并重新预检','revoke'):''}
 ${s.recipe&&s.choice&&!s.preflight?btnFor('重新逐任务预检','preflight'):''}
 ${s.choice&&!s.frozen.length&&!s.recipe?`<div class="actions">${btnFor('逐任务预检','preflight')}${btnFor('模拟提交被测方确认','reject')}</div>
 <label>技术确认 ${role('technical','r14-tech')}</label><label>业务确认 ${role('business','r14-biz')}</label>${btnFor('保存合格配方','save')}`:''}
 ${(s.preflight||[]).map(t=>`<p>${t.name}：${t.reason?'BLOCKED · '+t.reason+' · 未提交':s.recipe?'READY · 权限、预算、页面兼容、adapter@1 资格复验通过':'预检通过，待绑定配方'} · ${t.id} · ${t.hash}${t.reason?'':t.evidence==='SKIPPED'?' · 已跳过，无试评证据':' · 试评依据 '+t.evidence}</p>`).join('')}
 ${s.preflight&&s.recipe&&!s.frozen.length?`<div class="actions">${btnFor('评测负责人确认','technical')}${btnFor('业务负责人确认','business')}${btnFor('冻结合格任务','freeze')}</div>`:''}
 ${s.frozen.length&&!s.result.length?btnFor('正式运行演示','run'):''}
 ${s.result.map(text=>'<p>'+esc(text)+'</p>').join('')}
 ${s.confirmed?btnFor('建立新修订','reset'):''}
 <p>已保留历史修订：${(s.archived||[]).map(a=>'R'+a.revision).join('、')||'无'}。</p><h4>审计（本地模拟）</h4><ol id="r14-audit">${s.events.map(e=>`<li>${esc(e.at+' · '+e.actor+' · R'+e.revision+' · '+e.action+' · '+e.detail)}</li>`).join('')}</ol>
 </div>`;
}
$('p01').addEventListener('change',e=>{
 if(e.target.id==='r14-mode'&&!r14.confirmed){r14.scenario=e.target.value;render();}
});

// R6 — only the simulated workspace is persisted.
function showIssue(button,message){
 $('set-error')?.remove();
 const alert=document.createElement('p');
 alert.id='set-error';alert.setAttribute('role','alert');
 alert.style.cssText='border-left:4px solid #b83d22;padding:12px;background:#fff2eb;color:#882611;flex-basis:100%';
 alert.textContent=message;
 button.after(alert);alert.scrollIntoView({block:'nearest'});
}
const activeSet=()=>CaseUX.sets(state).find(s=>s.id===W.state(state).setId)
const summary=s=>JSON.stringify([s.id,s.version,s.name,s.dataset,s.scorer,s.blind,s.hold,CaseUX.members(state,s)])
let signing=state.pendingConfirmation
const oldView=CaseUX.view
CaseUX.view=(st,w)=>{
 const html=oldView(st,w)
 if(w.workspace!=='set')return html
 const s=activeSet(),m=CaseUX.members(st,s)
 if(s.status==='published')return html+'<p>治理主标签 · '+esc(s.label||'常规')+'</p>'
 return html.split('<section class="ux-card"><h3>发布用例集')[0]+
 '<section class="ux-card" id="signBlock"><h3>'+esc(s.name)+' · v'+s.version+' · '+m.length+' 条</h3>'+
 '<p>关联数据集 · '+esc(s.dataset||'未关联')+' ｜ 评分器 · '+esc(s.scorer||'未关联')+'</p>'+
 (signing?.id===s.id?
 '<h3>待确认用例集 · '+esc(series(s))+' · '+esc(signing.name)+' v'+signing.version+'</h3><p>摘要 '+esc(C.hash(signing.value))+' · 主标签 '+esc(s.label)+'</p>'+
 '<p>技术确认人 · 评测负责人</p><label>业务确认人 <select id="signer"><option>业务负责人</option><option>评测负责人</option><option>被测方</option></select></label>'+
 '<label><input type="checkbox" id="expired">资格过期</label><label><input type="checkbox" id="changed">版本已变化</label>'+
 '<label><input id="set-tech" type="checkbox">技术已核对</label><label><input id="set-business" type="checkbox">业务已核对</label>'+
 btn('发布用例集版本','set-publish','','primary')+btn('撤回确认','withdraw'):
 '<label><input id="blind" type="checkbox" '+(s.blind?'checked':'')+'>盲测</label><label><input id="hold" type="checkbox" '+(s.hold?'checked':'')+'>留出</label>两者并存时以留出为主，同时隐藏身份并限制复用。'+btn('提交集版本确认','confirm-set','','primary'))+'</section>'
}
actions.withdraw=()=>{const name=$('ux-set-rename').value.trim();if(name)activeSet().name=name;signing=null;persist();render()}
actions['confirm-set']=()=>{
 const s=activeSet()
 if(!s.member_ids.length)throw Error('空集不可提交')
 s.blind=$('blind').checked;s.hold=$('hold').checked;s.label=s.hold?'留出':s.blind?'盲测':'常规'
 signing={id:s.id,name:s.name,version:s.version,value:summary(s)}
 persist();render()
}
const publishSet=actions['set-publish']
actions['set-publish']=()=>{
 if($('changed').checked||summary(activeSet())!==signing.value||$('ux-set-rename').value!==signing.name)throw Error('版本变化，请撤回并重新核对')
 if($('expired').checked)throw Error('确认资格过期，请先更新资格再核对')
 if($('signer').selectedIndex===1)throw Error('两人不能是同一人，请改选独立的业务负责人')
 if($('signer').selectedIndex===2)throw Error('被测方不得代签，请改选业务负责人')
 publishSet();signing=null;persist()
}
actions['toggle-r6']=()=>{aiState().enabled=!aiOn();aiState().open=false;persist();render()}
const memberView=CaseUX.view
CaseUX.view=(st,w)=>{
 const html=memberView(st,w)
 if(w.workspace!=='set')return html
 const s=activeSet()
 return html+'<details class="ux-card"><summary>从场景生成用例</summary><p>生成后可编辑，核对保存才写入。</p><label>场景标题 <input id="scenario-title"></label><label>步骤 <input id="scenario-action"></label><label>预期 <input id="scenario-result"></label><label><input type="checkbox" id="scenario-target">确认写入 '+esc(s.name)+' v'+s.version+(s.status==='published'?' 的下一草稿':'')+'</label>'+btn('生成一条草稿','scenario-new')+'</details>'
}
actions['scenario-new']=()=>{
 const values=[$('scenario-title').value.trim(),'',$('scenario-action').value,$('scenario-result').value]
 if(!values[0])throw Error('请填写场景标题');if(!$('scenario-target').checked)throw Error('请勾选确认写入目标集，再生成草稿')
 CaseUX.action(state,'start-new',{dataset:{from:'set'}})
 const w=W.state(state)
 if(w.workspace==='edit'){w.new_values=values;w.caseNo=''}
 persist();render()
}
series=s=>{
 const seen=new Set();
 while(s.previous_version_id&&!seen.has(s.id)){
  seen.add(s.id);
  const parent=state.case_sets.find(x=>x.id===s.previous_version_id);
  if(!parent)break;
  s=parent
 }
 return s.id
};
const shell=globalState(),drawNav=()=>renderNav();
// Keep the current confirmation step when using the host's demo identity switcher.
window.addEventListener('change',event=>{
 if(event.target.id!=='role'||!surface.isConnected||page!=='task'||taskStep!==3)return;
 event.stopImmediatePropagation();
 shell.role=event.target.value;
 save();drawNav();render();
},true);
// Keep the governance directory reachable. Suite links go to the unique suite route.
const governance=assetGroups.find(g=>g.types.some(([k])=>k==='suite'));
if(governance?.types[0][0]==='suite')governance.types.push(governance.types.shift());
for(const [i,items] of [[1,[['red_team_template','红队模板']]],[4,[['report_template','报告模板'],['tag_dictionary','标签字典'],['task_type','任务类型']]]]){
 for(const [id,title] of items)if(!assetGroups[i].types.some(([k])=>k===id))assetGroups[i].types.push([id,title])
}

function stamp(s){return '<span class="version-tag">'+esc(s.series||series(s))+' · v'+s.version+' · '+(s.members||s.member_ids).length+' 条</span>'}
function manifest(t){return (t.frozen?.case_sets||selectedCaseSets(t).filter(Boolean)).map(s=>'<div class="set-meta">'+esc(s.name)+' '+stamp(s)+'</div>').join('')}
surface.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 if(b.dataset.act==='catalog-instantiate'){
  e.stopImmediatePropagation();
  const template=C.entry(state,b.dataset.id);
  const sets=CaseUX.sets(state);
  modal('从场景生成用例',field('写入目标集',select('scene-target',[['','请选择目标集'],...sets.map(s=>[s.id,s.name+' · v'+s.version+' · '+series(s)])],'')),'<button class="btn primary" id="draft-scene">核对草稿</button>');
  $('draft-scene').onclick=()=>{
   const id=$('scene-target').value;if(!id)return toast('请选择目标集','error');
   $('modal-root').replaceChildren();shell.assetType='case';go('assets');
   CaseUX.action(state,'open-set',{dataset:{id}});
   const w=W.state(state);w.setLocked=true;w.setMode='existing';w.objectKey=activeSet().object_key;
   CaseUX.action(state,'start-new',{dataset:{from:'set'}});
   if(w.workspace==='edit')w.new_values=[template.name,(template.spec.preconditions||[]).join('；'),(template.spec.sequence_template||[]).map(x=>x.action).join('；'),template.spec.objective||''];
   notice='请核对场景步骤、适用对象与预期后保存';persist();render()
  };
  return
 }
 if(b.dataset.act==='ci-ux-new-set'){
  e.stopImmediatePropagation();
  modal('新建用例集','<label class="field">用例集名称<input id="set-title" maxlength="80" placeholder="例如：合同问答回归"></label><label class="field">评测对象<select id="set-family"><option value="office">Office</option><option value="rag">北汽知行</option><option value="pet">车载</option></select></label>','<button class="btn" data-action="close">取消</button><button class="btn primary" id="create-group">创建并进入成员表</button>');
  $('create-group').onclick=()=>{
    const name=$('set-title').value.trim();if(!name)return toast('请填写用例集名称','error');
    W.state(state).objectKey=$('set-family').value;
    $('modal-root').replaceChildren();CaseUX.action(state,'new-set');activeSet().name=name;persist();render()
  };
 }
},true);
let intent='';
window.AssetPages={
 open(id){
  intent=id;
  if(id==='04'||id==='new')return go('tasks');
  shell.assetGroup=1;shell.assetType='case';go('assets')
 },
 mount(route,main){
  const kind=shell.assetType;
  const group=main.querySelector('.nav-directory-categories'),types=main.querySelector('.v12-asset-types');
  const showAsset=route==='assets'&&(intent||C.definitions.some(d=>d.key===kind));
  if(showAsset&&kind==='suite'){shell.assetType='pipeline';go('suite');return true}
  maintenance=['executor','adapter','environment','tool','scorer','check','simulator','fault'].includes(kind);
  if(!showAsset&&!['tasks','runs','suite'].includes(route))return false;
  const id=intent;intent='';
  if(route!=='assets'||id!=='06')aiState().open=false;
  if(showAsset){
   assetKind=kind;
   if(kind==='case'){
    page='case-workbench';W.state(state).workspace='home';
    if(id==='02')CaseUX.action(state,'start-import');
    if(id==='03'||id==='05')notice=id==='03'?'打开用例集，勾选成员后关联自动化。':'打开草稿集，核对成员后提交确认。';
    if(id==='06'){aiState().enabled=true;aiState().open=true}
    if(id==='07'){OfficeGeneration.init(state);page='office-generation'}
   }else page='assets';
  }else if(route==='suite'){page='assets';assetKind='suite'}
  else page=route==='tasks'?'tasks':'records';
  if(showAsset){
    main.replaceChildren(...[group,types,surface].filter(Boolean));

  }else{
    const extra=document.createElement('details');extra.className='more-tools';
    extra.innerHTML='<summary>'+({tasks:'其他评测场景、费用与报告',runs:'运行监控与异常对账',suite:'其他套件配置示例'}[route])+'</summary>';
    main.querySelectorAll('[data-dir="new-task"]').forEach(n=>n.remove());
    extra.append(...main.childNodes);main.append(surface,extra);
  }
  if(id==='new'){newTask();return true}
  render();return (showAsset&&kind!=='scenario')||route==='suite';
 }
};

})();
})();

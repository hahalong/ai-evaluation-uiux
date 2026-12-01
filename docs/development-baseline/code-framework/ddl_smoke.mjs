// Optional isolated PostgreSQL/WASM constraint smoke test. No production connection.
import fs from 'node:fs';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const base = new URL('../', import.meta.url);
const checks = [];
let sequence = 1;
const id = () => `00000000-0000-4000-8000-${String(sequence++).padStart(12,'0')}`;
const project = id();
const hash = 'a'.repeat(64);
async function insert(table, values) {
  const row = {id:id(), ...(table === 'policy.project' ? {} : {project_id:project}), ...values};
  const fields = Object.keys(row);
  await db.query(`INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map((_,i)=>'$'+(i+1)).join(',')})`, fields.map(k => typeof row[k] === 'object' && row[k] !== null ? JSON.stringify(row[k]) : row[k]));
  return row.id;
}
async function rejects(name, callback, expected) {
  try { await callback(); throw new Error('Unexpected success: '+name); }
  catch (error) { if (!expected.test(error.message)) throw error; checks.push(name); }
}
async function hours(expected, name) {
  const result = await db.query('SELECT coalesce(sum(duration_minutes),0)::integer AS minutes FROM dispatch.effective_effort');
  if (result.rows[0].minutes !== expected) throw new Error(`${name}: ${result.rows[0].minutes} != ${expected}`);
  checks.push(name);
}
try {
  await db.exec(fs.readFileSync(new URL('database/schema.sql',base),'utf8'));
  const expectedTables=JSON.parse(fs.readFileSync(new URL('database/catalog.json',base),'utf8')).length;
  const actualTables=(await db.query("SELECT count(*)::integer AS n FROM information_schema.tables WHERE table_type='BASE TABLE' AND table_schema NOT IN ('pg_catalog','information_schema')")).rows[0].n;
  if(actualTables!==expectedTables)throw new Error(`table count ${actualTables} != ${expectedTables}`);
  checks.push(`${actualTables}-table fresh DDL executes`);
  await insert('policy.project',{id:project,name:'constraint fixture',status:'ACTIVE'});
  const exampleRef={id:id(),version:'example-v1',content_hash:hash};
  const originFixtures={
    'registry.asset':()=>({kind:'pipeline',name:'copied example',owner_id:'owner',status:'ACTIVE'}),
    'registry.object_version':()=>({object_key:id(),version_label:'v1',object_type:'APPLICATION',delivery_form:'API',dependency_manifest:{},display_name:'copied object',owner_id:'owner',observability:[]}),
    'workflow.task':()=>({title:'copied task',goal:'provenance',owner_id:'evaluator',business_owner_id:'business',source_system:'fixture',source_key:id(),status:'DRAFT'})
  };
  for(const [table,fixture] of Object.entries(originFixtures)){
    await rejects(`${table} example copy requires an exact source`,()=>insert(table,{...fixture(),record_origin:'USER_FROM_EXAMPLE'}),/check constraint/);
    const copied=await insert(table,{...fixture(),record_origin:'USER_FROM_EXAMPLE',source_example_ref:exampleRef});
    const persisted=(await db.query(`SELECT record_origin,source_example_ref FROM ${table} WHERE id=$1`,[copied])).rows[0];
    if(persisted.record_origin!=='USER_FROM_EXAMPLE'||persisted.source_example_ref.content_hash!==hash)throw new Error('example source lost on refresh');
    checks.push(`${table} retains the exact example source on readback`);
    await rejects(`${table} provenance cannot be relabeled`,()=>db.query(`UPDATE ${table} SET record_origin='PROJECT',source_example_ref=NULL WHERE id=$1`,[copied]),/RECORD_ORIGIN_IMMUTABLE|IMMUTABLE_RECORD/);
  }
  const ordinaryAsset=await insert('registry.asset',originFixtures['registry.asset']());
  if((await db.query('SELECT record_origin FROM registry.asset WHERE id=$1',[ordinaryAsset])).rows[0].record_origin!=='PROJECT')throw new Error('ordinary creation lacks PROJECT default');
  checks.push('ordinary asset creation defaults to PROJECT');
  await rejects('example source hash cannot be missing',()=>insert('registry.asset',{...originFixtures['registry.asset'](),record_origin:'USER_FROM_EXAMPLE',source_example_ref:{id:exampleRef.id,version:'v1'}}),/check constraint/);
  await rejects('PROJECT cannot carry a forged example source',()=>insert('registry.asset',{...originFixtures['registry.asset'](),source_example_ref:exampleRef}),/check constraint/);
  const account=await insert('dispatch.budget_account',{account_key:'cost-fixture',currency:'CNY',pricing_ref:exampleRef,limit_amount:'100.000000000001',reserved_amount:0,settled_amount:0,provisional_amount:0,unknown_usage:false,cycle_start:'2026-12-01T00:00:00Z',cycle_end:'2027-01-01T00:00:00Z'});
  const adjustment=extra=>insert('dispatch.budget_ledger',{account_id:account,kind:'ADJUST_LIMIT',delta_reserved:0,delta_provisional:0,delta_confirmed:0,intent_key:id(),...extra});
  const approval={request_ref:{kind:'COST_REQUEST',id:id(),version:1,hash},approval_ref:{kind:'COST_APPROVAL',id:id(),version:1,hash},applicant_id:'person-requester',approved_by:'person-approver',limit_before:0,limit_after:'100.000000000001'};
  await rejects('budget limit change requires authoritative approval facts',()=>adjustment({limit_before:0,limit_after:100}),/check constraint/);
  await rejects('budget limit self-approval is rejected',()=>adjustment({...approval,approved_by:approval.applicant_id}),/check constraint/);
  await rejects('budget approval must reference an exact revision and hash',()=>adjustment({...approval,approval_ref:{id:exampleRef.id}}),/check constraint/);
  await rejects('budget approval revision must be a nonnegative integer',()=>adjustment({...approval,approval_ref:{...approval.approval_ref,version:1.5}}),/check constraint/);
  await rejects('budget limit cannot become negative',()=>adjustment({...approval,limit_after:-1}),/check constraint/);
  const limitDecision=await adjustment(approval);
  const storedLimit=(await db.query('SELECT limit_after::text AS value FROM dispatch.budget_ledger WHERE id=$1',[limitDecision])).rows[0].value;
  if(storedLimit!=='100.000000000001')throw new Error('budget decision precision lost');
  checks.push('budget adjustment persists the approved twelve-decimal amount and independent actors');
  await rejects('approved budget decision cannot be overwritten',()=>db.query('UPDATE dispatch.budget_ledger SET limit_after=200 WHERE id=$1',[limitDecision]),/IMMUTABLE_RECORD/);
  const task = await insert('workflow.task',{title:'fixture',goal:'test constraints',owner_id:'evaluator',business_owner_id:'business',source_system:'fixture',source_key:'task',status:'DRAFT',record_origin:'PROJECT'});
  const plan = await insert('planning.plan_revision',{task_id:task,revision_no:1,config:{},config_hash:hash,recorded_by:'evaluator',state:'DRAFT'});
  checks.push('partial plan draft persists without acquisition/scoring modes');
  await rejects('incomplete plan cannot become READY',()=>db.query("UPDATE planning.plan_revision SET state='READY' WHERE id=$1",[plan]),/check constraint/);
  await db.query("UPDATE planning.plan_revision SET acquisition_mode='EXISTING_RECORDS',scoring_mode='MANUAL',state='FROZEN' WHERE id=$1",[plan]);
  const preflight = await insert('planning.preflight',{plan_id:plan,config_hash:hash,dependency_hash:hash,gaps:[],valid_until:'2027-01-01T00:00:00Z',passed:true});
  const manifest = await insert('planning.manifest',{plan_id:plan,preflight_id:preflight,content_hash:hash,control_bundle:{},frozen_by:'evaluator'});
  const flow1 = await insert('workflow.flow_instance',{task_id:task,manifest_id:manifest,start_key:'first',state:'RUNNING'});
  const flow2 = await insert('workflow.flow_instance',{task_id:task,manifest_id:manifest,start_key:'second',state:'RUNNING'});
  const unit = await insert('planning.evaluation_unit',{manifest_id:manifest,unit_key:'sample1',repeat_no:1,required_metrics:[]});
  const metricAsset = await insert('registry.asset',{kind:'metric',name:'metric',owner_id:'owner',status:'ACTIVE'});
  const metric = await insert('registry.asset_version',{asset_id:metricAsset,version_no:1,schema_version:'1',payload:{},content_hash:hash,created_by:'owner'});
  const scorerAsset = await insert('registry.asset',{kind:'scorer',name:'scorer',owner_id:'owner',status:'ACTIVE'});
  const scorer = await insert('registry.asset_version',{asset_id:scorerAsset,version_no:1,schema_version:'1',payload:{},content_hash:hash,created_by:'owner'});
  const approve=async versionId=>{
    const technical=await insert('registry.confirmation',{version_id:versionId,role:'TECHNICAL',principal_id:'technical',person_key:'technical-person',content_hash:hash,decision:'APPROVE'});
    const business=await insert('registry.confirmation',{version_id:versionId,role:'BUSINESS',principal_id:'business',person_key:'business-person',content_hash:hash,decision:'APPROVE'});
    return ()=>insert('registry.asset_release',{version_id:versionId,state:'PUBLISHED',released_at:'2026-12-02T00:00:00Z',technical_confirmation_id:technical,business_confirmation_id:business});
  };
  await rejects('asset cannot publish without explicit classification',await approve(metric),/ASSET_CLASSIFICATION_INCOMPLETE/);
  const typeAsset=await insert('registry.asset',{kind:'pipeline',name:'RAG task type',owner_id:'owner',status:'ACTIVE'});
  const taskType=await insert('registry.asset_version',{asset_id:typeAsset,version_no:1,schema_version:'1',payload:{role:'TASK_TYPE'},classification:{business_line:'CAR',task_type_refs:[]},content_hash:hash,created_by:'owner'});
  await (await approve(taskType))();checks.push('classified task type publishes without requiring an execution DAG');
  const classified=await insert('registry.asset_version',{asset_id:metricAsset,version_no:2,schema_version:'1',payload:{},classification:{business_line:'CAR',task_type_refs:[{id:taskType,version:'1',content_hash:hash}]},content_hash:hash,created_by:'owner'});
  const publishClassified=await approve(classified);
  await rejects('task type classification requires its exact dependency edge',publishClassified,/TASK_TYPE_DEPENDENCY_NOT_PUBLISHED/);
  await insert('registry.asset_dependency',{version_id:classified,dependency_id:taskType,purpose:'TASK_TYPE'});
  await publishClassified();checks.push('explicit published task type dependency permits asset publication');
  await rejects('fixed version classification cannot be overwritten',()=>db.query('UPDATE registry.asset_version SET classification=$1 WHERE id=$2',[JSON.stringify({business_line:'ENTERPRISE',task_type_refs:[]}),classified]),/IMMUTABLE_RECORD/);
  const job = flow => insert('assessment.score_job',{flow_id:flow,manifest_id:manifest,unit_id:unit,metric_version_id:metric,scorer_version_id:scorer,round_no:1,material_hash:hash,config_hash:hash,state:'COMPLETED'});
  const job1 = await job(flow1), job2 = await job(flow2);
  checks.push('same manifest/unit/material has distinct jobs per formal flow');
  const score = job_id => insert('assessment.score_result',{job_id,raw_unit:'bool',unit:'bool',value_bool:true,validity:'VALID',judgment:'PASS',mapping_version:'1',rationale:{},qualification_ref:'fixture'});
  const score1=await score(job1), score2=await score(job2);
  const snapshot = await insert('results.snapshot',{flow_id:flow2,manifest_id:manifest,selection_hash:hash,quality_conclusion:'PASS',gating_configured:true,reason_codes:[],coverage:{},statistics:{}});
  const adopt = result => insert('results.adoption',{snapshot_id:snapshot,unit_id:unit,metric_version_id:metric,score_result_id:result,adoption_rule_ref:'fixture'});
  await rejects('cross-flow adoption rejected',()=>adopt(score1),/CROSS_FLOW_ADOPTION/);
  await adopt(score2);checks.push('same-flow adoption accepted');
  await rejects('published snapshot cannot be overwritten',()=>db.query("UPDATE results.snapshot SET quality_conclusion='BLOCK' WHERE id=$1",[snapshot]),/IMMUTABLE_RECORD/);
  const draftBatch=await insert('review.batch',{task_id:task,protocol_version_id:metric,round_no:1,material_refs:[],material_hash:hash,purpose:'FORMAL_SCORE',state:'DRAFT'});
  await db.query("UPDATE review.batch SET state='CANCELLED' WHERE id=$1",[draftBatch]);checks.push('unstarted batch can be cancelled without fake flow');
  const boundBatch=await insert('review.batch',{task_id:task,manifest_id:manifest,flow_id:flow1,protocol_version_id:metric,round_no:1,material_refs:[],material_hash:hash,purpose:'FORMAL_SCORE',state:'READY'});
  await rejects('cancel cannot clear a formal batch binding',()=>db.query("UPDATE review.batch SET state='CANCELLED',flow_id=NULL,manifest_id=NULL WHERE id=$1",[boundBatch]),/FORMAL_REVIEW_BINDING_IMMUTABLE/);
  const correction=(previous,reason,taskId=task)=>insert('review.batch',{task_id:taskId,protocol_version_id:metric,round_no:99,material_refs:[],material_hash:hash,purpose:'FORMAL_SCORE',state:'DRAFT',previous_batch_id:previous,correction_reason:reason});
  await rejects('review correction requires terminal previous round',()=>correction(boundBatch,'new round'),/REVIEW_CORRECTION_SCOPE_OR_STATE/);
  const nextRound=await correction(draftBatch,'correct recorded facts');
  const round=(await db.query('SELECT round_root_id,round_no FROM review.batch WHERE id=$1',[nextRound])).rows[0];
  if(round.round_root_id!==draftBatch||round.round_no!==2)throw new Error('correction round assigned incorrectly');
  checks.push('review correction derives root and next round under prior lock');
  await rejects('parallel review correction branch rejected',()=>correction(draftBatch,'fork'),/REVIEW_CORRECTION_BRANCH|unique constraint/);
  await rejects('review correction identity cannot be rewritten',()=>db.query('UPDATE review.batch SET round_no=8 WHERE id=$1',[nextRound]),/REVIEW_ROUND_IMMUTABLE/);
  const otherTask=await insert('workflow.task',{title:'other',goal:'scope test',owner_id:'evaluator',business_owner_id:'business',source_system:'fixture',source_key:'other-task',status:'DRAFT',record_origin:'PROJECT'});
  await rejects('review correction cannot cross tasks',()=>correction(draftBatch,'wrong task',otherTask),/REVIEW_CORRECTION_SCOPE_OR_STATE/);
  const originalAssignment=await insert('review.assignment',{batch_id:boundBatch,reviewer_id:'reviewer-1',person_key:'person-1',blind_key:'blind-1',unit_id:unit,submitted_opinion_ids:[],state:'IN_REVIEW'});
  const reassign=(person,opinions=[])=>insert('review.assignment',{batch_id:boundBatch,reviewer_id:person,person_key:person,blind_key:person,unit_id:unit,submitted_opinion_ids:opinions,state:'PENDING',reassigned_from_id:originalAssignment,reassignment_reason:'absent reviewer'});
  await rejects('reassignment cannot carry a submitted opinion index',()=>reassign('person-2',[id()]),/REVIEW_DRAFT_TRANSFER_FORBIDDEN/);
  await rejects('reassignment cannot reuse the same real person',()=>reassign('person-1'),/REVIEW_REASSIGNMENT_INVALID/);
  const newAssignment=await reassign('person-2');
  const states=(await db.query('SELECT id,state,submitted_opinion_ids FROM review.assignment WHERE id IN ($1,$2)',[originalAssignment,newAssignment])).rows;
  if(states.find(x=>x.id===originalAssignment).state!=='REASSIGNED'||states.find(x=>x.id===newAssignment).submitted_opinion_ids.length!==0)throw new Error('assignment replacement state invalid');
  checks.push('reassignment atomically closes prior assignment and starts an empty submission index');
  await db.query("UPDATE review.batch SET state='LOCKED' WHERE id=$1",[boundBatch]);
  await rejects('locked review batch cannot overwrite materials',()=>db.query('UPDATE review.batch SET material_hash=$1 WHERE id=$2',['b'.repeat(64),boundBatch]),/LOCKED_REVIEW_IMMUTABLE/);
  const price=await insert('dispatch.price_rule_version',{rule_key:'tokens',version:1,currency:'CNY',charge_item:'TOKEN',unit:'token',unit_price:'0.123456789012',effective_from:'2026-12-02T00:00:00Z',approved_by:'cost-owner',content_hash:hash,rounding_mode:'HALF_EVEN',rounding_scale:12,rounding_scope:'ENTRY'});
  const decimal=(await db.query('SELECT unit_price::text AS value FROM dispatch.price_rule_version WHERE id=$1',[price])).rows[0].value;
  if(decimal!=='0.123456789012')throw new Error('price precision truncated: '+decimal);
  checks.push('approved unit price preserves twelve decimal places');
  await rejects('published price version is immutable',()=>db.query('UPDATE dispatch.price_rule_version SET unit_price=0 WHERE id=$1',[price]),/IMMUTABLE_RECORD/);
  const usage=await insert('dispatch.usage_entry',{source_system:'fixture',source_event_id:'pricing-crash-retry',category:'JUDGE',quantity:1,unit:'token',charge_item:'TOKEN',pricing_state:'UNPRICED'});
  const pricingJob=await insert('dispatch.usage_pricing_job',{usage_ids:[usage],selection_hash:hash,price_rule_version_id:price,state:'RUNNING',requested_by:'cost-owner'});
  const firstValuation=await insert('dispatch.usage_valuation',{usage_id:usage,revision:1,price_version:'fixture-v1',state:'CONFIRMED',amount:'0.123456789012',currency:'CNY',pricing_job_id:pricingJob});
  checks.push('pricing job persists its stable per-usage valuation identity');
  await rejects('crash retry cannot append a second valuation for the same pricing job and usage',()=>insert('dispatch.usage_valuation',{usage_id:usage,revision:2,price_version:'fixture-v1',state:'CONFIRMED',amount:'0.123456789012',currency:'CNY',supersedes_id:firstValuation,pricing_job_id:pricingJob}),/unique constraint/);
  await rejects('pricing valuation identity cannot be rewritten',()=>db.query('UPDATE dispatch.usage_valuation SET pricing_job_id=NULL WHERE id=$1',[firstValuation]),/IMMUTABLE_RECORD/);
  const disclosure=await insert('registry.source_disclosure',{source_namespace:'source',independent_group_key:'document-1',purpose:'HUMAN_REVIEW',audience:'qualified-reviewers',occurred_at:'2026-12-02T00:00:00Z',reason:'disclosed source',evidence_refs:[{id:metric}],recorded_by:'owner',source_event_key:'disclosure-1'});
  await rejects('source disclosure cannot be erased by relabeling',()=>db.query("UPDATE registry.source_disclosure SET independent_group_key='new-group' WHERE id=$1",[disclosure]),/IMMUTABLE_RECORD/);
  const effort=(minutes,key,parent) => insert('dispatch.effort_entry',{task_id:task,recorded_by:'evaluator',activity:'REVIEW',duration_minutes:minutes,activity_date:'2026-12-01',source:'MANUAL',source_entry_key:key,notes:'fixture',...(parent?{supersedes_id:parent}:{})});
  const confirm=(entry,revision,decision) => insert('dispatch.effort_confirmation',{entry_id:entry,revision,decision,reason:'checked',confirmed_by:'business',policy_version:1});
  const first=await effort(60,'first');await confirm(first,1,'ACCEPTED');await hours(60,'accepted original counts');
  const second=await effort(90,'second',first);await hours(60,'pending correction retains accepted original');
  await rejects('parallel correction branch rejected',()=>effort(120,'fork',first),/EFFORT_CORRECTION_BRANCH_CONFLICT|unique constraint/);
  await confirm(second,1,'RETURNED');await hours(60,'returned correction retains accepted original');
  const third=await effort(120,'third',second);await confirm(third,1,'ACCEPTED');await hours(120,'accepted descendant replaces whole ancestor chain exactly once');
  await rejects('replayed source entry cannot double count',()=>effort(60,'first'),/unique constraint/);
  const version=(await db.query('SELECT version() AS version')).rows[0].version;
  const result={status:'PASS',runtime:version,scope:'isolated PostgreSQL WASM DDL/constraint smoke; not target PostgreSQL 17 or service authorization/concurrency acceptance; assignment privacy and true concurrent requests still require application tests',checks_passed:checks.length,checks};
  fs.writeFileSync(new URL('database/ddl-smoke-result.json',base),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({...result,checks:undefined}));
} finally { await db.close(); }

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
  checks.push('105-table fresh DDL executes');
  await insert('policy.project',{id:project,name:'constraint fixture',status:'ACTIVE'});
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
  const effort=(minutes,key,parent) => insert('dispatch.effort_entry',{task_id:task,recorded_by:'evaluator',activity:'REVIEW',duration_minutes:minutes,activity_date:'2026-12-01',source:'MANUAL',source_entry_key:key,notes:'fixture',...(parent?{supersedes_id:parent}:{})});
  const confirm=(entry,revision,decision) => insert('dispatch.effort_confirmation',{entry_id:entry,revision,decision,reason:'checked',confirmed_by:'business',policy_version:1});
  const first=await effort(60,'first');await confirm(first,1,'ACCEPTED');await hours(60,'accepted original counts');
  const second=await effort(90,'second',first);await hours(60,'pending correction retains accepted original');
  await rejects('parallel correction branch rejected',()=>effort(120,'fork',first),/EFFORT_CORRECTION_BRANCH_CONFLICT|unique constraint/);
  await confirm(second,1,'RETURNED');await hours(60,'returned correction retains accepted original');
  const third=await effort(120,'third',second);await confirm(third,1,'ACCEPTED');await hours(120,'accepted descendant replaces whole ancestor chain exactly once');
  await rejects('replayed source entry cannot double count',()=>effort(60,'first'),/unique constraint/);
  const version=(await db.query('SELECT version() AS version')).rows[0].version;
  const result={status:'PASS',runtime:version,scope:'isolated PostgreSQL WASM DDL/constraint smoke; not target PostgreSQL 17 or service authorization/concurrency acceptance',checks_passed:checks.length,checks};
  fs.writeFileSync(new URL('database/ddl-smoke-result.json',base),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({...result,checks:undefined}));
} finally { await db.close(); }

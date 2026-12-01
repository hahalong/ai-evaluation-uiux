"""Close FE-READ-01..16 with typed, permission-filtered read projections.

These are design contracts, not claims that the production service exists.
Run before update-interface-products.py. Existing operation IDs are preserved.
"""
import copy
import json
from pathlib import Path

R = Path(__file__).resolve().parents[1]
D = R / 'docs/development-baseline'
P = D / 'contracts/openapi.json'
C = D / 'contracts/api-catalog.json'
api = json.loads(P.read_text())
catalog = json.loads(C.read_text())
schemas = api['components']['schemas']
front = json.loads((D / 'frontend-architecture.json').read_text())

def ref(name): return {'$ref': '#/components/schemas/' + name}
def arr(item): return {'type': 'array', 'items': item, 'maxItems': 100}
def nullable(item): return {'anyOf': [item, {'type': 'null'}]}
def enum(*values): return {'type': 'string', 'enum': list(values)}
def obj(props, optional=(), description=''):
    return {'type': 'object', 'additionalProperties': False, 'properties': props,
            'required': [k for k in props if k not in optional], 'description': description}
S = {'type': 'string', 'maxLength': 4096}
ID = {'type': 'string', 'format': 'uuid'}
DT = {'type': 'string', 'format': 'date-time'}
N = {'type': 'integer', 'minimum': 0}
NUM = {'type': 'number'}
B = {'type': 'boolean'}
HASH = {'type': 'string', 'pattern': '^[a-f0-9]{64}$'}
actions = arr(ref('AllowedAction'))
gaps = arr(ref('Gap'))
refs = arr(ref('ProjectionRef'))
ss = arr(S)

schemas['ProjectionRef'] = obj({'kind': S, 'id': ID, 'version': N, 'hash': HASH}, ['version', 'hash'],
    '领域记录精确引用；已固定资产必须包含version，材料引用包含hash。读取时重新鉴权，不含可冒用凭据。')
schemas['ProjectionProgress'] = obj({'total': N, 'completed': N, 'failed': N, 'pending': N})
schemas['ProjectionStatistic'] = obj({'key': S, 'value': nullable(NUM), 'unit': S,
    'numerator': nullable(NUM), 'denominator': nullable(NUM), 'method_ref': nullable(ref('VersionRef')),
    'lower': nullable(NUM), 'upper': nullable(NUM), 'limitations': ss},
    description='缺数、无定义分母或不适用时数值为null并写limitations；不得补零。区间及方法沿用固定统计规格。')
schemas['ProjectionDecision'] = obj({'decision': S, 'actor_id': nullable(S), 'decided_at': nullable(DT),
    'reason': S, 'evidence_refs': refs})
schemas['ProjectionPublication'] = obj({'state': enum('DRAFT','PUBLISHED','RETIRED'),
    'published_by': nullable(S), 'published_at': nullable(DT), 'decision_ref': nullable(ref('ProjectionRef'))})
schemas['ProjectionHistory'] = obj({'id': ID, 'actor_id': S, 'occurred_at': DT, 'action': S, 'reason': S,
    'source_refs': refs})
schemas['ProjectionDiff'] = obj({'field_path': S, 'change': enum('ADD','REPLACE','REMOVE'),
    'before_display': nullable(S), 'after_display': nullable(S), 'before_ref': nullable(ref('ProjectionRef')),
    'after_ref': nullable(ref('ProjectionRef')), 'reason': S},
    description='供人工审阅的脱敏差异，不是可执行任意JSON Patch。采纳仍由既有命令校验当前版本、目标Schema及权限。')
schemas['ProjectionPair'] = obj({'pair_key': S, 'reference_unit_ref': nullable(ref('ProjectionRef')),
    'candidate_unit_ref': nullable(ref('ProjectionRef')), 'comparable': B, 'reasons': ss,
    'metric_results': arr(ref('MetricResult'))})
schemas['ProjectionFlowSelection'] = obj({'flow_id': ID, 'snapshot_id': ID, 'selected_at': DT,
    'object_ref': nullable(ref('VersionRef')), 'suite_ref': nullable(ref('VersionRef')), 'group_key': S})
schemas['ProjectionTriggerReceipt'] = obj({'id': ID, 'received_at': DT, 'state': S,
    'source_event_id': S, 'task_ref': nullable(ref('ProjectionRef')), 'reason': S})
schemas['ProjectionScope'] = obj({'project_ids': arr(ID), 'task_ids': arr(ID), 'resource_refs': refs,
    'node_keys': ss, 'actions': ss}, description='空数组表示该维度无额外授权，不表示通配全部；实际范围取当前授权交集。')
schemas['ProjectionDiscussion'] = obj({'id': ID, 'author_id': S, 'created_at': DT,
    'visibility': enum('PRIVATE','SHARED'), 'text': S, 'context_refs': refs})
schemas['ProjectionExternalIssue'] = obj({'system_ref': S, 'external_id': S,
    'url': {'type':'string','format':'uri'}, 'state': S, 'last_synced_at': nullable(DT)})
schemas['ProjectionLease'] = obj({'lease_id': ID, 'resource_id': ID, 'resource_epoch': N, 'generation': ID,
    'expires_at': DT, 'state': S}, description='只显示本人获准租约摘要，不含worker令牌或恢复凭据。')

def projection(name, props, optional=(), description=''):
    schemas[name] = obj(props, optional, description)

projection('ReviewBatchListItem', {'id': ID, 'task_id': nullable(ID), 'flow_id': ID, 'purpose': S,
    'round': N, 'state': ref('ReviewBatchState'), 'required_count': N, 'submitted_count': N,
    'pending_checks': gaps, 'my_assignment_refs': refs, 'next_responsible_role': nullable(S),
    'row_version': N, 'allowed_actions': actions}, ['flow_id'],
    '纯人工/参考准备可无run；只有已建立正式流程才返回flow_id。my_assignment_refs仅当前主体，列表不返回他人意见、身份或AI分数。')
projection('CalibrationProjection', {'id': ID, 'scorer_ref': ref('VersionRef'),
    'reference_ref': ref('VersionRef'), 'purpose': S, 'state': S, 'scope_hash': HASH,
    'split_summary': obj({'dev':N,'tune':N,'holdout':N,'split_hash':HASH}),
    'statistics': arr(ref('ProjectionStatistic')),
    'serious_error_counts': obj({'false_pass':N,'false_fail':N,'other_serious':N,'unknown':N}),
    'qualification_decisions': arr(ref('ProjectionDecision')), 'result_refs': refs,
    'operation_id': nullable(ID), 'limitations': ss, 'row_version': N, 'allowed_actions': actions,
    'samples': arr(ref('CalibrationSample'))}, ['samples'],
    'scope/split来自冻结CalibrationSpec；统计由服务端按规格重算。view=samples仅返回本页样本；不得将试评视为正式资格。')
projection('ScoreJobProjection', {'id':ID,'task_id':ID,'flow_id':ID,'unit_id':ID,'round':N,
    'state':S,'metric_ref':ref('VersionRef'),'scorer_ref':ref('VersionRef'),'material_hash':HASH,
    'progress':ref('ProjectionProgress'),'validity':nullable(enum('VALID','INVALID','PENDING')),
    'judgment':nullable(enum('PASS','FAIL','UNKNOWN','NOT_APPLICABLE')),'result_refs':refs,
    'qualification_ref':nullable(ref('ProjectionRef')),'gaps':gaps,'allowed_actions':actions}, description='排队或未返回结果时validity/judgment为null，不伪造评分结论。')
projection('RunProjection', {'id':ID,'task_id':ID,'flow_id':ID,'manifest_id':ID,
    'object_ref':nullable(ref('VersionRef')),'state':ref('RunState'),'cleanup_state':ref('CleanupState'),
    'record_origin':enum('PROJECT','SYSTEM_EXAMPLE','USER_FROM_EXAMPLE'),'environment_kind':S,
    'started_at':nullable(DT),'finished_at':nullable(DT),'snapshot_refs':refs,
    'pending_actions':gaps,'allowed_actions':actions}, description='只列真实run；纯人工评价/已有材料流程没有run时列表为空。')
runtime_common = {'id':ID,'task_id':ID,'flow_id':ID,'parent_refs':refs,'state':S,
    'occurred_at':nullable(DT),'evidence_refs':refs,'source_refs':refs,'row_version':N,'allowed_actions':actions}
runtime_variants = {
    'node': {'node_key':S,'node_kind':S,'dependency_refs':refs,'material_gaps':gaps},
    'trial': {'run_id':ID,'unit_id':ID,'trial_no':N,'attempt_refs':refs},
    'attempt': {'trial_id':ID,'work_attempt_id':nullable(ID),'actual_started_at':nullable(DT),
        'actual_finished_at':nullable(DT),'cleanup_state':ref('CleanupState'),'cleanup_evidence_refs':refs,
        'reconciliation_required':B},
    'manual_execution': {'trial_id':ID,'assignee_id':S,'my_leases':arr(ref('ProjectionLease')),'my_lease':nullable(ref('ProjectionLease')),
        'started_at':nullable(DT),'finished_at':nullable(DT),'step_count':N,'material_gaps':gaps},
    'external_action': {'intent_hash':HASH,'external_job_id':nullable(S),'actual_receipt_refs':refs,
        'reconciliation_reason':nullable(S),'last_observed_at':nullable(DT)},
    'checkpoint': {'node_id':ID,'step_id':S,'checkpoint_version':N,'state_ref':ref('ProjectionRef'),
        'cleanup_required':B},
}
runtime_names = []
for kind, fields in runtime_variants.items():
    name='Runtime'+''.join(x.title() for x in kind.split('_'))+'Projection'
    projection(name, {'kind':{'const':kind}, **runtime_common, **fields}, optional=['work_attempt_id'] if kind=='attempt' else ['my_lease'] if kind=='manual_execution' else [], description=
        '由workflow经dispatch/evidence公开只读Port汇聚；不暴露租约令牌、Worker身份凭据或未授权事实。人工my_leases仅当前获准指派人可见，返回全部当前租约generation/epoch供op111续租；他人返回空集合。my_lease仅单租约兼容。')
    runtime_names.append(name)
schemas['RuntimeRecordProjection']={'oneOf':[ref(n) for n in runtime_names],
    'discriminator':{'propertyName':'kind','mapping':{k:'#/components/schemas/'+n for k,n in zip(runtime_variants,runtime_names)}}}
projection('ComparisonProjection', {'id':ID,'reference_snapshot_id':ID,'candidate_snapshot_id':ID,
    'declared_variables':ss,'comparability':enum('COMPARABLE','PARTIAL','NOT_COMPARABLE'),
    'non_comparable_reasons':ss,'paired_count':N,'unmatched_count':N,'unknown_count':N,
    'differences':arr(ref('ProjectionStatistic')),'statistics':arr(ref('ProjectionStatistic')),
    'baseline_status':enum('NOT_REQUESTED','PENDING','APPROVED','REJECTED','RETIRED'),
    'allowed_actions':actions,'pairs':arr(ref('ProjectionPair'))}, ['pairs'],
    'reference_snapshot_id对应创建合同baseline_snapshot_id；两快照固定不可变。view=pairs返回本页配对，汇总不由前端重算。')
projection('TrendSelectionProjection', {'id':ID,'window':obj({'start':DT,'end':DT}),'cutoff_at':DT,
    'selection_rule_ref':ref('ProjectionRef'),'selected_flow_snapshot_refs':arr(ref('ProjectionFlowSelection')),
    'numerators':arr(ref('ProjectionStatistic')),'denominators':arr(ref('ProjectionStatistic')),
    'missing':gaps,'non_comparable_reasons':ss,'grouping':ss,'allowed_actions':actions}, description=
    '已保存选择的投影；按截止时已发布流程和固定规则选取，不挑最好结果。明细引用按items视图分页，summary不截断后冒充全集。')
projection('DiagnosisProjection', {'id':ID,'snapshot_id':ID,'result_source_refs':refs,'classification':S,
    'confirmed_by':nullable(S),'evidence_refs':refs,'missing_evidence':gaps,'responsible_role':nullable(S),
    'external_issue_links':arr(ref('ProjectionExternalIssue')),'external_sync_state':S,'regression_refs':refs,
    'row_version':N,'allowed_actions':actions}, description='事实、假设和确认状态分别保留；外部缺陷关闭状态不改变原质量结论。')
projection('SubscriptionProjection', {'id':ID,'object_ref':nullable(ref('VersionRef')),'suite_ref':ref('VersionRef'),
    'event_filter':obj({'trigger_type':enum('SCHEDULE','VERSION','WEBHOOK','FEEDBACK'),
        'event_types':ss,'schedule_expression':nullable(S),'timezone':nullable(S),'debounce_seconds':N}),
    'state':S,'validation_state':S,'budget_ref':nullable(ref('ProjectionRef')),
    'last_trigger_receipts':arr(ref('ProjectionTriggerReceipt')),'last_task_refs':refs,
    'missing_dependencies':gaps,'row_version':N,'allowed_actions':actions}, description='只返回当前权限范围内的触发回执；订阅存在不等于获准启动正式流程。')
projection('FeedbackProjection', {'id':ID,'source_ref':ref('ProjectionRef'),'object_ref':nullable(ref('VersionRef')),
    'content_summary':S,'authorization_ref':ref('ProjectionRef'),'state':S,
    'review_decision':nullable(ref('ProjectionDecision')),'candidate_refs':refs,'regression_task_refs':refs,
    'source_quality':S,'limitations':ss,'row_version':N,'allowed_actions':actions})
projection('ProposalProjection', {'id':ID,'context_refs':refs,'base_revision':N,'state':S,'proposal_type':S,
    'proposed_changes':arr(ref('ProjectionDiff')),'comparison_before_after':arr(ref('ProjectionDiff')),
    'validation_gaps':gaps,'adoption_ref':nullable(ref('ProjectionRef')),'operation_id':nullable(ID),
    'row_version':N,'allowed_actions':actions}, description='差异仅审阅展示，采纳另经op042。服务端对base_revision做CAS，不能将AI建议变成自动批准。')
projection('CollaborationProjection', {'id':ID,'title':S,'task_ref':nullable(ref('ProjectionRef')),
    'asset_ref':nullable(ref('ProjectionRef')),'state':S,'participants':ss,'current_revision':N,
    'discussion_projection':arr(ref('ProjectionDiscussion')),'proposal_refs':refs,
    'handoff_history':arr(ref('ProjectionHistory')),'next_responsible_role':nullable(S),'allowed_actions':actions},
    description='PRIVATE讨论仅原主体可读；共享只覆盖显式版本/内容，后续私密讨论不会自动共享。')
projection('PermissionPackProjection', {'id':ID,'version':N,'state':enum('DRAFT','PUBLISHED','RETIRED'),
    'roles':ss,'node_actions':arr(obj({'node_key':S,'role':S,'actions':ss})),
    'independence_rules':ss,'scope':ref('ProjectionScope'),'publication':ref('ProjectionPublication'),
    'usage_refs':refs,'row_version':N,'allowed_actions':actions})
projection('PermissionRuleProjection', {'id':ID,'version':N,'state':enum('DRAFT','PUBLISHED','RETIRED'),
    'match_conditions':obj({'department':nullable(S),'business_type':nullable(S)}), 'priority':N,
    'pack_ref':ref('VersionRef'),'conflicts':gaps,'publication':ref('ProjectionPublication'),
    'affected_task_summary':obj({'draft_count':N,'frozen_count':N,'migration_allowed_count':N}),
    'row_version':N,'allowed_actions':actions}, description='范围限定为调用人获准任务；冻结任务仍固定原绑定，迁移必须执行既有绑定命令并留痕。')
projection('PermissionGrantProjection', {'id':ID,'subject_ref':S,'project_id':ID,
    'task_ref':nullable(ref('ProjectionRef')),'purpose':S,'resource_scope':ref('ProjectionScope'),
    'expires_at':DT,'revoked_at':nullable(DT),'reason':S,'row_version':N,'allowed_actions':actions})
projection('UploadStatus', {'upload_id':ID,'state':enum('CREATED','UPLOADING','UPLOADED','VALIDATING','COMMITTED','REJECTED','EXPIRED'),
    'expected_length':N,'content_hash':HASH,'received_length':N,'expires_at':DT,'file_id':nullable(ID),
    'validation_state':enum('PENDING','VALID','INVALID'),'errors':gaps,'allowed_actions':actions}, description=
    '读取本人或授权协作人的上传投影；对象存储传完仅UPLOADED。COMMITTED才有file_id，未确认状态先查询不得创建重复证据。')
schemas['UploadStatus']['allOf']=[{'if':{'properties':{'state':{'const':'COMMITTED'}},'required':['state']},
    'then':{'properties':{'file_id':ID,'validation_state':{'const':'VALID'}}}}]

ct = ['CT23','CT22','CT21','CT26','CT26','CT25','CT25','CT31','CT31','CT31','CT32','CT32','CT01','CT01','CT01','CT12']
titles = ['查询人工批次与本人待办','查询校准及资格证据','查询自动评分作业','查询真实运行台账',
    '查询任务运行事实','查询固定快照对比','查询可复现趋势选择','查询诊断与外部问题关联',
    '查询持续评测订阅','查询反馈与回归候选','查询AI建议与差异','查询协作事项与交接',
    '查询权限包及使用范围','查询权限匹配规则','查询当前用途授权','恢复上传与校验状态']
example_get = api['paths']['/api/v1/tasks']['get']
for i,g in enumerate(front['read_contract_gaps']):
    oid=f'op{115+i:03d}'; dto=g['response_dto']; response=oid+'Response'
    behavior=('按当前主体、项目、资源范围读取；精确ID不存在或不可见统一404，不泄露存在性。'+g['authorization']+
        '所有返回投影供页面刷新恢复；allowed_actions仅作当前提示，命令执行时再次鉴权和检查版本。')
    parameters=[copy.deepcopy(x) for x in example_get['parameters'] if x['in']=='header']
    if '{id}' in g['path']:
        parameters.append({'name':'id','in':'path','required':True,'schema':ID})
    is_upload=i==15
    if is_upload:
        schemas[response]=ref(dto)
    else:
        schemas[response]=obj({'items':arr(ref(dto)), 'next_cursor':nullable(S), 'as_of':DT},
            description='稳定排序(id为最终消歧键)及服务端权限过滤。游标绑定主体/项目/筛选/授权版本，失效返回409 CURSOR_EXPIRED，前端重查首屏。')
        parameters += [{'name':'cursor','in':'query','schema':S},
            {'name':'limit','in':'query','schema':{'type':'integer','minimum':1,'maximum':100,'default':20}}]
        filters=list(g['filters'])
        if i==0:filters=['id']+filters
        for value in filters:
            key,sep,vals=value.partition('=')
            schema=enum(*vals.split('|')) if sep else (ID if key=='id' or key.endswith('_id') else N if key=='version' else S)
            parameters.append({'name':key,'in':'query','required':key=='kind','schema':schema})
        if i in (1,5,6):
            behavior+=' view为samples/pairs/items时必须给精确id，否则422；外层items含该对象一行，其内明细分页由本响应next_cursor继续，summary不含明细。'
    operation=copy.deepcopy(example_get)
    operation.update(operationId=oid,summary=titles[i],description=behavior,tags=[g['provider_module']],
        parameters=parameters,**{'x-overview-contract':ct[i], 'x-read-projection':dto, 'x-work-package':g['primary_work_package']})
    operation['responses']['200']={'description':behavior,'content':{'application/json':{'schema':ref(response)}}}
    api['paths'].setdefault(g['path'],{})['get']=operation
    catalog=[x for x in catalog if x['id']!=oid]
    catalog.append({'id':oid,'method':'GET','path':g['path'],'title':titles[i],
        'module':g['provider_module'],'ct':ct[i],'request':None,'response':response,
        'behavior':behavior,'auth':'user','async_':False})
    g.update(operation_id=oid,status='CONTRACT_DEFINED',response_schema=response)

# Main PRD §12.4: all collection endpoints use the same pagination contract.
for path in api['paths'].values():
    for operation in path.values():
        if not isinstance(operation,dict):continue
        for p in operation.get('parameters',[]):
            if p.get('in')=='query' and p.get('name')=='limit':
                p['schema'].update(minimum=1,maximum=100,default=20)
api['info']['version']='1.3.0-design.20261202'
P.write_text(json.dumps(api,ensure_ascii=False,indent=2)+'\n')
C.write_text(json.dumps(sorted(catalog,key=lambda o:o['id']),ensure_ascii=False,indent=2)+'\n')
(D/'frontend-architecture.json').write_text(json.dumps(front,ensure_ascii=False,indent=2)+'\n')
print('Defined op115–op130 and typed frontend read projections; pagination 20/100.')

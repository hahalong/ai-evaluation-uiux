"""Close FE-EXT-01..06 and main-PRD §12.4 command gaps, preserving op001..130.

Prepared by Agent B; the root agent applies this after add-frontend-read-contracts.py.
This script edits design contracts, not a deployed application's database.
It is idempotent and does not allocate an extra Worker kind or queue.
"""
import copy
import json
from pathlib import Path

R = Path(__file__).resolve().parents[1]
D = R / 'docs/development-baseline'

def read(path):
    return json.loads(path.read_text())

def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

api = read(D / 'contracts/openapi.json')
catalog = read(D / 'contracts/api-catalog.json')
registry = read(D / 'contracts/operation-registry.json')
s = api['components']['schemas']
assert all(n in s for n in ['ProjectionRef', 'ProjectionStatistic', 'ProjectionHistory']), 'Apply frontend read contracts first'

def ref(name): return {'$ref': '#/components/schemas/' + name}
def arr(item, maximum=100): return {'type': 'array', 'items': item, 'maxItems': maximum}
def enum(*values): return {'type': 'string', 'enum': list(values)}
def nullable(item): return {'anyOf': [item, {'type': 'null'}]}
def obj(props, optional=(), description=''):
    return {'type': 'object', 'additionalProperties': False, 'properties': props,
            'required': [k for k in props if k not in optional], 'description': description}

S = {'type': 'string', 'minLength': 1, 'maxLength': 4096}
ID = {'type': 'string', 'format': 'uuid'}
N = {'type': 'integer', 'minimum': 0}
DT = {'type': 'string', 'format': 'date-time'}
B = {'type': 'boolean'}
H = {'type': 'string', 'pattern': '^[a-f0-9]{64}$'}
DECIMAL = {'type': 'string', 'pattern': '^(0|[1-9][0-9]{0,17})(\\.[0-9]{1,12})?$',
           'description': '非负固定精度十进制，不使用二进制浮点数作金额运算。'}
actions = arr(ref('AllowedAction'))
gaps = arr(ref('Gap'))
refs = arr(ref('ProjectionRef'))
strings = arr(S)
origin = enum('PROJECT', 'SYSTEM_EXAMPLE', 'USER_FROM_EXAMPLE')

def op(operation_id):
    c = next(x for x in catalog if x['id'] == operation_id)
    return api['paths'][c['path']][c['method'].lower()]

def behavior(operation_id, text):
    c = next(x for x in catalog if x['id'] == operation_id)
    c['behavior'] = text
    op(operation_id)['description'] = text

def query(operation_id, name, schema, description=''):
    entry = op(operation_id)
    params = entry.setdefault('parameters', [])
    params[:] = [p for p in params if not (p.get('in') == 'query' and p.get('name') == name)]
    params.append({'name': name, 'in': 'query', 'required': False,
                   'schema': copy.deepcopy(schema), 'description': description})

def extend(name, props, required=()):
    s[name]['properties'].update(copy.deepcopy(props))
    s[name]['required'] = list(dict.fromkeys(s[name].get('required', []) + list(required)))

# FE-EXT-01: typed collection projections, server-side filters, exact versions.
s['DirectoryResponsibility'] = obj({'role': S, 'assignee_id': nullable(S), 'action_code': S,
    'resource_ref': ref('ProjectionRef')}, description='当前获准下一动作的责任投影，不从部门或展示角色推定授权。')
s['AssetDirectoryItem'] = obj({'asset_id': ID, 'kind': S, 'name': S, 'owner_id': S,
    'record_origin': origin, 'draft_id': ID, 'latest_published_ref': ref('VersionRef'),
    'lifecycle': S, 'availability': S, 'scope_summary': S, 'row_version': N,
    'next_responsibility': nullable(ref('DirectoryResponsibility')), 'allowed_actions': actions},
    ['draft_id', 'latest_published_ref'], '未发布或只有草稿的资产不补造版本；精确版本内容由op069读取。')
s['ObjectDirectoryItem'] = obj({'object_key': S, 'object_version_id': ID, 'name': S,
    'object_type': enum('MODEL', 'AGENT', 'APPLICATION'), 'version_label': S, 'owner_id': S,
    'readiness': S, 'record_origin': origin, 'delivery_form': S, 'allowed_actions': actions,
    'next_responsibility': nullable(ref('DirectoryResponsibility'))})
s['ObjectDirectoryItem']['description'] = 'object_key是稳定业务身份；object_version_id是版本深链入口，name投影display_name，owner_id取显式对象责任人而非created_by。同身份多版本不重复计对象数。'
s['AssetDirectoryItem']['properties']['lifecycle'] = enum('DRAFT', 'VALIDATING', 'REVIEW', 'PUBLISHED', 'REJECTED')
s['AssetDirectoryItem']['properties']['availability'] = enum('ACTIVE', 'SUSPENDED', 'RETIRED')
s['AssetDirectoryItem']['properties']['state_basis_refs'] = refs
extend('op069Response', {'lifecycle': enum('DRAFT', 'VALIDATING', 'REVIEW', 'PUBLISHED', 'REJECTED'),
    'availability': enum('ACTIVE', 'SUSPENDED', 'RETIRED'), 'state_basis_refs': refs,
    'allowed_actions': actions}, ['lifecycle', 'availability', 'state_basis_refs', 'allowed_actions'])
s['op069Response']['properties']['release_state']['description'] = '兼容物理发布态，不作为公开生命周期；PUBLISHED/DISABLED/ARCHIVED对应availability ACTIVE/SUSPENDED/RETIRED，内容lifecycle仍PUBLISHED。'
s['op069Response']['x-server-guards'] = [
    '有release则lifecycle=PUBLISHED；否则按当前候选/hash有效REJECT优先、适用pilot/validation处理中VALIDATING、适用验证试评已完成待确认发布REVIEW、其余DRAFT列缺口。',
    'availability与lifecycle分维；ACTIVE但未PUBLISHED不得正式引用。发布检查当前候选有效拒绝，不能选择旧批准绕过。']
s['ObjectDependencyProjection'] = obj({'dependency_kind': S, 'name': S, 'version_label': S,
    'build_digest': H, 'registered_ref': ref('ProjectionRef'), 'source_ref': S},
    ['build_digest', 'registered_ref', 'source_ref'], '登记依赖的安全版本摘要，不回传凭据或隐含读取授权。')
s['ObjectVersionProjection'] = obj({'object_version_id': ID, 'object_key': S,
    'display_name': S, 'owner_id': S, 'version_label': S,
    'object_type': enum('MODEL', 'AGENT', 'APPLICATION'), 'delivery_form': S,
    'record_origin': origin, 'observability': arr(ref('ObjectObservability')),
    'dependency_refs': arr(ref('ObjectDependencyProjection')), 'allowed_actions': actions})
s['AccessProfileProjection'] = obj({'id': ID, 'object_version_id': ID,
    'method': enum('API', 'WEB', 'CONTAINER', 'SDK', 'EXECUTABLE'), 'version_no': N,
    'endpoint_ref': S, 'scope_hash': H, 'supported_actions': arr(enum('prepare', 'submit', 'query', 'cancel', 'artifacts', 'cleanup')),
    'executor_ref': ref('VersionRef'), 'adapter_ref': ref('VersionRef'),
    'environment_ref': ref('VersionRef'), 'validation_refs': refs, 'allowed_actions': actions},
    description='仅配置和能力引用，不含credential值；可观察声明不替代真实验证资格。')
s['ValidationSummaryProjection'] = obj({'id': ID, 'subject_ref': ref('ProjectionRef'),
    'state': S, 'completed_at': nullable(DT), 'result_refs': refs, 'gaps': gaps,
    'qualification_refs': refs, 'allowed_actions': actions})
s['op071Response'] = obj({'object_key': S, 'selected_object_version_id': ID,
    'object_id': ID, 'versions': arr(ref('ObjectVersionProjection')),
    'access_profiles': arr(ref('AccessProfileProjection')),
    'validations': arr(ref('ValidationSummaryProjection')), 'next_cursor': S,
    'allowed_actions': actions}, ['object_id', 'next_cursor'],
    'path id为选中的object_version_id，服务端以其object_key聚合同一业务对象；object_id仅兼容入口版本UUID别名，不表示另有稳定对象UUID表。列表及计数按object_key去重。')
for param in op('op071').get('parameters', []):
    if param.get('in') == 'path' and param.get('name') == 'id':
        param['description'] = '选中版本的object_version_id；服务端解析object_key后聚合同一对象版本，不接受不存在的独立对象UUID。'
query('op071', 'view', enum('versions', 'access_profiles', 'validations'), '不传返回有界摘要；指定view按cursor分页该集合，其余为空。')
query('op071', 'cursor', S)
query('op071', 'limit', {'type': 'integer', 'minimum': 1, 'maximum': 100, 'default': 20})
behavior('op071', '通过精确object_version_id入口查同一object_key的版本、接入及验证；先按项目/对象用途鉴权。返回显式owner/display_name/observability，版本仅作深链不重新计对象。object_id旧字段或查询别名均指入口版本UUID，不虚构稳定对象表；无权的版本/接入不返回。')
s['op003Response']['properties']['items'] = arr(ref('AssetDirectoryItem'))
s['op070Response']['properties']['items'] = arr(ref('ObjectDirectoryItem'))
extend('TaskListItem', {'business_owner_id': S, 'current_flow_id': ID, 'manifest_id': ID,
    'requirement_revision_id': ID, 'next_responsibility': nullable(ref('DirectoryResponsibility'))})
for operation_id in ['op003', 'op016', 'op070']:
    for name, schema in [('q', S), ('owner_id', S), ('status', S), ('scope', S), ('record_origin', origin)]:
        query(operation_id, name, schema, '过滤在当前主体可读范围内执行；参数不扩大项目、用途或盲态权限。')
    query(operation_id, 'view', enum('project', 'mine', 'todo', 'examples'),
          '默认project；examples只列系统示例，普通项目视图排除未采用示例；本人已采用记录保留。')
query('op003', 'kind', S, '19类已登记资产类型；未知类型422。')
query('op070', 'object_type', enum('MODEL', 'AGENT', 'APPLICATION'))

# FE-EXT-02: review read projections are not a means of unblinding another rater.
s['ReviewAssignmentSummary'] = obj({'review_task_id': ID, 'state': S, 'round': N,
    'role': enum('INITIAL', 'ARBITRATION', 'SAMPLE_AUDIT'), 'assignee_id': S,
    'own_submission_refs': refs, 'row_version': N, 'allowed_actions': actions}, ['assignee_id'],
    '初评者只见本人指派与提交引用；管理/独立仲裁视图按当前阶段和用途返回获准人员，不含他人草稿。')
extend('op077Response', {'task_id': ID, 'manifest_id': ID, 'purpose': enum('FORMAL_SCORE', 'REFERENCE_LOCK'),
    'round': N, 'row_version': N, 'my_assignments': arr(ref('ReviewAssignmentSummary')),
    'permitted_assignment_summaries': arr(ref('ReviewAssignmentSummary')),
    'locked_result_refs': refs, 'history': arr(ref('ProjectionHistory')), 'history_next_cursor': S,
    'material_refs': refs, 'protocol_ref': ref('VersionRef'), 'allowed_actions': actions},
    ['task_id', 'purpose', 'round', 'row_version', 'my_assignments', 'allowed_actions'])
s['op077Response']['properties']['pending_checks'] = gaps
s['op077Response']['properties']['next_actions'] = actions
query('op077', 'history_cursor', S)
query('op077', 'limit', {'type': 'integer', 'minimum': 1, 'maximum': 100, 'default': 20})
behavior('op077', '按task、purpose、round和当前资格读取。初评者只返回本人指派/意见，不预取AI或他人意见再由前端隐藏；草稿批次可无manifest/flow，正式批次返回精确冻结归属。历史分页，锁定结果按当前阶段授权。')
s['ReviewPage']['x-server-guards'] = list(dict.fromkeys(s['ReviewPage'].get('x-server-guards', []) +
    ['公开意见SUPERSEDED由更正链及锁定采用关系投影，不原位修改旧opinion；转派不返回他人私有草稿。']))
s['ReviewOpinionRevisionProjection'] = obj({'opinion_id': ID, 'assignment_id': ID,
    'batch_id': ID, 'round': N, 'revision_no': N, 'recorded_status': enum('DRAFT', 'SUBMITTED'),
    'status': enum('DRAFT', 'SUBMITTED', 'SUPERSEDED'), 'supersedes_id': nullable(ID),
    'superseded_by_ref': nullable(ref('ProjectionRef')), 'material_hash': H,
    'opinion': ref('HumanMetricOpinion'), 'allowed_actions': actions}, ['opinion'],
    'recorded_status保留不可变保存事实；status是当前获准视图的派生状态。本人旧草稿有明确后继，或旧正式意见已有正式锁定后继采用时为SUPERSEDED；仅开始新轮不废除旧锁定。')
extend('ReviewPage', {'own_opinion_revisions': arr(ref('ReviewOpinionRevisionProjection')),
    'opinion_history_next_cursor': S})
extend('op077Response', {'permitted_opinion_revisions': arr(ref('ReviewOpinionRevisionProjection'))})
query('op027', 'cursor', S, '仅本人意见历史或当前被授权独立复核范围，不扩大盲态可见性。')
query('op027', 'limit', {'type': 'integer', 'minimum': 1, 'maximum': 100, 'default': 20})
s['op028Request'] = {'oneOf': [
    obj({'action': {'const': 'CLAIM'}, 'expected_version': N},
        description='当前被指派本人接受工作，CAS PENDING→IN_REVIEW；不创建意见、评分或提交事实。'),
    obj({'action': {'const': 'SAVE_DRAFT'}, 'expected_version': N, 'submit': {'const': False},
         'metrics': arr(ref('HumanMetricOpinion')), 'rationale': {'type': 'string', 'maxLength': 4096}},
        ['action'], '兼容原submit=false；缺项或空草稿可保存，第一次保存也接受本人指派。'),
    obj({'action': {'const': 'SUBMIT'}, 'expected_version': N, 'submit': {'const': True},
         'metrics': {**arr(ref('HumanMetricOpinion')), 'minItems': 1}, 'rationale': {'type': 'string', 'maxLength': 4096}},
        ['action'], '兼容原submit=true；服务端再核全部必需指标/材料，不允许空意见提交。')],
    'description': 'CLAIM仅领取当前分派给本人的任务；读op027绝不领取。三动作均校验当前批次轮次、人员资格、权限、盲态及expected_version，同意图幂等。'}
extend('op028Response', {'action': enum('CLAIM', 'SAVE_DRAFT', 'SUBMIT'),
    'assignment_state': enum('PENDING', 'IN_REVIEW', 'SUBMITTED', 'ARBITRATION', 'RESOLVED', 'REASSIGNED')}, ['action', 'assignment_state'])
s['op028Response']['allOf'] = [
    {'if': {'properties': {'action': {'const': 'CLAIM'}}, 'required': ['action']},
     'then': {'properties': {'opinion_ids': {'maxItems': 0}, 'assignment_state': {'const': 'IN_REVIEW'}}}},
    {'if': {'properties': {'action': {'const': 'SUBMIT'}}, 'required': ['action']},
     'then': {'properties': {'opinion_ids': {'minItems': 1}, 'assignment_state': {'const': 'SUBMITTED'}}}}]
s['op028Response']['description'] = 'CLAIM返回空opinion_ids及新的指派版本，不造意见；保存/提交返回本次精确意见修订。'
behavior('op028', '本人当前指派可CLAIM（仅CAS接受）、SAVE_DRAFT或SUBMIT；旧submit=false/true兼容。查询不领取，空草稿可保存但提交必须具备所有必需意见；已提交不能再改，改用新批次轮次；转派后旧人不能领取或写入。')

# FE-EXT-03: B1 raw usage and B2 pricing/budget share a typed read service.
s['BudgetAccountProjection'] = obj({'id': ID, 'account_key': S, 'currency': S,
    'limit_amount': DECIMAL, 'reserved_amount': DECIMAL, 'provisional_amount': DECIMAL,
    'settled_amount': DECIMAL, 'cycle_start': DT, 'cycle_end': DT, 'unknown_usage': B,
    'pricing_ref': nullable(ref('VersionRef')), 'row_version': N, 'allowed_actions': actions})
s['UsageProjection'] = obj({'id': ID, 'task_id': nullable(ID), 'review_batch_id': nullable(ID),
    'source_system': S, 'source_event_id': S, 'charge_item': S, 'category': S, 'occurred_at': DT,
    'quantity': DECIMAL, 'unit': S, 'pricing_state': enum('UNPRICED', 'PROVISIONAL', 'CONFIRMED'),
    'price_version': nullable(S), 'unit_price': nullable(DECIMAL), 'amount': nullable(DECIMAL),
    'currency': nullable(S), 'latest_valuation_ref': nullable(ref('ProjectionRef')),
    'flow_id': ID, 'attempt_id': ID, 'action_id': ID}, ['flow_id', 'attempt_id', 'action_id'],
    '仅返回原始用量及当前有效计价，未知金额为null，B1不因无预算账户或无价格无法查询。')
s['PriceRuleProjection'] = obj({'id': ID, 'rule_key': S, 'version': N, 'charge_item': S,
    'unit': S, 'unit_price': DECIMAL, 'currency': S, 'effective_from': DT, 'effective_to': nullable(DT),
    'rounding_mode': enum('HALF_EVEN', 'HALF_UP', 'DOWN', 'UP'),
    'rounding_scale': {'type': 'integer', 'minimum': 0, 'maximum': 12}, 'rounding_scope': {'const': 'ENTRY'},
    'approved_by': S, 'content_hash': H, 'allowed_actions': actions})
s['ReservationProjection'] = obj({'id': ID, 'account_id': ID, 'flow_id': nullable(ID),
    'state': S, 'reserved_amount': DECIMAL, 'remaining_amount': DECIMAL, 'currency': S,
    'unknown_actions': refs, 'row_version': N})
extend('op043Response', {'view': enum('accounts', 'usage', 'price_rules', 'reservations'),
    'usage': arr(ref('UsageProjection')), 'price_rules': arr(ref('PriceRuleProjection')),
    'reservations': arr(ref('ReservationProjection')), 'as_of': DT}, ['view', 'as_of'])
s['op043Response']['properties']['accounts'] = arr(ref('BudgetAccountProjection'))
query('op043', 'view', enum('accounts', 'usage', 'price_rules', 'reservations'), '默认accounts；B1页面显式使用usage，未启用预算账户时accounts可空。')
for name, schema in [('task_id', ID), ('account_id', ID), ('price_rule_id', ID), ('source_system', S),
                     ('pricing_state', enum('UNPRICED', 'PROVISIONAL', 'CONFIRMED'))]: query('op043', name, schema)
behavior('op043', 'B1由WP-45提供原始用量、固定价格与未知金额查询；B2由WP-26扩展预算/预留投影。按本人/任务/项目成本授权过滤，不因可读任务自动泄露所有财务记录；每次只分页所选view，未选集合为空或省略，不将未知补0。')
s['BudgetApprovalRef'] = copy.deepcopy(s['ProjectionRef'])
s['BudgetApprovalRef']['required'] = ['kind', 'id', 'version', 'hash']
s['BudgetApprovalRef']['properties']['kind']['minLength'] = 1
s['BudgetApprovalRef']['description'] = '预算申请或批准依据的精确引用，四字段均必填。kind由服务端可信来源登记解释，version固定权威修订，hash固定其摘要；引用形状有效不等于已授权批准。'
s['op065Request'] = obj({'account_key': S, 'currency': S, 'limit_amount': DECIMAL,
    'pricing_ref': ref('VersionRef'), 'cycle_start': DT, 'cycle_end': DT,
    'expected_version': N, 'request_ref': ref('BudgetApprovalRef'), 'approval_ref': ref('BudgetApprovalRef'), 'reason': S},
    description='B2账户创建expected_version=0；更新必须当前row_version，币种和周期身份不可原位改变。批准引用来自已登记可信批准材料或源记录，不是客户端自报批准。')
s['op065Request']['x-server-guards'] = [
    '服务端读取request_ref/approval_ref的权威来源、精确修订与摘要，核项目、账户、周期、币种和金额范围；来源未接通/未核验时422列缺口，不接受自由声明已批准。',
    '原申请主体从权威申请记录解析，当前批准主体从认证与权限包解析；同一真实人员申请和批准拒绝。批准额、用途和有效期不能超出依据。',
    '锁定项目+account_key+周期账户；新建版本0，更新CAS。cycle_end>cycle_start；账户币种/周期固定，另周期新账户。额度不能低于已确认+暂计+未消耗预留。',
    '账户变更、ADJUST_LIMIT不可变账本（申请/批准引用及主体、原额/新额）、审计/幂等回执同事务；同键回原回执，并发旧版409。']
extend('op065Response', {'row_version': N, 'limit_decision_ledger_id': ID}, ['row_version', 'limit_decision_ledger_id'])
behavior('op065', 'B2获准预算批准人按权威申请/批准依据创建或调整账户；创建expected_version=0，更新CAS，固定周期与币种，decimal金额。服务端验证真实申请人与当前批准人不同及批准范围，额度不低于已占用；账户/ADJUST_LIMIT批准事实/审计同事务，未知依据不凭客户端声明放行。')

# FE-EXT-04: resource/connector/lease projections never return a reusable secret.
s['ResourceInstanceProjection'] = obj({'kind': {'const': 'resource'}, 'id': ID, 'name': S,
    'resource_type': S, 'environment_kind': S, 'state': S, 'capabilities': strings,
    'current_lease_refs': refs, 'row_version': N, 'allowed_actions': actions})
s['ResourcePoolProjection'] = obj({'kind': {'const': 'pool'}, 'id': ID, 'name': S,
    'resource_type': S, 'queued_count': N, 'running_count': N, 'draining': B,
    'resource_refs': refs, 'row_version': N, 'allowed_actions': actions})
s['ConnectorProjection'] = obj({'kind': {'const': 'connector'}, 'id': ID, 'name': S,
    'object_version_id': nullable(ID), 'protocol': S, 'destination_ref': S,
    'readiness': S, 'validation_refs': refs, 'row_version': N, 'allowed_actions': actions},
    description='仅返回批准目标和验证摘要，不返回凭据值、短令牌、隐含服务身份或受限源数据。')
s['LeaseProjection'] = obj({'kind': {'const': 'lease'}, 'id': ID, 'resource_id': ID,
    'state': enum('ACTIVE', 'EXPIRED', 'RELEASED', 'QUARANTINED'), 'resource_epoch': N,
    'generation': ID, 'expires_at': DT, 'holder_ref': ref('ProjectionRef'),
    'cleanup_state': ref('CleanupState'), 'reset_evidence_refs': refs,
    'row_version': N, 'allowed_actions': actions}, description='查看占用不授操作权；不返回token_hash或令牌。')
s['ResourceReadProjection'] = {'oneOf': [ref(n) for n in ['ResourceInstanceProjection', 'ResourcePoolProjection', 'ConnectorProjection', 'LeaseProjection']],
    'discriminator': {'propertyName': 'kind'}}
s['op076Response']['properties']['items'] = arr(ref('ResourceReadProjection'))
for name, schema in [('view', enum('resource', 'pool', 'connector', 'lease')), ('id', ID),
                     ('resource_id', ID), ('state', S)]: query('op076', name, schema)
behavior('op076', '按view返回资源、执行池、接入或租约的闭合类型投影；id精确查询可替代单条资源/lease读取路径。鉴权后分页，不含凭据或令牌，查看资源不授予租约。跨模块接入信息通过registry公开只读Port取得。')

# FE-EXT-05: task header and the seven result regions use authoritative data.
s['TaskParticipantProjection'] = obj({'role': S, 'subject_id': nullable(S), 'status': S})
extend('TaskView', {'purpose': enum('FORMAL_SCORE', 'REFERENCE_LOCK'), 'plan_revision_id': ID,
    'manifest_id': ID, 'current_flow_id': ID, 'run_id': ID, 'requirement_revision_id': ID,
    'participants': arr(ref('TaskParticipantProjection')), 'review_batch_refs': refs,
    'score_job_refs': refs, 'report_refs': refs, 'current_snapshot_ref': ref('ProjectionRef'),
    'flow_history_refs': refs, 'record_origin': origin, 'gaps': gaps,
    'allowed_actions': actions, 'row_version': N}, ['purpose', 'participants', 'record_origin', 'gaps', 'allowed_actions', 'row_version'])
s['TaskView']['properties']['next_actions'] = actions
s['TaskView'].pop('allOf', None)
s['TaskView']['description'] = '统一任务权威投影。正式快照存在时quality_conclusion按三态返回，运行后门槛/材料缺口为INCONCLUSIVE；探索或参考准备不产生正式质量时省略。无真实run不补run_id/execution_status，清理按事实可为NOT_APPLICABLE。'
s['SnapshotMetricSlice'] = obj({'metric_ref': ref('VersionRef'), 'slice_key': S,
    'judgment_counts': obj({'pass': N, 'fail': N, 'unknown': N, 'not_applicable': N}),
    'validity_counts': obj({'valid': N, 'invalid': N, 'pending': N}),
    'coverage': ref('CoverageCounts'), 'statistics': arr(ref('ProjectionStatistic')), 'source_result_refs': refs})
s['SnapshotEvidenceProjection'] = obj({'evidence_id': ID, 'kind': S, 'source_system': S,
    'source_record_id': S, 'content_hash': H, 'occurred_at': nullable(DT), 'received_at': DT,
    'locator_display': S, 'availability': enum('AVAILABLE', 'TEMPORARILY_UNAVAILABLE', 'INVALID'),
    'allowed_actions': actions}, description='定位为受控引用，不能夹带永久下载URL或封存参考原文。')
s['SnapshotReviewSummary'] = obj({'batch_ref': ref('ProjectionRef'), 'purpose': S,
    'round': N, 'state': ref('ReviewBatchState'), 'locked_at': nullable(DT),
    'locked_result_refs': refs, 'arbitration_refs': refs, 'audit_refs': refs,
    'required_count': N, 'completed_count': N}, description='只返回当前可见的过程与正式引用；不暴露首轮盲态的其他评审员/AI意见。')
s['AcceptanceProjection'] = obj({'id': ID, 'snapshot_id': ID,
    'decision': enum('ACCEPTED', 'RETURNED', 'CONDITIONAL'), 'reason': S,
    'conditions': strings, 'decided_by': S, 'decided_at': DT})
s['DeliveryProjection'] = obj({'id': ID, 'snapshot_id': ID, 'report_id': nullable(ID),
    'channel': enum('API', 'WEBHOOK', 'MANUAL'), 'destination_ref': S, 'state': S,
    'receipt_refs': refs, 'last_error': nullable(S), 'row_version': N, 'allowed_actions': actions})
s['ReportShareProjection'] = obj({'share_id': ID, 'report_id': ID, 'snapshot_id': ID,
    'recipient_subject_id': S, 'purpose': S, 'expires_at': DT, 'revoked_at': nullable(DT),
    'row_version': N, 'allowed_actions': actions})
extend('SnapshotView', {'summary': obj({'object_ref': ref('VersionRef'), 'scope_summary': S,
    'mandatory_count': N, 'limitations': strings, 'supersedes_id': nullable(ID)}),
    'metric_slices': arr(ref('SnapshotMetricSlice')), 'original_records': arr(ref('SnapshotEvidenceProjection')),
    'environment_statistics': obj({'environment_refs': refs, 'statistics': arr(ref('ProjectionStatistic')),
        'limitations': strings}), 'human_review': arr(ref('SnapshotReviewSummary')),
    'issues_regressions': obj({'diagnosis_refs': refs, 'issue_refs': refs, 'feedback_refs': refs, 'regression_task_refs': refs}),
    'acceptance_delivery': obj({'acceptances': arr(ref('AcceptanceProjection')), 'report_refs': refs,
        'shares': arr(ref('ReportShareProjection')), 'deliveries': arr(ref('DeliveryProjection'))}),
    'detail_next_cursor': S, 'allowed_actions': actions}, ['summary', 'allowed_actions'])
s['SnapshotView']['properties']['statistics'] = obj({'entries': arr(ref('ProjectionStatistic')),
    'rule_ref': ref('VersionRef'), 'limitations': strings}, ['rule_ref'])
query('op033', 'region', enum('summary', 'metrics', 'evidence', 'environment', 'review', 'issues', 'acceptance_delivery'),
      '不传返回七区摘要及有限首屏；明细region按cursor/limit分页，始终固定同一snapshot_id。')
for name, schema in [('cursor', S), ('limit', {'type': 'integer', 'minimum': 1, 'maximum': 100, 'default': 20})]: query('op033', name, schema)
behavior('op033', '从同一不可变snapshot读取七区摘要与按region分页明细，字段按当前用途授权。无来源的分支返回空集合及适用说明，未知数值为null。盲评中不允许访问AI/他人评分的主体不能借结果深链或报告分享绕过。不能前端重算正式结论，暂不可读证据不覆盖历史有效性。')
extend('op078Response', {'shares': arr(ref('ReportShareProjection')), 'deliveries': arr(ref('DeliveryProjection')),
    'allowed_actions': actions, 'row_version': N}, ['allowed_actions', 'row_version'])

# FE-EXT-06: source-example origin is assigned by the server, never by the client.
for variant in s['AssetCreate']['oneOf']:
    variant['properties']['source_example_ref'] = ref('VersionRef')
extend('op015Request', {'source_example_ref': ref('VersionRef'), 'requirement_revision_id': ID})
extend('op015Response', {'requirement_revision_id': ID})
extend('op012Request', {'source_example_ref': ref('VersionRef')})
for name in ['AssetDirectoryItem', 'op068Response', 'ObjectDirectoryItem', 'ObjectVersionProjection', 'TaskListItem', 'TaskView']:
    extend(name, {'source_example_ref': ref('VersionRef')})
behavior('op012', '登记固定对象版本与显式责任人/逐层可观测声明；同object_key版本归同一对象身份。source_example_ref可选，服务端核精确可读SYSTEM_EXAMPLE后赋USER_FROM_EXAMPLE并持久来源；其余PROJECT。普通请求不能自报SYSTEM_EXAMPLE，不继承示例批准、凭据、参考用途权或结果。')
behavior('op002', '显式新建缺项资产草稿；有source_example_ref时核对可读示例精确版本并赋USER_FROM_EXAMPLE，否则PROJECT。客户端不可指定SYSTEM_EXAMPLE，不继承批准、凭据、参考用途权或结果。仅打开示例不创建。')
behavior('op015', '统一需求受理；指定requirement_revision_id时校验同项目、业务负责人及精确修订。兼容直接提交title/goal/source时同事务创建需求草稿修订并关联task，不另建任务体系；同来源同修订不重复建任务。有获准source_example_ref才赋USER_FROM_EXAMPLE，不允许客户端指定SYSTEM_EXAMPLE。')
for n in ['PlanConfig', 'PlanDraftConfig']:
    s[n]['properties']['requirement_revision_id'] = copy.deepcopy(ID)
    s[n].setdefault('x-server-guards', [])
    rule = '来自需求修订的方案固定requirement_revision_id；草稿允许缺项，正式预检/冻结须核当前选择修订已由业务负责人确认；来源修订变更使受影响试评/预检/确认失效，不改历史冻结。'
    if rule not in s[n]['x-server-guards']: s[n]['x-server-guards'].append(rule)

# Reusable request/response structures for the newly closed user command loops.
s['RequirementContent'] = obj({'title': S, 'goal': S, 'success_criteria': strings,
    'data_scope': S, 'authorization_refs': refs, 'object_version_id': ID, 'acceptance_owner_id': S},
    ['success_criteria', 'data_scope', 'authorization_refs', 'object_version_id'],
    '草稿可以缺标准、授权或对象；正式确认必须输出具体缺口，不能伪造授权。')
s['RequirementRevisionProjection'] = obj({'id': ID, 'requirement_id': ID, 'revision': N,
    'source_revision': S, 'content': ref('RequirementContent'), 'content_hash': H,
    'created_by': S, 'created_at': DT, 'confirmation_refs': refs,
    'confirmation_state': enum('DRAFT', 'CONFIRMED', 'RETURNED')})
s['RequirementProjection'] = obj({'requirement_id': ID, 'source_system': S, 'source_key': S,
    'current_revision': ref('RequirementRevisionProjection'), 'history': arr(ref('RequirementRevisionProjection')),
    'history_next_cursor': S, 'linked_task_refs': refs, 'row_version': N,
    'gaps': gaps, 'allowed_actions': actions}, ['history_next_cursor'])
s['op131Request'] = obj({'source_system': S, 'source_key': S, 'source_revision': S,
    'content': ref('RequirementContent')})
s['op131Response'] = ref('RequirementProjection')
s['op132Response'] = ref('RequirementProjection')
s['op133Request'] = obj({'expected_version': N, 'base_revision_id': ID,
    'source_revision': S, 'content': ref('RequirementContent'), 'change_reason': S},
    description='提交完整的新修订内容；无变化不增修订。同来源修订异hash拒绝，不能原位改已确认修订。')
s['op133Response'] = ref('RequirementProjection')
s['op134Request'] = obj({'expected_version': N, 'revision_id': ID, 'content_hash': H,
    'decision': enum('CONFIRMED', 'RETURNED'), 'reason': S})
s['op134Response'] = obj({'confirmation_id': ID, 'revision_id': ID, 'state': enum('CONFIRMED', 'RETURNED'), 'row_version': N})
s['op135Request'] = obj({'task_id': ID, 'flow_id': ID, 'expected_flow_version': N,
    'score_job_ids': {**arr(ID), 'minItems': 1}, 'material_refs': refs, 'reason': S},
    description='对同流程固定指标/评分器/采用协议追加重评分轮次；变更冻结规则必须新方案，不借重评分更换。不重执行对象、不覆盖旧结果/快照。')
s['op136Request'] = obj({'recipient_subject_id': S, 'purpose': S, 'expires_at': DT,
    'expected_report_version': N, 'reason': S})
s['op136Response'] = ref('ReportShareProjection')
s['op137Request'] = obj({'expected_version': N, 'reason': S})
s['op137Response'] = ref('ReportShareProjection')
s['op138Request'] = obj({'snapshot_id': ID, 'report_id': ID, 'channel': enum('API', 'WEBHOOK', 'MANUAL'),
    'destination_ref': S, 'purpose': S, 'reason': S}, ['report_id'])
s['op139Request'] = obj({'expected_version': N, 'source_event_id': S,
    'status': enum('RECEIVED', 'FAILED'), 'received_at': DT, 'reference': S,
    'receipt_hash': H, 'reason': S}, description='正文或制品只保留受控reference/hash，接收人/来源身份从认证上下文解析，不信任请求自报。')
s['op139Response'] = obj({'receipt_id': ID, 'delivery_id': ID, 'state': S, 'row_version': N})
s['op140Request'] = obj({'rule_key': S, 'charge_item': S, 'unit': S, 'unit_price': DECIMAL,
    'currency': S, 'effective_from': DT, 'effective_to': DT, 'supersedes_id': ID,
    'rounding_mode': enum('HALF_EVEN', 'HALF_UP', 'DOWN', 'UP'),
    'rounding_scale': {'type': 'integer', 'minimum': 0, 'maximum': 12}, 'rounding_scope': {'const': 'ENTRY'},
    'expected_latest_version': N, 'approval_reference': S, 'reason': S}, ['effective_to', 'supersedes_id'])
s['op140Response'] = ref('PriceRuleProjection')
s['op141Request'] = obj({'usage_ids': {**arr(ID), 'minItems': 1}, 'price_rule_id': ID,
    'expected_selection_hash': H, 'state': enum('PROVISIONAL', 'CONFIRMED'), 'reason': S},
    description='固定有权读取的用量集合与价格版本，服务端重算选择摘要；逐项追加usage_valuation，并按既有预算锁序写差额，不改原始用量。')
s['op141Request']['x-server-guards'] = [
    '每项稳定键为(project_id,pricing_job_id,usage_id)，usage_valuation.pricing_job_id唯一关联该项；重启或重放返回原计价，不重新分配revision重复结算。',
    '同一项计价修订、适用预算差额账本与job进度同本地事务，ledger.intent_key固定pricing_job_id+usage_id；跨项可分批，不能把已成功项重新计价。']
s['AlertProjection'] = obj({'alert_id': ID, 'alert_type': S, 'source_event_id': ID,
    'resource_ref': ref('ProjectionRef'), 'severity': enum('INFO', 'WARNING', 'ERROR', 'CRITICAL'),
    'state': enum('OPEN', 'ACKNOWLEDGED', 'RESOLVED'), 'owner_id': nullable(S),
    'raised_at': DT, 'latest_revision': N, 'row_version': N, 'history_refs': refs,
    'allowed_actions': actions})
s['op142Response'] = obj({'items': arr(ref('AlertProjection')), 'next_cursor': S}, ['next_cursor'])
s['op143Request'] = obj({'expected_version': N, 'reason': S})
s['op143Response'] = ref('AlertProjection')
s['op144Request'] = obj({'expected_version': N, 'resolution_evidence_refs': {**refs, 'minItems': 1}, 'reason': S})
s['op144Response'] = ref('AlertProjection')
s['op145Request'] = obj({'expected_version': N, 'alert_type': S, 'resource_refs': refs,
    'threshold': obj({'metric_key': S, 'operator': enum('GT', 'GTE', 'LT', 'LTE', 'EQ'),
        'value': DECIMAL, 'unit': S, 'window_seconds': {'type': 'integer', 'minimum': 1}}),
    'routing_subject_ids': {**strings, 'minItems': 1}, 'enabled': B, 'reason': S})
s['op145Response'] = obj({'rule_id': ID, 'row_version': N, 'enabled': B})

# Existing controlled ops entry provides lease reset, with no blind RELEASE.
s['OpsScope'] = obj({'resource_id': ID, 'pool_id': ID, 'lease_id': ID, 'attempt_id': ID,
    'action_id': ID, 'event_ids': arr(ID), 'delivery_id': ID, 'generation': ID,
    'resource_epoch': N, 'evidence_refs': refs},
    ['resource_id', 'pool_id', 'lease_id', 'attempt_id', 'action_id', 'event_ids',
     'delivery_id', 'generation', 'resource_epoch', 'evidence_refs'])
s['op044Request']['properties']['kind'] = enum('DRAIN', 'ISOLATE', 'RECONCILE', 'REPLAY', 'RESET')
s['op044Request']['properties']['scope'] = ref('OpsScope')
s['op044Request']['x-server-guards'] = [
    '每种kind仅接受其适用范围：DRAIN池；ISOLATE资源；RECONCILE动作/attempt；REPLAY消息或交付；RESET单一lease及resource/generation/epoch。',
    'RESET仅当前设备负责人/获准运维，锁租约和资源校验当前代次、环境初态/健康与独立复位证据；未知副作用或验证失败保持隔离。',
    '通过Dispatch/Workflow/Integration公开Port执行，不直接写其他模块表；RESET不伪造对象成功、运行重启或历史清理事实。']
behavior('op044', '受控DRAIN/ISOLATE/RECONCILE/REPLAY/RESET，携带范围、原因和expected_version。RESET通过Dispatch复位Port核查当前lease/generation/epoch与独立恢复证据，失败保持隔离；命令完成由处置证据决定，不改质量/验收。')

NEW = [
    ('op131','POST','/api/v1/requirements','登记需求来源及首修订','流程编排','CT11','workflow.requirement','WP-14',False,'201',
     '业务负责人提交，评测负责人可代录但不可代确认；身份/项目/来源授权核对。同source_system/source_key/source_revision同摘要返回原修订，异摘要409；同事务写需求头、不可变修订、审计及幂等回执。'),
    ('op132','GET','/api/v1/requirements/{id}','读取需求与修订链','流程编排','CT11','workflow.requirement','WP-14',False,'200',
     '仅有权参与该需求/关联task者可读；精确revision或默认当前，加有界历史。读取不确认、不创建task、不移动旧方案引用，隐去无权材料正文。'),
    ('op133','PATCH','/api/v1/requirements/{id}','追加需求修订','流程编排','CT11','workflow.requirement','WP-14',False,'200',
     '锁需求头校验expected_version/base_revision，追加immutable修订后更新当前指针；无变化不增修订。来源系统只能改绑定来源，人工修改需业务角色授权；新目标/标准/授权变更标记受影响草稿需重检，旧冻结/运行/结果保持。'),
    ('op134','POST','/api/v1/requirements/{id}/confirmations','确认或退回需求修订','流程编排','CT11','workflow.requirement_confirmation','WP-14',False,'201',
     '仅当前需求业务负责人确认精确revision/hash；代录人不代签。CAS检查当前版本及所填标准、数据范围/授权；缺项422列责任和入口。追加确认/退回事实，不覆盖历史确认。'),
    ('op135','POST','/api/v1/scores/rescore','追加正式重评分轮次','自动评分','CT21','assessment.score_job','WP-18',True,'202',
     '获准评测负责人对精确flow/评分job发起；校验当前权限、材料、资格及冻结规则。创建新轮次score_job/operation/work/outbox，不重执行对象、不覆盖旧结果；必要复核形成新批次/轮次，按采用规则生成新快照。条件不足422，旧流程终态不被回退。'),
    ('op136','POST','/api/v1/reports/{id}/shares','授权报告分享','结果与报告','CT27','policy.permission_grant','WP-22',False,'201',
     '当前有report.share权的任务人员经Policy Port创建REPORT_SHARE用途的最小报告投影授权，share_id=grant_id；固定report/snapshot/recipient/expiry，核接收方项目与数据政策，不能授予自身无权内容。报告分享不含封存参考、他人盲态意见、执行凭据，访问/下载重鉴权。'),
    ('op137','POST','/api/v1/report-shares/{id}/revoke','撤销报告分享','结果与报告','CT27','policy.permission_grant','WP-22',False,'200',
     '创建者或获准共享管理员通过Policy Port按expected_version撤销精确REPORT_SHARE grant，追加审计；当前后续读取立即拒绝，缓存事件仅加速清理，不改快照。重复同意图返回原回执。'),
    ('op138','POST','/api/v1/deliveries','交付固定结果或报告','消息与集成','CT46','integration.delivery','WP-23',True,'202',
     '仅有交付权限的任务人员，验证固定snapshot、可选report及已批准目的地/接收范围；创建delivery/operation/outbox与幂等回执。超时先查询/核实，未收讫保持待处理；收到外部或人工可核回执才完成。收讫不等于业务接受或外部发布批准。'),
    ('op139','POST','/api/v1/deliveries/{id}/receipts','追加交付回执','消息与集成','CT46','integration.delivery_receipt','WP-23',False,'201',
     '当前获准人工交接人或绑定该delivery目的地的接收服务提交；服务端验证来源身份、实际收讫证据、expected_version和来源事件。按delivery/source_event_id去重，同号异hash409；追加不可变receipt后投影delivery，不改质量或业务验收。'),
    ('op140','POST','/api/v1/price-rules','发布固定价格规则版本','任务调度','CT29','dispatch.price_rule_version','WP-45',False,'201',
     '仅成本/价格批准人，验证计费项单位币种有效期及审批依据；按rule_key和expected_latest_version追加不可变价目，重叠范围或旧版本冲突409。价格变更不覆写已有用量和历史计价。'),
    ('op141','POST','/api/v1/usage-pricing-jobs','按固定价格补计用量','任务调度','CT29','dispatch.usage_pricing_job','WP-45',True,'202',
     '仅获准成本核实人，固定用量集合摘要与价格版本；本地UsagePricingService处理持久job，不新增Worker kind/队列。每项按project/job/usage稳定键唯一追加usage_valuation，计价/适用预算差额/job进度同事务，ledger intent_key固定job+usage；崩溃重放回原计价。未知量保持未计价，不改原usage，完成/失败可通过operation回读。'),
    ('op142','GET','/api/v1/ops/alerts','查询授权范围告警','运维监控','CT34','ops.alert','WP-05',False,'200',
     '按当前项目/资源运维范围过滤，非运维用户仅见显式允许的相关告警摘要；分页及id深链不能扩大权限，不含敏感目标凭据或材料原文。'),
    ('op143','POST','/api/v1/ops/alerts/{id}/ack','认领告警','运维监控','CT34','ops.alert','WP-05',False,'200',
     '获准值守人员以本人身份认领；锁alert校验expected_version，追加ACK事实并更新责任人/状态/审计。并发仅一个成功，其他409重读，不以认领自动关闭。'),
    ('op144','POST','/api/v1/ops/alerts/{id}/resolve','验证并关闭告警','运维监控','CT34','ops.alert','WP-05',False,'200',
     '当前处理人或获准运维负责人提供处置原因和核验证据，CAS追加RESOLVE事实后投影关闭。未核实的故障不能只点关闭；关闭告警不改运行、质量、清理或验收事实，复发产生新关联告警。'),
    ('op145','PUT','/api/v1/ops/alert-rules/{id}','配置告警阈值与路由','运维监控','CT34','ops.alert_rule','WP-05',False,'200',
     '仅运维配置负责人，expected_version=0用于不存在规则的受控创建，其余CAS更新；校验资源范围/指标单位/阈值窗口/具名接收人，变更追加审计，不追改既有告警与质量结果。'),
]

template_errors = copy.deepcopy(op('op041')['responses'])
template_errors.pop('202', None)
template_errors['400'] = {'description': '格式错误', 'content': {'application/json': {'schema': ref('Error')}}}
project_header = next(p for p in op('op041')['parameters'] if p['name'] == 'X-Project-Id')
intent_header = next(p for p in op('op041')['parameters'] if p['name'] == 'Idempotency-Key')
for oid, method, path, title, module, ct, owner, wp, asynchronous, status, semantics in NEW:
    request_name = oid + 'Request' if method != 'GET' else None
    response_name = 'Receipt' if asynchronous else oid + 'Response'
    entry = {'operationId': oid, 'summary': title, 'description': semantics,
        'tags': [module], 'security': [{'user': []}], 'parameters': [copy.deepcopy(project_header)],
        'x-overview-contract': ct, 'x-domain-owner': owner, 'x-primary-work-package': wp,
        'responses': {status: {'description': semantics, 'content': {'application/json': {'schema': ref(response_name)}}}, **copy.deepcopy(template_errors)}}
    if method != 'GET': entry['parameters'].insert(0, copy.deepcopy(intent_header))
    if '{id}' in path: entry['parameters'].append({'name': 'id', 'in': 'path', 'required': True, 'schema': copy.deepcopy(ID)})
    if request_name: entry['requestBody'] = {'required': True, 'content': {'application/json': {'schema': ref(request_name)}}}
    api['paths'].setdefault(path, {})[method.lower()] = entry
    catalog[:] = [x for x in catalog if x['id'] != oid]
    catalog.append({'id': oid, 'method': method, 'path': path, 'title': title, 'module': module,
        'ct': ct, 'request': request_name, 'response': response_name, 'behavior': semantics,
        'auth': 'user', 'async_': asynchronous})

api['components']['securitySchemes']['delivery'] = {'type': 'http', 'scheme': 'bearer',
    'description': '接收服务专用短期令牌；audience=delivery-receipt，固定project/destination/delivery，不授项目用户或Worker权限。'}
op('op139')['security'] = [{'user': []}, {'delivery': []}]
next(x for x in catalog if x['id'] == 'op139')['auth'] = 'user or delivery-receipt service'
for oid in ['op132', 'op142']:
    query(oid, 'cursor', S)
    query(oid, 'limit', {'type': 'integer', 'minimum': 1, 'maximum': 100, 'default': 20})
query('op132', 'revision_id', ID, '不传读取当前版本；历史按同一来源授权分页，不篡改current指针。')
for name, schema in [('id', ID), ('state', enum('OPEN', 'ACKNOWLEDGED', 'RESOLVED')),
                     ('severity', enum('INFO', 'WARNING', 'ERROR', 'CRITICAL')), ('owner_id', S), ('resource_id', ID)]: query('op142', name, schema)

commands = registry['commands']
score = next(c for c in commands if c['command_type'] == 'SCORE')
score['operation_ids'] = list(dict.fromkeys(score['operation_ids'] + ['op135']))
new_commands = [
    {'operation_ids': ['op138'], 'command_type': 'RESULT_DELIVERY', 'owner_kind': 'integration.delivery',
     'completion_condition': '固定结果/报告的接收事实已核验并持久化，delivery为ACKED；仅已排队/已发送不表示收讫；不可恢复失败结束operation并保留重试入口。',
     'query_subject': '原请求人且仍有该task交付权限，或获准交付管理人；接收服务只可提交自身绑定回执，不获通用operation读取权。',
     'errors': ['PERMISSION_DENIED', 'EGRESS_BLOCKED', 'DELIVERY_PENDING', 'IDEMPOTENCY_CONFLICT']},
    {'operation_ids': ['op141'], 'command_type': 'USAGE_PRICING', 'owner_kind': 'dispatch.usage_pricing_job',
     'completion_condition': '固定集合逐项产生计价修订或明确失败/跳过结果，并完成适用预算差额账本；不等待供应商财务对账，不将未计价补零。',
     'query_subject': '原成本核实人且当前仍有账户/用量读取权，或获准成本管理员。',
     'errors': ['PERMISSION_DENIED', 'PRICE_SCOPE_MISMATCH', 'VERSION_CONFLICT', 'IDEMPOTENCY_CONFLICT']},
]
for command in new_commands:
    commands[:] = [x for x in commands if x['command_type'] != command['command_type']]
    commands.append(command)
for command in commands:
    for oid in command['operation_ids']:
        if oid in {x['id'] for x in catalog}: op(oid)['x-operation-command'] = copy.deepcopy(command)
s['CommandType']['enum'] = list(dict.fromkeys(s['CommandType']['enum'] + [c['command_type'] for c in new_commands]))
s['op045Response']['properties']['owner_kind']['enum'] = sorted(set(s['op045Response']['properties']['owner_kind']['enum']) | {'dispatch.usage_pricing_job'})

# Add source links for root's task/module/interface generation; do not reassign tables here.
for x in NEW:
    oid, _, _, _, _, _, owner, wp, *_ = x
    op(oid)['x-prd-source'] = ['§12.4', '§12.2', 'B-FULL-006' if oid <= 'op134' else 'B-FULL-007']
catalog.sort(key=lambda x: int(x['id'][2:]))
for path_item in api['paths'].values():
    for operation in path_item.values():
        if isinstance(operation, dict):
            for parameter in operation.get('parameters', []):
                if parameter.get('in') == 'query' and parameter.get('name') == 'limit':
                    parameter['schema'] = {'type': 'integer', 'minimum': 1, 'maximum': 100, 'default': 20}
                if parameter.get('name') == 'object_id':
                    parameter['description'] = '兼容查询名：值为选中object_version_id，服务端解析其object_key；精确版本筛选用object_version_id，按对象聚合时以object_key去重，不把多个版本计为新对象。'

write(D / 'contracts/openapi.json', api)
write(D / 'contracts/api-catalog.json', catalog)
write(D / 'contracts/operation-registry.json', registry)
print(json.dumps({'changed': ['FE-EXT-01..06', 'op131..145', 'operation-registry'],
    'new_http': len(NEW), 'new_worker_kinds': 0, 'database_owner': 'Agent A',
    'status': 'design contracts updated; generate and validate before review'}, ensure_ascii=False))

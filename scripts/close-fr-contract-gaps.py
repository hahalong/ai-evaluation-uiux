"""Apply Agent A's full-PRD FR contract closure after the frontend/B patches.

Only contract source JSON is written. No generated pages or inventory are touched.
The pure apply() function is also used by the contract validation script.
"""
import copy
import json
from pathlib import Path

R = Path(__file__).resolve().parents[1]
D = R / 'docs/development-baseline'
S = {'type': 'string', 'minLength': 1, 'maxLength': 4096}
ID = {'type': 'string', 'format': 'uuid'}
N = {'type': 'integer', 'minimum': 0}
DT = {'type': 'string', 'format': 'date-time'}
H = {'type': 'string', 'pattern': '^[a-f0-9]{64}$'}
def ref(n): return {'$ref': '#/components/schemas/' + n}
def enum(*xs): return {'type': 'string', 'enum': list(xs)}
def arr(x, minimum=0): return {'type': 'array', 'items': x, 'minItems': minimum, 'maxItems': 10000}
def obj(p, optional=(), description=''):
    return {'type': 'object', 'additionalProperties': False, 'properties': p,
            'required': [k for k in p if k not in optional], 'description': description}

def tighten(api):
    """Idempotent final cross-review corrections, also safe after an earlier apply."""
    s=api['components']['schemas']
    if 'approval_ref' in s['op065Request'].get('properties',{}):
        s['BudgetApprovalRef']=obj({k:copy.deepcopy(s['ProjectionRef']['properties'][k]) for k in ['kind','id','version','hash']},description='权威预算申请或批准来源的精确引用；四字段均必填。服务端核来源类型、当前授权、修订及摘要，不能以客户端声明替代批准。')
        s['BudgetApprovalRef']['properties']['kind']['minLength']=1
        for field in ['request_ref','approval_ref']:
            s['op065Request']['properties'][field]=ref('BudgetApprovalRef')
    s['AssetClassification']=obj({'business_line':S,'task_type_refs':arr(ref('VersionRef'))},description='业务负责人确认的稳定业务分类标识及精确任务类型版本；空task_type_refs明确表示不绑定任务类型，不授予任何权限。')
    s['AssetClassificationDraft']=copy.deepcopy(s['AssetClassification']);s['AssetClassificationDraft']['required']=[]
    for variant in s['AssetCreate']['oneOf']:
        variant['properties']['classification']=ref('AssetClassificationDraft')
    change=s['op004Request'];change['properties']['classification']=ref('AssetClassificationDraft')
    change['properties']['changes'].setdefault('properties',{})['classification']=False
    change['required']=['expected_version'];change['anyOf']=[{'required':['changes']},{'required':['classification']}]
    description='classification是资产草稿独立字段，changes仅修改类型payload，不能再嵌一份classification；显式{}清空草稿分类。payload+classification共同规范化计算content_hash，任一变化使相关试评/确认失效；无变化不创建新候选。'
    if description not in change.setdefault('x-server-guards',[]):change['x-server-guards'].append(description)
    if 'AssetDirectoryItem' in s:
        s['AssetDirectoryItem']['properties']['classification']=ref('AssetClassificationDraft')
        if 'classification' not in s['AssetDirectoryItem']['required']:s['AssetDirectoryItem']['required'].append('classification')
    s['op068Response']['properties']['draft'].setdefault('properties',{})['classification']=ref('AssetClassificationDraft')
    s['op069Response']['properties']['classification']=ref('AssetClassificationDraft')
    if 'classification' not in s['op069Response']['required']:s['op069Response']['required'].append('classification')
    for name in ['op005Request','op007Request']:
        guard='候选保存payload及classification的完整规范化内容摘要；发布必须通过AssetClassification（业务线不空，task_type_refs显式数组），每个任务类型须精确匹配同项目获准共享的已发布pipeline/TASK_TYPE版本与hash，并写asset_dependency(purpose=TASK_TYPE)。不得默认推断分类，不以分类代替权限。'
        if guard not in s[name].setdefault('x-server-guards',[]):s[name]['x-server-guards'].append(guard)
    query_specs={
        '/api/v1/assets':{'business_line':S,'governance_label':enum('DEV','REGRESSION','BLIND','ADVERSARIAL','HOLDOUT'),'task_type_version_id':ID},
        '/api/v1/task-types':{'object_type':enum('MODEL','AGENT','APPLICATION'),'q':S,'availability':enum('ACTIVE','SUSPENDED','RETIRED')}}
    for path,fields in query_specs.items():
        if path not in api['paths']:continue
        op=api['paths'][path]['get'];params=op.setdefault('parameters',[])
        for name,schema in fields.items():
            params[:]=[p for p in params if not(p['in']=='query' and p['name']==name)]
            params.append({'name':name,'in':'query','schema':schema})
        op['x-filter-source']='授权过滤后按列表所展示版本查询：business_line/task_type_version_id来自该精确版本classification及TASK_TYPE依赖；只有草稿时读draft.classification。governance_label来自相应数据版本registry.sample.metadata.governance.primary_label，相关套件/场景按精确依赖关联，不将历史标签合并或授予权限。'
    if 'ProjectionLease' in s:
        s['ProjectionLease']['properties']['generation']=ID
        if 'generation' not in s['ProjectionLease']['required']:s['ProjectionLease']['required'].append('generation')
    if 'RuntimeManualExecutionProjection' in s:
        m=s['RuntimeManualExecutionProjection'];m['properties']['my_leases']=arr(ref('ProjectionLease'))
        m['required']=[k for k in m['required'] if k!='my_lease']
        if 'my_leases' not in m['required']:m['required'].append('my_leases')
        note='my_leases仅返回本人当前人工指派且仍有权续租的全部租约（含generation/resource_epoch），可重建op111请求；无租约为空数组。my_lease仅单租约兼容可选，不能截断多资源；两者都不返回Worker token或秘密，转派/撤权后不得返回旧授权。'
        if note not in m.setdefault('x-server-guards',[]):m['x-server-guards'].append(note)
    if 'mode' in s['ImportBundle'].get('properties',{}):
        b=s['ImportBundle'];b['properties']['import_kind']=enum('ASSET','RECORD')
        if 'import_kind' not in b['required']:b['required'].append('import_kind')
        b['allOf']=[
            {'if':{'properties':{'mode':{'const':'COMMIT'},'import_kind':{'const':'ASSET'}},'required':['mode','import_kind']},'then':{'required':['selection']}},
            {'if':{'properties':{'import_kind':{'const':'RECORD'}},'required':['import_kind']},'then':{'required':['mapping_ref'],'properties':{'mode':{'const':'COMMIT'}}}},
            {'if':{'properties':{'mode':{'const':'PREVIEW'}},'required':['mode']},'then':{'properties':{'import_kind':{'const':'ASSET'}},'not':{'required':['selection']}}}]
        text='ASSET+COMMIT使用已确认预览selection；op011既有RECORD导入不经过资产预览，保留固定mapping_ref与真实来源核验。PREVIEW仅ASSET，不提供已确认selection。'
        if text not in b.setdefault('x-server-guards',[]):b['x-server-guards'].append(text)
    if 'SampleGovernance' in s:
        s['SampleGovernanceDraft']=copy.deepcopy(s['SampleGovernance']);s['SampleGovernanceDraft']['required']=[]
        s['AssetPayload_dataset_Draft']['properties']['governance']=ref('SampleGovernanceDraft')
    for name in ['StrategyModel','StrategyModelDraft']:
        s[name]['properties']['variant']=enum('BASE','FINETUNED')
    s['StrategyModel']['allOf']=[{'if':{'properties':{'variant':{'const':'FINETUNED'}},'required':['variant']},'then':{'required':['source_model']}}]
    s['StrategyModel']['description']='基础或微调模型策略；量化必须kind=Quantized、端侧必须kind=Edge，不可通过variant别名绕过各自必需字段。'
    if 'basis' in s['op032Request'].get('properties',{}):
        text='FORMAT_ONLY_VALIDATION时路径calibration_id必须等于previous_qualification的原校准依据；服务端从批准change_validation解析candidate_scorer_version_id创建新资格，不把新资格错绑旧scorer。完整校准路径仍按当前calibration的scorer产生资格。'
        if text not in s['op032Request'].setdefault('x-server-guards',[]):s['op032Request']['x-server-guards'].append(text)
    return api

def apply(api, catalog, operations):
    api, catalog, operations = copy.deepcopy((api, catalog, operations))
    api=tighten(api)
    if api.get('x-fr-contract-closure') == '20261202-a':
        return api, catalog, operations
    s = api['components']['schemas']
    def guard(name, text):
        if text not in s[name].setdefault('x-server-guards', []): s[name]['x-server-guards'].append(text)
    def update_op(opid, text):
        for path in api['paths'].values():
            for op in path.values():
                if isinstance(op, dict) and op.get('operationId') == opid:
                    op['description'] = text
        for item in catalog:
            if item['id'] == opid: item['behavior'] = text
    def add(opid, method, path, title, module, ct, request, response, behavior, async_=False):
        base = copy.deepcopy(api['paths']['/api/v1/assets']['post'])
        base.update(operationId=opid, summary=title, description=behavior, tags=[module])
        base['x-overview-contract'] = ct
        base['parameters'] = [p for p in base['parameters'] if method != 'GET' or p['name'] != 'Idempotency-Key']
        if '{id}' in path: base['parameters'].append({'name':'id','in':'path','required':True,'schema':ID})
        if method == 'GET':
            base['parameters'] += [{'name':'cursor','in':'query','schema':S}, {'name':'limit','in':'query','schema':{'type':'integer','minimum':1,'maximum':100,'default':20}}]
        base.pop('requestBody', None)
        if request: base['requestBody'] = {'required':True,'content':{'application/json':{'schema':ref(request)}}}
        base['responses'].pop('201', None)
        status = '202' if async_ else ('200' if method == 'GET' else '201')
        base['responses'][status] = {'description':behavior,'content':{'application/json':{'schema':ref(response)}}}
        api['paths'].setdefault(path, {})[method.lower()] = base
        catalog[:] = [v for v in catalog if v['id'] != opid]
        catalog.append({'id':opid,'method':method,'path':path,'title':title,'module':module,'ct':ct,
                        'request':request,'response':response,'behavior':behavior,'auth':'user','async_':async_})

    s['ObjectObservability'] = obj({'layer':enum('APPLICATION','MODEL','KNOWLEDGE','INDEX','VECTOR','RETRIEVAL','RERANK','POSTPROCESS','AGENT_MEMBER','DEVICE_STATE'),
        'availability':enum('AVAILABLE','UNAVAILABLE','NOT_APPLICABLE'),'reason':S,
        'record_kinds':arr(S),'component_ref':ref('VersionRef')},['component_ref'],
        '登记客观可观测能力，不等于批准排除必测项；范围内缺记录仍UNKNOWN，黑盒N/A需冻结前批准。')
    s['op012Request']['properties'].update(display_name=S,owner_id=S,observability=arr(ref('ObjectObservability'),1))
    for key in ['display_name','owner_id','observability']:
        if key not in s['op012Request']['required']:s['op012Request']['required'].append(key)
    guard('op012Request','owner_id是当前项目真实对象技术负责人，不用created_by替代；关键依赖的精确版本/build/hash按对象类型验证，缺项只允许登记受限探索，不能据URL说明书宣称复现就绪。')

    # Preview is a distinct IMPORT work mode. It never creates asset candidates.
    s['ImportSource'] = {'oneOf':[
        obj({'kind':{'const':'FILE'},'file_ref':ref('VersionRef'),'source_revision':S}),
        obj({'kind':{'const':'PASTE'},'text':{'type':'string','minLength':1,'maxLength':1000000},'media_type':enum('text/csv','text/tab-separated-values','text/plain'),'source_revision':S})]}
    s['ImportPreviewRequest'] = obj({'source':ref('ImportSource'),'parser_ref':ref('VersionRef')})
    s['ImportPreviewSheet'] = obj({'sheet_key':S,'columns':arr(S,1),'suggested_header_row':N,
        'rows':arr(obj({'row_number':N,'cells':arr({'type':['string','number','boolean','null']})})),
        'errors':arr(obj({'row_number':N,'column':S,'code':S,'message':S},['row_number','column']))})
    s['ImportPreviewResult'] = obj({'sheets':arr(ref('ImportPreviewSheet'),1),'source_hash':H,
        'parser_ref':ref('VersionRef'),'source_revision':S,'truncated':{'type':'boolean'}})
    s['ImportPreviewView'] = obj({'id':ID,'state':enum('QUEUED','RUNNING','COMPLETED','FAILED'),
        'row_version':N,'preview_hash':H,'result':ref('ImportPreviewResult'),'error_code':S},['preview_hash','result','error_code'])
    s['ImportSelection'] = obj({'sheet_key':S,'header_row':N,'mapping_rules':arr(ref('MappingRule'),1)},
        description='用户确认的sheet、表头及受限映射；服务端保存规范化摘要。单一源列不能重复映射到冲突目标，INPUT不得引用expected/封存字段。')
    s['op146Response'] = copy.deepcopy(s['op009Response']) if 'op009Response' in s else obj({'operation_id':ID,'status_url':S})
    # Existing async import uses the standard operation response rather than a new receipt shape.
    old_import = api['paths']['/api/v1/imports']['post']
    async_ref = old_import['responses']['202']['content']['application/json']['schema']['$ref'].split('/')[-1]
    s['op146Response'] = copy.deepcopy(s[async_ref])
    add('op146','POST','/api/v1/import-previews','解析导入来源并建立预览','数据处理','CT08','ImportPreviewRequest','op146Response',
        '创建mode=PREVIEW的ingestion.import_job及IMPORT工作；粘贴按受控文本文件存储，固定源修订/摘要。仅解析预览，不创建候选/参考关联；结果经op058保存，op147读取。',True)
    add('op147','GET','/api/v1/import-previews/{id}','读取导入预览与表头','数据处理','CT08',None,'ImportPreviewView',
        '当前来源文件读取权与项目权限过滤；仅返回预览页/列错误，已完成结果含preview_hash，未完成不能确认导入。封存字段按当前用途投影。')
    s['op009Request'] = obj({'preview_id':ID,'preview_hash':H,'selection':ref('ImportSelection'),
        'target_asset_id':ID,'expected_version':N}, description='沿现有op009确认预览并创建正式导入；版本不符409且保留选择，不重新上传文件。')
    guard('op009Request','锁定已完成PREVIEW作业；核源文件/解析器/preview_hash/当前权限与目标asset版本，固定selection。新COMMIT作业引用preview_id；同幂等键重放，同预览可显式不同目标/映射但不得原位改已提交规格。')
    update_op('op009','仅接受已完成且当前有权的预览；确认sheet/表头/映射，固定来源修订和selection后新建COMMIT导入。有效行成候选、错误隔离；重复列、标签冲突、不可读引用逐字段返回；参考沿op056/109分权存储。')
    bundle = s['ImportBundle']; bundle['properties'].update(mode=enum('PREVIEW','COMMIT'),selection=ref('ImportSelection'))
    bundle['required'] = [k for k in bundle['required'] if k != 'mapping_ref'] + ['mode']
    bundle['allOf'] = [{'if':{'properties':{'mode':{'const':'COMMIT'}},'required':['mode']},'then':{'required':['selection']}}]
    guard('ImportBundle','PREVIEW仅执行受限解析并通过op058.preview_result保存，不创建候选或引用参考；COMMIT仅执行已确认的固定selection。mode不改变七种work.kind或MQ队列。')
    previous_rows = copy.deepcopy(s['op058Request'])
    s['op058Request'] = {'oneOf':[previous_rows, obj({'preview_result':ref('ImportPreviewResult'),'chunk_hash':H})],
        'x-server-guards':['从持久work/import_job读取mode；PREVIEW只能提交preview_result并校验source_hash/parser/source_revision，COMMIT只能提交rows。PREVIEW结果不可当候选，重放同摘要回执，异摘要冲突。']}
    for command in operations['commands']:
        if command['command_type']=='IMPORT' and 'op146' not in command['operation_ids']:command['operation_ids'].append('op146')

    # A task type is an explicit, non-executable subtype of an existing pipeline asset.
    s['TaskTypeDefinition'] = obj({'key':S,'display_name':S,'object_types':arr(enum('MODEL','AGENT','APPLICATION'),1),
        'input_schema':{'type':'object'},'protocol_refs':arr(ref('VersionRef')),
        'required_record_kinds':arr(S,1),'metric_refs':arr(ref('VersionRef'),1),
        'environment_requirements':arr(S),'allowed_acquisition_modes':arr(enum('AUTO','MANUAL','EXISTING_RECORDS'),1)},
        description='可发布任务类型目录定义；目录发布不授予执行权限或证明执行/评分就绪。按所选路径解析所需记录与能力。')
    for name, draft in [('AssetPayload_pipeline',False),('AssetPayload_pipeline_Draft',True)]:
        original = copy.deepcopy(s[name])
        original.setdefault('properties',{})['role'] = {'const':'WORKFLOW'}
        definition = copy.deepcopy(s['TaskTypeDefinition'])
        if draft: definition['required'] = []
        subtype = obj({'role':{'const':'TASK_TYPE'},'definition':definition})
        if draft: subtype['required']=['role']
        s[name] = {'oneOf':[original,subtype], 'description':'pipeline资产的WORKFLOW与TASK_TYPE子型。TASK_TYPE用同一候选/双确认/发布机制，既不要求已有可执行DAG，也不构成第20类资产。'}
    for n in ['AssetPayload_scenario','AssetPayload_scenario_Draft','PlanConfig','PlanDraftConfig']:
        s[n]['properties']['task_type_ref']=ref('VersionRef')
    guard('PlanConfig','声明任务类型时必须用已发布pipeline/TASK_TYPE精确task_type_ref，不以自由task_type文字作为运行规格；预检按所选AUTO/MANUAL/EXISTING_RECORDS及评分方式检查记录、环境、执行器和资格。缺能力阻断该路径，不使目录发布失效。')
    s['TaskTypeList'] = obj({'items':arr(obj({'version_ref':ref('VersionRef'),'definition':ref('TaskTypeDefinition'),
        'availability':enum('ACTIVE','SUSPENDED','RETIRED'),'readiness_scope':{'const':'DIRECTORY_ONLY'}})), 'next_cursor':S},['next_cursor'],
        '目录本身不证明具体对象/路径就绪；具体计划预检另算。只返回当前可见发布版本。')
    add('op148','GET','/api/v1/task-types','查询版本化任务类型目录','资产管理','CT02',None,'TaskTypeList',
        '按pipeline/TASK_TYPE投影目录，按对象类型/业务/状态过滤；写入仍复用op002—008双确认版本发布。已发布目录不等于自动执行/评分就绪。')

    # Governance labels do not grant permissions or erase disclosure history.
    s['SampleGovernance'] = obj({'primary_label':enum('DEV','REGRESSION','BLIND','ADVERSARIAL','HOLDOUT'),
        'source_namespace':S,'independent_group_key':S,'equivalent_group_keys':arr(S),
        'usage_purposes':arr(enum('DEVELOPMENT','REGRESSION','BLIND_EVALUATION','ADVERSARIAL_EVALUATION','QUALIFICATION_HOLDOUT'),1)},
        description='主标签、用途与实际授权分别校验；BLIND+HOLDOUT主标签HOLDOUT且双约束。近重复归同独立组；改标签/复制不能清空披露历史。')
    s['SampleGovernance']['allOf']=[{'if':{'properties':{'usage_purposes':{'contains':{'const':'QUALIFICATION_HOLDOUT'}}},'required':['usage_purposes']},'then':{'properties':{'primary_label':{'const':'HOLDOUT'}}}}]
    for n in ['AssetPayload_dataset','AssetPayload_dataset_Draft']:
        s[n]['properties']['governance']=ref('SampleGovernance')
        if n=='AssetPayload_dataset' and 'governance' not in s[n]['required']:s[n]['required'].append('governance')
    s['SourceDisclosureCommand']=obj({'source_namespace':S,'independent_group_key':S,'purpose':S,
        'audience':S,'occurred_at':DT,'reason':S,'evidence_refs':arr(ref('VersionRef'),1)})
    s['SourceDisclosureReceipt']=obj({'id':ID,'recorded_at':DT,'disclosed':{'const':True}})
    add('op149','POST','/api/v1/source-disclosures','追加来源组披露记录','资产管理','CT02','SourceDisclosureCommand','SourceDisclosureReceipt',
        '有权维护人登记外部已披露事实；系统实际参考读取亦由registry公开Port追加同一来源组台账。只追加，不提供恢复未披露动作；发布/资格/冻结查询跨复制版本及近重复组的历史披露，不据主标签赋权。')

    # Full recalibration remains default; format-only exceptions require independent evidence.
    s['ScorerChangeValidation']=obj({'previous_qualification_id':ID,'previous_scorer_ref':ref('VersionRef'),
        'candidate_scorer_ref':ref('VersionRef'),'scope_hash':H,'changed_paths':arr(S,1),
        'validation_evidence_refs':arr(ref('VersionRef'),1),'conclusion':{'const':'NO_BEHAVIOR_IMPACT'},'reason':S})
    s['ScorerChangeValidationReceipt']=obj({'id':ID,'content_hash':H,'approved_by':S})
    add('op150','POST','/api/v1/scorers/{id}/change-validations','批准裁判格式变更验证','自动评分','CT17','ScorerChangeValidation','ScorerChangeValidationReceipt',
        '独立质量审核人核验确切前后版本、受影响范围和验证证据；只允许无行为影响的格式变更。模型/提示/规约/关键预处理或解析语义变化拒绝豁免并要求完整校准；本记录不自动产生资格。')
    s['op032Request']['properties'].update(basis=enum('FULL_CALIBRATION','FORMAT_ONLY_VALIDATION'),
        change_validation_id=ID,previous_qualification_id=ID)
    s['op032Request'].setdefault('allOf',[]).append({'if':{'properties':{'basis':{'const':'FORMAT_ONLY_VALIDATION'}},'required':['basis']},
        'then':{'required':['change_validation_id','previous_qualification_id'],'properties':{'decision':{'const':'APPROVE'}}}})
    guard('op032Request','basis省略等于FULL_CALIBRATION。格式替代必须引用op150独立批准记录，前资格仍适用、同scope、精确候选版本，保留前资格/校准依据；不能用客户端NO_BEHAVIOR_IMPACT声明绕过。漂移暂停和撤销始终按当前资格范围即时生效。')

    # Correction chains and reassignment never transfer submitted/private opinions.
    s['op025Request']['properties'].update(previous_batch_id=ID,correction_reason=S)
    s['op025Request'].setdefault('allOf',[]).append({'if':{'required':['previous_batch_id']},'then':{'required':['correction_reason']}})
    guard('op025Request','更正必须引用同task/purpose的前轮；锁前轮及链根分配round_no并防分叉，同链一前轮最多一个后继。仍在审轮次先取消或完成，不原位覆盖；改标准/材料范围须新plan/manifest。新轮完整走分派仲裁抽检锁定；旧锁定及快照保持可查。')
    s['ReviewReassignment']=obj({'expected_version':N,'reviewer_id':S,'reason':S})
    s['ReviewReassignmentReceipt']=obj({'previous_assignment_id':ID,'new_assignment_id':ID,'row_version':N})
    add('op151','POST','/api/v1/review-assignments/{id}/reassign','转派缺席评审','人工评测','CT16','ReviewReassignment','ReviewReassignmentReceipt',
        '当前有权分派人CAS原PENDING/IN_REVIEW指派，核新真实人独立性/利益冲突。原指派标REASSIGNED并保持原私有草稿；新指派建立独立盲键，不拷贝草稿。已提交/已锁轮次拒绝转派，改意见走新轮。')
    s['ReviewProtocol']['properties']['blind_object']={'const':True}
    s['ReviewProtocol']['properties']['blind_auto_score']={'const':True}
    guard('ReviewProtocol','正式首轮初评必须隐藏对象身份、AI判断和其他人意见；仲裁/质量审核按独立角色另投影。草稿可缺字段，但发布/冻结不能以false取消双盲。')
    s['ReviewProtocolDraft']=copy.deepcopy(s['ReviewProtocol'])
    s['ReviewProtocolDraft']['required']=[]
    for key in ['blind_object','blind_auto_score']:s['ReviewProtocolDraft']['properties'][key]={'type':'boolean'}
    s['AssetPayload_rubric_Draft']['properties']['review_protocol']=ref('ReviewProtocolDraft')

    s['SubscriptionDecision']=obj({'expected_version':N,'decision':enum('ENABLE','DISABLE'),
        'config_hash':H,'validation_ref':ref('VersionRef'),'reason':S},['validation_ref'])
    s['SubscriptionDecision']['allOf']=[{'if':{'properties':{'decision':{'const':'ENABLE'}},'required':['decision']},'then':{'required':['validation_ref']}}]
    s['SubscriptionDecisionReceipt']=obj({'id':ID,'decision_id':ID,'row_version':N,'enabled':{'type':'boolean'}})
    add('op152','POST','/api/v1/subscriptions/{id}/decisions','批准启用或停用持续评测订阅','消息与集成','CT24','SubscriptionDecision','SubscriptionDecisionReceipt',
        'op039仅保存disabled草稿。业务/评测获授权负责人确认精确config_hash；ENABLE需同触发源/对象/套件的当前接入验证、触发验签与预算/权限，保存不可变决定后启用。DISABLE停后续触发，不取消已建任务。每次触发仍预检/冻结，缺预算可恢复，人评不自动锁定。')
    update_op('op039','只建立enabled=false的订阅草稿，scope固定对象、触发条件、精确套件、继承配置和预算策略；启用需op152批准当前config_hash及接入验证。触发重新预检/冻结，不沿用失效授权；去抖键不吞不同源版本。')
    s['ProposalDecision']=obj({'expected_version':N,'decision':enum('REJECT','CANCEL'),'reason':S})
    s['ProposalDecisionReceipt']=obj({'id':ID,'decision_id':ID,'state':enum('REJECTED','CANCELLED'),'row_version':N})
    add('op153','POST','/api/v1/proposals/{id}/decisions','拒绝或取消助手建议','AI助手','CT25','ProposalDecision','ProposalDecisionReceipt',
        '实际用户当前目标权限和CAS校验；REJECT只接受PROPOSED，CANCEL接受GENERATING/PROPOSED。追加理由与状态，不改目标草稿；ADOPTED不能撤销已生效草稿。停止建议的后续写入，迟到生成只留事实不复活；已发生模型用量照常记录，不取消正式任务。')
    s['op042Request']['properties']['accepted_paths']['minItems']=1
    guard('op042Request','仅当前PROPOSED可采纳；与op153共锁proposal防竞态。拒绝/取消/过期后不可采纳，用户编辑按目标正常草稿Port处理。')
    s['DiagnosisDecision']=obj({'expected_version':N,'decision':enum('CONFIRM','DISMISS'),
        'category':enum('PRODUCT','REQUIREMENT','DATA','SCORING','PLATFORM'),'evidence_ids':arr(ID,1),'reason':S})
    s['DiagnosisDecisionReceipt']=obj({'id':ID,'decision_id':ID,'state':enum('CONFIRMED','DISMISSED'),'row_version':N})
    add('op154','POST','/api/v1/diagnoses/{id}/decisions','确认问题分类与诊断依据','结果与报告','CT23','DiagnosisDecision','DiagnosisDecisionReceipt',
        '评测负责人核原记录和来源后确认五类归责或驳回假设；AI只建议。追加决定及精确证据，外部缺陷仍由原系统维护关闭；未复现不自动判无问题。')
    guard('op037Request','新建仅OPEN假设；确认分类/依据走op154。不因缺记录推断根因，自动/人评/已有记录分别追溯真实来源。')
    catalog.sort(key=lambda v:int(v['id'][2:]))
    api['x-fr-contract-closure'] = '20261202-a'
    api=tighten(api)
    return api, catalog, operations

if __name__ == '__main__':
    paths = [D/'contracts/openapi.json',D/'contracts/api-catalog.json',D/'contracts/operation-registry.json']
    outputs = apply(*(json.loads(p.read_text()) for p in paths))
    for p,data in zip(paths,outputs): p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'operations_added':'op146-op154','http_operations':len(outputs[1]),'schemas':len(outputs[0]['components']['schemas'])}))

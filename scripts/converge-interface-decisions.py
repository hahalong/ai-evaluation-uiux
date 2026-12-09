"""Apply the 2026-12-01 design decisions after historical CT extraction."""
import copy, json
from collections import Counter
from pathlib import Path
R=Path(__file__).resolve().parents[1]
D=R/'docs/interface-directory'
C=R/'docs/development-baseline/contracts'

def apply(data, code_boundary):
    rows=data['rows']; by={r['id']:r for r in rows}
    api=json.loads((C/'api-catalog.json').read_text())
    spec=json.loads((C/'openapi.json').read_text())
    dto={}
    new_names={109:'ReferenceService.attach_stage',110:'ReferenceRelease.link_candidate',111:'ManualExecutionService.heartbeat',112:'EffortService.append',113:'EffortService.confirm',114:'EffortService.list'}
    extensions=json.loads((C/'extension-ownership.json').read_text())
    new_names.update({int(k[2:]):v[0] for k,v in extensions.items()})
    for op in api:
        n=int(op['id'][2:]); id=op['id']
        if id not in by:
            h=copy.deepcopy(by['op056' if n in (109,110) else 'op085' if n==111 else 'op063'])
            h.update(id=id,target='http-'+id,application_port='AP'+str(n),related=[],external=['受控服务'] if n in (109,110) else ['Web前端'],product_providers=['P01'] if n in (109,110) else ['P02'] if n==111 else ['P14'],product_callers=['P01'] if n==109 else ['P07'] if n==110 else ['P02'])
            h['providers']=[op['module']];h['callers']=['API接口'];rows.append(h);by[id]=h
            port=copy.deepcopy(by['AP056' if n in (109,110) else 'AP085' if n==111 else 'AP063'])
            signature=new_names[n]+('(ctx, request)' if op['method']=='GET' else '(ctx, request, uow)')
            port.update(id=h['application_port'],name=signature,operation=signature,component=new_names[n].split('.')[0],providers=h['providers'],callers=['API接口'],product_providers=h['product_providers'],product_callers=h['product_callers'],target='contract-AP'+str(n),target_source=h['target'],source=id,related=[id])
            rows.append(port);by[port['id']]=port
        h=by[id]
        if id in extensions:
            h.update(product_providers=extensions[id][1],product_callers=extensions[id][1],
                external=['Web前端'],product_note='按主PRD逐条对齐确定的业务归属；所属领域工作包同时交付前端与后端。')
        h.update(name=op['title'],operation=op['method']+' '+op['path'],providers=[op['module']],scenario=op['behavior'] or h['scenario'],status='V1.3 已裁定设计',stage='B1；专项按工作包批次',source='附录B '+id)
        h['component']=h['operation']
        operation=spec['paths'][op['path']][op['method'].lower()]
        request=op.get('request') or '无请求体；路径及查询参数见原合同'
        response='；'.join(code+': '+str(value.get('description','')) for code,value in operation['responses'].items())
        h.update(inputs='RequestContext；'+request,outputs=(op.get('response') or '响应见逐项合同')+'；'+response)
        dto[id]={'请求':h['inputs'],'响应':h['outputs']}
        port=by[h['application_port']]
        port.update(providers=h['providers'],inputs=h['inputs'],outputs=h['outputs'],scenario=h['scenario'],status='设计补充／V1.3已裁定')
        port.update(product_providers=h['product_providers'],product_callers=h['product_callers'])
        if port['id'].startswith('AP'):
            port['note']='路由鉴权后调用所属模块应用Port；本地事务，不传跨进程uow；字段以同源HTTP合同为准。'
            port['target_source']=h['target']
        h['call_chain']='、'.join(h['external'] or h['callers'])+' → API接口路由/鉴权 → '+'、'.join(h['providers'])
        if n>108:h['note']='新增V1.3合同；请求主体及字段以附录B为准。'
    # Keep every new operation assigned to one implementation package.
    task_path=R/'docs/development-baseline/tasks/tasks.json'
    tasks=json.loads(task_path.read_text())
    for task in tasks:
        task['api_ids']=[x for x in task['api_ids'] if x not in extensions]
        task['api_ids']+=sorted(x for x,v in extensions.items() if x in dto and v[2]==task['id'])
    task_path.write_text(json.dumps(tasks,ensure_ascii=False,indent=2)+'\n')
    # New event facts share the existing audit consumer, with independently typed payloads.
    events=json.loads((C/'event-contracts.json').read_text())
    for ev in events:
        eid=ev['routing_group']+'.'+ev['type']
        if eid in by or any(r['kind']=='消息事件' and r['id'].startswith(ev['routing_group']+'.') for r in rows):continue
        row=copy.deepcopy(by['EV15.audit.append.requested'])
        row.update(id=eid,name=ev['type'],operation=ev['type'],providers=['运维监控'],callers=['运维监控'],
            product_providers=['P15'],product_callers=['P15'],source='附录E '+ev['type'],
            target='event-'+ev['routing_group'],scenario=ev['semantics'],related=[],refs=[],
            component='operations.audit')
        rows.append(row);by[eid]=row
    (D/'http-dto-index.json').write_text(json.dumps(dto,ensure_ascii=False,indent=2)+'\n')
    fixes={
      'CT09.1':('QualificationService.inspect(ctx, scorer_refs, scope_hash)','自动评分','方案管理','精确评分器/模型/指标版本、用途与范围摘要','资格版本、状态、适用范围和缺口；只读'),
      'CT09.2':('ReviewReadiness.inspect(ctx, protocol_ref, assignments, scope_hash)','人工评测','方案管理','精确协议、人员指派、范围、材料摘要','独立性、资格、材料完整性及缺口；只读'),
      'CT09.3':('Policy.check(ctx, action, resource_ref, purpose)','权限管理','方案管理','主体、项目、动作、资源版本、用途','允许/拒绝、权限版本及原因；当前权威判断'),
      'CT22.1':('Dispatch.enqueue(ctx, kind=SCORE, owner_ref, bundle_ref, uow)','任务调度','自动评分','flow_id、SCORE owner、ScoringBundle引用、去重键','work_id、技术状态；不返回评分结果'),
      'CT25.1':('Aggregation.refresh(ctx, flow_id, selection_ref, uow)','结果与报告','流程编排、消息与集成','flow、manifest、精确结果及材料选择；必要集合摘要','snapshot_id、selection_hash、quality_conclusion；同选择返回原快照'),
      'CT25.2':('Assessment.read_candidates(ctx, flow_id, selection_ref)','自动评分','结果与报告','flow及精确候选结果选择、当前用途权限','CandidateScoreSet；只读，不创建快照'),
      'CT25.3':('Review.read_locked_results(ctx, flow_id, purpose, selection_ref)','人工评测','结果与报告','flow、FORMAL_SCORE目的、精确锁定结果选择','LockedReviewSet；只读，不创建快照'),
      'CT26.1':('SnapshotReader.get_projection(ctx, snapshot_id, purpose, fields)','结果与报告','消息与集成、AI助手','精确快照、当前主体、用途、允许字段','不可变快照投影与当前可读证据；无验收写权'),
      'CT29.1':('UsageService.record(ctx, UsageRecord, uow)','任务调度','AI助手','调用来源键、模型用途、原始数量、可空价格/attempt','追加用量回执；同源键不重复计量'),
      'CT31.1':('IssueAdapter.sync(ctx, issue_link, source_key)','消息与集成','消息与集成','外部项目映射、最小获准事实、稳定来源键','外部编号、版本、回执或待核查状态；超时先查询'),
      'CT31.2':('Trigger.start(ctx, trigger_receipt, uow)','流程编排','消息与集成','已验签去重的触发回执、精确输入版本、当前主体','task_id、准备缺口；调用方案Port形成草稿，预检/确认/冻结照常'),
      'CT34.1':('Dispatch.drain(ctx, scope, uow)','任务调度','运维监控','获准资源/Worker范围和原因、expected_version','停止新领取回执；在途流程仍核查和清理'),
      'CT34.2':('ResourceService.isolate(ctx, resource_ref, reason, uow)','任务调度','运维监控','精确资源及代次、核查依据','隔离状态和审计回执；不伪造清理成功'),
      'CT34.3':('Orchestrator.reconcile(ctx, flow_id, evidence_refs, uow)','流程编排','运维监控','当前核查权限、流程、动作与清理证据','追加核查结果；资源变化调用调度Port'),
      'CT34.4':('DeliveryService.replay(ctx, delivery_id, expected_version, uow)','消息与集成','运维监控','精确消息/死信、修复依据、当前权限','同原event_id重放回执；不绕Inbox'),
      'CT35.1':('ReferenceCandidate.create(ctx, locked_result_ref, uow)','资产管理','人工评测','REFERENCE_LOCK锁定引用、用途、精确样本版本','候选资产版本；关联未完成不得发布'),
      'CT35.2':('ReferenceRelease.link_candidate(ctx, request)','参考数据管理','人工评测','op110Request；锁定参考与精确候选、材料摘要','op110Response；关联回执与状态'),
      'CT35.3':('Validation.record(ctx, result_ref, uow)','资产管理','自动评分','真实验证/校准结果引用、精确候选版本、expected_version','验证登记回执；不自动批准专业资格'),
      'CT45.1':('Policy.resolve_mandatory_scope(ctx, rule_refs, unit_refs, exclusions)','权限管理','方案管理','已发布适用规则、精确单位、事前排除批准记录','原必要/批准排除/有效必要集合与hash；资产版本由Registry公开Port提供'),
    }
    for id,(name,provider,caller,inp,out) in fixes.items():
        r=by[id];r.update(name=name,operation=name,providers=provider.split('、'),callers=caller.split('、'),inputs=inp,outputs=out,scenario='按输入的项目、版本与用途校验；写入仅由上述责任模块执行。'+out,status='V1.3 已裁定设计',note='2026-12-01 三方评审裁定；替换历史CT组中混合输入输出。',mode='同进程公开Port' if id!='CT35.2' else '内部HTTPS：op110')
        r['call_chain']=caller+' → '+provider
        r['component']=name.split('(')[0]
    for id,ps in {'CT34.1':['P14'],'CT34.3':['P02'],'CT45.1':['P13']}.items():by[id]['product_providers']=ps
    by['RG03'].update(mode='同进程只读公开Port',status='设计补充／V1.3已裁定',scenario=by['CT26.1']['outputs'],note='复用CT26.1；不是业务验收命令。')
    by['RF01'].update(mode='内部HTTPS：POST /internal/v1/references/link-candidate（op110）',status='设计补充／V1.3已裁定',inputs=by['op110']['inputs'],outputs=by['op110']['outputs'],related=['CT35.2','op110'],note='参考服务自己的本地事务；失败按锁定结果与候选版本的稳定键恢复，不跨进程传uow。')
    for id in ['op061','AP061']:
        by[id].update(providers=['任务调度'],status='设计补充／V1.3已裁定',note='Dispatch持有invocation回执账；按已登记执行/评分用途路由给对应领域Port，Worker不能选择业务owner。')
    by['XT09'].update(status='设计补充／V1.3已裁定',note='API接口缓存可见性投影；权限管理缓存授权投影；调度缓存资格/资源提示；参考服务缓存用途投影。失效后重查权威记录。',scenario='项目/主体/用途/版本/撤权代次隔离；缓存不是授权或租约权威。')
    by['EV04.work.completed']['callers']=['数据处理','资产管理','方案管理','自动评分','结果与报告','流程编排']
    by['EV04.work.completed']['product_callers']=['P01','P02','P06','P08']
    by['EV04.work.completed']['scenario']='按七类kind唯一语义消费者处理：IMPORT→ingestion，VALIDATION→registry，PILOT→plan_compiler，CALIBRATION/SCORE→assessment，REPORT→aggregation，EXECUTE→workflow。读取已经提交的owner事实，不重复终结owner。'
    by['EV12.pack.revoked']['callers']=['API接口','权限管理','任务调度','参考数据管理','流程编排']
    by['EV12.pack.revoked']['scenario']='各消费者独立队列/Inbox：API可见性投影、policy授权缓存、dispatch资格/派工、reference用途投影失效；workflow停止新的受限动作。实时权威鉴权仍是前置。'
    by['EV12.pack.revoked']['product_callers']=['P01','P02','P13','P14']
    by['EV12.pack.revoked']['product_note']='五个已登记技术消费者；只失效各自投影，不替代实时鉴权。'
    for r in rows:
        if r['kind']=='消息事件':
            r.update(inputs='EventEnvelope/2.0；完整payload见附录E',outputs='已提交领域事实引用；每个语义消费者独立Inbox',status='V1.3 已裁定设计')
            r['call_chain']='、'.join(r['providers'])+' → Outbox/消息与集成 → '+'、'.join(r['callers'])
        if r['kind']=='插件接口':
            r['note']='平台封装合同由附录E插件协议定义；引擎版本/build_digest与支持能力在相应资格作业后登记，未批准绑定不得进入正式流程。'
        if '待明确' in r['status']:
            r['status']='设计补充／V1.3已裁定'
        for key in ['note','product_note']:
            if 'IF-Q' in r[key]:r[key]='按本接口已裁定的提供方、调用方和合同实施；原技术问题的处置见IF-D01—08，不增加其他模块写入权。'
        if 'IF-Q' in r['source']:r['source']='§3.3/12；附录E已定撤权订阅'
        for k in ['note','scenario','inputs','outputs']:
            r[k]=r[k].replace('；未列字段须在接口待明确项收敛','；逐字段以附录B/C/E为准').replace('精确用途、撤权队列和订阅身份仍须IF-Q05确认','精确订阅见附录E').replace('IF-Q01仍须确认回执接收责任。','').replace('内部Port还是HTTP承载仍见IF-Q03','同进程只读Port').replace('撤权消费者清单仍见IF-Q05','撤权消费者见附录E')
            r[k]=r[k].replace('涉及多操作的精确签名仍以待明确项为准。','分组中的各方法按当前逐接口签名实施，字段由附录B/C/E定义。')
    rows[:]=[r for r in rows if r['kind']!='消息处理接口']
    owners={'API接口':[],'权限管理':['P13'],'资产管理':['P01'],'数据处理':['P01'],'方案管理':['P02'],'流程编排':['P02'],'任务调度':['P14'],'自动评分':['P06'],'人工评测':['P07'],'结果与报告':['P08'],'消息与集成':['P10','P11'],'运维监控':['P15'],'参考数据管理':['P01']}
    for event in [r for r in rows if r['kind']=='消息事件']:
        for n,consumer in enumerate(event['callers'],1):
            id='SUB-'+event['id'].replace('.','-')+'-'+str(n)
            r=dict(id=id,name=consumer+'.handle('+event['operation']+')',operation=consumer+'.handle('+event['operation']+')',providers=[consumer],callers=['消息与集成'],kind='消息处理接口',mode='独立AMQP队列→公开处理器',scenario=event['scenario'],refs=[event['id']],note='消费者名+event_id幂等；业务及Inbox提交后ACK；未知版本隔离。',external=[],status='设计补充／V1.3已裁定',target='contract-'+id,product_providers=owners[consumer],product_callers=['P15'],product_note='按语义消费职责归属。',inputs='EventEnvelope/2.0；消费者名字和队列见附录E',outputs='ConsumerReceipt{processed,duplicate,deferred,reason_code}',source=event['id'],stage='与领域工作包一致',related=[event['id']],component=consumer+'.event_handler')
            rows.append(r)
    data['decisions']=[
      ['IF-D01','引擎回执归属','op061/AP061由任务调度接收并保存invocation回执；执行/评分领域分别验证和写入结果。','任务调度、执行器、自动评分','op061；CT38/39'],
      ['IF-D02','复合CT签名','资格、汇总、查询、运维及强制范围拆为单一方法/单一提供方；不从组摘要猜输入输出。','各责任模块','CT09/25/31/34/35/45'],
      ['IF-D03','结果查询承载','CT26.1/RG03为同进程只读SnapshotReader；业务验收仅由op035执行。','结果与报告','CT26.1；RG03'],
      ['IF-D04','助手计量身份','控制端助手调用UsageService Port；op063专供Worker；无真实attempt不伪造。','AI助手、任务调度','CT29.1；op112/113'],
      ['IF-D05','撤权缓存消费者','API、policy、dispatch、reference、workflow分别独立队列；敏感操作实时鉴权。','权限管理及五消费者','EV12；附录E'],
      ['IF-D06','工作完成路由','七类kind固定唯一领域处理人；AUTO_SCORE只为PlanIR节点，编译为SCORE；消息不重复终结owner。','任务调度与领域owner','§18.5；附录E'],
      ['IF-D07','封装合同与引擎资格','平台生命周期/评分协议固定；具体引擎版本、build_digest和能力测试是绑定启用的进入条件。','执行器、自动评分','附录E插件协议；WP-37—39'],
      ['IF-D08','参考跨进程关联','暂存op056→主数据提交→op109关联；人评参考经op110；本地事务和稳定键恢复。企业端点在环境配置时绑定。','参考数据管理、资产管理、人工评测','op056/109/110；附录E'],
    ]
    # CT08.x：方案管理受理事务经调度公开边界创建独立试评工作项（Dispatch 裁定 V2，2026-12-09）。
    # 复跑生成链时必须保留，不能只存在于 dist 手改结果。
    if not any(r['id']=='CT08.x' for r in rows):
        ct08x=copy.deepcopy(by['CT04.1'])
        ct08x.update(id='CT08.x',name='Dispatch.enqueue',operation='Dispatch.enqueue(kind=PILOT, spec_ref, uow)',
            providers=['任务调度'],callers=['方案管理'],component='Dispatch.enqueue',
            scenario='方案管理受理事务为独立试评创建持久工作项；按(pilot_id,phase,segment_ref)幂等，不挂正式流程节点。',
            refs=['CT08','CT04.1'],
            note='唯一逻辑工作键；试评角色限定。不产生manifest/run/trial/snapshot，证据只写PILOT上下文；输入输出沿用原CT组约束。',
            external=[],status='设计补充／V1.3已裁定',stage='B1；专项按工作包批次',target='s400',
            product_providers=['P02'],product_callers=['P02'],related=['op080','op088'],
            inputs='试评工作规格、阶段/子段、材料摘要、能力、预算作用域',outputs='work_id',
            call_chain='方案管理 → 任务调度',
            code_boundary='跨仓库（无前缀路径位于 ai-evaluation-platform）：platform-infra:platform_infra/src/eval_platform_infra/dispatch/ports（协议）；execution/application/dispatch.py（同进程实现）')
        rows.insert(next((i for i,r in enumerate(rows) if r['id']=='CT09.1'),len(rows)),ct08x);by['CT08.x']=ct08x
        data['ct_index']['CT08'].append('CT08.x')
    data['questions']=[]
    data['product_mapping_basis'].update(date='2026-12-01',status='V1.3开发设计；IF-Q01—08已由设计裁定，环境值按对应就绪门槛登记。')
    data['coverage'].update(http_count=len(api),event_count=sum(r['kind']=='消息事件' for r in rows),event_groups=len(events),total=len(rows),kinds=dict(Counter(r['kind'] for r in rows)))
    for r in rows:r['code_boundary']=code_boundary(r)
    return data

"""详细设计规则参考，不访问业务系统。"""
def topological(nodes):
    by={n['key']:n for n in nodes}
    if len(by)!=len(nodes):raise ValueError('DUPLICATE_NODE')
    pending=set(by);done=[]
    if any(d not in by for n in nodes for d in n['depends_on']):raise ValueError('DANGLING_EDGE')
    while pending:
        ready=sorted(k for k in pending if all(d in done for d in by[k]['depends_on']))
        if not ready:raise ValueError('CYCLIC_PLAN')
        done.extend(ready);pending.difference_update(ready)
    return done

def validate_path(ir):
    topological(ir['nodes']);kinds={n['kind'] for n in ir['nodes']}
    rules=ir['effective_config']['scoring_rules']
    if rules and all(r['mode']=='MANUAL' for r in rules) and 'AUTO_SCORE' in kinds:raise ValueError('UNSELECTED_AUTO_SCORE')
    if ir['acquisition_mode']=='EXISTING_RECORDS' and kinds.intersection({'EXECUTE','MANUAL_EXECUTE'}):raise ValueError('FABRICATED_EXECUTION')
    if ir['purpose']=='REFERENCE_LOCK' and 'AGGREGATE' in kinds:raise ValueError('REFERENCE_IS_NOT_OBJECT_RESULT')
    return True

def conclusion(required, rows, review_complete, configured=True, *, formal=True,
               purpose='FORMAL_SCORE', qualification_ready=True,
               records_ready=True, statistics_ready=True):
    # Previews and reference preparation do not produce a formal object conclusion.
    if not formal or purpose != 'FORMAL_SCORE':return None
    if not review_complete:return 'INCONCLUSIVE'
    selected={x['unit']:x for x in rows if x['unit'] in required}
    if any(not x.get('review_complete', True) for x in selected.values()):return 'INCONCLUSIVE'
    if any(x['validity']=='VALID' and x['judgment']=='FAIL' for x in selected.values()):return 'BLOCK'
    if not configured or not qualification_ready or not records_ready or not statistics_ready:return 'INCONCLUSIVE'
    if not required or any(k not in selected or selected[k]['validity']!='VALID' or selected[k]['judgment']!='PASS' for k in required):return 'INCONCLUSIVE'
    return 'PASS'

def coverage(required,rows):
    valid={x['unit'] for x in rows if x['unit'] in required and x['validity']=='VALID' and x['judgment'] in ('PASS','FAIL') and x['review_complete']}
    return (len(valid),len(required),len(valid)/len(required) if required else None)

def match_pack(rules,department,business_type):
    candidates=[]
    for r in rules:
        if r.get('department') not in (None,department) or r.get('business_type') not in (None,business_type):continue
        specificity=3 if r.get('department') and r.get('business_type') else 2 if r.get('department') else 1 if r.get('business_type') else 0
        candidates.append(((specificity,r['priority']),r))
    if not candidates:raise ValueError('PACK_UNRESOLVED')
    rank=max(x[0] for x in candidates);top=[x[1] for x in candidates if x[0]==rank]
    if len(top)!=1 or top[0]['state']!='PUBLISHED':raise ValueError('PACK_UNRESOLVED')
    return top[0]['pack_version_id']

def can_write(token,current_generation,epoch,now,expires):
    return token['generation']==current_generation and token['epoch']==epoch and now<expires

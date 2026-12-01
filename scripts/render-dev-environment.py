"""Generate local broker topology from the approved event contracts, never Worker dispatch queues."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'docs/engineering-baseline/development-environment'
events=json.loads((ROOT/'docs/development-baseline/contracts/event-contracts.json').read_text())
queues={};bindings={};vhost='eval-dev'
for event in events:
    assert event['exchange']=='eval.events.v2'
    for route in event['consumer_routes']:
        name=route['queue'];dead=route['dlq']
        queue={'name':name,'vhost':vhost,'durable':True,'auto_delete':False,
               'arguments':{'x-queue-type':'classic','x-dead-letter-exchange':'eval.dead.v2','x-dead-letter-routing-key':dead}}
        if name in queues:assert queues[name]==queue
        queues[name]=queue
        queues[dead]={'name':dead,'vhost':vhost,'durable':True,'auto_delete':False,'arguments':{'x-queue-type':'classic'}}
        for exchange,destination,key in [('eval.events.v2',name,route['routing_key']),('eval.dead.v2',dead,dead)]:
            bindings[(exchange,destination,key)]={'source':exchange,'vhost':vhost,'destination':destination,
                'destination_type':'queue','routing_key':key,'arguments':{}}
topology={'vhosts':[{'name':vhost}],
 'exchanges':[{'name':name,'vhost':vhost,'type':kind,'durable':True,'auto_delete':False,'internal':False,'arguments':{}}
              for name,kind in [('eval.events.v2','topic'),('eval.dead.v2','direct')]],
 'queues':[queues[k] for k in sorted(queues)],'bindings':[bindings[k] for k in sorted(bindings)]}
(BASE/'rabbitmq/topology.json').write_text(json.dumps(topology,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'business_queues':len(queues)//2,'dead_letter_queues':len(queues)//2,'bindings':len(bindings),'work_completion_consumers':7}))

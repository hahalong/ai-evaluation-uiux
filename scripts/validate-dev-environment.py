"""Check dependency templates and safe preparation; never start infrastructure."""
import base64
import hashlib
import json
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tempfile

import yaml
from pglast import parse_sql

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'docs/engineering-baseline/development-environment'
checks = []

def checked(name):
    checks.append(name)

events = json.loads((ROOT / 'docs/development-baseline/contracts/event-contracts.json').read_text())
topology = json.loads((BASE / 'rabbitmq/topology.json').read_text())
routes = [route for event in events for route in event['consumer_routes']]
expected_bindings = {('eval.events.v2', r['queue'], r['routing_key']) for r in routes}
expected_bindings |= {('eval.dead.v2', r['dlq'], r['dlq']) for r in routes}
actual_bindings = {(r['source'], r['destination'], r['routing_key']) for r in topology['bindings']}
assert actual_bindings == expected_bindings
assert len(actual_bindings) == len(topology['bindings'])
expected_queues = {name for r in routes for name in (r['queue'], r['dlq'])}
queues = {q['name']: q for q in topology['queues']}
assert set(queues) == expected_queues and len(queues) == len(topology['queues'])
for route in routes:
    assert queues[route['queue']]['arguments']['x-dead-letter-exchange'] == 'eval.dead.v2'
    assert queues[route['queue']]['arguments']['x-dead-letter-routing-key'] == route['dlq']
    assert 'x-dead-letter-exchange' not in queues[route['dlq']]['arguments'], 'DLQ must not loop automatically'
assert all(q['durable'] and not q['auto_delete'] and q['vhost'] == 'eval-dev' for q in queues.values())
assert 'users' not in topology and 'permissions' not in topology
checked('All approved event routes and DLQ bindings match; no extra dispatch queues or DLQ loops')

compose = yaml.safe_load((BASE / 'compose.dev.yaml').read_text())
assert set(compose['services']) == {'postgres', 'rabbitmq'}
for name, service in compose['services'].items():
    assert service['healthcheck']
    assert all(port.startswith('127.0.0.1:') for port in service['ports'])
    assert not service.get('privileged') and service.get('network_mode') != 'host'
    assert not any('docker.sock' in volume for volume in service['volumes'])
    for volume in service['volumes']:
        source, _, mode = volume.partition(':')
        if source.startswith('.'):
            assert (BASE / source).resolve().is_file(), source
            assert mode.endswith(':ro'), volume
    assert set(service['secrets']) <= set(compose['secrets'])
assert compose['services']['rabbitmq']['secrets'] == ['rabbitmq_definitions']
assert all(v['file'].startswith('./_local/') for v in compose['secrets'].values())
assert 'pg_data:/var/lib/postgresql/data' in compose['services']['postgres']['volumes']
checked('YAML parse, loopback ports, persistent PG17 path, read-only mounts and per-service secret selection')

for path in BASE.rglob('*.py'):
    compile(path.read_text(), str(path), 'exec')
for path in (BASE / 'postgres').glob('*.sh'):
    subprocess.run(['bash', '-n', str(path)], check=True, capture_output=True)
parse_sql((BASE / 'postgres/runtime-grants.sql').read_text())
bootstrap = (BASE / 'postgres/10-create-identities.sh').read_text().split("<<'SQL'\n", 1)[1].split('\nSQL', 1)[0]
bootstrap = '\n'.join(line for line in bootstrap.splitlines() if not line.startswith('\\'))
parse_sql(re.sub(r":'[a-z_]+_password'", "'syntax-check-only'", bootstrap))
checked('Python and bash syntax; role bootstrap and runtime grant SQL parse')

with tempfile.TemporaryDirectory(prefix='eval-environment-check-') as directory:
    temp = Path(directory)
    (temp / 'rabbitmq').mkdir()
    for name in ['config.env.example', 'rabbitmq/topology.json']:
        shutil.copyfile(BASE / name, temp / name)
    command = [sys.executable, str(BASE / 'prepare.py'), '--directory', str(temp)]
    def prepare():
        return subprocess.run(command, text=True, capture_output=True)
    first = prepare()
    assert first.returncode == 0, first.stderr
    assert json.loads(first.stdout)['started_services'] is False
    files = {p.name: p.read_bytes() for p in (temp / '_local').iterdir()}
    assert stat.S_IMODE((temp / '_local').stat().st_mode) == 0o700
    assert all(stat.S_IMODE(p.stat().st_mode) == 0o644 for p in (temp / '_local').iterdir())
    assert stat.S_IMODE((temp / '.env.local').stat().st_mode) == 0o600
    assert len(files) == 9
    for name, value in files.items():
        if name.endswith('_password'):
            assert value.decode().strip() not in first.stdout + first.stderr
    private_definitions = json.loads(files['rabbitmq-definitions.json'])
    names = {'eval_admin': 'mq_admin_password', 'eval_control': 'mq_control_password'}
    for user in private_definitions['users']:
        value = base64.b64decode(user['password_hash'], validate=True)
        password = files[names[user['name']]].decode().strip()
        assert len(value) == 36 and value[4:] == hashlib.sha256(value[:4] + password.encode()).digest()
    control = next(p for p in private_definitions['permissions'] if p['user'] == 'eval_control')
    assert control['configure'] == '^$'
    assert re.fullmatch(control['write'], 'eval.events.v2') and not re.fullmatch(control['write'], 'unrelated')
    checked('Fresh preparation creates random credentials with private parent, mounted file access, valid MQ hashes and no secret output')

    env = temp / '.env.local'
    env.write_text(env.read_text().replace('15432', '25432'))
    saved_env = env.read_bytes()
    repeat = prepare()
    assert repeat.returncode == 0, repeat.stderr
    assert files == {p.name: p.read_bytes() for p in (temp / '_local').iterdir()}
    assert env.read_bytes() == saved_env
    checked('Repeated preparation preserves passwords, salts, custom ports and existing definitions')

    password_file = temp / '_local/mq_control_password'
    password_file.write_text('test-rotation-must-be-explicit\n')
    rotated = prepare()
    assert rotated.returncode != 0 and 'explicit rotation' in rotated.stderr
    assert (temp / '_local/rabbitmq-definitions.json').read_bytes() == files['rabbitmq-definitions.json']
    checked('Uncoordinated MQ password rotation fails without replacing broker definitions')

with tempfile.TemporaryDirectory(prefix='eval-environment-symlink-') as directory:
    temp = Path(directory)
    outside = temp / 'outside'; outside.mkdir()
    (temp / '_local').symlink_to(outside, target_is_directory=True)
    rejected = subprocess.run([sys.executable, str(BASE / 'prepare.py'), '--directory', str(temp)], text=True, capture_output=True)
    assert rejected.returncode != 0 and not list(outside.iterdir())
checked('Private directory symlinks are rejected before credential writes')

doc = (ROOT / 'docs/engineering-baseline/开发环境清单与搭建.md').read_text()
assert {f'ENV-{i:02}' for i in range(1, 12)} <= set(re.findall(r'ENV-\d+', doc))
assert len(re.findall(r'^### 16\.\d+ ', doc, re.M)) == 10
for command in re.findall(r'```bash\n(.*?)\n```', doc, re.S):
    subprocess.run(['bash', '-n'], input=command, text=True, check=True, capture_output=True)
assert 'down -v' not in '\n'.join(re.findall(r'```bash\n(.*?)\n```', doc, re.S))
checked('11 dependency entries, 10 setup sections, shell examples and non-destructive default stop')

def probe(command):
    try:
        process = subprocess.run(command, text=True, capture_output=True, timeout=5)
        return process.returncode == 0, process.stdout.strip()
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return False, ''

_, docker_client = probe(['docker', '--version'])
compose_available, compose_version = probe(['docker', 'compose', 'version', '--short'])
daemon_available, daemon_version = probe(['docker', 'info', '--format', '{{.ServerVersion}}'])
_, node_version = probe(['node', '--version'])
result = {
    'schema': 'development-environment-validation/1.0', 'date': '2026-12-02',
    'scope': 'Engineering supplement after the approved three-round design review; static and isolated preparation checks only',
    'passed_checks': checks,
    'counts': {'inventory_entries': 11, 'business_queues': len({r['queue'] for r in routes}),
               'dead_letter_queues': len({r['dlq'] for r in routes}), 'bindings': len(actual_bindings)},
    'runtime': {'compose_config_executed': False, 'containers_started': False, 'application_integrated': False,
                'enterprise_oidc_s3_qualified': False},
    'observed_host_preflight': {'docker_client': docker_client or 'not available',
                                'compose_plugin': compose_version if compose_available else 'not available',
                                'docker_daemon': daemon_version if daemon_available and daemon_version else 'not reachable',
                                'node': node_version or 'not available', 'required_node_line': '24 LTS'},
    'not_executed': ['Docker Compose schema/config command and image pull', 'Target PostgreSQL17 and RabbitMQ runtime boot',
                     'Runtime SQL/RLS/login checks', 'RabbitMQ publish/consume/retry/DLQ integration',
                     'OIDC/S3/app/engine/GPU integration'],
}
(ROOT / 'docs/engineering-baseline/environment-validation.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(result, ensure_ascii=False))

"""Prepare private local credentials without starting services or modifying existing secrets."""
import argparse
import base64
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets

BASE = Path(__file__).resolve().parent
NAMES = ['pg_admin_password', 'pg_migrate_password', 'pg_api_password',
         'pg_control_password', 'pg_gateway_password', 'pg_reference_password', 'mq_admin_password', 'mq_control_password']

def password_hash(password, salt=None):
    salt = salt if salt is not None else secrets.token_bytes(4)
    return base64.b64encode(salt + hashlib.sha256(salt + password.encode()).digest()).decode()

def write_new(path, data, mode=0o644):
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, mode), 'w') as f:
        # Parent directory is 0700; bind-mounted secrets must be readable by container UIDs.
        os.fchmod(f.fileno(), mode)
        f.write(data)

def prepare(base=BASE):
    private = base / '_local'
    if private.is_symlink():
        raise ValueError('Refusing a symlink for the private configuration directory')
    private.mkdir(mode=0o700, exist_ok=True)
    private.chmod(0o700)
    credentials = {}
    for name in NAMES:
        path = private / name
        if path.is_symlink():
            raise ValueError('Refusing a secret symlink: ' + name)
        if not path.exists():
            write_new(path, secrets.token_urlsafe(32) + '\n')
        credentials[name] = path.read_text().strip()
        if not credentials[name]:
            raise ValueError('Empty local secret: ' + name)
        path.chmod(0o644)
    source = json.loads((base / 'rabbitmq/topology.json').read_text())
    source['users'] = [
        {'name': 'eval_admin', 'password_hash': password_hash(credentials['mq_admin_password']),
         'hashing_algorithm': 'rabbit_password_hashing_sha256', 'tags': ['administrator']},
        {'name': 'eval_control', 'password_hash': password_hash(credentials['mq_control_password']),
         'hashing_algorithm': 'rabbit_password_hashing_sha256', 'tags': []},
    ]
    source['permissions'] = [
        {'user': 'eval_admin', 'vhost': 'eval-dev', 'configure': '.*', 'write': '.*', 'read': '.*'},
        {'user': 'eval_control', 'vhost': 'eval-dev', 'configure': '^$',
         'write': r'^eval\.(events|dead)\.v2$', 'read': r'^eval\..*'},
    ]
    target = private / 'rabbitmq-definitions.json'
    if target.is_symlink():
        raise ValueError('Refusing a definitions symlink')
    if target.exists():
        old = json.loads(target.read_text())
        expected = {'eval_admin': 'mq_admin_password', 'eval_control': 'mq_control_password'}
        if {u['name'] for u in old['users']} != set(expected):
            raise ValueError('Unexpected users in local definitions; review configuration before continuing')
        for user in old['users']:
            encoded = base64.b64decode(user['password_hash'], validate=True)
            calculated = password_hash(credentials[expected[user['name']]], encoded[:4])
            if len(encoded) != 36 or not hmac.compare_digest(calculated, user['password_hash']):
                raise ValueError('MQ password file differs from prepared definitions; use an explicit rotation procedure')
        # Preserve salts as well as passwords, so repeat preparation has no hidden rotation.
        source['users'] = old['users']
    temporary = private / 'rabbitmq-definitions.new'
    write_new(temporary, json.dumps(source, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(target)
    env = base / '.env.local'
    if not env.exists():
        write_new(env, (base / 'config.env.example').read_text(), 0o600)
    return {'prepared': True, 'credentials_preserved': True, 'started_services': False,
            'vhost': 'eval-dev', 'queues': len(source['queues'])}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--directory', type=Path, default=BASE, help='Prepared copy of this template directory')
    args = parser.parse_args()
    print(json.dumps(prepare(args.directory.resolve()), ensure_ascii=False))

"""Check package boundaries, retained ownership, and all published implementation paths."""
import hashlib
import csv
import json
from collections import Counter
from pathlib import Path

from bs4 import BeautifulSoup
from package_layout import verify_revision
from repository_split import restore_split, MOVES
from repository_diagrams import repositories, repository_lines, repository_text

R = Path(__file__).resolve().parents[1]
D = R / 'docs/development-baseline'
read = lambda p: json.loads(p.read_text())
layout = read(D / 'code-framework/package-layout.json')
modules = read(D / 'code-framework/modules.json')
mapping = read(D / 'architecture-mapping.json')
front = read(D / 'frontend-architecture.json')
worker = read(D / 'worker-architecture.json')
packages = {p['id']: p for p in layout['packages']}
assert len(packages) == len(layout['packages']) == 5
tasks = {t['id']: t for t in read(D / 'tasks/tasks.json')}
assert all(set(p['work_packages']) <= set(tasks) for p in packages.values())
with (D / 'tasks/开发任务拆分.csv').open(encoding='utf-8-sig', newline='') as stream:
    for row in csv.DictReader(stream):
        assert json.loads(row['files']) == tasks[row['id']]['files'], row['id']
task_plan = (D / 'tasks/plan.md').read_text()
assert all('；'.join(task['files']) in task_plan for task in tasks.values())

def dependencies(name, stack=()):
    assert name not in stack, ('dependency cycle', stack, name)
    result = set()
    for item in packages[name]['dependencies']:
        assert item in packages, item
        result.add(item)
        result.update(dependencies(item, (*stack, name)))
    return result

for name in packages:
    dependencies(name)
assert not {'backend', 'platform_infra'} & dependencies('worker_runtime')
assert 'backend' not in dependencies('platform_infra')
assert not dependencies('contracts')
assert len(layout['repositories']) == len(worker['repositories']) == 4
assert {p['repository'] for p in layout['packages'] if p['id'] in ['platform_infra', 'worker_runtime']} == {'ai-evaluation-platform-infra'}
assert Counter('platform_infra' if m['path'].startswith('platform-infra:') else m['path'].split('/')[1]
               for m in modules) == {'backend': 13, 'platform_infra': 3}
assert {m['path'].split('/')[-1] for m in modules if m['path'].startswith('platform-infra:platform_infra/')} == {'policy', 'dispatch', 'operations'}
assert len({m['path'] for m in modules}) == 16
assert all(m['subdirs'] == ['domain', 'application', 'ports', 'infrastructure'] for m in modules)

decision = read(D / 'release-decision.json')
revision = read(D / 'code-organization-revision.json')
split_revision = read(D / 'repository-split-revision.json')
for path in split_revision['files']:
    restore_split(R, path)
for path in revision['files']:
    verify_revision(R, path, decision['reviewed_sources'][path])
for path, original_sha in revision['path_only_sources'].items():
    original_text = restore_split(R, path).decode()
    for old, new in split_revision['layout_before']['module_path_moves'].items():
        original_text = original_text.replace(new, old)
    assert hashlib.sha256(original_text.encode()).hexdigest() == original_sha, (
        'change beyond code locations', path)
catalog = {x['name']: x['owner'] for x in read(D / 'database/catalog.json')}
assert Counter(t for m in modules for t in m['owned_tables']) == Counter(catalog.keys())
assert all(catalog[t] == m['module'] for m in modules for t in m['owned_tables'])
integration = next(m for m in modules if m['module'] == '消息与集成')
assert integration['path'] == 'packages/backend/src/eval_platform/integration'
assert {'integration.outbox', 'integration.inbox', 'integration.subscription'} <= set(integration['owned_tables'])
assert 'ops.audit_event' in next(m for m in modules if m['module'] == '运维监控')['owned_tables']
assert next(c for c in mapping['components'] if c['id'] == 'A22')['implementations'].count(layout['support_implementation']) == 1

repo_specs = repositories(R, front, worker, modules, mapping)
overview = BeautifulSoup((R / 'dist/design/overview.html').read_text(), 'html.parser')
paths = {spec['prefix'] + x['path'].rstrip('/') for spec in repo_specs for x in repository_lines(spec)}
indexed = [x['path'] for key in ['features', 'secondary_views', 'domain_components', 'shared_components'] for x in front[key]]
indexed += [m['path'] for m in modules] + [x['path'] for x in worker['runtime_components']]
assert set(indexed) <= paths, sorted(set(indexed) - paths)
assert layout['support_implementation']['path'] in paths
assert not any(x['path'].startswith(('packages/platform_infra', 'packages/worker_runtime'))
               for x in repository_lines(repo_specs[0]))
library_paths = {x['path'].rstrip('/') for x in repository_lines(repo_specs[1])}
assert {'platform_infra/pyproject.toml', 'worker_runtime/pyproject.toml', 'pyproject.toml', 'uv.lock',
        'compatibility.json', '.github/workflows/release.yml'} <= library_paths
for spec in repo_specs:
    section = overview.find(id='fig-repo-' + spec['key'])
    assert section.select_one('pre code').get_text() == repository_text(spec), spec['key']
    assert not section.select('figure, svg, button'), spec['key']
assert overview.find(id='package-management')

active = [D / 'architecture-mapping.json', D / 'worker-architecture.json',
          D / 'code-framework/modules.json', D / 'tasks/tasks.json',
          D / 'tasks/plan.md', D / 'tasks/开发任务拆分.csv',
          R / 'docs/interface-directory/inventory.json',
          D / 'contracts/interface-directory.json', D / 'code-framework/repository-structure.md']
active += list((R / 'dist/design').glob('*.html'))
for file in active:
    text = file.read_text()
    for obsolete in [*layout['module_path_moves'], *MOVES]:
        assert obsolete not in text, (str(file.relative_to(R)), obsolete)

assert 'ruff check packages apps tests' in (R / 'docs/engineering-baseline/templates/quality-commands.sh').read_text()
assert 'files = ["packages", "apps"]' in (R / 'docs/engineering-baseline/templates/pyproject-quality.toml').read_text()
result = {'date': '2026-12-02', 'status': 'passed', 'responsibility_modules': 16,
          'backend_modules': 13, 'platform_infra_modules': 3, 'stateless_messaging_adapter': True,
          'indexed_paths': len(indexed), 'worker_service_package_dependencies': [],
          'original_review_hashes_reconstructed': len(revision['files']),
          'table_owners_preserved': len(catalog), 'stale_paths': 0,
          'repositories': 4, 'shared_library_repository_packages': ['platform_infra', 'worker_runtime'],
          'repository_revision_sources_restored': len(split_revision['files']),
          'scope': 'Design package organization and generated views; production implementation remains in work packages'}
(D / 'code-framework/package-layout-validation.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps(result, ensure_ascii=False))

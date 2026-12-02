"""Check reader navigation and preserve links into the previous published source."""
import hashlib
import json
import re
import subprocess
from collections import Counter
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
AUDIT = ROOT / 'docs/document-refinement'
before = json.loads((AUDIT / 'before.json').read_text())
pages = {p.name: BeautifulSoup(p.read_text(), 'html.parser') for p in (ROOT / 'dist/design').glob('*.html')}
checks = []
metrics = {}
for name, page in pages.items():
    assert len(page.find_all('h1')) == 1, (name, 'one page title')
    guide = 'document-reading-path' if name == 'documents.html' else 'reading-guide'
    assert len(page.find_all(id=guide)) == 1, (name, 'reading entry')
    original = subprocess.check_output(['git', 'show', f'{before["base_commit"]}:dist/design/{name}'], cwd=ROOT)
    old = BeautifulSoup(original, 'html.parser')
    # SVG defs are private paint resources, not document bookmark destinations.
    # A redrawn diagram may replace them while retaining its public figure anchor.
    old_ids = {n['id'] for n in old.select('[id]') if n.name != 'defs' and n.find_parent('defs') is None}
    new_ids = {n['id'] for n in page.select('[id]')}
    assert all(count == 1 for count in Counter(n['id'] for n in page.select('[id]')).values()), (name, 'duplicate anchors')
    assert old_ids <= new_ids, (name, 'lost old anchors', sorted(old_ids - new_ids))
    assert len(page.select('#doc-reader-script')) == 1, name
    assert not page.select('header > .notice, header > .badge'), (name, 'obsolete phase header')
    assert all('2026-12-02' in node.get_text() for node in page.select('aside > .meta')), (name, 'stale sidebar version')
    metrics[name] = {'legacy_anchors_retained': len(old_ids), 'page_titles': 1,
                     'reading_entries': 1, 'bytes': (ROOT / 'dist/design' / name).stat().st_size}
checks.append('Seven pages have one title, a reading entry, and all prior anchors.')

detail = pages['index.html']
ordered = list(detail.descendants)
position = lambda identifier: next(i for i, node in enumerate(ordered) if getattr(node, 'attrs', {}).get('id') == identifier)
assert position('interface-guide') < position('s16') < position('s103') < position('interface-directory') < position('iface-script')
groups = {'http': 154, 'schema': 449, 'database': 120, 'event': 19}
for group, expected in groups.items():
    assert len(detail.select(f'[data-reference-group="{group}"]')) == expected, group
    assert len(detail.select(f'[data-reference-search="{group}"]')) == 1, group
    assert len(detail.select(f'[data-reference-reset="{group}"]')) == 1, group
checks.append('The interface index follows the narrative; all HTTP, Schema, table/DDL and event/plugin entries remain searchable.')

engineering = pages['engineering.html']
headings = engineering.find_all('h2')
assert [int(re.match(r'(\d+)\.', h.get_text()).group(1)) for h in headings] == list(range(1, 18))
assert engineering.find(id='eng-16').get_text().startswith('3. 开发环境')
assert engineering.find(id='eng-3').get_text().startswith('16. 评测框架')
commands = ROOT / 'docs/engineering-baseline/templates/quality-commands.sh'
old_commands = subprocess.check_output(['git', 'show', f'{before["base_commit"]}:{commands.relative_to(ROOT)}'], cwd=ROOT)
if (ROOT / 'docs/development-baseline/code-organization-revision.json').exists():
    # Package reorganization explicitly broadens the same checks to all platform packages.
    old_commands = old_commands.replace(b'packages/backend/src', b'packages')
assert commands.read_bytes() == old_commands, 'unexpected quality command change'
checks.append('Environment setup is chapter 3; old links remain valid; the same quality checks cover all platform packages.')

overview = pages['overview.html']
for identifier in ['fig-full-stack', 'fig-request-routing']:
    figure = overview.find(id=identifier)
    assert figure and figure.find('svg') and figure.find('button'), identifier
for identifier in ['fig-repo-platform', 'fig-repo-platform-infra', 'fig-repo-infra', 'fig-repo-uiux']:
    section = overview.find(id=identifier)
    code = section.select_one('pre > code')
    assert code and '├── ' in code.get_text(), identifier
    allowed_colors = {'repo-layer-infrastructure', 'repo-layer-shared', 'repo-layer-adapter'}
    assert all(n.name == 'span' and set(n.get('class', [])) <= allowed_colors
               for n in code.find_all()), identifier
    assert not section.select('figure, svg, button, .figure-scroll'), identifier
assert pages['tasks.html'].h1.get_text().endswith('V1.3')
assert not pages['review.html'].select('#historical-review[open]')
checks.append('Architecture diagrams retain zoom controls; repository structures use plain-text code blocks without diagram controls; task titles and history presentation are current.')

sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
initial = {name: sha(ROOT / 'dist/design' / name) for name in pages}
subprocess.run([str(Path(__import__('sys').executable)), str(ROOT / 'scripts/refine-document-reading.py')], cwd=ROOT, check=True, capture_output=True)
assert all(sha(ROOT / 'dist/design' / name) == digest for name, digest in initial.items()), 'reader rendering is not idempotent'
checks.append('Repeated reader rendering produces identical pages.')

report = {'date': '2026-12-02', 'status': 'passed', 'base_commit': before['base_commit'],
          'checks': checks, 'pages': metrics, 'reference_entries': groups,
          'scope': 'Document structure, navigation and rendering. Business contracts are checked by validate-prd-alignment.py --release and validate-development-baseline.py.'}
(AUDIT / 'validation.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'status': report['status'], 'checks': len(checks), 'pages': len(pages), 'old_anchors': sum(p['legacy_anchors_retained'] for p in metrics.values()), 'reference_entries': groups}, ensure_ascii=False))

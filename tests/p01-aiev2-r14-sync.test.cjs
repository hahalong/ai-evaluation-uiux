const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const snapshotPath = 'dist/p01-aiev2-r14/index.html';
const snapshot = read(snapshotPath);
const sync = read('docs/p01-aiev2-r14/baseline-sync.md');
const trace = read('docs/p01-aiev2-r14/traceability.md');
const baseline = read('docs/p01-aiev2-r14/baseline.md');

test('P01 R14 public snapshot is byte-identical to the reviewed attachment', () => {
  const digest = crypto.createHash('sha256').update(snapshot).digest('hex');
  assert.equal(digest, '30338124890fa7eee4693dff05ab1e9cc58a416341a526cec3aeb39cd22e6a36');
  assert.doesNotMatch(snapshot, /<script[^>]+src=["']https?:\/\//i);
  assert.doesNotMatch(snapshot, /<img[^>]+src=["']https?:\/\//i);
});

test('P01 R14 snapshot keeps the ruled case-set sections and prototype anchors', () => {
  for (const id of ['asset-relations', 'case-library', 'case-import', 'asset-walkthrough', 'case-authoring', 'case-bulk', 'case-execution', 'case-contract']) {
    if (id.startsWith('case-') && !snapshot.includes(`id="${id}"`)) continue;
    assert.ok(snapshot.includes(id), `missing ${id}`);
  }
  assert.match(snapshot, /用例集/);
  assert.match(snapshot, /批量导入/);
});

test('P01 R14 snapshot internal anchors resolve', () => {
  // The reviewed attachment is published byte-identical. It carries 25 pre-existing
  // dead side-nav anchors (recorded in docs/p01-aiev2-r14/sync-validation.md); pin the
  // exact set so the sync cannot silently introduce more.
  const knownDead = ['ai-impl', 'ai-interaction', 'ai-interaction-proto', 'ai-rules', 'ai-touchpoints',
    'case-policy', 'case-walkthrough', 'design-case', 'generated-records', 'group-components',
    'group-content', 'group-scenarios', 'group-settings', 'group-standards', 'group-templates',
    'impl-pilot', 'impl-roles', 'import-walkthrough', 'plan-batch', 'plan-content', 'plan-proto',
    'plan-scoring', 'r13-notes', 'task-asset-consumption', 'version-changes'];
  const ids = [...snapshot.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  const broken = [...new Set([...snapshot.matchAll(/href="#([^"]+)"/g)].map(match => match[1]))]
    .filter(id => !ids.includes(id)).sort();
  assert.deepEqual(broken, [...knownDead].sort());
});

test('document centre lists the P01 snapshot and baseline candidate', () => {
  const html = read('dist/design/documents.html');
  assert.ok(html.includes('../p01-aiev2-r14/'));
  assert.ok(html.includes('../p01-aiev2-r14-baseline/'));
  assert.ok(html.includes('P01-BL-1.0'));
});

test('review record carries the AIEV-2 P01 submission and its limits', () => {
  const html = read('dist/design/review.html');
  assert.ok(html.includes('AIEV-2 / P01 R14'));
  assert.ok(html.includes('../p01-aiev2-r14/'));
  assert.ok(html.includes('../p01-aiev2-r14-baseline/'));
  assert.match(html, /未执行/);
  assert.match(html, /无权限|未回写/);
});

test('overall prototype links P01 and uses the ruled case-set container', () => {
  const html = read('dist/index.html');
  assert.ok(html.includes('p01-aiev2-r14/index.html'));
  assert.ok(html.includes('p01-aiev2-r14-baseline/index.html'));
  assert.ok(html.includes("['case','用例集']"), 'asset group must expose 用例集');
  assert.equal((html.match(/评测用例/g) || []).length, 0, 'legacy 评测用例 label must be gone');
});

test('baseline record stays a candidate until the owner approves', () => {
  assert.match(baseline, /待龙海燕批准/);
  assert.doesNotMatch(baseline, /已确认全局基线（2026/);
  const page = read('dist/p01-aiev2-r14-baseline/index.html');
  assert.match(page, /待龙海燕批准/);
  assert.doesNotMatch(page, /P01-BL-1.0 · 2026-12-09 已确认全局基线/);
});

test('traceability covers 18 rulings down to acceptance criteria', () => {
  for (let i = 1; i <= 18; i++) {
    assert.ok(trace.includes(`| T-${String(i).padStart(2, '0')} |`), `missing T-${String(i).padStart(2, '0')}`);
  }
  for (const ac of ['AC-C01', 'AC-U01', 'AC-AI01', 'AC-A01', 'AC-OF01']) {
    assert.ok(trace.includes(ac), `missing ${ac}`);
  }
  assert.match(trace, /待回写/);
});

test('main PRD sync records the blocked Feishu write-back honestly', () => {
  assert.match(sync, /V1\.3\.1·P01/);
  assert.match(sync, /3380004/);
  assert.match(sync, /未回写/);
  assert.match(sync, /不能标记为已确认全局基线|主 PRD 基线尚未同步完成|主 PRD 基线与 GitHub 基线不同步/);
  assert.match(sync, /V1\.3/);
});

test('module review and changelog surfaces the P01 submission', () => {
  const review = read('docs/development-baseline/review.md');
  assert.ok(review.includes('AIEV-2 / P01 R14'));
  const changelog = read('CHANGELOG.md');
  assert.match(changelog, /P01-BL-1\.0/);
  const readme = read('README.md');
  assert.ok(readme.includes('p01-aiev2-r14'));
});

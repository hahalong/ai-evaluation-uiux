const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const snapshotPath = 'dist/p02-aiev40-r3/index.html';
const snapshot = read(snapshotPath);

function rows(html, id) {
  const anchor = html.indexOf(`id="${id}"`);
  assert.notEqual(anchor, -1, `missing table ${id}`);
  const start = html.indexOf('<tbody>', anchor);
  const end = html.indexOf('</tbody>', start);
  assert.ok(start >= 0 && end > start, `missing tbody for ${id}`);
  return html.slice(start, end).match(/<tr>[\s\S]*?<\/tr>/g) || [];
}

test('P02 R3 public snapshot is byte-identical to the reviewed attachment', () => {
  const digest = crypto.createHash('sha256').update(snapshot).digest('hex');
  assert.equal(digest, 'a21b4175379745310d18db159632a0de751f9ae57aedb8a07d5d7fe18d16a752');
  assert.match(snapshot, /R3 待 Product Manager 复核/);
  assert.doesNotMatch(snapshot, /<script[^>]+src=["']https?:\/\//i);
  assert.doesNotMatch(snapshot, /<img[^>]+src=["']https?:\/\//i);
});

test('P02 R3 table counts and internal anchors remain complete', () => {
  assert.equal(rows(snapshot, 'coverage-table').length, 18);
  assert.equal(rows(snapshot, 'relations-table').length, 114);
  assert.equal(rows(snapshot, 'acceptance-table').length, 232);
  const ids = [...snapshot.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'duplicate HTML id');
  for (const match of snapshot.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(ids.includes(match[1]), `broken internal anchor ${match[1]}`);
  }
});

test('P02 R3 keeps B1 recovery separate from B2 collaboration and limits AC-20 support', () => {
  const relations = rows(snapshot, 'relations-table').join('\n');
  const ac14 = relations.split('</tr>').filter(row => row.includes('PRD-AC-14')).join('\n');
  assert.ok(ac14.includes('AC-FIX-B15a'));
  assert.ok(!ac14.includes('AC-FIX-B15b'));
  assert.ok(!ac14.includes('<td>op024</td>'));
  assert.ok(ac14.includes('P12-HANDOFF'));
  assert.ok(rows(snapshot, 'coverage-table').join('\n').includes('AC-FIX-B15b'));
  const ac20 = relations.split('</tr>').filter(row => row.includes('PRD-AC-20')).join('\n');
  assert.ok(ac20.includes('AC-P02-47a-rag'));
  assert.ok(!ac20.includes('AC-P02-47a-office'));
  assert.ok(!ac20.includes('AC-P02-47b'));
});

test('overall prototype, document centre and review source expose the same R3 review entry', () => {
  for (const [file, link] of [
    ['dist/r11-legacy.html', 'p02-aiev40-r3/index.html'],
    ['dist/design/documents.html', '../p02-aiev40-r3/'],
    ['dist/design/review.html', '../p02-aiev40-r3/'],
    ['docs/development-baseline/review.md', '../p02-aiev40-r3/']
  ]) {
    const content = read(file);
    assert.ok(content.includes(link), `${file} lacks ${link}`);
    assert.ok(content.includes('AIEV-40'), `${file} lacks AIEV-40 context`);
    assert.ok(content.includes('待龙海燕终审') || content.includes('不等于龙海燕最终批准'), `${file} lacks review boundary`);
  }
});

test('dual-baseline record states the no-change reason, traceability and development gate', () => {
  const sync = read('docs/p02-aiev40-r3/baseline-sync.md');
  const pm = read('docs/p02-aiev40-r3/pm-r3-review.md');
  assert.ok(sync.includes('主 PRD：V1.3 保持不变，正文差异为零'));
  assert.ok(sync.includes('§10.2 M-01—M-08'));
  assert.ok(sync.includes('详细 PRD → 主 PRD → 整体 UI/UX → 验收追溯'));
  assert.ok(sync.includes('现有 P01 R11／P02 R2.1 整合原型保留'));
  assert.ok(sync.includes('AIEV-4／AIEV-5 继续待规划'));
  assert.ok(pm.includes('R3 专业评审通过'));
  assert.ok(pm.includes('阻断 0 项、重要 0 项、建议 0 项'));
  assert.ok(pm.includes('186 通过／0 失败'));
  assert.ok(pm.includes('全部 232 条产品用例仍未执行'));
});

test('README, changelog and author evidence preserve review and publication boundaries', () => {
  for (const file of ['README.md', 'CHANGELOG.md']) {
    const content = read(file);
    assert.ok(content.includes('P02'));
    assert.ok(content.includes('R3'));
    assert.ok(content.includes('未合并') || content.includes('不将专业评审通过'));
  }
  assert.ok(read('docs/p02-aiev40-r3/author-review.md').includes('PM-R2-I01'));
  assert.ok(read('docs/p02-aiev40-r3/author-validation.md').includes('186通过、0失败'));
  assert.ok(read('docs/p02-aiev40-r3/author-validation.md').includes('全部232产品用例未执行'));
});

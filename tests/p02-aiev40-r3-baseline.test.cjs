const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const digest = name => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex');

const record = read('docs/p02-aiev40-r3/baseline.md');

test('P02 baseline record pins every frozen artifact to its current SHA-256', () => {
  const pinned = [
    ['dist/p02-aiev40-r3/index.html', 'a21b4175379745310d18db159632a0de751f9ae57aedb8a07d5d7fe18d16a752'],
    ['docs/p02-aiev40-r3/pm-r3-review.md', digest('docs/p02-aiev40-r3/pm-r3-review.md')],
    ['docs/p02-aiev40-r3/author-review.md', digest('docs/p02-aiev40-r3/author-review.md')],
    ['docs/p02-aiev40-r3/author-validation.md', digest('docs/p02-aiev40-r3/author-validation.md')],
    ['docs/p02-aiev40-r3/baseline-sync.md', digest('docs/p02-aiev40-r3/baseline-sync.md')],
    ['docs/p02-aiev40-r3/sync-validation.md', digest('docs/p02-aiev40-r3/sync-validation.md')],
    ['docs/p02-aiev40-r3/walkthrough/results.json', digest('docs/p02-aiev40-r3/walkthrough/results.json')]
  ];
  for (const [file, hash] of pinned) {
    assert.equal(digest(file), hash, `${file} drifted from the frozen baseline`);
    assert.ok(record.includes(hash), `baseline record lacks ${file} hash`);
    assert.ok(record.includes(file), `baseline record lacks ${file} path`);
  }
});

test('P02 baseline record states version, instruction, scope boundaries and update protocol', () => {
  assert.ok(record.includes('P02-BL-1.0'));
  assert.ok(record.includes('先按照当前版本生成基线'));
  assert.ok(record.includes('232 条产品用例全部未执行'));
  assert.ok(record.includes('AIEV-4／AIEV-5 继续待规划'));
  assert.ok(record.includes('不覆盖本文件中的 1.0 快照'));
  assert.ok(record.includes('不直推 main'));
  assert.ok(record.includes('版本历史'));
  assert.ok(record.includes('已确认全局基线'));
  assert.ok(record.includes('批准记录'));
});

test('baseline page is reachable from the document centre, review record and overall prototype', () => {
  for (const [file, link] of [
    ['dist/design/documents.html', '../p02-aiev40-r3-baseline/'],
    ['dist/design/review.html', '../p02-aiev40-r3-baseline/'],
    ['dist/r11-legacy.html', 'p02-aiev40-r3-baseline/index.html'],
    ['docs/development-baseline/review.md', '../p02-aiev40-r3-baseline/']
  ]) {
    const content = read(file);
    assert.ok(content.includes(link), `${file} lacks ${link}`);
    assert.ok(content.includes('P02-BL-1.0') || content.includes('BL-1.0'), `${file} lacks baseline version`);
  }
});

test('baseline page publishes the same hashes and no external assets', () => {
  const page = read('dist/p02-aiev40-r3-baseline/index.html');
  for (const hash of [
    'a21b4175379745310d18db159632a0de751f9ae57aedb8a07d5d7fe18d16a752',
    digest('docs/p02-aiev40-r3/sync-validation.md'),
    digest('docs/p02-aiev40-r3/walkthrough/results.json')
  ]) {
    assert.ok(page.includes(hash), `baseline page lacks ${hash}`);
  }
  assert.ok(page.includes('P02-BL-1.0'));
  assert.ok(page.includes('AIEV-4／AIEV-5 继续待规划'));
  assert.doesNotMatch(page, /<script[^>]+src=["']https?:\/\//i);
  assert.doesNotMatch(page, /<img[^>]+src=["']https?:\/\//i);
});

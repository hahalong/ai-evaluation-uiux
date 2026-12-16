const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const digest = name => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex');

const record = read('docs/p02-bl-1.1/baseline.md');
const artifacts = [
  'dist/p02-bl-1.1/prd-r4.1.html',
  'dist/p02-bl-1.1/prototype-r6.html',
  'docs/p02-bl-1.1/P02模块详细PRD_R4.1.md',
  'docs/p02-bl-1.1/统一验收追溯矩阵_R4.csv',
  'docs/p02-bl-1.1/任务挂载与接口操作映射表_R4.csv',
  'docs/p02-bl-1.1/reviews/R4_PM增量复核记录.md',
  'docs/p02-bl-1.1/reviews/R6_Architect_V5复核.md',
  'docs/p02-bl-1.1/reviews/R6_ArchitectV4意见闭环矩阵.md',
  'docs/p02-bl-1.1/reviews/R6交付校验与SHA256清单.md',
  'docs/p02-bl-1.1/walkthrough-results.json'
];

test('P02-BL-1.1 record pins every artifact and figure to its current SHA-256', () => {
  const figures = fs.readdirSync(path.join(root, 'docs/p02-bl-1.1/figures')).map(f => `docs/p02-bl-1.1/figures/${f}`);
  assert.equal(figures.filter(f => /图3-\d+\.png$/.test(f)).length, 11);
  for (const file of [...artifacts, ...figures]) {
    assert.ok(record.includes(file), `record lacks ${file}`);
    assert.ok(record.includes(digest(file)), `${file} drifted from the recorded hash`);
  }
});

test('P02-BL-1.1 record keeps approval, layering, boundaries and the 1.0 snapshot', () => {
  for (const text of ['先按照这一版本推送github', 'Part A', 'Part B', 'Part C', 'WAITING(wait_reason=USER_PAUSED)',
    '260 条产品用例未全部执行', '未写回', '不覆盖 1.0 快照', '不直推 main', '版本历史', '批准记录']) {
    assert.ok(record.includes(text), `record lacks ${text}`);
  }
  assert.ok(read('docs/p02-aiev40-r3/baseline.md').includes('P02-BL-1.1'));
});

test('published P02-BL-1.1 pages use neutral wording and no external scripts', () => {
  for (const file of ['dist/p02-bl-1.1/index.html', 'dist/p02-bl-1.1/prd-r4.1.html', 'dist/p02-bl-1.1/prototype-r6.html',
    'docs/p02-bl-1.1/P02模块详细PRD_R4.1.md']) {
    const page = read(file);
    assert.doesNotMatch(page, /北汽|baic/i, `${file} exposes an organisation name`);
    assert.doesNotMatch(page, /<script[^>]+src=["']https?:\/\//i, `${file} loads an external script`);
  }
  const prd = read('dist/p02-bl-1.1/prd-r4.1.html');
  assert.equal((prd.match(/<figure class="diagram-card"/g) || []).length, 11);
});

test('P02-BL-1.1 is reachable from the document centre and the BL-1.0 page', () => {
  assert.ok(read('dist/design/documents.html').includes('../p02-bl-1.1/'));
  assert.ok(read('dist/p02-aiev40-r3-baseline/index.html').includes('../p02-bl-1.1/'));
  const index = read('dist/p02-bl-1.1/index.html');
  for (const link of ['prd-r4.1.html', 'prototype-r6.html', '../aiev94-v1.4/']) {
    assert.ok(index.includes(`href="${link}"`), `index lacks ${link}`);
  }
  assert.ok(fs.existsSync(path.join(root, 'dist/aiev94-v1.4/index.html')));
});

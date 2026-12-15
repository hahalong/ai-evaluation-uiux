const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const repoRoot = path.resolve(__dirname, '..');
const prdPath = path.join(repoRoot, 'docs/p01-aiev2-r15/P01-评测资产模块-细化PRD-R15.md');
const auditPath = path.join(repoRoot, 'docs/p01-aiev2-r15/consistency-audit.md');
const validatorPath = path.join(repoRoot, 'scripts/validate-p01-r15.py');
const appJsPath = path.join(repoRoot, 'dist/aiev94-v1.4/app.js');

test('P01 R15 formal PRD passes zero-noise and lossless completeness validator', () => {
  assert.ok(fs.existsSync(prdPath), 'P01 R15 PRD must exist');
  assert.ok(fs.existsSync(auditPath), 'P01 R15 consistency audit must exist');
  const out = execFileSync('python3', [validatorPath], { encoding: 'utf8' });
  assert.match(out, /PASS:/);
});

test('P01 R15 anchors unified V1.4-R1 UI/UX with no forked standalone P01 HTML prototype', () => {
  assert.ok(!fs.existsSync(path.join(repoRoot, 'dist/p01-aiev2-r14')), 'Legacy forked P01 R14 HTML directory must not exist');
  assert.ok(!fs.existsSync(path.join(repoRoot, 'dist/p01-aiev2-r15')), 'P01 R15 must not fork a standalone HTML prototype');
  const appJs = fs.readFileSync(appJsPath, 'utf8');
  assert.ok(appJs.includes('恢复新引用'), 'Unified UI/UX must support reversible RETIRED restoration');
  assert.ok(appJs.includes('item.availability = retired(item) ? "ACTIVE" : "RETIRED"'), 'Unified UI/UX must toggle RETIRED <-> ACTIVE');
  assert.ok(appJs.includes('利益关联显式披露'), 'Unified UI/UX must enforce ordinary case-set conflict disclosure');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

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

test('P01 R15 validator blocks injected obsolete rules, dead links, and nav drift', () => {
  const regressions = [
    '批量时可引用一份组证据或记录用户跳过',
    '批次裁定已关闭',
    '接入仍受 D9 约束',
    '流程图请查看同版原始 HTML 附件',
    '进入“资产中心 → 数据与参考 → 数据集”',
    '进入“评分与判定 → 门禁与统计规则 → 新建”',
    '规格图里的用例库',
    '筛选：所属评测对象',
    '平台接入沿用这些扩展点。[1][2][3]',
    '原型将每类配置保存到 asset_version.spec',
  ];
  for (const sample of regressions) {
    const res = spawnSync('python3', [validatorPath, '--check-noise-stdin'], {
      input: sample,
      encoding: 'utf8',
    });
    assert.equal(res.status, 1, `Validator must reject regression sample: ${sample}`);
    assert.match(res.stdout, /NOISE \[/);
  }
});

test('P01 R15 anchors unified V1.4-R1 UI/UX with no forked standalone P01 HTML prototype', () => {
  assert.ok(!fs.existsSync(path.join(repoRoot, 'dist/p01-aiev2-r14')), 'Legacy forked P01 R14 HTML directory must not exist');
  assert.ok(!fs.existsSync(path.join(repoRoot, 'dist/p01-aiev2-r15')), 'P01 R15 must not fork a standalone HTML prototype');
  const appJs = fs.readFileSync(appJsPath, 'utf8');
  assert.ok(appJs.includes('恢复新引用'), 'Unified UI/UX must support reversible RETIRED restoration');
  assert.ok(appJs.includes('item.availability = retired(item) ? "ACTIVE" : "RETIRED"'), 'Unified UI/UX must toggle RETIRED <-> ACTIVE');
  assert.ok(appJs.includes('利益关联显式披露'), 'Unified UI/UX must enforce ordinary case-set conflict disclosure');
  const auditTxt = fs.readFileSync(auditPath, 'utf8');
  assert.ok(!auditTxt.includes('统一原型已 100% 覆盖 P01 R15 核心交互'), 'Consistency audit must scope prototype coverage explicitly to B1 core interactions');
  assert.ok(auditTxt.includes('SUSPENDED'), 'Consistency audit must state SUSPENDED prototype boundary explicitly');
});

test('P01 R16 HTML review page renders SVG diagram cards with P02 navigation and zoom', () => {
  const htmlPath = path.join(repoRoot, 'dist/p01-bl-1.0/prd-r16.html');
  assert.ok(fs.existsSync(htmlPath), 'P01 R16 HTML review page must exist');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.equal((html.match(/<figure class="diagram-card"/g) || []).length, 11, 'P01 R16 must render 11 diagram cards');
  assert.equal((html.match(/<svg viewBox=/g) || []).length, 11, 'Each P01 R16 diagram must use an embedded SVG');
  assert.ok(html.includes('tocSearch'), 'P01 R16 HTML must include searchable P02-style navigation');
  assert.ok(html.includes('id="figZoom"'), 'P01 R16 diagrams must retain zoom interaction');
  assert.ok(html.includes('查看 Mermaid 源码'), 'P01 R16 must retain Mermaid source access for review');
});

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Automated quality gate & noise scanner for P01 R15 Formal PRD."""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PRD = ROOT / "docs/p01-aiev2-r15/P01-评测资产模块-细化PRD-R15.md"
AUDIT = ROOT / "docs/p01-aiev2-r15/consistency-audit.md"

text = PRD.read_text(encoding="utf-8")
parts = text.split("## 15 / 版本修订记录")
if len(parts) != 2:
    print("FAIL: Missing or duplicate '## 15 / 版本修订记录' section")
    sys.exit(1)

body = parts[0]

# 1. Process noise patterns (must be ZERO hits in §01–§14 body)
NOISE_PATTERNS = [
    (r"\bW-\d{2}\b", "walkthrough ID W-xx"),
    (r"\bR-\d{2}\b", "rectification ID R-xx"),
    (r"\bRUL-\d{2}\b", "ruling ID RUL-xx"),
    (r"\bAIEV-\d+\b", "Multica issue ID AIEV-xxx"),
    (r"\bMUL-\d+\b", "Multica issue ID MUL-xxx"),
    (r"\bRev[45]\b", "internal review draft Rev4/Rev5"),
    (r"\b(?:cd06fa0|f83ec0c|60a333e|a957ca9|50ebcfb)\b", "commit SHA"),
    (r"\bL[1-6]\b", "legacy ruling label L1-L6"),
    (r"\bC-0[1-4]\b", "legacy consistency ID C-01..C-04"),
    (r"\bR1[1234]\b", "legacy draft number R11-R14"),
    (r"D-R1[123]-\d+", "legacy decision ID D-R1x"),
    (r"V1\.3", "legacy master PRD V1.3"),
    (r"临时禁止", "obsolete L4 temporary ban wording"),
    (r"暂不得", "obsolete L4 temporary ban wording"),
    (r"专用合成流程", "obsolete standalone L6 6-step flow"),
    (r"Agent/模型广场", "obsolete nav name Agent/模型广场"),
    (r"待审稿|走查修订候选|龙海燕拍板", "draft/process phrasing"),
    (r"附录\s*A", "obsolete Appendix A cross-reference"),
    (r"三个B1对象|三个 B1 对象", "obsolete 3 B1 objects including vehicle"),
]

failures = []
for pat, desc in NOISE_PATTERNS:
    matches = [(m.start(), m.group(0)) for m in re.finditer(pat, body)]
    if matches:
        lines_hit = []
        for pos, val in matches[:5]:
            ln = body[:pos].count("\n") + 1
            snippet = body.splitlines()[ln - 1].strip()[:100]
            lines_hit.append(f"L{ln}({val}): {snippet}")
        failures.append(f"NOISE [{desc}] ({len(matches)} hits): " + " | ".join(lines_hit))

# 2. Required lossless content checks
REQUIRED_LITERALS = [
    # All 19 asset types
    "05.1.1 数据集", "05.1.2 独立参考", "05.1.3 时序回放资产",
    "05.2.1 场景模板", "05.2.2 用例", "05.2.2.8 用例集", "05.2.3 模拟用户", "05.2.4 故障脚本", "05.2.5 红队场景模板",
    "05.3.1 指标", "05.3.2 评分器", "05.3.3 评分规约", "05.3.4 检查包", "05.3.5 门禁与统计规则",
    "05.4.1 执行器", "05.4.2 适配器", "05.4.3 环境模板", "05.4.4 工具",
    "05.5.1 评测套件", "05.5.2 评测流程", "05.5.3 基线", "05.5.4 报告模板",
    "05.6.1 标签字典", "05.6.2 任务类型",
    # 4 mapping groups & engine integration
    "导入映射", "请求映射", "返回映射", "评分输入映射", "record-manifest/v2",
    "OpenCompass", "AgentCompass", "PreparedTask", "RunResult",
    # All 21 function IDs
    "F003", "F019", "F020", "F021", "F022", "F023", "F024", "F025", "F026", "F027", "F028",
    "F092", "F093", "F094", "F095", "F096", "F097", "F098", "F099", "F100", "F101",
    # Key V1.4-R1 rulings & pre-reserved fields
    "MODEL / AGENT / APPLICATION", "applicable_object_type", "bound_object_id",
    "data_classification", "contains_pii", "desensitization_status", "conflict_disclosure_note",
    "missing_fields[]", "allow_large_bypass", "rec_metrics", "composite_gate_expr",
    "CALIB-OFFICE-GEN-200", "RETIRED", "恢复新引用", "披露利益关联", "质量审核人抽检待办",
    "待独立审核", "严禁创建人自审", "Copilot", "发飞书提醒", "不再维护分叉的独立离线 HTML 原型",
]

for req in REQUIRED_LITERALS:
    if req not in body:
        failures.append(f"MISSING REQUIRED CONTENT: {req}")

if AUDIT.exists():
    audit_txt = AUDIT.read_text(encoding="utf-8")
    for fid in ["F003", "F019", "F020", "F021", "F022", "F023", "F024", "F025", "F026", "F027", "F028",
                "F092", "F093", "F094", "F095", "F096", "F097", "F098", "F099", "F100", "F101"]:
        if fid not in audit_txt:
            failures.append(f"AUDIT MISSING FUNCTION: {fid}")

if failures:
    print(f"FAIL ({len(failures)} issues):")
    for f in failures:
        print(" -", f)
    sys.exit(1)

print("PASS: P01 R15 formal PRD passed all zero-noise and completeness gates.")

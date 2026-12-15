#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Automated quality gate & noise scanner for P01 R15 Formal PRD."""

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PRD = ROOT / "docs/p01-aiev2-r15/P01-评测资产模块-细化PRD-R15.md"
AUDIT = ROOT / "docs/p01-aiev2-r15/consistency-audit.md"

# Process noise, obsolete rules, broken refs & navigation drift patterns (must be ZERO hits in §01–§14 body)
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
    (r"(?<![A-Za-z0-9-])D\d+\b", "legacy unhyphenated dep ID D9/D1 etc."),
    (r"V1\.3", "legacy master PRD V1.3"),
    (r"临时禁止", "obsolete L4 temporary ban wording"),
    (r"暂不得", "obsolete L4 temporary ban wording"),
    (r"专用合成流程", "obsolete standalone L6 6-step flow"),
    (r"记录用户跳过|跳过试评", "obsolete skip-pilot-eval rule"),
    (r"批次裁定", "internal batch ruling process phrasing"),
    (r"同版原始 HTML 附件", "broken dead link to retired standalone HTML"),
    (r"规格图里的", "colloquial legacy review phrasing"),
    (r"Agent/模型广场", "obsolete nav name Agent/模型广场"),
    (r"资产中心\s*→|在资产中心|资产中心用例集", "obsolete nav name 资产中心"),
    (r"门禁与统计规则\s*→", "non-existent standalone B1 sub-tab 门禁与统计规则"),
    (r"所属评测对象", "obsolete strong-bound label 所属评测对象"),
    (r"待审稿|走查修订候选|龙海燕拍板", "draft/process phrasing"),
    (r"附录\s*A", "obsolete Appendix A cross-reference"),
    (r"三个B1对象|三个 B1 对象", "obsolete 3 B1 objects including vehicle"),
    (r"\[[1-9]\]", "dangling numeric footnote marker"),
    (r"原型(?:将每类配置|选当前方案|在套件列表中|“执行交付”)|离线原型使用演示数据", "obsolete standalone R13/R14 HTML prototype implementation prose"),
]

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


def scan_noise(body: str) -> list[str]:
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
    return failures


def validate_text(text: str, check_audit: bool = True) -> list[str]:
    parts = text.split("## 15 / 版本修订记录")
    if len(parts) != 2:
        return ["Missing or duplicate '## 15 / 版本修订记录' section"]
    body = parts[0]
    failures = scan_noise(body)
    for req in REQUIRED_LITERALS:
        if req not in body:
            failures.append(f"MISSING REQUIRED CONTENT: {req}")
    if check_audit and AUDIT.exists():
        audit_txt = AUDIT.read_text(encoding="utf-8")
        for fid in ["F003", "F019", "F020", "F021", "F022", "F023", "F024", "F025", "F026", "F027", "F028",
                    "F092", "F093", "F094", "F095", "F096", "F097", "F098", "F099", "F100", "F101"]:
            if fid not in audit_txt:
                failures.append(f"AUDIT MISSING FUNCTION: {fid}")
    return failures


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate P01 R15 formal PRD quality gates.")
    parser.add_argument("--check-noise-stdin", action="store_true", help="Scan stdin text for noise patterns only (for negative tests).")
    args = parser.parse_args()

    if args.check_noise_stdin:
        hits = scan_noise(sys.stdin.read())
        if hits:
            for h in hits:
                print(h)
            return 1
        print("CLEAN")
        return 0

    failures = validate_text(PRD.read_text(encoding="utf-8"), check_audit=True)
    if failures:
        print(f"FAIL ({len(failures)} issues):")
        for f in failures:
            print(" -", f)
        return 1

    print("PASS: P01 R15 formal PRD passed all zero-noise and completeness gates.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

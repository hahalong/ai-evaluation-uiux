#!/usr/bin/env python3
"""
Automated verification gate for《北汽研究院 AI 评测平台｜主 PRD（V1.4-R1）》.
Checks:
  1. Zero process noise in Master PRD body (excluding standalone §14.4 版本修订记录) and in all 9 upgraded whiteboard SVGs.
  2. Zero fallback Mermaid blocks; all 9 upgraded whiteboards (.svg/.png/.openapi.json) present, referenced, and geometrically clean (0 errors / 0 warnings).
  3. All 7 latest V1.4-R1 real screenshots embedded in §8.2 and present on disk.
  4. 100% lossless presence of all V1.4-R1 effective specs (10 red lines, F-01..F-38, P01..P15, M-01..M-08, AC-01..AC-20, D-01..D-11, key contracts).
"""
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DOC_DIR = REPO / "docs" / "aiev94-v1.4"
PRD_PATH = DOC_DIR / "北汽研究院AI评测平台-主PRD-V1.4-R1.md"
WB_DIR = DOC_DIR / "whiteboards"
FIG_DIR = DOC_DIR / "figures"

NOISE_PATTERNS = [
    (r"\bW-(?:0[1-9]|1\d|2[0-9])\b", "walkthrough id W-01..W-29"),
    (r"\bR-(?:0[1-9]|1[0-9])\b", "remediation id R-01..R-19"),
    (r"\bRUL-\d+\b", "ruling id RUL-*"),
    (r"\bC-(?:0[1-9]|1\d)\b", "conflict id C-01..C-19"),
    (r"\bDEC-[A-Za-z0-9-]+\b", "decision code DEC-*"),
    (r"\bAIEV-\d+\b", "issue id AIEV-*"),
    (r"\bRev\d+(?:\.\d+)?\b", "revision tag Rev*"),
    (r"\b(?:cd06fa0|a957ca9|f83ec0c|60a333e|08eb172|06817db|cbdacde|50ebcfb|4cb4809)\b", "commit hash"),
    (r"走查修订候选", "draft process wording: 走查修订候选"),
    (r"待审稿", "draft process wording: 待审稿"),
    (r"修订原", "edit trace wording: 修订原"),
    (r"已彻底修复", "edit trace wording: 已彻底修复"),
    (r"龙海燕拍板", "process wording: 龙海燕拍板"),
    (r"同源新截图", "process wording: 同源新截图"),
    (r"零旧图残留", "process wording: 零旧图残留"),
    (r"本轮交互与验收变更", "process section wording: 本轮交互与验收变更"),
    (r"实机走查", "process wording: 实机走查"),
    (r"撤回本候选", "process wording: 撤回本候选"),
    (r"PR\s*#\d+", "PR reference"),
    (r"\b(?:V-04|V-07|N-02|P01-R14|R12)\b", "internal review/version tag"),
    (r"门禁\s*[ABC]\b", "internal visual gate wording"),
    (r"龙海燕", "personal ruling attribution in formal PRD body"),
    (r"拍板", "informal process wording: 拍板"),
    (r"原稿|旧版中", "draft comparison wording"),
    (r"```mermaid", "degraded Mermaid block"),
]

REQUIRED_WHITEBOARDS = [
    "wb-4-1-product-architecture",
    "wb-4-2-tech-architecture",
    "wb-4-2-tech-decomposition",
    "wb-4-3-system-context",
    "wb-4-5-module-collaboration",
    "wb-5-1-e2e-flow",
    "wb-5-2-state-lines",
    "wb-5-3-verdict-decision",
    "wb-12-1-entity-relations",
]

REQUIRED_FIGURES = [
    "fig-8-1-overview.png",
    "fig-8-2-task-step2.png",
    "fig-8-3-task-step4-freeze.png",
    "fig-8-4-report-verdict-lock.png",
    "fig-8-5-diff-and-acceptance.png",
    "fig-8-6-caseset-confirm.png",
    "fig-8-7-evidence-imports.png",
]

REQUIRED_CONCEPTS = [
    "职责分离、禁止代签",
    "参考隔离、盲测防泄漏",
    "四态分离、互不推导",
    "漏测与未知绝不判通过",
    "客观结论与业务验收分离",
    "已发布、已冻结、已出快照不可原位篡改",
    "外部副作用先查后动、不盲重发",
    "AI 辅助仅交草稿、不作正式裁决",
    "内网受控、禁止未批准外发",
    "探索与正式明确隔离",
    "MODEL / AGENT / APPLICATION",
    "不设跨场景综合分",
    "披露利益关联",
    "完全利益回避",
    "三档评测机制",
    "探索评测",
    "正式评测",
    "专项验证",
    "四条状态",
    "review_batch",
    "不回溯重算",
    "并列显式",
    "通用适配器自动跑",
    "绑定脚本自动跑",
    "人工执行",
    "外部回传接收",
    "POST /api/v1/record-imports",
    "record-manifest/v2",
    "三层隔离记忆",
    "只读与草稿工具集",
    "院内统一消息网关",
    "严禁在飞书端直接签署",
    "汽车数据密级",
    "水印",
    "CALIB-OFFICE-GEN-200",
    "独立终态回读",
    "SIL",
    "HIL",
    "子文档 1",
    "子文档 2",
    "子文档 3",
    "整体 UI/UX 设计说明",
]


def main():
    failures = []
    if not PRD_PATH.exists():
        print(f"FAIL: Master PRD not found at {PRD_PATH}")
        sys.exit(1)

    text = PRD_PATH.read_text(encoding="utf-8")
    rev_marker = "## 14.4 版本修订记录"
    if rev_marker not in text:
        failures.append(f"Missing standalone revision section '{rev_marker}'")
        body = text
    else:
        body = text.split(rev_marker, 1)[0]

    # 1. Process noise check on Master PRD body
    noise_hits = []
    for pat, label in NOISE_PATTERNS:
        for m in re.finditer(pat, body):
            line_no = body[: m.start()].count("\n") + 1
            snippet = body.splitlines()[line_no - 1].strip()[:120]
            noise_hits.append((line_no, label, m.group(0), snippet))
    if noise_hits:
        failures.append(f"Process noise found in Master PRD body ({len(noise_hits)} hits)")
        for ln, lbl, tok, snip in noise_hits:
            print(f"  NOISE [PRD L{ln}] ({lbl}) -> '{tok}' :: {snip}")

    # 1b. Process noise check on all 9 upgraded whiteboard SVGs
    wb_noise = []
    for slug in REQUIRED_WHITEBOARDS:
        svg_path = WB_DIR / f"{slug}.svg"
        if not svg_path.exists():
            failures.append(f"Missing whiteboard SVG: {svg_path}")
            continue
        svg_txt = svg_path.read_text(encoding="utf-8")
        # Extract text content only
        plain = " ".join(re.findall(r">([^<]+)<", svg_txt))
        for pat, label in NOISE_PATTERNS:
            for m in re.finditer(pat, plain):
                wb_noise.append((slug, label, m.group(0)))
    if wb_noise:
        failures.append(f"Process noise found in whiteboards ({len(wb_noise)} hits)")
        for slug, lbl, tok in wb_noise:
            print(f"  NOISE [WB {slug}] ({lbl}) -> '{tok}'")

    # 2. 14-chapter formal hierarchy check
    for ch in range(1, 15):
        if not re.search(rf"^# {ch}\.\s+", text, re.MULTILINE):
            failures.append(f"Missing top-level chapter '# {ch}. ...'")

    # 3. 9 whiteboards existence, embedding, and manifest 0-error check
    manifest_path = WB_DIR / "whiteboard-manifest.json"
    if not manifest_path.exists():
        failures.append("Missing whiteboards/whiteboard-manifest.json")
    else:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        m_map = {w["slug"]: w for w in manifest.get("whiteboards", [])}
        for slug in REQUIRED_WHITEBOARDS:
            for ext in (".svg", ".png", ".openapi.json"):
                if not (WB_DIR / f"{slug}{ext}").exists():
                    failures.append(f"Missing whiteboard file: whiteboards/{slug}{ext}")
            if f"./whiteboards/{slug}.png" not in body:
                failures.append(f"Whiteboard not embedded in Master PRD: ./whiteboards/{slug}.png")
            meta = m_map.get(slug)
            if not meta or meta.get("check_errors", 1) != 0 or meta.get("check_warnings", 1) != 0:
                failures.append(f"Whiteboard geometric check not clean for {slug}: {meta}")

    # 4. 7 latest real screenshots in §8.2
    for fig in REQUIRED_FIGURES:
        if not (FIG_DIR / fig).exists():
            failures.append(f"Missing screenshot on disk: figures/{fig}")
        if f"./figures/{fig}" not in body:
            failures.append(f"Screenshot not embedded in Master PRD: ./figures/{fig}")

    # 5. Lossless spec checks: F-01..F-38, P01..P15, M-01..M-08, AC-01..AC-20, D-01..D-11, concepts
    for i in range(1, 39):
        fid = f"F-{i:02d}"
        if fid not in body:
            failures.append(f"Missing functional requirement ID: {fid}")
    for i in range(1, 16):
        pid = f"P{i:02d}"
        if pid not in body:
            failures.append(f"Missing product module ID: {pid}")
    for i in range(1, 9):
        mid = f"M-{i:02d}"
        if mid not in body:
            failures.append(f"Missing MVP acceptance ID: {mid}")
    for i in range(1, 21):
        acid = f"AC-{i:02d}"
        if acid not in body:
            failures.append(f"Missing release acceptance ID: {acid}")
    for i in range(1, 12):
        did = f"D-{i:02d}"
        if did not in body:
            failures.append(f"Missing dependency ID: {did}")
    for concept in REQUIRED_CONCEPTS:
        if concept not in body:
            failures.append(f"Missing required V1.4-R1 concept/clause: '{concept}'")

    if failures:
        print(f"\nFAIL: {len(failures)} verification issue(s):")
        for f in failures:
            print(" -", f)
        sys.exit(1)

    print("PASS: Master PRD V1.4-R1 formal gate verified cleanly!")
    print(f"  - PRD file: {PRD_PATH.relative_to(REPO)} ({len(text.splitlines())} lines, {len(text.encode('utf-8'))} bytes)")
    print("  - Process noise hits (PRD body outside §14.4 + 9 whiteboards): 0")
    print("  - Degraded Mermaid blocks: 0")
    print("  - Formal chapters: 14/14")
    print("  - Upgraded high-fidelity whiteboards (.svg + .png + .openapi.json, 0 check errors): 9/9")
    print("  - Latest V1.4-R1 screenshots embedded in §8.2: 7/7")
    print("  - Lossless IDs: F-01..F-38 (38/38), P01..P15 (15/15), M-01..M-08 (8/8), AC-01..AC-20 (20/20), D-01..D-11 (11/11)")
    print(f"  - Required V1.4-R1 business contracts verified: {len(REQUIRED_CONCEPTS)}/{len(REQUIRED_CONCEPTS)}")


if __name__ == "__main__":
    main()

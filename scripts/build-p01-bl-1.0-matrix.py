#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 P01-BL-1.0 统一验收追溯矩阵 CSV。

数据来源（全部为仓库内已归档的真实文件，脚本不编造验收内容）：
  1. docs/p01-aiev2-r15/P01-评测资产模块-细化PRD-R15.md
     - 第 10 章 21 项功能的「验收场景」表（70 条 `Fxxx-ACn` 局部验收，原样抽取）
     - 第 12.1 节 9 个模块级验收组（原样抽取）
  2. docs/p01-bl-1.0/P01查漏补缺清单_R15到R16.csv
     - 查漏补缺项派生的新增验收条目（`AC-R16-xx`）

用法：python3 scripts/build-p01-bl-1.0-matrix.py
输出：docs/p01-bl-1.0/统一验收追溯矩阵_R16.csv
"""
import csv
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R15 = os.path.join(ROOT, "docs", "p01-aiev2-r15", "P01-评测资产模块-细化PRD-R15.md")
GAPS = os.path.join(ROOT, "docs", "p01-bl-1.0", "P01查漏补缺清单_R15到R16.csv")
OUT = os.path.join(ROOT, "docs", "p01-bl-1.0", "统一验收追溯矩阵_R16.csv")

# 功能号 -> (分层, 目标页面(FE 口径), 主责模块, 批次, 优先级)
FUNC_META = {
    "F003": ("Part A（内容资产）", "FE04 资产中心 /assets", "P01（P02 配合）", "B1", "P1"),
    "F019": ("Part A（内容资产）", "FE04 资产中心 /imports/:id", "P01（P13 配合）", "B1", "P0"),
    "F020": ("Part A（内容资产）", "FE04 资产中心 /assets", "P01（P13 配合）", "B1 密级基础／B2 完整标签", "P0"),
    "F021": ("Part A（内容资产）", "FE04 资产中心 · 独立封存参考", "P01（P06/P07/P13 配合）", "B1", "P0"),
    "F022": ("Part A（内容资产）", "FE04 资产中心 · 数据与参考", "P04（车载）／P01（资产）", "B1 探针（不计 G1）／B2／B3", "P2"),
    "F023": ("Part A（内容资产）", "FE04 资产中心 · 场景模板", "P01", "B1", "P1"),
    "F024": ("Part A（内容资产）", "FE04 资产中心 · 用例集", "P01（P02 配合）", "B1", "P0"),
    "F025": ("Part A（内容资产）", "FE04 资产中心 · 用例集 ＋ Copilot 抽屉", "P01（规则与门禁）／P12（Copilot）", "B1", "P1"),
    "F026": ("Part A（内容资产）", "FE04 资产中心 · 模拟用户", "P04（P01 配合）", "B2", "P2"),
    "F027": ("Part A（内容资产）", "FE04 资产中心 ← FE11/结果页回收入口", "P11／P12（P01 配合）", "B1 失败回收／B2 反馈沉淀", "P1"),
    "F028": ("Part B（能力与治理资产）", "FE04／FE07 指标目录", "P06／P03／P04（P01 配合）", "B3 试点／B5+ 完备", "P2"),
    "F092": ("Part B（能力与治理资产）", "FE04 资产中心 · 版本与引用反查", "P01（P02/P15 配合）", "B1", "P0"),
    "F093": ("Part A/B（目录与检索）", "FE04 资产中心 · 分类检索", "P01（P13 配合）", "B1", "P1"),
    "F094": ("Part B（能力与治理资产）", "FE04 资产中心 · 验证与双人确认", "P01（质量审核人/P13/P15 配合）", "B1", "P0"),
    "F095": ("Part B（能力与治理资产）", "FE04 资产中心 · 来源与授权台账", "P01（P13 配合）", "B1", "P1"),
    "F096": ("Part C（跨模块消费契约）", "FE16 权限管理 /permissions", "P13（P01 配合）", "B1 基础／B2 多包", "P1"),
    "F097": ("Part B（能力与治理资产）", "FE04 资产中心 · 依赖与引用图", "P01（P02 配合）", "B1", "P1"),
    "F098": ("Part B（公共设置）", "FE04／平台管理 · 任务类型", "P01（P02 配合）", "B2 注册／B1 消费", "P2"),
    "F099": ("Part C（跨模块消费契约）", "FE08③ 检查与试评", "P02（P01/P13/P14 配合）", "B1", "P1"),
    "F100": ("Part B（能力与治理资产）", "FE05 评测套件 /suites", "P01（套件）／P02（门禁冻结）", "B1", "P0"),
    "F101": ("Part B（能力与治理资产）", "FE04 ／ FE12 裁判校准", "P01（版本影响）／P06（裁判资格）", "B1", "P1"),
}

HEADER = [
    "用例编号", "粒度", "来源依据", "所属分层", "对应功能／需求",
    "目标页面（FE 口径）", "主责模块（配合）", "关联接口／事件", "批次", "优先级",
    "给定条件", "操作", "预期结果", "当前执行状态",
]

# 功能号 -> 关联接口／事件（取自 docs/interface-directory/inventory.json 中 P01 提供方清单）
FUNC_OPS = {
    "F003": "op002 / op004 / op068",
    "F019": "op146 / op147 / op009 / op010 / op058 / import.completed",
    "F020": "op002 / op004 / op003（purpose 过滤）/ audit.append.requested",
    "F021": "op056 / op109 / op057 / op110",
    "F023": "op002 / op005 / op006 / op007",
    "F024": "op004 / op005 / op068 / op069",
    "F025": "op004 / op146 / audit.append.requested",
    "F026": "op002 / op004（P04 主责）",
    "F027": "op110 / RG04 FeedbackCandidate.create / review.completed",
    "F028": "op002（P06 主责）",
    "F092": "op005 / op007 / op008 / op069 / AssetPublished",
    "F093": "op003 / op068 / pack.revoked",
    "F094": "op006 / op007 / audit.append.requested",
    "F095": "op002 / op149 / op009",
    "F096": "op046 / op047 / op129 / pack.revoked",
    "F097": "op068 / op069 / op008",
    "F098": "op148",
    "F099": "op019（P02）/ op069 / qualification.changed",
    "F100": "op002 / op005 / op006 / op007 / op069",
    "F101": "op008 / op069 / op031 / op032 / op116 / qualification.changed",
    "F022": "op002 / op004 / op009",
}

STATUS = "产品未执行（本版为需求与追溯基线，文档归并覆盖不等于验收通过）"


def extract_local_ac(text):
    rows = []
    for line in text.split("\n"):
        m = re.match(r"^\|\s*(F\d{3}-AC\d)[：:](.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$", line)
        if not m:
            continue
        ac, given, action, expect = m.groups()
        func = ac.split("-")[0]
        layer, page, owner, batch, prio = FUNC_META[func]
        rows.append([
            ac, "单条（原子）", "R15 §10 验收场景（原样抽取）", layer, func,
            page, owner, FUNC_OPS.get(func, "—"), batch, prio,
            given.strip(), action.strip(), expect.strip(), STATUS,
        ])
    return rows


def extract_group_ac(text):
    """抽取 R15 §12.1 的模块级验收组（AC-P01-01～07、AC-OF01～08、AC-AI01～08）。"""
    rows = []
    for line in text.split("\n"):
        m = re.match(
            r"^\|\s*\*\*(.+?)\*\*\s*\|\s*`(AC-[^`]+)`\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*$",
            line,
        )
        if not m:
            continue
        group, ac, ops, criteria, upstream = m.groups()
        rows.append([
            ac, "验收组（含多条反例，需在实施期拆原子用例）", "R15 §12.1 模块级验收矩阵（原样抽取）",
            "跨 Part A/B/C", "主 PRD " + upstream.replace("`", ""),
            "FE04／FE05／FE06／FE07／FE12", "P01（按组内条目配合）", "见组内条款", "B1", "P0",
            "验收组：" + group, ops, criteria, STATUS,
        ])
    return rows


def extract_gap_ac():
    rows = []
    if not os.path.exists(GAPS):
        return rows
    with open(GAPS, newline="", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            if r.get("本版新增验收编号", "").strip() in ("", "—"):
                continue
            rows.append([
                r["本版新增验收编号"].strip(), "单条（原子）",
                "R16 查漏补缺项 " + r["编号"], r["所属分层"], r["关联功能／章节"],
                r["目标页面（FE 口径）"], r["主责模块（配合）"], r["关联接口／事件"],
                r["批次"], r["优先级"],
                r["给定条件"], r["操作"], r["预期结果"], STATUS,
            ])
    return rows


def main():
    text = open(R15, encoding="utf-8").read()
    rows = extract_local_ac(text) + extract_group_ac(text) + extract_gap_ac()
    ids = [r[0] for r in rows]
    assert len(ids) == len(set(ids)), "存在重复用例编号：%s" % [i for i in ids if ids.count(i) > 1]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(HEADER)
        w.writerows(rows)
    print("写入 %s，共 %d 条（局部 %d ／ 验收组 %d ／ 查漏补缺新增 %d）" % (
        os.path.relpath(OUT, ROOT), len(rows),
        len(extract_local_ac(text)), len(extract_group_ac(text)), len(extract_gap_ac())))


if __name__ == "__main__":
    main()

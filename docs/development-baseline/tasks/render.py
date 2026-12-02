#!/usr/bin/env python3
"""Render task views from tasks.json and ../traceability.json; do not touch other pages."""
from __future__ import annotations

import csv
import html
import json
import re
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
TASKS = json.loads((HERE / "tasks.json").read_text())
TRACE = json.loads((HERE.parent / "traceability.json").read_text())
PAGE = REPO / "dist/design/tasks.html"


def esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def links(ids: list[str]) -> str:
    return " ".join(f'<a href="#{esc(i)}">{esc(i)}</a>' for i in ids) or "无"


def bullet(items: list[str]) -> str:
    return "<ul>" + "".join(f"<li>{esc(i)}</li>" for i in items) + "</ul>"


def task_row(t: dict) -> str:
    sections = [f'<p><b>范围：</b>{esc(t["scope"])}</p>',
                "<ol>" + "".join(f"<li>{esc(x)}</li>" for x in t["acceptance"]) + "</ol>"]
    if t.get("delivery_slices"):
        sections.append("<p><b>分批交付：</b></p>" + bullet([
            f'{x["phase"]}：{x["scope"]}（{x["status"]}）' for x in t["delivery_slices"]]))
    sections.extend([
        f'<p><b>主实现接口：</b>{esc(", ".join(t["api_ids"]) or "公开 Port / 场景算法")}</p>',
        f'<p><b>调用合同：</b>{esc(", ".join(t["uses_api_ids"]) or "按本包公开 Port 依赖")}</p>',
        f'<p><b>主责需求：</b>{esc("、".join(t["primary_requirement_ids"]) or "平台基础或阶段验收")}</p>',
        f'<p><b>支持需求：</b>{esc("、".join(t["supporting_requirement_ids"]) or "见本包范围")}</p>',
        f'<p><b>验收依据：</b>{esc(t["basis"])}</p>',
        '<p><b>开发进入条件：</b></p>' + bullet(t["entry_conditions"]),
        '<p><b>正式节点条件：</b></p>' + bullet(t["formal_gates"] or ["无新增外部条件，按本包适用权限和业务规则执行。"]),
        f'<p><b>验证：</b>{esc(t["verification"])}</p>',
        f'<p><b>交付仓库：</b>{esc("、".join(t["target_repositories"]))}</p>',
    ])
    if t.get("component_owners"):
        sections.append("<p><b>组件责任：</b></p>" + bullet([
            f"{k}：{v}" for k, v in t["component_owners"].items()]))
    if t.get("repository_deliverables"):
        sections.append(bullet([f'{k}：{"；".join(v)}' for k, v in t["repository_deliverables"].items()]))
    sections.append("<ul>" + "".join(f"<li><code>{esc(x)}</code></li>" for x in t["files"]) + "</ul>")
    if t.get("engineering_html"):
        sections.append(f'<!-- eng-{t["id"]}:start -->{t["engineering_html"]}<!-- eng-{t["id"]}:end -->')
    dependency = links(t["dependencies"])
    if t.get("conditional_dependencies"):
        dependency += '<p>批准后加入：</p>' + bullet([
            f'{x["work_package"]}：{x["condition"]}' for x in t["conditional_dependencies"]])
    return (f'<tr class="taskrow" id="{esc(t["id"])}" data-phase="{esc(t["phase"])}" data-module="{esc(t["module"])}">'
            f'<td>{esc(t["id"])}<br>顺序{t["topological_order"]}</td>'
            f'<td><strong>{esc(t["title"])}</strong><br>{esc(t["phase"])} · {esc(t["module"])}</td>'
            f'<td>{esc(t["role"])}<br>实现{t["implementation_hours"][0]}—{t["implementation_hours"][1]}h'
            f'<br>验证{t["verification_hours"][0]}—{t["verification_hours"][1]}h<br>{esc(t["status"])}</td>'
            f'<td>{dependency}</td><td><details><summary>范围、验收及交付</summary>{"".join(sections)}</details></td></tr>')


ids = {t["id"] for t in TASKS}
assert len(ids) == len(TASKS) == 46
assert len(TRACE["requirements"]) == 32
seen: set[str] = set()
for task in TASKS:
    assert set(task["dependencies"]) <= seen, (task["id"], "dependency order")
    seen.add(task["id"])
for requirement in TRACE["requirements"]:
    assert requirement["primary_work_packages"] and requirement["acceptance_ids"]
    for field in ("primary_work_packages", "supporting_work_packages", "acceptance_work_packages"):
        assert set(requirement[field]) <= ids
api_counts = Counter(api for t in TASKS for api in t["api_ids"])
assert all(count == 1 for count in api_counts.values()), api_counts

summary = {"total": len(TASKS), "phase": {},
           "hours_low": sum(t["hours_low"] for t in TASKS),
           "hours_high": sum(t["hours_high"] for t in TASKS),
           "conditional": 3, "updated_at": "2026-12-02", "round": 3,
           "estimate_status": "保留原估算；本轮细化增量待负责人排期前复核。",
           "phase_semantics": "phase 为原工作包首批交付归属；delivery_slices 列明后续批次扩展，状态分别核验。"}
for phase in ["B0", "B1", "B2", "B3", "B4"]:
    ts = [t for t in TASKS if t["phase"] == phase]
    summary["phase"][phase] = {"tasks": len(ts), "hours_low": sum(t["hours_low"] for t in ts),
                                "hours_high": sum(t["hours_high"] for t in ts)}
(HERE / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")

intro = """# 平台开发工作包 V1.3

2026-12-02。46 个工作包当前均未开始。原估算合计 3616—6040 人时，包含 3 个条件引擎包 160—280 人时；排期前按实际人员和细化范围复核。

依赖表示实现和集成合同的前置，不表示运行时必须执行全部评分分支。正式节点条件单列：外部账号、设备、批准阈值只阻断依赖它们的正式冻结、联调或验收。WP-02 可与真实环境落实并行，仍须采用已确定技术基线。工作包按 DAG 拓扑展示，编号不代表时间顺序。

B1 交付原始用量/人工工时 WP-45、基础 RAG WP-46 和基础权限包 WP-03；B2 分别扩展预算、专项应用和多权限包管理。具有 delivery_slices 的工作包按批次分别验收，不能用 B1 基础完成代替 B2 扩展。接口 api_ids 表示主实现包，uses_api_ids 表示调用；跨模块仍经公开 Port，不改变数据写入权。

阶段门：G0 按节点核查技术及真实条件；G1 三类真实对象、独立人工和收益基线；G2 复杂业务及预算；G3 全适用 AC、专项场景、生产恢复和收益复测；G4 一个月试用、复验、移交及具名批准。条件引擎只在批准组合后加入 WP-41，平台能力不因没有选用某框架而自动缺失。

代码路径无前缀时相对 ai-evaluation-platform；platform-infra: 表示基础运行库仓库，infra: 表示环境仓库。路径是实施目标，统一目录与规范见概要设计 §10.1 和工程规范 §4。
"""
parts = [intro]
for t in TASKS:
    parts.extend([f'\n## {t["id"]} {t["title"]}\n',
                  f'阶段 {t["phase"]}；主责 {t["role"]}；模块 {t["module"]}；实现依赖 {"、".join(t["dependencies"]) or "无"}。\n',
                  t["scope"] + "\n",
                  f'主实现接口：{", ".join(t["api_ids"]) or "公开 Port / 场景算法"}。调用：{", ".join(t["uses_api_ids"]) or "按公开 Port 依赖"}。\n',
                  f'主责需求：{"、".join(t["primary_requirement_ids"]) or "平台基础或阶段验收"}。支持需求：{"、".join(t["supporting_requirement_ids"]) or "见本包范围"}。验收依据：{t["basis"]}。\n',
                  f'实现 {t["implementation_hours"][0]}—{t["implementation_hours"][1]} 人时；验证 {t["verification_hours"][0]}—{t["verification_hours"][1]} 人时；合计 {t["hours_low"]}—{t["hours_high"]} 人时。\n',
                  '验收：\n\n' + '\n'.join('- ' + x for x in t['acceptance']) + '\n',
                  '开发进入条件：' + '；'.join(t['entry_conditions']) + '\n',
                  '正式节点条件：' + ('；'.join(t['formal_gates']) or '无新增外部条件。') + '\n',
                  '验证：' + t['verification'] + '\n',
                  '交付仓库：' + '、'.join(t['target_repositories']) + '。路径：' + '；'.join(t['files']) + '\n'])
    if t.get('delivery_slices'):
        parts.append('分批交付：\n\n' + '\n'.join('- ' + x['phase'] + '：' + x['scope'] + '（' + x['status'] + '）' for x in t['delivery_slices']) + '\n')
    if t.get('component_owners'):
        parts.append('组件责任：' + '；'.join(k + '：' + v for k, v in t['component_owners'].items()) + '\n')
    if t.get('repository_deliverables'):
        parts.append('仓库交付：' + '；'.join(k + '：' + '、'.join(v) for k, v in t['repository_deliverables'].items()) + '\n')
    if t.get('engineering_html'):
        parts.append(html.unescape(re.sub('<[^>]+>', '', t['engineering_html'])) + '\n')
    if t.get('conditional_dependencies'):
        parts.append('条件依赖：' + '；'.join(x['work_package'] + '：' + x['condition'] for x in t['conditional_dependencies']) + '\n')
parts.append('\n## 统一来源与详细规格\n\n- [主 PRD](https://baic.feishu.cn/wiki/OArywTAxRijN7HkSBPwcjmAmnYd)\n- [功能追踪源](../traceability.json)\n- [详细设计](https://hahalong.github.io/ai-evaluation-uiux/design/index.html)\n- [技术栈与工程规范](https://hahalong.github.io/ai-evaluation-uiux/design/engineering.html)\n\n32 项功能总览与 88 项 FR 已完成设计对齐；实现后的验收由各工作包执行，WP-01 汇总记录。\n')
(HERE / 'plan.md').write_text('\n'.join(parts))
(HERE / 'todo.md').write_text('\n'.join('- [ ] ' + t['id'] + ' ' + t['title'] for t in TASKS) + '\n')
fields = [k for k in TASKS[0] if k != 'engineering_html']
fields += [k for t in TASKS for k in t if k not in fields and k != 'engineering_html']
fields = list(dict.fromkeys(fields))
with (HERE / '开发任务拆分.csv').open('w', encoding='utf-8-sig', newline='') as out:
    writer = csv.DictWriter(out, fieldnames=fields, lineterminator='\n')
    writer.writeheader()
    for t in TASKS:
        writer.writerow({k: json.dumps(t[k], ensure_ascii=False) if isinstance(t.get(k), (dict, list)) else t.get(k, '') for k in fields})

page = PAGE.read_text()
page = re.sub(r'(<table class="task-table">.*?<tbody>).*?(</tbody>)',
              lambda m: m.group(1) + ''.join(task_row(t) for t in TASKS) + m.group(2), page, count=1, flags=re.S)
page = page.replace('2026-11-24 · 与详设V1.2一致', '2026-12-02 · 开发工作包 V1.3')
page = page.replace('placeholder="工作包、接口、验收或澄清"', 'placeholder="工作包、F 编号、接口或验收"')
rules = ('<!-- task-convergence:start --><section id="task-convergence"><h2>开发范围与进入条件</h2>'
         '<p>本表依赖是实现及集成合同前置；每个任务实际运行时只执行所选分支。外部账号、对象、设备和批准阈值按各包的“正式节点条件”落实，不阻断无关的基础开发。WP-02 采用固定技术基线，与真实环境准备并行。</p>'
         '<p>“主实现接口”只登记一个实现包；“调用合同”表示场景复用。组件数据仍由所属模块写入。B1 基础权限包、原始用量和人工工时、RAG 分别由 WP-03、WP-45、WP-46 交付；B2 多包、预算和应用增强沿同一能力扩展。分批交付项按批次分别验收。</p>'
         '<p>当前 46 包均未开始。估算保留原值，本轮细化增量由具名负责人排期前复核。代码路径是指定生产仓库中的实施目标，文档站点不代表平台业务代码已经实现。</p></section><!-- task-convergence:end -->')
page = re.sub(r'<!-- task-convergence:start -->.*?<!-- task-convergence:end -->', '', page, flags=re.S)
page = page.replace('</header><div class="table-wrap">', '</header>' + rules + '<div class="table-wrap">', 1)
trace_rows = []
for r in TRACE['requirements']:
    design = '、'.join(f'<a href="index.html#{esc(a)}">{esc(s)}</a>' for s, a in zip(r['design_sections'], r['design_anchors']))
    trace_rows.append('<tr><td>' + esc(r['id']) + '</td><td><strong>' + esc(r['name']) + '</strong><br>' + esc(r['phase']) + '</td><td>' + links(r['primary_work_packages']) + '<p>支持：' + links(r['supporting_work_packages']) + '</p></td><td>' + esc('、'.join(r['acceptance_ids'])) + '<p>组织验收：' + links(r['acceptance_work_packages']) + '</p></td><td>' + esc('；'.join(r['acceptance_criteria'])) + '<p>' + design + '</p></td></tr>')
trace_section = ('<!-- task-traceability:start --><section id="task-traceability"><h2>32 项功能与开发验收追踪</h2>'
                 '<p>主责包交付场景结果，支持包提供基础能力，验收包组织真实验证。32 项功能总览与 88 项 FR 已完成设计对齐；实现后的验收由各工作包执行，WP-01 汇总记录。</p>'
                 '<div class="table-wrap"><table><thead><tr><th>需求</th><th>场景与批次</th><th>主责 / 支持包</th><th>验收关联</th><th>可观察结果与详细规则</th></tr></thead><tbody>' + ''.join(trace_rows) + '</tbody></table></div></section>'
                 '<section id="task-sources"><h2>统一来源与详细规格</h2><p><a href="https://baic.feishu.cn/wiki/OArywTAxRijN7HkSBPwcjmAmnYd">当前主 PRD</a> · <a href="index.html#s416">详细设计功能追踪</a> · <a href="engineering.html#eng-15">工程验收要求</a> · <a href="review.html">待明确条件与评审记录</a></p></section><!-- task-traceability:end -->')
page = re.sub(r'<!-- task-traceability:start -->.*?<!-- task-traceability:end -->', '', page, flags=re.S)
page = page.replace('</main>', trace_section + '</main>', 1)
PAGE.write_text(page)
print(json.dumps({'tasks': len(TASKS), 'requirements': len(TRACE['requirements']), 'unique_primary_api': len(api_counts), 'hours': [summary['hours_low'], summary['hours_high']]}, ensure_ascii=False))

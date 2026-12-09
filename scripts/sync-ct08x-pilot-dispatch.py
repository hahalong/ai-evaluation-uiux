"""Register CT08.x (方案管理 -> 任务调度, PILOT 独立工作项) in the global design sources.

Ruling: CT08.x / Dispatch 合同裁定 V2 (2026-12-09, Architect), C2-b 全局登记.
Idempotent: re-running applies nothing when CT08.x is already present.
Scope: docs/interface-directory/inventory.json, its development-baseline mirror,
technical-ports.csv, dist/design/overview.html (CT + module interaction tables),
dist/design/index.html (A.5/A.7 cross-module lines + interface directory),
docs/design-publication.json. No business code.
"""

import csv
import hashlib
import json
import re
from pathlib import Path

R = Path(__file__).resolve().parents[1]
D = R / "docs/interface-directory"
C = R / "docs/development-baseline/contracts"
SITE = R / "dist/design"

ROW = {
    "id": "CT08.x",
    "kind": "内部接口",
    "name": "Dispatch.enqueue",
    "operation": "Dispatch.enqueue(kind=PILOT, spec_ref, uow)",
    "providers": ["任务调度"],
    "callers": ["方案管理"],
    "mode": "同进程Port · 同步",
    "scenario": "方案管理受理事务为独立试评创建持久工作项；按(pilot_id,phase,segment_ref)幂等，不挂正式流程节点。",
    "refs": ["CT08", "CT04.1"],
    "note": "唯一逻辑工作键；试评角色限定。不产生manifest/run/trial/snapshot，证据只写PILOT上下文；输入输出沿用原CT组约束。",
    "external": [],
    "status": "设计补充／V1.3已裁定",
    "target": "s400",
    "product_providers": ["P02"],
    "product_callers": ["P02"],
    "product_note": "按主PRD产品职责及本接口业务场景映射；同产品模块的页面/运行子组件也可作为调用方。",
    "source": "详细设计附录E",
    "stage": "B1；专项按工作包批次",
    "related": ["op080", "op088"],
    "component": "Dispatch.enqueue",
    "inputs": "试评工作规格、阶段/子段、材料摘要、能力、预算作用域",
    "outputs": "work_id",
    "call_chain": "方案管理 → 任务调度",
    "code_boundary": "跨仓库（无前缀路径位于 ai-evaluation-platform）：platform-infra:platform_infra/src/eval_platform_infra/dispatch/ports（协议）；execution/application/dispatch.py（同进程实现）",
}


def add_row(data):
    if any(r["id"] == "CT08.x" for r in data["rows"]):
        return False
    index = next(
        (i for i, r in enumerate(data["rows"]) if r["id"] == "CT09.1"),
        len(data["rows"]),
    )
    data["rows"].insert(index, json.loads(json.dumps(ROW)))
    if "CT08.x" not in data["ct_index"]["CT08"]:
        data["ct_index"]["CT08"].append("CT08.x")
    data["coverage"]["total"] = len(data["rows"])
    data["coverage"]["kinds"]["内部接口"] = sum(
        r["kind"] == "内部接口" for r in data["rows"]
    )
    return True


def patch_overview():
    p = SITE / "overview.html"
    s = p.read_text()
    changed = False
    if "CT08.x" not in s:
        anchor = (
            "<tr><td>CT08</td><td>API接口 → 方案管理</td>"
        )
        row = (
            "<tr><td>CT08.x</td><td>方案管理 → 任务调度</td><td>Port/C</td>"
            "<td>Dispatch.enqueue(kind=PILOT, spec_ref, uow)</td>"
            "<td>试评规格、阶段/子段、能力、预算作用域 → work_id</td>"
            "<td>不挂正式节点；唯一逻辑键(pilot_id,phase,segment_ref)；"
            "不产生manifest/run/trial/snapshot</td></tr>"
        )
        i = s.find(anchor)
        if i < 0:
            raise SystemExit("CT08 row not found in overview.html")
        end = s.find("</tr>", i) + len("</tr>")
        s = s[:end] + row + s[end:]
        plan_old = (
            "<tr><td>方案管理</td><td>读取资产、映射、权限、评分资格与人工协议；"
            "流程编排使用冻结清单</td><td>Port；plan.frozen只通知就绪；CT02、07—11</td></tr>"
        )
        plan_new = (
            "<tr><td>方案管理</td><td>读取资产、映射、权限、评分资格与人工协议；"
            "流程编排使用冻结清单；受理事务为独立试评创建调度工作项</td>"
            "<td>Port；plan.frozen只通知就绪；CT02、07—11；CT08.x 方案管理→任务调度（Port/C）</td></tr>"
        )
        disp_old = (
            "<tr><td>任务调度</td><td>接受编排/导入/评分/报告工作；"
            "通过网关向Worker提供领取与续租</td>"
            "<td>Port＋HTTPS；work.completed；CT04、12—14、22、27—29</td></tr>"
        )
        disp_new = (
            "<tr><td>任务调度</td><td>接受编排/导入/试评/评分/报告工作；"
            "通过网关向Worker提供领取与续租</td>"
            "<td>Port＋HTTPS；work.completed；CT04、08.x、12—14、22、27—29</td></tr>"
        )
        for old, new in ((plan_old, plan_new), (disp_old, disp_new)):
            if old not in s:
                raise SystemExit("module interaction row not found: " + old[:40])
            s = s.replace(old, new, 1)
        changed = True
    if changed:
        p.write_text(s)
    return changed


def iface_row_html(row):
    labels = {"P02": "P02 对象接入与任务管理"}
    data = {
        "providers": row["providers"],
        "callers": row["callers"],
        "kind": row["kind"],
        "product_providers": row["product_providers"],
        "product_callers": row["product_callers"],
        "product_provider_labels": [labels[x] for x in row["product_providers"]],
        "product_caller_labels": [labels[x] for x in row["product_callers"]],
        "product_labels": [labels[x] for x in row["product_providers"]]
        + [labels[x] for x in row["product_callers"]],
    }
    attrs = json.dumps(data, ensure_ascii=False)
    return (
        "<tr data-iface='{attrs}' id=\"iface-CT08-x\">"
        "<td><b>CT08.x</b><small>内部接口</small>"
        '<small class="iface-status">设计补充／V1.3已裁定</small></td>'
        "<td>Dispatch.enqueue<br/><code>Dispatch.enqueue(kind=PILOT, spec_ref, uow)</code>"
        "<small>组件：Dispatch.enqueue</small></td>"
        "<td>任务调度</td><td>P02 对象接入与任务管理</td>"
        "<td>方案管理</td><td>P02 对象接入与任务管理</td>"
        "<td>同进程Port · 同步<small>沿用原合同</small></td>"
        "<td>{scenario}<details><summary>输入／输出与调用约束</summary>"
        "<p><strong>输入：</strong>{inputs}</p><p><strong>输出：</strong>{outputs}</p>"
        "<p><strong>说明：</strong>{note}</p>"
        "<p><strong>合同与实现代码位置：</strong>{code}</p>"
        "<p><strong>链路：</strong>{chain}</p></details></td>"
        '<td><a href="#s400">原合同</a></td></tr>'
    ).format(
        attrs=attrs,
        scenario=row["scenario"],
        inputs=row["inputs"],
        outputs=row["outputs"],
        note=row["note"],
        code=row["code_boundary"],
        chain=row["call_chain"],
    )


def patch_index():
    p = SITE / "index.html"
    s = p.read_text()
    changed = False
    if "iface-CT08-x" not in s:
        anchor_i = s.find('id="iface-CT07-1"')
        if anchor_i < 0:
            raise SystemExit("iface CT07.1 row missing")
        end = s.find("</tr>", anchor_i) + len("</tr>")
        s = s[:end] + iface_row_html(ROW) + s[end:]
        # CT coverage row
        cov = '<a href="#iface-op081">op081</a>、'
        i = s.find("interface-ct-coverage")
        j = s.find(cov, i)
        if j < 0:
            raise SystemExit("CT08 coverage cell missing")
        s = s[: j + len(cov)] + '<a href="#iface-CT08-x">CT08.x</a>、' + s[j + len(cov) :]
        # counter
        s = s.replace('id="iface-count" role="status">499条', 'id="iface-count" role="status">500条', 1)
        # module counts
        s = s.replace(
            "<strong>全量接口更新：</strong>提供/生产 29 条；调用/消费 22 条",
            "<strong>全量接口更新：</strong>提供/生产 29 条；调用/消费 23 条",
            1,
        )
        s = s.replace(
            "<strong>全量接口更新：</strong>提供/生产 55 条；调用/消费 12 条",
            "<strong>全量接口更新：</strong>提供/生产 56 条；调用/消费 12 条",
            1,
        )
        # module cross-module interaction lines
        a5_old = "CT08 API接口 → 方案管理（HTTPS/C）；"
        a5_new = a5_old + "CT08.x 方案管理 → 任务调度（Port/C）；"
        if a5_old not in s:
            raise SystemExit("A.5 CT08 line missing")
        s = s.replace(a5_old, a5_new, 1)
        a7_old = "CT04 数据处理控制端 → 任务调度（Port/C）；"
        a7_new = "CT08.x 方案管理 → 任务调度（Port/C）；" + a7_old
        if a7_old not in s:
            raise SystemExit("A.7 CT04 line missing")
        s = s.replace(a7_old, a7_new, 1)
        changed = True
    if changed:
        p.write_text(s)
    return changed


def main():
    inventory_path = D / "inventory.json"
    data = json.loads(inventory_path.read_text())
    changed = add_row(data)
    if changed:
        inventory_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
        (D / "coverage.json").write_text(
            json.dumps(data["coverage"], ensure_ascii=False, indent=2) + "\n"
        )
        (C / "interface-directory.json").write_text(
            json.dumps(data, ensure_ascii=False, indent=2) + "\n"
        )
    changed |= patch_overview()
    changed |= patch_index()
    if not changed:
        print("CT08.x already registered; nothing to do")
        return
    # technical ports csv follows the inventory order
    csv_path = C / "technical-ports.csv"
    rows = list(csv.reader(csv_path.read_text().splitlines()))
    header, body = rows[0], rows[1:]
    if not any(r and r[0] == "CT08.x" for r in body):
        order = [r["id"] for r in data["rows"] if r["kind"] != "HTTP"]
        new = [
            "CT08.x",
            "Dispatch.enqueue",
            "任务调度",
            "方案管理",
            "同进程Port · 同步",
            "试评规格、阶段/子段、能力、预算作用域",
            "work_id",
            "详细设计附录E",
        ]
        pos = order.index("CT08.x")
        target = order[pos + 1] if pos + 1 < len(order) else None
        at = next((i for i, r in enumerate(body) if target and r and r[0] == target), len(body))
        body.insert(at, new)
        with csv_path.open("w", newline="") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow(header)
            w.writerows(body)
    # publication manifest
    manifest_path = R / "docs/design-publication.json"
    pub = json.loads(manifest_path.read_text())
    index_page = SITE / "index.html"
    for src in pub["sources"]:
        if src["page"] == "index.html":
            src["generated_sha256"] = hashlib.sha256(index_page.read_bytes()).hexdigest()
    for chk in pub["checks"]:
        if chk["page"] == "index.html":
            chk["bytes"] = index_page.stat().st_size
    pub["interface_directory"].update(
        total_rows=len(data["rows"]),
        internal=data["coverage"]["kinds"]["内部接口"],
        coverage=data["coverage"],
    )
    manifest_path.write_text(json.dumps(pub, ensure_ascii=False, indent=2) + "\n")
    print("registered CT08.x; rows=", len(data["rows"]))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 P01-BL-1.0 细化 PRD（Markdown 源）渲染为离线可读 HTML 审阅版。

- 零第三方依赖，输出纯静态单文件，不引用任何外部 CDN（内网可离线打开）。
- Mermaid 代码块按 P02-BL-1.1 样例的做法保留为可折叠源码块（本版未生成 PNG 截图，
  该差异已在 docs/p01-bl-1.0/baseline.md 第 8 节如实登记）。

用法：python3 scripts/render-p01-bl-1.0-html.py
"""
import html
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs", "p01-bl-1.0", "P01模块细化PRD_R16.md")
OUT = os.path.join(ROOT, "dist", "p01-bl-1.0", "prd-r16.html")

CSS = """*{box-sizing:border-box}
body{margin:0;background:#f3f6fa;color:#19354c;font:16px/1.75 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
main{max-width:1100px;margin:auto;padding:24px 22px 72px}
h1{font-size:29px;margin:18px 0 10px}
h2{font-size:22px;margin:34px 0 10px;padding-top:8px;border-top:1px solid #d7e3eb}
h3{font-size:18px;margin:24px 0 8px}
h4{font-size:16px;margin:18px 0 6px;color:#126298}
h5{font-size:15px;margin:14px 0 6px;color:#3a5d76}
p{margin:8px 0}
table{width:100%;border-collapse:collapse;background:#fff;font-size:14px;margin:10px 0;display:block;overflow-x:auto}
th,td{border:1px solid #d7e3eb;padding:8px 10px;text-align:left;vertical-align:top}
th{background:#eef4f9}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;background:#eef4f9;padding:1px 4px;border-radius:4px;word-break:break-all}
blockquote{margin:12px 0;padding:10px 16px;background:#fff;border-left:4px solid #277ba8;border-radius:0 8px 8px 0}
blockquote p{margin:4px 0}
ul,ol{margin:8px 0 8px 22px}
li{margin:4px 0}
a{color:#126298}
a:focus-visible{outline:3px solid #277ba8;outline-offset:3px}
details{background:#fff;border:1px solid #d7e3eb;border-radius:10px;padding:8px 14px;margin:10px 0}
summary{cursor:pointer;font-weight:600;color:#126298}
details pre{background:#0f172a;color:#e2e8f0;padding:12px 14px;border-radius:8px;overflow-x:auto;font-size:12.5px;line-height:1.6}
.doc-site-nav{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:12px 0 16px;margin:0 0 10px;border-bottom:1px solid #d7e3eb;font-size:14px}
.doc-site-nav a{text-decoration:none}
@media(max-width:650px){h1{font-size:24px}main{padding:18px 14px 48px}}"""
CSS += """
.layout{display:flex;min-height:100vh}.sidebar{width:300px;flex-shrink:0;background:#0f172a;color:#e2e8f0;position:sticky;top:0;height:100vh;overflow-y:auto;padding:18px 14px}.brand{font-size:14px;font-weight:700;color:#fff;padding-bottom:12px;border-bottom:1px solid #334155;margin-bottom:12px}.brand small{display:block;color:#94a3b8;font-weight:400;margin-top:4px;font-size:11px}.toc-search{width:100%;padding:7px 10px;border-radius:6px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:12px;margin-bottom:10px}.toc a{display:block;text-decoration:none;color:#cbd5e1;padding:5px 8px;border-radius:6px;font-size:12.5px;margin:2px 0}.toc a:hover{background:#1e293b;color:#fff}.toc a.toc-l2{font-weight:600;color:#f8fafc;margin-top:8px}.toc a.toc-l3{padding-left:20px;font-size:12px;color:#94a3b8}.main{flex:1;min-width:0;padding:28px 36px 64px;max-width:1180px}.hero{background:linear-gradient(135deg,#1e3a8a,#0f766e);color:#fff;border-radius:14px;padding:22px 26px;margin-bottom:24px}.hero-kicker{font-size:12px;opacity:.9}.hero h1{font-size:24px;margin:6px 0 0;color:#fff}.hero-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.hero-pill{background:rgba(255,255,255,.16);padding:4px 10px;border-radius:999px;font-size:12px}.table-wrap{overflow-x:auto;margin:14px 0;background:#fff;border:1px solid #e2e8f0;border-radius:10px}.diagram-card{margin:18px 0;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px}.diagram-card figcaption{font-size:13.5px;font-weight:700;color:#1e3a8a;margin-bottom:10px}.svg-wrap{overflow-x:auto;cursor:zoom-in}.svg-wrap svg{width:100%;max-width:980px;height:auto;display:block;margin:0 auto}.mermaid-src{margin-top:8px}.mermaid-src pre{background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;overflow-x:auto;font-size:11.5px}.zoom-hint{float:right;font-size:11.5px;color:#475569;background:#e2e8f0;padding:2px 9px;border-radius:999px}#figZoom{position:fixed;inset:0;background:rgba(15,23,42,.86);z-index:9999;display:none;overflow:auto;padding:48px 24px 24px;cursor:zoom-out}#figZoom.show{display:block}#figZoom .zoom-inner{background:#fff;border-radius:12px;padding:16px;margin:0 auto;width:max-content;max-width:none}#figZoom .zoom-inner svg{display:block;height:auto}#figZoom .zoom-cap{color:#fff;font-size:14px;font-weight:700;position:fixed;top:14px;left:24px}#figZoom .zoom-close{position:fixed;top:10px;right:20px;color:#fff;background:#334155;border:0;border-radius:8px;padding:6px 14px;font-size:13px;cursor:pointer}@media(max-width:900px){.layout{flex-direction:column}.sidebar{width:100%;height:auto;position:static;max-height:42vh}.main{padding:16px}}"""


def esc(t):
    return html.escape(t or "", quote=True)


def svg_text_lines(text, limit=18):
    text = re.sub(r"\s+", " ", text.strip())
    if len(text) <= limit:
        return [text]
    words = text.split()
    lines, line = [], ""
    for word in words:
        candidate = (line + " " + word).strip()
        if len(candidate) <= limit:
            line = candidate
        else:
            if line:
                lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines[:3]


def svg_box(x, y, w, h, title, fill, stroke, text_color="#0f172a", accent=None):
    accent_rect = ""
    if accent:
        accent_rect = '<rect x="%d" y="%d" width="5" height="%d" rx="2.5" fill="%s"/>' % (x, y, h, accent)
    lines = svg_text_lines(title)
    text = "".join(
        '<text x="%d" y="%d" fill="%s" font-size="12" font-weight="700" text-anchor="middle">%s</text>'
        % (x + w // 2, y + h // 2 - ((len(lines) - 1) * 8) + i * 16, text_color, esc(line))
        for i, line in enumerate(lines)
    )
    return (
        '<rect x="%d" y="%d" width="%d" height="%d" rx="10" fill="%s" stroke="%s" stroke-width="1.5"/>%s%s'
        % (x, y, w, h, fill, stroke, accent_rect, text)
    )


def svg_arrow(x1, y1, x2, y2, label="", color="#64748b"):
    marker = 'marker-end="url(#arrow)"'
    label_svg = ""
    if label:
        mx, my = (x1 + x2) // 2, (y1 + y2) // 2
        label_svg = '<rect x="%d" y="%d" width="%d" height="20" rx="10" fill="#fff" stroke="#e2e8f0"/><text x="%d" y="%d" fill="#475569" font-size="9.5" text-anchor="middle">%s</text>' % (
            mx - min(70, max(24, len(label) * 3)), my - 12, min(140, max(48, len(label) * 6)),
            mx, my + 2, esc(label[:28])
        )
    return '<path d="M%d %d L%d %d" fill="none" stroke="%s" stroke-width="1.5" %s/>%s' % (
        x1, y1, x2, y2, color, marker, label_svg
    )


def nav_svg():
    return """<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="#64748b"/></marker></defs>
<rect x="270" y="12" width="440" height="46" rx="10" fill="#1e3a8a"/><text x="490" y="40" fill="#fff" font-size="14" font-weight="700" text-anchor="middle">P01 资产导航全景（对齐主 PRD）</text>
<path d="M490 58V82" stroke="#94a3b8" stroke-width="1.5" marker-end="url(#arrow)"/>
<rect x="30" y="92" width="290" height="42" rx="10" fill="#1d4ed8"/><text x="175" y="118" fill="#fff" font-size="13" font-weight="700" text-anchor="middle">资产与对象（P01 维护域）</text>
<rect x="345" y="92" width="290" height="42" rx="10" fill="#64748b"/><text x="490" y="118" fill="#fff" font-size="13" font-weight="700" text-anchor="middle">评测中心（消费固定版本）</text>
<rect x="660" y="92" width="290" height="42" rx="10" fill="#64748b"/><text x="805" y="118" fill="#fff" font-size="13" font-weight="700" text-anchor="middle">质量运营与平台管理</text>
""" + "".join([
    svg_box(30, 150, 290, 58, "数据与参考（数据集 / 独立参考）", "#eff6ff", "#93c5fd", accent="#2563eb"),
    svg_box(30, 220, 290, 58, "场景与用例（用例集 / 场景模板）", "#eff6ff", "#93c5fd", accent="#2563eb"),
    svg_box(30, 290, 290, 58, "评分与判定（指标 / 评分器 / 套件）", "#eff6ff", "#93c5fd", accent="#2563eb"),
    svg_box(345, 150, 290, 58, "FE08 任务六步（消费精确版本）", "#f8fafc", "#cbd5e1", accent="#64748b"),
    svg_box(345, 220, 290, 58, "FE09 运行与回传证据", "#f8fafc", "#cbd5e1", accent="#64748b"),
    svg_box(660, 150, 290, 58, "FE10 实验与基线（P09 主责）", "#f8fafc", "#cbd5e1", accent="#64748b"),
    svg_box(660, 220, 290, 58, "FE16 权限与撤权（P13 主责）", "#f8fafc", "#cbd5e1", accent="#64748b"),
])


def relation_svg():
    return """<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="#64748b"/></marker></defs>
<rect x="20" y="12" width="940" height="42" rx="10" fill="#1e3a8a"/><text x="490" y="38" fill="#fff" font-size="13.5" font-weight="700" text-anchor="middle">P01 核心资产关系：容器、成员、强引用与冻结消费</text>
""" + "".join([
    '<rect x="20" y="72" width="300" height="288" rx="12" fill="#eff6ff" stroke="#93c5fd"/>',
    '<text x="170" y="96" fill="#1e40af" font-size="12" font-weight="700" text-anchor="middle">Part A · 内容资产</text>',
    svg_box(55, 112, 230, 58, "数据集版本（容器）", "#fff", "#93c5fd", accent="#2563eb"),
    svg_box(55, 194, 230, 58, "样本 / 独立封存参考", "#fff", "#93c5fd", accent="#2563eb"),
    svg_box(55, 276, 230, 58, "用例集版本（容器）", "#fff", "#93c5fd", accent="#2563eb"),
    '<rect x="350" y="72" width="300" height="288" rx="12" fill="#ecfdf5" stroke="#34d399"/>',
    '<text x="500" y="96" fill="#065f46" font-size="12" font-weight="700" text-anchor="middle">Part B · 能力与治理</text>',
    svg_box(385, 112, 230, 58, "指标与检查包", "#fff", "#34d399", accent="#059669"),
    svg_box(385, 194, 230, 58, "评分器 / 模型裁判", "#fff", "#34d399", accent="#059669"),
    svg_box(385, 276, 230, 58, "评测套件（只保存引用）", "#fff", "#34d399", accent="#059669"),
    '<rect x="680" y="72" width="280" height="288" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>',
    '<text x="820" y="96" fill="#334155" font-size="12" font-weight="700" text-anchor="middle">Part C · 任务消费</text>',
    svg_box(715, 112, 210, 58, "评测任务方案修订", "#fff", "#cbd5e1", accent="#64748b"),
    svg_box(715, 194, 210, 58, "兼容校验与冻结预检", "#fff", "#cbd5e1", accent="#64748b"),
    svg_box(715, 276, 210, 58, "不可变运行清单", "#fff", "#cbd5e1", accent="#64748b"),
    svg_arrow(285, 141, 385, 141, "套件引用"),
    svg_arrow(285, 223, 385, 223, "样本/参考限定"),
    svg_arrow(285, 305, 385, 305, "成员装配"),
    svg_arrow(615, 305, 715, 305, "固定版本"),
    svg_arrow(615, 223, 715, 223, "评分口径"),
])


def state_svg(source, title):
    states = []
    for line in source.splitlines():
        for left, right in re.findall(r"([A-Z][A-Z_]*)\s*-->?\s*([A-Z][A-Z_]*)", line):
            states.extend([left, right])
        if "[*]" in line:
            parts = re.split(r"\s*-->\s*", line)
            for part in parts:
                m = re.match(r"([A-Z][A-Z_]*)", part)
                if m:
                    states.append(m.group(1))
    states = list(dict.fromkeys(s for s in states if s not in ("[*]", "")))
    if not states:
        states = ["草稿", "校验中", "待确认", "已发布"]
    cols = min(4, max(2, len(states)))
    x0, y0, w, h = 30, 92, 210, 58
    nodes = []
    for i, state in enumerate(states[:8]):
        row, col = divmod(i, cols)
        x = x0 + col * 230
        y = y0 + row * 100
        nodes.append((state, x, y))
    if len(nodes) == 1:
        nodes[0] = (nodes[0][0], 385, y0)
    svg = '<rect x="20" y="12" width="940" height="42" rx="10" fill="#1e3a8a"/><text x="490" y="38" fill="#fff" font-size="13.5" font-weight="700" text-anchor="middle">%s</text>' % esc(title[:48])
    for i, (state, x, y) in enumerate(nodes):
        fill = "#eff6ff" if i == 0 else ("#ecfdf5" if i == len(nodes) - 1 else "#fff")
        stroke = "#93c5fd" if i == 0 else ("#34d399" if i == len(nodes) - 1 else "#cbd5e1")
        accent = "#2563eb" if i == 0 else ("#059669" if i == len(nodes) - 1 else "#64748b")
        svg += svg_box(x, y, w, h, state, fill, stroke, accent=accent)
    for i in range(len(nodes) - 1):
        x1, y1 = nodes[i][1] + w, nodes[i][2] + h // 2
        x2, y2 = nodes[i + 1][1], nodes[i + 1][2] + h // 2
        if abs(y2 - y1) > 20:
            x1, y1 = nodes[i][1] + w // 2, nodes[i][2] + h
            x2, y2 = nodes[i + 1][1] + w // 2, nodes[i + 1][2]
        svg += svg_arrow(x1, y1, x2, y2)
    return svg


def sequence_svg(source, title):
    participants = []
    for line in source.splitlines():
        m = re.match(r"\s*participant\s+\w+\s+as\s+(.+)$", line)
        if m:
            participants.append(m.group(1).strip())
    if not participants:
        participants = ["用户", "前端", "后端", "模块服务"]
    participants = participants[:6]
    count = len(participants)
    left = 70
    gap = min(175, 820 // max(1, count - 1))
    x_positions = [left + i * gap for i in range(count)]
    svg = '<rect x="20" y="12" width="940" height="42" rx="10" fill="#1e3a8a"/><text x="490" y="38" fill="#fff" font-size="13.5" font-weight="700" text-anchor="middle">%s</text>' % esc(title[:48])
    for i, name in enumerate(participants):
        x = x_positions[i]
        svg += svg_box(x - 58, 72, 116, 46, name, "#eff6ff", "#93c5fd", accent="#2563eb")
        svg += '<path d="M%d 118V330" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="5 5"/>' % x
    messages = []
    for line in source.splitlines():
        m = re.match(r"\s*(\w+)\s*(-?>>|-->>)\s*(\w+)\s*:\s*(.+)$", line)
        if m:
            source_id, _, target_id, label = m.groups()
            # Resolve participant display names by alias order in source
            aliases = {}
            for line2 in source.splitlines():
                pm = re.match(r"\s*participant\s+(\w+)\s+as\s+(.+)$", line2)
                if pm:
                    aliases[pm.group(1)] = pm.group(2).strip()
            si = participants.index(aliases.get(source_id, source_id)) if aliases.get(source_id, source_id) in participants else 0
            ti = participants.index(aliases.get(target_id, target_id)) if aliases.get(target_id, target_id) in participants else min(count - 1, si + 1)
            messages.append((si, ti, label.strip()))
    y = 150
    for si, ti, label in messages[:7]:
        x1, x2 = x_positions[si], x_positions[ti]
        svg += svg_arrow(x1, y, x2, y, re.sub(r"\s+", " ", label), "#2563eb" if si <= ti else "#059669")
        y += 28
    return svg


def inline(t):
    t = html.escape(t)
    t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r'<a href="\2" rel="noopener">\1</a>', t)
    t = re.sub(r"\[([^\]]+)\]\((?:mention|#)[^)]*\)", r"\1", t)
    t = t.replace("<br/>", "<br/>")
    return t


def render(md):
    out, i, lines = [], 0, md.split("\n")
    heading_ctx = "P01 图示"
    while i < len(lines):
        ln = lines[i]
        if ln.startswith("```"):
            lang = ln[3:].strip()
            j = i + 1
            buf = []
            while j < len(lines) and not lines[j].startswith("```"):
                buf.append(lines[j])
                j += 1
            source = "\n".join(buf)
            if lang == "mermaid":
                ctx = heading_ctx
                if "导航树" in ctx:
                    inner = nav_svg()
                elif "资产关系" in ctx:
                    inner = relation_svg()
                elif "泳道" in ctx or "端到端" in ctx or "系统时序" in ctx:
                    inner = sequence_svg(source, ctx) if "sequenceDiagram" in source else state_svg(source, ctx)
                elif "状态线" in ctx or "状态迁移" in ctx:
                    inner = state_svg(source, ctx)
                elif "时序" in ctx or "sequenceDiagram" in source:
                    inner = sequence_svg(source, ctx)
                else:
                    inner = state_svg(source, ctx)
                out.append(
                    '<figure class="diagram-card"><figcaption>%s <span class="zoom-hint">点击图可放大</span></figcaption>'
                    '<div class="svg-wrap" title="点击放大查看"><svg viewBox="0 0 980 350" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="%s">'
                    '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9z" fill="#64748b"/></marker></defs>%s</svg></div>'
                    '<details class="mermaid-src"><summary>查看 Mermaid 源码</summary><pre><code>%s</code></pre></details></figure>'
                    % (inline(ctx), esc(ctx), inner, esc(source))
                )
            else:
                out.append("<details><summary>代码块（点击展开）</summary><pre>%s</pre></details>"
                           % html.escape(source))
            i = j + 1
            continue
        m = re.match(r"^(#{1,6})\s+(.*)$", ln)
        if m:
            lv = len(m.group(1))
            heading_text = m.group(2)
            if lv <= 4:
                heading_ctx = heading_text
            out.append("<h%d>%s</h%d>" % (lv, inline(heading_text), lv))
            i += 1
            continue
        if ln.startswith("|"):
            tbl = []
            while i < len(lines) and lines[i].startswith("|"):
                tbl.append(lines[i])
                i += 1
            rows = [[c.strip() for c in r.strip().strip("|").split("|")] for r in tbl]
            body = [r for r in rows[1:] if not re.match(r"^[\s:\-]+$", "".join(r))]
            out.append("<table><thead><tr>%s</tr></thead><tbody>%s</tbody></table>" % (
                "".join("<th>%s</th>" % inline(c) for c in rows[0]),
                "".join("<tr>%s</tr>" % "".join("<td>%s</td>" % inline(c) for c in r) for r in body),
            ))
            continue
        if ln.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].startswith(">"):
                buf.append(lines[i].lstrip(">").strip())
                i += 1
            out.append("<blockquote>%s</blockquote>" % "".join(
                "<p>%s</p>" % inline(b) for b in buf if b))
            continue
        if re.match(r"^\s*[-*]\s+", ln) or re.match(r"^\s*\d+\.\s+", ln):
            ordered = bool(re.match(r"^\s*\d+\.\s+", ln))
            buf = []
            while i < len(lines) and (re.match(r"^\s*[-*]\s+", lines[i]) or re.match(r"^\s*\d+\.\s+", lines[i])):
                buf.append(re.sub(r"^\s*(?:[-*]|\d+\.)\s+", "", lines[i]))
                i += 1
            tag = "ol" if ordered else "ul"
            out.append("<%s>%s</%s>" % (tag, "".join("<li>%s</li>" % inline(b) for b in buf), tag))
            continue
        if ln.strip() == "---":
            i += 1
            continue
        if ln.strip():
            out.append("<p>%s</p>" % inline(ln.strip()))
        i += 1
    return "\n".join(out)


def main():
    md = open(SRC, encoding="utf-8").read()
    rendered = render(md)
    # P02-style document shell: fixed searchable directory on the left.
    toc = []
    for lv, title in re.findall(r"<h([1-6])>(.*?)</h[1-6]>", rendered):
        if lv not in ("2", "3", "4"):
            continue
        plain = re.sub(r"<[^>]+>", "", title)
        anchor = re.sub(r"[^\w\u4e00-\u9fff]+", "-", plain).strip("-").lower()
        toc.append((lv, plain, anchor))
    toc_links = []
    for lv, plain, anchor in toc:
        cls = "toc-l2" if lv == "2" else "toc-l3"
        toc_links.append('<a class="%s" href="#sec-%s">%s</a>' % (cls, esc(anchor), esc(plain)))
    # Add stable section anchors to headings.
    for lv, title, anchor in toc:
        old = "<h%s>%s</h%s>" % (lv, title, lv)
        new = '<h%s id="sec-%s">%s</h%s>' % (lv, esc(anchor), title, lv)
        rendered = rendered.replace(old, new, 1)
    rendered = re.sub(r"<table\b[^>]*>.*?</table>", lambda m: '<div class="table-wrap">%s</div>' % m.group(0), rendered, flags=re.S)
    sidebar = """<aside class="sidebar"><div class="brand">P01 详细 PRD 审阅版（R16）<small>细化子 PRD · 共同评审稿</small></div><input class="toc-search" id="tocSearch" type="search" placeholder="筛选目录章节..." oninput="filterToc()"/><nav class="toc" id="tocNav" aria-label="文档目录">%s</nav></aside>""" % "".join(toc_links)
    page = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>P01 评测资产 · 细化子 PRD R16（离线审阅版）</title>
<style>
%s
</style>
</head>
<body>
<div class="layout">%s<main class="main"><div class="hero"><div class="hero-kicker">AI 评测平台（bjev-ai-eval）· P01 评测资产 · 详细产品需求</div><h1>P01 评测资产 · 细化子产品需求文档（R16）</h1><div class="hero-meta"><span class="hero-pill">R16 · 送共同评审</span><span class="hero-pill">PR #18</span><span class="hero-pill">27 项查漏补缺 · 99 条验收映射</span></div></div>%s</main></div>
<div id="figZoom" role="dialog" aria-modal="true" aria-label="放大查看图示"><div class="zoom-cap"></div><button class="zoom-close" type="button">关闭（Esc）</button><div class="zoom-inner"></div></div>
<script>
function filterToc(){var q=document.getElementById('tocSearch').value.trim().toLowerCase();document.querySelectorAll('#tocNav a').forEach(function(a){a.style.display=!q||a.textContent.toLowerCase().includes(q)?'block':'none';});}
(function(){var z=document.getElementById('figZoom'),inner=z.querySelector('.zoom-inner'),cap=z.querySelector('.zoom-cap');function close(){z.classList.remove('show');inner.innerHTML='';document.body.style.overflow='';}document.querySelectorAll('.diagram-card .svg-wrap').forEach(function(w){w.addEventListener('click',function(){var svg=w.querySelector('svg');if(!svg)return;var clone=svg.cloneNode(true);var vb=(svg.getAttribute('viewBox')||'0 0 980 350').split(/\\s+/).map(Number);var scale=1.35, iw=Math.round((vb[2]||980)*scale), ih=Math.round((vb[3]||350)*scale);clone.setAttribute('width',iw);clone.setAttribute('height',ih);inner.innerHTML='';inner.appendChild(clone);cap.textContent=w.closest('.diagram-card').querySelector('figcaption').textContent.replace('点击图可放大','');z.classList.add('show');document.body.style.overflow='hidden';});});z.querySelector('.zoom-close').addEventListener('click',close);z.addEventListener('click',function(e){if(e.target===z)close();});document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});})();
</script>
</body>
</html>
""" % (CSS, sidebar, rendered)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w", encoding="utf-8").write(page)
    print("写入 %s（%d 字节）" % (os.path.relpath(OUT, ROOT), len(page.encode("utf-8"))))


if __name__ == "__main__":
    main()

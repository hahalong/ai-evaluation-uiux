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
    while i < len(lines):
        ln = lines[i]
        if ln.startswith("```"):
            lang = ln[3:].strip()
            j = i + 1
            buf = []
            while j < len(lines) and not lines[j].startswith("```"):
                buf.append(lines[j])
                j += 1
            label = "Mermaid 图示源码（点击展开）" if lang == "mermaid" else "代码块（点击展开）"
            out.append("<details><summary>%s</summary><pre>%s</pre></details>"
                       % (label, html.escape("\n".join(buf))))
            i = j + 1
            continue
        m = re.match(r"^(#{1,6})\s+(.*)$", ln)
        if m:
            lv = len(m.group(1))
            out.append("<h%d>%s</h%d>" % (lv, inline(m.group(2)), lv))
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
<main>
<nav class="doc-site-nav" aria-label="设计文档导航">
<a href="../design/documents.html">文档中心</a>
<a href="./">P01 基线 BL-1.0</a>
<a href="../p02-bl-1.1/">P02 基线 BL-1.1（参照样例）</a>
<a href="../aiev94-v1.4/">整体 UI/UX 原型</a>
</nav>
%s
</main>
</body>
</html>
""" % (CSS, render(md))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, "w", encoding="utf-8").write(page)
    print("写入 %s（%d 字节）" % (os.path.relpath(OUT, ROOT), len(page.encode("utf-8"))))


if __name__ == "__main__":
    main()

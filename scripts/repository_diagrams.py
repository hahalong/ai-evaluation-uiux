"""Directory-node diagrams, using the approved module paths and current design files."""
from html import escape
from pathlib import Path
import unicodedata


def node(path, role, entries=(), children=(), common=()):
    return {'path': path, 'role': role, 'entries': list(entries),
            'children': list(children), 'common': list(common)}


def branch(label, children=()):
    return (label, list(children))


def tree_lines(entries, prefix=''):
    lines = []
    for index, entry in enumerate(entries):
        label, children = entry if isinstance(entry, tuple) else (entry, [])
        last = index == len(entries) - 1
        lines.append(prefix + ('└── ' if last else '├── ') + label)
        lines.extend(tree_lines(children, prefix + ('    ' if last else '│   ')))
    return lines


def repositories(root, front, worker, modules):
    features = [Path(x['path']).name + '/' for x in front['features']]
    # Results is a secondary route; task strategies and requirements live below tasks.
    features.insert(features.index('scoring/'), 'results/')
    features[features.index('tasks/')] = branch('tasks/', [
        'requirements/', branch('strategies/', ['model/', 'agent/', 'application/'])])
    shared = list(dict.fromkeys(Path(x['path']).name + '/' for x in front['shared_components']
                              if x['path'].startswith('web/src/shared/')))
    domains = [Path(x['path']).name + '/' for x in modules]
    runtimes = [Path(x['path']).name for x in worker['runtime_components']]

    platform = {
        'name': 'ai-evaluation-platform', 'kind': '目标生产代码结构',
        'files': ['pyproject.toml', 'uv.lock'],
        'groups': [
            node('web/', '生产前端', ['package.json', 'pnpm-lock.yaml', 'Dockerfile'], [
                node('src/features/', '业务页面与专项组件', features),
                node('src/shared/', '公共交互与查询组件', shared),
                node('src/app/', '路由、布局、身份上下文与错误边界'),
                node('src/generated/', '从同源接口生成 TypeScript 类型'),
            ]),
            node('apps/', '进程启动与依赖装配', children=[
                node('api/', '用户 HTTP / SSE 入口'),
                node('control/', '编排、调度与完成事件消费者'),
                node('worker_gateway/', 'Worker 领取、续租与回传入口'),
                node('reference_api/', '独立身份下的参考材料访问'),
                node('workers/', '按计算角色装配工作进程', [
                    'importing/', 'execution/', 'browser/', 'scoring/', 'reporting/']),
            ]),
            node('packages/', '领域代码与共用运行包', children=[
                node('backend/', '16 个后端技术模块', [
                    branch('src/', [branch('eval_platform/', domains)])],
                    common=['domain/', 'application/', 'ports/', 'infrastructure/']),
                node('worker_runtime/', 'Worker 共用领取与恢复逻辑', runtimes),
                node('contracts/', '生成的 Python DTO 与合同校验'),
                node('mapping/', '纯解析与字段映射'),
            ]),
            node('plugins/', '受控插件实现', children=[
                node('engines/', '独立依赖、镜像与资格验证', [
                    'opencompass/', 'agentcompass/', 'ragas/']),
                node('adapters/', '对象接入协议适配', [
                    'api/', 'web/', 'sdk/', 'container/', 'executable/']),
                node('executors/', '模型、Agent 与应用执行策略'),
                node('tools/', '设备调用与实际测量采集'),
                node('scorers/', '规则与裁判评分实现'),
                node('simulators/', '仿真与环境交互'),
            ]),
            node('contracts/', '生产机器合同唯一源', children=[
                node('http/', 'HTTP 请求、响应与错误合同'),
                node('events/', '事件信封、分支与路由合同'),
                node('schemas/', '数据、状态及工作包 Schema'),
                node('plugins/', '执行与评分插件协议'),
                node('interfaces/', '模块 Port 与接口索引'),
            ]),
            node('tests/', '平台实现验证', children=[
                node('unit/', '领域与纯策略单元验证'),
                node('contracts/', '接口、DTO 与事件兼容性'),
                node('integration/', '数据库、消息与模块联调'),
                node('e2e/', '前后端完整业务流程'),
                node('security/', '权限、用途与网络隔离'),
                node('recovery/', '重放、取消与故障恢复'),
            ]),
            node('migrations/', '领域数据库迁移、回填与约束变更'),
            node('build/', '前端、API、Worker 与插件镜像构建'),
            node('deploy/', '开发部署', children=[node('local/', '单机开发环境编排')]),
            node('docs/', '工程决定', children=[node('decisions/', '技术裁定与迁移说明')]),
        ],
    }
    infra = {
        'name': 'ai-evaluation-infra', 'kind': '目标基础设施代码结构', 'files': [],
        'groups': [
            node('compose/', '引用平台制品并组装环境', [
                'infrastructure.yaml', 'platform.yaml', 'observability.yaml']),
            node('environments/', '环境差异与配置引用', children=[
                node('dev/', '开发环境'), node('test/', '集成与验收环境'),
                node('prod/', '生产环境'),
            ]),
            node('services/', '基础设施配置', children=[
                node('postgres/', '数据库实例、角色与连接配置'),
                node('rabbitmq/', '交换机、队列、重试与死信配置'),
                node('object-storage/', '对象存储与保留配置'),
                node('gateway/', '入口代理与受控出口配置'),
            ]),
            node('provisioning/', '供应主机、网络、身份与计算资源池'),
            node('monitoring/', '指标、日志、追踪、仪表盘与告警配置'),
            node('backup/', '持久数据与卷的备份作业'),
            node('recovery/', '恢复、演练及资源核查流程'),
            node('scripts/', '安装、升级、回滚与就绪操作'),
            node('tests/', '环境、网络、权限与恢复验证'),
            node('releases/', '固定镜像、合同、迁移和配置版本组合'),
            node('runbooks/', '运维交接、故障处理和资源复位手册'),
        ],
    }
    uiux = {
        'name': 'ai-evaluation-uiux', 'kind': '当前设计与原型主干目录',
        'files': ['README.md', 'AGENTS.md'],
        'groups': [
            node('docs/', '设计来源与开发规格', children=[
                node('development-baseline/', '需求对齐、合同与开发基线', [
                    'development.md', 'rules.md', 'review.md', 'contracts/', 'database/',
                    'tasks/', 'code-framework/', 'reviews/', 'frontend-architecture.json',
                    'worker-architecture.json']),
                node('engineering-baseline/', '环境搭建与工程规范', [
                    '技术栈基线与开发规范.md', '开发环境清单与搭建.md', 'templates/',
                    branch('development-environment/', ['compose.dev.yaml', 'prepare.py',
                           'postgres/', 'rabbitmq/'])]),
                node('interface-directory/', '统一接口索引与合同快照', [
                    'inventory.json', 'coverage.json', 'http-dto-index.json',
                    'plugin-contracts.schema.json']),
                node('architecture-terms/', '架构术语与实现例子', ['terms.json', 'readability.json']),
                node('document-refinement/', '文档阅读结构与验证记录', [
                    'reading-overrides.md', 'review.md', 'validation.json']),
            ]),
            node('dist/', '浏览器可读产物与交互原型', ['index.html', '*.js', '*.css'], [
                node('design/', '七份设计阅读页面', [
                    'documents.html', 'development.html', 'overview.html', 'index.html',
                    'tasks.html', 'review.html', 'engineering.html']),
                node('asset-workspace/', '资产工作区原型', [
                    'index.html', 'model.js', 'ui.js', 'catalog.js', 'case-workbench.js']),
                node('e03-prep/', '评测准备与执行原型', [
                    'README.md', 'contract.js', 'workbench.js', 'executor.js', 'scorer.js']),
            ]),
            node('scripts/', '文档生成与校验', [
                'render-*.py', 'validate-*.py', 'repository_diagrams.py',
                'refine-document-reading.py', 'document-reader.js', 'interface-filter.js']),
            node('tests/', '原型与文档验证', ['*.test.cjs'], [
                node('helpers/', '测试场景装配', ['prd-harness.cjs'])]),
            node('migration/', '原型流程迁移记录', ['flow-r1-manifest.json']),
            node('.github/', '文档站发布', children=[
                node('workflows/', 'GitHub Pages 工作流', ['pages.yml'])]),
        ],
    }
    # A diagram of this existing repository must not invent directories or files.
    def verify_actual(parent, current):
        path = parent / current['path']
        assert path.is_dir(), path
        def verify_entries(at, entries):
            for entry in entries:
                label, children = entry if isinstance(entry, tuple) else (entry, [])
                if '*' in label:assert list(at.glob(label)), (at, label)
                else:assert (at / label).exists(), at / label
                if children:verify_entries(at / label, children)
        verify_entries(path, current['entries'])
        for child in current['children']:verify_actual(path, child)
    for group in uiux['groups']:verify_actual(root, group)
    return [platform, infra, uiux]


def units(text):
    return sum(2 if unicodedata.east_asian_width(ch) in ('W', 'F') else 1 for ch in text)


def wrap(text, limit):
    out, line = [], ''
    for char in text:
        if units(line + char) > limit:
            out.append(line);line = ''
        line += char
    if line:out.append(line)
    return out


def card_layout(item, width):
    role = wrap(item['role'], int((width - 36) / 8.5))
    lines = tree_lines(item['entries'])
    common = tree_lines(item['common'])
    height = 63 + len(role) * 23
    if lines:height += 18 + len(lines) * 24
    if common:height += 44 + len(common) * 24
    return {'role': role, 'lines': lines, 'common': common, 'height': max(104, height)}


def render_repository(repo):
    """Root → top-level directories → separate subdirectory nodes; deeper paths stay in trees."""
    width = 1320
    root_height = 96 + len(repo['files']) * 24
    cursor = 98 + root_height + 44
    groups = []
    for group in repo['groups']:
        parent_width = 264 if group['children'] else 1230
        parent = card_layout(group, parent_width)
        rows, row_y = [], cursor + 42
        for index in range(0, len(group['children']), 2):
            cards = []
            for col, child in enumerate(group['children'][index:index + 2]):
                layout = card_layout(child, 442)
                cards.append((370 + col * 478, row_y, child, layout))
            row_height = max(x[3]['height'] for x in cards)
            rows.append(cards);row_y += row_height + 48
        height = max(parent['height'] + 32, row_y - cursor if rows else parent['height'])
        groups.append((cursor, group, parent, rows, height));cursor += height + 34
    height = cursor + 22
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" class="repo-directory-tree" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-label="{escape(repo["name"])}：仓库、目录和子目录节点图">',
           f'<title>{escape(repo["name"])}代码结构图</title>',
           '<desc>连线表示目录包含关系；蓝色为一级目录，白色为独立子目录，节点内用等宽目录树展开更深层内容。</desc>',
           f'<rect width="{width}" height="{height}" fill="#fff"/>']
    def text(x, y, value, size=18, color='#243f54', weight='400', mono=False):
        font = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' if mono else 'PingFang SC,Microsoft YaHei,Arial,sans-serif'
        out.append(f'<text x="{x}" y="{y}" font-family="{font}" font-size="{size}" font-weight="{weight}" fill="{color}" xml:space="preserve">{escape(value)}</text>')
    def rect(x, y, w, h, fill, stroke='#c4d4df'):
        out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}"/>')
    def line(d, kind='subdirectory'):
        out.append(f'<path class="repo-edge" data-edge-kind="{kind}" d="{d}" fill="none" stroke="#648298" stroke-width="2"/>')
    def card(x, y, w, item, layout, path, level):
        out.append(f'<g class="repo-node" data-repo-path="{escape(path)}" data-repo-level="{level}">')
        rect(x, y, w, layout['height'], '#edf4fa' if level == 1 else '#ffffff')
        title_size = min(20, (w - 34) / max(1, units(item['path'])) / .61)
        text(x + 17, y + 30, item['path'], title_size, '#173d60', '600', True)
        ty = y + 58
        for role in layout['role']:text(x + 17, ty, role, 17, '#536d80');ty += 23
        if layout['lines']:
            out.append(f'<path d="M{x+17},{ty-9} H{x+w-17}" stroke="#e0e8ee"/>');ty += 9
            for value in layout['lines']:text(x + 17, ty, value, 18, mono=True);ty += 24
        if layout['common']:
            text(x + 17, ty + 15, '以上每个领域模块采用相同分层：', 16, '#536d80');ty += 44
            for value in layout['common']:text(x + 17, ty, value, 18, mono=True);ty += 24
        out.append('</g>')
    text(50, 38, repo['name'], 25, '#173d60', '600')
    text(50, 68, repo['kind'] + ' · 目录节点之间的连线表示包含关系', 17, '#536d80')
    rect(50, 98, 1230, root_height, '#eaf5ef', '#b8d7c7')
    text(70, 132, repo['name'] + '/', 22, '#205b49', '600', True)
    text(70, 160, '仓库根目录', 17, '#536d80')
    for index, value in enumerate(tree_lines(repo['files'])):text(70, 188 + index * 24, value, mono=True)
    # Root and group spines are outside cards so the hierarchy never crosses the text.
    last_y = groups[-1][0] + 45
    line(f'M50,142 H26 V{last_y}', 'root')
    for y, group, parent, rows, _ in groups:
        line(f'M26,{y+45} H50', 'root')
        if rows:
            parent_mid = y + 50
            line(f'M314,{parent_mid} H340')
            line(f'M340,{min(parent_mid, rows[0][0][1]-18)} V{max(parent_mid, rows[-1][0][1]-18)}')
            for row in rows:
                lane = row[0][1] - 18
                line(f'M340,{lane} H{row[-1][0]+221}')
                for x, cy, child, layout in row:
                    line(f'M{x+221},{lane} V{cy}')
                    card(x, cy, 442, child, layout, group['path'] + child['path'], 2)
            card(50, y, 264, group, parent, group['path'], 1)
        else:
            card(50, y, 1230, group, parent, group['path'], 1)
    out.append('</svg>')
    return ''.join(out)


def markdown_repository(repo, index):
    """Keep the readable source diagram in sync with the browser diagram nodes."""
    label = lambda item: '<br/>'.join([item['path'], item['role']] + tree_lines(item['entries']) +
                                    (['各领域共用：'] + tree_lines(item['common']) if item['common'] else []))
    root_label = '<br/>'.join([repo['name'] + '/'] + tree_lines(repo['files']))
    lines = ['## ' + repo['name'], '', '```mermaid', 'flowchart LR',
             f'  r{index}["{escape(root_label)}"]'.replace('&lt;br/&gt;', '<br/>')]
    for j, group in enumerate(repo['groups']):
        lines.append(f'  r{index} --> g{index}_{j}["{escape(label(group))}"]'.replace('&lt;br/&gt;', '<br/>'))
        for k, child in enumerate(group['children']):
            lines.append(f'  g{index}_{j} --> c{index}_{j}_{k}["{escape(label(child))}"]'.replace('&lt;br/&gt;', '<br/>'))
    lines.append('```')
    return '\n'.join(lines)

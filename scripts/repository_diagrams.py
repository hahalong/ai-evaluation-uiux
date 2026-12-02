"""Annotated code trees from the approved module paths and current design files."""
from html import escape
from pathlib import Path
import unicodedata


def node(path, role, entries=(), children=(), common=()):
    return {'path': path, 'role': role, 'entries': list(entries),
            'children': list(children), 'common': list(common)}


def branch(label, children=()):
    return (label, list(children))


def repositories(root, front, worker, modules, architecture):
    features = [Path(x['path']).name + '/' for x in front['features']]
    # Results is a secondary route; task strategies and requirements live below tasks.
    features.insert(features.index('scoring/'), 'results/')
    features[features.index('tasks/')] = branch('tasks/', [
        'requirements/', branch('strategies/', ['model/', 'agent/', 'application/'])])
    shared = list(dict.fromkeys(Path(x['path']).name + '/' for x in front['shared_components']
                              if x['path'].startswith('web/src/shared/')))
    domains = [Path(x['path']).name + '/' for x in modules
               if x['path'].startswith('packages/backend/')]
    platform_modules = [Path(x['path']).name + '/' for x in modules
                        if x['path'].startswith('platform-infra:platform_infra/')]
    runtimes = [Path(x['path']).name for x in worker['runtime_components']]

    platform = {
        'name': 'ai-evaluation-platform', 'key': 'platform', 'prefix': '', 'kind': '目标生产应用代码结构',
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
            node('packages/', '业务、合同与纯映射包；基础运行包从独立仓库安装', children=[
                node('backend/', f'{len(domains)} 个业务与控制模块', [
                    'pyproject.toml', branch('src/', [branch('eval_platform/', domains)])],
                    common=['domain/', 'application/', 'ports/', 'infrastructure/']),
                node('contracts/', '生成类型与合同校验；发布 eval-contracts', [
                    'pyproject.toml', branch('src/', ['eval_contracts/'])]),
                node('mapping/', '纯解析与字段映射；发布 eval-mapping', [
                    'pyproject.toml', branch('src/', ['eval_mapping/'])]),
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
    platform['annotations'] = {
        x['path']: x['name'] for key in
        ['features', 'secondary_views', 'domain_components', 'shared_components']
        for x in front[key]
    }
    platform['annotations'].update({x['path']: x['module'] for x in modules
                                    if x['path'].startswith('packages/backend/')})
    library = {
        'name': 'ai-evaluation-platform-infra', 'key': 'platform-infra', 'prefix': 'platform-infra:',
        'kind': '目标基础运行库；两个包同仓维护、分别构建和安装',
        'files': ['pyproject.toml', 'uv.lock', 'compatibility.json', 'CHANGELOG.md', 'README.md'],
        'groups': [
            node('platform_infra/', '服务端基础设施；发布 eval-platform-infra', [
                'pyproject.toml', branch('src/', [branch('eval_platform_infra/', [
                    *platform_modules, branch('messaging/', ['rabbitmq.py', 'webhook_http.py'])])])],
                common=['domain/', 'application/', 'ports/', 'infrastructure/']),
            node('worker_runtime/', 'Worker 通用运行库；发布 eval-worker-runtime', [
                'pyproject.toml', branch('src/', [branch('eval_worker_runtime/', runtimes)])]),
            node('tests/', '两个包分别测试，并验证跨仓库合同', [
                'unit/', 'contracts/', 'integration/', 'security/', 'recovery/']),
            node('scripts/', '包依赖与最小安装检查', [
                'check_boundaries.py', 'check_worker_install.py']),
            node('.github/', '代码与制品流水线', children=[
                node('workflows/', '双包验证与发布', ['ci.yml', 'release.yml'])]),
        ],
        'annotations': {x['path'].removeprefix('platform-infra:'): x['module'] for x in modules
                        if x['path'].startswith('platform-infra:')},
        'layer_marks': {},
        'note': ('platform_infra/ 与 worker_runtime/ 放在同一个独立仓库；根 uv.lock 锁定仓库开发环境，'
                 '两个子目录各有 pyproject.toml，分别产出 wheel。平台服务和 Worker 角色入口仍在 '
                 'ai-evaluation-platform，按固定版本安装所需包。版本与发布规则见工程规范 §4.2—4.5。'),
    }
    library['annotations'].update({
        'worker_runtime/src/eval_worker_runtime/' + name: role for name, role in [
            ('work_loop.py', '领取、退避、并发与进程生命周期'),
            ('gateway_client.py', 'HTTP 合同、授权与请求重试'),
            ('heartbeat.py', '续租、控制指令与授权轮换'),
            ('plugin_loader.py', '按固定版本及能力装配插件'),
            ('artifacts.py', '产物校验、上传与断点补交'),
            ('executor_lifecycle.py', '执行、取消、清理与副作用核查'),
            ('recovery.py', '检查点、迟到事实与恢复'),
        ]
    })
    # Mark direct L5 implementations, not every module that collaborates with L5.
    platform['layer_marks'] = {}
    for component in architecture['components']:
        if component['layer'] != 'L5':
            continue
        for implementation in component['implementations']:
            path = implementation['path']
            if path.startswith('infra:'):
                continue
            module = next((m for m in modules if path == m['path'] or
                           path.startswith(m['path'] + '/')), None)
            if module:
                path = module['path']
            label = ('含基础设施层' if module and module['layer'] != '平台基础设施'
                     else '基础设施层')
            repo = library if path.startswith('platform-infra:') else platform
            repo['layer_marks'][path.removeprefix('platform-infra:')] = f'【{label} {component["id"]}】'
    # The shared runtime implements A24's Worker hosting mechanisms; plugins
    # retain their execution/scoring responsibilities in the other layers.
    library['layer_marks']['worker_runtime'] = '【基础设施层 A24】'
    library['layer_marks']['platform_infra'] = '【基础设施层 A21–A23】'
    library['annotations']['platform_infra/src/eval_platform_infra/messaging'] = '消息传输适配；不读写 Outbox/Inbox'
    library['annotations']['platform_infra/src/eval_platform_infra/messaging/rabbitmq.py'] = '连接、发布确认与投递；幂等由调用模块处理'
    library['annotations']['platform_infra/src/eval_platform_infra/messaging/webhook_http.py'] = 'HTTP 发送与响应；结果未知由 integration 核查'
    platform['annotations']['packages/backend/src/eval_platform/integration'] += '；回归策略属核心层'
    platform['note'] = ('16 个后端责任模块分为 backend 下的 13 个业务与控制模块，以及 platform_infra 下的 '
                        'policy、dispatch、operations；后者与 worker_runtime 共同位于下方基础运行库仓库。'
                        'messaging 是消息与集成模块使用的传输适配代码，不新增数据写入模块。'
                        '【基础设施层】按总体架构 §2.2 的 L5 标注。Worker 标记指进程承载与通用运行机制，'
                        '具体执行和评分算法仍归所属业务层；各模块的 infrastructure/ 另标为【模块内适配层】。')
    infra = {
        'name': 'ai-evaluation-infra', 'key': 'infra', 'prefix': 'infra:', 'kind': '目标环境部署与运维结构', 'files': [],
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
        'name': 'ai-evaluation-uiux', 'key': 'uiux', 'prefix': 'uiux:', 'kind': '当前设计与原型主干目录',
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
    return [platform, library, infra, uiux]


def units(text):
    return sum(2 if unicodedata.east_asian_width(ch) in ('W', 'F') else 1 for ch in text)


def repository_lines(repo):
    """Expand shared path prefixes once, with the same annotated rows in HTML and Markdown."""
    root = {'name': repo['name'] + '/', 'path': '', 'role': repo['kind'], 'children': {}}

    def insert(parent, path, role=''):
        parts = path.strip('/').split('/')
        for index, part in enumerate(parts):
            name = part + ('/' if index < len(parts) - 1 or path.endswith('/') else '')
            child_path = parent['path'] + name
            parent = parent['children'].setdefault(name, {
                'name': name, 'path': child_path, 'role': '', 'children': {}})
        if role:
            parent['role'] = role
        return parent

    def entries(parent, values):
        for value in values:
            label, children = value if isinstance(value, tuple) else (value, [])
            entries(insert(parent, label), children)

    def add(parent, item):
        current = insert(parent, item['path'], item['role'])
        entries(current, item['entries'])
        for child in item['children']:
            add(current, child)
        if item['common']:
            # Show the shared four-layer pattern once under a real domain module.
            domain = current
            directories = [x for x in domain['children'].values() if x['name'].endswith('/')]
            while len(directories) == 1:
                domain = directories[0]
                directories = [x for x in domain['children'].values() if x['name'].endswith('/')]
            example = directories[0]
            entries(example, item['common'])
            example['example'] = True
            current['role'] = item['role'] + f'；模块四层目录在下方 {example["name"]} 展开'

    for group in repo['groups']:
        add(root, group)
    entries(root, repo['files'])
    annotations = repo.get('annotations', {})
    layers = {'domain/': '领域模型与规则', 'application/': '用例与流程',
              'ports/': '依赖接口', 'infrastructure/': '【模块内适配层】存储、消息与 HTTP 实现'}
    lines = []

    def visit(current, prefix='', connector='', level=0):
        role = current['role'] or annotations.get(current['path'].rstrip('/'), '')
        mark = repo.get('layer_marks', {}).get(current['path'].rstrip('/'))
        if mark:
            role = mark + role
        if current.get('example'):
            role += '（四层子目录在此展开）'
            for child in current['children'].values():
                child['role'] = layers.get(child['name'], '')
        lines.append({'tree': prefix + connector + current['name'], 'role': role,
                      'path': current['path'], 'level': level})
        children = sorted(current['children'].values(), key=lambda x: not x['name'].endswith('/'))
        child_prefix = prefix + ('    ' if connector == '└── ' else '│   ') if level else ''
        for index, child in enumerate(children):
            visit(child, child_prefix, '└── ' if index == len(children) - 1 else '├── ', level + 1)

    visit(root)
    return lines


def repository_text(repo):
    lines = repository_lines(repo)
    columns = max(units(line['tree']) for line in lines) + 3
    return '\n'.join(line['tree'] + (' ' * (columns - units(line['tree'])) + '# ' + line['role']
                                   if line['role'] else '') for line in lines)


def render_repository(repo):
    note = '<p>' + escape(repo['note']) + '</p>' if repo.get('note') else ''
    colors = [('【基础设施层 ', 'repo-layer-infrastructure', '蓝色：基础设施层'),
              ('【含基础设施层 ', 'repo-layer-shared', '橙色：跨层模块'),
              ('【模块内适配层】', 'repo-layer-adapter', '紫色：模块内适配层')]
    lines = []
    for line in repository_text(repo).splitlines():
        content = escape(line)
        for marker, css_class, _ in colors:
            if '# ' + marker in line:
                content = f'<span class="{css_class}">{content}</span>'
                break
        lines.append(content)
    legend = ('<p class="repo-layer-legend">' + ' · '.join(
        f'<span class="{css_class}">{label}</span>' for _, css_class, label in colors) + '</p>'
        if repo.get('layer_marks') else '')
    return note + legend + '<pre class="repo-code-tree"><code>' + '\n'.join(lines) + '</code></pre>'


def markdown_repository(repo, index):
    note = [repo['note'], ''] if repo.get('note') else []
    return '\n'.join(['## ' + repo['name'], '', *note, '```text', repository_text(repo), '```'])

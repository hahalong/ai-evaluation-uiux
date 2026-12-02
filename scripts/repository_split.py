"""Restore only repository locations and delivery metadata before legacy review checks."""
import hashlib
import json


MOVES = {
    'packages/platform_infra': 'platform-infra:platform_infra',
    'packages/worker_runtime': 'platform-infra:worker_runtime/src/eval_worker_runtime',
}
ALLOWED_TASK_FIELDS = {'files', 'target_repositories', 'repository_deliverables', 'engineering_html'}


def restore_locations(value):
    if isinstance(value, dict):
        return {key: restore_locations(item) for key, item in value.items()}
    if isinstance(value, list):
        return [restore_locations(item) for item in value]
    if isinstance(value, str):
        value = value.replace('四仓库交付匹配合同/config/migration/digest',
                              '三仓库交付匹配合同/config/migration/digest')
        value = value.replace('跨仓库（无前缀路径位于 ai-evaluation-platform）：', 'ai-evaluation-platform: ')
        for before, after in MOVES.items():
            value = value.replace(after, before)
    return value


def restore_split(root, path):
    current = (root / path).read_bytes()
    record = root / 'docs/development-baseline/repository-split-revision.json'
    if not record.exists():
        return current
    revision = json.loads(record.read_text())
    assert revision['path_moves'] == MOVES
    assert revision['new_review_rounds'] == 0
    if path not in revision['files']:
        return current
    change = revision['files'][path]
    assert hashlib.sha256(current).hexdigest() == change['revised_source_sha256'], path
    restored = restore_locations(json.loads(current))
    for edit in change['metadata_changes']:
        if path.endswith('/worker-architecture.json'):
            assert edit['field'] == 'repositories' and 'task' not in edit
            parent = restored
        else:
            assert path.endswith('/tasks/tasks.json')
            assert edit['field'] in ALLOWED_TASK_FIELDS
            parent = next(task for task in restored if task['id'] == edit['task'])
        field = edit['field']
        assert parent[field] == edit['after'], (path, field)
        if edit['before_present']:
            parent[field] = edit['before']
        else:
            del parent[field]
    original = (json.dumps(restored, ensure_ascii=False, indent=2) + '\n').encode()
    assert hashlib.sha256(original).hexdigest() == change['base_source_sha256'], (
        'change outside repository paths and delivery metadata', path)
    return original

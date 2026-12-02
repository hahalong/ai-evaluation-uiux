"""Verify the narrow, user-authorized package revision against the original review."""
import hashlib
import json
from repository_split import restore_split


def verify_revision(root, path, reviewed_sha):
    baseline = root / 'docs/development-baseline'
    revision = json.loads((baseline / 'code-organization-revision.json').read_text())
    split_record = baseline / 'repository-split-revision.json'
    layout = (json.loads(split_record.read_text())['layout_before'] if split_record.exists()
              else json.loads((baseline / 'code-framework/package-layout.json').read_text()))
    changes = revision['files']
    assert path in changes, path
    assert set(changes) == {
        'docs/development-baseline/architecture-mapping.json',
        'docs/development-baseline/worker-architecture.json',
        'docs/development-baseline/tasks/tasks.json',
    }
    current = restore_split(root, path)
    assert changes[path]['reviewed_source_sha256'] == reviewed_sha
    assert hashlib.sha256(current).hexdigest() == changes[path]['revised_source_sha256'], path
    expected_moves = {
        f'packages/backend/src/eval_platform/{name}':
        f'packages/platform_infra/src/eval_platform_infra/{name}'
        for name in ['policy', 'dispatch', 'operations']
    }
    assert layout['module_path_moves'] == expected_moves
    data = json.loads(current)
    if path.endswith('/architecture-mapping.json'):
        component = next(c for c in data['components'] if c['id'] == 'A22')
        support = layout['support_implementation']
        assert support['path'] == 'packages/platform_infra/src/eval_platform_infra/messaging'
        assert support['module'] == '消息与集成' and support['direct_database_write'] is False
        assert component['implementations'].count(support) == 1
        component['implementations'].remove(support)
    elif path.endswith('/worker-architecture.json'):
        tree = data['repositories'][0]['tree']
        first = 'packages/backend/src/eval_platform/{13个业务与控制模块}/{domain,application,ports,infrastructure}'
        second = 'packages/platform_infra/{pyproject.toml,src/eval_platform_infra/{policy,dispatch,operations,messaging}}'
        index = tree.index(first)
        assert tree[index:index + 2] == [first, second]
        tree[index:index + 2] = ['packages/backend/src/eval_platform/{16模块}/{domain,application,ports,infrastructure}']
    elif path.endswith('/tasks/tasks.json'):
        assert set(revision['task_delivery_paths']) == {'WP-02', 'WP-23'}
        tasks = {task['id']: task for task in data}
        for identifier, change in revision['task_delivery_paths'].items():
            assert tasks[identifier]['files'] == change['after']
            tasks[identifier]['files'] = change['before']

    def original(value):
        if isinstance(value, dict):
            return {key: original(item) for key, item in value.items()}
        if isinstance(value, list):
            return [original(item) for item in value]
        if isinstance(value, str):
            for old, new in expected_moves.items():
                value = value.replace(new, old)
        return value

    restored = json.dumps(original(data), ensure_ascii=False, indent=2) + '\n'
    assert hashlib.sha256(restored.encode()).hexdigest() == reviewed_sha, (
        'change beyond approved package placement and stateless adapter description', path)

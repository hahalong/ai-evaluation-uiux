uv sync --locked
uv run --locked ruff check packages apps tests
uv run --locked ruff format --check packages apps tests
uv run --locked mypy
uv run --locked pytest tests/unit tests/contracts
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend run lint
pnpm --dir frontend exec prettier --check src
pnpm --dir frontend run build
pnpm --dir frontend run test

# Agent workflows

`AGENTS.md` is the shared authority for all coding agents. Provider files are
adapters: Codex uses `.codex/`, Claude Code uses `.claude/`, and neither may
define a competing ownership model.

For player-facing work, map the affected screens and game data to the
[game UI design standard](game-design-standard.md) before splitting tasks.
Include its [review checklist](game-design-standard.md#review-checklist) in
the handoff between implementation and acceptance.

## Standing roles

| Role | Responsibility | Mutation |
| --- | --- | --- |
| repo-scout | map ownership, state, instructions, tests, and execution paths | read-only |
| frontend-ui | Depot catalogue UI, responsive behavior, accessibility | scoped source |
| persistence-data | Depot API/Postgres, imports/exports, migrations, fixtures | scoped source |
| compose-runtime | Dockerfiles, Compose, health, test/browser runtime | runtime files |
| browser-acceptance | DevTools navigation, DOM, styles, console, network, screenshots, interactions | read-only initially |
| test-verifier | Compose unit/type/build/Playwright execution and classification | read-only |
| integration-reviewer | gitlinks, boundaries, Compose, security and architecture | read-only |
| docs-maintainer | README, operator and agent workflow documentation | docs |
| test-architect | granular test map, coverage gaps, regression contracts, failure classification, acceptance review | read-only Terra |
| recovery-adviser | migration, backup/recovery, state preservation, deployment safety | read-only Terra |
| rules-archaeologist | bounded Wahapedia grammar and restriction archaeology | read-only Terra |

The lead is scheduler and integrator. A typical DAG is scout -> shared
contract -> provider/runtime adapters -> acceptance and regression -> final
integration review. Dispatch independent READY nodes continuously; a blocked
node does not stop unrelated work. Keep the parent checkout on `main`. The
lead assigns disjoint files to mutating workers and coordinates staging and
commits. Follow the branch rules in [AGENTS.md](../AGENTS.md) for any work
outside `main`. Workers return changed files, exact commands, evidence,
classification, and bounded handoffs. Repository-owned failures enter a repair
wave: capture, classify, create a READY repair task, assign the owner, rerun
the focused check, reintegrate, and repeat final acceptance.

Only the compose-runtime owner restarts or destructively resets the canonical
parent Compose environment during acceptance. Browser workers use disposable
browser containers and unique fixture IDs.

Every substantial run keeps `test-architect` alive; keep `recovery-adviser`
alive through migrations and deployment and use `rules-archaeologist` for
bounded domain archaeology. Terra roles are strictly read-only and may not
mutate repository, Git, Docker, database, or runtime state.

## Canonical commands

On the shared host, use `/mypool/code/warhammer` and follow the
[shared live operation guide](../README.md#shared-live-operation) to prepare
each operator's access. Preserve the `depot` and `warhammer` project names and
their named volumes when deploying.

```bash
cd /mypool/code/warhammer
umask 0002
git status --short
git submodule status
./tools/live-depot.sh config --quiet
./tools/live-depot.sh ps --all
# Select the command for the release scope.
./tools/live-depot.sh up -d --build --wait
./tools/live-depot.sh up -d --build --no-deps --wait web
./tools/live-munda.sh status
./tools/live-munda.sh deploy
```

Use the integrated commands below in a development environment with its own
ports and state.

```bash
# Parent integrated topology
docker compose up -d
docker compose run --rm --no-deps -T chrome-devtools-mcp

# Integrated parent topology: Depot checks
docker compose up -d --build
docker compose --profile test run --rm depot-test pnpm test
docker compose --profile test run --rm depot-test pnpm typecheck
docker compose --profile test run --rm depot-test pnpm build
docker compose --profile test run --rm depot-test pnpm --filter @depot/web test:e2e

# Disposable, loopback-only Depot E2E topology and identities
cp .env.e2e.example .env.e2e  # set disposable values; never commit .env.e2e
./scripts/e2e.sh
./scripts/purge-e2e.sh       # dry-run (default)
./scripts/purge-e2e.sh --apply

# One-time cleanup of legacy generated Depot documents (dry-run by default).
# Make and retain a PostgreSQL dump before the explicit apply; users are never
# deleted and rows without all selector evidence are retained.
./scripts/cleanup-legacy-depot-fixtures.sh
./scripts/backup-postgres.sh
./scripts/cleanup-legacy-depot-fixtures.sh --apply \
  --backup-evidence runtime/backups/postgres/depot-postgres-<timestamp>.dump

# The E2E Compose project uses reserved UUID
# 00000000-0000-0000-0000-000000000002, bootstraps that users row, and keeps
# its database in project-specific depot-e2e-db-data. Purge retains the row
# and fails closed if the row or post-purge counts are wrong.

```

Browser agents use service DNS for integrated checks and published front doors
for final acceptance. Inspect launcher, Depot, and Munda at desktop, 390x844,
and 360px-wide views; verify catalogue search/filter/sort/state/navigation,
focus, overflow, console, and failed requests. Chrome DevTools MCP is the
primary interactive path; Playwright is deterministic regression coverage.

Failure classes are: PRODUCT REGRESSION, STALE TEST CONTRACT, TEST HARNESS
DEFECT, MCP INTEGRATION DEFECT, COMPOSE TOPOLOGY DEFECT, AUTH/SESSION SETUP,
SCHEMA/FIXTURE MISMATCH, EXTERNAL ENVIRONMENT, UNKNOWN. Missing host tooling
is not an external blocker.

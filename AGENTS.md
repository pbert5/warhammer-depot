# Project guidance

## Main branch, commits and recovery

- Keep the parent checkout on `main` and commit work directly to `main`. Create or switch branches, detach the checkout, or set up an alternate worktree for edits only when the user explicitly requests it. Use `git log`, `git show` and `git diff` to inspect other branches from `main`.
- If work starts in this checkout on another branch, check for existing changes and preserve them before returning to `main`. This branch rule applies to the parent repository. Submodules follow the parent’s recorded commits.
- Commit small, coherent changes as you work. Always commit unfinished work as a clearly labeled checkpoint before pausing, handing off, switching tasks or stopping, even if tests fail. Record what remains and follow the secret exclusions below.
- Push each checkpoint promptly to the appropriate remote and verify the remote commit ID. Preserve a separate backup ref before rewriting history or removing a worktree. Never discard uncommitted changes or overwrite concurrent work.
- If a push is blocked, retain the worktree and commits, create and verify a local Git bundle outside the worktree, and report the backup location and pending push. Retry when access returns.

## Repository boundaries

- `vendor/depot` is the upstream Depot repository as a Git submodule. Keep it clean and do not casually advance its gitlink.
- The parent repository owns Docker, Compose, networking, scripts, and integration glue; do not fork or casually modify upstream Depot.
- `data/lists` is an independently versioned private submodule for Ash's durable/exportable rosters and collections. Do not invent army data.
- At the start of substantial work, inspect/fetch the parent and both submodules. Treat submodules as independent repositories.
- Use Luna sub-agents first when delegation is requested. A lead can delegate edits on `main` by assigning disjoint files and coordinating staging and commits.
- Never commit credentials, tokens, private keys, or `.env.local`.
- Do not broaden network exposure without explicit intent; avoid wildcard host bindings.

## Shared checkout and live deployment

- Deploy by default. Make working changes visible on the affected live sites as soon as they are ready, without asking for routine deployment approval. Hold a release only if the user asks or there is a concrete risk of serious breakage or data loss. Explain the risk, work on a safe fix and resume deployment when safe.
- Coordinate shared releases. Commit and pin the intended changes before deployment. Preserve unrelated files and stop on dirty, missing or divergent evidence. Do not bypass the guard or overwrite another release.
- Verify service health and the changed behavior through the live site. Report what is active and flag anything still pending.
- Open `apps/warhammer` in Nix Arbor or `/mypool/code/arbor-warhammer` directly. The historical `/mypool/code/warhammer` is a compatibility symlink. `/mypool/code/depot` resolves to its `vendor/depot` submodule. Work from the parent checkout for deployment and integration.
- Run as the operator's own account. On this host, `home-share` grants shared checkout access and `docker` grants Compose access. Use `umask 0002` for shared source and Git operations. Keep shared directories setgid and group-writable, and keep credentials accessible only to authorized operators. Use the account's own Git remote credentials and add only the needed checkout paths to its Git trust list.
- Run `./tools/arbor-app status` and `./tools/arbor-app build depot` or `./tools/arbor-app deploy munda` from this checkout. Replace the target with `warhammer` for both. No Arbor checkout, system switch or sudo is needed. Check the build and health of each service. See README for recovery.
- Use `./tools/live-depot.sh` for the live `depot` project and `./tools/live-munda.sh` for the launcher and Munda in `warhammer`. Preserve the existing project names, volumes and network bindings. Keep live inputs in the shared checkout or its ignored runtime directories. The integrated `./tools/up.sh` is for development and uses overlapping host ports.
- Follow the [shared live operation guide](README.md#shared-live-operation) for account setup, deployment and verification.

## Game UI and reference design

Read and apply the [game UI design standard](docs/game-design-standard.md) when
planning, implementing or reviewing player-facing features and reference data
for any game system. Use its [review checklist](docs/game-design-standard.md#review-checklist)
to check the affected views and identify remaining gaps.

## Shared agent and Compose contract

- Sub-agent delegation is the default for substantial work. The lead schedules an explicit dependency DAG, dispatches READY work continuously, and coordinates verification and commits on `main`.
- Blockers do not halt unrelated READY work. Prefer a bounded repair or review worker before the lead takes over. Keep checkpoints pushed frequently and preserve existing work in other checkouts.
- Before each Docker work session, purge unused containers, networks, volumes and images. Remove stopped disposable Warhammer containers first, then prune unused networks to free address pools, unused anonymous and disposable test volumes, and unused build images. Preserve running services, durable data, recovery images and other projects on this shared host. Tear down disposable Compose projects after acceptance.
- `docker compose` is the development, runtime, build, test, and acceptance authority. Do not require host Node, pnpm, browsers, PostgreSQL clients, local servers, or DevTools installations.
- Browser-visible work uses the disposable Compose-hosted Chrome DevTools MCP. Bring up the relevant deployed topology, inspect DOM/styles/console/network and interactions at desktop and narrow widths, run deterministic tests through Compose, then perform final front-door acceptance.
- The browser service uses stdio MCP and container-local CDP only; never publish port 9222 or attach to a personal browser. Do not put secrets in screenshots or logs.
- Use `gpt-5.6-luna` as the Codex repository-agent default: low for scouts/docs/mechanical checks and medium for implementation, acceptance, integration, and debugging. Every substantial implementation run also keeps a persistent read-only Terra `test-architect`; migration/deployment work keeps a separate read-only Terra `recovery-adviser`; complex rules archaeology may use the bounded read-only Terra `rules-archaeologist`. Terra never mutates repository, Git, runtime, Docker, or database state; Luna remains the mutation authority.

See [docs/agent-workflows.md](docs/agent-workflows.md) for role contracts, dependency examples, repair loop, and canonical commands.

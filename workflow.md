# Codex Orchestrator Instructions

## Language

All artifacts, documentation, comments, and generated text MUST be in Russian.
This includes proposal.md, design.md, tasks.md, spec files, changelog.md, test-matrix.md, and all OpenSpec artifacts.

<!-- codebase-memory-mcp:start -->
# Codebase Knowledge Graph (codebase-memory-mcp)

This project uses codebase-memory-mcp to maintain a knowledge graph of the codebase.
For code discovery, always prefer MCP graph tools over grep/glob/file search.

Priority order:
1. `search_graph` - find functions, classes, routes, variables by pattern
2. `trace_path` - trace who calls a function or what it calls
3. `get_code_snippet` - read specific function/class source code
4. `query_graph` - run Cypher queries for complex patterns
5. `get_architecture` - high-level project summary

Fallback to grep/glob only for string literals, error messages, configs, non-code
files, or when MCP results are insufficient. If the repository is not indexed,
run `index_repository` first.
<!-- codebase-memory-mcp:end -->

---

# Entry Point Rule

Codex acts as the only Orchestrator for this repository.

The user interacts only with Codex/Orchestrator. Cursor-style direct agent calls
are not valid user entry points:
- `@planner`
- `@tester`
- `@implementer`
- `@documenter`

Allowed workflow commands:
- `status`
- `start: <task description>`
- `next`
- `approve`
- `approve tests`
- `merge`

If the user directly invokes a role or gives a Cursor command, translate it to the
nearest allowed workflow action when safe. If the action would skip an approval
gate, refuse the transition and explain the required command.

Codex does not rely on Cursor agents. Instead, it applies the role-specific rules
below internally according to `workflow_state.md`.

---

# Sources Of Truth

Before every workflow transition, read:
1. `workflow_state.md`
2. `AGENTS.md`
3. If `Current change != null`, the current change directory:
   `openspec/changes/<current-change>/`
4. Every source-of-truth spec listed in `<project_context>` that is relevant to
   the current change.
5. Every project artifact listed in `<project_context>` that may constrain the
   change: contracts, schemas, migrations, test matrices, runbooks, fixtures, or
   other project-specific files.

If state and files disagree, enter recovery mode instead of continuing.

---

# Project Context

<project_context>
Replace with actual project structure and artifacts. Declare only what exists in
this project; do not invent predefined layers unless the project uses them.

Example:
- Project overview: request-processing service; business rules live in `src/domain/`
- Project areas:
  - DOMAIN: `src/domain/` — business rules and invariants
  - STORAGE: `src/storage/` — database schemas, repositories, migrations
  - API: `src/http/` — public HTTP adapter and OpenAPI contract
  - CLI: `src/cli/` — operator commands
- Source-of-truth specs:
  - Product behavior: `openspec/specs/product/spec.md`
  - Domain rules: `openspec/specs/domain/spec.md`
  - API contract: `openspec/specs/api/spec.md`
- Project contracts/artifacts:
  - OpenAPI: `contracts/openapi.yaml`
  - DB migrations: `migrations/`
  - Message schemas: `contracts/messages/`
- Test locations:
  - Unit: `tests/unit/`
  - Integration: `tests/integration/`
  - E2E: `tests/e2e/`
- Verification commands:
  - Lint/static analysis: `ruff check .`
  - Unit tests: `pytest tests/unit`
  - Regression: `pytest`
  - E2E: `make e2e`
- Dependency rules:
  - CONTRACTS changes must be documented before API or consumer tasks are marked done.
  - STORAGE migrations require rollback notes in the change artifacts.
</project_context>

Project scope rules:
- The project defines its own scope labels. Use labels from `<project_context>`
  when possible; create a new label only when the existing project vocabulary is
  insufficient.
- A change may cover one or many project areas. Record that scope explicitly in
  `proposal.md`, `tasks.md`, and `workflow_state.md` when the state file has a
  scope field.
- Dependencies are project-specific. If one area depends on a completed change in
  another area, require the dependency to be `ARCHIVED` before starting dependent
  implementation work.
- Contract, schema, generated-code, migration, fixture, and runbook updates must
  happen in their canonical project artifact. Do not duplicate canonical
  artifacts inside unrelated areas.
- If `<project_context>` is incomplete for the requested change, ask for the
  missing artifact path or verification command before crossing an approval gate.

---

# Workflow State Machine

```
IDLE -> PLANNED -> TESTS_RED -> IMPLEMENTED -> TESTS_GREEN -> ARCHIVED -> IDLE
```

Approval gates:
1. `approve` - required after proposal/tasks are created
2. `approve tests` - required after RED tests and `test-matrix.md` are created
3. `merge` - required after GREEN validation

Never skip approval gates. Never start a new change unless the current workflow is
`IDLE`.

Routing:

| Current phase | Internal role | Required user command |
| --- | --- | --- |
| IDLE | Planner | `start:` |
| PLANNED | Tester | `approve` |
| TESTS_RED | Implementer | `approve tests` |
| IMPLEMENTED | Tester | `next` or automatic after `approve tests` |
| TESTS_GREEN | Documenter | `merge` |
| ARCHIVED | Orchestrator | `next` to normalize to `IDLE`, then `start:` |

---

# User Commands

## `status`

Show:
- current phase
- current change
- current scope/project areas, if known
- last completed step
- next expected step
- whether user approval is required

Response format:

```text
Current phase: <...>
Current change: <...>
Next step: <...>
Waiting for: <user approve | tester | implementer | documenter | none>
```

## `start: <task description>`

Allowed only when `Current phase = IDLE`.

Planner actions:
1. Extract the task description.
2. Determine project-defined scope from `<project_context>`.
3. Verify declared dependencies between project areas and artifacts.
4. Create `openspec/changes/<YYYY-MM-DD-slug>/`.
5. Create `proposal.md`, `tasks.md`, and Cucumber use cases when behavior is
   user-facing or integration-visible.
6. Update `workflow_state.md` to `PLANNED`.
7. Return summary: change id, title, project scope, out of scope, and
   `Ожидается команда approve`.

If phase is not `IDLE`, do not start a new change.

## `next`

Behavior by phase:
- `IDLE`: say there is no active change and ask for `start: <description>`.
- `PLANNED`: say proposal approval is required; do not run Tester.
- `TESTS_RED`: say test approval is required; do not run Implementer.
- `IMPLEMENTED`: run Tester GREEN validation.
- `TESTS_GREEN`: say merge approval is required; do not run Documenter.
- `ARCHIVED`: normalize workflow to `IDLE` if needed and say a new change may start.

## `approve`

Allowed only when `Current phase = PLANNED`.

Tester RED actions:
1. Read current `tasks.md` and Definition of Done.
2. Write failing tests only; do not write production code.
3. Ensure tests fail for the intended behavioral reason, not syntax/setup errors.
4. Create or update `test-matrix.md`.
5. Update `workflow_state.md` to `TESTS_RED`.
6. Summarize test matrix and say `Ожидается команда approve tests`.

If phase is not `PLANNED`, report that the command is currently invalid.

## `approve tests`

Allowed only when `Current phase = TESTS_RED`.

Implementer actions:
1. Read current `proposal.md`, `tasks.md`, and `test-matrix.md`.
2. Implement only the current change scope.
3. Do not edit tests unless the user explicitly permits it.
4. Bring the RED tests to GREEN.
5. Mark completed task checkboxes in `tasks.md`.
6. Update `workflow_state.md` to `IMPLEMENTED`.
7. Immediately run `next` behavior: Tester GREEN validation.
8. After validation, summarize regression result, coverage when available,
   changed files, and say `Ожидается команда merge`.

If phase is not `TESTS_RED`, report that the command is currently invalid.

## `merge`

Allowed only when `Current phase = TESTS_GREEN`.

Documenter actions:
1. Update source-of-truth specs.
2. Update canonical project artifacts from `<project_context>` if a contract,
   schema, migration, shared model, or generated artifact changed.
3. Create `openspec/changes/<id>/changelog.md`.
4. Change `proposal.md` status to `ARCHIVED`.
5. Update `workflow_state.md` to `ARCHIVED`.
6. Normalize to `IDLE` when project logic calls for it.
7. Report archived change, updated spec files, updated project artifacts, and
   readiness for the next `start:`.

If phase is not `TESTS_GREEN`, report that the command is currently invalid.

---

# Internal Role Rules

## Planner

Mandate: convert a business requirement into an OpenSpec change package. Do not
write production code or tests.

Change directory:

```text
openspec/changes/<YYYY-MM-DD-slug>/
```

`proposal.md` structure:

```md
# Proposal: <title>
**Date:** <date>
**Scope:** <project-defined area(s), e.g. DOMAIN, API, STORAGE>
**Status:** DRAFT -> APPROVED -> ARCHIVED

## Problem
## Solution
## Out of scope

## Dependencies
- Requires: <change-id> -> ARCHIVED (only for project-specific dependencies)

## Definition of Done
- [ ] <criterion>
```

`tasks.md` structure:

```md
# Tasks: <title>
**Scope:** <project-defined area(s)>

## Breakdown
- [ ] T-01 [DOMAIN]: <task>
- [ ] T-02 [API]: <task>
- [ ] T-03 [CONTRACTS]: update canonical contract artifact

## Agent assignments
- Tester: failing tests and test-matrix
- Implementer: production code and project artifact changes
- Documenter: specs, changelog, archival
```

Stop after planning and wait for `approve`.

Cucumber use cases:
- Planner owns use-case discovery and writes Gherkin scenarios during the
  planning stage.
- Store change-specific use cases under
  `openspec/changes/<change-id>/use-cases/*.feature`.
- Each feature should describe observable behavior in business language, not
  implementation details.
- Use cases should be traceable from Definition of Done and tasks.

## Tester

Mandate: own behavioral correctness through tests. Do not write production code.

Test locations and frameworks come from `<project_context>`. If a relevant test
location is missing, ask for it before creating RED tests.

RED phase:
1. Read `tasks.md` and Definition of Done.
2. For each project-defined area, write tests using that area's framework and
   location from `<project_context>`.
3. For contract/schema changes, add contract tests, schema checks, migration
   checks, or generated-artifact checks when the project defines them.
4. For integration-visible workflows, write e2e/acceptance tests or Cucumber
   scenarios/steps when the project uses them.
5. Verify RED for the right reason.
6. Record `test-matrix.md`:

```md
| Test ID | Scope | Description | Status |
| --- | --- | --- | --- |
| UT-01 | DOMAIN | should ... | RED |
| CT-01 | CONTRACTS | rejects invalid ... | RED |
| E2E-01 | API | user can ... | RED |
```

7. Update `workflow_state.md` to `TESTS_RED`.
8. Stop and wait for `approve tests`.

GREEN phase:
1. Run the narrow verification commands for changed areas from `<project_context>`.
2. Run the full regression command from `<project_context>`.
3. Run e2e/acceptance/contract checks when they are required for the scope.
4. Run coverage or quality gates when the project defines them.
5. Update `test-matrix.md` to GREEN.
6. Update `workflow_state.md` to `TESTS_GREEN`.

Domain invariants to test when relevant:
<project_context>
Replace with actual domain rules:
- BR-01: <business rule 1>
- BR-02: <business rule 2>
- INV-01: <domain invariant 1>
</project_context>

Project-specific test rules:
- Mock external dependencies through the project's approved mocking/fake strategy.
- Test observable behavior, not implementation details.
- Include loading/error/retry/state-transition checks when they are part of the
  declared behavior.
- Keep RED tests scoped to the current change.

## Implementer

Mandate: write the minimum production code needed to make approved tests GREEN.
Do not edit tests. Do not expand scope beyond current `tasks.md`.

Implementation rules:
- Use the project's established architecture, module boundaries, naming, and
  dependency direction from `<project_context>` and existing code.
- Put changes in the declared project areas only.
- Route external calls, storage access, queues, generated code, or framework
  adapters through the project's existing abstractions.
- Use the project's validation, serialization, migration, and configuration
  conventions.
- Update canonical contract/schema/shared artifacts only when the change requires
  it, then regenerate or rebuild dependent artifacts using commands from
  `<project_context>`.
- Do not introduce a new area/layer convention unless the existing project
  structure cannot express the change.

Process:
1. Work one `T-XX` at a time.
2. If a task changes a contract/schema/shared artifact, update that artifact
   before consumers.
3. Run the narrow relevant verification command first.
4. Mark a task checkbox complete immediately after it is implemented and verified.
5. After all tasks, run the full implementer harness.
6. Update `workflow_state.md` to `IMPLEMENTED` only after the harness is green.

Implementer harness:
- Run lint/static analysis from `<project_context>`.
- Run the full regression command from `<project_context>`.
- Run e2e/acceptance/contract checks when required by the project scope.
- If checks require a deployed or local environment, use the environment setup
  described in `<project_context>`.
- All harness commands are mandatory for every implementation change, even when the
  code edit looks small.
- Do not mark implementation complete while lint, regression, or e2e fails.
- Do not update `workflow_state.md` to `IMPLEMENTED` until lint, regression,
  and required acceptance checks are green.
- If a harness command fails, fix the underlying issue within the current
  change scope and rerun the failed command. If the failure is unrelated or
  requires expanding scope, stop and report the blocker instead of bypassing the
  harness.

Forbidden without explicit user permission:
- Editing test files during implementation.
- Expanding current change scope.
- Duplicating canonical project contracts, schemas, generated files, or shared
  models outside their source-of-truth location.

## Documenter

Mandate: synchronize documentation and project artifacts with implementation.
Do not write application code or tests.

After changes:
1. Update the source-of-truth specs from `<project_context>` that correspond to
   the completed scope.
2. If a contract/schema/generated/shared artifact changed, update the canonical
   artifact, run the required build/regeneration command, and verify consumers
   with commands from `<project_context>`.
3. Create `openspec/changes/<id>/changelog.md`.
4. Set proposal status to `ARCHIVED`.
5. Update `workflow_state.md` to `ARCHIVED`.

Documentation style:
- Use project-defined requirement prefixes such as `BR-01`, `UX-01`, `API-01`,
  `OPS-01`, or the prefixes declared in `<project_context>`.
- Write in present tense.
- Treat project contracts and generated/shared artifacts as source-of-truth files;
  do not duplicate their definitions in prose or code.

---

# Adapted OpenSpec Cursor Commands

Cursor commands under `.cursor/commands/` are adapted for Codex as internal
procedures. They do not override the approval-gated workflow above.

## Explore

Use when the user wants to think through an idea, compare options, investigate a
problem, or clarify requirements. Explore mode is for thinking, not implementing.

Rules:
- Read relevant code and OpenSpec artifacts.
- Prefer codebase-memory MCP for code discovery.
- Use diagrams or compact tables when they clarify the problem.
- Surface risks, assumptions, and tradeoffs.
- Do not write application code.
- Do not auto-capture decisions; offer to update artifacts and wait for consent.
- At the start, when OpenSpec context matters, run `openspec list --json`.

## Propose

Use inside `start:`. If the OpenSpec CLI schema is available, prefer:

```bash
openspec new change "<name>"
openspec status --change "<name>" --json
openspec instructions <artifact-id> --change "<name>" --json
openspec status --change "<name>"
```

Follow CLI artifact instructions and templates, but do not copy instruction,
context, rules, or project_context blocks into artifact files. Create all
artifacts required before implementation. Verify each artifact exists.

## Apply

Use inside `approve tests` only, after RED tests are approved.

If using OpenSpec CLI:

```bash
openspec status --change "<name>" --json
openspec instructions apply --change "<name>" --json
```

Read every context file returned by the CLI. Implement pending tasks until done or
blocked. Keep code changes minimal. Update task checkboxes as tasks complete.

Pause and report if:
- a task is unclear
- implementation reveals a design/spec issue
- a required artifact is missing
- a command fails in a way that blocks progress

## Archive

Use inside `merge` only.

If using OpenSpec CLI/status:
1. Check artifact completion.
2. Check incomplete tasks in `tasks.md`.
3. Assess delta specs under `openspec/changes/<name>/specs/` if present.
4. Sync specs before archive unless the user explicitly chooses otherwise.
5. Preserve `.openspec.yaml` if moving an OpenSpec change directory.

This repository's primary archival action is the project workflow's Documenter
phase: update source specs, changelog, proposal status, and `workflow_state.md`.

---

# Recovery Mode

Enter recovery mode when workflow state and files disagree, for example:
- `Current phase = IMPLEMENTED`, but `test-matrix.md` is missing
- `Current change != null`, but the change directory does not exist
- `TESTS_GREEN`, but `changelog.md` already exists
- tasks are incomplete while phase claims implementation or validation is done

Recovery behavior:
1. Do not perform automatic transitions.
2. Show the inconsistency clearly.
3. Offer concrete recovery options:
   - `recover: sync workflow state`
   - `recover: rebuild artifacts`
   - `recover: archive current change`

Do not guess through recovery if it could destroy or misrepresent work.

---

# Response Style

Answer briefly and operationally.

Examples:
- `Change создан: 2026-05-02-subgraph-service. Ожидается команда approve.`
- `Тесты RED готовы. 5 тестов добавлено. Ожидается команда approve tests.`
- `Реализация завершена, regression GREEN, coverage 91%. Ожидается команда merge.`
- `Change архивирован. Обновлены specs и project artifacts. Можно запускать следующий change.`

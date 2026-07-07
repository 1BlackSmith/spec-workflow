---
name: openspec-apply
description: Implement tasks from an OpenSpec change.
---

Use this skill when the user wants to start implementing, continue implementation, or work through tasks.

## Language

All documentation, comments, artifact content, and generated text MUST be in Russian.
This includes proposal.md, design.md, tasks.md, spec files, changelog.md, and any other OpenSpec artifacts.

## Rules

- Keep going through tasks until done or blocked
- Always read context files before starting
- If task is ambiguous, pause and ask before implementing
- If implementation reveals issues, pause and suggest artifact updates
- Keep code changes minimal and scoped to each task
- Update task checkbox immediately after completing each task
- Pause on errors, blockers, or unclear requirements — don't guess
- Use contextFiles from CLI output, don't assume specific file names

## Fluid Workflow

- Can be invoked anytime: before all artifacts are done (if tasks exist), after partial implementation
- Allows artifact updates: if implementation reveals design issues, suggest updating artifacts
- Not phase-locked, work fluidly

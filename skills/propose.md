---
name: openspec-propose
description: Propose a new change with all artifacts generated in one step.
---

Use this skill when the user wants to quickly describe what they want to build and get a complete proposal with design, specs, and tasks ready for implementation.

## Language

All documentation, comments, artifact content, and generated text MUST be in Russian.
This includes proposal.md, design.md, tasks.md, spec files, changelog.md, and any other OpenSpec artifacts.

## Rules

- Create ALL artifacts needed for implementation (as defined by schema's `apply.requires`)
- Always read dependency artifacts before creating a new one
- If context is critically unclear, ask the user — but prefer making reasonable decisions
- If a change with that name already exists, ask if user wants to continue it or create a new one
- Verify each artifact file exists after writing before proceeding to next
- `context` and `rules` from openspec CLI are constraints for YOU, not content for the file
- Do NOT copy `<context>`, `<rules>`, `<project_context>` blocks into the artifact

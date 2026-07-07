---
name: openspec-archive
description: Archive a completed change in the experimental workflow.
---

Use this skill when the user wants to finalize and archive a change after implementation is complete.

## Language

All documentation, comments, artifact content, and generated text MUST be in Russian.
This includes proposal.md, design.md, tasks.md, spec files, changelog.md, and any other OpenSpec artifacts.

## Rules

- Always prompt for change selection if not provided
- Use artifact graph (openspec status --json) for completion checking
- Don't block archive on warnings — just inform and confirm
- Preserve .openspec.yaml when moving to archive
- Show clear summary of what happened
- If delta specs exist, always run the sync assessment and show the combined summary before prompting

#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

usage() {
  cat <<EOF
Usage: $0 <target-project-dir>

Install spec workflow into the specified project directory.

Copies workflow files (agents, commands, skills, workflow.md) and
initializes the openspec directory structure.

Does NOT overwrite existing files.
EOF
  exit 1
}

[ $# -lt 1 ] && usage

TARGET="$1"
[ ! -d "$TARGET" ] && echo "Error: '$TARGET' is not a directory" && exit 1
TARGET="$(cd "$TARGET" && pwd)"

echo "Installing spec workflow into: $TARGET"

# --- Copy agents ---
for f in agents/*.md; do
  dest="$TARGET/.opencode/agents/$(basename "$f")"
  mkdir -p "$(dirname "$dest")"
  [ -f "$dest" ] && echo "  SKIP $dest (exists)" && continue
  cp "$SCRIPT_DIR/$f" "$dest"
  echo "  INSTALL $dest"
done

# --- Copy commands ---
for f in commands/*.md; do
  dest="$TARGET/.opencode/commands/$(basename "$f")"
  mkdir -p "$(dirname "$dest")"
  [ -f "$dest" ] && echo "  SKIP $dest (exists)" && continue
  cp "$SCRIPT_DIR/$f" "$dest"
  echo "  INSTALL $dest"
done

# --- Copy skills ---
for f in skills/*.md; do
  dest="$TARGET/.opencode/skills/$(basename "$f")"
  mkdir -p "$(dirname "$dest")"
  [ -f "$dest" ] && echo "  SKIP $dest (exists)" && continue
  cp "$SCRIPT_DIR/$f" "$dest"
  echo "  INSTALL $dest"
done

# --- Copy workflow.md ---
[ -f "$TARGET/workflow.md" ] && echo "  SKIP $TARGET/workflow.md (exists)" && {
  echo ""
  echo "All files already present. Done."
  exit 0
}
cp "$SCRIPT_DIR/workflow.md" "$TARGET/workflow.md"
echo "  INSTALL $TARGET/workflow.md"

# --- Initialize openspec structure ---
mkdir -p "$TARGET/openspec/specs/server"
mkdir -p "$TARGET/openspec/specs/client"
mkdir -p "$TARGET/openspec/changes/archive"

[ -f "$TARGET/openspec/specs/server/spec.md" ] || echo "# Server Spec" > "$TARGET/openspec/specs/server/spec.md"
[ -f "$TARGET/openspec/specs/client/spec.md" ] || echo "# Client Spec" > "$TARGET/openspec/specs/client/spec.md"

echo "  CREATE openspec/specs/server/spec.md"
echo "  CREATE openspec/specs/client/spec.md"

# --- Add workflow reference to AGENTS.md ---
AGENTS_FILE="$TARGET/AGENTS.md"
WORKFLOW_REF="# Spec Workflow

This project uses Spec Workflow for managing changes. Full instructions in [workflow.md](workflow.md).

When making any functional change, follow the workflow: \`start:\` → \`approve\` → \`approve tests\` → \`merge\`.
Direct role calls (\`@planner\`, \`@tester\`) are not allowed."

if [ -f "$AGENTS_FILE" ]; then
  if grep -q "Spec Workflow" "$AGENTS_FILE" 2>/dev/null; then
    echo "  SKIP $AGENTS_FILE (spec workflow reference already present)"
  else
    echo "" >> "$AGENTS_FILE"
    echo "$WORKFLOW_REF" >> "$AGENTS_FILE"
    echo "  APPEND $AGENTS_FILE (added spec workflow reference)"
  fi
else
  echo "$WORKFLOW_REF" > "$AGENTS_FILE"
  echo "  CREATE $AGENTS_FILE"
fi

echo ""
echo "Done. Next steps:"
echo "  1. Fill <project_context> blocks in .opencode/agents/*.md and workflow.md"
echo "  2. Configure .opencode/opencode.json with your AI provider"
echo "  3. Restart opencode"

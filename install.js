#!/usr/bin/env node

'use strict';

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = path.dirname(process.argv[1] || __filename);

function usage() {
  console.log(`
Usage: npx rmd-openspec install <target-project-dir>

Install spec workflow into the specified project directory.

Copies workflow files (agents, commands, skills, workflow.md) and
initializes the openspec directory structure.

Does NOT overwrite existing files.
`);
  process.exit(1);
}

function install(target) {
  if (!target) {
    console.error('Error: target project directory is required');
    usage();
  }

  const targetAbs = path.resolve(target);

  if (!fs.existsSync(targetAbs)) {
    console.error(`Error: '${target}' is not a directory`);
    process.exit(1);
  }

  if (!fs.statSync(targetAbs).isDirectory()) {
    console.error(`Error: '${target}' is not a directory`);
    process.exit(1);
  }

  console.log(`Installing spec workflow into: ${targetAbs}\n`);

  const subdirs = [
    { src: 'agents',     dest: '.opencode/agents' },
    { src: 'commands',   dest: '.opencode/commands' },
    { src: 'skills',     dest: '.opencode/skills' },
  ];

  for (const { src, dest } of subdirs) {
    const srcDir = path.join(SCRIPT_DIR, src);
    const destDir = path.join(targetAbs, dest);

    if (!fs.existsSync(srcDir)) continue;

    const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.md'));

    for (const file of files) {
      const destFile = path.join(destDir, file);
      fs.mkdirSync(path.dirname(destFile), { recursive: true });

      if (fs.existsSync(destFile)) {
        console.log(`  SKIP ${destFile} (exists)`);
      } else {
        fs.copyFileSync(path.join(srcDir, file), destFile);
        console.log(`  INSTALL ${destFile}`);
      }
    }
  }

  // Copy workflow.md
  const workflowSrc = path.join(SCRIPT_DIR, 'workflow.md');
  const workflowDest = path.join(targetAbs, 'workflow.md');

  if (fs.existsSync(workflowDest)) {
    console.log(`  SKIP ${workflowDest} (exists)\n`);
    console.log('All files already present. Done.');
    return;
  }

  if (fs.existsSync(workflowSrc)) {
    fs.copyFileSync(workflowSrc, workflowDest);
    console.log(`  INSTALL ${workflowDest}`);
  }

  // Initialize openspec structure
  const openspecDirs = [
    'openspec/specs/server',
    'openspec/specs/client',
    'openspec/changes/archive',
  ];

  for (const dir of openspecDirs) {
    fs.mkdirSync(path.join(targetAbs, dir), { recursive: true });
  }

  const serverSpec = path.join(targetAbs, 'openspec/specs/server/spec.md');
  const clientSpec = path.join(targetAbs, 'openspec/specs/client/spec.md');

  if (!fs.existsSync(serverSpec)) {
    fs.writeFileSync(serverSpec, '# Server Spec\n');
    console.log('  CREATE openspec/specs/server/spec.md');
  }

  if (!fs.existsSync(clientSpec)) {
    fs.writeFileSync(clientSpec, '# Client Spec\n');
    console.log('  CREATE openspec/specs/client/spec.md');
  }

  // Add workflow reference to AGENTS.md
  const agentsFile = path.join(targetAbs, 'AGENTS.md');
  const workflowRef = `\n# Spec Workflow\n\nThis project uses Spec Workflow for managing changes. Full instructions in [workflow.md](workflow.md).\n\nWhen making any functional change, follow the workflow: \`start:\` → \`approve\` → \`approve tests\` → \`merge\`.\nDirect role calls (\`@planner\`, \`@tester\`) are not allowed.\n`;

  if (fs.existsSync(agentsFile)) {
    const content = fs.readFileSync(agentsFile, 'utf-8');
    if (content.includes('Spec Workflow')) {
      console.log(`  SKIP ${agentsFile} (spec workflow reference already present)`);
    } else {
      fs.appendFileSync(agentsFile, workflowRef);
      console.log(`  APPEND ${agentsFile} (added spec workflow reference)`);
    }
  } else {
    fs.writeFileSync(agentsFile, workflowRef.trim() + '\n');
    console.log(`  CREATE ${agentsFile}`);
  }

  console.log('\nDone. Next steps:');
  console.log('  1. Fill <project_context> blocks in .opencode/agents/*.md and workflow.md');
  console.log('  2. Configure .opencode/opencode.json with your AI provider');
  console.log('  3. Restart opencode');
}

// Support both: npx script install <dir> and npx script <dir>
const args = process.argv.slice(2);
if (args[0] === 'install' || args[0] === 'init') {
  install(args[1]);
} else if (args.length > 0) {
  install(args[0]);
} else {
  usage();
}

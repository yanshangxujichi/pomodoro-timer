#!/usr/bin/env node
/**
 * Batch-add immediate subfolders as DeepSeek Harness workspaces.
 *
 * DSH's left sidebar is not a file tree: it only shows manually registered
 * Workspaces. This script adds every non-hidden immediate subfolder of a root
 * directory to the DSH workspace registry so they appear in the sidebar.
 *
 * Usage:
 *   node add-dsh-subfolders.cjs [root]
 *
 * Examples:
 *   node add-dsh-subfolders.cjs
 *   node add-dsh-subfolders.cjs "D:\AI\dp harness"
 *
 * IMPORTANT: close DeepSeek Harness before running this script. It edits the
 * on-disk storage file directly; the running app keeps its own in-memory copy
 * and may overwrite the file later.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const root = path.resolve(process.argv[2] || 'D:\\AI\\dp harness');
const storageFile = process.env.DSH_STORAGE_FILE || path.join(os.homedir(), '.dsh', 'storages', 'workspace.json');

// Directories that are usually not useful as separate DSH workspaces.
const skipNames = new Set(['.git', '.claude', '.dsh', 'node_modules', 'logs']);

function canonical(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

function backup(file) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = `${file}.bak-${stamp}`;
  fs.copyFileSync(file, backupFile);
  return backupFile;
}

function main() {
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error(`Root is not an existing directory: ${root}`);
    process.exit(1);
  }
  if (!fs.existsSync(storageFile)) {
    console.error(`DSH workspace storage not found: ${storageFile}`);
    process.exit(1);
  }

  const backupFile = backup(storageFile);
  const data = JSON.parse(fs.readFileSync(storageFile, 'utf8'));
  if (!data.tables || !data.tables.workspaces || !data.global || !Array.isArray(data.global.workspaceIds)) {
    console.error('Unexpected workspace.json shape; aborting without changes.');
    process.exit(1);
  }

  const workspaces = data.tables.workspaces;
  const existingPaths = new Set(
    Object.values(workspaces).map((w) => canonical(w.path).toLowerCase())
  );

  const dirs = fs.readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .filter((d) => !d.name.startsWith('.') && !skipNames.has(d.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  const added = [];
  for (const dir of dirs) {
    const rawPath = path.join(root, dir.name);
    const realPath = canonical(rawPath);
    if (existingPaths.has(realPath.toLowerCase())) continue;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    workspaces[id] = {
      path: realPath,
      title: dir.name,
      sessionIds: [],
      createdAt: now,
      updatedAt: now,
    };
    data.global.workspaceIds.push(id);
    existingPaths.add(realPath.toLowerCase());
    added.push(realPath);
  }

  if (added.length === 0) {
    console.log('No new subfolders to add. Nothing changed.');
    return;
  }

  const output = `${JSON.stringify(data, null, 2)}\n`;
  fs.writeFileSync(storageFile, output, 'utf8');
  console.log(`Backup: ${backupFile}`);
  console.log(`Added ${added.length} workspace(s):`);
  for (const p of added) console.log(`  - ${p}`);
  console.log('\nNow start DeepSeek Harness again; the subfolders should appear on the left.');
}

main();

import { spawn } from 'node:child_process';
import { readdir, watch } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const ignored = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage']);
const watchers = new Map();
let timer;

function lint() {
  const child = spawn(
    process.execPath,
    [join(root, 'node_modules/eslint/bin/eslint.js'), '.', '--ext', '.js'],
    { cwd: root, stdio: 'inherit' }
  );

  child.on('error', (error) => {
    console.error(`Could not start ESLint: ${error.message}`);
  });
}

function scheduleLint() {
  clearTimeout(timer);
  timer = setTimeout(lint, 250);
}

function watchDirectory(directory) {
  if (watchers.has(directory)) return;

  const watcher = watch(directory, (_event, filename) => {
    if (filename) {
      const changedPath = join(directory, filename.toString());
      readdir(changedPath, { withFileTypes: true }, (error, entries) => {
        if (!error && entries.length && !ignored.has(filename.toString())) {
          watchTree(changedPath);
        }
      });
    }
    scheduleLint();
  });

  watcher.on('error', (error) => {
    console.error(
      `Could not watch ${relative(root, directory)}: ${error.message}`
    );
    watcher.close();
    watchers.delete(directory);
  });
  watchers.set(directory, watcher);
}

function watchTree(directory) {
  watchDirectory(directory);
  readdir(directory, { withFileTypes: true }, (error, entries) => {
    if (error) return;
    entries.forEach((entry) => {
      if (entry.isDirectory() && !ignored.has(entry.name)) {
        watchTree(join(directory, entry.name));
      }
    });
  });
}

watchTree(root);
lint();
process.stdout.write(
  'Watching JavaScript files for changes. Press Ctrl+C to stop.\n'
);

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

// Pin the upstream source and its artwork so builds do not change unexpectedly.
const revision = '5062450da9533a28e24c80fb5da959af3c225b82';
const checkout = resolve('vendor/lpc-generator');
const output = resolve('public/lpc-generator');
const marker = resolve(output, '.revision');
const stylesheet = resolve('scripts/lpc-tree.css');

function applyLocalStyles() {
  cpSync(stylesheet, resolve(output, 'local-tree.css'));
  const index = resolve(output, 'index.html');
  const html = readFileSync(index, 'utf8');
  const link = '<link rel="stylesheet" href="./local-tree.css">';
  if (!html.includes(link)) writeFileSync(index, html.replace('</head>', `  ${link}\n</head>`));
}

if (existsSync(marker) && readFileSync(marker, 'utf8') === revision) {
  applyLocalStyles();
  process.exit(0);
}

function run(command, args, cwd = process.cwd()) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed with status ${result.status}`);
}

if (!existsSync(resolve(checkout, '.git'))) {
  mkdirSync(resolve('vendor'), { recursive: true });
  mkdirSync(checkout, { recursive: true });
  run('git', ['init', checkout]);
  run('git', ['remote', 'add', 'origin', 'https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator.git'], checkout);
}
if (spawnSync('git', ['cat-file', '-e', `${revision}^{commit}`], { cwd: checkout }).status !== 0) {
  run('git', ['fetch', '--depth', '1', 'origin', revision], checkout);
}
run('git', ['checkout', '--detach', revision], checkout);
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this script through npm run prepare:sprites.');
if (!existsSync(resolve(checkout, 'node_modules'))) run(process.execPath, [npm, 'ci', '--ignore-scripts'], checkout);
run(process.execPath, [npm, 'run', 'build'], checkout);
rmSync(output, { recursive: true, force: true });
cpSync(resolve(checkout, 'dist'), output, { recursive: true });
applyLocalStyles();
writeFileSync(marker, revision);

'use strict';

// Assembles ./app from the web game at the repository root.
// Nothing here changes the game: it only copies the files the live page uses.

const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'app');
const ROLLBACK_BUNDLE = /^\d+-main\.js$/i;

function log(msg) {
  console.log('[prepare-app] ' + msg);
}

function fail(msg) {
  console.error('[prepare-app] ERROR: ' + msg);
  process.exit(1);
}

function copyInto(rel) {
  const from = path.join(REPO, rel);
  const to = path.join(OUT, rel);
  if (!fs.existsSync(from)) {
    log('skip missing ' + rel);
    return 0;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(from, to, { recursive: true });
  const st = fs.statSync(to);
  return st.isDirectory() ? dirSize(to) : st.size;
}

function dirSize(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    total += entry.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return total;
}

function main() {
  const indexPath = path.join(REPO, 'index.html');
  if (!fs.existsSync(indexPath)) fail('index.html not found in ' + REPO);
  const html = fs.readFileSync(indexPath, 'utf8');

  // Everything the page loads itself: scripts, styles, icons, manifest.
  const refs = new Set();
  const attr = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let match;
  while ((match = attr.exec(html)) !== null) {
    let value = match[1].trim();
    if (!value) continue;
    if (/^(?:[a-z]+:|\/\/|#)/i.test(value)) continue; // remote, data: or in-page
    value = value.split('#')[0].split('?')[0];
    if (!value) continue;
    refs.add(value.replace(/^\.?\//, ''));
  }

  // Extra files at the repository root that belong to the game build:
  // the live bundle and any split-out data files, but not the rollback bundles.
  const extras = fs
    .readdirSync(REPO, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.js$/i.test(e.name) && !ROLLBACK_BUNDLE.test(e.name))
    .map((e) => e.name);

  const wanted = new Set(['index.html', 'main.css', 'manifest.webmanifest', 'icons', ...refs, ...extras]);
  wanted.delete('');

  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  let total = 0;
  const copied = [];
  for (const rel of wanted) {
    const size = copyInto(rel);
    if (size > 0) {
      copied.push(rel);
      total += size;
    }
  }

  // The main script the page actually runs has to be there, or the exe opens blank.
  const scriptMatch = html.match(/<script[^>]*src\s*=\s*["']([^"']+)["']/i);
  if (scriptMatch) {
    const rel = scriptMatch[1].split('#')[0].split('?')[0].replace(/^\.?\//, '');
    const copiedScript = path.join(OUT, rel);
    if (!fs.existsSync(copiedScript)) fail('the page loads ' + rel + ' but it was not copied');
    if (fs.statSync(copiedScript).size < 100 * 1024) fail(rel + ' looks too small to be the game bundle');
    log('main script: ' + rel + ' (' + Math.round(fs.statSync(copiedScript).size / 1024) + ' KB)');
  } else {
    fail('index.html has no <script src=...>, nothing to run');
  }

  // Window icon for the exe, taken from the game's own icons.
  const iconDir = path.join(REPO, 'icons');
  if (fs.existsSync(iconDir)) {
    const pngs = fs
      .readdirSync(iconDir)
      .filter((f) => /\.png$/i.test(f))
      .map((f) => ({ f, size: fs.statSync(path.join(iconDir, f)).size }))
      .sort((a, b) => b.size - a.size);
    if (pngs.length) {
      const buildDir = path.join(__dirname, 'build');
      fs.mkdirSync(buildDir, { recursive: true });
      fs.copyFileSync(path.join(iconDir, pngs[0].f), path.join(buildDir, 'icon.png'));
      log('icon: icons/' + pngs[0].f);
    }
  }

  const info = {
    builtAt: new Date().toISOString(),
    commit: process.env.GITHUB_SHA || 'local',
    source: 'https://adhamsayed55.github.io/golden-farm/',
    files: copied.sort()
  };
  fs.writeFileSync(path.join(OUT, 'build-info.json'), JSON.stringify(info, null, 2) + '\n');

  log('copied ' + copied.length + ' entries, ' + (total / 1024 / 1024).toFixed(1) + ' MB');
  log(copied.sort().join(', '));
}

main();

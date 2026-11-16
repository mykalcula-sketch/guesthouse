// Makes dist/ — a plain-JavaScript copy of src/ for Vercel.
// Run after changing anything in src/:   npm run build:vercel
// (Node.js 22.18+ runs the TypeScript in src/ directly; Vercel gets this copy so it
// needs no build step and no TypeScript support.)

import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
}

rmSync(OUT, { recursive: true, force: true });
let count = 0;
for (const file of files(SRC)) {
  const ts = readFileSync(file, 'utf8');
  let js = stripTypeScriptTypes(ts, { mode: 'strip' });
  // './x.ts' → './x.js' in every import (static and dynamic)
  js = js.replace(/((?:from|import)\s*\(?\s*['"])(\.{1,2}\/[^'"]+)\.ts(['"])/g, '$1$2.js$3');
  const target = path.join(OUT, path.relative(SRC, file)).replace(/\.ts$/, '.js');
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, `// Generated from src/${path.relative(SRC, file).split(path.sep).join('/')} by npm run build:vercel — edit the file in src/, not this one.\n${js}`);
  count++;
}
console.log(`dist/: ${count} files written.`);

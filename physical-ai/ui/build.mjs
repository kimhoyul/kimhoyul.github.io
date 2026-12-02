import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';

const root = dirname(fileURLToPath(import.meta.url));
const provenance = JSON.parse(await readFile(resolve(root, 'vendor/SOURCE.json'), 'utf8'));
for (const [file, expected] of Object.entries(provenance.sha256)) {
  const bytes = await readFile(resolve(root, 'vendor/liquid-glass', file));
  if (createHash('sha256').update(bytes).digest('hex') !== expected) throw Error(`Upstream Liquid Glass file modified: ${file}`);
}
await build({ entryPoints: [resolve(root, 'src/glass.tsx')], bundle: true, minify: true,
  format: 'iife', target: ['chrome110', 'edge110'], jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'linked',
  outfile: resolve(root, '../assets/glass.js') });
// Generate only utilities referenced by our own UI and the unmodified upstream files.
execFileSync(process.execPath, [resolve(root, 'node_modules/@tailwindcss/cli/dist/index.mjs'),
  '-i', resolve(root, 'src/utilities.css'), '-o', resolve(root, '../assets/utilities.css'), '--minify'], { stdio: 'inherit', cwd: root });
await writeFile(resolve(root, '../assets/THIRD-PARTY-NOTICES.txt'),
  `Liquid Glass UI — MIT — https://github.com/bilalgursen/liquid-glass\nRevision: ${provenance.commit}\n\n` +
  await readFile(resolve(root, 'vendor/LIQUID-GLASS-LICENSE.txt'), 'utf8') +
  '\n\nReact / React DOM — MIT — Meta Platforms, Inc. and affiliates\n' +
  await readFile(resolve(root, 'node_modules/react/LICENSE'), 'utf8') +
  '\n\nUI SDK — MIT\n' + await readFile(resolve(root, 'node_modules/@ui-sdk/react/LICENSE'), 'utf8'));

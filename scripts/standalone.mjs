// Builds HandStudio.html: one file that opens by double-click, no server needed.
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
const out = await build({ entryPoints: ['src/main.tsx'], bundle: true, minify: true, write: false,
  format: 'iife', jsx: 'automatic', outdir: 'out', define: { 'process.env.NODE_ENV': '"production"' } });
const get = ext => out.outputFiles.find(f => f.path.endsWith(ext)).text;
writeFileSync('HandStudio.html', `<!doctype html><html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Hand Drawing Studio</title>
<style>${get('.css')}</style></head><body><div id="root"></div>
<script>${get('.js').replace(/<\/script/gi, '<\\/script')}</script></body></html>`);

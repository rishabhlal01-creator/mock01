// Turns dist-preview/ into one self-contained index.html (scripts, styles and
// fonts inlined), for hosts that serve pages in a sandboxed frame.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'dist-preview';
const assets = join(dir, 'assets');
let html = readFileSync(join(dir, 'index.html'), 'utf8');

html = html.replace(/<script type="module" crossorigin src="\.\/assets\/([^"]+)"><\/script>/, (_, file) => {
  const js = readFileSync(join(assets, file), 'utf8').replaceAll('</script', '<\\/script');
  return `<script type="module">${js}</script>`;
});

html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/assets\/([^"]+)">/, (_, file) => {
  const css = readFileSync(join(assets, file), 'utf8').replace(/url\(\.\/([^)]+\.woff2)\)/g, (_m, font) => {
    const data = readFileSync(join(assets, font)).toString('base64');
    return `url(data:font/woff2;base64,${data})`;
  });
  return `<style>${css}</style>`;
});

if (/\.\/assets\//.test(html)) throw new Error('Some assets were not inlined');
writeFileSync(join(dir, 'index.html'), html);
for (const f of readdirSync(dir)) if (f !== 'index.html') rmSync(join(dir, f), { recursive: true });
console.log(`dist-preview/index.html: ${(html.length / 1024).toFixed(0)} KB, self-contained`);

// After `vite build` for GitHub Pages: serve the app for every page address,
// and stop GitHub from skipping files that start with an underscore.
import { copyFileSync, writeFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
console.log('dist/ is ready for GitHub Pages');

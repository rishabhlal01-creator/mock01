// Renders the PWA icons in public/ from the logo. Run: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const defs = '<defs><linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#6f7160"/><stop offset=".5" stop-color="#454c41"/><stop offset="1" stop-color="#2c322a"/></linearGradient></defs>';
const stones = '<g fill="#ebe5d2"><ellipse cx="16" cy="22.6" rx="9.6" ry="3.8"/><ellipse cx="16.7" cy="15.6" rx="6.4" ry="2.8" transform="rotate(-5 16.7 15.6)"/><ellipse cx="15.7" cy="10.2" rx="3.6" ry="2.1" transform="rotate(6 15.7 10.2)"/></g>';
const inset = (k) => `<g transform="translate(16 16) scale(${k}) translate(-16 -16)">${stones}</g>`;
const icons = [
  // Rounded square on transparent: browsers and desktops.
  { file: 'icon-192.png', size: 192, svg: `${defs}<rect width="32" height="32" rx="9" fill="url(#g)"/>${stones}` },
  { file: 'icon-512.png', size: 512, svg: `${defs}<rect width="32" height="32" rx="9" fill="url(#g)"/>${stones}` },
  // Full-bleed, with the stones inside the central safe zone: Android masks it.
  { file: 'maskable-512.png', size: 512, svg: `${defs}<rect width="32" height="32" fill="url(#g)"/>${inset(0.85)}` },
  { file: 'apple-touch-icon.png', size: 180, svg: `${defs}<rect width="32" height="32" fill="url(#g)"/>${stones}` },
];
(async () => {
  const browser = await chromium.launch();
  for (const { file, size, svg } of icons) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}">${svg}</svg></body>`,
    );
    await page.screenshot({ path: `public/${file}`, omitBackground: true });
    await page.close();
  }
  await browser.close();
  console.log('Wrote', icons.map((i) => i.file).join(', '));
})();

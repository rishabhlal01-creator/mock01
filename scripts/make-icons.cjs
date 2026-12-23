// Renders the PWA icons in public/ from the logo. Run: node scripts/make-icons.cjs
const { chromium } = require('playwright');
const tick = (stroke) =>
  `<path d="M9.5 16.5l4.2 4.2 8.8-9.4" fill="none" stroke="#fff" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
const icons = [
  // Rounded square on transparent: browsers and desktops.
  { file: 'icon-192.png', size: 192, svg: `<rect width="32" height="32" rx="11" fill="#2f5af5"/>${tick(3)}` },
  { file: 'icon-512.png', size: 512, svg: `<rect width="32" height="32" rx="11" fill="#2f5af5"/>${tick(3)}` },
  // Full-bleed with the tick inside the central safe zone: Android masks it.
  { file: 'maskable-512.png', size: 512, svg: `<rect width="32" height="32" fill="#2f5af5"/><g transform="translate(16 16) scale(0.7) translate(-16 -16)">${tick(3)}</g>` },
  { file: 'apple-touch-icon.png', size: 180, svg: `<rect width="32" height="32" fill="#2f5af5"/><g transform="translate(16 16) scale(0.85) translate(-16 -16)">${tick(3)}</g>` },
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

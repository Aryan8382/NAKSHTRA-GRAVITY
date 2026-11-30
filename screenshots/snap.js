const puppeteer = require('puppeteer');

const sections = [
  { id: 'hero',         name: 'hero' },
  { id: 'film',         name: 'gallery' },
  { id: 'introduction', name: 'vision' },
  { id: 'residences',   name: 'residences' },
  { id: 'amenities',    name: 'amenities' },
  { id: 'five-stars',   name: 'pillars' },
  { id: 'legacy',       name: 'developer' },
  { id: 'timeline',     name: 'timeline' },
  { id: 'leadership',   name: 'leadership' },
  { id: 'location',     name: 'location' },
  { id: 'estimator',    name: 'invest' },
];

const viewports = [
  { w: 1366, h: 768 },
  { w: 1920, h: 1080 },
  { w: 390, h: 844 },
];

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  for (const vp of viewports) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.w, height: vp.h });
    await page.goto('http://localhost:5174/', { waitUntil: 'networkidle0', timeout: 15000 });
    // dismiss gate
    await page.evaluate(() => { document.querySelector('#gateIntro')?.remove(); document.documentElement.classList.remove('gate-active'); document.body.classList.remove('gate-active'); document.body.classList.add('hero-revealed'); });
    await new Promise(r => setTimeout(r, 600));
    for (const sec of sections) {
      await page.evaluate((id) => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
      }, sec.id);
      await new Promise(r => setTimeout(r, 400));
      await page.screenshot({ path: \$screenshotDir\\\\_\x\.png\, clip: { x: 0, y: 0, width: vp.w, height: vp.h } });
    }
    await page.close();
  }
  await browser.close();
  console.log('Done');
})();

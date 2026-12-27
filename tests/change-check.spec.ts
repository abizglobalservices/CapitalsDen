import { test, expect } from '@playwright/test';

// Har site ke liye ye do cheezein badlo: BASE aur PAGES.
const BASE = process.env.SITE_URL || 'http://localhost:8000';
const PAGES = ['/', '/about/', '/services/', '/contact/'];
const SIZES = [
  { name: '320', width: 320, height: 700 },
  { name: '393', width: 393, height: 850 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1280', width: 1280, height: 900 },
];

for (const size of SIZES) {
  for (const path of PAGES) {
    test(`${path} @ ${size.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(BASE + path, { waitUntil: 'networkidle' });

      // Side scroll nahi hona chahiye.
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, 'side scroll').toBeLessThanOrEqual(1);

      // Tooti tasaveer nahi honi chahiyein.
      const broken = await page.evaluate(() =>
        Array.from(document.images)
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.src)
      );
      expect(broken, 'broken images').toEqual([]);

      // JS error nahi hona chahiye.
      expect(errors, 'js errors').toEqual([]);

      // Screenshot baseline se muqabla. Pehli baar --update-snapshots se baseline banao.
      await expect(page).toHaveScreenshot(
        `${path.replace(/\//g, '_')}-${size.name}.png`,
        { fullPage: true, maxDiffPixelRatio: 0.01 }
      );
    });
  }
}

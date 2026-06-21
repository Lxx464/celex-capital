const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:5173/demo');
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'tests/pm_mobile_v68.png', fullPage: false });
  
  // Scroll down to portfolio management section
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'tests/pm_mobile_v68_scrolled.png', fullPage: false });
  
  // Also take a full page screenshot
  await page.screenshot({ path: 'tests/pm_mobile_v68_full.png', fullPage: true });
  
  await browser.close();
  console.log('Done');
})();

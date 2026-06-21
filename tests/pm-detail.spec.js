const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://localhost:5173/demo');
  await page.waitForTimeout(2500);
  
  // Scroll to portfolio management
  await page.evaluate(() => {
    const el = document.querySelector('.portfolio-manager');
    if (el) el.scrollIntoView();
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'tests/pm_detail_top.png', fullPage: false });
  
  // Check card dimensions and overflow
  const info = await page.evaluate(() => {
    const card = document.querySelector('.card');
    const cardRect = card?.getBoundingClientRect();
    const pmList = document.querySelector('.pm-card-list');
    const pmListRect = pmList?.getBoundingClientRect();
    const cards = document.querySelectorAll('.h-card');
    return {
      cardStyle: card ? { overflow: getComputedStyle(card).overflow, height: cardRect.height, top: cardRect.top } : null,
      pmListStyle: pmList ? { height: pmListRect.height, top: pmListRect.top, bottom: pmListRect.bottom } : null,
      numHCards: cards.length,
      viewportH: window.innerHeight,
    };
  });
  console.log(JSON.stringify(info, null, 2));
  
  await browser.close();
})();

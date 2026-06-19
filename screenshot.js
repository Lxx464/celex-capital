const { chromium, devices } = require('@playwright/test');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    ...devices['iPhone 12'],
  });
  const page = await context.newPage();
  
  const artifactDir = '/Users/lucabrandt/.gemini/antigravity-cli/brain/c32541c5-ecb7-4834-9f42-a7612196c55d';
  
  console.log('Navigating to local preview: http://localhost:4173/demo...');
  await page.goto('http://localhost:4173/demo', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000);
  
  // Tab 1: Portfolio Viewport screenshot
  const path1 = path.join(artifactDir, 'local-tab-portfolio.png');
  await page.screenshot({ path: path1 });
  console.log(`Saved local-tab-portfolio.png to ${path1}`);
  
  // Tab 2: Dividenden fullPage screenshot to check the table
  console.log('Clicking on DIVID. tab...');
  await page.click('text=DIVID.');
  await page.waitForTimeout(2000);
  
  const path2 = path.join(artifactDir, 'local-tab-dividenden.png');
  await page.screenshot({ path: path2, fullPage: true });
  console.log(`Saved local-tab-dividenden.png to ${path2}`);
  
  await browser.close();
})().catch(err => {
  console.error('Error running inspector:', err);
  process.exit(1);
});










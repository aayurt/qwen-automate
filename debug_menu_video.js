const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const AUTH_STATE_PATH = path.join(__dirname, 'auth_state.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ storageState: AUTH_STATE_PATH });
  const page = await context.newPage();

  try {
    await page.goto('https://chat.qwen.ai/');
    await page.waitForTimeout(5000);

    // Switch to Create Video
    await page.click('.mode-select-open');
    await page.waitForTimeout(1000);
    await page.getByText('Create Video', { exact: true }).click();
    await page.waitForTimeout(2000);

    console.log('Now in Video Mode. Clicking + again...');
    await page.click('.mode-select-open');
    await page.waitForTimeout(2000);
    
    await page.screenshot({ path: 'debug_video_mode_plus_menu.png' });
    
    const menuItems = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('.ant-dropdown-menu-item'))
        .map(el => el.innerText);
    });
    
    console.log('Menu items in Video Mode:', menuItems);

  } catch (err) {
    console.error(err);
  } finally {
    await browser.close();
  }
})();

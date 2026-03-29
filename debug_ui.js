const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const AUTH_STATE_PATH = path.join(__dirname, 'auth_state.json');

(async () => {
  if (!fs.existsSync(AUTH_STATE_PATH)) {
    console.error('auth_state.json not found');
    return;
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ storageState: AUTH_STATE_PATH });
  const page = await context.newPage();

  try {
    console.log('Navigating to Qwen Chat...');
    await page.goto('https://chat.qwen.ai/');
    await page.waitForTimeout(5000); // Wait for load

    console.log('Taking initial screenshot...');
    await page.screenshot({ path: 'debug_1_initial.png' });

    // Click the '+' button
    console.log('Clicking the features menu (+)...');
    await page.click('.mode-select-open'); 
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'debug_2_menu_open.png' });

    // Click "Create Video"
    console.log('Selecting "Create Video"...');
    // We'll try to find the button by text
    const createVideoBtn = page.getByText('Create Video', { exact: true });
    await createVideoBtn.click();
    await page.waitForTimeout(5000);
    await page.screenshot({ path: 'debug_3_video_mode.png' });

    // Log the DOM or specific selectors
    const html = await page.content();
    fs.writeFileSync('debug_dom.html', html);

    console.log('Debug files saved: debug_1, debug_2, debug_3.png and debug_dom.html');

  } catch (err) {
    console.error(err);
    await page.screenshot({ path: 'debug_error.png' });
  } finally {
    await browser.close();
  }
})();

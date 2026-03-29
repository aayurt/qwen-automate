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

    // Click +
    await page.click('.mode-select-open');
    await page.waitForTimeout(1000);

    // Click Create Video
    await page.getByText('Create Video', { exact: true }).click();
    await page.waitForTimeout(3000);

    console.log('Taking screenshot of Create Video mode...');
    await page.screenshot({ path: 'debug_video_mode.png' });

    // Look for all inputs and buttons in this mode
    const elements = await page.evaluate(() => {
      const results = [];
      document.querySelectorAll('input, button, [role="button"], .anticon').forEach(el => {
        results.push({
          tag: el.tagName,
          text: el.innerText,
          className: el.className,
          id: el.id,
          type: el.getAttribute('type'),
          html: el.outerHTML.substring(0, 150)
        });
      });
      return results;
    });
    
    fs.writeFileSync('debug_video_mode_elements.json', JSON.stringify(elements, null, 2));
    console.log('Saved debug_video_mode_elements.json');

  } catch (err) {
    console.error(err);
  } finally {
    await browser.close();
  }
})();

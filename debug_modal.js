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
    await page.waitForTimeout(10000);

    // Find the last video
    const lastVideo = page.locator('video').last();
    if (await lastVideo.isVisible()) {
      console.log('Video found. Clicking to open modal...');
      await lastVideo.click();
      await page.waitForTimeout(3000); // Wait for modal animation
      
      await page.screenshot({ path: 'debug_modal_open.png' });
      
      const modalElements = await page.evaluate(() => {
        // Modal is usually a top-level overlay like .ant-modal or similar
        const results = [];
        // Look for buttons in the entire body after click, likely in an overlay
        document.querySelectorAll('button, a').forEach(el => {
           if (el.innerText.includes('Download') || el.getAttribute('aria-label')?.includes('Download') || el.className.includes('download')) {
             results.push({
               tag: el.tagName,
               text: el.innerText,
               className: el.className,
               ariaLabel: el.getAttribute('aria-label'),
               html: el.outerHTML.substring(0, 200)
             });
           }
        });
        return results;
      });
      
      console.log('Download buttons found in modal/overlay:', JSON.stringify(modalElements, null, 2));
    } else {
      console.log('No video found to click.');
    }

  } catch (err) {
    console.error(err);
  } finally {
    await browser.close();
  }
})();

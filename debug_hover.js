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
    await page.waitForTimeout(10000); // history load

    // Look for the last message
    const lastMessage = page.locator('.chat-message-item').last();
    if (await lastMessage.isVisible()) {
      console.log('Last message found! Hovering over it...');
      await lastMessage.hover();
      await page.waitForTimeout(2000); // Wait for actions to appear
      
      await page.screenshot({ path: 'debug_hover_result.png' });
      
      const elements = await page.evaluate(() => {
        const results = [];
        const all = document.querySelectorAll('button, a, .anticon');
        all.forEach(el => {
          const text = el.innerText || '';
          const html = el.outerHTML;
          if (
            html.toLowerCase().includes('download') || 
            html.toLowerCase().includes('save') || 
            text.toLowerCase().includes('download') ||
            el.getAttribute('aria-label')?.toLowerCase().includes('download')
          ) {
            results.push({
              tag: el.tagName,
              text: text.substring(0, 50),
              className: el.className,
              ariaLabel: el.getAttribute('aria-label'),
              html: html.substring(0, 200)
            });
          }
        });
        return results;
      });
      
      console.log('Potential download elements AFTER HOVER:', JSON.stringify(elements, null, 2));
    } else {
      console.log('No chat messages found.');
    }

  } catch (err) {
    console.error(err);
  } finally {
    await browser.close();
  }
})();

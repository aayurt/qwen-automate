const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const AUTH_STATE_PATH = path.join(__dirname, 'auth_state.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ storageState: AUTH_STATE_PATH });
  const page = await context.newPage();

  try {
    console.log('Navigating to Qwen Chat...');
    await page.goto('https://chat.qwen.ai/');
    
    // Wait for the main container or messages to appear
    await page.waitForSelector('.chat-message-item, .main-content', { timeout: 30000 });
    console.log('Chat loaded. Waiting for any rendering to settle...');
    await page.waitForTimeout(5000);

    // List ALL elements that have 'video' or 'download' in their tag/class/id/text
    const elements = await page.evaluate(() => {
      const results = [];
      const all = document.querySelectorAll('video, a, button, div[role="button"]');
      all.forEach(el => {
        const text = el.innerText || '';
        const html = el.outerHTML;
        if (
          html.toLowerCase().includes('video') || 
          html.toLowerCase().includes('download') || 
          html.toLowerCase().includes('mp4') ||
          text.toLowerCase().includes('download')
        ) {
          results.push({
            tag: el.tagName,
            text: text.substring(0, 50),
            className: el.className,
            ariaLabel: el.getAttribute('aria-label'),
            id: el.id,
            href: el.getAttribute('href')
          });
        }
      });
      return results;
    });

    console.log('Found potential elements:', JSON.stringify(elements, null, 2));

  } catch (err) {
    console.error('Error during debug:', err.message);
  } finally {
    await browser.close();
  }
})();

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
    await page.waitForTimeout(10000); // Load history

    // Find the last video message
    const lastVideo = await page.locator('video').last();
    if (await lastVideo.isVisible()) {
      console.log('Video found! Looking for nearby download buttons...');
      
      // Get the parent container of the video
      const parent = lastVideo.locator('..'); // One level up
      
      // Look for buttons or links in the same message block
      const buttons = await page.evaluate(() => {
        // Find the closest ancestor that looks like a message bubble
        const video = document.querySelector('video:last-of-type');
        if (!video) return [];
        
        let container = video.parentElement;
        while (container && !container.classList.contains('chat-message-item') && container !== document.body) {
          container = container.parentElement;
        }
        
        if (!container) return [{ error: 'Could not find message container' }];
        
        const results = [];
        container.querySelectorAll('button, a').forEach(el => {
          results.push({
            tag: el.tagName,
            text: el.innerText,
            className: el.className,
            ariaLabel: el.getAttribute('aria-label'),
            html: el.outerHTML.substring(0, 200)
          });
        });
        return results;
      });
      
      console.log('Potential download buttons in last message:', JSON.stringify(buttons, null, 2));
    } else {
      console.log('No video found in the chat history.');
    }

  } catch (err) {
    console.error(err);
  } finally {
    await browser.close();
  }
})();

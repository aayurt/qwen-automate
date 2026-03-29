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
    console.log('Navigating to Qwen Chat to find generated video...');
    await page.goto('https://chat.qwen.ai/');
    await page.waitForTimeout(10000); // Give it time to load history

    console.log('Taking screenshot of the chat history...');
    await page.screenshot({ path: 'debug_history.png' });

    // Look for anything that looks like a video or download button
    const html = await page.content();
    fs.writeFileSync('debug_dom_after_gen.html', html);

    // Find all 'a' tags with 'download' attribute or 'button' tags with 'Download' text
    const links = await page.evaluate(() => {
      const results = [];
      document.querySelectorAll('a, button').forEach(el => {
        if (el.innerText.includes('Download') || el.hasAttribute('download')) {
          results.push({
            tag: el.tagName,
            text: el.innerText,
            className: el.className,
            attributes: Array.from(el.attributes).map(a => `${a.name}="${a.value}"`)
          });
        }
      });
      return results;
    });

    console.log('Found potential download elements:', JSON.stringify(links, null, 2));

  } catch (err) {
    console.error(err);
  } finally {
    await browser.close();
  }
})();

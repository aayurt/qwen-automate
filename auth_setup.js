const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const AUTH_STATES_DIR = path.join(__dirname, 'auth_states');

// Ensure the auth_states directory exists
if (!fs.existsSync(AUTH_STATES_DIR)) {
  fs.mkdirSync(AUTH_STATES_DIR);
}

const args = process.argv.slice(2);
const accountName = args[0] || 'default';
const AUTH_STATE_PATH = path.join(AUTH_STATES_DIR, `${accountName}.json`);

(async () => {
  console.log(`Setting up authentication for account: ${accountName}`);
  console.log('Opening browser to chat.qwen.ai...');
  const browser = await chromium.launch({ headless: false }); // Open headed for user login
  const context = await browser.newContext();
  const page = await context.newPage();
  
  await page.goto('https://chat.qwen.ai/auth');
  
  console.log('Please log in manually. The script will wait for you to reach the main chat page.');
  
  // Wait for navigation back to the main chat page (or some element unique to logged-in users)
  await page.waitForURL('https://chat.qwen.ai/', { timeout: 0 }); 
  
  console.log('Login detected. Saving state...');
  
  // Give it a few seconds to fully load cookies/localstorage
  await page.waitForTimeout(5000);
  
  await context.storageState({ path: AUTH_STATE_PATH });
  console.log(`State saved to ${AUTH_STATE_PATH}. You can now use this account in the automation script.`);
  
  await browser.close();
})();

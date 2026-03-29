const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

class RateLimitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RateLimitError';
  }
}

async function generateVideoFromImage(imagePath, prompt, outputName, authStatePath) {
  if (!fs.existsSync(authStatePath)) {
    throw new Error(`Auth state file not found: ${authStatePath}`);
  }

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ storageState: authStatePath });
  const page = await context.newPage();

  try {
    console.log('Navigating to Qwen Chat...');
    await page.goto('https://chat.qwen.ai/');
    await page.waitForTimeout(5000);

    // Click the '+' button to open the menu
    console.log('Clicking the features menu (+)...');
    // The user found .mode-select-open works
    await page.click('.mode-select-open');
    await page.waitForTimeout(1000);

    // Select "Create Video"
    console.log('Selecting "Create Video"...');
    const createVideoBtn = page.getByText('Create Video', { exact: true });
    await createVideoBtn.click();
    await page.waitForTimeout(2000); // Wait for mode to switch

    // In Qwen, we often need to click 'Upload attachment' from the + menu again
    // Trigger the file upload
    console.log('Triggering file upload dialog...');

    // We try to trigger the file chooser by clicking the upload button
    // The user suggested #uploadButton, but we'll also look for the '+' menu as a fallback
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      (async () => {
        // Try the user's selector first
        const userButton = page.locator('#uploadButton');
        if (await userButton.isVisible()) {
          await userButton.click();
        } else {
          // Fallback to the '+' menu flow we verified earlier
          await page.click('.mode-select-open');
          await page.waitForTimeout(1000);
          const uploadBtn = page.getByText('Upload attachment', { exact: false });
          await uploadBtn.click();
        }
      })()
    ]);

    await fileChooser.setFiles(imagePath);

    // Wait for the UI to reflect the upload (look for a thumbnail or removal of upload placeholder)
    console.log('Waiting for upload to be processed by UI...');
    await page.waitForTimeout(10000);

    // Take a screenshot to verify upload state
    await page.screenshot({ path: `verify/upload_verify_${outputName.split('.')[0]}.png` });

    // Enter the prompt
    console.log(`Entering prompt: ${prompt}...`);
    // Selector from debug DOM: .message-input-textarea
    const textarea = page.locator('.message-input-textarea');
    await textarea.fill(prompt);
    await page.waitForTimeout(1000);

    // Click Generate/Send button
    console.log('Starting video generation...');
    const sendButton = page.locator('.omni-button-content-btn');
    if (await sendButton.isVisible()) {
      await sendButton.click();
    } else {
      await page.keyboard.press('Enter');
    }

    // Check for rate limit or usage limit messages immediately after sending
    await page.waitForTimeout(2000);
    const limitMessages = [
      'reached the daily usage limit',
      'Rate limit reached',
      'Usage exceeded',
      'quota exceeded'
    ];

    const pageContent = await page.content();
    for (const msg of limitMessages) {
      if (pageContent.includes(msg)) {
        console.log(`Rate limit detected: "${msg}"`);
        throw new RateLimitError(`Rate limit hit: ${msg}`);
      }
    }

    // Wait for the video to generate.
    console.log('Waiting for video generation to complete (this may take a few minutes)...');

    let downloadLink = null;
    const startTime = Date.now();
    const TIMEOUT = 600000; // 10 minutes

    while (Date.now() - startTime < TIMEOUT) {
      // Look for the specific Qwen video container
      const videoLocator = page.locator('div.qwen-video').last();
      const videoFound = await videoLocator.count() > 0;

      if (videoFound) {
        // Check if modal is already open
        const isModalOpen = await page.locator('div.qwen-video-viewer-content-close').isVisible();

        if (!isModalOpen) {
          console.log('Video detected! Clicking qwen-video to open preview...');
          try {
            await videoLocator.click({ timeout: 5000 });
            await page.waitForTimeout(3000); // Wait for modal
          } catch (err) {
            console.log('Failed to click video container, retrying...');
          }
        }

        // Search for the specific toolbar item with "Download" text
        const downloadBtn = page.locator('div.qwen-media-preview-toolbar-item').filter({ hasText: 'Download' }).last();

        if (await downloadBtn.isVisible()) {
          downloadLink = downloadBtn;
          console.log('Download button found in qwen-media-preview-toolbar!');
          break;
        }
      }

      await page.waitForTimeout(5000);
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      if (elapsed % 60 === 0) console.log(`Still waiting... ${elapsed}s elapsed.`);
    }

    if (!downloadLink) {
      throw new Error('Video generation timed out or specific Qwen download button not found.');
    }

    console.log('Attempting download from Qwen modal...');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      downloadLink.click()
    ]);

    // Close the modal using the specific close button class
    const closeBtn = page.locator('div.qwen-video-viewer-content-close');
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
      await page.waitForTimeout(1000);
    } else {
      await page.keyboard.press('Escape');
    }

    const outputPath = path.join(__dirname, 'outputs', outputName);
    if (!fs.existsSync(path.join(__dirname, 'outputs'))) {
      fs.mkdirSync(path.join(__dirname, 'outputs'));
    }

    await download.saveAs(outputPath);
    console.log(`Video saved to: ${outputPath}`);

    return outputPath;

  } catch (error) {
    console.error('An error occurred during automation:', error);
    // Optionally capture a screenshot for debugging
    await page.screenshot({ path: 'error_screenshot.png' });
    throw error;
  } finally {
    await browser.close();
  }
}

// Example usage if run directly
if (require.main === module) {
  const args = process.argv.slice(2);
  const img = args[0] || 'input.jpg';
  const p = args[1] || 'Describe motion for the image';
  const out = args[2] || 'video_output.mp4';
  const auth = args[3] || path.join(__dirname, 'auth_states', 'default.json');

  if (fs.existsSync(img)) {
    generateVideoFromImage(img, p, out, auth).catch(err => {
      console.error(err);
      process.exit(1);
    });
  } else {
    console.log('Usage: node qwen_automate.js <image_path> <prompt> <output_name> <auth_state_path>');
    console.log('Please provide a valid image path.');
  }
}

module.exports = { generateVideoFromImage, RateLimitError };

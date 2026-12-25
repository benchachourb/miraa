'use strict';
const { chromium } = require('playwright');
const checks = require('./checks');

const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } };

// The visible screen around the element, with the element outlined. Element screenshots are cut off
// on right-to-left pages that scroll sideways, so the clip is worked out from the screen itself.
async function picture(page, id) {
  // Without this, screenshot coordinates shift on right-to-left pages that scroll sideways.
  const still = await page.addStyleTag({ content: 'html,body{overflow-x:hidden!important}' });
  const clip = await page.evaluate((key) => {
    const el = document.querySelector(`[data-miraa="${key}"]`);
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    el.style.outline = '3px solid #c4453a';
    const r = el.getBoundingClientRect(), top = Math.max(0, r.top - 20);
    return { x: 0, y: top, width: innerWidth, height: Math.min(innerHeight, r.bottom + 20) - top };
  }, id);
  try {
    return (await page.screenshot({ clip, timeout: 5000 })).toString('base64');
  } finally {
    await page.evaluate((key) => { document.querySelector(`[data-miraa="${key}"]`).style.outline = ''; }, id);
    await still.evaluate((tag) => tag.remove());
  }
}

async function scan(urls, { sizes = Object.keys(SIZES), shots = true, waitFor, waitTimeout = 30000 } = {}) {
  const browser = await chromium.launch();
  const results = [];
  try {
    for (const url of urls) {
      for (const size of sizes) {
        const page = await browser.newPage({ viewport: SIZES[size] });
        try {
          const response = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
          if (response && response.status() >= 400) throw new Error(`HTTP ${response.status()}`);
          if (waitFor) {
            // Any visible match, because the first one in the page may be a hidden template.
            await page.locator(`css=${waitFor}`).filter({ visible: true }).first().waitFor({ timeout: waitTimeout }).catch((error) => {
              throw error.name === 'TimeoutError' ? new Error(`nothing visible matched ${waitFor} after ${waitTimeout / 1000} seconds`) : error;
            });
          }
          await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
          await page.evaluate(() => document.fonts.ready);
          const findings = await page.evaluate(checks);
          if (shots) {
            for (const f of findings) {
              if (f.tag.startsWith('body')) continue;
              f.shot = await picture(page, f.id).catch(() => undefined);
            }
          }
          results.push({ url, size, findings });
        } catch (error) {
          results.push({ url, size, findings: [], failed: error.message.split('\n')[0] });
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  return results;
}
module.exports = { scan, SIZES };

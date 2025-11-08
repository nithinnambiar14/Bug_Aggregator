// backend/src/scrapers/base-scraper.js
const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

class BaseScraper {
  constructor(platformName) {
    this.platformName = platformName;
    this.browser = null;
    this.page = null;
  }

  async init() {
    this.browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu',
        '--window-size=1920x1080'
      ]
    });
    
    this.page = await this.browser.newPage();
    
    // Set user agent to avoid detection
    await this.page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
    
    // Set viewport
    await this.page.setViewport({ width: 1920, height: 1080 });
    
    console.log(`✅ ${this.platformName} scraper initialized`);
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log(`🔒 ${this.platformName} scraper closed`);
    }
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async waitForSelector(selector, timeout = 30000) {
    try {
      await this.page.waitForSelector(selector, { timeout });
      return true;
    } catch (error) {
      console.error(`Timeout waiting for selector: ${selector}`);
      return false;
    }
  }

  async screenshot(name) {
    if (process.env.NODE_ENV === 'development') {
      try {
        const screenshotsDir = path.join(process.cwd(), 'screenshots');
        
        // Create screenshots directory if it doesn't exist
        try {
          await fs.access(screenshotsDir);
        } catch {
          await fs.mkdir(screenshotsDir, { recursive: true });
        }
        
        const screenshotPath = path.join(screenshotsDir, `${this.platformName}_${name}_${Date.now()}.png`);
        await this.page.screenshot({ 
          path: screenshotPath,
          fullPage: true 
        });
      } catch (error) {
        // Don't fail the scrape if screenshot fails
        console.warn(`⚠️ Screenshot failed: ${error.message}`);
      }
    }
  }

  // Abstract method - to be implemented by child classes
  async scrape(source, destination, date) {
    throw new Error('scrape() method must be implemented by child class');
  }

  // Common parsing utilities
  parsePrice(priceStr) {
    if (!priceStr) return null;
    const cleaned = priceStr.replace(/[^\d.]/g, '');
    return parseFloat(cleaned) || null;
  }

  parseTime(timeStr) {
    if (!timeStr) return null;
    return timeStr.trim();
  }

  parseDuration(durationStr) {
    if (!durationStr) return null;
    return durationStr.trim();
  }

  normalizeCity(cityName) {
    return cityName
      .trim()
      .toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  async handleCaptcha() {
    // Placeholder for CAPTCHA handling
    console.warn('⚠️ CAPTCHA detected - manual intervention may be needed');
    await this.delay(5000);
  }

  async retryWithBackoff(fn, maxRetries = 3) {
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        const delay = Math.pow(2, i) * 1000;
        console.log(`Retry ${i + 1}/${maxRetries} after ${delay}ms`);
        await this.delay(delay);
      }
    }
  }
}

module.exports = BaseScraper;
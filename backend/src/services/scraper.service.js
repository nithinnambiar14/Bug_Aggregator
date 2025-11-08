// backend/src/services/scraper.service.js
const RedBusScraper = require('../scrapers/redbus-scraper');
const Bus = require('../models/bus.model');

class ScraperService {
  constructor() {
    this.scrapers = {
      redbus: new RedBusScraper(),
      // abhibus: new AbhiBusScraper(), // Add later
      // makemytrip: new MakeMyTripScraper(), // Add later
    };
    this.activeScrapers = ['redbus']; // Which scrapers to use
  }

  // Scrape all platforms for a route
  async scrapeAllPlatforms(source, destination, date) {
    console.log(`\n🔍 Starting scrape for: ${source} → ${destination} on ${date}`);
    console.log(`📱 Active platforms: ${this.activeScrapers.join(', ')}\n`);

    const results = {
      success: [],
      failed: [],
      totalBuses: 0
    };

    // Run scrapers in parallel
    const scrapePromises = this.activeScrapers.map(async (platform) => {
      try {
        console.log(`\n▶️  Starting ${platform} scraper...`);
        const scraper = this.scrapers[platform];
        const buses = await scraper.scrape(source, destination, date);
        
        results.success.push({
          platform,
          count: buses.length
        });
        results.totalBuses += buses.length;
        
        console.log(`✅ ${platform}: Found ${buses.length} buses\n`);
        return { platform, buses };
      } catch (error) {
        console.error(`❌ ${platform} failed:`, error.message);
        results.failed.push({
          platform,
          error: error.message
        });
        return { platform, buses: [], error: error.message };
      }
    });

    await Promise.all(scrapePromises);

    console.log('\n📊 Scraping Summary:');
    console.log(`   ✅ Successful: ${results.success.length}`);
    console.log(`   ❌ Failed: ${results.failed.length}`);
    console.log(`   🚌 Total buses found: ${results.totalBuses}\n`);

    return results;
  }

  // Scrape single platform
  async scrapePlatform(platform, source, destination, date) {
    if (!this.scrapers[platform]) {
      throw new Error(`Platform "${platform}" not supported`);
    }

    const scraper = this.scrapers[platform];
    return await scraper.scrape(source, destination, date);
  }

  // Check if data exists before scraping
  async needsScraping(source, destination, date) {
    const journeyDate = new Date(date);
    const existingBuses = await Bus.find({
      source: new RegExp(source, 'i'),
      destination: new RegExp(destination, 'i'),
      journeyDate: {
        $gte: journeyDate,
        $lt: new Date(journeyDate.getTime() + 24 * 60 * 60 * 1000)
      },
      scrapedAt: {
        $gte: new Date(Date.now() - 30 * 60 * 1000) // Scraped in last 30 minutes
      }
    });

    return existingBuses.length === 0;
  }

  // Smart scrape - only if needed
  async smartScrape(source, destination, date) {
    const needs = await this.needsScraping(source, destination, date);
    
    if (!needs) {
      console.log('ℹ️  Fresh data already exists, skipping scrape');
      return {
        skipped: true,
        message: 'Data already scraped recently'
      };
    }

    return await this.scrapeAllPlatforms(source, destination, date);
  }

  // Clear old scraped data (older than 24 hours)
  async clearOldData() {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const result = await Bus.deleteMany({
      scrapedAt: { $lt: yesterday }
    });
    
    console.log(`🗑️  Cleared ${result.deletedCount} old bus records`);
    return result.deletedCount;
  }

  // Get scraping statistics
  async getStats() {
    const stats = await Bus.aggregate([
      {
        $group: {
          _id: '$platform',
          count: { $sum: 1 },
          avgPrice: { $avg: '$basePrice' },
          minPrice: { $min: '$basePrice' },
          maxPrice: { $max: '$basePrice' }
        }
      }
    ]);

    const totalBuses = await Bus.countDocuments();
    const recentBuses = await Bus.countDocuments({
      scrapedAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) }
    });

    return {
      totalBuses,
      recentBuses,
      byPlatform: stats
    };
  }
}

module.exports = new ScraperService();
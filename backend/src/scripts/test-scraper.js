// backend/src/scripts/test-scraper.js
require('dotenv').config();
const mongoose = require('mongoose');
const scraperService = require('../services/scraper.service');

async function testScraper() {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Test parameters
    const source = 'Bangalore';
    const destination = 'Mumbai';
    const date = '2024-12-15'; // Use future date

    console.log('🧪 Testing RedBus Scraper');
    console.log(`📍 Route: ${source} → ${destination}`);
    console.log(`📅 Date: ${date}\n`);

    // Run scraper
    const result = await scraperService.scrapeAllPlatforms(source, destination, date);

    console.log('\n✅ Test completed!');
    console.log('Results:', JSON.stringify(result, null, 2));

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

testScraper();
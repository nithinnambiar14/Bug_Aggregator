require('dotenv').config();
const mongoose = require('mongoose');
const City = require('./src/models/city.model');

async function testCitySearch() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/busscanner');
    console.log('✅ Connected');
    
    const cities = await City.find({
      $or: [
        { name: new RegExp('ban', 'i') },
        { state: new RegExp('ban', 'i') }
      ],
      isActive: true
    }).limit(10);
    
    console.log('🏙️ Found cities:', cities.length);
    console.log(cities.map(c => c.name));
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testCitySearch();
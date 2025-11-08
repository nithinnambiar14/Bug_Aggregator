require('dotenv').config();
const mongoose = require('mongoose');
const City = require('../models/city.model');

const indianCities = [
  { name: "Mumbai", state: "Maharashtra", aliases: ["Bombay"], popularity: 100 },
  { name: "Delhi", state: "Delhi", aliases: ["New Delhi"], popularity: 100 },
  { name: "Bangalore", state: "Karnataka", aliases: ["Bengaluru"], popularity: 100 },
  { name: "Hyderabad", state: "Telangana", aliases: [], popularity: 95 },
  { name: "Ahmedabad", state: "Gujarat", aliases: [], popularity: 90 },
  { name: "Chennai", state: "Tamil Nadu", aliases: ["Madras"], popularity: 95 },
  { name: "Kolkata", state: "West Bengal", aliases: ["Calcutta"], popularity: 95 },
  { name: "Pune", state: "Maharashtra", aliases: [], popularity: 90 },
  { name: "Jaipur", state: "Rajasthan", aliases: [], popularity: 85 },
  { name: "Surat", state: "Gujarat", aliases: [], popularity: 80 },
  { name: "Lucknow", state: "Uttar Pradesh", aliases: [], popularity: 80 },
  { name: "Kanpur", state: "Uttar Pradesh", aliases: [], popularity: 75 },
  { name: "Nagpur", state: "Maharashtra", aliases: [], popularity: 75 },
  { name: "Indore", state: "Madhya Pradesh", aliases: [], popularity: 80 },
  { name: "Thane", state: "Maharashtra", aliases: [], popularity: 70 },
  { name: "Bhopal", state: "Madhya Pradesh", aliases: [], popularity: 75 },
  { name: "Visakhapatnam", state: "Andhra Pradesh", aliases: ["Vizag"], popularity: 75 },
  { name: "Patna", state: "Bihar", aliases: [], popularity: 75 },
  { name: "Vadodara", state: "Gujarat", aliases: ["Baroda"], popularity: 70 },
  { name: "Ghaziabad", state: "Uttar Pradesh", aliases: [], popularity: 65 },
  { name: "Ludhiana", state: "Punjab", aliases: [], popularity: 70 },
  { name: "Agra", state: "Uttar Pradesh", aliases: [], popularity: 75 },
  { name: "Nashik", state: "Maharashtra", aliases: [], popularity: 65 },
  { name: "Faridabad", state: "Haryana", aliases: [], popularity: 60 },
  { name: "Meerut", state: "Uttar Pradesh", aliases: [], popularity: 60 },
  { name: "Rajkot", state: "Gujarat", aliases: [], popularity: 65 },
  { name: "Varanasi", state: "Uttar Pradesh", aliases: ["Benares", "Kashi"], popularity: 80 },
  { name: "Srinagar", state: "Jammu and Kashmir", aliases: [], popularity: 70 },
  { name: "Aurangabad", state: "Maharashtra", aliases: [], popularity: 60 },
  { name: "Dhanbad", state: "Jharkhand", aliases: [], popularity: 55 },
  { name: "Amritsar", state: "Punjab", aliases: [], popularity: 75 },
  { name: "Allahabad", state: "Uttar Pradesh", aliases: ["Prayagraj"], popularity: 70 },
  { name: "Ranchi", state: "Jharkhand", aliases: [], popularity: 65 },
  { name: "Howrah", state: "West Bengal", aliases: [], popularity: 60 },
  { name: "Coimbatore", state: "Tamil Nadu", aliases: [], popularity: 70 },
  { name: "Jabalpur", state: "Madhya Pradesh", aliases: [], popularity: 60 },
  { name: "Gwalior", state: "Madhya Pradesh", aliases: [], popularity: 60 },
  { name: "Vijayawada", state: "Andhra Pradesh", aliases: [], popularity: 65 },
  { name: "Jodhpur", state: "Rajasthan", aliases: [], popularity: 65 },
  { name: "Madurai", state: "Tamil Nadu", aliases: [], popularity: 65 },
  { name: "Raipur", state: "Chhattisgarh", aliases: [], popularity: 60 },
  { name: "Kota", state: "Rajasthan", aliases: [], popularity: 60 },
  { name: "Chandigarh", state: "Chandigarh", aliases: [], popularity: 75 },
  { name: "Guwahati", state: "Assam", aliases: [], popularity: 65 },
  { name: "Solapur", state: "Maharashtra", aliases: [], popularity: 50 },
  { name: "Hubli", state: "Karnataka", aliases: ["Hubballi"], popularity: 55 },
  { name: "Mysore", state: "Karnataka", aliases: ["Mysuru"], popularity: 70 },
  { name: "Tiruchirappalli", state: "Tamil Nadu", aliases: ["Trichy"], popularity: 60 },
  { name: "Bareilly", state: "Uttar Pradesh", aliases: [], popularity: 50 },
  { name: "Aligarh", state: "Uttar Pradesh", aliases: [], popularity: 55 },
  { name: "Jalandhar", state: "Punjab", aliases: [], popularity: 55 },
  { name: "Bhubaneswar", state: "Odisha", aliases: [], popularity: 65 },
  { name: "Salem", state: "Tamil Nadu", aliases: [], popularity: 55 },
  { name: "Warangal", state: "Telangana", aliases: [], popularity: 50 },
  { name: "Guntur", state: "Andhra Pradesh", aliases: [], popularity: 55 },
  { name: "Gorakhpur", state: "Uttar Pradesh", aliases: [], popularity: 55 },
  { name: "Bikaner", state: "Rajasthan", aliases: [], popularity: 55 },
  { name: "Amravati", state: "Maharashtra", aliases: [], popularity: 50 },
  { name: "Noida", state: "Uttar Pradesh", aliases: [], popularity: 70 },
  { name: "Jamshedpur", state: "Jharkhand", aliases: [], popularity: 60 },
  { name: "Bhilai", state: "Chhattisgarh", aliases: [], popularity: 50 },
  { name: "Cuttack", state: "Odisha", aliases: [], popularity: 55 },
  { name: "Kochi", state: "Kerala", aliases: ["Cochin"], popularity: 75 },
  { name: "Bhavnagar", state: "Gujarat", aliases: [], popularity: 50 },
  { name: "Dehradun", state: "Uttarakhand", aliases: [], popularity: 65 },
  { name: "Asansol", state: "West Bengal", aliases: [], popularity: 50 },
  { name: "Nanded", state: "Maharashtra", aliases: [], popularity: 50 },
  { name: "Kolhapur", state: "Maharashtra", aliases: [], popularity: 55 },
  { name: "Ajmer", state: "Rajasthan", aliases: [], popularity: 60 },
  { name: "Jamnagar", state: "Gujarat", aliases: [], popularity: 50 },
  { name: "Ujjain", state: "Madhya Pradesh", aliases: [], popularity: 55 },
  { name: "Siliguri", state: "West Bengal", aliases: [], popularity: 55 },
  { name: "Jhansi", state: "Uttar Pradesh", aliases: [], popularity: 50 },
  { name: "Jammu", state: "Jammu and Kashmir", aliases: [], popularity: 60 },
  { name: "Mangalore", state: "Karnataka", aliases: ["Mangaluru"], popularity: 60 },
  { name: "Erode", state: "Tamil Nadu", aliases: [], popularity: 50 },
  { name: "Belgaum", state: "Karnataka", aliases: ["Belagavi"], popularity: 50 },
  { name: "Udaipur", state: "Rajasthan", aliases: [], popularity: 65 },
  { name: "Tirupati", state: "Andhra Pradesh", aliases: [], popularity: 60 },
  { name: "Kozhikode", state: "Kerala", aliases: ["Calicut"], popularity: 60 },
  { name: "Kurnool", state: "Andhra Pradesh", aliases: [], popularity: 50 },
  { name: "Rajahmundry", state: "Andhra Pradesh", aliases: [], popularity: 50 },
  { name: "Agartala", state: "Tripura", aliases: [], popularity: 50 },
  { name: "Bhagalpur", state: "Bihar", aliases: [], popularity: 45 },
  { name: "Latur", state: "Maharashtra", aliases: [], popularity: 45 },
  { name: "Dhule", state: "Maharashtra", aliases: [], popularity: 40 },
  { name: "Ahmednagar", state: "Maharashtra", aliases: [], popularity: 45 },
  { name: "Mathura", state: "Uttar Pradesh", aliases: [], popularity: 55 },
  { name: "Kollam", state: "Kerala", aliases: [], popularity: 50 },
  { name: "Thrissur", state: "Kerala", aliases: [], popularity: 55 },
  { name: "Alwar", state: "Rajasthan", aliases: [], popularity: 50 },
  { name: "Panipat", state: "Haryana", aliases: [], popularity: 50 },
  { name: "Darbhanga", state: "Bihar", aliases: [], popularity: 45 },
  { name: "Aizawl", state: "Mizoram", aliases: [], popularity: 45 },
  { name: "Karnal", state: "Haryana", aliases: [], popularity: 50 },
  { name: "Bathinda", state: "Punjab", aliases: [], popularity: 45 },
  { name: "Imphal", state: "Manipur", aliases: [], popularity: 50 },
  { name: "Hapur", state: "Uttar Pradesh", aliases: [], popularity: 40 },
  { name: "Bharatpur", state: "Rajasthan", aliases: [], popularity: 45 },
  { name: "Puducherry", state: "Puducherry", aliases: ["Pondicherry"], popularity: 55 },
  { name: "Sikar", state: "Rajasthan", aliases: [], popularity: 40 },
  { name: "Thanjavur", state: "Tamil Nadu", aliases: [], popularity: 50 },
  { name: "Navi Mumbai", state: "Maharashtra", aliases: [], popularity: 65 },
  { name: "Ambala", state: "Haryana", aliases: [], popularity: 45 },
  { name: "Vellore", state: "Tamil Nadu", aliases: [], popularity: 50 },
  { name: "Panvel", state: "Maharashtra", aliases: [], popularity: 50 },
  { name: "Alappuzha", state: "Kerala", aliases: ["Alleppey"], popularity: 55 },
  { name: "Kottayam", state: "Kerala", aliases: [], popularity: 50 },
  { name: "Shimla", state: "Himachal Pradesh", aliases: [], popularity: 65 },
  { name: "Udupi", state: "Karnataka", aliases: [], popularity: 50 },
  { name: "Gandhinagar", state: "Gujarat", aliases: [], popularity: 50 },
  { name: "Dibrugarh", state: "Assam", aliases: [], popularity: 45 },
  { name: "Jorhat", state: "Assam", aliases: [], popularity: 40 },
  { name: "Hoshiarpur", state: "Punjab", aliases: [], popularity: 35 }
];

async function seedCities() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing cities
    await City.deleteMany({});
    console.log('🗑️  Cleared existing cities');

    // Insert new cities
    await City.insertMany(indianCities);
    console.log(`✅ Seeded ${indianCities.length} cities`);

    console.log('✅ Seeding completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seedCities();
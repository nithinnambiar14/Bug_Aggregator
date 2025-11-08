 // backend/src/models/city.model.js
const mongoose = require('mongoose');

const citySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    index: true
  },
  state: {
    type: String,
    required: true
  },
  aliases: [String], // Alternative names (e.g., Bengaluru/Bangalore)
  isActive: {
    type: Boolean,
    default: true
  },
  popularity: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Text index for efficient searching
citySchema.index({ name: 'text', state: 'text', aliases: 'text' });

// Compound index for faster lookups
citySchema.index({ name: 1, state: 1 });

const City = mongoose.model('City', citySchema);

module.exports = City;
const mongoose = require('mongoose');

const busSchema = new mongoose.Schema({
  routeNumber: {
    type: String,
    required: true,
    trim: true
  },
  from: {
    type: String,
    required: true,
    trim: true
  },
  to: {
    type: String,
    required: true,
    trim: true
  },
  departureTime: {
    type: String,
    required: true
  },
  arrivalTime: {
    type: String,
    required: true
  },
  duration: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  operator: {
    type: String,
    required: true,
    trim: true
  },
  busType: {
    type: String,
    enum: ['AC', 'Non-AC', 'Sleeper', 'Semi-Sleeper'],
    default: 'Non-AC'
  },
  availableSeats: {
    type: Number,
    default: 0
  },
  amenities: [{
    type: String
  }],
  source: {
    type: String,
    required: true,
    trim: true
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better search performance
busSchema.index({ from: 1, to: 1, departureTime: 1 });
busSchema.index({ routeNumber: 1 });

module.exports = mongoose.model('Bus', busSchema);


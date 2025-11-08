const Bus = require('../models/bus.model');

// Get all buses
const getAllBuses = async (req, res) => {
  try {
    const buses = await Bus.find().sort({ departureTime: 1 });
    res.json({
      success: true,
      count: buses.length,
      data: buses
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch buses',
      message: error.message
    });
  }
};

// Get bus by ID
const getBusById = async (req, res) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      return res.status(404).json({
        success: false,
        error: 'Bus not found'
      });
    }
    res.json({
      success: true,
      data: bus
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bus',
      message: error.message
    });
  }
};

// Search buses
const searchBuses = async (req, res) => {
  try {
    const { from, to, date, sortBy = 'departureTime' } = req.query;
    
    if (!from || !to) {
      return res.status(400).json({
        success: false,
        error: 'From and To locations are required'
      });
    }

    const query = {
      from: { $regex: from, $options: 'i' },
      to: { $regex: to, $options: 'i' }
    };

    // If date is provided, filter by date
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      
      query.departureTime = {
        $gte: startDate,
        $lt: endDate
      };
    }

    const buses = await Bus.find(query).sort({ [sortBy]: 1 });
    
    res.json({
      success: true,
      count: buses.length,
      data: buses
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to search buses',
      message: error.message
    });
  }
};

// Create new bus
const createBus = async (req, res) => {
  try {
    const bus = new Bus(req.body);
    await bus.save();
    res.status(201).json({
      success: true,
      data: bus
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: 'Failed to create bus',
      message: error.message
    });
  }
};

// Update bus
const updateBus = async (req, res) => {
  try {
    const bus = await Bus.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!bus) {
      return res.status(404).json({
        success: false,
        error: 'Bus not found'
      });
    }
    
    res.json({
      success: true,
      data: bus
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: 'Failed to update bus',
      message: error.message
    });
  }
};

// Delete bus
const deleteBus = async (req, res) => {
  try {
    const bus = await Bus.findByIdAndDelete(req.params.id);
    
    if (!bus) {
      return res.status(404).json({
        success: false,
        error: 'Bus not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Bus deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to delete bus',
      message: error.message
    });
  }
};

module.exports = {
  getAllBuses,
  getBusById,
  searchBuses,
  createBus,
  updateBus,
  deleteBus
};


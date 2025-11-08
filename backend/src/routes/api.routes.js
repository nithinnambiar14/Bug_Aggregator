// backend/src/routes/api.routes.js
const express = require('express');
const router = express.Router();
const Bus = require('../models/bus.model');
const City = require('../models/city.model');
const cache = require('../utils/cache');
const scraperService = require('../services/scraper.service');

// Search buses
router.get('/search', async (req, res) => {
  try {
    const { source, destination, date } = req.query;
    
    if (!source || !destination || !date) {
      return res.status(400).json({ 
        error: 'Missing required parameters: source, destination, date' 
      });
    }

    // Check cache first
    const cacheKey = `search:${source}:${destination}:${date}`;
    const cachedResults = await cache.get(cacheKey);
    
    if (cachedResults) {
      console.log('✅ Returning cached results');
      return res.json({
        source: 'cache',
        data: JSON.parse(cachedResults)
      });
    }

    // Query database (align with current Bus schema fields)
    const rawBuses = await Bus.find({
      from: new RegExp(source, 'i'),
      to: new RegExp(destination, 'i')
    })
    .sort({ price: 1 })
    .limit(100);

    // Normalize to frontend's expected shape
    const buses = rawBuses.map((b) => ({
      busName: b.routeNumber,
      operatorName: b.operator,
      busType: b.busType,
      platform: 'internal',
      departureTime: b.departureTime,
      arrivalTime: b.arrivalTime,
      duration: b.duration,
      basePrice: b.price,
      discountedPrice: null,
      availableSeats: b.availableSeats,
      source: b.from,
      destination: b.to,
    }));

    // Group by platform for comparison
    const grouped = buses.reduce((acc, bus) => {
      if (!acc[bus.platform]) {
        acc[bus.platform] = [];
      }
      acc[bus.platform].push(bus);
      return acc;
    }, {});

    const result = {
      total: buses.length,
      buses,
      byPlatform: grouped,
      searchParams: { source, destination, date }
    };

    // Cache results for 5 minutes
    await cache.set(cacheKey, JSON.stringify(result), 300);

    res.json({
      source: 'database',
      data: result
    });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search buses' });
  }
});

// Get cheapest option across platforms
router.get('/cheapest', async (req, res) => {
  try {
    const { source, destination, date } = req.query;
    
    if (!source || !destination || !date) {
      return res.status(400).json({ 
        error: 'Missing required parameters' 
      });
    }

    const journeyDate = new Date(date);
    const cheapestBus = await Bus.findOne({
      source: new RegExp(source, 'i'),
      destination: new RegExp(destination, 'i'),
      journeyDate: {
        $gte: journeyDate,
        $lt: new Date(journeyDate.getTime() + 24 * 60 * 60 * 1000)
      },
      isActive: true
    })
    .sort({ basePrice: 1 })
    .limit(1);

    if (!cheapestBus) {
      return res.status(404).json({ 
        message: 'No buses found for this route' 
      });
    }

    res.json({ cheapest: cheapestBus });

  } catch (error) {
    console.error('Cheapest search error:', error);
    res.status(500).json({ error: 'Failed to find cheapest bus' });
  }
});

// Get popular routes
router.get('/popular-routes', async (req, res) => {
  try {
    const popularRoutes = await Bus.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: {
            source: '$source',
            destination: '$destination'
          },
          count: { $sum: 1 },
          minPrice: { $min: '$basePrice' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      },
      {
        $project: {
          _id: 0,
          source: '$_id.source',
          destination: '$_id.destination',
          busCount: '$count',
          startingPrice: '$minPrice'
        }
      }
    ]);

    res.json({ routes: popularRoutes });

  } catch (error) {
    console.error('Popular routes error:', error);
    res.status(500).json({ error: 'Failed to fetch popular routes' });
  }
});

// Trigger manual scraping (for testing)
router.post('/scrape', async (req, res) => {
  try {
    const { source, destination, date } = req.body;
    
    if (!source || !destination || !date) {
      return res.status(400).json({ 
        error: 'Missing required parameters: source, destination, date' 
      });
    }

    // Trigger the scraper service to scrape all active platforms
    const summary = await scraperService.scrapeAllPlatforms(source, destination, date);

    res.json({ 
      message: 'Scraping completed',
      summary
    });

  } catch (error) {
    console.error('Scrape trigger error:', error);
    res.status(500).json({ error: 'Failed to initiate scraping' });
  }
});

// Get cities with autocomplete
router.get('/cities', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.length < 2) {
      return res.status(400).json({ 
        error: 'Query parameter "q" must be at least 2 characters' 
      });
    }

    // Check cache first
    const cacheKey = `cities:${q.toLowerCase()}`;
    const cachedCities = await cache.get(cacheKey);
    
    if (cachedCities) {
      return res.json({
        source: 'cache',
        cities: JSON.parse(cachedCities)
      });
    }

    // Search cities using text index or regex
    const cities = await City.find({
      $or: [
        { name: new RegExp(q, 'i') },
        { state: new RegExp(q, 'i') },
        { aliases: new RegExp(q, 'i') }
      ],
      isActive: true
    })
    .sort({ popularity: -1, name: 1 })
    .limit(10)
    .select('name state aliases');

    // Cache results for 1 hour
    await cache.set(cacheKey, JSON.stringify(cities), 3600);

    res.json({
      source: 'database',
      cities
    });

  } catch (error) {
    console.error('Cities search error:', error);
    res.status(500).json({ error: 'Failed to search cities' });
  }
});

// Get all popular cities
router.get('/cities/popular', async (req, res) => {
  try {
    const cacheKey = 'cities:popular';
    const cachedCities = await cache.get(cacheKey);
    
    if (cachedCities) {
      return res.json({
        source: 'cache',
        cities: JSON.parse(cachedCities)
      });
    }

    const cities = await City.find({ isActive: true })
      .sort({ popularity: -1 })
      .limit(20)
      .select('name state');

    // Cache for 24 hours
    await cache.set(cacheKey, JSON.stringify(cities), 86400);

    res.json({
      source: 'database',
      cities
    });

  } catch (error) {
    console.error('Popular cities error:', error);
    res.status(500).json({ error: 'Failed to fetch popular cities' });
  }
});

module.exports = router;
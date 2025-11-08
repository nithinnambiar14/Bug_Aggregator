// backend/src/utils/cache.js
const Redis = require('ioredis');

let redis;

// Initialize Redis connection
const initRedis = () => {
  if (redis) return redis;

  try {
    redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      retryStrategy(times) {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
      lazyConnect: true, // Don't connect immediately
    });

    redis.on('connect', () => {
      console.log('✅ Redis connected');
    });

    redis.on('error', (err) => {
      console.error('❌ Redis error:', err.message);
    });

    // Try to connect
    redis.connect().catch(err => {
      console.log('⚠️ Redis not available, continuing without cache');
    });

    return redis;
  } catch (error) {
    console.error('Failed to initialize Redis:', error.message);
    return null;
  }
};

const getRedisClient = () => {
  if (!redis) {
    redis = initRedis();
  }
  return redis;
};

// Cache operations
const cache = {
  async get(key) {
    const client = getRedisClient();
    if (!client) return null;
    
    try {
      const value = await client.get(key);
      return value;
    } catch (error) {
      console.error('Cache get error:', error.message);
      return null;
    }
  },

  async set(key, value, ttl = 300) {
    const client = getRedisClient();
    if (!client) return false;
    
    try {
      if (ttl) {
        await client.setex(key, ttl, value);
      } else {
        await client.set(key, value);
      }
      return true;
    } catch (error) {
      console.error('Cache set error:', error.message);
      return false;
    }
  },

  async del(key) {
    const client = getRedisClient();
    if (!client) return false;
    
    try {
      await client.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error.message);
      return false;
    }
  },

  async clearPattern(pattern) {
    const client = getRedisClient();
    if (!client) return false;
    
    try {
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(...keys);
      }
      return true;
    } catch (error) {
      console.error('Cache clear pattern error:', error.message);
      return false;
    }
  },

  async exists(key) {
    const client = getRedisClient();
    if (!client) return false;
    
    try {
      const result = await client.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error.message);
      return false;
    }
  }
};

module.exports = cache;
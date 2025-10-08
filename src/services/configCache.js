/**
 * Configuration Cache Service
 * Provides in-memory caching for frequently accessed configuration data
 * to improve performance and reduce database queries
 */

class ConfigurationCache {
  constructor() {
    this.cache = new Map();
    this.cacheTTL = 5 * 60 * 1000; // 5 minutes in milliseconds
  }

  /**
   * Get cached configuration or null if expired/not found
   * @param {string} key - Cache key (e.g., 'structured_config', 'kitty_config')
   * @returns {Object|null} Cached data or null
   */
  get(key) {
    const cached = this.cache.get(key);
    if (!cached) return null;

    const now = Date.now();
    if (now > cached.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Set configuration in cache with TTL
   * @param {string} key - Cache key
   * @param {Object} data - Data to cache
   * @param {number} [ttl] - Time to live in milliseconds (optional, uses default)
   */
  set(key, data, ttl = this.cacheTTL) {
    const expiresAt = Date.now() + ttl;
    this.cache.set(key, {
      data: JSON.parse(JSON.stringify(data)), // Deep clone to prevent mutations
      expiresAt,
      createdAt: Date.now(),
    });
  }

  /**
   * Invalidate specific cache key
   * @param {string} key - Cache key to invalidate
   */
  invalidate(key) {
    this.cache.delete(key);
  }

  /**
   * Invalidate all configuration cache entries
   */
  invalidateAll() {
    this.cache.clear();
  }

  /**
   * Get cache statistics for monitoring
   * @returns {Object} Cache statistics
   */
  getStats() {
    const now = Date.now();
    let activeEntries = 0;
    let expiredEntries = 0;

    for (const [key, value] of this.cache.entries()) {
      if (now > value.expiresAt) {
        expiredEntries++;
      } else {
        activeEntries++;
      }
    }

    return {
      totalEntries: this.cache.size,
      activeEntries,
      expiredEntries,
      cacheHitRatio: this.hitRatio || 0,
    };
  }

  /**
   * Clean up expired cache entries
   */
  cleanup() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now > value.expiresAt) {
        this.cache.delete(key);
      }
    }
  }
}

// Create a singleton instance
const configCache = new ConfigurationCache();

// Clean up expired entries every 10 minutes
setInterval(() => {
  configCache.cleanup();
}, 10 * 60 * 1000);

export default configCache;
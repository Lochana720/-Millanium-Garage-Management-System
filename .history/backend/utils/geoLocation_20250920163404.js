// Note: This utility will work once geoip-lite is installed
// To install: npm install geoip-lite moment

/**
 * Geolocation utility for security tracking
 * Provides IP-based location detection and suspicious activity monitoring
 */

// Fallback for when geoip-lite is not available
let geoip;
try {
  geoip = require('geoip-lite');
} catch (error) {
  console.warn('geoip-lite not installed. Install with: npm install geoip-lite');
  geoip = null;
}

/**
 * Get geographic location from IP address
 * @param {string} ip - IP address to lookup
 * @returns {object|null} Location data or null
 */
const getLocationFromIP = (ip) => {
  if (!geoip || !ip || ip === '127.0.0.1' || ip === '::1') {
    return {
      country: 'Local',
      region: 'Local',
      city: 'Local',
      timezone: 'Local',
      isLocal: true
    };
  }
  
  try {
    const geo = geoip.lookup(ip);
    
    if (!geo) {
      return {
        country: 'Unknown',
        region: 'Unknown', 
        city: 'Unknown',
        timezone: 'Unknown',
        isLocal: false
      };
    }
    
    return {
      country: geo.country || 'Unknown',
      region: geo.region || 'Unknown',
      city: geo.city || 'Unknown',
      timezone: geo.timezone || 'Unknown',
      latitude: geo.ll ? geo.ll[0] : null,
      longitude: geo.ll ? geo.ll[1] : null,
      isLocal: false
    };
  } catch (error) {
    console.error('Geolocation lookup error:', error);
    return {
      country: 'Error',
      region: 'Error',
      city: 'Error',
      timezone: 'Unknown',
      isLocal: false
    };
  }
};

/**
 * Check if location is suspicious based on user's login history
 * @param {object} newLocation - New login location
 * @param {array} loginHistory - User's previous login locations
 * @returns {object} Suspicion analysis
 */
const analyzeLocationSuspicion = (newLocation, loginHistory = []) => {
  if (!newLocation || newLocation.isLocal) {
    return {
      isSuspicious: false,
      reason: 'Local connection',
      riskLevel: 'low'
    };
  }
  
  // If no login history, first login is not suspicious
  if (!loginHistory || loginHistory.length === 0) {
    return {
      isSuspicious: false,
      reason: 'First login recorded',
      riskLevel: 'low'
    };
  }
  
  // Get recent successful logins (last 30 days)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentLogins = loginHistory
    .filter(login => login.success && login.timestamp > thirtyDaysAgo)
    .slice(0, 10); // Last 10 successful logins
  
  if (recentLogins.length === 0) {
    return {
      isSuspicious: true,
      reason: 'No recent successful logins to compare',
      riskLevel: 'medium'
    };
  }
  
  // Check if country has been used before
  const previousCountries = [...new Set(recentLogins.map(login => login.location?.country))];
  const countryMatch = previousCountries.includes(newLocation.country);
  
  // Check if region has been used before
  const previousRegions = [...new Set(recentLogins.map(login => login.location?.region))];
  const regionMatch = previousRegions.includes(newLocation.region);
  
  // Check if city has been used before
  const previousCities = [...new Set(recentLogins.map(login => login.location?.city))];
  const cityMatch = previousCities.includes(newLocation.city);
  
  // Risk assessment
  let isSuspicious = false;
  let reason = '';
  let riskLevel = 'low';
  
  if (!countryMatch) {
    isSuspicious = true;
    reason = `New country: ${newLocation.country}`;
    riskLevel = 'high';
  } else if (!regionMatch) {
    isSuspicious = true;
    reason = `New region: ${newLocation.region}, ${newLocation.country}`;
    riskLevel = 'medium';
  } else if (!cityMatch) {
    isSuspicious = false; // Same region, different city is common
    reason = `New city in known region: ${newLocation.city}`;
    riskLevel = 'low';
  }
  
  return {
    isSuspicious,
    reason,
    riskLevel,
    previousLocations: {
      countries: previousCountries,
      regions: previousRegions,
      cities: previousCities
    }
  };
};

/**
 * Check if IP is from a high-risk country/region
 * @param {object} location - Location data
 * @returns {object} Risk assessment
 */
const assessLocationRisk = (location) => {
  if (!location || location.isLocal) {
    return {
      isHighRisk: false,
      riskLevel: 'low',
      reason: 'Local connection'
    };
  }
  
  // High-risk countries (commonly used for attacks)
  const highRiskCountries = ['CN', 'RU', 'IR', 'KP', 'XX']; // Add more as needed
  
  // Moderate risk countries
  const moderateRiskCountries = ['IN', 'BR', 'TR', 'EG']; // Add more as needed
  
  if (highRiskCountries.includes(location.country)) {
    return {
      isHighRisk: true,
      riskLevel: 'high',
      reason: `High-risk country: ${location.country}`
    };
  }
  
  if (moderateRiskCountries.includes(location.country)) {
    return {
      isHighRisk: false,
      riskLevel: 'medium',
      reason: `Moderate-risk country: ${location.country}`
    };
  }
  
  return {
    isHighRisk: false,
    riskLevel: 'low',
    reason: `Standard location: ${location.country}`
  };
};

/**
 * Extract and clean IP address from request
 * @param {object} req - Express request object
 * @returns {string} Clean IP address
 */
const extractIP = (req) => {
  let ip = req.ip || 
          req.connection.remoteAddress || 
          req.socket.remoteAddress ||
          (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
          req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
          req.headers['x-real-ip'] ||
          'unknown';
  
  // Clean IPv6-wrapped IPv4
  if (ip.startsWith('::ffff:')) {
    ip = ip.substring(7);
  }
  
  return ip;
};

/**
 * Get comprehensive location and risk data for a request
 * @param {object} req - Express request object
 * @param {array} userLoginHistory - User's login history
 * @returns {object} Complete location analysis
 */
const analyzeRequestLocation = (req, userLoginHistory = []) => {
  const ip = extractIP(req);
  const userAgent = req.get('User-Agent') || 'unknown';
  const location = getLocationFromIP(ip);
  const suspicionAnalysis = analyzeLocationSuspicion(location, userLoginHistory);
  const riskAssessment = assessLocationRisk(location);
  
  return {
    ip,
    userAgent,
    location,
    suspicion: suspicionAnalysis,
    risk: riskAssessment,
    timestamp: new Date(),
    isHighRisk: riskAssessment.isHighRisk,
    isSuspicious: suspicionAnalysis.isSuspicious,
    overallRiskLevel: Math.max(
      getRiskScore(suspicionAnalysis.riskLevel),
      getRiskScore(riskAssessment.riskLevel)
    )
  };
};

/**
 * Convert risk level to numeric score for comparison
 * @param {string} riskLevel - Risk level string
 * @returns {number} Numeric risk score
 */
const getRiskScore = (riskLevel) => {
  const scores = { low: 1, medium: 2, high: 3 };
  return scores[riskLevel] || 1;
};

/**
 * Format location for display
 * @param {object} location - Location object
 * @returns {string} Formatted location string
 */
const formatLocation = (location) => {
  if (!location) return 'Unknown';
  if (location.isLocal) return 'Local';
  
  const parts = [location.city, location.region, location.country].filter(Boolean);
  return parts.join(', ') || 'Unknown';
};

module.exports = {
  getLocationFromIP,
  analyzeLocationSuspicion,
  assessLocationRisk,
  extractIP,
  analyzeRequestLocation,
  formatLocation,
  getRiskScore
};
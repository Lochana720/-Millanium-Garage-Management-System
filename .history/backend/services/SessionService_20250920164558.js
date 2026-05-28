const Session = require('../models/Session');
const jwt = require('jsonwebtoken');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');

class SessionService {
  // Create a new session
  static async createSession(userId, token, req) {
    try {
      // Parse user agent
      const parser = new UAParser(req.headers['user-agent']);
      const deviceInfo = {
        userAgent: req.headers['user-agent'],
        ip: this.getClientIP(req),
        browser: `${parser.getBrowser().name} ${parser.getBrowser().version}`,
        os: `${parser.getOS().name} ${parser.getOS().version}`,
        device: parser.getDevice().type || 'desktop'
      };

      // Get location from IP
      const geo = geoip.lookup(deviceInfo.ip);
      if (geo) {
        deviceInfo.location = {
          country: geo.country,
          city: geo.city,
          region: geo.region
        };
      }

      // Calculate expiration (24 hours from now)
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const session = new Session({
        userId,
        token,
        deviceInfo,
        expiresAt
      });

      await session.save();
      return session;
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  }

  // Get active sessions for a user
  static async getUserSessions(userId) {
    try {
      return await Session.find({
        userId,
        isActive: true,
        expiresAt: { $gt: new Date() }
      }).sort({ lastActivity: -1 });
    } catch (error) {
      console.error('Error getting user sessions:', error);
      throw error;
    }
  }

  // Validate and update session
  static async validateSession(token) {
    try {
      const session = await Session.findOne({
        token,
        isActive: true,
        expiresAt: { $gt: new Date() }
      }).populate('userId');

      if (!session) {
        return null;
      }

      // Update last activity
      await session.updateActivity();
      return session;
    } catch (error) {
      console.error('Error validating session:', error);
      return null;
    }
  }

  // Deactivate a specific session
  static async deactivateSession(token) {
    try {
      const session = await Session.findOne({ token });
      if (session) {
        await session.deactivate();
      }
      return session;
    } catch (error) {
      console.error('Error deactivating session:', error);
      throw error;
    }
  }

  // Deactivate all sessions for a user
  static async deactivateAllUserSessions(userId) {
    try {
      return await Session.updateMany(
        { userId, isActive: true },
        { isActive: false }
      );
    } catch (error) {
      console.error('Error deactivating user sessions:', error);
      throw error;
    }
  }

  // Deactivate all other sessions except current
  static async deactivateOtherSessions(userId, currentToken) {
    try {
      return await Session.updateMany(
        { 
          userId, 
          token: { $ne: currentToken },
          isActive: true 
        },
        { isActive: false }
      );
    } catch (error) {
      console.error('Error deactivating other sessions:', error);
      throw error;
    }
  }

  // Clean up expired sessions
  static async cleanupExpiredSessions() {
    try {
      return await Session.cleanupExpiredSessions();
    } catch (error) {
      console.error('Error cleaning up sessions:', error);
      throw error;
    }
  }

  // Check if session limit exceeded (max 5 sessions per user)
  static async checkSessionLimit(userId, limit = 5) {
    try {
      const activeSessionCount = await Session.countDocuments({
        userId,
        isActive: true,
        expiresAt: { $gt: new Date() }
      });

      if (activeSessionCount >= limit) {
        // Remove oldest sessions
        const oldestSessions = await Session.find({
          userId,
          isActive: true,
          expiresAt: { $gt: new Date() }
        })
        .sort({ lastActivity: 1 })
        .limit(activeSessionCount - limit + 1);

        const sessionIds = oldestSessions.map(s => s._id);
        await Session.updateMany(
          { _id: { $in: sessionIds } },
          { isActive: false }
        );
      }

      return true;
    } catch (error) {
      console.error('Error checking session limit:', error);
      throw error;
    }
  }

  // Get client IP address
  static getClientIP(req) {
    return req.ip || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress ||
           (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
           req.headers['x-forwarded-for']?.split(',')[0] ||
           '127.0.0.1';
  }

  // Generate session summary for user
  static async getSessionSummary(userId) {
    try {
      const sessions = await this.getUserSessions(userId);
      
      return {
        totalActive: sessions.length,
        sessions: sessions.map(session => ({
          id: session._id,
          deviceInfo: session.deviceInfo,
          lastActivity: session.lastActivity,
          createdAt: session.createdAt,
          isCurrent: false // This should be set by the calling function
        }))
      };
    } catch (error) {
      console.error('Error getting session summary:', error);
      throw error;
    }
  }

  // Check for suspicious login activity
  static async checkSuspiciousActivity(userId, req) {
    try {
      const currentIP = this.getClientIP(req);
      const recentSessions = await Session.find({
        userId,
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
      }).limit(10);

      const suspiciousFactors = [];

      // Check for multiple different IPs
      const uniqueIPs = new Set(recentSessions.map(s => s.deviceInfo.ip));
      if (uniqueIPs.size > 3) {
        suspiciousFactors.push('multiple_ips');
      }

      // Check for unusual location
      const geo = geoip.lookup(currentIP);
      if (geo) {
        const recentCountries = new Set(
          recentSessions
            .filter(s => s.deviceInfo.location?.country)
            .map(s => s.deviceInfo.location.country)
        );
        
        if (recentCountries.size > 0 && !recentCountries.has(geo.country)) {
          suspiciousFactors.push('new_location');
        }
      }

      // Check for rapid successive logins
      const recentLogins = recentSessions.filter(
        s => s.createdAt > new Date(Date.now() - 30 * 60 * 1000) // Last 30 minutes
      );
      
      if (recentLogins.length > 3) {
        suspiciousFactors.push('rapid_logins');
      }

      return {
        isSuspicious: suspiciousFactors.length > 0,
        factors: suspiciousFactors,
        riskLevel: suspiciousFactors.length >= 2 ? 'high' : 
                   suspiciousFactors.length === 1 ? 'medium' : 'low'
      };
    } catch (error) {
      console.error('Error checking suspicious activity:', error);
      return { isSuspicious: false, factors: [], riskLevel: 'low' };
    }
  }
}

module.exports = SessionService;
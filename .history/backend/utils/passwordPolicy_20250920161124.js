const zxcvbn = require('zxcvbn');

// Password policy configuration
const PASSWORD_POLICY = {
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSymbols: true,
  preventCommonPasswords: true,
  preventUserInfo: true,
  minStrengthScore: 2, // zxcvbn score (0-4) - lowered for 8 char passwords
  maxPasswordAge: 90, // days
  passwordHistoryLimit: 5
};

// Common weak passwords to block
const COMMON_PASSWORDS = [
  'password', '123456', 'password123', 'admin', 'qwerty',
  'letmein', 'welcome', 'monkey', '1234567890', 'abc123'
];

/**
 * Validates password against security policy
 * @param {string} password - Password to validate
 * @param {object} userData - User data to prevent personal info in password
 * @param {array} passwordHistory - Previous passwords (hashed)
 * @returns {object} Validation result
 */
const validatePassword = (password, userData = {}, passwordHistory = []) => {
  const errors = [];
  
  // Basic length check
  if (password.length < PASSWORD_POLICY.minLength) {
    errors.push(`Password must be at least ${PASSWORD_POLICY.minLength} characters long`);
  }
  
  if (password.length > PASSWORD_POLICY.maxLength) {
    errors.push(`Password cannot exceed ${PASSWORD_POLICY.maxLength} characters`);
  }
  
  // Character requirements
  if (PASSWORD_POLICY.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (PASSWORD_POLICY.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (PASSWORD_POLICY.requireNumbers && !/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (PASSWORD_POLICY.requireSymbols && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  // Check against common passwords
  if (PASSWORD_POLICY.preventCommonPasswords) {
    const lowerPassword = password.toLowerCase();
    if (COMMON_PASSWORDS.some(common => lowerPassword.includes(common))) {
      errors.push('Password contains common words that are not allowed');
    }
  }
  
  // Check against user information
  if (PASSWORD_POLICY.preventUserInfo && userData) {
    const userInfo = [
      userData.firstName,
      userData.lastName,
      userData.email?.split('@')[0],
      userData.phone
    ].filter(Boolean);
    
    const lowerPassword = password.toLowerCase();
    for (const info of userInfo) {
      if (info && lowerPassword.includes(info.toLowerCase())) {
        errors.push('Password cannot contain personal information');
        break;
      }
    }
  }
  
  // Check password strength using zxcvbn
  const strengthResult = zxcvbn(password, Object.values(userData).filter(Boolean));
  
  if (strengthResult.score < PASSWORD_POLICY.minStrengthScore) {
    errors.push(`Password is too weak. ${strengthResult.feedback.warning || ''} ${strengthResult.feedback.suggestions.join(' ')}`);
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    strength: {
      score: strengthResult.score,
      label: getStrengthLabel(strengthResult.score),
      crackTime: strengthResult.crack_times_display.offline_slow_hashing_1e4_per_second,
      feedback: strengthResult.feedback
    }
  };
};

/**
 * Get password strength label
 * @param {number} score - zxcvbn score (0-4)
 * @returns {string} Strength label
 */
const getStrengthLabel = (score) => {
  const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
  return labels[score] || 'Unknown';
};

/**
 * Check if password needs to be changed based on age
 * @param {Date} lastPasswordChange - Date of last password change
 * @returns {boolean} True if password needs change
 */
const isPasswordExpired = (lastPasswordChange) => {
  if (!lastPasswordChange) return true;
  
  const daysSinceChange = (Date.now() - lastPasswordChange.getTime()) / (1000 * 60 * 60 * 24);
  return daysSinceChange > PASSWORD_POLICY.maxPasswordAge;
};

/**
 * Check if password was used recently
 * @param {string} newPassword - New password to check
 * @param {array} passwordHistory - Array of previous password hashes
 * @param {function} compareFunction - Function to compare passwords
 * @returns {Promise<boolean>} True if password was used recently
 */
const isPasswordInHistory = async (newPassword, passwordHistory = [], compareFunction) => {
  if (!passwordHistory.length || !compareFunction) return false;
  
  for (const oldPasswordHash of passwordHistory) {
    const isMatch = await compareFunction(newPassword, oldPasswordHash);
    if (isMatch) return true;
  }
  
  return false;
};

/**
 * Generate password requirements message
 * @returns {string} Requirements message
 */
const getPasswordRequirements = () => {
  const requirements = [];
  
  requirements.push(`At least ${PASSWORD_POLICY.minLength} characters long`);
  
  if (PASSWORD_POLICY.requireUppercase) {
    requirements.push('At least one uppercase letter (A-Z)');
  }
  
  if (PASSWORD_POLICY.requireLowercase) {
    requirements.push('At least one lowercase letter (a-z)');
  }
  
  if (PASSWORD_POLICY.requireNumbers) {
    requirements.push('At least one number (0-9)');
  }
  
  if (PASSWORD_POLICY.requireSymbols) {
    requirements.push('At least one special character (!@#$%^&*)');
  }
  
  requirements.push('Cannot contain personal information');
  requirements.push('Cannot be a common password');
  requirements.push('Must be sufficiently strong');
  
  return requirements;
};

module.exports = {
  PASSWORD_POLICY,
  validatePassword,
  getStrengthLabel,
  isPasswordExpired,
  isPasswordInHistory,
  getPasswordRequirements
};
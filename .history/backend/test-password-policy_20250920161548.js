// Test file to demonstrate 8-character password policy
const { validatePassword, getPasswordRequirements } = require('./utils/passwordPolicy');

console.log('=== 8-Character Password Policy Test ===\n');

// Test password requirements
console.log('Password Requirements:');
const requirements = getPasswordRequirements();
requirements.forEach((req, index) => {
  console.log(`${index + 1}. ${req}`);
});

console.log('\n=== Password Validation Tests ===\n');

// Test various passwords
const testPasswords = [
  'weak123',           // Too short
  'Weak123!',          // 8 chars, meets all requirements
  'StrongPass1!',      // Strong password
  'password123',       // Common password
  'JohnDoe1!',         // Contains user info
  'ALLCAPS1!',         // No lowercase
  'alllower1!',        // No uppercase
  'NoNumbers!',        // No numbers
  'NoSymbols123'       // No symbols
];

const userData = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phone: '1234567890'
};

testPasswords.forEach(password => {
  console.log(`Testing password: "${password}"`);
  const result = validatePassword(password, userData);
  
  console.log(`  ✓ Valid: ${result.isValid}`);
  console.log(`  ✓ Strength: ${result.strength.label} (Score: ${result.strength.score}/4)`);
  console.log(`  ✓ Crack Time: ${result.strength.crackTime}`);
  
  if (!result.isValid) {
    console.log(`  ✗ Errors:`);
    result.errors.forEach(error => console.log(`    - ${error}`));
  }
  
  if (result.strength.feedback.warning) {
    console.log(`  ⚠ Warning: ${result.strength.feedback.warning}`);
  }
  
  if (result.strength.feedback.suggestions.length > 0) {
    console.log(`  💡 Suggestions: ${result.strength.feedback.suggestions.join(', ')}`);
  }
  
  console.log('  ' + '-'.repeat(50));
});

console.log('\n=== Example Valid 8-Character Passwords ===');
const validExamples = [
  'MyPass1!',      // Simple but meets requirements
  'Strong8#',      // Short but strong
  'Qwerty1@',      // Common pattern but valid
  'NewPass9$',     // Clear and valid
  'SecuRe2%'       // Mixed case with symbols
];

validExamples.forEach(password => {
  const result = validatePassword(password, userData);
  console.log(`"${password}" - Valid: ${result.isValid}, Strength: ${result.strength.label}`);
});

console.log('\n=== Password Policy Summary ===');
console.log('✓ Minimum length: 8 characters');
console.log('✓ Must contain: uppercase, lowercase, numbers, symbols');
console.log('✓ Cannot contain: personal information, common passwords');
console.log('✓ Minimum strength score: 2/4 (Fair or better)');
console.log('✓ Password history: Last 5 passwords remembered');
console.log('✓ Password expiration: 90 days');

module.exports = { validatePassword, getPasswordRequirements };
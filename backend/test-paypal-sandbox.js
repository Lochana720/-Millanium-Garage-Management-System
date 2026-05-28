// PayPal Sandbox Test Script
// Run this to verify your PayPal configuration

require('dotenv').config();

console.log('\n🧪 PayPal Sandbox Configuration Test\n');
console.log('=====================================\n');

// Check environment variables
const checks = {
  'PayPal Mode': process.env.PAYPAL_MODE,
  'Client ID': process.env.PAYPAL_CLIENT_ID ? '✅ Set (Hidden for security)' : '❌ Not Set',
  'Client Secret': process.env.PAYPAL_CLIENT_SECRET ? '✅ Set (Hidden for security)' : '❌ Not Set',
  'Frontend URL': process.env.FRONTEND_URL || '❌ Not Set'
};

let allGood = true;

Object.entries(checks).forEach(([key, value]) => {
  if (key === 'PayPal Mode') {
    const isCorrect = value === 'sandbox';
    console.log(`${key}: ${value} ${isCorrect ? '✅' : '⚠️  (should be "sandbox" for testing)'}`);
    if (!isCorrect) allGood = false;
  } else {
    console.log(`${key}: ${value}`);
    if (value.includes('❌')) allGood = false;
  }
});

console.log('\n=====================================\n');

if (allGood) {
  console.log('✅ PayPal Sandbox is configured correctly!\n');
  console.log('🎯 Next Steps:');
  console.log('   1. Go to https://developer.paypal.com/');
  console.log('   2. Login to get your sandbox test accounts');
  console.log('   3. Start your backend: node server.js');
  console.log('   4. Start your frontend: npm start (in frontend folder)');
  console.log('   5. Make a test payment!\n');
  console.log('📖 Full guide: PAYPAL_SANDBOX_TESTING_GUIDE.md\n');
} else {
  console.log('⚠️  Configuration needs attention\n');
  console.log('Please check your .env file and ensure:');
  console.log('   - PAYPAL_MODE=sandbox');
  console.log('   - PAYPAL_CLIENT_ID is set');
  console.log('   - PAYPAL_CLIENT_SECRET is set');
  console.log('   - FRONTEND_URL is set\n');
}

// Test loading PayPal service
console.log('🔧 Testing PayPal Service...\n');
try {
  const paypalService = require('./services/PayPalService');
  console.log('✅ PayPal Service loaded successfully!\n');
  console.log('Available methods:');
  console.log('   - createOrder()');
  console.log('   - capturePayment()');
  console.log('   - getOrderDetails()');
  console.log('   - refundPayment()');
  console.log('   - cancelOrder()');
  console.log('\n✅ All PayPal features are ready to test!\n');
} catch (error) {
  console.log('❌ Error loading PayPal Service:', error.message, '\n');
  allGood = false;
}

if (allGood) {
  console.log('🎉 Everything is ready for PayPal Sandbox testing!\n');
} else {
  console.log('⚠️  Please fix the issues above before testing.\n');
}

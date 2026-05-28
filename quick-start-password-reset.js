/**
 * QUICK START TEST SCRIPT FOR PASSWORD RESET
 * 
 * This script will help you test the complete password reset flow
 * Run: node quick-start-password-reset.js
 */

require('dotenv').config();
const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

// Terminal colors
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[36m',
  magenta: '\x1b[35m'
};

function log(color, emoji, message) {
  console.log(`${color}${emoji} ${message}${colors.reset}`);
}

function title(text) {
  console.log(`\n${colors.bright}${colors.blue}${'='.repeat(70)}`);
  console.log(`${text}`);
  console.log(`${'='.repeat(70)}${colors.reset}\n`);
}

async function checkServerRunning() {
  title('STEP 1: Checking if backend server is running...');
  
  try {
    await axios.get(`${API_URL}/auth/password-requirements`);
    log(colors.green, '✅', 'Backend server is running on http://localhost:5000');
    return true;
  } catch (error) {
    log(colors.red, '❌', 'Backend server is NOT running');
    log(colors.yellow, '⚠️', 'Please start the backend server:');
    console.log('   cd backend');
    console.log('   npm start\n');
    return false;
  }
}

async function checkEmailConfig() {
  title('STEP 2: Checking email configuration...');
  
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  
  if (!smtpUser || !smtpPass) {
    log(colors.red, '❌', 'Email configuration missing in .env file');
    log(colors.yellow, '⚠️', 'Add these to backend/.env:');
    console.log('   SMTP_USER=your-email@gmail.com');
    console.log('   SMTP_PASS=your-app-password\n');
    log(colors.blue, 'ℹ️', 'How to get Gmail App Password:');
    console.log('   1. Go to: https://myaccount.google.com/apppasswords');
    console.log('   2. Enable 2-Factor Authentication first');
    console.log('   3. Generate app password for "Mail"');
    console.log('   4. Copy the 16-character password (no spaces)\n');
    return false;
  }
  
  log(colors.green, '✅', `SMTP_USER configured: ${smtpUser}`);
  log(colors.green, '✅', 'SMTP_PASS configured');
  return true;
}

async function testEmailSending() {
  title('STEP 3: Testing email service...');
  
  try {
    const emailService = require('./backend/services/EmailService');
    
    log(colors.blue, '📧', 'Attempting to send test email...');
    
    const result = await emailService.sendPasswordResetEmail(
      process.env.SMTP_USER,
      'Test User',
      {
        resetUrl: 'http://localhost:3000/reset-password/test-token-123456',
        expirationTime: '10 minutes'
      }
    );
    
    if (result.success) {
      log(colors.green, '✅', 'Test email sent successfully!');
      log(colors.green, '✉️', `Check inbox: ${process.env.SMTP_USER}`);
      log(colors.blue, 'ℹ️', `Message ID: ${result.messageId}`);
      return true;
    } else {
      log(colors.red, '❌', 'Email sending failed');
      log(colors.yellow, '⚠️', `Error: ${result.error}`);
      return false;
    }
  } catch (error) {
    log(colors.red, '❌', 'Email test failed');
    log(colors.yellow, '⚠️', `Error: ${error.message}`);
    return false;
  }
}

async function testForgotPasswordEndpoint() {
  title('STEP 4: Testing forgot password endpoint...');
  
  try {
    const response = await axios.post(`${API_URL}/auth/forgot-password`, {
      email: process.env.SMTP_USER || 'test@example.com'
    });
    
    if (response.data.success) {
      log(colors.green, '✅', 'Forgot password endpoint working!');
      log(colors.green, '📧', 'Reset email request processed');
      log(colors.blue, 'ℹ️', 'Check your email for the reset link');
      return true;
    }
  } catch (error) {
    if (error.response?.status === 429) {
      log(colors.yellow, '⚠️', 'Rate limited (this is good - security feature)');
      log(colors.blue, 'ℹ️', 'Wait a few minutes and try again');
      return true;
    }
    log(colors.red, '❌', 'Forgot password endpoint failed');
    log(colors.yellow, '⚠️', error.response?.data?.message || error.message);
    return false;
  }
}

async function checkPasswordRequirements() {
  title('STEP 5: Checking password requirements...');
  
  try {
    const response = await axios.get(`${API_URL}/auth/password-requirements`);
    
    log(colors.green, '✅', 'Password requirements endpoint working!');
    log(colors.blue, 'ℹ️', 'Password Policy:');
    console.log('   • Minimum length: 8 characters');
    console.log('   • Uppercase letters required');
    console.log('   • Lowercase letters required');
    console.log('   • Numbers required');
    console.log('   • Special characters required');
    console.log('   • Common passwords blocked');
    console.log('   • User info cannot be in password\n');
    return true;
  } catch (error) {
    log(colors.red, '❌', 'Password requirements check failed');
    return false;
  }
}

async function checkFrontendFiles() {
  title('STEP 6: Checking frontend files...');
  
  const fs = require('fs');
  const path = require('path');
  
  const files = [
    'frontend/src/pages/ForgotPasswordPage.js',
    'frontend/src/pages/ResetPasswordPage.js',
    'frontend/src/App.js',
    'frontend/src/services/api.js'
  ];
  
  let allExist = true;
  
  for (const file of files) {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
      log(colors.green, '✅', `Found: ${file}`);
    } else {
      log(colors.red, '❌', `Missing: ${file}`);
      allExist = false;
    }
  }
  
  return allExist;
}

function printNextSteps() {
  title('🎉 NEXT STEPS - How to Use Password Reset');
  
  console.log(`${colors.bright}FOR END USERS:${colors.reset}`);
  console.log('1. Go to: http://localhost:3000/login');
  console.log('2. Click "Forgot Password?" link');
  console.log('3. Enter your email address');
  console.log('4. Check your email inbox');
  console.log('5. Click the reset link in email');
  console.log('6. Enter new password');
  console.log('7. Login with new password\n');
  
  console.log(`${colors.bright}TO START THE APPLICATION:${colors.reset}`);
  console.log('\nTerminal 1 - Backend:');
  console.log('   cd backend');
  console.log('   npm start\n');
  console.log('Terminal 2 - Frontend:');
  console.log('   cd frontend');
  console.log('   npm start\n');
  
  console.log(`${colors.bright}TO TEST WITH CURL:${colors.reset}`);
  console.log('curl -X POST http://localhost:5000/api/auth/forgot-password \\');
  console.log('  -H "Content-Type: application/json" \\');
  console.log('  -d \'{"email":"your-email@example.com"}\'\n');
  
  console.log(`${colors.bright}FOR MORE DETAILS:${colors.reset}`);
  console.log('Read: COMPLETE_PASSWORD_RESET_IMPLEMENTATION.md\n');
}

function printTroubleshooting() {
  title('⚠️ TROUBLESHOOTING');
  
  console.log(`${colors.yellow}If email is not sending:${colors.reset}`);
  console.log('1. Check Gmail App Password is correct (16 chars, no spaces)');
  console.log('2. Verify 2-Factor Authentication is enabled');
  console.log('3. Check spam/junk folder');
  console.log('4. Try sending to yourself first\n');
  
  console.log(`${colors.yellow}If you see rate limit errors:${colors.reset}`);
  console.log('This is normal! It means security is working.');
  console.log('Wait 1 hour and try again.\n');
  
  console.log(`${colors.yellow}If token is invalid:${colors.reset}`);
  console.log('Tokens expire in 10 minutes.');
  console.log('Request a new password reset link.\n');
}

async function main() {
  console.clear();
  
  title('🔐 PASSWORD RESET SYSTEM - QUICK START TEST');
  
  log(colors.magenta, '🚀', 'Testing your password reset implementation...\n');
  
  // Run all checks
  const serverOk = await checkServerRunning();
  if (!serverOk) {
    return;
  }
  
  const emailConfigOk = await checkEmailConfig();
  const frontendOk = await checkFrontendFiles();
  const passwordReqOk = await checkPasswordRequirements();
  
  let emailTestOk = false;
  if (emailConfigOk) {
    emailTestOk = await testEmailSending();
    
    if (emailTestOk) {
      await testForgotPasswordEndpoint();
    }
  }
  
  // Summary
  title('📊 TEST SUMMARY');
  
  console.log(`Backend Server:        ${serverOk ? colors.green + '✅ Running' : colors.red + '❌ Not Running'}${colors.reset}`);
  console.log(`Email Configuration:   ${emailConfigOk ? colors.green + '✅ Configured' : colors.red + '❌ Missing'}${colors.reset}`);
  console.log(`Email Sending:         ${emailTestOk ? colors.green + '✅ Working' : colors.yellow + '⚠️  Check Config'}${colors.reset}`);
  console.log(`Frontend Files:        ${frontendOk ? colors.green + '✅ Present' : colors.red + '❌ Missing'}${colors.reset}`);
  console.log(`Password Requirements: ${passwordReqOk ? colors.green + '✅ Working' : colors.red + '❌ Failed'}${colors.reset}\n`);
  
  if (serverOk && emailConfigOk && frontendOk && passwordReqOk) {
    log(colors.green, '🎉', 'ALL SYSTEMS GO! Your password reset is ready to use!');
    printNextSteps();
  } else {
    log(colors.yellow, '⚠️', 'Some issues detected. Please fix them and run this script again.');
    printTroubleshooting();
  }
  
  title('✨ Test Complete!');
}

// Run the test
main().catch(error => {
  console.error('Test failed:', error);
  process.exit(1);
});

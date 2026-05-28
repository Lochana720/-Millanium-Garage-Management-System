// Test Email Configuration
// Run this file to test if your email service is working
// Usage: node test-email.js

require("dotenv").config();
const nodemailer = require("nodemailer");

async function testEmail() {
  console.log("=== Testing Email Configuration ===\n");

  // Check environment variables
  console.log("Checking environment variables...");
  console.log("SMTP_USER:", process.env.SMTP_USER || "❌ NOT SET");
  console.log("SMTP_PASS:", process.env.SMTP_PASS ? "✅ SET" : "❌ NOT SET");
  console.log("FRONTEND_URL:", process.env.FRONTEND_URL || "❌ NOT SET");
  console.log("");

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error(
      "❌ ERROR: SMTP_USER or SMTP_PASS not configured in .env file"
    );
    process.exit(1);
  }

  // Create transporter
  console.log("Creating email transporter...");
  const transporter = nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  // Verify connection
  console.log("Verifying connection to SMTP server...");
  try {
    await transporter.verify();
    console.log("✅ SMTP connection verified successfully!\n");
  } catch (error) {
    console.error("❌ SMTP connection failed:", error.message);
    console.error("\nPossible causes:");
    console.error("1. Wrong email or password");
    console.error("2. Not using Gmail App Password (required for Gmail)");
    console.error('3. "Less secure app access" disabled');
    console.error("4. Network/firewall blocking SMTP");
    console.error("\nTo fix Gmail issues:");
    console.error("- Enable 2-Factor Authentication");
    console.error(
      "- Generate App Password: https://myaccount.google.com/apppasswords"
    );
    console.error("- Use the App Password in SMTP_PASS\n");
    process.exit(1);
  }

  // Send test email
  console.log("Sending test email...");
  const mailOptions = {
    from: {
      name: "Millanium Werksatt",
      address: process.env.SMTP_USER,
    },
    to: process.env.SMTP_USER, // Send to yourself
    subject: "✅ Email Service Test - Millanium Werksatt",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #28a745; color: white; padding: 20px; text-align: center;">
          <h1>✅ Email Service Working!</h1>
        </div>
        <div style="padding: 20px; background-color: #f8f9fa;">
          <h2>Congratulations!</h2>
          <p>Your email service is configured correctly and working properly.</p>
          
          <div style="background-color: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3>Configuration Details:</h3>
            <p><strong>SMTP User:</strong> ${process.env.SMTP_USER}</p>
            <p><strong>Frontend URL:</strong> ${process.env.FRONTEND_URL}</p>
            <p><strong>Test Time:</strong> ${new Date().toLocaleString()}</p>
          </div>
          
          <p style="color: #666;">
            You can now use the following features:
          </p>
          <ul>
            <li>Password reset emails</li>
            <li>Welcome emails</li>
            <li>Job status notifications</li>
            <li>Payment confirmations</li>
            <li>Newsletter subscriptions</li>
          </ul>
          
          <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; color: #999;">
            This is an automated test email from Millanium Werksatt.
          </p>
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Test email sent successfully!");
    console.log("Message ID:", info.messageId);
    console.log(
      "\n📧 Check your inbox (and spam folder) at:",
      process.env.SMTP_USER
    );
    console.log("\n✅ Email service is working correctly!");
  } catch (error) {
    console.error("❌ Failed to send test email:", error.message);
    console.error("Error details:", error);
    process.exit(1);
  }
}

// Run the test
testEmail()
  .then(() => {
    console.log("\n=== Email Test Complete ===");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n=== Email Test Failed ===");
    console.error(error);
    process.exit(1);
  });

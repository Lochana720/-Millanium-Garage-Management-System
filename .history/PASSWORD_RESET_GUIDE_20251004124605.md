# 🔐 Password Reset Guide

## For End Users

### How to Reset Your Password

1. **Go to Login Page**

   - Visit the Millanium Werksatt login page
   - Click on "Forgot Password?" link below the login button

2. **Enter Your Email**

   - Type the email address associated with your account
   - Click "Send Reset Link"
   - You'll see a confirmation message

3. **Check Your Email**

   - Open your email inbox
   - Look for an email from "Millanium Werksatt"
   - Subject: "Password Reset Request"
   - **Important**: The link expires in 10 minutes!

4. **Click the Reset Link**

   - Click the "Reset My Password" button in the email
   - Or copy and paste the link into your browser

5. **Create New Password**

   - Enter your new password
   - Your password must:
     - Be at least 8 characters long
     - Include uppercase and lowercase letters
     - Include at least one number
     - Include at least one special character
   - Watch the strength indicator turn green
   - Confirm your password by typing it again

6. **Success!**
   - You'll see a success message
   - You'll be automatically redirected to login
   - Use your new password to log in

---

## Security Tips

### ⚠️ Important Security Notes:

- **Never share your password** with anyone
- The reset link is **one-time use only**
- The link **expires in 10 minutes** for security
- If you didn't request a reset, **ignore the email**
- Always use a **strong, unique password**

### If You Have Problems:

1. **Didn't receive the email?**

   - Check your spam/junk folder
   - Wait a few minutes (email can take time)
   - Make sure you entered the correct email
   - Try requesting a new reset link

2. **Link expired?**

   - Request a new password reset
   - Complete the process within 10 minutes

3. **Can't log in with new password?**

   - Make sure Caps Lock is off
   - Check for extra spaces
   - Request another reset if needed

4. **Still having issues?**
   - Contact Millanium Werksatt support
   - Email: yomalravinga.cr@gmail.com

---

## For Admin Users

### Resetting a User's Password (Admin Only)

Admins can reset any user's password directly:

1. Log in as admin
2. Go to "Customers" page
3. Find the user
4. Click "Reset Password" action
5. Enter new temporary password
6. Inform the user of their temporary password
7. User should change it immediately after logging in

---

## Technical Details

### Password Requirements:

- Minimum length: 8 characters
- Must contain:
  - At least 1 uppercase letter (A-Z)
  - At least 1 lowercase letter (a-z)
  - At least 1 number (0-9)
  - At least 1 special character (!@#$%^&\*)
- Cannot be a common password
- Cannot include your name or email

### Security Features:

- ✅ Encrypted reset tokens
- ✅ 10-minute token expiration
- ✅ Rate limiting (3 attempts per hour)
- ✅ Account lockout protection
- ✅ Password strength validation
- ✅ Password history (last 5 passwords)
- ✅ Email confirmation

---

## API Endpoints (For Developers)

### Forgot Password

```http
POST /api/auth/forgot-password
Content-Type: application/json

{
  "email": "user@example.com"
}
```

### Reset Password

```http
POST /api/auth/reset-password
Content-Type: application/json

{
  "token": "reset-token-from-email",
  "password": "NewSecurePassword123!"
}
```

### Response Codes:

- `200` - Success
- `400` - Invalid input/token
- `401` - Unauthorized
- `404` - User not found
- `429` - Too many requests (rate limited)
- `500` - Server error

---

## Troubleshooting

### Common Issues:

**Issue: Email not sending**

- Check SMTP configuration in `.env`
- Verify Gmail app password is correct
- Check server logs for email errors
- Email service may be temporarily unavailable

**Issue: Token validation fails**

- Token may have expired (10 min limit)
- Token may have been used already
- Database connection issues

**Issue: Password rejected**

- Does not meet strength requirements
- Contains personal information
- Matches a common password
- Matches password history

---

## System Requirements

- Node.js backend running
- MongoDB database connected
- Email service configured (Gmail SMTP)
- Frontend React app running
- Valid user account in database

---

_Last Updated: October 4, 2025_
_Version: 1.0.0_

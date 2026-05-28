# Email Troubleshooting - Quick Checklist

## ✅ Email Service Status: WORKING!

Your test email was sent successfully! This confirms:
- ✅ SMTP credentials are correct
- ✅ Gmail connection is working
- ✅ Email service can send emails

## 🔍 Why emails might not work in your app:

### **Reason 1: Backend server not restarted**
The backend server needs to be restarted after changing `.env` file.

**Solution:**
```bash
# Stop all node processes
taskkill /F /IM node.exe

# Restart backend
cd backend
npm start
```

### **Reason 2: Frontend not calling the API correctly**

Let me check your frontend API configuration...

### **Reason 3: Using old backend URL**

If your frontend is calling the deployed backend on Render instead of localhost, the Render backend still has the OLD configuration with wrong `FRONTEND_URL`.

**Check frontend/.env or api.js:**
- Should use: `http://localhost:5000` for local testing
- Or update Render backend environment variables

---

## 🚀 Quick Fix Steps:

### Step 1: Stop all Node processes
```powershell
taskkill /F /IM node.exe
```

### Step 2: Start backend fresh
```bash
cd backend
npm start
```

### Step 3: Check backend logs
You should see:
```
✅ Email service is ready to send messages
```

### Step 4: Test forgot password
1. Go to: http://localhost:3000/forgot-password
2. Enter your email: yomalravinga.cr@gmail.com
3. Click "Send Reset Link"
4. Check backend console for logs

**Expected logs:**
```
=== SENDING PASSWORD RESET EMAIL ===
Recipient email: yomalravinga.cr@gmail.com
Reset URL: http://localhost:3000/reset-password/...
Frontend URL: http://localhost:3000
✅ Password reset email sent successfully
```

### Step 5: Check your email
- Check inbox
- Check spam/junk folder
- Email should arrive within 1-2 minutes

---

## 🔧 If still not working:

### Check frontend API URL

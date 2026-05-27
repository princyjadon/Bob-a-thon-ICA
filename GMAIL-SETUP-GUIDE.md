# Gmail Configuration Guide for Email Notifications

## ⚠️ Important Security Notice

**You CANNOT use your regular Gmail password** with SMTP. Gmail requires an **App Password** for third-party applications.

## Step-by-Step Setup Instructions

### Step 1: Enable 2-Factor Authentication (2FA)

1. Go to your Google Account: https://myaccount.google.com
2. Navigate to **Security** in the left sidebar
3. Under "Signing in to Google", click on **2-Step Verification**
4. Follow the prompts to enable 2FA if not already enabled
5. You'll need to verify your identity with your phone

### Step 2: Generate an App Password

1. After enabling 2FA, go to: https://myaccount.google.com/apppasswords
   - Or navigate: Google Account → Security → 2-Step Verification → App passwords
2. You may need to sign in again
3. Under "Select app", choose **Mail**
4. Under "Select device", choose **Other (Custom name)**
5. Enter a name like: `Commercial Lines Triage System`
6. Click **Generate**
7. Google will display a 16-character password (e.g., `abcd efgh ijkl mnop`)
8. **Copy this password immediately** - you won't be able to see it again!

### Step 3: Update the .env File

1. Open the `.env` file in your project root
2. Replace `your-app-specific-password-here` with the 16-character App Password
3. Remove any spaces from the App Password when pasting
4. Save the file

Example:
```env
SMTP_USER=noreplypcinsurance@gmail.com
SMTP_PASSWORD=abcdefghijklmnop
```

### Step 4: Restart the Server

Since the server is already running, you need to restart it to load the new configuration:

1. In VS Code terminal, press `Ctrl+C` to stop the server
2. Run `npm start` again to restart with the new configuration

### Step 5: Test the Email Configuration Using the Test Page

**The easiest way to test:**

1. Open your browser and go to: http://localhost:3000/test-email.html
2. The page will automatically verify your email configuration
3. Enter your email address in the recipient field
4. Click "Send Test Email"
5. Check your inbox for the test notification

The test page will show you:
- Whether your email configuration is valid
- Your current SMTP settings
- Success/error messages with troubleshooting tips

### Alternative: Manual Testing

Once the server restarts, it will automatically verify the email configuration. Look for these messages in the console:

✅ **Success messages:**
```
Email transporter initialized
Email server is ready to send messages
Email notification service is ready
```

❌ **Error messages:**
```
Email configuration verification failed
Email notification service is not configured
```

## Testing Email Notifications

### Option 1: Submit a Test Referral

1. Go to http://localhost:3000
2. Fill out the submission form with test data
3. Make sure to trigger a referral condition (e.g., high TIV value)
4. Submit the form
5. Check the underwriter's email inbox

### Option 2: Use the Test Endpoint (if available)

You can create a test endpoint to send a test email without submitting a full form.

## Troubleshooting

### "Invalid login" or "Authentication failed"

**Causes:**
- Using regular password instead of App Password
- App Password has spaces in it
- 2FA is not enabled
- App Password was revoked

**Solutions:**
1. Verify 2FA is enabled
2. Generate a new App Password
3. Remove all spaces from the App Password
4. Update `.env` file
5. Restart the server

### "Connection timeout" or "ETIMEDOUT"

**Causes:**
- Firewall blocking port 587
- Network restrictions
- Gmail SMTP is blocked by your ISP

**Solutions:**
1. Check firewall settings
2. Try port 465 with `secure: true` in email-notification.js
3. Contact your network administrator
4. Try from a different network

### "Less secure app access"

**Note:** This setting is deprecated. You MUST use App Passwords now.

### Emails going to Spam

**Solutions:**
1. Add the sender email to contacts
2. Mark test emails as "Not Spam"
3. Consider using a custom domain email instead of Gmail

## Alternative: Using a Different Email Provider

If Gmail doesn't work, you can use:

### Outlook/Office 365
```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASSWORD=your-password
```

### SendGrid (Recommended for Production)
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
```

## Security Best Practices

1. ✅ **Never commit `.env` file to Git** - it's already in `.gitignore`
2. ✅ **Use App Passwords, not regular passwords**
3. ✅ **Rotate App Passwords periodically**
4. ✅ **Revoke unused App Passwords**
5. ✅ **Use environment variables in production**
6. ✅ **Consider using a dedicated email service for production**

## Current Configuration

Your current setup:
- **Email:** noreplypcinsurance@gmail.com
- **SMTP Host:** smtp.gmail.com
- **SMTP Port:** 587
- **Security:** TLS (STARTTLS)

## Need Help?

If you continue to have issues:
1. Check the server console for detailed error messages
2. Verify the App Password is correct
3. Ensure 2FA is enabled on the Gmail account
4. Try generating a new App Password
5. Test with a different email provider

---

**Created:** 2026-05-27
**Last Updated:** 2026-05-27
# Email Notification System Documentation

## Overview

The Commercial Lines Underwriting Triage system includes an automated email notification system that alerts underwriters immediately when a broker submits a submission requiring manual review or referral.

## Features

✅ **Automated Notifications**: Emails sent automatically when referrals are created  
✅ **Rich HTML Templates**: Professional, branded email design with all submission details  
✅ **Direct Dashboard Links**: One-click access to underwriter dashboard and submission details  
✅ **Broker Information**: Complete broker contact details included in notifications  
✅ **Priority Indicators**: Visual priority badges (High, Medium, Low)  
✅ **Referral Reasons**: Clear listing of why the submission requires review  
✅ **Fallback Support**: Notifications sent even if MCP evaluation fails  

## Email Notification Trigger

Emails are automatically sent when:
1. A broker submits a new submission through the form
2. The submission evaluation determines manual review is required
3. A referral task is created with status `REFERRAL_REQUIRED`

### Conditions for Referral:
- **TIV Exceeds Capacity**: Total Insured Value > $5,000,000
- **Invalid Construction Year**: Year is in the future
- **Missing Required Documents**: Critical documentation not provided
- **High-Risk Indicators**: Multiple risk flags detected

## Email Content

Each notification email includes:

### Header Section
- 🔔 "New Underwriter Referral" title
- Priority badge (High/Medium/Low)
- Alert message

### Submission Details
- **Submission ID**: Unique identifier
- **Task ID**: Referral task identifier
- **Submission Date**: Timestamp with timezone
- **Priority Level**: HIGH, MEDIUM, or LOW

### Broker Information
- **Broker Name**: Full name of submitting broker
- **Broker Email**: Contact email address

### Insured Information
- **Business Name**: Name of insured business
- **Policy Type**: Commercial Property Insurance
- **Total Insured Value**: Dollar amount
- **NAICS Code**: Industry classification
- **Address**: Business location

### Referral Reasons
- Bulleted list of specific issues requiring review
- Examples:
  - "TIV of $6,500,000 exceeds capacity limit of $5,000,000"
  - "Construction year is in the future"
  - "Missing required documentation"

### Action Buttons
1. **Open Underwriter Dashboard** (Primary)
   - Direct link: `http://localhost:3000/underwriter-dashboard.html?taskId={taskId}`
   - Opens dashboard with task pre-selected

2. **View Submission Details** (Secondary)
   - Direct link: `http://localhost:3000/underwriter-dashboard.html?taskId={taskId}&view=details`
   - Opens detailed submission view

### Footer
- System branding
- "Do not reply" notice
- Additional dashboard and login links

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

The `nodemailer` package is already included in [`package.json`](package.json:20).

### 2. Configure Email Settings

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your SMTP credentials:

```env
# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreplypcinsurance@gmail.com
SMTP_PASSWORD=noreplyP&Cinsurance1

# Application URL
APP_URL=http://localhost:3000
```

### 3. Gmail Setup (Recommended for Testing)

1. **Enable 2-Factor Authentication**
   - Go to Google Account settings
   - Security → 2-Step Verification

2. **Generate App Password**
   - Visit: https://myaccount.google.com/apppasswords
   - Select "Mail" and your device
   - Copy the 16-character password

3. **Update .env**
   ```env
   SMTP_USER=your-email@gmail.com
   SMTP_PASSWORD=xxxx-xxxx-xxxx-xxxx
   ```

### 4. Alternative Email Providers

#### Outlook/Office 365
```env
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASSWORD=your-password
```

#### SendGrid
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
```

#### AWS SES
```env
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=your-ses-smtp-username
SMTP_PASSWORD=your-ses-smtp-password
```

### 5. Start the Server

```bash
npm start
```

The email service will initialize automatically and verify the configuration.

## Testing the System

### Test Scenario 1: High TIV Submission

1. Login as a broker (e.g., `broker1` / `password123`)
2. Submit a form with TIV > $5,000,000
3. Check underwriter email for notification

### Test Scenario 2: Invalid Construction Year

1. Login as a broker
2. Enter a future year in "Year Built" field
3. Submit the form
4. Verify email notification received

### Expected Console Output

```
Email transporter initialized
Email server is ready to send messages
Referral task task_1234567890 created for submission sub_1234567890
Email notification sent to mary.underwriter@insurance.com for task task_1234567890
```

## Email Template Preview

```
┌─────────────────────────────────────────┐
│  🔔 New Underwriter Referral            │
│  [HIGH PRIORITY]                        │
├─────────────────────────────────────────┤
│  ⚠️ A new submission requires your      │
│     immediate attention and review.     │
│                                         │
│  📋 Submission Details                  │
│  Submission ID: sub_1234567890          │
│  Task ID: task_1234567890               │
│  Date: May 26, 2026, 3:15 PM IST       │
│                                         │
│  👤 Broker Information                  │
│  Name: John Broker                      │
│  Email: john.broker@insurance.com       │
│                                         │
│  🏢 Insured Information                 │
│  Business: ABC Manufacturing Inc.       │
│  TIV: $6,500,000                       │
│  NAICS: 541511                         │
│                                         │
│  ⚠️ Referral Reasons                    │
│  • TIV exceeds capacity limit          │
│                                         │
│  [Open Dashboard] [View Details]       │
└─────────────────────────────────────────┘
```

## API Integration

### Notification Flow

```
Broker Submission
    ↓
Evaluation (MCP or Fallback)
    ↓
Referral Required?
    ↓ Yes
Create Referral Task
    ↓
Send Email Notification
    ↓
Underwriter Receives Email
    ↓
Click Dashboard Link
    ↓
Review & Decide
```

### Code Integration Points

#### 1. Server Initialization ([`server.js`](server.js:33-43))
```javascript
const emailNotification = require('./email-notification');

emailNotification.initializeTransporter();
emailNotification.verifyEmailConfig();
```

#### 2. Referral Creation ([`server.js`](server.js:218-261))
```javascript
if (evaluation.summary.outcome === 'REFERRAL_REQUIRED') {
    referralTask = await referralTasks.createReferralTask(submission, evaluation);
    
    const referralData = {
        taskId: referralTask.taskId,
        submissionId: submission.submissionId,
        brokerName: submission.broker.brokerName,
        brokerEmail: submission.broker.contactEmail,
        // ... other fields
    };
    
    await emailNotification.sendReferralNotification(
        referralData,
        underwriterEmail
    );
}
```

#### 3. Broker Info Capture ([`script.js`](script.js:268-298))
```javascript
const userSession = sessionStorage.getItem('userSession');
const userData = JSON.parse(userSession);

const brokerInfo = {
    brokerId: 'brk_' + userData.username,
    brokerName: userData.name,
    contactEmail: userData.email,
    // ... other fields
};
```

## Troubleshooting

### Issue: Emails Not Sending

**Check 1: SMTP Configuration**
```bash
# Verify .env file exists and has correct values
cat .env
```

**Check 2: Console Logs**
```
✅ Email transporter initialized
✅ Email server is ready to send messages
❌ Email configuration verification failed
```

**Check 3: Firewall/Network**
- Ensure port 587 is not blocked
- Check corporate firewall settings
- Try port 465 with `secure: true`

### Issue: Gmail "Less Secure Apps" Error

**Solution**: Use App Password instead of regular password
1. Enable 2FA on Google Account
2. Generate App Password
3. Use App Password in `.env`

### Issue: Email Goes to Spam

**Solutions**:
1. Add sender to contacts
2. Configure SPF/DKIM records (production)
3. Use authenticated SMTP service
4. Whitelist sender domain

### Issue: Wrong Underwriter Receiving Emails

**Current Behavior**: All notifications go to `underwriter1`

**To Change**: Edit [`server.js`](server.js:250)
```javascript
// Change this line:
const underwriterEmail = emailNotification.getUnderwriterEmail('underwriter1');

// To dynamic assignment:
const underwriterEmail = assignUnderwriterByWorkload();
```

## Customization

### Change Email Template

Edit [`email-notification.js`](email-notification.js:95-380) function `generateReferralEmailHTML()`

### Add More Recipients

```javascript
// Send to multiple underwriters
const underwriterEmails = [
    'underwriter1@insurance.com',
    'underwriter2@insurance.com'
];

await emailNotification.sendBulkReferralNotifications(
    referralData,
    underwriterEmails
);
```

### Customize Priority Logic

Edit [`referral-tasks.js`](referral-tasks.js:1) to change priority assignment:
```javascript
function determinePriority(evaluation) {
    if (evaluation.summary.riskFlagsCount > 2) return 'HIGH';
    if (evaluation.summary.riskFlagsCount > 0) return 'MEDIUM';
    return 'LOW';
}
```

### Add CC/BCC Recipients

Edit [`email-notification.js`](email-notification.js:450):
```javascript
const mailOptions = {
    from: `"Commercial Lines Triage" <${EMAIL_CONFIG.auth.user}>`,
    to: underwriterEmail,
    cc: 'supervisor@insurance.com',
    bcc: 'audit@insurance.com',
    subject: `New ${priority} Priority Referral`,
    // ...
};
```

## Production Considerations

### Security
- ✅ Use environment variables for credentials
- ✅ Never commit `.env` to version control
- ✅ Use TLS/SSL for SMTP connections
- ✅ Implement rate limiting for email sending
- ✅ Add email validation and sanitization

### Performance
- Consider using a queue system (Bull, RabbitMQ) for high volume
- Implement retry logic for failed sends
- Add email delivery tracking
- Monitor bounce rates and failures

### Compliance
- Include unsubscribe links (if applicable)
- Follow CAN-SPAM Act requirements
- Implement email preferences management
- Log all email activities for audit

### Monitoring
- Track email delivery success/failure rates
- Monitor SMTP connection health
- Alert on repeated failures
- Log notification attempts

## Support

### Related Documentation
- [Login System README](LOGIN-SYSTEM-README.md)
- [Project Overview](docs/PROJECT-OVERVIEW.md)
- [Technical Documentation](docs/TECHNICAL-DOCUMENTATION.md)

### Email Service Module
- [`email-notification.js`](email-notification.js:1) - Core notification service
- [`server.js`](server.js:1) - Integration points
- [`script.js`](script.js:268) - Broker info capture

### Test Users
All test underwriters receive notifications:
- mary.underwriter@insurance.com (underwriter1)
- david.underwriter@insurance.com (underwriter2)
- mjohnson@insurance.com (mjohnson)

---

**Last Updated**: 2026-05-26  
**Version**: 1.0.0  
**Status**: Production Ready
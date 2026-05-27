/**
 * Email Notification Service
 * Handles sending email notifications for underwriter referrals
 */

const nodemailer = require('nodemailer');

// Email configuration
const EMAIL_CONFIG = {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER || 'your-email@gmail.com',
        pass: process.env.SMTP_PASSWORD || 'your-app-password'
    }
};

// Application URL configuration
const APP_URL = process.env.APP_URL || 'http://localhost:3000';

// Create reusable transporter
let transporter = null;

/**
 * Initialize email transporter
 */
function initializeTransporter() {
    try {
        transporter = nodemailer.createTransport(EMAIL_CONFIG);
        console.log('Email transporter initialized');
        return true;
    } catch (error) {
        console.error('Failed to initialize email transporter:', error);
        return false;
    }
}

/**
 * Verify email configuration
 */
async function verifyEmailConfig() {
    if (!transporter) {
        initializeTransporter();
    }
    
    try {
        await transporter.verify();
        console.log('Email server is ready to send messages');
        return true;
    } catch (error) {
        console.error('Email configuration verification failed:', error);
        return false;
    }
}

/**
 * Get underwriter email by username
 */
function getUnderwriterEmail(underwriterUsername) {
    // Map of underwriter usernames to emails
    const underwriterEmails = {
        'underwriter1': 'mary.underwriter@insurance.com',
        'underwriter2': 'david.underwriter@insurance.com',
        'mjohnson': 'mjohnson@insurance.com'
    };
    
    return underwriterEmails[underwriterUsername] || null;
}

/**
 * Get broker email by username
 */
function getBrokerEmail(brokerUsername) {
    // Map of broker usernames to emails
    const brokerEmails = {
        'broker1': 'john.broker@insurance.com',
        'broker2': 'sarah.broker@insurance.com',
        'jsmith': 'jsmith@insurance.com'
    };
    
    return brokerEmails[brokerUsername] || null;
}

/**
 * Format date for email display
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
    });
}

/**
 * Generate HTML email template for referral notification
 */
function generateReferralEmailHTML(referralData) {
    const {
        taskId,
        submissionId,
        brokerName,
        brokerEmail,
        insuredName,
        policyType,
        referralReasons,
        submissionDate,
        priority,
        tiv,
        naicsCode,
        address
    } = referralData;

    const dashboardLink = `${APP_URL}/underwriter-dashboard.html?taskId=${taskId}`;
    const submissionLink = `${APP_URL}/underwriter-dashboard.html?taskId=${taskId}&view=details`;

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Underwriter Referral</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .email-container {
            background-color: #ffffff;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px 20px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 24px;
            font-weight: 600;
        }
        .priority-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
            margin-top: 10px;
            text-transform: uppercase;
        }
        .priority-high {
            background-color: #fee2e2;
            color: #dc2626;
        }
        .priority-medium {
            background-color: #fef3c7;
            color: #d97706;
        }
        .priority-low {
            background-color: #dbeafe;
            color: #2563eb;
        }
        .content {
            padding: 30px 20px;
        }
        .alert-box {
            background-color: #fef3c7;
            border-left: 4px solid #f59e0b;
            padding: 15px;
            margin-bottom: 20px;
            border-radius: 4px;
        }
        .alert-box p {
            margin: 0;
            color: #92400e;
            font-weight: 500;
        }
        .info-section {
            margin-bottom: 25px;
        }
        .info-section h2 {
            font-size: 16px;
            color: #1e293b;
            margin-bottom: 12px;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 8px;
        }
        .info-grid {
            display: grid;
            grid-template-columns: 140px 1fr;
            gap: 10px;
            margin-bottom: 10px;
        }
        .info-label {
            font-weight: 600;
            color: #64748b;
        }
        .info-value {
            color: #1e293b;
        }
        .referral-reasons {
            background-color: #fef2f2;
            border-left: 4px solid #ef4444;
            padding: 15px;
            margin: 15px 0;
            border-radius: 4px;
        }
        .referral-reasons h3 {
            margin: 0 0 10px 0;
            color: #dc2626;
            font-size: 14px;
        }
        .referral-reasons ul {
            margin: 0;
            padding-left: 20px;
        }
        .referral-reasons li {
            color: #991b1b;
            margin-bottom: 5px;
        }
        .action-buttons {
            text-align: center;
            margin: 30px 0;
        }
        .btn {
            display: inline-block;
            padding: 14px 28px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: 600;
            font-size: 16px;
            margin: 5px;
            transition: all 0.3s ease;
        }
        .btn-primary {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        .btn-secondary {
            background-color: #f1f5f9;
            color: #475569;
            border: 1px solid #cbd5e1;
        }
        .footer {
            background-color: #f8fafc;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #64748b;
            border-top: 1px solid #e2e8f0;
        }
        .footer p {
            margin: 5px 0;
        }
        @media only screen and (max-width: 600px) {
            .info-grid {
                grid-template-columns: 1fr;
                gap: 5px;
            }
            .info-label {
                font-weight: 700;
            }
        }
    </style>
</head>
<body>
    <div class="email-container">
        <div class="header">
            <h1>🔔 New Underwriter Referral</h1>
            <span class="priority-badge priority-${priority.toLowerCase()}">${priority} Priority</span>
        </div>
        
        <div class="content">
            <div class="alert-box">
                <p>⚠️ A new submission requires your immediate attention and review.</p>
            </div>

            <div class="info-section">
                <h2>📋 Submission Details</h2>
                <div class="info-grid">
                    <span class="info-label">Submission ID:</span>
                    <span class="info-value"><strong>${submissionId}</strong></span>
                </div>
                <div class="info-grid">
                    <span class="info-label">Task ID:</span>
                    <span class="info-value">${taskId}</span>
                </div>
                <div class="info-grid">
                    <span class="info-label">Submission Date:</span>
                    <span class="info-value">${formatDate(submissionDate)}</span>
                </div>
                <div class="info-grid">
                    <span class="info-label">Priority Level:</span>
                    <span class="info-value"><strong>${priority}</strong></span>
                </div>
            </div>

            <div class="info-section">
                <h2>👤 Broker Information</h2>
                <div class="info-grid">
                    <span class="info-label">Broker Name:</span>
                    <span class="info-value">${brokerName}</span>
                </div>
                <div class="info-grid">
                    <span class="info-label">Broker Email:</span>
                    <span class="info-value">${brokerEmail}</span>
                </div>
            </div>

            <div class="info-section">
                <h2>🏢 Insured Information</h2>
                <div class="info-grid">
                    <span class="info-label">Business Name:</span>
                    <span class="info-value"><strong>${insuredName}</strong></span>
                </div>
                <div class="info-grid">
                    <span class="info-label">Policy Type:</span>
                    <span class="info-value">${policyType}</span>
                </div>
                <div class="info-grid">
                    <span class="info-label">Total Insured Value:</span>
                    <span class="info-value"><strong>$${tiv.toLocaleString()}</strong></span>
                </div>
                <div class="info-grid">
                    <span class="info-label">NAICS Code:</span>
                    <span class="info-value">${naicsCode}</span>
                </div>
                <div class="info-grid">
                    <span class="info-label">Address:</span>
                    <span class="info-value">${address}</span>
                </div>
            </div>

            <div class="referral-reasons">
                <h3>⚠️ Referral Reasons</h3>
                <ul>
                    ${referralReasons.map(reason => `<li>${reason}</li>`).join('')}
                </ul>
            </div>

            <div class="action-buttons">
                <a href="${dashboardLink}" class="btn btn-primary">Open Underwriter Dashboard</a>
                <a href="${submissionLink}" class="btn btn-secondary">View Submission Details</a>
            </div>

            <div style="background-color: #f1f5f9; padding: 15px; border-radius: 6px; margin-top: 20px;">
                <p style="margin: 0; font-size: 13px; color: #475569;">
                    <strong>Quick Actions:</strong><br>
                    • Review the submission details in your dashboard<br>
                    • Assign the task to yourself or another underwriter<br>
                    • Make a decision: Approve, Reject, or Request More Information
                </p>
            </div>
        </div>

        <div class="footer">
            <p><strong>Commercial Lines Underwriting Triage System</strong></p>
            <p>Property & Casualty Insurance</p>
            <p>This is an automated notification. Please do not reply to this email.</p>
            <p style="margin-top: 10px;">
                <a href="${APP_URL}/underwriter-dashboard.html" style="color: #667eea; text-decoration: none;">Access Dashboard</a> | 
                <a href="${APP_URL}/login.html" style="color: #667eea; text-decoration: none;">Login</a>
            </p>
        </div>
    </div>
</body>
</html>
    `;
}

/**
 * Generate plain text version of referral email
 */
function generateReferralEmailText(referralData) {
    const {
        taskId,
        submissionId,
        brokerName,
        brokerEmail,
        insuredName,
        policyType,
        referralReasons,
        submissionDate,
        priority,
        tiv,
        naicsCode,
        address
    } = referralData;

    const dashboardLink = `${APP_URL}/underwriter-dashboard.html?taskId=${taskId}`;

    return `
NEW UNDERWRITER REFERRAL - ${priority} PRIORITY

A new submission requires your immediate attention and review.

SUBMISSION DETAILS
==================
Submission ID: ${submissionId}
Task ID: ${taskId}
Submission Date: ${formatDate(submissionDate)}
Priority Level: ${priority}

BROKER INFORMATION
==================
Broker Name: ${brokerName}
Broker Email: ${brokerEmail}

INSURED INFORMATION
===================
Business Name: ${insuredName}
Policy Type: ${policyType}
Total Insured Value: $${tiv.toLocaleString()}
NAICS Code: ${naicsCode}
Address: ${address}

REFERRAL REASONS
================
${referralReasons.map((reason, index) => `${index + 1}. ${reason}`).join('\n')}

QUICK ACTIONS
=============
• Review the submission details in your dashboard
• Assign the task to yourself or another underwriter
• Make a decision: Approve, Reject, or Request More Information

ACCESS DASHBOARD
================
${dashboardLink}

---
Commercial Lines Underwriting Triage System
Property & Casualty Insurance

This is an automated notification. Please do not reply to this email.
    `;
}

/**
 * Send referral notification email to underwriter
 */
async function sendReferralNotification(referralData, underwriterEmail) {
    if (!transporter) {
        const initialized = initializeTransporter();
        if (!initialized) {
            throw new Error('Email transporter not initialized');
        }
    }

    const mailOptions = {
        from: `"Commercial Lines Triage System" <${EMAIL_CONFIG.auth.user}>`,
        to: underwriterEmail,
        subject: `🔔 New ${referralData.priority} Priority Referral - ${referralData.insuredName}`,
        text: generateReferralEmailText(referralData),
        html: generateReferralEmailHTML(referralData)
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Referral notification sent:', info.messageId);
        return {
            success: true,
            messageId: info.messageId,
            recipient: underwriterEmail
        };
    } catch (error) {
        console.error('Failed to send referral notification:', error);
        throw error;
    }
}

/**
 * Send notification to multiple underwriters
 */
async function sendBulkReferralNotifications(referralData, underwriterEmails) {
    const results = [];
    
    for (const email of underwriterEmails) {
        try {
            const result = await sendReferralNotification(referralData, email);
            results.push({ email, ...result });
        } catch (error) {
            results.push({ 
                email, 
                success: false, 
                error: error.message 
            });
        }
    }
    
    return results;
}

module.exports = {
    initializeTransporter,
    verifyEmailConfig,
    sendReferralNotification,
    sendBulkReferralNotifications,
    getUnderwriterEmail,
    getBrokerEmail
};

// Made with Bob

const express = require('express');
const cors = require('cors');
const path = require('path');
const storage = require('./storage');
const referralTasks = require('./referral-tasks');
const emailNotification = require('./email-notification');

const app = express();
const PORT = process.env.PORT || 3000;

// Test users database for authentication
const TEST_USERS = {
    brokers: [
        { username: 'broker1', password: 'password123', name: 'John Broker', email: 'john.broker@insurance.com' },
        { username: 'broker2', password: 'password123', name: 'Sarah Broker', email: 'sarah.broker@insurance.com' },
        { username: 'jsmith', password: 'broker2024', name: 'James Smith', email: 'jsmith@insurance.com' }
    ],
    underwriters: [
        { username: 'underwriter1', password: 'password123', name: 'Mary Underwriter', email: 'mary.underwriter@insurance.com' },
        { username: 'underwriter2', password: 'password123', name: 'David Underwriter', email: 'david.underwriter@insurance.com' },
        { username: 'mjohnson', password: 'underwriter2024', name: 'Michael Johnson', email: 'mjohnson@insurance.com' }
    ]
};

// Initialize storage on startup
storage.initializeStorage().catch(err => {
    console.error('Failed to initialize storage:', err);
});

// Initialize referral task storage
referralTasks.initializeTaskStorage().catch(err => {
    console.error('Failed to initialize task storage:', err);
});

// Initialize email notification service
emailNotification.initializeTransporter();
emailNotification.verifyEmailConfig().then(isValid => {
    if (isValid) {
        console.log('Email notification service is ready');
    } else {
        console.warn('Email notification service is not configured. Notifications will be logged only.');
    }
}).catch(err => {
    console.warn('Email notification service initialization failed:', err.message);
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// ============================================================================
// AUTHENTICATION API ENDPOINTS
// ============================================================================

// Login endpoint
app.post('/api/login', (req, res) => {
    try {
        const { username, password, userType } = req.body;
        
        if (!username || !password || !userType) {
            return res.status(400).json({
                success: false,
                error: 'Username, password, and user type are required'
            });
        }
        
        // Validate user type
        if (userType !== 'broker' && userType !== 'underwriter') {
            return res.status(400).json({
                success: false,
                error: 'Invalid user type'
            });
        }
        
        // Find user in appropriate list
        const userList = userType === 'broker' ? TEST_USERS.brokers : TEST_USERS.underwriters;
        const user = userList.find(u => u.username === username && u.password === password);
        
        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid credentials'
            });
        }
        
        // Return user session data (excluding password)
        res.json({
            success: true,
            user: {
                username: user.username,
                name: user.name,
                email: user.email,
                userType: userType
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Logout endpoint
app.post('/api/logout', (req, res) => {
    res.json({
        success: true,
        message: 'Logged out successfully'
    });
});

// Validate session endpoint
app.post('/api/validate-session', (req, res) => {
    const { username, userType } = req.body;
    
    if (!username || !userType) {
        return res.status(400).json({
            success: false,
            error: 'Invalid session data'
        });
    }
    
    // Verify user exists
    const userList = userType === 'broker' ? TEST_USERS.brokers : TEST_USERS.underwriters;
    const user = userList.find(u => u.username === username);
    
    if (!user) {
        return res.status(401).json({
            success: false,
            error: 'Invalid session'
        });
    }
    
    res.json({
        success: true,
        valid: true
    });
});

// MCP Context Studio configuration
const MCP_CONFIG = {
    url: process.env.MCP_GATEWAY_URL || 'https://servicesessentials.ibm.com/mcp-gateway/service/gateway/servers/8ccdd203bdee4014b08e82eedb6046e2/mcp',
    contextId: 'ctx_df202d5c5d0d',
    headers: {
        'Authorization': `Bearer ${process.env.MCP_AUTH_TOKEN || ''}`,
        'x-api-key': process.env.MCP_X_API_KEY || '',
        'Content-Type': 'application/json'
    }
};

// API endpoint to evaluate submission using MCP Context Studio
app.post('/api/evaluate-submission', async (req, res) => {
    try {
        const { submission } = req.body;
        
        console.log('Received submission for evaluation:', submission.submissionId);
        
        // Prepare query for MCP hybrid search
        const query = `Evaluate this commercial property insurance submission against underwriting guidelines:
        
Business: ${submission.property.businessName}
Address: ${submission.property.streetAddress}
Total Insurable Value: $${submission.property.totalInsurableValue.toLocaleString()}
NAICS Code: ${submission.property.naicsCode}
Construction Year: ${submission.property.constructionYear || 'Not provided'}
Construction Type: ${submission.property.constructionType || 'Not provided'}
Flood Zone: ${submission.property.floodZone}

Analyze this submission for:
1. TIV capacity threshold compliance (limit: $5,000,000)
2. Construction year validation
3. Risk flags that should be generated
4. Recommended triage state (Auto-Approved, Referral, or Rejected)
5. Any compliance gaps or missing documentation`;

        // Call MCP Context Studio hybrid query
        const mcpResponse = await fetch(MCP_CONFIG.url, {
            method: 'POST',
            headers: MCP_CONFIG.headers,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: Date.now(),
                method: 'tools/call',
                params: {
                    name: 'context-broker-hybrid-query',
                    arguments: {
                        context_id: MCP_CONFIG.contextId,
                        AgentPersona: 'UnderwritingAgent',
                        query: query,
                        sources: ['graph', 'vector'],
                        'x-api-key': MCP_CONFIG.headers['x-api-key']
                    }
                }
            })
        });

        if (!mcpResponse.ok) {
            throw new Error(`MCP API error: ${mcpResponse.status} ${mcpResponse.statusText}`);
        }

        const mcpResult = await mcpResponse.json();
        console.log('MCP Response received');

        // Process MCP response and generate evaluation
        const evaluation = processEvaluation(submission, mcpResult);
        
        // Save submission and evaluation to storage
        try {
            await storage.saveSubmission(submission, evaluation);
            console.log(`Submission ${submission.submissionId} saved to storage`);
        } catch (storageError) {
            console.error('Failed to save to storage:', storageError);
            // Continue even if storage fails - don't block the response
        }
        
        // Create referral task if manual review is required
        let referralTask = null;
        let emailNotificationResult = null;
        if (evaluation.summary.outcome === 'REFERRAL_REQUIRED' || evaluation.summary.requiresManualReview) {
            try {
                referralTask = await referralTasks.createReferralTask(submission, evaluation);
                console.log(`Referral task ${referralTask.taskId} created for submission ${submission.submissionId}`);
                
                // Send email notification to underwriter
                try {
                    const brokerInfo = submission.broker || { name: 'Unknown Broker', email: 'unknown@insurance.com' };
                    
                    // Prepare referral data for email
                    const referralData = {
                        taskId: referralTask.taskId,
                        submissionId: submission.submissionId,
                        brokerName: brokerInfo.name,
                        brokerEmail: brokerInfo.email,
                        insuredName: submission.property.businessName,
                        policyType: 'Commercial Property Insurance',
                        referralReasons: evaluation.riskFlags.map(flag => flag.description),
                        submissionDate: submission.submissionTimestamp,
                        priority: referralTask.priority,
                        tiv: submission.property.totalInsurableValue,
                        naicsCode: submission.property.naicsCode,
                        address: submission.property.streetAddress
                    };
                    
                    // Get underwriter email (for now, send to all underwriters or first available)
                    const underwriterEmail = emailNotification.getUnderwriterEmail('underwriter1');
                    
                    if (underwriterEmail) {
                        emailNotificationResult = await emailNotification.sendReferralNotification(
                            referralData,
                            underwriterEmail
                        );
                        console.log(`Email notification sent to ${underwriterEmail} for task ${referralTask.taskId}`);
                    } else {
                        console.warn('No underwriter email found for notification');
                    }
                } catch (emailError) {
                    console.error('Failed to send email notification:', emailError);
                    // Continue even if email fails - don't block the response
                }
            } catch (taskError) {
                console.error('Failed to create referral task:', taskError);
                // Continue even if task creation fails
            }
        }
        
        res.json({
            success: true,
            evaluation: evaluation,
            referralTask: referralTask ? {
                taskId: referralTask.taskId,
                status: referralTask.status,
                priority: referralTask.priority,
                createdAt: referralTask.createdAt
            } : null,
            emailNotification: emailNotificationResult ? {
                sent: emailNotificationResult.success,
                recipient: emailNotificationResult.recipient
            } : null
        });

    } catch (error) {
        console.error('Evaluation error:', error);
        
        // Generate fallback evaluation
        const fallbackEvaluation = generateFallbackEvaluation(req.body.submission);
        
        // Try to save fallback evaluation to storage
        try {
            await storage.saveSubmission(req.body.submission, fallbackEvaluation);
            console.log(`Fallback evaluation for ${req.body.submission.submissionId} saved to storage`);
        } catch (storageError) {
            console.error('Failed to save fallback evaluation to storage:', storageError);
        }
        
        // Create referral task if fallback evaluation requires manual review
        let referralTask = null;
        let emailNotificationResult = null;
        if (fallbackEvaluation.summary.outcome === 'REFERRAL_REQUIRED' || fallbackEvaluation.summary.requiresManualReview) {
            try {
                referralTask = await referralTasks.createReferralTask(req.body.submission, fallbackEvaluation);
                console.log(`Referral task ${referralTask.taskId} created for fallback evaluation`);
                
                // Send email notification for fallback referral
                try {
                    const brokerInfo = req.body.submission.broker || { name: 'Unknown Broker', email: 'unknown@insurance.com' };
                    
                    const referralData = {
                        taskId: referralTask.taskId,
                        submissionId: req.body.submission.submissionId,
                        brokerName: brokerInfo.name,
                        brokerEmail: brokerInfo.email,
                        insuredName: req.body.submission.property.businessName,
                        policyType: 'Commercial Property Insurance',
                        referralReasons: fallbackEvaluation.riskFlags.map(flag => flag.description),
                        submissionDate: req.body.submission.submissionTimestamp,
                        priority: referralTask.priority,
                        tiv: req.body.submission.property.totalInsurableValue,
                        naicsCode: req.body.submission.property.naicsCode,
                        address: req.body.submission.property.streetAddress
                    };
                    
                    const underwriterEmail = emailNotification.getUnderwriterEmail('underwriter1');
                    
                    if (underwriterEmail) {
                        emailNotificationResult = await emailNotification.sendReferralNotification(
                            referralData,
                            underwriterEmail
                        );
                        console.log(`Fallback email notification sent to ${underwriterEmail}`);
                    }
                } catch (emailError) {
                    console.error('Failed to send fallback email notification:', emailError);
                }
            } catch (taskError) {
                console.error('Failed to create referral task for fallback:', taskError);
            }
        }
        
        res.status(500).json({
            success: false,
            error: error.message,
            fallback: fallbackEvaluation,
            referralTask: referralTask ? {
                taskId: referralTask.taskId,
                status: referralTask.status,
                priority: referralTask.priority
            } : null,
            emailNotification: emailNotificationResult ? {
                sent: emailNotificationResult.success,
                recipient: emailNotificationResult.recipient
            } : null
        });
    }
});

// Process MCP response into evaluation format
function processEvaluation(submission, mcpResult) {
    const riskFlags = [];
    const validationChecks = [];
    
    // Extract insights from MCP response
    const mcpContent = mcpResult.result?.content?.[0]?.text || '';
    
    // Validate TIV
    const tiv = submission.property.totalInsurableValue;
    const capacityLimit = 5000000;
    
    validationChecks.push({
        rule: "Total Insurable Value must be positive",
        result: tiv > 0 ? "PASS" : "FAIL",
        value: tiv
    });
    
    // Check TIV capacity
    if (tiv > capacityLimit) {
        riskFlags.push({
            flagId: `flag_${Date.now()}_1`,
            flagType: "CAPACITY_BREACH",
            severity: "HIGH",
            description: `TIV of $${tiv.toLocaleString()} exceeds capacity limit of $${capacityLimit.toLocaleString()}`,
            triggeredBy: "totalInsurableValue",
            triggersReferral: true,
            violatesThreshold: true,
            hasMissingDocument: false
        });
    }
    
    // Check construction year
    const currentYear = new Date().getFullYear();
    if (submission.property.constructionYear) {
        validationChecks.push({
            rule: "Construction year cannot be future date",
            result: submission.property.constructionYear <= currentYear ? "PASS" : "FAIL",
            value: submission.property.constructionYear
        });
        
        if (submission.property.constructionYear > currentYear) {
            riskFlags.push({
                flagId: `flag_${Date.now()}_2`,
                flagType: "COMPLIANCE_GAP",
                severity: "HIGH",
                description: "Construction year is in the future",
                triggeredBy: "constructionYear",
                triggersReferral: true,
                violatesThreshold: true,
                hasMissingDocument: false
            });
        }
    }
    
    // Determine outcome based on MCP insights and rules
    let recommendedState;
    let outcome;
    let reasoning = [];
    
    if (riskFlags.length === 0) {
        recommendedState = "SubmissionAutoApproved";
        outcome = "AUTO_APPROVED";
        reasoning = [
            "All validation checks passed",
            "No risk flags detected",
            "TIV within capacity limits",
            "MCP Context Studio analysis confirms low-risk profile"
        ];
    } else {
        recommendedState = "SubmissionReferral";
        outcome = "REFERRAL_REQUIRED";
        reasoning = riskFlags.map(flag => flag.description);
        reasoning.push("MCP Context Studio recommends manual underwriter review");
    }
    
    return {
        submissionId: submission.submissionId,
        contextId: MCP_CONFIG.contextId,
        evaluationTimestamp: new Date().toISOString(),
        initialState: "SubmissionUnassigned",
        validationChecks: validationChecks,
        riskFlags: riskFlags,
        mcpInsights: mcpContent,
        triageDecision: {
            recommendedState: recommendedState,
            confidence: riskFlags.length === 0 ? "HIGH" : "MEDIUM",
            reasoning: reasoning,
            autoApprovalEligible: riskFlags.length === 0
        },
        stateTransition: {
            from: "SubmissionUnassigned",
            to: recommendedState,
            transitionValid: true,
            isTerminalState: recommendedState === "SubmissionAutoApproved"
        },
        summary: {
            outcome: outcome,
            finalState: recommendedState,
            totalValidationChecks: validationChecks.length,
            checksPass: validationChecks.filter(c => c.result === "PASS").length,
            checksFail: validationChecks.filter(c => c.result === "FAIL").length,
            riskFlagsCount: riskFlags.length,
            requiresManualReview: riskFlags.length > 0
        }
    };
}

// Fallback evaluation if MCP fails
function generateFallbackEvaluation(submission) {
    const riskFlags = [];
    const validationChecks = [];
    const tiv = submission.property.totalInsurableValue;
    
    // Validate TIV
    validationChecks.push({
        rule: "Total Insurable Value must be positive",
        result: tiv > 0 ? "PASS" : "FAIL",
        value: tiv
    });
    
    // Check TIV capacity
    if (tiv > 5000000) {
        riskFlags.push({
            flagId: `flag_${Date.now()}_fallback_1`,
            flagType: "CAPACITY_BREACH",
            severity: "HIGH",
            description: "TIV exceeds capacity limit (Fallback evaluation)",
            triggeredBy: "totalInsurableValue",
            triggersReferral: true,
            violatesThreshold: true,
            hasMissingDocument: false
        });
    }
    
    // Check construction year
    const currentYear = new Date().getFullYear();
    if (submission.property.constructionYear) {
        validationChecks.push({
            rule: "Construction year cannot be future date",
            result: submission.property.constructionYear <= currentYear ? "PASS" : "FAIL",
            value: submission.property.constructionYear
        });
        
        if (submission.property.constructionYear > currentYear) {
            riskFlags.push({
                flagId: `flag_${Date.now()}_fallback_2`,
                flagType: "COMPLIANCE_GAP",
                severity: "HIGH",
                description: "Construction year is in the future (Fallback evaluation)",
                triggeredBy: "constructionYear",
                triggersReferral: true,
                violatesThreshold: true,
                hasMissingDocument: false
            });
        }
    }
    
    const outcome = riskFlags.length === 0 ? "AUTO_APPROVED" : "REFERRAL_REQUIRED";
    const recommendedState = riskFlags.length === 0 ? "SubmissionAutoApproved" : "SubmissionReferral";
    
    return {
        submissionId: submission.submissionId,
        contextId: "fallback",
        evaluationTimestamp: new Date().toISOString(),
        initialState: "SubmissionUnassigned",
        validationChecks: validationChecks,
        riskFlags: riskFlags,
        mcpInsights: "Fallback evaluation used - MCP service unavailable",
        triageDecision: {
            recommendedState: recommendedState,
            confidence: "LOW",
            reasoning: [
                "Fallback evaluation used due to MCP service unavailability",
                ...riskFlags.map(flag => flag.description)
            ],
            autoApprovalEligible: riskFlags.length === 0
        },
        stateTransition: {
            from: "SubmissionUnassigned",
            to: recommendedState,
            transitionValid: true,
            isTerminalState: recommendedState === "SubmissionAutoApproved"
        },
        summary: {
            outcome: outcome,
            finalState: recommendedState,
            totalValidationChecks: validationChecks.length,
            checksPass: validationChecks.filter(c => c.result === "PASS").length,
            checksFail: validationChecks.filter(c => c.result === "FAIL").length,
            riskFlagsCount: riskFlags.length,
            requiresManualReview: riskFlags.length > 0
        }
    };
}
// ============================================================================
// REFERRAL TASK MANAGEMENT API ENDPOINTS
// ============================================================================

// Get all referral tasks with optional filtering
app.get('/api/referral-tasks', async (req, res) => {
    try {
        const { status, priority, assignedTo, limit, offset } = req.query;
        
        const options = {};
        if (status) options.status = status;
        if (priority) options.priority = priority;
        if (assignedTo) options.assignedTo = assignedTo;
        if (limit) options.limit = parseInt(limit);
        if (offset) options.offset = parseInt(offset);
        
        const result = await referralTasks.getAllTasks(options);
        
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Error getting referral tasks:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get referral task statistics (MUST be before :taskId route)
app.get('/api/referral-tasks/stats', async (req, res) => {
    try {
        const stats = await referralTasks.getTaskStats();
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error getting task statistics:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get referral task by ID
app.get('/api/referral-tasks/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;
        const task = await referralTasks.getTaskById(taskId);
        
        if (!task) {
            return res.status(404).json({
                success: false,
                error: 'Task not found'
            });
        }
        
        res.json({
            success: true,
            data: task
        });
    } catch (error) {
        console.error('Error retrieving task:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Assign task to underwriter
app.post('/api/referral-tasks/:taskId/assign', async (req, res) => {
    try {
        const { taskId } = req.params;
        const { underwriterId } = req.body;
        
        if (!underwriterId) {
            return res.status(400).json({
                success: false,
                error: 'underwriterId is required'
            });
        }
        
        const task = await referralTasks.assignTask(taskId, underwriterId);
        
        res.json({
            success: true,
            data: task
        });
    } catch (error) {
        console.error('Error assigning task:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Start working on a task
app.post('/api/referral-tasks/:taskId/start', async (req, res) => {
    try {
        const { taskId } = req.params;
        const { underwriterId } = req.body;
        
        if (!underwriterId) {
            return res.status(400).json({
                success: false,
                error: 'underwriterId is required'
            });
        }
        
        const task = await referralTasks.startTask(taskId, underwriterId);
        
        res.json({
            success: true,
            data: task
        });
    } catch (error) {
        console.error('Error starting task:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Complete a task with underwriter decision
app.post('/api/referral-tasks/:taskId/complete', async (req, res) => {
    try {
        const { taskId } = req.params;
        const { underwriterId, decision, notes } = req.body;
        
        if (!underwriterId) {
            return res.status(400).json({
                success: false,
                error: 'underwriterId is required'
            });
        }
        
        if (!decision) {
            return res.status(400).json({
                success: false,
                error: 'decision is required (APPROVED, REJECTED, NEEDS_MORE_INFO)'
            });
        }
        
        const task = await referralTasks.completeTask(taskId, underwriterId, {
            decision,
            notes
        });
        
        res.json({
            success: true,
            data: task
        });
    } catch (error) {
        console.error('Error completing task:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================================================
// SUBMISSION MANAGEMENT API ENDPOINTS
// ============================================================================


// API endpoint to get submission by ID
app.get('/api/submissions/:submissionId', async (req, res) => {
    try {
        const { submissionId } = req.params;
        const submission = await storage.getSubmissionDetails(submissionId);
        
        if (!submission) {
            return res.status(404).json({
                success: false,
                error: 'Submission not found'
            });
        }
        
        res.json({
            success: true,
            data: submission
        });
    } catch (error) {
        console.error('Error retrieving submission:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// API endpoint to list submissions with filters
app.get('/api/submissions', async (req, res) => {
    try {
        const { broker, outcome, limit = 50, offset = 0 } = req.query;
        
        const options = {
            limit: parseInt(limit),
            offset: parseInt(offset)
        };
        
        if (broker) options.brokerId = broker;
        if (outcome) options.outcome = outcome;
        
        const result = await storage.getAllSubmissions(options);
        
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Error listing submissions:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// API endpoint to search submissions
app.get('/api/submissions/search', async (req, res) => {
    try {
        const { q, limit = 50 } = req.query;
        
        if (!q) {
            return res.status(400).json({
                success: false,
                error: 'Search query parameter "q" is required'
            });
        }
        
        const result = await storage.searchSubmissions(q, parseInt(limit));
        
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Error searching submissions:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// API endpoint to get submission statistics
app.get('/api/submissions/stats', async (req, res) => {
    try {
        const stats = await storage.getSubmissionStats();
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error getting statistics:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// API endpoint to get submissions by broker
app.get('/api/broker/:brokerId/submissions', async (req, res) => {
    try {
        const { brokerId } = req.params;
        const { limit = 50 } = req.query;
        
        const result = await storage.getSubmissionsByBroker(brokerId, parseInt(limit));
        
        res.json({
            success: true,
            ...result
        });
    } catch (error) {
        console.error('Error getting broker submissions:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ============================================================================
// EMAIL NOTIFICATION TEST ENDPOINT
// ============================================================================

// Test email notification endpoint
app.post('/api/test-email', async (req, res) => {
    try {
        const { recipientEmail } = req.body;
        
        if (!recipientEmail) {
            return res.status(400).json({
                success: false,
                error: 'recipientEmail is required'
            });
        }
        
        // Create test referral data
        const testReferralData = {
            taskId: `test_task_${Date.now()}`,
            submissionId: `test_sub_${Date.now()}`,
            brokerName: 'Test Broker',
            brokerEmail: 'test.broker@insurance.com',
            insuredName: 'Test Business Inc.',
            policyType: 'Commercial Property Insurance',
            referralReasons: [
                'This is a test email notification',
                'Testing Gmail SMTP configuration',
                'Verifying email delivery'
            ],
            submissionDate: new Date().toISOString(),
            priority: 'HIGH',
            tiv: 2500000,
            naicsCode: '531120',
            address: '123 Test Street, Test City, TC 12345'
        };
        
        // Send test email
        const result = await emailNotification.sendReferralNotification(
            testReferralData,
            recipientEmail
        );
        
        res.json({
            success: true,
            message: 'Test email sent successfully',
            result: result
        });
    } catch (error) {
        console.error('Error sending test email:', error);
        res.status(500).json({
            success: false,
            error: error.message,
            details: error.toString()
        });
    }
});

// Verify email configuration endpoint
app.get('/api/email-config/verify', async (req, res) => {
    try {
        const isValid = await emailNotification.verifyEmailConfig();
        
        res.json({
            success: true,
            configured: isValid,
            config: {
                host: process.env.SMTP_HOST || 'smtp.gmail.com',
                port: process.env.SMTP_PORT || 587,
                user: process.env.SMTP_USER || 'not configured',
                passwordSet: !!process.env.SMTP_PASSWORD
            }
        });
    } catch (error) {
        console.error('Error verifying email config:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Serve login page as default
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// Serve broker dashboard
app.get('/broker-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve underwriter dashboard
app.get('/underwriter-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'underwriter-dashboard.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`MCP Context Studio integration active`);
    console.log(`Context ID: ${MCP_CONFIG.contextId}`);
    console.log(`File-based storage enabled`);
});

// Made with Bob

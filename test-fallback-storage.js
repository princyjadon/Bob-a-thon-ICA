/**
 * Test script to verify fallback evaluation storage
 * This simulates what happens when MCP service is unavailable
 */

const storage = require('./storage');

// Sample submission data
const testSubmission = {
  submissionId: "sub_fallback_test_001",
  submissionDate: new Date().toISOString(),
  status: "Pending",
  broker: {
    brokerId: "broker_fallback_001",
    brokerName: "Fallback Test Broker"
  },
  property: {
    businessName: "Fallback Test Business",
    streetAddress: "456 Test Ave",
    city: "Test City",
    state: "NY",
    zipCode: "10002",
    totalInsurableValue: 4500000,
    naicsCode: "541511",
    constructionYear: 2018,
    constructionType: "Frame",
    floodZone: "X"
  }
};

// Simulate the generateFallbackEvaluation function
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

async function testFallbackStorage() {
  console.log('\n🧪 Testing Fallback Evaluation Storage\n');
  console.log('='.repeat(60));
  
  try {
    // Initialize storage
    console.log('\n1️⃣  Initializing storage...');
    await storage.initializeStorage();
    console.log('   ✅ Storage initialized');
    
    // Generate fallback evaluation
    console.log('\n2️⃣  Generating fallback evaluation...');
    const fallbackEval = generateFallbackEvaluation(testSubmission);
    console.log('   ✅ Fallback evaluation generated');
    console.log(`   📊 Outcome: ${fallbackEval.summary.outcome}`);
    console.log(`   📊 Risk Flags: ${fallbackEval.summary.riskFlagsCount}`);
    
    // Save to storage
    console.log('\n3️⃣  Saving fallback evaluation to storage...');
    await storage.saveSubmission(testSubmission, fallbackEval);
    console.log('   ✅ Fallback evaluation saved successfully');
    
    // Retrieve and verify
    console.log('\n4️⃣  Retrieving saved submission...');
    const retrieved = await storage.getSubmissionDetails(testSubmission.submissionId);
    if (retrieved) {
      console.log('   ✅ Submission retrieved successfully');
      console.log(`   📊 Business: ${retrieved.submission.property.businessName}`);
      console.log(`   📊 TIV: $${retrieved.submission.property.totalInsurableValue.toLocaleString()}`);
      console.log(`   📊 Outcome: ${retrieved.evaluation.summary.outcome}`);
      console.log(`   📊 Context: ${retrieved.evaluation.contextId}`);
    } else {
      console.log('   ❌ Failed to retrieve submission');
    }
    
    // Get updated statistics
    console.log('\n5️⃣  Getting updated statistics...');
    const stats = await storage.getSubmissionStats();
    console.log('   ✅ Statistics retrieved:');
    console.log(`      Total Submissions: ${stats.totalSubmissions}`);
    console.log(`      Auto-Approved: ${stats.autoApproved}`);
    console.log(`      Referrals: ${stats.referrals}`);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Fallback storage test completed successfully!\n');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run test
testFallbackStorage();

// Made with Bob

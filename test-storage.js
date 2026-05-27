/**
 * Test script for file-based storage functionality
 * Run this with: node test-storage.js
 */

const storage = require('./storage');

// Sample submission data
const sampleSubmission = {
  submissionId: "sub_test_storage_001",
  submissionDate: "2026-05-24T12:00:00Z",
  status: "Pending",
  broker: {
    brokerId: "broker_001",
    brokerName: "Test Broker LLC"
  },
  property: {
    businessName: "Test Business Inc",
    streetAddress: "123 Main St",
    city: "New York",
    state: "NY",
    zipCode: "10001",
    totalInsurableValue: 3500000,
    naicsCode: "541511",
    constructionYear: 2015,
    constructionType: "Frame",
    floodZone: "X"
  }
};

const sampleEvaluation = {
  submissionId: "sub_test_storage_001",
  contextId: "ctx_test",
  evaluationTimestamp: new Date().toISOString(),
  initialState: "SubmissionUnassigned",
  validationChecks: [
    {
      rule: "Total Insurable Value must be positive",
      result: "PASS",
      value: 3500000
    }
  ],
  riskFlags: [],
  mcpInsights: "Test insights from MCP",
  triageDecision: {
    recommendedState: "SubmissionAutoApproved",
    confidence: "HIGH",
    reasoning: ["All validation checks passed", "No risk flags detected"],
    autoApprovalEligible: true
  },
  stateTransition: {
    from: "SubmissionUnassigned",
    to: "SubmissionAutoApproved",
    transitionValid: true,
    isTerminalState: true
  },
  summary: {
    outcome: "AUTO_APPROVED",
    finalState: "SubmissionAutoApproved",
    totalValidationChecks: 1,
    checksPass: 1,
    checksFail: 0,
    riskFlagsCount: 0,
    requiresManualReview: false
  }
};

async function runTests() {
  console.log('\n🧪 Testing File-Based Storage\n');
  console.log('='.repeat(60));
  
  try {
    // Test 1: Initialize storage
    console.log('\n1️⃣  Initializing storage...');
    await storage.initializeStorage();
    console.log('   ✅ Storage initialized successfully');
    
    // Test 2: Save submission
    console.log('\n2️⃣  Saving test submission...');
    const filepath = await storage.saveSubmission(sampleSubmission, sampleEvaluation);
    console.log(`   ✅ Submission saved to: ${filepath}`);
    
    // Test 3: Retrieve by ID
    console.log('\n3️⃣  Retrieving submission by ID...');
    const retrieved = await storage.getSubmissionDetails(sampleSubmission.submissionId);
    if (retrieved) {
      console.log('   ✅ Submission retrieved successfully');
      console.log(`   📊 Business: ${retrieved.submission.property.businessName}`);
      console.log(`   📊 TIV: $${retrieved.submission.property.totalInsurableValue.toLocaleString()}`);
      console.log(`   📊 Outcome: ${retrieved.evaluation.summary.outcome}`);
    } else {
      console.log('   ❌ Failed to retrieve submission');
    }
    
    // Test 4: Get all submissions
    console.log('\n4️⃣  Getting all submissions...');
    const allSubmissions = await storage.getAllSubmissions({ limit: 10 });
    console.log(`   ✅ Found ${allSubmissions.total} submission(s)`);
    if (allSubmissions.data.length > 0) {
      console.log('   📋 Recent submissions:');
      allSubmissions.data.slice(0, 3).forEach((sub, idx) => {
        console.log(`      ${idx + 1}. ${sub.submissionId} - ${sub.businessName} (${sub.outcome})`);
      });
    }
    
    // Test 5: Search submissions
    console.log('\n5️⃣  Searching submissions...');
    const searchResults = await storage.searchSubmissions('Test', 10);
    console.log(`   ✅ Found ${searchResults.total} matching submission(s)`);
    
    // Test 6: Get statistics
    console.log('\n6️⃣  Getting statistics...');
    const stats = await storage.getSubmissionStats();
    console.log('   ✅ Statistics retrieved:');
    console.log(`      Total Submissions: ${stats.totalSubmissions}`);
    console.log(`      Auto-Approved: ${stats.autoApproved}`);
    console.log(`      Referrals: ${stats.referrals}`);
    console.log(`      Manual Reviews: ${stats.manualReviews}`);
    console.log(`      Average TIV: $${stats.avgTiv.toLocaleString(undefined, {maximumFractionDigits: 2})}`);
    console.log(`      Total TIV: $${stats.totalTiv.toLocaleString()}`);
    
    // Test 7: Get by broker
    console.log('\n7️⃣  Getting submissions by broker...');
    const brokerSubmissions = await storage.getSubmissionsByBroker('broker_001', 10);
    console.log(`   ✅ Found ${brokerSubmissions.total} submission(s) for broker_001`);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ All tests completed successfully!\n');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run tests
runTests();

// Made with Bob

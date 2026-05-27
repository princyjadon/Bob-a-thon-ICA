/**
 * Test script for referral task workflow
 * Tests the complete flow from submission to task completion
 */

const referralTasks = require('./referral-tasks');
const storage = require('./storage');

// Sample submission that will trigger a referral
const referralSubmission = {
  submissionId: "sub_referral_test_001",
  submissionDate: new Date().toISOString(),
  status: "UNASSIGNED",
  broker: {
    brokerId: "broker_ref_001",
    brokerName: "Referral Test Broker"
  },
  property: {
    businessName: "High Risk Business Inc",
    streetAddress: "789 Risk Ave",
    city: "Test City",
    state: "NY",
    zipCode: "10003",
    totalInsurableValue: 8500000, // Exceeds capacity limit
    naicsCode: "541511",
    constructionYear: 2010,
    constructionType: "Frame",
    floodZone: "X"
  }
};

// Sample evaluation with referral required
const referralEvaluation = {
  submissionId: "sub_referral_test_001",
  contextId: "test_context",
  evaluationTimestamp: new Date().toISOString(),
  initialState: "SubmissionUnassigned",
  validationChecks: [
    {
      rule: "Total Insurable Value must be positive",
      result: "PASS",
      value: 8500000
    },
    {
      rule: "Construction year cannot be future date",
      result: "PASS",
      value: 2010
    }
  ],
  riskFlags: [
    {
      flagId: `flag_${Date.now()}_1`,
      flagType: "CAPACITY_BREACH",
      severity: "HIGH",
      description: "TIV of $8,500,000 exceeds capacity limit of $5,000,000",
      triggeredBy: "totalInsurableValue",
      triggersReferral: true,
      violatesThreshold: true,
      hasMissingDocument: false
    },
    {
      flagId: `flag_${Date.now()}_2`,
      flagType: "HIGH_VALUE",
      severity: "MEDIUM",
      description: "Property value requires senior underwriter review",
      triggeredBy: "totalInsurableValue",
      triggersReferral: true,
      violatesThreshold: false,
      hasMissingDocument: false
    }
  ],
  mcpInsights: "High-value property requiring manual underwriting review",
  triageDecision: {
    recommendedState: "SubmissionReferral",
    confidence: "HIGH",
    reasoning: [
      "TIV exceeds capacity limit",
      "Multiple risk flags detected",
      "Requires senior underwriter approval"
    ],
    autoApprovalEligible: false
  },
  stateTransition: {
    from: "SubmissionUnassigned",
    to: "SubmissionReferral",
    transitionValid: true,
    isTerminalState: false
  },
  summary: {
    outcome: "REFERRAL_REQUIRED",
    finalState: "SubmissionReferral",
    totalValidationChecks: 2,
    checksPass: 2,
    checksFail: 0,
    riskFlagsCount: 2,
    requiresManualReview: true
  }
};

async function testReferralWorkflow() {
  console.log('\n🧪 Testing Referral Task Workflow\n');
  console.log('='.repeat(70));
  
  try {
    // Step 1: Initialize storage
    console.log('\n1️⃣  Initializing storage systems...');
    await storage.initializeStorage();
    await referralTasks.initializeTaskStorage();
    console.log('   ✅ Storage systems initialized');
    
    // Step 2: Save submission
    console.log('\n2️⃣  Saving submission with referral evaluation...');
    await storage.saveSubmission(referralSubmission, referralEvaluation);
    console.log('   ✅ Submission saved');
    console.log(`   📊 Submission ID: ${referralSubmission.submissionId}`);
    console.log(`   📊 Outcome: ${referralEvaluation.summary.outcome}`);
    console.log(`   📊 Risk Flags: ${referralEvaluation.summary.riskFlagsCount}`);
    
    // Step 3: Create referral task
    console.log('\n3️⃣  Creating referral task...');
    const task = await referralTasks.createReferralTask(referralSubmission, referralEvaluation);
    console.log('   ✅ Referral task created');
    console.log(`   📋 Task ID: ${task.taskId}`);
    console.log(`   📋 Status: ${task.status}`);
    console.log(`   📋 Priority: ${task.priority}`);
    console.log(`   📋 Risk Flags: ${task.riskFlags.length}`);
    
    // Step 4: Get task statistics
    console.log('\n4️⃣  Getting task statistics...');
    const stats = await referralTasks.getTaskStats();
    console.log('   ✅ Statistics retrieved:');
    console.log(`      Total Tasks: ${stats.total}`);
    console.log(`      Pending: ${stats.pending}`);
    console.log(`      Urgent Priority: ${stats.byPriority.urgent}`);
    console.log(`      High Priority: ${stats.byPriority.high}`);
    
    // Step 5: Assign task to underwriter
    console.log('\n5️⃣  Assigning task to underwriter...');
    const underwriterId = 'UW001';
    const assignedTask = await referralTasks.assignTask(task.taskId, underwriterId);
    console.log('   ✅ Task assigned');
    console.log(`   👤 Assigned to: ${assignedTask.assignedTo}`);
    console.log(`   📅 Assigned at: ${assignedTask.assignedAt}`);
    console.log(`   📊 Status: ${assignedTask.status}`);
    
    // Step 6: Start working on task
    console.log('\n6️⃣  Starting work on task...');
    const startedTask = await referralTasks.startTask(task.taskId, underwriterId);
    console.log('   ✅ Task started');
    console.log(`   📊 Status: ${startedTask.status}`);
    
    // Step 7: Complete task with decision
    console.log('\n7️⃣  Completing task with underwriter decision...');
    const decision = {
      decision: 'APPROVED',
      notes: 'Approved with conditions: Requires additional windstorm coverage and annual property inspection. TIV approved at $8.5M with 20% coinsurance clause.'
    };
    const completedTask = await referralTasks.completeTask(task.taskId, underwriterId, decision);
    console.log('   ✅ Task completed');
    console.log(`   📊 Status: ${completedTask.status}`);
    console.log(`   ✅ Decision: ${completedTask.underwriterDecision}`);
    console.log(`   📝 Notes: ${completedTask.underwriterNotes}`);
    console.log(`   👤 Completed by: ${completedTask.completedBy}`);
    console.log(`   📅 Completed at: ${completedTask.completedAt}`);
    
    // Step 8: Retrieve completed task
    console.log('\n8️⃣  Retrieving completed task...');
    const retrievedTask = await referralTasks.getTaskById(task.taskId);
    if (retrievedTask) {
      console.log('   ✅ Task retrieved successfully');
      console.log(`   📋 Task ID: ${retrievedTask.taskId}`);
      console.log(`   📊 Final Status: ${retrievedTask.status}`);
      console.log(`   ✅ Decision: ${retrievedTask.underwriterDecision}`);
    }
    
    // Step 9: Get all tasks
    console.log('\n9️⃣  Getting all tasks...');
    const allTasks = await referralTasks.getAllTasks({ limit: 10 });
    console.log(`   ✅ Found ${allTasks.total} task(s)`);
    if (allTasks.data.length > 0) {
      console.log('   📋 Recent tasks:');
      allTasks.data.slice(0, 3).forEach((t, idx) => {
        console.log(`      ${idx + 1}. ${t.taskId} - ${t.businessName} (${t.status})`);
      });
    }
    
    // Step 10: Get updated statistics
    console.log('\n🔟  Getting updated statistics...');
    const finalStats = await referralTasks.getTaskStats();
    console.log('   ✅ Final statistics:');
    console.log(`      Total Tasks: ${finalStats.total}`);
    console.log(`      Pending: ${finalStats.pending}`);
    console.log(`      In Progress: ${finalStats.inProgress}`);
    console.log(`      Completed: ${finalStats.completed}`);
    
    console.log('\n' + '='.repeat(70));
    console.log('✅ Referral workflow test completed successfully!\n');
    
    console.log('📝 Summary:');
    console.log('   • Submission created and saved');
    console.log('   • Referral task automatically created');
    console.log('   • Task assigned to underwriter');
    console.log('   • Underwriter started and completed task');
    console.log('   • Decision recorded with notes');
    console.log('   • All data persisted to file system\n');
    
    console.log('🌐 Next Steps:');
    console.log('   1. Start the server: npm start');
    console.log('   2. Open underwriter dashboard: http://localhost:3000/underwriter-dashboard.html');
    console.log('   3. View tasks and manage referrals\n');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run test
testReferralWorkflow();

// Made with Bob

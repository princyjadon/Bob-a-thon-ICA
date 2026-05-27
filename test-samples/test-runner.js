/**
 * Automated Test Runner for Commercial Lines Underwriting Triage System
 * 
 * This script runs all test cases against the API and validates results.
 * 
 * Usage:
 *   node test-samples/test-runner.js
 * 
 * Prerequisites:
 *   - Server must be running on http://localhost:3000
 *   - Run: npm start (in separate terminal)
 */

const fs = require('fs');
const path = require('path');

// Test configuration
const API_URL = 'http://localhost:3000/api/evaluate-submission';
const TEST_DIR = __dirname;

// Test cases with expected outcomes
const testCases = [
  {
    file: 'test-case-1-auto-approval.json',
    name: 'Auto-Approval (Clean Path)',
    expectedOutcome: 'AUTO_APPROVED',
    expectedFlags: 0,
    expectedState: 'SubmissionAutoApproved'
  },
  {
    file: 'test-case-2-capacity-breach.json',
    name: 'Capacity Breach Referral',
    expectedOutcome: 'REFERRAL_REQUIRED',
    expectedFlags: 1,
    expectedState: 'SubmissionReferral',
    expectedFlagTypes: ['CAPACITY_BREACH']
  },
  {
    file: 'test-case-3-invalid-year.json',
    name: 'Invalid Construction Year',
    expectedOutcome: 'REFERRAL_REQUIRED',
    expectedFlags: 1,
    expectedState: 'SubmissionReferral',
    expectedFlagTypes: ['COMPLIANCE_GAP']
  },
  {
    file: 'test-case-4-missing-documents.json',
    name: 'Missing Required Documents',
    expectedOutcome: 'REFERRAL_REQUIRED',
    expectedState: 'SubmissionReferral'
  },
  {
    file: 'test-case-5-multiple-issues.json',
    name: 'Multiple Critical Issues',
    expectedOutcome: 'REFERRAL_REQUIRED',
    expectedState: 'SubmissionReferral',
    minFlags: 2
  },
  {
    file: 'test-case-6-edge-case-limit.json',
    name: 'Edge Case - Exact Capacity Limit',
    expectedOutcome: 'AUTO_APPROVED',
    expectedFlags: 0,
    expectedState: 'SubmissionAutoApproved'
  }
];

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

// Helper function to colorize output
function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

// Helper function to print test header
function printHeader(text) {
  console.log('\n' + colorize('='.repeat(80), 'cyan'));
  console.log(colorize(text, 'bright'));
  console.log(colorize('='.repeat(80), 'cyan'));
}

// Helper function to print test result
function printResult(passed, message) {
  const symbol = passed ? '✓' : '✗';
  const color = passed ? 'green' : 'red';
  console.log(colorize(`  ${symbol} ${message}`, color));
}

// Run a single test case
async function runTest(testCase) {
  const filePath = path.join(TEST_DIR, testCase.file);
  
  try {
    // Read test data
    const testData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    console.log(colorize(`\n📋 Test: ${testCase.name}`, 'blue'));
    console.log(colorize(`   File: ${testCase.file}`, 'cyan'));
    console.log(colorize(`   Submission ID: ${testData.submissionId}`, 'cyan'));
    
    // Make API call
    const startTime = Date.now();
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testData)
    });
    const duration = Date.now() - startTime;
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    
    // Validate results
    let allPassed = true;
    const evaluation = result.evaluation || result.fallback;
    
    if (!evaluation) {
      printResult(false, 'No evaluation data in response');
      return false;
    }
    
    // Check outcome
    const outcomeMatch = evaluation.summary.outcome === testCase.expectedOutcome;
    printResult(outcomeMatch, `Outcome: ${evaluation.summary.outcome} (expected: ${testCase.expectedOutcome})`);
    allPassed = allPassed && outcomeMatch;
    
    // Check state
    if (testCase.expectedState) {
      const stateMatch = evaluation.summary.finalState === testCase.expectedState;
      printResult(stateMatch, `Final State: ${evaluation.summary.finalState} (expected: ${testCase.expectedState})`);
      allPassed = allPassed && stateMatch;
    }
    
    // Check risk flags count
    if (testCase.expectedFlags !== undefined) {
      const flagsMatch = evaluation.summary.riskFlagsCount === testCase.expectedFlags;
      printResult(flagsMatch, `Risk Flags: ${evaluation.summary.riskFlagsCount} (expected: ${testCase.expectedFlags})`);
      allPassed = allPassed && flagsMatch;
    }
    
    // Check minimum flags
    if (testCase.minFlags !== undefined) {
      const minFlagsMatch = evaluation.summary.riskFlagsCount >= testCase.minFlags;
      printResult(minFlagsMatch, `Risk Flags: ${evaluation.summary.riskFlagsCount} (expected: >= ${testCase.minFlags})`);
      allPassed = allPassed && minFlagsMatch;
    }
    
    // Check flag types
    if (testCase.expectedFlagTypes && evaluation.riskFlags) {
      const flagTypes = evaluation.riskFlags.map(f => f.flagType);
      const typesMatch = testCase.expectedFlagTypes.every(type => flagTypes.includes(type));
      printResult(typesMatch, `Flag Types: ${flagTypes.join(', ')} (expected: ${testCase.expectedFlagTypes.join(', ')})`);
      allPassed = allPassed && typesMatch;
    }
    
    // Print performance
    console.log(colorize(`   ⏱️  Response Time: ${duration}ms`, 'yellow'));
    
    // Print summary details
    if (evaluation.riskFlags && evaluation.riskFlags.length > 0) {
      console.log(colorize('   Risk Flags Detected:', 'yellow'));
      evaluation.riskFlags.forEach(flag => {
        console.log(colorize(`     - ${flag.flagType} (${flag.severity}): ${flag.description}`, 'yellow'));
      });
    }
    
    return allPassed;
    
  } catch (error) {
    printResult(false, `Error: ${error.message}`);
    return false;
  }
}

// Main test runner
async function runAllTests() {
  printHeader('Commercial Lines Underwriting Triage System - Test Suite');
  console.log(colorize('Testing API endpoint: ' + API_URL, 'cyan'));
  console.log(colorize('Total test cases: ' + testCases.length, 'cyan'));
  
  const results = [];
  
  for (const testCase of testCases) {
    const passed = await runTest(testCase);
    results.push({ name: testCase.name, passed });
  }
  
  // Print summary
  printHeader('Test Results Summary');
  
  const passedCount = results.filter(r => r.passed).length;
  const failedCount = results.length - passedCount;
  
  results.forEach(result => {
    printResult(result.passed, result.name);
  });
  
  console.log('\n' + colorize('─'.repeat(80), 'cyan'));
  console.log(colorize(`Total: ${results.length} | Passed: ${passedCount} | Failed: ${failedCount}`, 'bright'));
  
  if (failedCount === 0) {
    console.log(colorize('\n🎉 All tests passed!', 'green'));
  } else {
    console.log(colorize(`\n⚠️  ${failedCount} test(s) failed`, 'red'));
  }
  
  console.log(colorize('─'.repeat(80), 'cyan') + '\n');
  
  // Exit with appropriate code
  process.exit(failedCount > 0 ? 1 : 0);
}

// Check if server is running
async function checkServer() {
  try {
    const response = await fetch('http://localhost:3000/');
    if (response.ok) {
      return true;
    }
  } catch (error) {
    return false;
  }
  return false;
}

// Entry point
(async () => {
  console.log(colorize('\n🚀 Starting test runner...', 'bright'));
  
  // Check if server is running
  const serverRunning = await checkServer();
  if (!serverRunning) {
    console.log(colorize('\n❌ Error: Server is not running on http://localhost:3000', 'red'));
    console.log(colorize('   Please start the server first: npm start', 'yellow'));
    console.log(colorize('   Then run this test script again.\n', 'yellow'));
    process.exit(1);
  }
  
  console.log(colorize('✓ Server is running', 'green'));
  
  // Run all tests
  await runAllTests();
})();

// Made with Bob

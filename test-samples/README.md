# Test Sample Submissions
## Commercial Lines Underwriting Triage System

This directory contains comprehensive test cases for the Commercial Lines Underwriting Triage System. Each test case is designed to validate specific evaluation scenarios and business rules.

---

## Test Cases Overview

### Test Case 1: Auto-Approval (Clean Path)
**File:** [`test-case-1-auto-approval.json`](test-case-1-auto-approval.json)

**Scenario:** Ideal submission that meets all criteria for automatic approval

**Key Attributes:**
- TIV: $2,500,000 (well below $5M limit)
- Construction Year: 1995 (valid historical date)
- Flood Zone: X (low risk)
- All documents present: ✓ No Known Loss Letter, ✓ Windstorm Mitigation Report
- Construction Type: Fire-resistive (best rating)

**Expected Result:** ✅ AUTO_APPROVED
- No risk flags
- All validation checks pass
- Terminal state: `SubmissionAutoApproved`

---

### Test Case 2: Capacity Breach Referral
**File:** [`test-case-2-capacity-breach.json`](test-case-2-capacity-breach.json)

**Scenario:** Submission exceeds underwriting capacity limit

**Key Attributes:**
- TIV: $7,500,000 (exceeds $5M limit by 50%)
- Construction Year: 2010 (valid)
- Flood Zone: X (low risk)
- All documents present

**Expected Result:** ⚠️ REFERRAL_REQUIRED
- Risk Flag: CAPACITY_BREACH (HIGH severity)
- Requires manual underwriter review
- State: `SubmissionReferral`

---

### Test Case 3: Invalid Construction Year
**File:** [`test-case-3-invalid-year.json`](test-case-3-invalid-year.json)

**Scenario:** Future construction year (data validation failure)

**Key Attributes:**
- TIV: $1,500,000 (within limits)
- Construction Year: 2030 (future date - invalid)
- Flood Zone: X (low risk)
- Missing documents: ✗ No Known Loss Letter, ✗ Windstorm Mitigation Report

**Expected Result:** ⚠️ REFERRAL_REQUIRED
- Risk Flag: COMPLIANCE_GAP (HIGH severity)
- Validation failure: Construction year cannot be future date
- State: `SubmissionReferral`

---

### Test Case 4: Missing Required Documents
**File:** [`test-case-4-missing-documents.json`](test-case-4-missing-documents.json)

**Scenario:** Coastal property with missing critical documentation

**Key Attributes:**
- TIV: $3,200,000 (within limits)
- Construction Year: 2005 (valid)
- Flood Zone: AE (high-risk flood zone)
- Missing documents: ✗ No Known Loss Letter, ✗ Windstorm Mitigation Report
- Location: Miami Beach, FL (coastal/hurricane zone)

**Expected Result:** ⚠️ REFERRAL_REQUIRED
- Risk Flag: COMPLIANCE_GAP (missing documents)
- Potential Risk Flag: FLOOD_HAZARD (high-risk zone)
- State: `SubmissionReferral`

---

### Test Case 5: Multiple Critical Issues
**File:** [`test-case-5-multiple-issues.json`](test-case-5-multiple-issues.json)

**Scenario:** Worst-case submission with multiple severe violations

**Key Attributes:**
- TIV: $8,500,000 (70% over capacity limit)
- Construction Year: 2035 (future date - invalid)
- Flood Zone: VE (coastal high-hazard area)
- Missing documents: ✗ No Known Loss Letter, ✗ Windstorm Mitigation Report
- Construction Type: Frame (lowest rating)
- Location: New Orleans, LA (high-risk flood area)

**Expected Result:** ⚠️ REFERRAL_REQUIRED (or potential REJECTION)
- Multiple Risk Flags:
  - CAPACITY_BREACH (HIGH severity)
  - COMPLIANCE_GAP (HIGH severity - future year)
  - COMPLIANCE_GAP (HIGH severity - missing documents)
  - FLOOD_HAZARD (HIGH severity - VE zone)
- State: `SubmissionReferral` or `SubmissionRejected`

---

### Test Case 6: Edge Case - Exact Capacity Limit
**File:** [`test-case-6-edge-case-limit.json`](test-case-6-edge-case-limit.json)

**Scenario:** TIV exactly at the $5M capacity threshold

**Key Attributes:**
- TIV: $5,000,000 (exactly at limit)
- Construction Year: 2020 (valid, recent)
- Flood Zone: X (low risk)
- All documents present
- Construction Type: Fire-resistive

**Expected Result:** ✅ AUTO_APPROVED (boundary test)
- TIV ≤ $5M should pass (not exceed)
- No risk flags
- State: `SubmissionAutoApproved`

**Note:** This tests the boundary condition. If business rules use `>` (greater than), this should auto-approve. If using `>=` (greater than or equal), this would trigger referral.

---

## How to Use These Test Cases

### Method 1: Web Interface Testing
1. Start the server: `npm start`
2. Open http://localhost:3000
3. Manually enter data from each test case into the form
4. Submit and verify results match expected outcomes

### Method 2: API Testing with cURL
```bash
# Test Case 1: Auto-Approval
curl -X POST http://localhost:3000/api/evaluate-submission \
  -H "Content-Type: application/json" \
  -d @test-samples/test-case-1-auto-approval.json

# Test Case 2: Capacity Breach
curl -X POST http://localhost:3000/api/evaluate-submission \
  -H "Content-Type: application/json" \
  -d @test-samples/test-case-2-capacity-breach.json

# Test Case 3: Invalid Year
curl -X POST http://localhost:3000/api/evaluate-submission \
  -H "Content-Type: application/json" \
  -d @test-samples/test-case-3-invalid-year.json

# Test Case 4: Missing Documents
curl -X POST http://localhost:3000/api/evaluate-submission \
  -H "Content-Type: application/json" \
  -d @test-samples/test-case-4-missing-documents.json

# Test Case 5: Multiple Issues
curl -X POST http://localhost:3000/api/evaluate-submission \
  -H "Content-Type: application/json" \
  -d @test-samples/test-case-5-multiple-issues.json

# Test Case 6: Edge Case
curl -X POST http://localhost:3000/api/evaluate-submission \
  -H "Content-Type: application/json" \
  -d @test-samples/test-case-6-edge-case-limit.json
```

### Method 3: Automated Testing Script
```javascript
// test-runner.js
const fs = require('fs');
const path = require('path');

const testFiles = [
  'test-case-1-auto-approval.json',
  'test-case-2-capacity-breach.json',
  'test-case-3-invalid-year.json',
  'test-case-4-missing-documents.json',
  'test-case-5-multiple-issues.json',
  'test-case-6-edge-case-limit.json'
];

async function runTests() {
  for (const file of testFiles) {
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, file)));
    const response = await fetch('http://localhost:3000/api/evaluate-submission', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    console.log(`\n${file}:`, result.evaluation.summary);
  }
}

runTests();
```

---

## Validation Checklist

Use this checklist to verify each test case produces expected results:

- [ ] **Test Case 1**: AUTO_APPROVED, 0 risk flags, terminal state
- [ ] **Test Case 2**: REFERRAL_REQUIRED, CAPACITY_BREACH flag
- [ ] **Test Case 3**: REFERRAL_REQUIRED, COMPLIANCE_GAP flag (future year)
- [ ] **Test Case 4**: REFERRAL_REQUIRED, COMPLIANCE_GAP flag (missing docs)
- [ ] **Test Case 5**: REFERRAL_REQUIRED, multiple HIGH severity flags
- [ ] **Test Case 6**: AUTO_APPROVED (boundary test at exactly $5M)

---

## Business Rules Tested

### Capacity Rules
- ✅ TIV ≤ $5,000,000 → Auto-approve eligible
- ⚠️ TIV > $5,000,000 → CAPACITY_BREACH flag

### Temporal Validation
- ✅ Construction year ≤ current year → Valid
- ⚠️ Construction year > current year → COMPLIANCE_GAP flag

### Documentation Requirements
- ✅ All required documents present → Compliant
- ⚠️ Missing critical documents → COMPLIANCE_GAP flag

### Flood Zone Assessment
- ✅ Zone X (low risk) → No flag
- ⚠️ Zone AE, VE (high risk) → FLOOD_HAZARD flag

---

## Additional Test Scenarios to Consider

### Future Enhancements
1. **Minimum TIV Test**: Property value below minimum threshold
2. **Invalid NAICS Code**: Non-existent or malformed industry code
3. **Historical Building**: Very old construction year (e.g., 1850)
4. **Zero Value Test**: TIV = $0 (should fail validation)
5. **Negative Value Test**: TIV < $0 (should fail validation)
6. **Missing Required Fields**: Incomplete submission data
7. **Invalid State Codes**: Non-existent state abbreviations
8. **Special Characters**: Business names with unusual characters
9. **International Addresses**: Non-US properties (if applicable)
10. **Concurrent Submissions**: Same property, multiple submissions

---

## Expected Response Format

All test cases should return responses in this format:

```json
{
  "success": true,
  "evaluation": {
    "submissionId": "sub_test_xxx",
    "contextId": "ctx_df202d5c5d0d",
    "evaluationTimestamp": "2026-05-24T06:00:00.000Z",
    "initialState": "SubmissionUnassigned",
    "validationChecks": [...],
    "riskFlags": [...],
    "mcpInsights": "...",
    "triageDecision": {
      "recommendedState": "SubmissionAutoApproved|SubmissionReferral",
      "confidence": "HIGH|MEDIUM|LOW",
      "reasoning": [...],
      "autoApprovalEligible": true|false
    },
    "stateTransition": {
      "from": "SubmissionUnassigned",
      "to": "SubmissionAutoApproved|SubmissionReferral",
      "transitionValid": true,
      "isTerminalState": true|false
    },
    "summary": {
      "outcome": "AUTO_APPROVED|REFERRAL_REQUIRED",
      "finalState": "SubmissionAutoApproved|SubmissionReferral",
      "totalValidationChecks": 2,
      "checksPass": 2,
      "checksFail": 0,
      "riskFlagsCount": 0,
      "requiresManualReview": false
    }
  }
}
```

---

## Troubleshooting

### Common Issues

1. **MCP Connection Failures**
   - System should fall back to local rule-based evaluation
   - Check `.bob/mcp.json` configuration
   - Verify authentication tokens

2. **Unexpected Results**
   - Review server logs for evaluation details
   - Check browser console for client-side errors
   - Verify test data matches expected format

3. **Performance Issues**
   - MCP queries may take 2-5 seconds
   - Fallback mode should respond in < 2 seconds
   - Check network connectivity

---

**Built with Bob** 🤖 | **Test Suite v1.0** 📋
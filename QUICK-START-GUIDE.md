# Quick Start Guide
## Underwriter Referral Task System

---

## 🚀 Getting Started

### 1. Start the Server

```bash
npm start
```

You should see:
```
Server running on http://localhost:3000
MCP Context Studio integration active
File-based storage initialized successfully
Referral task storage initialized successfully
File-based storage enabled
```

### 2. Access the Underwriter Dashboard

Open your browser and navigate to:
```
http://localhost:3000/underwriter-dashboard.html
```

---

## 📊 Dashboard Overview

### Statistics Cards (Top Section)
- **Total Tasks** - All referral tasks in the system
- **Pending** - Tasks waiting to be assigned
- **In Progress** - Tasks currently being worked on
- **Urgent** - High-priority urgent tasks
- **High Priority** - High-priority tasks
- **Completed** - Finished tasks

### Filters
- **Status**: Filter by PENDING, ASSIGNED, IN_PROGRESS, COMPLETED
- **Priority**: Filter by URGENT, HIGH, MEDIUM, LOW
- **Underwriter ID**: Your identifier (e.g., UW001, UW002)

### Task Cards
Each task shows:
- Business name and submission ID
- Status and priority badges
- Broker information
- Total Insurable Value (TIV)
- Number of risk flags
- Creation date
- Action buttons

---

## 🔄 Workflow

### For Underwriters

#### Step 1: View Pending Tasks
1. Open the dashboard
2. Tasks with status "PENDING" are available
3. Review the business details and risk flags

#### Step 2: Assign Task to Yourself
1. Enter your Underwriter ID (e.g., UW001)
2. Click "Assign to Me" button
3. Task status changes to "ASSIGNED"

#### Step 3: Start Working
1. Click "Start Working" button
2. Task status changes to "IN_PROGRESS"
3. Review all details, risk flags, and submission info

#### Step 4: Complete Task
1. Click "Complete Task" button
2. Select decision:
   - **APPROVED** - Approve the submission
   - **REJECTED** - Reject the submission
   - **NEEDS_MORE_INFO** - Request additional information
3. Add notes explaining your decision
4. Click "Submit"
5. Task status changes to "COMPLETED"

---

## 🎯 How Tasks Are Created

### Automatic Creation
When a submission is evaluated and the outcome is `REFERRAL_REQUIRED`:
1. Submission is saved to storage
2. Referral task is **automatically created**
3. Task appears in the dashboard
4. Priority is assigned based on risk severity

### Priority Assignment
- **URGENT**: 5+ risk flags or critical issues
- **HIGH**: 3-4 risk flags or high-severity flags
- **MEDIUM**: 1-2 risk flags
- **LOW**: Edge cases requiring review

---

## 🧪 Testing

### Test the Complete Workflow
```bash
node test-referral-workflow.js
```

This will:
1. Create a test submission with referral
2. Generate a referral task
3. Assign it to an underwriter
4. Start and complete the task
5. Verify all data is saved

### Test a Real Submission
1. Go to `http://localhost:3000`
2. Fill in the submission form
3. Use a TIV > $5,000,000 to trigger referral
4. Submit the form
5. Check the underwriter dashboard for the new task

---

## 📡 API Endpoints

### Get All Tasks
```bash
curl http://localhost:3000/api/referral-tasks
```

### Get Task Statistics
```bash
curl http://localhost:3000/api/referral-tasks/stats
```

### Get Specific Task
```bash
curl http://localhost:3000/api/referral-tasks/task_123456
```

### Assign Task
```bash
curl -X POST http://localhost:3000/api/referral-tasks/task_123456/assign \
  -H "Content-Type: application/json" \
  -d '{"underwriterId":"UW001"}'
```

### Start Task
```bash
curl -X POST http://localhost:3000/api/referral-tasks/task_123456/start \
  -H "Content-Type: application/json" \
  -d '{"underwriterId":"UW001"}'
```

### Complete Task
```bash
curl -X POST http://localhost:3000/api/referral-tasks/task_123456/complete \
  -H "Content-Type: application/json" \
  -d '{
    "underwriterId":"UW001",
    "decision":"APPROVED",
    "notes":"Approved with standard conditions"
  }'
```

---

## 📁 Data Storage

### File Locations

**Referral Tasks:**
```
data/referral-tasks/
├── task_xxx_timestamp.json  (individual task files)
└── ...
```

**Task Index:**
```
data/referral-tasks-index.json  (quick lookup index)
```

**Submissions:**
```
data/submissions/
├── sub_xxx_timestamp.json  (submission files)
└── ...
```

### Task File Structure
```json
{
  "taskId": "task_123456",
  "submissionId": "sub_789",
  "status": "COMPLETED",
  "priority": "HIGH",
  "assignedTo": "UW001",
  "completedBy": "UW001",
  "underwriterDecision": "APPROVED",
  "underwriterNotes": "Approved with conditions...",
  "submissionSummary": { ... },
  "evaluationSummary": { ... },
  "riskFlags": [ ... ],
  "createdAt": "2026-05-24T...",
  "completedAt": "2026-05-24T..."
}
```

---

## 🔍 Troubleshooting

### Dashboard Not Loading Tasks

**Problem:** Statistics show "-" or tasks don't appear

**Solution:**
1. Check server is running: `npm start`
2. Check console for errors
3. Verify route order is correct (stats before :taskId)
4. Test API directly: `curl http://localhost:3000/api/referral-tasks/stats`
5. Restart the server

### Task Creation Not Working

**Problem:** Submissions don't create tasks

**Solution:**
1. Verify submission has `outcome: "REFERRAL_REQUIRED"`
2. Check server console for task creation messages
3. Look for errors in console
4. Check `data/referral-tasks/` directory exists
5. Run test: `node test-referral-workflow.js`

### Can't Assign/Start/Complete Tasks

**Problem:** Actions fail or show errors

**Solution:**
1. Enter your Underwriter ID in the dashboard
2. Check task status (can only assign PENDING tasks)
3. Verify you're the assigned underwriter
4. Check server console for error messages
5. Refresh the dashboard

---

## 💡 Tips

### For Underwriters
- ✅ Set your Underwriter ID once and it will be remembered
- ✅ Dashboard auto-refreshes every 30 seconds
- ✅ Click "View Details" to see full task information
- ✅ Use filters to focus on your priority tasks
- ✅ Add detailed notes when completing tasks

### For Administrators
- ✅ Monitor `data/referral-tasks-index.json` for task overview
- ✅ Use API endpoints for integration with other systems
- ✅ Back up `data/` directory regularly
- ✅ Check server logs for task creation patterns
- ✅ Review completed tasks for quality assurance

---

## 📞 Support

### Common Issues

**Issue:** "Task not found"
- Task may have been deleted or ID is incorrect
- Refresh the dashboard and try again

**Issue:** "Cannot assign task"
- Task may already be assigned
- Check current status in the dashboard

**Issue:** Statistics not updating
- Wait for auto-refresh (30 seconds)
- Click "Refresh" button manually
- Check server is running

### Getting Help

1. Check server console for error messages
2. Review `TROUBLESHOOTING.md` for detailed solutions
3. Run test scripts to verify functionality
4. Check API endpoints directly with curl

---

## 🎉 Success Indicators

You'll know everything is working when:
- ✅ Dashboard loads and shows statistics
- ✅ Tasks appear in the task list
- ✅ You can assign tasks to yourself
- ✅ Status changes reflect in real-time
- ✅ Completed tasks show your decision and notes
- ✅ Statistics update correctly

---

**Last Updated:** 2026-05-24  
**Version:** 1.0  
**Built with Bob** 🤖
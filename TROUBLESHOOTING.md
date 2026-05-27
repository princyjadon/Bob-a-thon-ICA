# Troubleshooting Guide
## Commercial Lines Underwriting Triage System - Storage Issues

---

## Issue: Submissions Not Being Saved

### Symptoms
- You submit a request through the web interface or API
- The evaluation response is returned successfully
- But no files appear in `data/submissions/` folder
- The `data/index.json` file is not updated

### Root Causes & Solutions

#### 1. Server Not Restarted After Code Changes

**Problem:** The server is still running the old code without storage integration.

**Solution:**
```bash
# Stop the current server (Ctrl+C in the terminal)
# Then restart it
npm start
```

**Verification:**
Look for this message in the console when starting:
```
File-based storage initialized successfully
Storage directory: C:\...\data\submissions
File-based storage enabled
```

#### 2. Storage Module Not Loaded

**Problem:** The storage module failed to initialize.

**Solution:**
Check the server console for errors like:
```
Failed to initialize storage: [error message]
```

If you see this, check:
- File permissions on the `data/` directory
- Disk space availability
- Path issues

**Fix:**
```bash
# Ensure data directory exists and has proper permissions
mkdir -p data/submissions
chmod 755 data
chmod 755 data/submissions
```

#### 3. MCP Service Working (No Fallback Triggered)

**Problem:** If MCP service is working, submissions are saved. If it fails, the old code didn't save fallback evaluations.

**Solution:**
The code has been updated to save both successful and fallback evaluations. Restart the server to use the updated code.

#### 4. Silent Storage Failures

**Problem:** Storage errors are caught and logged but don't stop the response.

**Solution:**
Check the server console for messages like:
```
Failed to save to storage: [error message]
```

Common errors:
- **EACCES**: Permission denied - fix file permissions
- **ENOSPC**: No space left on device - free up disk space
- **ENOENT**: Directory doesn't exist - create `data/submissions/` manually

---

## Verification Steps

### Step 1: Check Server Console

When you submit a request, you should see:
```
Received submission for evaluation: sub_xxx
MCP Response received
Submission sub_xxx saved to storage
```

Or for fallback:
```
Evaluation error: [error]
Fallback evaluation for sub_xxx saved to storage
```

### Step 2: Check File System

```bash
# List submission files
ls -la data/submissions/

# Check index file
cat data/index.json

# Count submissions
find data/submissions -name "*.json" | wc -l
```

### Step 3: Test Storage Directly

```bash
# Run the storage test
node test-storage.js

# Run the fallback test
node test-fallback-storage.js
```

Both should show:
```
✅ All tests completed successfully!
```

### Step 4: Test via API

```bash
# Submit a test evaluation
curl -X POST http://localhost:3000/api/evaluate-submission \
  -H "Content-Type: application/json" \
  -d @sample_submission.json

# Check if it was saved
curl http://localhost:3000/api/submissions/stats

# Should show increased total_submissions count
```

---

## Common Issues

### Issue: "Cannot find module './storage'"

**Cause:** The `storage.js` file is missing or in the wrong location.

**Solution:**
Ensure `storage.js` exists in the project root directory (same level as `server.js`).

### Issue: "ENOENT: no such file or directory"

**Cause:** The `data/submissions/` directory doesn't exist.

**Solution:**
```bash
mkdir -p data/submissions
```

The storage module should create this automatically, but manual creation ensures it exists.

### Issue: Index file shows old data only

**Cause:** The index file is cached or the server is using an old version.

**Solution:**
1. Stop the server
2. Delete `data/index.json`
3. Restart the server
4. The index will be recreated automatically

### Issue: Submissions saved but not appearing in index

**Cause:** Index update failed but file write succeeded.

**Solution:**
Run the rebuild index script:
```javascript
// rebuild-index.js
const fs = require('fs').promises;
const path = require('path');

async function rebuildIndex() {
  const dir = path.join(__dirname, 'data', 'submissions');
  const files = await fs.readdir(dir);
  const index = { submissions: [] };
  
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const data = JSON.parse(await fs.readFile(path.join(dir, file), 'utf8'));
    if (data.metadata) {
      index.submissions.push({
        ...data.metadata,
        filename: file,
        indexedAt: data.savedAt
      });
    }
  }
  
  await fs.writeFile(
    path.join(__dirname, 'data', 'index.json'),
    JSON.stringify(index, null, 2)
  );
  console.log(`Index rebuilt with ${index.submissions.length} entries`);
}

rebuildIndex().catch(console.error);
```

---

## Testing Checklist

Before reporting an issue, verify:

- [ ] Server is running (`npm start`)
- [ ] Storage initialization message appears in console
- [ ] `data/submissions/` directory exists
- [ ] File permissions are correct (755 for directories, 644 for files)
- [ ] Disk space is available
- [ ] `storage.js` file exists in project root
- [ ] Server was restarted after code changes
- [ ] Test scripts pass (`node test-storage.js`)
- [ ] API endpoints respond (`curl http://localhost:3000/api/submissions/stats`)

---

## Debug Mode

To enable detailed logging, add this to `server.js`:

```javascript
// Add after storage require
storage.initializeStorage().then(() => {
  console.log('✅ Storage ready');
}).catch(err => {
  console.error('❌ Storage initialization failed:', err);
});

// In the evaluate endpoint, add more logging
console.log('Attempting to save submission...');
await storage.saveSubmission(submission, evaluation);
console.log('✅ Save successful');
```

---

## Getting Help

If issues persist:

1. **Check the logs:** Look for error messages in the server console
2. **Run tests:** Execute `node test-storage.js` and `node test-fallback-storage.js`
3. **Verify files:** Check that `storage.js` and `server.js` have the latest code
4. **Restart fresh:** Stop server, delete `data/` folder, restart server
5. **Check documentation:** Review `docs/FILE-STORAGE-IMPLEMENTATION.md`

---

## Quick Fix Commands

```bash
# Complete reset
rm -rf data/
npm start

# Rebuild index only
node rebuild-index.js

# Test storage
node test-storage.js

# Check statistics
curl http://localhost:3000/api/submissions/stats

# View recent submissions
curl http://localhost:3000/api/submissions?limit=10
```

---

**Last Updated:** 2026-05-24  
**Version:** 1.0
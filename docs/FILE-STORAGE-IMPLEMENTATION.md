# File-Based Storage Implementation
## Commercial Lines Underwriting Triage System

**Version:** 1.0  
**Implementation Date:** 2026-05-24  
**Status:** ✅ Implemented and Tested

---

## Overview

This document describes the file-based storage implementation for the Commercial Lines Underwriting Triage System. This implementation follows **Option 1: File-Based Storage (Simplest)** from the Data Storage Recommendations document.

---

## Implementation Summary

### What Was Built

✅ **File-Based Storage Module** (`storage.js`)
- Stores each submission as a separate JSON file
- Maintains an index file for quick lookups
- Provides query and search capabilities
- No additional dependencies required

✅ **Server Integration** (`server.js`)
- Automatic storage initialization on startup
- Saves all evaluated submissions to disk
- New API endpoints for data retrieval
- Non-blocking storage (doesn't affect response time)

✅ **API Endpoints**
- GET `/api/submissions/:submissionId` - Get submission by ID
- GET `/api/submissions` - List submissions with filters
- GET `/api/submissions/search` - Search submissions
- GET `/api/submissions/stats` - Get statistics
- GET `/api/broker/:brokerId/submissions` - Get broker submissions

---

## Architecture

### Directory Structure

```
Commercial-Lines-Underwriting-Triage/
├── data/
│   ├── submissions/           # Individual submission JSON files
│   │   ├── sub_001_2026-05-24T12-00-00.000Z.json
│   │   ├── sub_002_2026-05-24T12-15-00.000Z.json
│   │   └── ...
│   └── index.json            # Fast lookup index
├── storage.js                # Storage module
├── server.js                 # Updated with storage integration
└── test-storage.js           # Storage test suite
```

### File Format

Each submission file contains:

```json
{
  "submission": {
    "submissionId": "sub_001",
    "submissionDate": "2026-05-24T12:00:00Z",
    "broker": { ... },
    "property": { ... }
  },
  "evaluation": {
    "submissionId": "sub_001",
    "evaluationTimestamp": "2026-05-24T12:00:05Z",
    "summary": { ... },
    "riskFlags": [ ... ],
    "validationChecks": [ ... ]
  },
  "savedAt": "2026-05-24T12:00:05.123Z",
  "metadata": {
    "submissionId": "sub_001",
    "brokerId": "broker_001",
    "brokerName": "ABC Insurance",
    "businessName": "Tech Corp",
    "tiv": 3500000,
    "outcome": "AUTO_APPROVED",
    "finalState": "SubmissionAutoApproved",
    "riskFlagsCount": 0,
    "requiresManualReview": false
  }
}
```

### Index File Format

The `index.json` file maintains metadata for fast lookups:

```json
{
  "submissions": [
    {
      "submissionId": "sub_001",
      "brokerId": "broker_001",
      "brokerName": "ABC Insurance",
      "businessName": "Tech Corp",
      "tiv": 3500000,
      "outcome": "AUTO_APPROVED",
      "finalState": "SubmissionAutoApproved",
      "riskFlagsCount": 0,
      "requiresManualReview": false,
      "filename": "sub_001_2026-05-24T12-00-00.000Z.json",
      "indexedAt": "2026-05-24T12:00:05.123Z"
    }
  ]
}
```

---

## Storage Module API

### `initializeStorage()`
Initializes the storage directory and index file.

```javascript
await storage.initializeStorage();
```

### `saveSubmission(submission, evaluation)`
Saves a submission and its evaluation to a JSON file.

```javascript
const filepath = await storage.saveSubmission(submission, evaluation);
console.log(`Saved to: ${filepath}`);
```

### `getSubmissionById(submissionId)`
Retrieves a submission by its ID.

```javascript
const record = await storage.getSubmissionById('sub_001');
if (record) {
  console.log(record.submission);
  console.log(record.evaluation);
}
```

### `getAllSubmissions(options)`
Gets all submissions with optional filtering and pagination.

```javascript
const result = await storage.getAllSubmissions({
  limit: 50,
  offset: 0,
  brokerId: 'broker_001',  // optional
  outcome: 'AUTO_APPROVED'  // optional
});

console.log(`Total: ${result.total}`);
console.log(`Data:`, result.data);
```

### `getSubmissionsByBroker(brokerId, limit)`
Gets submissions for a specific broker.

```javascript
const result = await storage.getSubmissionsByBroker('broker_001', 50);
```

### `searchSubmissions(searchTerm, limit)`
Searches submissions by term (matches ID, broker name, or business name).

```javascript
const result = await storage.searchSubmissions('Tech Corp', 50);
```

### `getSubmissionStats()`
Gets aggregate statistics.

```javascript
const stats = await storage.getSubmissionStats();
console.log(`Total: ${stats.totalSubmissions}`);
console.log(`Auto-Approved: ${stats.autoApproved}`);
console.log(`Referrals: ${stats.referrals}`);
console.log(`Avg TIV: $${stats.avgTiv}`);
```

### `getSubmissionDetails(submissionId)`
Gets full submission details including evaluation.

```javascript
const details = await storage.getSubmissionDetails('sub_001');
```

---

## API Endpoints

### Get Submission by ID

```http
GET /api/submissions/:submissionId
```

**Response:**
```json
{
  "success": true,
  "data": {
    "submission": { ... },
    "evaluation": { ... },
    "savedAt": "2026-05-24T12:00:05.123Z",
    "metadata": { ... }
  }
}
```

### List Submissions

```http
GET /api/submissions?broker=broker_001&outcome=AUTO_APPROVED&limit=50&offset=0
```

**Query Parameters:**
- `broker` (optional) - Filter by broker ID
- `outcome` (optional) - Filter by outcome (AUTO_APPROVED, REFERRAL_REQUIRED)
- `limit` (optional, default: 50) - Maximum results
- `offset` (optional, default: 0) - Pagination offset

**Response:**
```json
{
  "success": true,
  "total": 100,
  "limit": 50,
  "offset": 0,
  "data": [
    {
      "submissionId": "sub_001",
      "brokerId": "broker_001",
      "businessName": "Tech Corp",
      "outcome": "AUTO_APPROVED",
      ...
    }
  ]
}
```

### Search Submissions

```http
GET /api/submissions/search?q=Tech&limit=50
```

**Query Parameters:**
- `q` (required) - Search term
- `limit` (optional, default: 50) - Maximum results

**Response:**
```json
{
  "success": true,
  "total": 5,
  "limit": 50,
  "data": [ ... ]
}
```

### Get Statistics

```http
GET /api/submissions/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalSubmissions": 150,
    "autoApproved": 120,
    "referrals": 30,
    "manualReviews": 30,
    "avgTiv": 3250000,
    "totalTiv": 487500000
  }
}
```

### Get Broker Submissions

```http
GET /api/broker/:brokerId/submissions?limit=50
```

**Response:**
```json
{
  "success": true,
  "total": 25,
  "limit": 50,
  "offset": 0,
  "data": [ ... ]
}
```

---

## Testing

### Running Tests

```bash
node test-storage.js
```

### Test Coverage

✅ Storage initialization  
✅ Saving submissions  
✅ Retrieving by ID  
✅ Listing all submissions  
✅ Searching submissions  
✅ Getting statistics  
✅ Getting broker submissions  

### Test Results

```
🧪 Testing File-Based Storage
============================================================
1️⃣  Initializing storage...
   ✅ Storage initialized successfully

2️⃣  Saving test submission...
   ✅ Submission saved

3️⃣  Retrieving submission by ID...
   ✅ Submission retrieved successfully

4️⃣  Getting all submissions...
   ✅ Found submissions

5️⃣  Searching submissions...
   ✅ Search working

6️⃣  Getting statistics...
   ✅ Statistics retrieved

7️⃣  Getting submissions by broker...
   ✅ Broker submissions retrieved

============================================================
✅ All tests completed successfully!
```

---

## Performance Characteristics

### Strengths
- ✅ **Fast writes** - Direct file writes, no database overhead
- ✅ **Simple backup** - Just copy the `data/` directory
- ✅ **Human-readable** - JSON files can be inspected directly
- ✅ **No dependencies** - Uses only Node.js built-in modules
- ✅ **Easy debugging** - Files can be viewed and edited manually

### Limitations
- ⚠️ **Limited scalability** - Performance degrades with >10,000 files
- ⚠️ **No transactions** - No ACID guarantees
- ⚠️ **Basic search** - Simple string matching only
- ⚠️ **Index maintenance** - Index kept in memory (last 1000 entries)
- ⚠️ **No concurrent writes** - Not suitable for high-concurrency scenarios

### Recommended Usage
- ✅ Development and testing
- ✅ Small-scale deployments (<1,000 submissions/month)
- ✅ Proof of concept
- ✅ Single-server applications
- ❌ Not recommended for production at scale

---

## Migration Path

When ready to scale, migrate to SQLite or PostgreSQL:

### Phase 1: Current (File-Based)
- ✅ Implemented
- ✅ Working for development
- ✅ Easy to maintain

### Phase 2: SQLite (Next Step)
- Install `better-sqlite3`
- Create database schema
- Migrate existing JSON files
- Update storage module
- **Estimated effort:** 1-2 days

### Phase 3: PostgreSQL (Production)
- Set up PostgreSQL server
- Create production schema
- Migrate from SQLite
- Add connection pooling
- **Estimated effort:** 3-5 days

---

## Backup and Recovery

### Backup Strategy

**Daily Backups:**
```bash
# Copy entire data directory
cp -r data/ backups/data-$(date +%Y%m%d)/
```

**Automated Backup Script:**
```bash
# backup.sh
#!/bin/bash
BACKUP_DIR="backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp -r data/ "$BACKUP_DIR/"
echo "Backup created: $BACKUP_DIR"
```

### Recovery

To restore from backup:
```bash
# Stop the server
# Replace data directory
rm -rf data/
cp -r backups/data-20260524/ data/
# Restart the server
```

---

## Maintenance

### Cleaning Old Files

```javascript
// cleanup.js - Remove files older than 90 days
const fs = require('fs').promises;
const path = require('path');

async function cleanup() {
  const dir = path.join(__dirname, 'data', 'submissions');
  const files = await fs.readdir(dir);
  const now = Date.now();
  const maxAge = 90 * 24 * 60 * 60 * 1000; // 90 days
  
  for (const file of files) {
    const filepath = path.join(dir, file);
    const stats = await fs.stat(filepath);
    if (now - stats.mtimeMs > maxAge) {
      await fs.unlink(filepath);
      console.log(`Deleted: ${file}`);
    }
  }
}

cleanup();
```

### Monitoring Storage Usage

```bash
# Check storage size
du -sh data/

# Count files
find data/submissions -type f | wc -l
```

---

## Security Considerations

### Current Implementation
- ✅ Files stored locally
- ✅ No external dependencies
- ✅ Simple access control (file system permissions)

### Recommendations
- 🔒 Set appropriate file permissions (chmod 600)
- 🔒 Encrypt sensitive data before storage
- 🔒 Regular backups to secure location
- 🔒 Monitor file access logs
- 🔒 Implement data retention policies

---

## Troubleshooting

### Issue: Storage initialization fails
**Solution:** Check directory permissions
```bash
chmod 755 data/
chmod 755 data/submissions/
```

### Issue: Index file corrupted
**Solution:** Rebuild index from files
```javascript
// rebuild-index.js
const storage = require('./storage');
const fs = require('fs').promises;
const path = require('path');

async function rebuildIndex() {
  const dir = path.join(__dirname, 'data', 'submissions');
  const files = await fs.readdir(dir);
  const index = { submissions: [] };
  
  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const data = JSON.parse(await fs.readFile(path.join(dir, file), 'utf8'));
    index.submissions.push({
      ...data.metadata,
      filename: file,
      indexedAt: data.savedAt
    });
  }
  
  await fs.writeFile(
    path.join(__dirname, 'data', 'index.json'),
    JSON.stringify(index, null, 2)
  );
  console.log('Index rebuilt successfully');
}

rebuildIndex();
```

### Issue: Slow search performance
**Solution:** Limit index size or migrate to database
- Index keeps only last 1000 entries
- For more, consider SQLite or PostgreSQL

---

## Future Enhancements

### Short-term (1-2 weeks)
- [ ] Add data export (CSV, Excel)
- [ ] Implement file compression
- [ ] Add audit logging
- [ ] Create admin dashboard

### Medium-term (1-2 months)
- [ ] Migrate to SQLite
- [ ] Add full-text search
- [ ] Implement data archiving
- [ ] Add reporting features

### Long-term (3+ months)
- [ ] Migrate to PostgreSQL
- [ ] Add analytics dashboard
- [ ] Implement data retention policies
- [ ] Add compliance features

---

## Conclusion

The file-based storage implementation provides a simple, effective solution for development and small-scale deployments. It requires no additional dependencies and is easy to maintain. When ready to scale, a clear migration path to SQLite or PostgreSQL is available.

**Status:** ✅ Production-ready for small-scale use  
**Next Step:** Monitor usage and plan migration when needed

---

**Built with Bob** 🤖 | **File Storage Implementation** 💾
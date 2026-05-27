const fs = require('fs').promises;
const path = require('path');

// Storage configuration
const STORAGE_DIR = path.join(__dirname, 'data', 'submissions');
const INDEX_FILE = path.join(__dirname, 'data', 'index.json');

/**
 * Initialize storage directory
 */
async function initializeStorage() {
  try {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
    
    // Create index file if it doesn't exist
    try {
      await fs.access(INDEX_FILE);
    } catch {
      await fs.writeFile(INDEX_FILE, JSON.stringify({ submissions: [] }, null, 2));
    }
    
    console.log('File-based storage initialized successfully');
    console.log(`Storage directory: ${STORAGE_DIR}`);
  } catch (error) {
    console.error('Failed to initialize storage:', error);
    throw error;
  }
}

/**
 * Save submission and evaluation to file
 * @param {Object} submission - The submission data
 * @param {Object} evaluation - The evaluation results
 * @returns {Promise<string>} - Path to saved file
 */
async function saveSubmission(submission, evaluation) {
  try {
    const timestamp = new Date().toISOString().replace(/:/g, '-');
    const filename = `${submission.submissionId}_${timestamp}.json`;
    const filepath = path.join(STORAGE_DIR, filename);
    
    const record = {
      submission,
      evaluation,
      savedAt: new Date().toISOString(),
      metadata: {
        submissionId: submission.submissionId,
        brokerId: submission.broker.brokerId,
        brokerName: submission.broker.brokerName,
        businessName: submission.property.businessName,
        tiv: submission.property.totalInsurableValue,
        outcome: evaluation.summary.outcome,
        finalState: evaluation.summary.finalState,
        riskFlagsCount: evaluation.summary.riskFlagsCount,
        requiresManualReview: evaluation.summary.requiresManualReview
      }
    };
    
    // Ensure directory exists
    await fs.mkdir(path.dirname(filepath), { recursive: true });
    
    // Write submission file
    await fs.writeFile(filepath, JSON.stringify(record, null, 2));
    
    // Update index
    await updateIndex(record.metadata, filename);
    
    console.log(`Saved submission ${submission.submissionId} to ${filename}`);
    return filepath;
  } catch (error) {
    console.error('Failed to save submission:', error);
    throw error;
  }
}

/**
 * Update the index file with new submission metadata
 * @param {Object} metadata - Submission metadata
 * @param {string} filename - Name of the saved file
 */
async function updateIndex(metadata, filename) {
  try {
    let index = { submissions: [] };
    
    try {
      const indexData = await fs.readFile(INDEX_FILE, 'utf8');
      index = JSON.parse(indexData);
    } catch {
      // Index file doesn't exist or is invalid, use empty index
    }
    
    // Add new submission to index
    index.submissions.push({
      ...metadata,
      filename,
      indexedAt: new Date().toISOString()
    });
    
    // Keep only last 1000 entries in index for performance
    if (index.submissions.length > 1000) {
      index.submissions = index.submissions.slice(-1000);
    }
    
    await fs.writeFile(INDEX_FILE, JSON.stringify(index, null, 2));
  } catch (error) {
    console.error('Failed to update index:', error);
    // Don't throw - index update failure shouldn't prevent saving
  }
}

/**
 * Get submission by ID
 * @param {string} submissionId - The submission ID
 * @returns {Promise<Object|null>} - The submission record or null
 */
async function getSubmissionById(submissionId) {
  try {
    // Read index to find the file
    const indexData = await fs.readFile(INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    
    const entry = index.submissions.find(s => s.submissionId === submissionId);
    if (!entry) {
      return null;
    }
    
    // Read the actual file
    const filepath = path.join(STORAGE_DIR, entry.filename);
    const fileData = await fs.readFile(filepath, 'utf8');
    return JSON.parse(fileData);
  } catch (error) {
    console.error(`Failed to get submission ${submissionId}:`, error);
    return null;
  }
}

/**
 * Get all submissions with optional filtering
 * @param {Object} options - Query options
 * @returns {Promise<Array>} - Array of submission records
 */
async function getAllSubmissions(options = {}) {
  try {
    const { limit = 50, offset = 0, brokerId, outcome } = options;
    
    // Read index
    const indexData = await fs.readFile(INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    
    let submissions = [...index.submissions];
    
    // Apply filters
    if (brokerId) {
      submissions = submissions.filter(s => s.brokerId === brokerId);
    }
    
    if (outcome) {
      submissions = submissions.filter(s => s.outcome === outcome);
    }
    
    // Sort by savedAt (most recent first)
    submissions.sort((a, b) => new Date(b.indexedAt) - new Date(a.indexedAt));
    
    // Apply pagination
    const paginatedSubmissions = submissions.slice(offset, offset + limit);
    
    // Return metadata only (not full records)
    return {
      total: submissions.length,
      limit,
      offset,
      data: paginatedSubmissions
    };
  } catch (error) {
    console.error('Failed to get submissions:', error);
    return { total: 0, limit, offset: 0, data: [] };
  }
}

/**
 * Get submissions by broker ID
 * @param {string} brokerId - The broker ID
 * @param {number} limit - Maximum number of results
 * @returns {Promise<Array>} - Array of submission records
 */
async function getSubmissionsByBroker(brokerId, limit = 50) {
  return getAllSubmissions({ brokerId, limit });
}

/**
 * Search submissions by term
 * @param {string} searchTerm - Search term
 * @param {number} limit - Maximum number of results
 * @returns {Promise<Array>} - Array of matching submission records
 */
async function searchSubmissions(searchTerm, limit = 50) {
  try {
    const indexData = await fs.readFile(INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    
    const term = searchTerm.toLowerCase();
    const matches = index.submissions.filter(s => 
      s.submissionId.toLowerCase().includes(term) ||
      s.brokerName.toLowerCase().includes(term) ||
      s.businessName.toLowerCase().includes(term)
    );
    
    // Sort by most recent
    matches.sort((a, b) => new Date(b.indexedAt) - new Date(a.indexedAt));
    
    return {
      total: matches.length,
      limit,
      data: matches.slice(0, limit)
    };
  } catch (error) {
    console.error('Failed to search submissions:', error);
    return { total: 0, limit, data: [] };
  }
}

/**
 * Get submission statistics
 * @returns {Promise<Object>} - Statistics object
 */
async function getSubmissionStats() {
  try {
    const indexData = await fs.readFile(INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    
    const stats = {
      totalSubmissions: index.submissions.length,
      autoApproved: index.submissions.filter(s => s.outcome === 'AUTO_APPROVED').length,
      referrals: index.submissions.filter(s => s.outcome === 'REFERRAL_REQUIRED').length,
      manualReviews: index.submissions.filter(s => s.requiresManualReview).length,
      avgTiv: 0,
      totalTiv: 0
    };
    
    if (index.submissions.length > 0) {
      const tivSum = index.submissions.reduce((sum, s) => sum + (s.tiv || 0), 0);
      stats.totalTiv = tivSum;
      stats.avgTiv = tivSum / index.submissions.length;
    }
    
    return stats;
  } catch (error) {
    console.error('Failed to get statistics:', error);
    return {
      totalSubmissions: 0,
      autoApproved: 0,
      referrals: 0,
      manualReviews: 0,
      avgTiv: 0,
      totalTiv: 0
    };
  }
}

/**
 * Get full submission details by ID (including evaluation)
 * @param {string} submissionId - The submission ID
 * @returns {Promise<Object|null>} - Full submission record
 */
async function getSubmissionDetails(submissionId) {
  try {
    const record = await getSubmissionById(submissionId);
    if (!record) {
      return null;
    }
    
    return {
      submission: record.submission,
      evaluation: record.evaluation,
      savedAt: record.savedAt,
      metadata: record.metadata
    };
  } catch (error) {
    console.error(`Failed to get submission details for ${submissionId}:`, error);
    return null;
  }
}

/**
 * List all submission files in storage directory
 * @returns {Promise<Array>} - Array of filenames
 */
async function listStorageFiles() {
  try {
    const files = await fs.readdir(STORAGE_DIR);
    return files.filter(f => f.endsWith('.json'));
  } catch (error) {
    console.error('Failed to list storage files:', error);
    return [];
  }
}

module.exports = {
  initializeStorage,
  saveSubmission,
  getSubmissionById,
  getAllSubmissions,
  getSubmissionsByBroker,
  searchSubmissions,
  getSubmissionStats,
  getSubmissionDetails,
  listStorageFiles
};

// Made with Bob

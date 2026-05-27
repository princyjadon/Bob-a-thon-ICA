const fs = require('fs').promises;
const path = require('path');

// Task storage configuration
const TASKS_DIR = path.join(__dirname, 'data', 'referral-tasks');
const TASKS_INDEX_FILE = path.join(__dirname, 'data', 'referral-tasks-index.json');

/**
 * Task Status Enum
 */
const TaskStatus = {
  PENDING: 'PENDING',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED'
};

/**
 * Task Priority Enum
 */
const TaskPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT'
};

/**
 * Initialize referral tasks storage
 */
async function initializeTaskStorage() {
  try {
    await fs.mkdir(TASKS_DIR, { recursive: true });
    
    // Create index file if it doesn't exist
    try {
      await fs.access(TASKS_INDEX_FILE);
    } catch {
      await fs.writeFile(TASKS_INDEX_FILE, JSON.stringify({ tasks: [] }, null, 2));
    }
    
    console.log('Referral task storage initialized successfully');
    console.log(`Tasks directory: ${TASKS_DIR}`);
  } catch (error) {
    console.error('Failed to initialize task storage:', error);
    throw error;
  }
}

/**
 * Create a referral task for underwriter review
 * @param {Object} submission - The submission data
 * @param {Object} evaluation - The evaluation results
 * @returns {Promise<Object>} - The created task
 */
async function createReferralTask(submission, evaluation) {
  try {
    const taskId = `task_${Date.now()}`;
    const timestamp = new Date().toISOString();
    
    // Determine priority based on risk flags
    let priority = TaskPriority.MEDIUM;
    if (evaluation.summary.riskFlagsCount > 2) {
      priority = TaskPriority.HIGH;
    } else if (evaluation.summary.riskFlagsCount > 4) {
      priority = TaskPriority.URGENT;
    }
    
    // Check for high severity flags
    const hasHighSeverity = evaluation.riskFlags?.some(flag => flag.severity === 'HIGH');
    if (hasHighSeverity) {
      priority = TaskPriority.HIGH;
    }
    
    const task = {
      taskId,
      submissionId: submission.submissionId,
      status: TaskStatus.PENDING,
      priority,
      createdAt: timestamp,
      updatedAt: timestamp,
      assignedTo: null,
      assignedAt: null,
      completedAt: null,
      completedBy: null,
      
      // Submission summary
      submissionSummary: {
        submissionId: submission.submissionId,
        businessName: submission.property.businessName,
        brokerId: submission.broker.brokerId,
        brokerName: submission.broker.brokerName,
        tiv: submission.property.totalInsurableValue,
        address: `${submission.property.streetAddress}, ${submission.property.city || 'Unknown'}, ${submission.property.state || 'Unknown'}`,
        submissionDate: submission.submissionDate
      },
      
      // Evaluation summary
      evaluationSummary: {
        outcome: evaluation.summary.outcome,
        finalState: evaluation.summary.finalState,
        riskFlagsCount: evaluation.summary.riskFlagsCount,
        confidence: evaluation.triageDecision.confidence,
        reasoning: evaluation.triageDecision.reasoning
      },
      
      // Risk flags requiring review
      riskFlags: evaluation.riskFlags || [],
      
      // Validation checks
      validationChecks: evaluation.validationChecks || [],
      
      // MCP insights
      mcpInsights: evaluation.mcpInsights || null,
      
      // Task metadata
      metadata: {
        requiresManualReview: evaluation.summary.requiresManualReview,
        autoApprovalEligible: evaluation.triageDecision.autoApprovalEligible,
        isTerminalState: evaluation.stateTransition.isTerminalState
      },
      
      // Underwriter decision (to be filled when task is completed)
      underwriterDecision: null,
      underwriterNotes: null
    };
    
    // Save task to file
    const filename = `${taskId}_${timestamp.replace(/:/g, '-')}.json`;
    const filepath = path.join(TASKS_DIR, filename);
    await fs.writeFile(filepath, JSON.stringify(task, null, 2));
    
    // Update index
    await updateTaskIndex(task, filename);
    
    console.log(`Created referral task ${taskId} for submission ${submission.submissionId}`);
    return task;
  } catch (error) {
    console.error('Failed to create referral task:', error);
    throw error;
  }
}

/**
 * Update the task index file
 * @param {Object} task - Task metadata
 * @param {string} filename - Task filename
 */
async function updateTaskIndex(task, filename) {
  try {
    let index = { tasks: [] };
    
    try {
      const indexData = await fs.readFile(TASKS_INDEX_FILE, 'utf8');
      index = JSON.parse(indexData);
    } catch {
      // Index file doesn't exist or is invalid
    }
    
    // Add new task to index
    index.tasks.push({
      taskId: task.taskId,
      submissionId: task.submissionId,
      status: task.status,
      priority: task.priority,
      businessName: task.submissionSummary.businessName,
      brokerName: task.submissionSummary.brokerName,
      tiv: task.submissionSummary.tiv,
      riskFlagsCount: task.evaluationSummary.riskFlagsCount,
      assignedTo: task.assignedTo,
      createdAt: task.createdAt,
      filename
    });
    
    // Keep only last 1000 entries
    if (index.tasks.length > 1000) {
      index.tasks = index.tasks.slice(-1000);
    }
    
    await fs.writeFile(TASKS_INDEX_FILE, JSON.stringify(index, null, 2));
  } catch (error) {
    console.error('Failed to update task index:', error);
  }
}

/**
 * Get task by ID
 * @param {string} taskId - The task ID
 * @returns {Promise<Object|null>} - The task or null
 */
async function getTaskById(taskId) {
  try {
    const indexData = await fs.readFile(TASKS_INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    
    const entry = index.tasks.find(t => t.taskId === taskId);
    if (!entry) {
      return null;
    }
    
    const filepath = path.join(TASKS_DIR, entry.filename);
    const fileData = await fs.readFile(filepath, 'utf8');
    return JSON.parse(fileData);
  } catch (error) {
    console.error(`Failed to get task ${taskId}:`, error);
    return null;
  }
}

/**
 * Get all tasks with optional filtering
 * @param {Object} options - Query options
 * @returns {Promise<Object>} - Tasks result
 */
async function getAllTasks(options = {}) {
  try {
    const { 
      status, 
      priority, 
      assignedTo, 
      limit = 50, 
      offset = 0 
    } = options;
    
    const indexData = await fs.readFile(TASKS_INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    
    let tasks = [...index.tasks];
    
    // Apply filters
    if (status) {
      tasks = tasks.filter(t => t.status === status);
    }
    
    if (priority) {
      tasks = tasks.filter(t => t.priority === priority);
    }
    
    if (assignedTo) {
      tasks = tasks.filter(t => t.assignedTo === assignedTo);
    }
    
    // Sort by priority and creation date
    const priorityOrder = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    tasks.sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    
    // Apply pagination
    const paginatedTasks = tasks.slice(offset, offset + limit);
    
    return {
      total: tasks.length,
      limit,
      offset,
      data: paginatedTasks
    };
  } catch (error) {
    console.error('Failed to get tasks:', error);
    return { total: 0, limit, offset: 0, data: [] };
  }
}

/**
 * Assign task to underwriter
 * @param {string} taskId - The task ID
 * @param {string} underwriterId - The underwriter ID
 * @returns {Promise<Object|null>} - Updated task or null
 */
async function assignTask(taskId, underwriterId) {
  try {
    const task = await getTaskById(taskId);
    if (!task) {
      throw new Error('Task not found');
    }
    
    if (task.status !== TaskStatus.PENDING) {
      throw new Error(`Task cannot be assigned. Current status: ${task.status}`);
    }
    
    task.status = TaskStatus.ASSIGNED;
    task.assignedTo = underwriterId;
    task.assignedAt = new Date().toISOString();
    task.updatedAt = new Date().toISOString();
    
    // Save updated task
    const indexData = await fs.readFile(TASKS_INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    const entry = index.tasks.find(t => t.taskId === taskId);
    
    if (entry) {
      const filepath = path.join(TASKS_DIR, entry.filename);
      await fs.writeFile(filepath, JSON.stringify(task, null, 2));
      
      // Update index
      entry.status = task.status;
      entry.assignedTo = task.assignedTo;
      await fs.writeFile(TASKS_INDEX_FILE, JSON.stringify(index, null, 2));
    }
    
    console.log(`Task ${taskId} assigned to ${underwriterId}`);
    return task;
  } catch (error) {
    console.error(`Failed to assign task ${taskId}:`, error);
    throw error;
  }
}

/**
 * Start working on a task
 * @param {string} taskId - The task ID
 * @param {string} underwriterId - The underwriter ID
 * @returns {Promise<Object|null>} - Updated task or null
 */
async function startTask(taskId, underwriterId) {
  try {
    const task = await getTaskById(taskId);
    if (!task) {
      throw new Error('Task not found');
    }
    
    if (task.status !== TaskStatus.ASSIGNED && task.status !== TaskStatus.PENDING) {
      throw new Error(`Task cannot be started. Current status: ${task.status}`);
    }
    
    task.status = TaskStatus.IN_PROGRESS;
    if (!task.assignedTo) {
      task.assignedTo = underwriterId;
      task.assignedAt = new Date().toISOString();
    }
    task.updatedAt = new Date().toISOString();
    
    // Save and update index
    await saveTaskUpdate(task);
    
    console.log(`Task ${taskId} started by ${underwriterId}`);
    return task;
  } catch (error) {
    console.error(`Failed to start task ${taskId}:`, error);
    throw error;
  }
}

/**
 * Complete a task with underwriter decision
 * @param {string} taskId - The task ID
 * @param {string} underwriterId - The underwriter ID
 * @param {Object} decision - Underwriter decision
 * @returns {Promise<Object|null>} - Updated task or null
 */
async function completeTask(taskId, underwriterId, decision) {
  try {
    const task = await getTaskById(taskId);
    if (!task) {
      throw new Error('Task not found');
    }
    
    if (task.status !== TaskStatus.IN_PROGRESS && task.status !== TaskStatus.ASSIGNED) {
      throw new Error(`Task cannot be completed. Current status: ${task.status}`);
    }
    
    task.status = TaskStatus.COMPLETED;
    task.completedAt = new Date().toISOString();
    task.completedBy = underwriterId;
    task.updatedAt = new Date().toISOString();
    task.underwriterDecision = decision.decision; // APPROVED, REJECTED, NEEDS_MORE_INFO
    task.underwriterNotes = decision.notes || null;
    
    // Save and update index
    await saveTaskUpdate(task);
    
    console.log(`Task ${taskId} completed by ${underwriterId}`);
    return task;
  } catch (error) {
    console.error(`Failed to complete task ${taskId}:`, error);
    throw error;
  }
}

/**
 * Save task update and update index
 * @param {Object} task - Updated task
 */
async function saveTaskUpdate(task) {
  const indexData = await fs.readFile(TASKS_INDEX_FILE, 'utf8');
  const index = JSON.parse(indexData);
  const entry = index.tasks.find(t => t.taskId === task.taskId);
  
  if (entry) {
    const filepath = path.join(TASKS_DIR, entry.filename);
    await fs.writeFile(filepath, JSON.stringify(task, null, 2));
    
    // Update index
    entry.status = task.status;
    entry.assignedTo = task.assignedTo;
    await fs.writeFile(TASKS_INDEX_FILE, JSON.stringify(index, null, 2));
  }
}

/**
 * Get task statistics
 * @returns {Promise<Object>} - Task statistics
 */
async function getTaskStats() {
  try {
    const indexData = await fs.readFile(TASKS_INDEX_FILE, 'utf8');
    const index = JSON.parse(indexData);
    
    const stats = {
      total: index.tasks.length,
      pending: index.tasks.filter(t => t.status === TaskStatus.PENDING).length,
      assigned: index.tasks.filter(t => t.status === TaskStatus.ASSIGNED).length,
      inProgress: index.tasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length,
      completed: index.tasks.filter(t => t.status === TaskStatus.COMPLETED).length,
      cancelled: index.tasks.filter(t => t.status === TaskStatus.CANCELLED).length,
      byPriority: {
        urgent: index.tasks.filter(t => t.priority === TaskPriority.URGENT && t.status !== TaskStatus.COMPLETED).length,
        high: index.tasks.filter(t => t.priority === TaskPriority.HIGH && t.status !== TaskStatus.COMPLETED).length,
        medium: index.tasks.filter(t => t.priority === TaskPriority.MEDIUM && t.status !== TaskStatus.COMPLETED).length,
        low: index.tasks.filter(t => t.priority === TaskPriority.LOW && t.status !== TaskStatus.COMPLETED).length
      }
    };
    
    return stats;
  } catch (error) {
    console.error('Failed to get task statistics:', error);
    return {
      total: 0,
      pending: 0,
      assigned: 0,
      inProgress: 0,
      completed: 0,
      cancelled: 0,
      byPriority: { urgent: 0, high: 0, medium: 0, low: 0 }
    };
  }
}

module.exports = {
  TaskStatus,
  TaskPriority,
  initializeTaskStorage,
  createReferralTask,
  getTaskById,
  getAllTasks,
  assignTask,
  startTask,
  completeTask,
  getTaskStats
};

// Made with Bob

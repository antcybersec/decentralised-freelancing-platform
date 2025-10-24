const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all tasks with filters
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      minBudget,
      maxBudget,
      search,
      status = 'pending',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = { isActive: true };
    
    // Apply filters
    if (category) query.category = category;
    if (minBudget) query.budget = { ...query.budget, $gte: parseFloat(minBudget) };
    if (maxBudget) query.budget = { ...query.budget, $lte: parseFloat(maxBudget) };
    if (status) query.status = status;
    
    // Search functionality
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { skills: { $in: [searchRegex] } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tasks = await Task.find(query)
      .populate('employer', 'username profile reputation')
      .populate('freelancer', 'username profile reputation')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Task.countDocuments(query);

    res.json({
      tasks,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single task
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('employer', 'username profile reputation stats')
      .populate('freelancer', 'username profile reputation stats')
      .populate('messages.sender', 'username profile');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Increment view count
    task.views += 1;
    await task.save();

    res.json(task);
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new task
router.post('/', [
  auth,
  body('title').trim().isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
  body('description').trim().isLength({ min: 20, max: 2000 }).withMessage('Description must be 20-2000 characters'),
  body('category').isIn(['web-development', 'mobile-development', 'blockchain', 'design', 'writing', 'marketing', 'data-science', 'other']).withMessage('Invalid category'),
  body('budget').isFloat({ min: 0 }).withMessage('Budget must be a positive number'),
  body('deadline').isISO8601().withMessage('Invalid deadline format'),
  body('skills').isArray().withMessage('Skills must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      description,
      category,
      skills,
      budget,
      currency = 'ETH',
      tokenAddress,
      deadline,
      estimatedHours,
      aiVerificationRequired = false
    } = req.body;

    // Check if deadline is in the future
    if (new Date(deadline) <= new Date()) {
      return res.status(400).json({ message: 'Deadline must be in the future' });
    }

    const task = new Task({
      title,
      description,
      category,
      skills,
      budget,
      currency,
      tokenAddress,
      deadline,
      estimatedHours,
      employer: req.user.id,
      aiVerification: {
        required: aiVerificationRequired
      }
    });

    await task.save();
    await task.populate('employer', 'username profile reputation');

    // Emit real-time notification
    const io = req.app.get('io');
    io.emit('task_created', {
      taskId: task._id,
      title: task.title,
      category: task.category,
      budget: task.budget
    });

    res.status(201).json(task);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Apply for task
router.post('/:id/apply', [
  auth,
  body('message').trim().isLength({ min: 10, max: 500 }).withMessage('Message must be 10-500 characters'),
  body('proposedAmount').optional().isFloat({ min: 0 }).withMessage('Proposed amount must be positive')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message, proposedAmount } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.employer.toString() === req.user.id) {
      return res.status(400).json({ message: 'Cannot apply for your own task' });
    }

    if (task.status !== 'pending') {
      return res.status(400).json({ message: 'Task is not available for applications' });
    }

    await task.applyForTask(req.user.id, message, proposedAmount);

    // Emit real-time notification
    const io = req.app.get('io');
    io.to(task.employer.toString()).emit('task_application', {
      taskId: task._id,
      applicantId: req.user.id,
      message: message
    });

    res.json({ message: 'Application submitted successfully' });
  } catch (error) {
    console.error('Error applying for task:', error);
    if (error.message === 'You have already applied for this task') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Accept application
router.post('/:id/accept', [auth], async (req, res) => {
  try {
    const { freelancerId } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.employer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (task.status !== 'pending') {
      return res.status(400).json({ message: 'Task is not available' });
    }

    await task.acceptApplication(freelancerId);

    // Emit real-time notification
    const io = req.app.get('io');
    io.to(freelancerId).emit('application_accepted', {
      taskId: task._id,
      title: task.title
    });

    res.json({ message: 'Application accepted successfully' });
  } catch (error) {
    console.error('Error accepting application:', error);
    if (error.message === 'Application not found') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit work
router.post('/:id/submit', [
  auth,
  body('submissionUrl').isURL().withMessage('Invalid submission URL'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10-1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { submissionUrl, description, files = [] } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.freelancer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await task.submitWork(submissionUrl, description, files);

    // Emit real-time notification
    const io = req.app.get('io');
    io.to(task.employer.toString()).emit('work_submitted', {
      taskId: task._id,
      title: task.title,
      freelancerId: req.user.id
    });

    res.json({ message: 'Work submitted successfully' });
  } catch (error) {
    console.error('Error submitting work:', error);
    if (error.message === 'Task is not in progress') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify submission
router.post('/:id/verify', [
  auth,
  body('approved').isBoolean().withMessage('Approved must be boolean'),
  body('feedback').optional().trim().isLength({ max: 1000 }).withMessage('Feedback must be less than 1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { approved, feedback } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (task.employer.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await task.verifySubmission(approved, feedback);

    // Emit real-time notification
    const io = req.app.get('io');
    io.to(task.freelancer.toString()).emit('submission_verified', {
      taskId: task._id,
      title: task.title,
      approved: approved
    });

    res.json({ message: 'Submission verified successfully' });
  } catch (error) {
    console.error('Error verifying submission:', error);
    if (error.message === 'Task is not submitted') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Add message to task
router.post('/:id/messages', [
  auth,
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Message must be 1-1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { content } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user is employer or freelancer
    const isEmployer = task.employer.toString() === req.user.id;
    const isFreelancer = task.freelancer && task.freelancer.toString() === req.user.id;

    if (!isEmployer && !isFreelancer) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await task.addMessage(req.user.id, content);

    // Emit real-time notification
    const io = req.app.get('io');
    const recipientId = isEmployer ? task.freelancer : task.employer;
    if (recipientId) {
      io.to(recipientId.toString()).emit('new_message', {
        taskId: task._id,
        senderId: req.user.id,
        content: content
      });
    }

    res.json({ message: 'Message added successfully' });
  } catch (error) {
    console.error('Error adding message:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's tasks
router.get('/user/:userId', async (req, res) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    const userId = req.params.userId;

    let query = { isActive: true };
    
    if (type === 'employer') {
      query.employer = userId;
    } else if (type === 'freelancer') {
      query.freelancer = userId;
    } else {
      query.$or = [
        { employer: userId },
        { freelancer: userId }
      ];
    }

    if (status) {
      query.status = status;
    }

    const tasks = await Task.find(query)
      .populate('employer', 'username profile reputation')
      .populate('freelancer', 'username profile reputation')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Task.countDocuments(query);

    res.json({
      tasks,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Error fetching user tasks:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

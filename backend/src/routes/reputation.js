const express = require('express');
const auth = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Task = require('../models/Task');
const router = express.Router();

// Get user reputation
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId)
      .select('username profile reputation stats')
      .populate('reputation.badges');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        username: user.username,
        profile: user.profile,
        reputation: user.reputation,
        stats: user.stats
      }
    });

  } catch (error) {
    console.error('Get reputation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user ratings
router.get('/:userId/ratings', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // This is a simplified implementation
    // In a real app, you'd have a separate Rating model
    const ratings = [
      {
        id: '1',
        rater: {
          id: '507f1f77bcf86cd799439011',
          username: 'client1',
          profile: { firstName: 'John', lastName: 'Doe' }
        },
        taskId: '507f1f77bcf86cd799439012',
        score: 5,
        comment: 'Excellent work! Delivered on time and exceeded expectations.',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
      },
      {
        id: '2',
        rater: {
          id: '507f1f77bcf86cd799439013',
          username: 'client2',
          profile: { firstName: 'Jane', lastName: 'Smith' }
        },
        taskId: '507f1f77bcf86cd799439014',
        score: 4,
        comment: 'Good quality work, but communication could be improved.',
        timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
      }
    ];

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedRatings = ratings.slice(startIndex, endIndex);

    res.json({
      ratings: paginatedRatings,
      total: ratings.length,
      currentPage: parseInt(page),
      totalPages: Math.ceil(ratings.length / limit)
    });

  } catch (error) {
    console.error('Get ratings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Give rating
router.post('/:userId/rate', [
  auth,
  body('taskId').isMongoId().withMessage('Invalid task ID'),
  body('score').isInt({ min: 1, max: 5 }).withMessage('Score must be between 1 and 5'),
  body('comment').trim().isLength({ min: 10, max: 500 }).withMessage('Comment must be 10-500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.params;
    const { taskId, score, comment } = req.body;

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if task exists and user is involved
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user is employer or freelancer
    const isEmployer = task.employer.toString() === req.user.id;
    const isFreelancer = task.freelancer && task.freelancer.toString() === req.user.id;
    
    if (!isEmployer && !isFreelancer) {
      return res.status(403).json({ message: 'Not authorized to rate this user' });
    }

    // Check if task is completed
    if (task.status !== 'paid') {
      return res.status(400).json({ message: 'Task must be completed to rate' });
    }

    // Update user reputation
    await user.updateReputation(score);

    // Check for badge eligibility
    if (score >= 4 && user.reputation.totalRatings >= 5) {
      await user.addBadge('Top Rated', 'Maintains high ratings from clients');
    }

    if (user.stats.tasksCompleted >= 10) {
      await user.addBadge('Experienced', 'Completed 10+ tasks');
    }

    res.json({
      message: 'Rating submitted successfully',
      newReputation: user.reputation
    });

  } catch (error) {
    console.error('Rate user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get top users
router.get('/top/users', async (req, res) => {
  try {
    const { limit = 10, category } = req.query;

    let query = { isActive: true };
    if (category) {
      query['profile.skills'] = { $in: [category] };
    }

    const topUsers = await User.find(query)
      .select('username profile reputation stats')
      .sort({ 'reputation.score': -1, 'reputation.averageRating': -1 })
      .limit(parseInt(limit));

    res.json({
      users: topUsers.map(user => ({
        id: user._id,
        username: user.username,
        profile: user.profile,
        reputation: user.reputation,
        stats: user.stats
      }))
    });

  } catch (error) {
    console.error('Get top users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user badges
router.get('/:userId/badges', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId)
      .select('reputation.badges');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      badges: user.reputation.badges
    });

  } catch (error) {
    console.error('Get badges error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Award badge (admin only)
router.post('/:userId/badges', [
  auth,
  body('badgeName').trim().isLength({ min: 1 }).withMessage('Badge name is required'),
  body('description').trim().isLength({ min: 1 }).withMessage('Description is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { userId } = req.params;
    const { badgeName, description } = req.body;

    // Check if user is admin (simplified check)
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await user.addBadge(badgeName, description);

    res.json({
      message: 'Badge awarded successfully',
      badges: user.reputation.badges
    });

  } catch (error) {
    console.error('Award badge error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get reputation statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await User.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          averageReputation: { $avg: '$reputation.score' },
          averageRating: { $avg: '$reputation.averageRating' },
          totalTasks: { $sum: '$stats.tasksCompleted' },
          totalEarnings: { $sum: '$stats.totalEarnings' }
        }
      }
    ]);

    const badgeStats = await User.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$reputation.badges' },
      {
        $group: {
          _id: '$reputation.badges.name',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      overview: stats[0] || {
        totalUsers: 0,
        averageReputation: 0,
        averageRating: 0,
        totalTasks: 0,
        totalEarnings: 0
      },
      badgeDistribution: badgeStats
    });

  } catch (error) {
    console.error('Get reputation stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Search users by reputation
router.get('/search', async (req, res) => {
  try {
    const { query, limit = 20 } = req.query;

    if (!query) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    const users = await User.searchUsers(query, parseInt(limit));

    res.json({
      users: users.map(user => ({
        id: user._id,
        username: user.username,
        profile: user.profile,
        reputation: user.reputation,
        stats: user.stats
      }))
    });

  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Task = require('../models/Task');
const router = express.Router();

// Get user notifications
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly = false } = req.query;
    
    // This is a simplified implementation
    // In a real app, you'd have a separate Notification model
    const notifications = [
      {
        id: '1',
        type: 'task_created',
        title: 'New Task Available',
        message: 'A new task matching your skills has been posted',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        read: false,
        data: {
          taskId: '507f1f77bcf86cd799439011'
        }
      },
      {
        id: '2',
        type: 'payment_received',
        title: 'Payment Received',
        message: 'You received 0.5 ETH for completed task',
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
        read: true,
        data: {
          amount: '0.5',
          currency: 'ETH',
          taskId: '507f1f77bcf86cd799439012'
        }
      },
      {
        id: '3',
        type: 'task_submitted',
        title: 'Work Submitted',
        message: 'Freelancer has submitted work for your task',
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        read: false,
        data: {
          taskId: '507f1f77bcf86cd799439013',
          freelancerId: '507f1f77bcf86cd799439014'
        }
      }
    ];

    // Filter unread notifications if requested
    const filteredNotifications = unreadOnly 
      ? notifications.filter(n => !n.read)
      : notifications;

    // Pagination
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedNotifications = filteredNotifications.slice(startIndex, endIndex);

    res.json({
      notifications: paginatedNotifications,
      total: filteredNotifications.length,
      unreadCount: notifications.filter(n => !n.read).length,
      currentPage: parseInt(page),
      totalPages: Math.ceil(filteredNotifications.length / limit)
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // In a real implementation, you'd update the notification in the database
    console.log(`Marking notification ${id} as read for user ${req.user.id}`);
    
    res.json({ message: 'Notification marked as read' });

  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark all notifications as read
router.put('/read-all', auth, async (req, res) => {
  try {
    // In a real implementation, you'd update all notifications for the user
    console.log(`Marking all notifications as read for user ${req.user.id}`);
    
    res.json({ message: 'All notifications marked as read' });

  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create notification
router.post('/', auth, async (req, res) => {
  try {
    const { type, title, message, userId, data } = req.body;
    
    // Validate required fields
    if (!type || !title || !message || !userId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // In a real implementation, you'd save the notification to the database
    const notification = {
      id: Date.now().toString(),
      type,
      title,
      message,
      userId,
      data: data || {},
      timestamp: new Date(),
      read: false
    };

    // Emit real-time notification via Socket.IO
    const io = req.app.get('io');
    io.to(userId).emit('notification', notification);

    res.status(201).json({
      message: 'Notification created successfully',
      notification
    });

  } catch (error) {
    console.error('Create notification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get notification preferences
router.get('/preferences', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    res.json({
      preferences: user.preferences.notifications
    });

  } catch (error) {
    console.error('Get notification preferences error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update notification preferences
router.put('/preferences', auth, async (req, res) => {
  try {
    const { preferences } = req.body;
    
    const user = await User.findById(req.user.id);
    user.preferences.notifications = { ...user.preferences.notifications, ...preferences };
    await user.save();

    res.json({
      message: 'Notification preferences updated successfully',
      preferences: user.preferences.notifications
    });

  } catch (error) {
    console.error('Update notification preferences error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete notification
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // In a real implementation, you'd delete the notification from the database
    console.log(`Deleting notification ${id} for user ${req.user.id}`);
    
    res.json({ message: 'Notification deleted successfully' });

  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get notification statistics
router.get('/stats', auth, async (req, res) => {
  try {
    // This would typically query the database for real statistics
    const stats = {
      total: 15,
      unread: 3,
      byType: {
        task_created: 5,
        payment_received: 3,
        task_submitted: 2,
        message_received: 3,
        system: 2
      },
      recentActivity: [
        {
          type: 'payment_received',
          count: 2,
          lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000)
        },
        {
          type: 'task_created',
          count: 1,
          lastActivity: new Date(Date.now() - 4 * 60 * 60 * 1000)
        }
      ]
    };

    res.json({ stats });

  } catch (error) {
    console.error('Get notification stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

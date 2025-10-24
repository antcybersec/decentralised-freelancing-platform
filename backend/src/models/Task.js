const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  // Basic task information
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    maxlength: 2000
  },
  category: {
    type: String,
    required: true,
    enum: [
      'web-development',
      'mobile-development',
      'blockchain',
      'design',
      'writing',
      'marketing',
      'data-science',
      'other'
    ]
  },
  skills: [{
    type: String,
    trim: true
  }],
  
  // Financial information
  budget: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'ETH',
    enum: ['ETH', 'USDC', 'USDT', 'DAI']
  },
  tokenAddress: {
    type: String,
    default: null // null for ETH, contract address for ERC20
  },
  
  // Timeline
  deadline: {
    type: Date,
    required: true
  },
  estimatedHours: {
    type: Number,
    min: 1,
    max: 1000
  },
  
  // Participants
  employer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  freelancer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  
  // Task status
  status: {
    type: String,
    enum: [
      'pending',
      'in_progress',
      'submitted',
      'verified',
      'paid',
      'disputed',
      'cancelled'
    ],
    default: 'pending'
  },
  
  // Blockchain integration
  blockchain: {
    taskId: {
      type: Number,
      default: null
    },
    transactionHash: {
      type: String,
      default: null
    },
    contractAddress: {
      type: String,
      default: null
    },
    blockNumber: {
      type: Number,
      default: null
    }
  },
  
  // Submission and verification
  submission: {
    url: {
      type: String,
      default: null
    },
    description: {
      type: String,
      default: null
    },
    files: [{
      name: String,
      url: String,
      type: String,
      size: Number
    }],
    submittedAt: {
      type: Date,
      default: null
    }
  },
  
  // AI Verification
  aiVerification: {
    required: {
      type: Boolean,
      default: false
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null
    },
    feedback: {
      type: String,
      default: null
    },
    verifiedAt: {
      type: Date,
      default: null
    }
  },
  
  // Dispute information
  dispute: {
    isDisputed: {
      type: Boolean,
      default: false
    },
    reason: {
      type: String,
      default: null
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    raisedAt: {
      type: Date,
      default: null
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    resolution: {
      type: String,
      enum: ['employer_wins', 'freelancer_wins', 'partial_refund'],
      default: null
    }
  },
  
  // Communication
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      required: true,
      maxlength: 1000
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    isSystemMessage: {
      type: Boolean,
      default: false
    }
  }],
  
  // Metadata
  isActive: {
    type: Boolean,
    default: true
  },
  views: {
    type: Number,
    default: 0
  },
  applications: [{
    freelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    message: {
      type: String,
      maxlength: 500
    },
    proposedAmount: {
      type: Number,
      min: 0
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected'],
      default: 'pending'
    }
  }]
}, {
  timestamps: true
});

// Indexes
taskSchema.index({ employer: 1, status: 1 });
taskSchema.index({ freelancer: 1, status: 1 });
taskSchema.index({ status: 1, category: 1 });
taskSchema.index({ budget: 1 });
taskSchema.index({ deadline: 1 });
taskSchema.index({ 'blockchain.taskId': 1 });
taskSchema.index({ createdAt: -1 });
taskSchema.index({ title: 'text', description: 'text', skills: 'text' });

// Virtual for time remaining
taskSchema.virtual('timeRemaining').get(function() {
  const now = new Date();
  const deadline = new Date(this.deadline);
  const diff = deadline.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24))); // days
});

// Virtual for is overdue
taskSchema.virtual('isOverdue').get(function() {
  return new Date() > new Date(this.deadline) && this.status !== 'paid' && this.status !== 'cancelled';
});

// Methods
taskSchema.methods.addMessage = function(senderId, content, isSystemMessage = false) {
  this.messages.push({
    sender: senderId,
    content: content,
    isSystemMessage: isSystemMessage
  });
  return this.save();
};

taskSchema.methods.applyForTask = function(freelancerId, message, proposedAmount) {
  // Check if already applied
  const existingApplication = this.applications.find(app => 
    app.freelancer.toString() === freelancerId.toString()
  );
  
  if (existingApplication) {
    throw new Error('You have already applied for this task');
  }
  
  this.applications.push({
    freelancer: freelancerId,
    message: message,
    proposedAmount: proposedAmount
  });
  
  return this.save();
};

taskSchema.methods.acceptApplication = function(freelancerId) {
  const application = this.applications.find(app => 
    app.freelancer.toString() === freelancerId.toString()
  );
  
  if (!application) {
    throw new Error('Application not found');
  }
  
  // Update application status
  application.status = 'accepted';
  
  // Set freelancer and update status
  this.freelancer = freelancerId;
  this.status = 'in_progress';
  
  // Reject other applications
  this.applications.forEach(app => {
    if (app.freelancer.toString() !== freelancerId.toString()) {
      app.status = 'rejected';
    }
  });
  
  return this.save();
};

taskSchema.methods.submitWork = function(submissionUrl, description, files = []) {
  if (this.status !== 'in_progress') {
    throw new Error('Task is not in progress');
  }
  
  this.submission = {
    url: submissionUrl,
    description: description,
    files: files,
    submittedAt: new Date()
  };
  this.status = 'submitted';
  
  return this.save();
};

taskSchema.methods.verifySubmission = function(approved, feedback = null) {
  if (this.status !== 'submitted') {
    throw new Error('Task is not submitted');
  }
  
  if (approved) {
    this.status = 'verified';
    // Payment will be released by smart contract
  } else {
    this.status = 'disputed';
    this.dispute = {
      isDisputed: true,
      reason: feedback || 'Task not approved',
      raisedBy: this.employer,
      raisedAt: new Date()
    };
  }
  
  return this.save();
};

taskSchema.methods.resolveDispute = function(resolution) {
  if (!this.dispute.isDisputed) {
    throw new Error('No active dispute');
  }
  
  this.dispute.resolution = resolution;
  this.dispute.resolvedAt = new Date();
  
  if (resolution === 'freelancer_wins') {
    this.status = 'verified';
  } else if (resolution === 'employer_wins') {
    this.status = 'cancelled';
  } else {
    // Partial refund - handled by smart contract
    this.status = 'paid';
  }
  
  return this.save();
};

// Static methods
taskSchema.statics.findByStatus = function(status, limit = 20) {
  return this.find({ status: status, isActive: true })
    .populate('employer', 'username profile reputation')
    .populate('freelancer', 'username profile reputation')
    .sort({ createdAt: -1 })
    .limit(limit);
};

taskSchema.statics.findByCategory = function(category, limit = 20) {
  return this.find({ category: category, status: 'pending', isActive: true })
    .populate('employer', 'username profile reputation')
    .sort({ createdAt: -1 })
    .limit(limit);
};

taskSchema.statics.searchTasks = function(query, filters = {}, limit = 20) {
  const searchRegex = new RegExp(query, 'i');
  const searchQuery = {
    $and: [
      { isActive: true },
      { status: 'pending' },
      {
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { skills: { $in: [searchRegex] } }
        ]
      }
    ]
  };
  
  // Apply additional filters
  if (filters.category) {
    searchQuery.$and.push({ category: filters.category });
  }
  
  if (filters.minBudget) {
    searchQuery.$and.push({ budget: { $gte: filters.minBudget } });
  }
  
  if (filters.maxBudget) {
    searchQuery.$and.push({ budget: { $lte: filters.maxBudget } });
  }
  
  return this.find(searchQuery)
    .populate('employer', 'username profile reputation')
    .sort({ createdAt: -1 })
    .limit(limit);
};

taskSchema.methods.toJSON = function() {
  const task = this.toObject();
  delete task.__v;
  return task;
};

module.exports = mongoose.model('Task', taskSchema);

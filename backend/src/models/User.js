const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  walletAddress: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  profile: {
    firstName: {
      type: String,
      trim: true,
      maxlength: 50
    },
    lastName: {
      type: String,
      trim: true,
      maxlength: 50
    },
    bio: {
      type: String,
      maxlength: 500
    },
    avatar: {
      type: String,
      default: null
    },
    skills: [{
      type: String,
      trim: true
    }],
    location: {
      country: String,
      city: String,
      timezone: String
    },
    socialLinks: {
      website: String,
      github: String,
      linkedin: String,
      twitter: String
    }
  },
  reputation: {
    score: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    totalRatings: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    badges: [{
      name: String,
      description: String,
      earnedAt: {
        type: Date,
        default: Date.now
      }
    }],
    isVerified: {
      type: Boolean,
      default: false
    }
  },
  stats: {
    tasksCompleted: {
      type: Number,
      default: 0
    },
    tasksPosted: {
      type: Number,
      default: 0
    },
    totalEarnings: {
      type: Number,
      default: 0
    },
    totalSpent: {
      type: Number,
      default: 0
    },
    responseTime: {
      type: Number, // in hours
      default: 24
    }
  },
  preferences: {
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      },
      sms: {
        type: Boolean,
        default: false
      }
    },
    privacy: {
      showEmail: {
        type: Boolean,
        default: false
      },
      showLocation: {
        type: Boolean,
        default: true
      },
      showEarnings: {
        type: Boolean,
        default: false
      }
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
// Note: walletAddress, username, and email are declared with `unique: true`
// which creates indexes automatically. Avoid duplicating those indexes here.
userSchema.index({ 'reputation.score': -1 });
userSchema.index({ 'reputation.averageRating': -1 });

// Virtual for full name
userSchema.virtual('profile.fullName').get(function() {
  return `${this.profile.firstName || ''} ${this.profile.lastName || ''}`.trim();
});

// Virtual for display name
userSchema.virtual('displayName').get(function() {
  return this.profile.fullName || this.username;
});

// Methods
userSchema.methods.updateReputation = function(rating) {
  this.reputation.totalRatings += 1;
  this.reputation.averageRating = (
    (this.reputation.averageRating * (this.reputation.totalRatings - 1)) + rating
  ) / this.reputation.totalRatings;
  
  // Calculate reputation score based on various factors
  this.reputation.score = this.calculateReputationScore();
  
  return this.save();
};

userSchema.methods.calculateReputationScore = function() {
  let score = 0;
  
  // Base score from average rating (0-50 points)
  score += (this.reputation.averageRating / 5) * 50;
  
  // Bonus for number of completed tasks (0-30 points)
  const taskBonus = Math.min(this.stats.tasksCompleted * 2, 30);
  score += taskBonus;
  
  // Bonus for verified status (20 points)
  if (this.reputation.isVerified) {
    score += 20;
  }
  
  return Math.min(Math.round(score), 100);
};

userSchema.methods.addBadge = function(badgeName, description) {
  const existingBadge = this.reputation.badges.find(badge => badge.name === badgeName);
  if (!existingBadge) {
    this.reputation.badges.push({
      name: badgeName,
      description: description,
      earnedAt: new Date()
    });
    return this.save();
  }
  return Promise.resolve(this);
};

userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.__v;
  return user;
};

// Static methods
userSchema.statics.findByWalletAddress = function(walletAddress) {
  return this.findOne({ walletAddress: walletAddress.toLowerCase() });
};

userSchema.statics.findTopUsers = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ 'reputation.score': -1, 'reputation.averageRating': -1 })
    .limit(limit)
    .select('username profile reputation stats');
};

userSchema.statics.searchUsers = function(query, limit = 20) {
  const searchRegex = new RegExp(query, 'i');
  return this.find({
    $and: [
      { isActive: true },
      {
        $or: [
          { username: searchRegex },
          { 'profile.firstName': searchRegex },
          { 'profile.lastName': searchRegex },
          { 'profile.bio': searchRegex },
          { skills: { $in: [searchRegex] } }
        ]
      }
    ]
  })
  .sort({ 'reputation.score': -1 })
  .limit(limit)
  .select('username profile reputation stats');
};

module.exports = mongoose.model('User', userSchema);

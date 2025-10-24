// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title ReputationSystem
 * @dev Manages user reputation, ratings, and badges
 * @author Decentralized Freelance Platform
 */
contract ReputationSystem is Ownable, ReentrancyGuard {
    
    // User profile structure
    struct UserProfile {
        address user;
        uint256 totalTasks;
        uint256 completedTasks;
        uint256 totalRating;
        uint256 ratingCount;
        uint256 reputationScore;
        bool isVerified;
        uint256 joinDate;
        string[] badges;
        mapping(string => bool) hasBadge;
    }

    // Rating structure
    struct Rating {
        address rater;
        address ratee;
        uint256 taskId;
        uint256 score; // 1-5 stars
        string comment;
        uint256 timestamp;
    }

    // Badge definitions
    struct Badge {
        string name;
        string description;
        uint256 requiredScore;
        uint256 requiredTasks;
        bool isActive;
    }

    // Events
    event UserRegistered(address indexed user, uint256 timestamp);
    event RatingGiven(
        address indexed rater,
        address indexed ratee,
        uint256 indexed taskId,
        uint256 score,
        string comment
    );
    event BadgeEarned(address indexed user, string badgeName);
    event UserVerified(address indexed user, bool verified);

    // State variables
    mapping(address => UserProfile) public userProfiles;
    mapping(uint256 => Rating) public ratings;
    mapping(string => Badge) public badges;
    mapping(address => bool) public isRegistered;
    
    uint256 public nextRatingId = 1;
    address public escrowContract;
    
    // Reputation thresholds (multiplied by 10 to avoid decimals)
    uint256 public constant EXCELLENT_THRESHOLD = 45; // 4.5 * 10
    uint256 public constant GOOD_THRESHOLD = 35; // 3.5 * 10
    uint256 public constant POOR_THRESHOLD = 20; // 2.0 * 10

    modifier onlyEscrow() {
        require(msg.sender == escrowContract, "Only escrow contract");
        _;
    }

    modifier onlyRegistered(address _user) {
        require(isRegistered[_user], "User not registered");
        _;
    }

    constructor() Ownable(msg.sender) {
        _initializeBadges();
    }

    /**
     * @dev Register a new user
     */
    function registerUser() external {
        require(!isRegistered[msg.sender], "User already registered");
        
        UserProfile storage profile = userProfiles[msg.sender];
        profile.user = msg.sender;
        profile.joinDate = block.timestamp;
        profile.isVerified = false;
        
        isRegistered[msg.sender] = true;
        
        emit UserRegistered(msg.sender, block.timestamp);
    }

    /**
     * @dev Give a rating to another user
     */
    function giveRating(
        address _ratee,
        uint256 _taskId,
        uint256 _score,
        string memory _comment
    ) external onlyRegistered(msg.sender) onlyRegistered(_ratee) nonReentrant {
        require(_score >= 1 && _score <= 5, "Invalid score");
        require(_ratee != msg.sender, "Cannot rate yourself");
        require(bytes(_comment).length > 0, "Comment required");

        uint256 ratingId = nextRatingId++;
        
        ratings[ratingId] = Rating({
            rater: msg.sender,
            ratee: _ratee,
            taskId: _taskId,
            score: _score,
            comment: _comment,
            timestamp: block.timestamp
        });

        // Update user profile
        UserProfile storage profile = userProfiles[_ratee];
        profile.totalRating += _score;
        profile.ratingCount++;
        
        // Calculate new average rating
        uint256 averageRating = profile.totalRating / profile.ratingCount;
        profile.reputationScore = _calculateReputationScore(profile);
        
        // Check for badge eligibility
        _checkBadgeEligibility(_ratee);

        emit RatingGiven(msg.sender, _ratee, _taskId, _score, _comment);
    }

    /**
     * @dev Update task completion (called by escrow contract)
     */
    function updateTaskCompletion(address _user, bool _completed) external onlyEscrow {
        require(isRegistered[_user], "User not registered");
        
        UserProfile storage profile = userProfiles[_user];
        profile.totalTasks++;
        
        if (_completed) {
            profile.completedTasks++;
        }
        
        // Update reputation score
        profile.reputationScore = _calculateReputationScore(profile);
        
        // Check for badge eligibility
        _checkBadgeEligibility(_user);
    }

    /**
     * @dev Get user profile
     */
    function getUserProfile(address _user) external view returns (
        address user,
        uint256 totalTasks,
        uint256 completedTasks,
        uint256 averageRating,
        uint256 reputationScore,
        bool isVerified,
        uint256 joinDate
    ) {
        require(isRegistered[_user], "User not registered");
        
        UserProfile storage profile = userProfiles[_user];
        uint256 avgRating = profile.ratingCount > 0 ? 
            profile.totalRating / profile.ratingCount : 0;
            
        return (
            profile.user,
            profile.totalTasks,
            profile.completedTasks,
            avgRating,
            profile.reputationScore,
            profile.isVerified,
            profile.joinDate
        );
    }

    /**
     * @dev Get user badges
     */
    function getUserBadges(address _user) external view returns (string[] memory) {
        require(isRegistered[_user], "User not registered");
        return userProfiles[_user].badges;
    }

    /**
     * @dev Get user rating history
     */
    function getUserRatings(address _user) external view returns (
        uint256[] memory ratingIds,
        address[] memory raters,
        uint256[] memory scores,
        string[] memory comments,
        uint256[] memory timestamps
    ) {
        require(isRegistered[_user], "User not registered");
        
        // Count ratings for this user
        uint256 count = 0;
        for (uint256 i = 1; i < nextRatingId; i++) {
            if (ratings[i].ratee == _user) {
                count++;
            }
        }
        
        // Create arrays
        ratingIds = new uint256[](count);
        raters = new address[](count);
        scores = new uint256[](count);
        comments = new string[](count);
        timestamps = new uint256[](count);
        
        uint256 index = 0;
        for (uint256 i = 1; i < nextRatingId; i++) {
            if (ratings[i].ratee == _user) {
                ratingIds[index] = i;
                raters[index] = ratings[i].rater;
                scores[index] = ratings[i].score;
                comments[index] = ratings[i].comment;
                timestamps[index] = ratings[i].timestamp;
                index++;
            }
        }
    }

    /**
     * @dev Set escrow contract address
     */
    function setEscrowContract(address _escrowContract) external onlyOwner {
        require(_escrowContract != address(0), "Invalid escrow contract");
        escrowContract = _escrowContract;
    }

    /**
     * @dev Verify a user (admin only)
     */
    function verifyUser(address _user, bool _verified) external onlyOwner {
        require(isRegistered[_user], "User not registered");
        userProfiles[_user].isVerified = _verified;
        emit UserVerified(_user, _verified);
    }

    /**
     * @dev Calculate reputation score based on various factors
     */
    function _calculateReputationScore(UserProfile storage profile) internal view returns (uint256) {
        uint256 baseScore = 0;
        
        // Task completion rate (0-50 points)
        if (profile.totalTasks > 0) {
            uint256 completionRate = (profile.completedTasks * 50) / profile.totalTasks;
            baseScore += completionRate;
        }
        
        // Average rating (0-30 points)
        if (profile.ratingCount > 0) {
            uint256 avgRating = profile.totalRating / profile.ratingCount;
            baseScore += (avgRating * 6); // 5 stars = 30 points
        }
        
        // Verified status bonus (20 points)
        if (profile.isVerified) {
            baseScore += 20;
        }
        
        // Experience bonus (based on total tasks, max 20 points)
        if (profile.totalTasks >= 50) {
            baseScore += 20;
        } else if (profile.totalTasks >= 20) {
            baseScore += 15;
        } else if (profile.totalTasks >= 10) {
            baseScore += 10;
        } else if (profile.totalTasks >= 5) {
            baseScore += 5;
        }
        
        return baseScore;
    }

    /**
     * @dev Check if user is eligible for any badges
     */
    function _checkBadgeEligibility(address _user) internal {
        UserProfile storage profile = userProfiles[_user];
        
        // Check each badge
        if (!profile.hasBadge["First Task"] && profile.completedTasks >= 1) {
            _awardBadge(_user, "First Task");
        }
        
        if (!profile.hasBadge["Experienced"] && profile.completedTasks >= 10) {
            _awardBadge(_user, "Experienced");
        }
        
        if (!profile.hasBadge["Expert"] && profile.completedTasks >= 50) {
            _awardBadge(_user, "Expert");
        }
        
        if (!profile.hasBadge["Top Rated"] && profile.ratingCount >= 5) {
            uint256 avgRating = (profile.totalRating * 10) / profile.ratingCount;
            if (avgRating >= EXCELLENT_THRESHOLD) {
                _awardBadge(_user, "Top Rated");
            }
        }
        
        if (!profile.hasBadge["Reliable"] && profile.totalTasks >= 20) {
            uint256 completionRate = (profile.completedTasks * 100) / profile.totalTasks;
            if (completionRate >= 95) {
                _awardBadge(_user, "Reliable");
            }
        }
    }

    /**
     * @dev Award a badge to a user
     */
    function _awardBadge(address _user, string memory _badgeName) internal {
        UserProfile storage profile = userProfiles[_user];
        
        if (!profile.hasBadge[_badgeName]) {
            profile.badges.push(_badgeName);
            profile.hasBadge[_badgeName] = true;
            emit BadgeEarned(_user, _badgeName);
        }
    }

    /**
     * @dev Initialize default badges
     */
    function _initializeBadges() internal {
        badges["First Task"] = Badge({
            name: "First Task",
            description: "Completed your first task",
            requiredScore: 0,
            requiredTasks: 1,
            isActive: true
        });
        
        badges["Experienced"] = Badge({
            name: "Experienced",
            description: "Completed 10+ tasks",
            requiredScore: 0,
            requiredTasks: 10,
            isActive: true
        });
        
        badges["Expert"] = Badge({
            name: "Expert",
            description: "Completed 50+ tasks",
            requiredScore: 0,
            requiredTasks: 50,
            isActive: true
        });
        
        badges["Top Rated"] = Badge({
            name: "Top Rated",
            description: "Maintains 4.5+ star average",
            requiredScore: 45, // 4.5 * 10
            requiredTasks: 5,
            isActive: true
        });
        
        badges["Reliable"] = Badge({
            name: "Reliable",
            description: "95%+ completion rate with 20+ tasks",
            requiredScore: 0,
            requiredTasks: 20,
            isActive: true
        });
    }

    /**
     * @dev Get top users by reputation
     */
    function getTopUsers(uint256 _limit) external view returns (
        address[] memory users,
        uint256[] memory scores
    ) {
        // This is a simplified version - in production, you'd want to maintain
        // a sorted list or use an off-chain indexing service
        users = new address[](_limit);
        scores = new uint256[](_limit);
        
        // For now, return empty arrays
        // In a real implementation, you'd query all users and sort by reputation
    }
}

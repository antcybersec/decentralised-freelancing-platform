// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title EscrowContract
 * @dev Main escrow contract for holding and releasing funds
 * @author Decentralized Freelance Platform
 */
contract EscrowContract is ReentrancyGuard, Pausable, Ownable {
    using SafeERC20 for IERC20;

    // Task status enumeration
    enum TaskStatus {
        Pending,
        InProgress,
        Submitted,
        Verified,
        Paid,
        Disputed,
        Cancelled
    }

    // Task structure
    struct Task {
        uint256 taskId;
        address employer;
        address freelancer;
        uint256 amount;
        address tokenAddress; // address(0) for ETH
        string title;
        string description;
        uint256 deadline;
        TaskStatus status;
        uint256 createdAt;
        uint256 disputeEndTime;
        bool aiVerificationRequired;
        uint256 aiVerificationScore;
    }

    // Events
    event TaskCreated(
        uint256 indexed taskId,
        address indexed employer,
        uint256 amount,
        address tokenAddress,
        string title
    );
    
    event TaskAccepted(
        uint256 indexed taskId,
        address indexed freelancer
    );
    
    event TaskSubmitted(
        uint256 indexed taskId,
        string submissionUrl
    );
    
    event TaskVerified(
        uint256 indexed taskId,
        bool verified,
        uint256 aiScore
    );
    
    event PaymentReleased(
        uint256 indexed taskId,
        address indexed freelancer,
        uint256 amount
    );
    
    event DisputeRaised(
        uint256 indexed taskId,
        address indexed disputer,
        string reason
    );
    
    event DisputeResolved(
        uint256 indexed taskId,
        bool employerWins,
        uint256 refundAmount
    );

    // State variables
    uint256 public nextTaskId = 1;
    uint256 public platformFeePercentage = 250; // 2.5% (in basis points)
    address public feeRecipient;
    uint256 public disputePeriod = 7 days;
    
    mapping(uint256 => Task) public tasks;
    mapping(address => uint256[]) public employerTasks;
    mapping(address => uint256[]) public freelancerTasks;
    mapping(uint256 => string) public taskSubmissions;
    mapping(uint256 => bool) public taskDisputes;

    // AI verification interface
    address public aiVerifier;
    
    modifier onlyEmployer(uint256 _taskId) {
        require(tasks[_taskId].employer == msg.sender, "Not the employer");
        _;
    }
    
    modifier onlyFreelancer(uint256 _taskId) {
        require(tasks[_taskId].freelancer == msg.sender, "Not the freelancer");
        _;
    }
    
    modifier validTask(uint256 _taskId) {
        require(_taskId > 0 && _taskId < nextTaskId, "Invalid task ID");
        _;
    }

    constructor(address _feeRecipient) Ownable(msg.sender) {
        feeRecipient = _feeRecipient;
    }

    /**
     * @dev Create a new task and deposit funds into escrow
     */
    function createTask(
        string memory _title,
        string memory _description,
        uint256 _deadline,
        bool _aiVerificationRequired
    ) external payable nonReentrant whenNotPaused {
        require(msg.value > 0, "Must deposit ETH");
        require(_deadline > block.timestamp, "Deadline must be in the future");
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_description).length > 0, "Description cannot be empty");

        uint256 taskId = nextTaskId++;
        
        tasks[taskId] = Task({
            taskId: taskId,
            employer: msg.sender,
            freelancer: address(0),
            amount: msg.value,
            tokenAddress: address(0), // ETH
            title: _title,
            description: _description,
            deadline: _deadline,
            status: TaskStatus.Pending,
            createdAt: block.timestamp,
            disputeEndTime: 0,
            aiVerificationRequired: _aiVerificationRequired,
            aiVerificationScore: 0
        });

        employerTasks[msg.sender].push(taskId);

        emit TaskCreated(taskId, msg.sender, msg.value, address(0), _title);
    }

    /**
     * @dev Create a task with ERC20 token payment
     */
    function createTaskWithToken(
        string memory _title,
        string memory _description,
        uint256 _deadline,
        address _tokenAddress,
        uint256 _amount,
        bool _aiVerificationRequired
    ) external nonReentrant whenNotPaused {
        require(_amount > 0, "Amount must be greater than 0");
        require(_deadline > block.timestamp, "Deadline must be in the future");
        require(_tokenAddress != address(0), "Invalid token address");
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_description).length > 0, "Description cannot be empty");

        IERC20 token = IERC20(_tokenAddress);
        require(token.balanceOf(msg.sender) >= _amount, "Insufficient token balance");
        require(token.allowance(msg.sender, address(this)) >= _amount, "Insufficient token allowance");

        // Transfer tokens to escrow
        token.safeTransferFrom(msg.sender, address(this), _amount);

        uint256 taskId = nextTaskId++;
        
        tasks[taskId] = Task({
            taskId: taskId,
            employer: msg.sender,
            freelancer: address(0),
            amount: _amount,
            tokenAddress: _tokenAddress,
            title: _title,
            description: _description,
            deadline: _deadline,
            status: TaskStatus.Pending,
            createdAt: block.timestamp,
            disputeEndTime: 0,
            aiVerificationRequired: _aiVerificationRequired,
            aiVerificationScore: 0
        });

        employerTasks[msg.sender].push(taskId);

        emit TaskCreated(taskId, msg.sender, _amount, _tokenAddress, _title);
    }

    /**
     * @dev Accept a task as a freelancer
     */
    function acceptTask(uint256 _taskId) external validTask(_taskId) whenNotPaused {
        Task storage task = tasks[_taskId];
        require(task.status == TaskStatus.Pending, "Task not available");
        require(task.freelancer == address(0), "Task already accepted");
        require(msg.sender != task.employer, "Cannot accept own task");

        task.freelancer = msg.sender;
        task.status = TaskStatus.InProgress;
        freelancerTasks[msg.sender].push(_taskId);

        emit TaskAccepted(_taskId, msg.sender);
    }

    /**
     * @dev Submit work for a task
     */
    function submitTask(uint256 _taskId, string memory _submissionUrl) 
        external 
        validTask(_taskId) 
        onlyFreelancer(_taskId) 
        whenNotPaused 
    {
        Task storage task = tasks[_taskId];
        require(task.status == TaskStatus.InProgress, "Task not in progress");
        require(block.timestamp <= task.deadline, "Task deadline passed");
        require(bytes(_submissionUrl).length > 0, "Submission URL required");

        task.status = TaskStatus.Submitted;
        taskSubmissions[_taskId] = _submissionUrl;

        emit TaskSubmitted(_taskId, _submissionUrl);
    }

    /**
     * @dev Verify and approve task completion (employer only)
     */
    function verifyTask(uint256 _taskId, bool _approved) 
        external 
        validTask(_taskId) 
        onlyEmployer(_taskId) 
        whenNotPaused 
    {
        Task storage task = tasks[_taskId];
        require(task.status == TaskStatus.Submitted, "Task not submitted");

        if (_approved) {
            task.status = TaskStatus.Verified;
            _releasePayment(_taskId);
        } else {
            task.status = TaskStatus.Disputed;
            task.disputeEndTime = block.timestamp + disputePeriod;
            taskDisputes[_taskId] = true;
            
            emit DisputeRaised(_taskId, msg.sender, "Task not approved by employer");
        }
    }

    /**
     * @dev AI verification of task (only AI verifier)
     */
    function aiVerifyTask(uint256 _taskId, uint256 _score) 
        external 
        validTask(_taskId) 
        whenNotPaused 
    {
        require(msg.sender == aiVerifier, "Only AI verifier");
        Task storage task = tasks[_taskId];
        require(task.status == TaskStatus.Submitted, "Task not submitted");
        require(task.aiVerificationRequired, "AI verification not required");
        require(_score <= 100, "Invalid AI score");

        task.aiVerificationScore = _score;
        
        // Auto-verify if AI score is above threshold (e.g., 80%)
        if (_score >= 80) {
            task.status = TaskStatus.Verified;
            _releasePayment(_taskId);
        } else {
            task.status = TaskStatus.Disputed;
            task.disputeEndTime = block.timestamp + disputePeriod;
            taskDisputes[_taskId] = true;
        }

        emit TaskVerified(_taskId, _score >= 80, _score);
    }

    /**
     * @dev Resolve dispute (employer or freelancer)
     */
    function resolveDispute(uint256 _taskId, bool _employerWins) 
        external 
        validTask(_taskId) 
        whenNotPaused 
    {
        Task storage task = tasks[_taskId];
        require(task.status == TaskStatus.Disputed, "No active dispute");
        require(block.timestamp >= task.disputeEndTime, "Dispute period not ended");
        require(
            msg.sender == task.employer || msg.sender == task.freelancer,
            "Not authorized to resolve"
        );

        if (_employerWins) {
            // Refund to employer
            _refundToEmployer(_taskId);
        } else {
            // Pay freelancer
            _releasePayment(_taskId);
        }

        taskDisputes[_taskId] = false;
        emit DisputeResolved(_taskId, _employerWins, _employerWins ? task.amount : 0);
    }

    /**
     * @dev Internal function to release payment to freelancer
     */
    function _releasePayment(uint256 _taskId) internal {
        Task storage task = tasks[_taskId];
        require(task.status == TaskStatus.Verified, "Task not verified");

        uint256 platformFee = (task.amount * platformFeePercentage) / 10000;
        uint256 freelancerAmount = task.amount - platformFee;

        if (task.tokenAddress == address(0)) {
            // ETH payment
            payable(task.freelancer).transfer(freelancerAmount);
            if (platformFee > 0) {
                payable(feeRecipient).transfer(platformFee);
            }
        } else {
            // ERC20 payment
            IERC20 token = IERC20(task.tokenAddress);
            token.safeTransfer(task.freelancer, freelancerAmount);
            if (platformFee > 0) {
                token.safeTransfer(feeRecipient, platformFee);
            }
        }

        task.status = TaskStatus.Paid;
        emit PaymentReleased(_taskId, task.freelancer, freelancerAmount);
    }

    /**
     * @dev Internal function to refund to employer
     */
    function _refundToEmployer(uint256 _taskId) internal {
        Task storage task = tasks[_taskId];
        
        if (task.tokenAddress == address(0)) {
            // ETH refund
            payable(task.employer).transfer(task.amount);
        } else {
            // ERC20 refund
            IERC20 token = IERC20(task.tokenAddress);
            token.safeTransfer(task.employer, task.amount);
        }

        task.status = TaskStatus.Cancelled;
    }

    /**
     * @dev Get task details
     */
    function getTask(uint256 _taskId) external view validTask(_taskId) returns (Task memory) {
        return tasks[_taskId];
    }

    /**
     * @dev Get tasks by employer
     */
    function getEmployerTasks(address _employer) external view returns (uint256[] memory) {
        return employerTasks[_employer];
    }

    /**
     * @dev Get tasks by freelancer
     */
    function getFreelancerTasks(address _freelancer) external view returns (uint256[] memory) {
        return freelancerTasks[_freelancer];
    }

    /**
     * @dev Get all pending tasks
     */
    function getPendingTasks() external view returns (uint256[] memory) {
        uint256[] memory pendingTasks = new uint256[](nextTaskId - 1);
        uint256 count = 0;
        
        for (uint256 i = 1; i < nextTaskId; i++) {
            if (tasks[i].status == TaskStatus.Pending) {
                pendingTasks[count] = i;
                count++;
            }
        }
        
        // Resize array to actual count
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = pendingTasks[i];
        }
        
        return result;
    }

    /**
     * @dev Admin functions
     */
    function setPlatformFee(uint256 _feePercentage) external onlyOwner {
        require(_feePercentage <= 1000, "Fee cannot exceed 10%");
        platformFeePercentage = _feePercentage;
    }

    function setFeeRecipient(address _feeRecipient) external onlyOwner {
        require(_feeRecipient != address(0), "Invalid fee recipient");
        feeRecipient = _feeRecipient;
    }

    function setAiVerifier(address _aiVerifier) external onlyOwner {
        aiVerifier = _aiVerifier;
    }

    function setDisputePeriod(uint256 _period) external onlyOwner {
        require(_period >= 1 days && _period <= 30 days, "Invalid dispute period");
        disputePeriod = _period;
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Emergency functions
     */
    function emergencyWithdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    function emergencyWithdrawToken(address _tokenAddress) external onlyOwner {
        IERC20 token = IERC20(_tokenAddress);
        uint256 balance = token.balanceOf(address(this));
        token.safeTransfer(owner(), balance);
    }
}

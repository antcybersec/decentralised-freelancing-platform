const express = require('express');
const { ethers } = require('ethers');
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const router = express.Router();
const { body, validationResult } = require('express-validator');

// Initialize providers
const goerliProvider = new ethers.JsonRpcProvider(process.env.ETHEREUM_RPC_URL);
const mumbaiProvider = new ethers.JsonRpcProvider(process.env.POLYGON_RPC_URL);

// Contract ABI (simplified)
const ESCROW_ABI = [
  "function createTask(string memory title, string memory description, uint256 deadline, bool aiVerificationRequired) external payable",
  "function acceptTask(uint256 taskId) external",
  "function submitTask(uint256 taskId, string memory submissionUrl) external",
  "function verifyTask(uint256 taskId, bool approved) external",
  "function getTask(uint256 taskId) external view returns (tuple(uint256 taskId, address employer, address freelancer, uint256 amount, address tokenAddress, string title, string description, uint256 deadline, uint8 status, uint256 createdAt, uint256 disputeEndTime, bool aiVerificationRequired, uint256 aiVerificationScore))",
  "function getEmployerTasks(address employer) external view returns (uint256[] memory)",
  "function getFreelancerTasks(address freelancer) external view returns (uint256[] memory)",
  "function getPendingTasks() external view returns (uint256[] memory)",
  "event TaskCreated(uint256 indexed taskId, address indexed employer, uint256 amount, address tokenAddress, string title)",
  "event TaskAccepted(uint256 indexed taskId, address indexed freelancer)",
  "event TaskSubmitted(uint256 indexed taskId, string submissionUrl)",
  "event TaskVerified(uint256 indexed taskId, bool verified, uint256 aiScore)",
  "event PaymentReleased(uint256 indexed taskId, address indexed freelancer, uint256 amount)",
  "event DisputeRaised(uint256 indexed taskId, address indexed disputer, string reason)",
  "event DisputeResolved(uint256 indexed taskId, bool employerWins, uint256 refundAmount)"
];

// Get contract instance
const getContract = (chainId) => {
  const provider = chainId === 5 ? goerliProvider : mumbaiProvider; // 5 = Goerli, 80001 = Mumbai
  const contractAddress = process.env.ESCROW_CONTRACT_ADDRESS;
  return new ethers.Contract(contractAddress, ESCROW_ABI, provider);
};

// Create task on blockchain
router.post('/create-task', [
  auth,
  body('title').trim().isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
  body('description').trim().isLength({ min: 20, max: 2000 }).withMessage('Description must be 20-2000 characters'),
  body('deadline').isISO8601().withMessage('Invalid deadline format'),
  body('aiVerificationRequired').isBoolean().withMessage('AI verification must be boolean'),
  body('chainId').isInt({ min: 1 }).withMessage('Invalid chain ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, deadline, aiVerificationRequired, chainId } = req.body;
    const { walletAddress } = req.user;

    // Convert deadline to timestamp
    const deadlineTimestamp = Math.floor(new Date(deadline).getTime() / 1000);

    // Get contract instance
    const contract = getContract(chainId);
    
    // This would typically be called from the frontend with user's wallet
    // For now, we'll return the transaction data for the frontend to sign
    const transactionData = {
      to: process.env.ESCROW_CONTRACT_ADDRESS,
      data: contract.interface.encodeFunctionData('createTask', [
        title,
        description,
        deadlineTimestamp,
        aiVerificationRequired
      ]),
      value: '0', // This would be the ETH amount in wei
      gasLimit: '500000' // Estimated gas limit
    };

    res.json({
      success: true,
      transactionData,
      message: 'Transaction data prepared. Please sign with your wallet.'
    });

  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get task from blockchain
router.get('/task/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;
    const { chainId } = req.query;

    const contract = getContract(chainId);
    const task = await contract.getTask(taskId);

    res.json({
      success: true,
      task: {
        taskId: task.taskId.toString(),
        employer: task.employer,
        freelancer: task.freelancer,
        amount: task.amount.toString(),
        tokenAddress: task.tokenAddress,
        title: task.title,
        description: task.description,
        deadline: new Date(parseInt(task.deadline) * 1000).toISOString(),
        status: task.status,
        createdAt: new Date(parseInt(task.createdAt) * 1000).toISOString(),
        disputeEndTime: task.disputeEndTime.toString(),
        aiVerificationRequired: task.aiVerificationRequired,
        aiVerificationScore: task.aiVerificationScore.toString()
      }
    });

  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's tasks from blockchain
router.get('/user-tasks/:address', async (req, res) => {
  try {
    const { address } = req.params;
    const { type, chainId } = req.query; // type: 'employer' or 'freelancer'

    const contract = getContract(chainId);
    
    let taskIds;
    if (type === 'employer') {
      taskIds = await contract.getEmployerTasks(address);
    } else if (type === 'freelancer') {
      taskIds = await contract.getFreelancerTasks(address);
    } else {
      return res.status(400).json({ message: 'Invalid type. Use "employer" or "freelancer"' });
    }

    // Get task details for each ID
    const tasks = await Promise.all(
      taskIds.map(async (taskId) => {
        try {
          const task = await contract.getTask(taskId);
          return {
            taskId: task.taskId.toString(),
            employer: task.employer,
            freelancer: task.freelancer,
            amount: task.amount.toString(),
            tokenAddress: task.tokenAddress,
            title: task.title,
            description: task.description,
            deadline: new Date(parseInt(task.deadline) * 1000).toISOString(),
            status: task.status,
            createdAt: new Date(parseInt(task.createdAt) * 1000).toISOString(),
            disputeEndTime: task.disputeEndTime.toString(),
            aiVerificationRequired: task.aiVerificationRequired,
            aiVerificationScore: task.aiVerificationScore.toString()
          };
        } catch (error) {
          console.error(`Error fetching task ${taskId}:`, error);
          return null;
        }
      })
    );

    res.json({
      success: true,
      tasks: tasks.filter(task => task !== null)
    });

  } catch (error) {
    console.error('Get user tasks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get pending tasks from blockchain
router.get('/pending-tasks', async (req, res) => {
  try {
    const { chainId } = req.query;
    const contract = getContract(chainId);
    
    const taskIds = await contract.getPendingTasks();
    
    // Get task details for each ID
    const tasks = await Promise.all(
      taskIds.map(async (taskId) => {
        try {
          const task = await contract.getTask(taskId);
          return {
            taskId: task.taskId.toString(),
            employer: task.employer,
            freelancer: task.freelancer,
            amount: task.amount.toString(),
            tokenAddress: task.tokenAddress,
            title: task.title,
            description: task.description,
            deadline: new Date(parseInt(task.deadline) * 1000).toISOString(),
            status: task.status,
            createdAt: new Date(parseInt(task.createdAt) * 1000).toISOString(),
            disputeEndTime: task.disputeEndTime.toString(),
            aiVerificationRequired: task.aiVerificationRequired,
            aiVerificationScore: task.aiVerificationScore.toString()
          };
        } catch (error) {
          console.error(`Error fetching task ${taskId}:`, error);
          return null;
        }
      })
    );

    res.json({
      success: true,
      tasks: tasks.filter(task => task !== null)
    });

  } catch (error) {
    console.error('Get pending tasks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Sync blockchain events with database
router.post('/sync-events', async (req, res) => {
  try {
    const { fromBlock, toBlock, chainId } = req.body;
    const contract = getContract(chainId);

    // Get events from the specified block range
    const filter = contract.filters.TaskCreated();
    const events = await contract.queryFilter(filter, fromBlock, toBlock);

    const syncedEvents = [];

    for (const event of events) {
      try {
        const { taskId, employer, amount, tokenAddress, title } = event.args;
        
        // Find or create task in database
        let task = await Task.findOne({ 'blockchain.taskId': taskId.toString() });
        
        if (!task) {
          // Create new task record
          task = new Task({
            title: title,
            description: 'Imported from blockchain',
            category: 'other',
            budget: parseFloat(ethers.formatEther(amount)),
            currency: tokenAddress === ethers.ZeroAddress ? 'ETH' : 'ERC20',
            tokenAddress: tokenAddress,
            employer: employer, // This would need to be mapped to user ID
            status: 'pending',
            blockchain: {
              taskId: taskId.toString(),
              transactionHash: event.transactionHash,
              blockNumber: event.blockNumber
            }
          });
          
          await task.save();
        }

        syncedEvents.push({
          taskId: taskId.toString(),
          transactionHash: event.transactionHash,
          blockNumber: event.blockNumber
        });

      } catch (error) {
        console.error(`Error syncing event ${event.transactionHash}:`, error);
      }
    }

    res.json({
      success: true,
      syncedEvents,
      totalEvents: events.length
    });

  } catch (error) {
    console.error('Sync events error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get contract events
router.get('/events/:eventName', async (req, res) => {
  try {
    const { eventName } = req.params;
    const { fromBlock, toBlock, chainId } = req.query;

    const contract = getContract(chainId);
    const filter = contract.filters[eventName]();
    
    const events = await contract.queryFilter(filter, fromBlock, toBlock);

    res.json({
      success: true,
      events: events.map(event => ({
        transactionHash: event.transactionHash,
        blockNumber: event.blockNumber,
        args: event.args
      }))
    });

  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get contract statistics
router.get('/stats', async (req, res) => {
  try {
    const { chainId } = req.query;
    const contract = getContract(chainId);

    // Get all task creation events to calculate stats
    const filter = contract.filters.TaskCreated();
    const events = await contract.queryFilter(filter);

    const stats = {
      totalTasks: events.length,
      totalVolume: events.reduce((sum, event) => sum + parseFloat(ethers.formatEther(event.args.amount)), 0),
      averageTaskValue: 0
    };

    if (stats.totalTasks > 0) {
      stats.averageTaskValue = stats.totalVolume / stats.totalTasks;
    }

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

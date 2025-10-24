const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("EscrowContract", function () {
  let escrowContract;
  let reputationSystem;
  let owner;
  let employer;
  let freelancer;
  let feeRecipient;

  beforeEach(async function () {
    [owner, employer, freelancer, feeRecipient] = await ethers.getSigners();

    // Deploy ReputationSystem
    const ReputationSystem = await ethers.getContractFactory("ReputationSystem");
    reputationSystem = await ReputationSystem.deploy();
    await reputationSystem.deployed();

    // Deploy EscrowContract
    const EscrowContract = await ethers.getContractFactory("EscrowContract");
    escrowContract = await EscrowContract.deploy(feeRecipient.address);
    await escrowContract.deployed();

    // Set escrow contract in reputation system
    await reputationSystem.setEscrowContract(escrowContract.address);
  });

  describe("Task Creation", function () {
    it("Should create a task with ETH payment", async function () {
      const title = "Test Task";
      const description = "This is a test task";
      const deadline = Math.floor(Date.now() / 1000) + 86400; // 1 day from now
      const aiVerificationRequired = false;

      await expect(
        escrowContract.connect(employer).createTask(
          title,
          description,
          deadline,
          aiVerificationRequired,
          { value: ethers.utils.parseEther("1.0") }
        )
      ).to.emit(escrowContract, "TaskCreated");
    });

    it("Should fail to create task with zero ETH", async function () {
      const title = "Test Task";
      const description = "This is a test task";
      const deadline = Math.floor(Date.now() / 1000) + 86400;
      const aiVerificationRequired = false;

      await expect(
        escrowContract.connect(employer).createTask(
          title,
          description,
          deadline,
          aiVerificationRequired,
          { value: 0 }
        )
      ).to.be.revertedWith("Must deposit ETH");
    });

    it("Should fail to create task with past deadline", async function () {
      const title = "Test Task";
      const description = "This is a test task";
      const deadline = Math.floor(Date.now() / 1000) - 86400; // 1 day ago
      const aiVerificationRequired = false;

      await expect(
        escrowContract.connect(employer).createTask(
          title,
          description,
          deadline,
          aiVerificationRequired,
          { value: ethers.utils.parseEther("1.0") }
        )
      ).to.be.revertedWith("Deadline must be in the future");
    });
  });

  describe("Task Acceptance", function () {
    beforeEach(async function () {
      const title = "Test Task";
      const description = "This is a test task";
      const deadline = Math.floor(Date.now() / 1000) + 86400;
      const aiVerificationRequired = false;

      await escrowContract.connect(employer).createTask(
        title,
        description,
        deadline,
        aiVerificationRequired,
        { value: ethers.utils.parseEther("1.0") }
      );
    });

    it("Should allow freelancer to accept task", async function () {
      await expect(
        escrowContract.connect(freelancer).acceptTask(1)
      ).to.emit(escrowContract, "TaskAccepted");
    });

    it("Should fail if employer tries to accept own task", async function () {
      await expect(
        escrowContract.connect(employer).acceptTask(1)
      ).to.be.revertedWith("Cannot accept own task");
    });

    it("Should fail if task is already accepted", async function () {
      await escrowContract.connect(freelancer).acceptTask(1);
      
      await expect(
        escrowContract.connect(freelancer).acceptTask(1)
      ).to.be.revertedWith("Task already accepted");
    });
  });

  describe("Task Submission and Verification", function () {
    beforeEach(async function () {
      const title = "Test Task";
      const description = "This is a test task";
      const deadline = Math.floor(Date.now() / 1000) + 86400;
      const aiVerificationRequired = false;

      await escrowContract.connect(employer).createTask(
        title,
        description,
        deadline,
        aiVerificationRequired,
        { value: ethers.utils.parseEther("1.0") }
      );

      await escrowContract.connect(freelancer).acceptTask(1);
    });

    it("Should allow freelancer to submit work", async function () {
      const submissionUrl = "https://example.com/submission";
      
      await expect(
        escrowContract.connect(freelancer).submitTask(1, submissionUrl)
      ).to.emit(escrowContract, "TaskSubmitted");
    });

    it("Should allow employer to verify and approve task", async function () {
      const submissionUrl = "https://example.com/submission";
      await escrowContract.connect(freelancer).submitTask(1, submissionUrl);

      await expect(
        escrowContract.connect(employer).verifyTask(1, true)
      ).to.emit(escrowContract, "TaskVerified");
    });

    it("Should release payment when task is verified", async function () {
      const submissionUrl = "https://example.com/submission";
      await escrowContract.connect(freelancer).submitTask(1, submissionUrl);

      const initialBalance = await freelancer.getBalance();
      await escrowContract.connect(employer).verifyTask(1, true);
      const finalBalance = await freelancer.getBalance();

      expect(finalBalance).to.be.gt(initialBalance);
    });
  });

  describe("Dispute Resolution", function () {
    beforeEach(async function () {
      const title = "Test Task";
      const description = "This is a test task";
      const deadline = Math.floor(Date.now() / 1000) + 86400;
      const aiVerificationRequired = false;

      await escrowContract.connect(employer).createTask(
        title,
        description,
        deadline,
        aiVerificationRequired,
        { value: ethers.utils.parseEther("1.0") }
      );

      await escrowContract.connect(freelancer).acceptTask(1);
      
      const submissionUrl = "https://example.com/submission";
      await escrowContract.connect(freelancer).submitTask(1, submissionUrl);
    });

    it("Should create dispute when employer rejects task", async function () {
      await expect(
        escrowContract.connect(employer).verifyTask(1, false)
      ).to.emit(escrowContract, "DisputeRaised");
    });

    it("Should resolve dispute in favor of employer", async function () {
      await escrowContract.connect(employer).verifyTask(1, false);
      
      // Fast forward time to end dispute period
      await ethers.provider.send("evm_increaseTime", [7 * 24 * 60 * 60 + 1]);
      await ethers.provider.send("evm_mine");

      const initialBalance = await employer.getBalance();
      await escrowContract.connect(employer).resolveDispute(1, true);
      const finalBalance = await employer.getBalance();

      expect(finalBalance).to.be.gt(initialBalance);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to set platform fee", async function () {
      await escrowContract.setPlatformFee(500); // 5%
      expect(await escrowContract.platformFeePercentage()).to.equal(500);
    });

    it("Should fail to set platform fee above 10%", async function () {
      await expect(
        escrowContract.setPlatformFee(1001)
      ).to.be.revertedWith("Fee cannot exceed 10%");
    });

    it("Should allow owner to pause contract", async function () {
      await escrowContract.pause();
      expect(await escrowContract.paused()).to.be.true;
    });

    it("Should allow owner to unpause contract", async function () {
      await escrowContract.pause();
      await escrowContract.unpause();
      expect(await escrowContract.paused()).to.be.false;
    });
  });

  describe("Getters", function () {
    beforeEach(async function () {
      const title = "Test Task";
      const description = "This is a test task";
      const deadline = Math.floor(Date.now() / 1000) + 86400;
      const aiVerificationRequired = false;

      await escrowContract.connect(employer).createTask(
        title,
        description,
        deadline,
        aiVerificationRequired,
        { value: ethers.utils.parseEther("1.0") }
      );
    });

    it("Should return task details", async function () {
      const task = await escrowContract.getTask(1);
      expect(task.employer).to.equal(employer.address);
      expect(task.amount).to.equal(ethers.utils.parseEther("1.0"));
      expect(task.title).to.equal("Test Task");
    });

    it("Should return employer tasks", async function () {
      const tasks = await escrowContract.getEmployerTasks(employer.address);
      expect(tasks.length).to.equal(1);
      expect(tasks[0]).to.equal(1);
    });

    it("Should return pending tasks", async function () {
      const pendingTasks = await escrowContract.getPendingTasks();
      expect(pendingTasks.length).to.equal(1);
      expect(pendingTasks[0]).to.equal(1);
    });
  });
});

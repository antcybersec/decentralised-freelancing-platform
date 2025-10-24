import pkg from "hardhat";
const { ethers } = pkg;
import hre from "hardhat";
import fs from 'fs';

async function main() {
  console.log("Deploying contracts...");

  // Get the contract factories
  const EscrowContract = await ethers.getContractFactory("EscrowContract");
  const ReputationSystem = await ethers.getContractFactory("ReputationSystem");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  // Deploy ReputationSystem first
  console.log("\nDeploying ReputationSystem...");
  const reputationSystem = await ReputationSystem.deploy();
  await reputationSystem.waitForDeployment();
  console.log("ReputationSystem deployed to:", await reputationSystem.getAddress());

  // Deploy EscrowContract with fee recipient (using deployer for now)
  console.log("\nDeploying EscrowContract...");
  const escrowContract = await EscrowContract.deploy(deployer.address);
  await escrowContract.waitForDeployment();
  console.log("EscrowContract deployed to:", await escrowContract.getAddress());

  // Set the escrow contract in reputation system
  console.log("\nSetting escrow contract in reputation system...");
  await reputationSystem.setEscrowContract(await escrowContract.getAddress());
  console.log("Escrow contract set in reputation system");

  // Set platform fee (2.5%)
  console.log("\nSetting platform fee to 2.5%...");
  await escrowContract.setPlatformFee(250);
  console.log("Platform fee set to 2.5%");

  // Set dispute period to 7 days
  console.log("\nSetting dispute period to 7 days...");
  await escrowContract.setDisputePeriod(7 * 24 * 60 * 60);
  console.log("Dispute period set to 7 days");

  console.log("\n=== Deployment Summary ===");
  console.log("ReputationSystem:", await reputationSystem.getAddress());
  console.log("EscrowContract:", await escrowContract.getAddress());
  console.log("Fee Recipient:", deployer.address);
  console.log("Platform Fee: 2.5%");
  console.log("Dispute Period: 7 days");

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    reputationSystem: await reputationSystem.getAddress(),
    escrowContract: await escrowContract.getAddress(),
    feeRecipient: deployer.address,
    deployer: deployer.address,
    timestamp: new Date().toISOString()
  };

  console.log("\nDeployment info saved to deployment.json");
  
  // Write deployment info to file
  fs.writeFileSync(
    'deployment.json', 
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\n✅ Deployment completed successfully!");
  console.log("\nNext steps:");
  console.log("1. Update frontend with contract addresses");
  console.log("2. Update backend with contract addresses");
  console.log("3. Test the contracts on testnet");
  console.log("4. Verify contracts on Etherscan (optional)");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

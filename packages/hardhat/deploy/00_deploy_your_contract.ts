import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";
import { Contract } from "ethers";

/**
 * Deploys all contracts in the correct order with proper dependencies
 *
 * @param hre HardhatRuntimeEnvironment object.
 */
const deployAllContracts: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  /*
    On localhost, the deployer account is the one that comes with Hardhat, which is already funded.

    When deploying to live networks (e.g `yarn deploy --network sepolia`), the deployer account
    should have sufficient balance to pay for the gas fees for contract creation.

    You can generate a random account with `yarn generate` or `yarn account:import` to import your
    existing PK which will fill DEPLOYER_PRIVATE_KEY_ENCRYPTED in the .env file (then used on hardhat.config.ts)
    You can run the `yarn account` command to check your balance in every network.
  */
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  console.log("🚀 Starting deployment of all contracts...");

  // 1. Deploy TestNFT (no dependencies)
  console.log("📦 Deploying TestNFT...");
  await deploy("TestNFT", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true,
  });
  const testNFT = await hre.ethers.getContract<Contract>("TestNFT", deployer);
  console.log("✅ TestNFT deployed at:", await testNFT.getAddress());

  // 2. Deploy VRFLottery (no dependencies)
  console.log("📦 Deploying VRFLottery...");
  await deploy("VRFLottery", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true,
  });
  const vrfLottery = await hre.ethers.getContract<Contract>("VRFLottery", deployer);
  console.log("✅ VRFLottery deployed at:", await vrfLottery.getAddress());

  // 3. Deploy VaultAuction (no dependencies)
  console.log("📦 Deploying VaultAuction...");
  await deploy("VaultAuction", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true,
  });
  const vaultAuction = await hre.ethers.getContract<Contract>("VaultAuction", deployer);
  console.log("✅ VaultAuction deployed at:", await vaultAuction.getAddress());

  // 4. Deploy NFTVault (no dependencies)
  console.log("📦 Deploying NFTVault...");
  await deploy("NFTVault", {
    from: deployer,
    args: [],
    log: true,
    autoMine: true,
  });
  const nftVault = await hre.ethers.getContract<Contract>("NFTVault", deployer);
  console.log("✅ NFTVault deployed at:", await nftVault.getAddress());

  // 5. Deploy NFTVaultFactory (depends on VaultAuction and VRFLottery)
  console.log("📦 Deploying NFTVaultFactory...");
  await deploy("NFTVaultFactory", {
    from: deployer,
    args: [await vaultAuction.getAddress(), await vrfLottery.getAddress()],
    log: true,
    autoMine: true,
  });
  const nftVaultFactory = await hre.ethers.getContract<Contract>("NFTVaultFactory", deployer);
  console.log("✅ NFTVaultFactory deployed at:", await nftVaultFactory.getAddress());

  // Setup authorizations and configurations
  console.log("⚙️ Setting up contract authorizations...");
  
  // Authorize VaultAuction in VRFLottery
  console.log("� Authorizing VaultAuction in VRFLottery...");
  await vrfLottery.authorizeContract(await vaultAuction.getAddress());
  
  // Authorize YourContract in VRFLottery
  console.log("🔐 Authorizing NFTVaultFactory in VRFLottery...");
  await vrfLottery.authorizeContract(await nftVaultFactory.getAddress());

  console.log("🎉 All contracts deployed successfully!");
  console.log("📋 Contract Addresses:");
  console.log("├── TestNFT:", await testNFT.getAddress());
  console.log("├── VRFLottery:", await vrfLottery.getAddress());
  console.log("├── VaultAuction:", await vaultAuction.getAddress());
  console.log("├── NFTVault:", await nftVault.getAddress());
  console.log("└── NFTVaultFactory:", await nftVaultFactory.getAddress());
};

export default deployAllContracts;

// Tags are useful if you have multiple deploy files and only want to run one of them.
// e.g. yarn deploy --tags AllContracts
deployAllContracts.tags = ["AllContracts", "TestNFT", "VRFLottery", "VaultAuction", "NFTVault", "NFTVaultFactory"];

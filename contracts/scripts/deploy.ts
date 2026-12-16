import { ethers, network } from "hardhat";
import fs from "node:fs";
import path from "node:path";

async function main() {
  const [deployer] = await ethers.getSigners();
  const chainId = (await ethers.provider.getNetwork()).chainId;

  console.log(`Deploying to ${network.name} (chain ${chainId}) from ${deployer.address}`);

  // BSC testnet's minimum gas price is 0.1 gwei. Hardhat's automatic fee
  // suggestion can overshoot on testnet, so pin it explicitly when targeting 97.
  const txOverrides = Number(chainId) === 97 ? { gasPrice: 100_000_000n } : {};

  const token = await ethers.deployContract("MockBEP20", [deployer.address], txOverrides);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  const tokenTx = token.deploymentTransaction()?.hash ?? null;
  console.log(`MockBEP20 deployed: ${tokenAddress}`);

  const vault = await ethers.deployContract("QuietTreasuryVault", [deployer.address], txOverrides);
  await vault.waitForDeployment();
  const vaultAddress = await vault.getAddress();
  const vaultTx = vault.deploymentTransaction()?.hash ?? null;
  console.log(`QuietTreasuryVault deployed: ${vaultAddress}`);

  // Fund the demo vault with 100,000 qUSD for judge payouts.
  const fundAmount = 100_000n * 10n ** 18n;
  const fundTx = await token.ownerMint(vaultAddress, fundAmount, txOverrides);
  await fundTx.wait();
  console.log(`Vault funded with 100,000 qUSD: ${fundTx.hash}`);

  const record = {
    network: network.name,
    chainId: Number(chainId),
    deployer: deployer.address,
    token: {
      name: "MockBEP20 (qUSD)",
      address: tokenAddress,
      deployTx: tokenTx,
    },
    vault: {
      name: "QuietTreasuryVault",
      address: vaultAddress,
      owner: deployer.address,
      deployTx: vaultTx,
      fundingTx: fundTx.hash,
      fundingAmount: fundAmount.toString(),
    },
    deployedAt: new Date().toISOString(),
  };

  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  const isBscTestnet = Number(chainId) === 97;
  const recordName = isBscTestnet ? "bsc-testnet.json" : `${network.name}.json`;
  fs.writeFileSync(path.join(outDir, recordName), JSON.stringify(record, null, 2));

  console.log("\nREADME §5.2 rows:\n");
  console.log(`| \`MockBEP20\` (\`qUSD\`) | \`${tokenAddress}\` | \`NEXT_PUBLIC_TOKEN_ADDRESS\` | deployed tx \`${tokenTx}\` |`);
  console.log(`| \`QuietTreasuryVault\` | \`${vaultAddress}\` | \`NEXT_PUBLIC_VAULT_ADDRESS\` | deployed tx \`${vaultTx}\` |`);
  console.log("\nAdd to app/.env.local:");
  console.log(`NEXT_PUBLIC_TOKEN_ADDRESS=${tokenAddress}`);
  console.log(`NEXT_PUBLIC_VAULT_ADDRESS=${vaultAddress}`);
  if (isBscTestnet) {
    console.log("\nVerify:");
    console.log(`npx hardhat verify --network ${network.name} ${tokenAddress} ${deployer.address}`);
    console.log(`npx hardhat verify --network ${network.name} ${vaultAddress} ${deployer.address}`);
  }
  console.log(`\nRecord written to contracts/deployments/${recordName}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

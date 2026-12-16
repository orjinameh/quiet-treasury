import { ethers } from "hardhat";

/**
 * Usage:
 * TOKEN_ADDRESS=0x... VAULT_ADDRESS=0x... FUND_AMOUNT=100000 \
 *   npx hardhat run scripts/fundVault.ts --network bscTestnet
 */
async function main() {
  const tokenAddress = process.env.TOKEN_ADDRESS;
  const vaultAddress = process.env.VAULT_ADDRESS;
  const amountHuman = process.env.FUND_AMOUNT || "100000";
  if (!tokenAddress || !vaultAddress) {
    throw new Error("Set TOKEN_ADDRESS and VAULT_ADDRESS env vars");
  }
  const [owner] = await ethers.getSigners();
  const token = await ethers.getContractAt("MockBEP20", tokenAddress, owner);
  const amount = ethers.parseUnits(amountHuman, 18);
  const tx = await token.ownerMint(vaultAddress, amount);
  await tx.wait();
  console.log(`Minted ${amountHuman} qUSD to vault ${vaultAddress}: ${tx.hash}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

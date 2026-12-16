import { expect } from "chai";
import { ethers } from "hardhat";

describe("QuietTreasuryVault", function () {
  const DIGEST = ethers.keccak256(ethers.toUtf8Bytes("route-transcript-1"));
  const DIGEST_2 = ethers.keccak256(ethers.toUtf8Bytes("route-transcript-2"));

  async function deploy() {
    const [owner, alice, bob] = await ethers.getSigners();
    const token = await ethers.deployContract("MockBEP20", [owner.address]);
    await token.waitForDeployment();
    const vault = await ethers.deployContract("QuietTreasuryVault", [owner.address]);
    await vault.waitForDeployment();
    await token.ownerMint(await vault.getAddress(), 10_000n * 10n ** 18n);
    return { token, vault, owner, alice, bob };
  }

  it("transfers tokens, emits PayoutExecuted with digest, and consumes digest", async function () {
    const { token, vault, owner, alice } = await deploy();
    const amount = 250n * 10n ** 18n;
    await expect(vault.connect(owner).executePayout(await token.getAddress(), alice.address, amount, DIGEST))
      .to.emit(vault, "PayoutExecuted")
      .withArgs(1n, await token.getAddress(), alice.address, amount, DIGEST);
    expect(await token.balanceOf(alice.address)).to.equal(amount);
    expect(await vault.usedRouteDigests(DIGEST)).to.equal(true);
    expect(await vault.payoutCount()).to.equal(1n);
  });

  it("refuses zero digest", async function () {
    const { token, vault, alice } = await deploy();
    await expect(
      vault.executePayout(await token.getAddress(), alice.address, 1n, ethers.ZeroHash),
    ).to.be.revertedWithCustomError(vault, "ZeroRouteDigest");
  });

  it("refuses reused digest with no state change or transfer", async function () {
    const { token, vault, alice } = await deploy();
    const amount = 10n * 10n ** 18n;
    await vault.executePayout(await token.getAddress(), alice.address, amount, DIGEST);
    const balBefore = await token.balanceOf(alice.address);
    await expect(
      vault.executePayout(await token.getAddress(), alice.address, amount, DIGEST),
    )
      .to.be.revertedWithCustomError(vault, "RouteDigestAlreadyUsed")
      .withArgs(DIGEST);
    expect(await token.balanceOf(alice.address)).to.equal(balBefore);
    expect(await vault.payoutCount()).to.equal(1n);
  });

  it("allows a fresh digest and increments payoutId", async function () {
    const { token, vault, alice } = await deploy();
    await vault.executePayout(await token.getAddress(), alice.address, 1n, DIGEST);
    await expect(vault.executePayout(await token.getAddress(), alice.address, 2n, DIGEST_2))
      .to.emit(vault, "PayoutExecuted")
      .withArgs(2n, await token.getAddress(), alice.address, 2n, DIGEST_2);
  });

  it("refuses non-owner, zero recipient, zero amount, insufficient balance", async function () {
    const { token, vault, alice, bob } = await deploy();
    const tokenAddress = await token.getAddress();
    await expect(
      vault.connect(alice).executePayout(tokenAddress, bob.address, 1n, DIGEST),
    ).to.be.revertedWithCustomError(vault, "OwnableUnauthorizedAccount");
    await expect(
      vault.executePayout(tokenAddress, ethers.ZeroAddress, 1n, DIGEST),
    ).to.be.revertedWithCustomError(vault, "ZeroRecipient");
    await expect(
      vault.executePayout(tokenAddress, bob.address, 0n, DIGEST),
    ).to.be.revertedWithCustomError(vault, "ZeroAmount");
    await expect(
      vault.executePayout(tokenAddress, bob.address, 100_000n * 10n ** 18n, DIGEST),
    ).to.be.revertedWithCustomError(vault, "InsufficientTokenBalance");
  });

  it("ownerWithdraw is owner-only and validates inputs", async function () {
    const { token, vault, owner, alice } = await deploy();
    const tokenAddress = await token.getAddress();
    await expect(
      vault.connect(alice).ownerWithdraw(tokenAddress, alice.address, 1n),
    ).to.be.revertedWithCustomError(vault, "OwnableUnauthorizedAccount");
    await expect(
      vault.connect(owner).ownerWithdraw(tokenAddress, ethers.ZeroAddress, 1n),
    ).to.be.revertedWithCustomError(vault, "ZeroRecipient");
    await vault.connect(owner).ownerWithdraw(tokenAddress, alice.address, 5n);
    expect(await token.balanceOf(alice.address)).to.equal(5n);
  });
});

import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-toolbox/network-helpers";

describe("MockBEP20", function () {
  async function deploy() {
    const [owner, alice] = await ethers.getSigners();
    const token = await ethers.deployContract("MockBEP20", [owner.address]);
    await token.waitForDeployment();
    return { token, owner, alice };
  }

  it("exposes qUSD metadata and 18 decimals", async function () {
    const { token } = await deploy();
    expect(await token.name()).to.equal("Quiet Test USD");
    expect(await token.symbol()).to.equal("qUSD");
    expect(await token.decimals()).to.equal(18n);
  });

  it("faucet mints 1,000 qUSD and enforces 24h cooldown", async function () {
    const { token, alice } = await deploy();
    await expect(token.connect(alice).faucet())
      .to.emit(token, "Transfer")
      .withArgs(ethers.ZeroAddress, alice.address, 1_000n * 10n ** 18n);
    expect(await token.balanceOf(alice.address)).to.equal(1_000n * 10n ** 18n);

    await expect(token.connect(alice).faucet()).to.be.revertedWithCustomError(token, "FaucetCooldown");
    await time.increase(24 * 60 * 60 + 1);
    await token.connect(alice).faucet();
    expect(await token.balanceOf(alice.address)).to.equal(2_000n * 10n ** 18n);
  });

  it("ownerMint is owner-only", async function () {
    const { token, owner, alice } = await deploy();
    await expect(token.connect(alice).ownerMint(alice.address, 1n)).to.be.revertedWithCustomError(
      token,
      "OwnableUnauthorizedAccount",
    );
    await token.connect(owner).ownerMint(alice.address, 5n);
    expect(await token.balanceOf(alice.address)).to.equal(5n);
  });
});

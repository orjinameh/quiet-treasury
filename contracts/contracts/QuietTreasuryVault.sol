// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/// @title QuietTreasuryVault
/// @notice Demo treasury vault that executes route-attested BEP-20 payouts.
///         The routeDigest is a client-signed commitment to a routing transcript;
///         the contract enforces non-zero, one-time use and emits it on-chain.
contract QuietTreasuryVault is Ownable {
    using SafeERC20 for IERC20;

    mapping(bytes32 => bool) public usedRouteDigests;
    uint256 public payoutCount;

    event PayoutExecuted(
        uint256 indexed payoutId,
        address indexed token,
        address indexed recipient,
        uint256 amount,
        bytes32 routeDigest
    );

    error ZeroRouteDigest();
    error RouteDigestAlreadyUsed(bytes32 routeDigest);
    error ZeroRecipient();
    error ZeroAmount();
    error InsufficientTokenBalance(address token, uint256 balance, uint256 required);

    constructor(address initialOwner) Ownable(initialOwner) {}

    function executePayout(
        address token,
        address recipient,
        uint256 amount,
        bytes32 routeDigest
    ) external onlyOwner returns (uint256 payoutId) {
        if (routeDigest == bytes32(0)) revert ZeroRouteDigest();
        if (usedRouteDigests[routeDigest]) revert RouteDigestAlreadyUsed(routeDigest);
        if (recipient == address(0)) revert ZeroRecipient();
        if (amount == 0) revert ZeroAmount();

        uint256 balance = IERC20(token).balanceOf(address(this));
        if (balance < amount) revert InsufficientTokenBalance(token, balance, amount);

        usedRouteDigests[routeDigest] = true;
        payoutCount += 1;
        payoutId = payoutCount;

        IERC20(token).safeTransfer(recipient, amount);
        emit PayoutExecuted(payoutId, token, recipient, amount, routeDigest);
    }

    function ownerWithdraw(address token, address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert ZeroRecipient();
        if (amount == 0) revert ZeroAmount();
        IERC20(token).safeTransfer(to, amount);
    }
}

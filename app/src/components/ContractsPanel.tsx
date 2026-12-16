"use client";

import { ExternalLink, FileCode2 } from "lucide-react";
import { CopyButton } from "./CopyButton";
import { EXPLORER_URL, VERIFIED_TESTNET_CONTRACTS } from "@/lib/config";
import { shortAddress } from "@/lib/canonical";

function isAddressLike(value: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

function ContractRow({
  name,
  role,
  address,
  placeholder,
}: {
  name: string;
  role: string;
  address: string;
  placeholder: string;
}) {
  const live = isAddressLike(address);
  return (
    <div className="contract-row">
      <div className="contract-info">
        <div className="contract-name-row">
          <FileCode2 size={14} aria-hidden="true" />
          <span className="contract-name">{name}</span>
          <span className="contract-role">{role}</span>
        </div>
        {live ? (
          <a
            className="mono contract-address"
            href={`${EXPLORER_URL}/address/${address}`}
            target="_blank"
            rel="noreferrer"
          >
            {address}
            <ExternalLink size={12} aria-hidden="true" />
          </a>
        ) : (
          <span className="contract-placeholder">{placeholder}</span>
        )}
      </div>
      {live ? <CopyButton value={address} label={`Copy ${name} address`} compact /> : null}
    </div>
  );
}

export function ContractsPanel({
  configured,
  tokenAddress,
  vaultAddress,
}: {
  configured: boolean;
  tokenAddress: string;
  vaultAddress: string;
}) {
  return (
    <section className="card" aria-labelledby="contracts-heading">
      <div className="card-head">
        <div>
          <h2 id="contracts-heading" className="card-title">
            Contracts
          </h2>
          <p className="card-subtitle">BNB Smart Chain testnet · chain ID 97</p>
        </div>
        <span className={`pill ${configured ? "pill-success" : "pill-neutral"}`}>
          {configured ? "Configured" : "Awaiting deploy"}
        </span>
      </div>

      <div className="contract-list">
        <ContractRow
          name="QuietTreasuryVault"
          role="Route-attested payout vault"
          address={vaultAddress}
          placeholder="Not configured · set NEXT_PUBLIC_VAULT_ADDRESS after deploy"
        />
        <ContractRow
          name="MockBEP20 (qUSD)"
          role="Faucetable test token · 18 decimals"
          address={tokenAddress}
          placeholder="Not configured · set NEXT_PUBLIC_TOKEN_ADDRESS after deploy"
        />
      </div>

      <details className="details-block">
        <summary className="details-summary">
          Verified testnet infrastructure
          <span className="details-count">{VERIFIED_TESTNET_CONTRACTS.length}</span>
        </summary>
        <p className="details-note">
          Bytecode presence and token metadata checked against public BSC testnet RPC on 2026-12-16.
        </p>
        <div className="contract-list">
          {VERIFIED_TESTNET_CONTRACTS.map((contract) => (
            <ContractRow
              key={contract.address}
              name={contract.name}
              role={contract.role}
              address={contract.address}
              placeholder=""
            />
          ))}
        </div>
      </details>

      <p className="fine-print">
        Need explorer view?{" "}
        <a href={EXPLORER_URL} target="_blank" rel="noreferrer" className="text-link">
          {shortAddress(EXPLORER_URL.replace("https://", ""), 24, 4)}
          <ExternalLink size={11} aria-hidden="true" />
        </a>
      </p>
    </section>
  );
}

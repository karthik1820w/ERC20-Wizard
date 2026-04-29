import { ContractFactory, parseUnits, type TransactionReceipt } from "ethers";
import artifact from "./wizard-token-artifact.json";
import { getChain } from "./chains";
import { switchInjectedChain, type WalletConnection } from "./web3";
import type { DeployConfig } from "./types";

export type DeployResult = {
  address: string;
  txHash: string;
  blockNumber: number;
  explorerTxUrl: string;
  explorerAddressUrl: string;
};

export type DeployBlocker = {
  ok: false;
  reason: string;
};

export function checkBrowserDeployable(config: DeployConfig): { ok: true } | DeployBlocker {
  if (config.token.pausable) {
    return {
      ok: false,
      reason:
        "Pausable is enabled — the in-browser deploy uses a fixed feature set (mintable + burnable + permit). Use the exported Foundry / Hardhat script for pausable.",
    };
  }
  if (config.token.decimals !== 18) {
    return {
      ok: false,
      reason: `Custom decimals (${config.token.decimals}) — the in-browser deploy uses 18. Use the exported script for non-18 decimals.`,
    };
  }
  if (config.vesting.enabled) {
    return {
      ok: false,
      reason:
        "Vesting wallets require a multi-tx deploy (token + one wallet per beneficiary + funding transfers). Use the exported script for vesting.",
    };
  }
  return { ok: true };
}

export async function deployTokenFromBrowser(
  config: DeployConfig,
  wallet: WalletConnection,
): Promise<DeployResult> {
  const chain = getChain(config.chainId);
  if (!chain) throw new Error(`Unknown chain ${config.chainId}`);

  // For injected wallets, ask MetaMask to switch to the target chain
  // before broadcasting. RPC-key wallets are already pinned to a chain.
  if (wallet.kind === "injected" && wallet.chainId !== chain.id) {
    await switchInjectedChain(chain);
  }

  const owner = config.token.owner?.trim() || wallet.address;
  const supplyWhole = config.token.initialSupply.replace(/[, _]/g, "");
  if (!/^\d+$/.test(supplyWhole)) {
    throw new Error(`Initial supply must be a whole number, got "${config.token.initialSupply}"`);
  }
  // Constructor takes the WHOLE-token amount (not 1e18-scaled) — the contract
  // multiplies by 10**decimals() internally. Validate it fits.
  let supplyBig: bigint;
  try {
    supplyBig = BigInt(supplyWhole);
  } catch {
    throw new Error(`Initial supply is not a valid integer: "${config.token.initialSupply}"`);
  }
  // Sanity-check the resulting on-chain amount fits in uint256.
  parseUnits(supplyWhole, 18); // throws if it would overflow

  const factory = new ContractFactory(artifact.abi, artifact.bytecode, wallet.signer);
  const contract = await factory.deploy(
    config.token.name,
    config.token.symbol,
    supplyBig,
    owner,
  );

  const tx = contract.deploymentTransaction();
  if (!tx) throw new Error("Deployment transaction was not created by the wallet.");

  const receipt: TransactionReceipt | null = await tx.wait();
  if (!receipt) throw new Error("Deployment transaction was dropped by the network.");

  const address = await contract.getAddress();
  const explorerBase = chain.explorer.replace(/\/$/, "");
  return {
    address,
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    explorerTxUrl: `${explorerBase}/tx/${receipt.hash}`,
    explorerAddressUrl: `${explorerBase}/address/${address}`,
  };
}

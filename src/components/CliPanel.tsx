import { Terminal, Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { copyToClipboard } from "@/lib/utils";

const SCRIPT = `#!/usr/bin/env node
// erc20-wizard CLI — headless deploy from a saved schema
// Usage:
//   erc20-wizard deploy --config token.config.yaml \\
//     --rpc https://sepolia.infura.io/v3/$KEY \\
//     --private-key $DEPLOYER_KEY
//
// Pipes through ethers.js + the same exporters used by the UI.

import { readFileSync } from "node:fs";
import { parse as parseYaml } from "yaml";
import { JsonRpcProvider, Wallet, ContractFactory } from "ethers";
import { compileFoundry } from "./compile.js";

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cfg = args.config.endsWith(".yaml")
    ? parseYaml(readFileSync(args.config, "utf8"))
    : JSON.parse(readFileSync(args.config, "utf8"));

  const provider = new JsonRpcProvider(args.rpc, cfg.chainId);
  const wallet = new Wallet(args.privateKey, provider);
  const { abi, bytecode } = await compileFoundry(cfg);

  const factory = new ContractFactory(abi, bytecode, wallet);
  const tx = await factory.getDeployTransaction(wallet.address);
  const gas = await provider.estimateGas({ ...tx, from: wallet.address });
  console.log(JSON.stringify({ event: "dryRun", gas: gas.toString() }));

  if (args.dryRun) return;
  const contract = await factory.deploy(wallet.address);
  const receipt = await contract.deploymentTransaction()?.wait();
  console.log(JSON.stringify({
    event: "deployed",
    address: await contract.getAddress(),
    txHash: receipt?.hash,
    blockNumber: receipt?.blockNumber,
  }));
}

main().catch((e) => { console.error(JSON.stringify({ event: "error", message: e.message })); process.exit(1); });
`;

export function CliPanel() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    if (await copyToClipboard(SCRIPT)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/15 text-primary">
            <Terminal className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">CLI parity (headless mode)</h3>
            <p className="text-xs text-muted-foreground">
              Same schema. Same exporters. Run from CI/CD or a server, no UI required.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={copy}
          className="gap-1.5"
          data-testid="button-copy-cli-script"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy script"}
        </Button>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-sidebar-border/60 bg-sidebar text-sidebar-foreground">
        <div className="border-b border-sidebar-border/60 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-sidebar-foreground/70">
          erc20-wizard.cli.mjs
        </div>
        <pre className="overflow-auto p-4 font-mono text-xs leading-relaxed" style={{ maxHeight: 360 }}>
          <code>{SCRIPT}</code>
        </pre>
      </div>

      <div className="mt-3 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
        <div className="rounded-md border border-border/60 bg-secondary/40 p-3">
          <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            CI Pipeline
          </div>
          <div className="mt-1 font-mono text-foreground">
            erc20-wizard deploy --config ./token.yaml --dry-run
          </div>
        </div>
        <div className="rounded-md border border-border/60 bg-secondary/40 p-3">
          <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Promote to staging
          </div>
          <div className="mt-1 font-mono text-foreground">
            erc20-wizard deploy --config ./token.yaml --rpc $SEPOLIA_RPC
          </div>
        </div>
        <div className="rounded-md border border-border/60 bg-secondary/40 p-3">
          <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            JSON output
          </div>
          <div className="mt-1 font-mono text-foreground">
            machine-readable {"{ event, address, txHash }"}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";
import { JsonRpcProvider, formatEther } from "ethers";
import {
  ShieldCheck,
  Activity,
  Rocket,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Copy,
  BadgeCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import type { DeployConfig } from "@/lib/types";
import { getChain } from "@/lib/chains";
import { estimateDeployment } from "@/lib/contracts";
import { type WalletConnection } from "@/lib/web3";
import { copyToClipboard } from "@/lib/utils";
import { exportVerifyCommands } from "@/lib/exporters";

type Props = {
  config: DeployConfig;
  wallet: WalletConnection | null;
};

type DryRun = {
  status: "idle" | "running" | "ok" | "error";
  gas?: number;
  gasPriceGwei?: string;
  feeEth?: string;
  blockNumber?: number;
  signerBalance?: string;
  error?: string;
  warnings?: string[];
};

export function Step6Deploy({ config, wallet }: Props) {
  const { toast } = useToast();
  const chain = getChain(config.chainId);
  const est = useMemo(() => estimateDeployment(config.token, config.vesting), [config]);
  const [dry, setDry] = useState<DryRun>({ status: "idle" });

  async function runDryRun() {
    if (!chain) return;
    setDry({ status: "running" });
    try {
      const provider = new JsonRpcProvider(config.rpcUrl, chain.id);
      const [feeData, blockNumber, signerBalance] = await Promise.all([
        provider.getFeeData(),
        provider.getBlockNumber(),
        wallet ? provider.getBalance(wallet.address) : Promise.resolve(null),
      ]);

      const gas = est.estGas;
      const gasPrice = feeData.maxFeePerGas ?? feeData.gasPrice ?? 0n;
      const fee = (gasPrice as bigint) * BigInt(gas);
      const warnings: string[] = [];
      if (!chain.testnet) warnings.push("MAINNET — confirm contract review and audit before deploying.");
      if (wallet && (signerBalance ?? 0n) < fee)
        warnings.push("Signer balance may be insufficient to cover the estimated deploy fee.");
      if (!wallet) warnings.push("No signer connected — connect a wallet to broadcast.");

      setDry({
        status: "ok",
        gas,
        gasPriceGwei: (Number(gasPrice) / 1e9).toFixed(2),
        feeEth: formatEther(fee),
        blockNumber,
        signerBalance: signerBalance != null ? formatEther(signerBalance) : undefined,
        warnings,
      });
      toast({ title: "Dry-run complete", description: `Block ${blockNumber}` });
    } catch (e: unknown) {
      const msg = (e as Error).message;
      setDry({ status: "error", error: msg });
      toast({ title: "Dry-run failed", description: msg, variant: "destructive" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Target chain"
          value={chain?.name ?? "—"}
          sub={chain ? `chainId ${chain.id} · ${chain.currency}` : ""}
          tone={chain?.testnet ? "ok" : "warn"}
          testId="stat-chain"
        />
        <Stat
          label="Signer"
          value={wallet ? `${wallet.address.slice(0, 8)}…` : "Not connected"}
          sub={wallet ? `via ${wallet.kind}` : "Connect on Step 4"}
          tone={wallet ? "ok" : "muted"}
          testId="stat-signer"
        />
        <Stat
          label="Est. bytecode"
          value={`${est.estBytecodeKb} KB`}
          sub={`${est.sourceLines} source lines`}
          tone="muted"
          testId="stat-bytecode"
        />
        <Stat
          label="Est. deploy gas"
          value={est.estGas.toLocaleString()}
          sub={dry.gasPriceGwei ? `@ ${dry.gasPriceGwei} gwei` : "Run dry-run for live price"}
          tone={dry.status === "ok" ? "ok" : "muted"}
          testId="stat-gas"
        />
      </div>

      <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <div>
              <h3 className="text-sm font-semibold">Dry-run</h3>
              <p className="text-xs text-muted-foreground">
                Hits the configured RPC, estimates gas, and validates the signer balance — no
                transaction is sent.
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={runDryRun}
            disabled={dry.status === "running"}
            className="gap-1.5"
            data-testid="button-dry-run"
          >
            {dry.status === "running" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Activity className="h-4 w-4" />
            )}
            Run dry-run
          </Button>
        </div>

        {dry.status === "ok" && (
          <div className="mt-4 grid gap-3 rounded-lg border border-border/60 bg-secondary/40 p-3 text-xs sm:grid-cols-3">
            <KV k="Block height" v={String(dry.blockNumber)} />
            <KV k="Gas price" v={`${dry.gasPriceGwei} gwei`} />
            <KV k="Estimated fee" v={`${Number(dry.feeEth).toFixed(6)} ${chain?.currency ?? "ETH"}`} />
            {dry.signerBalance && (
              <KV k="Signer balance" v={`${Number(dry.signerBalance).toFixed(4)} ${chain?.currency}`} />
            )}
          </div>
        )}
        {dry.status === "error" && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="font-mono">{dry.error}</span>
          </div>
        )}
        {dry.warnings && dry.warnings.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-amber-500">
            {dry.warnings.map((w, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {w}
              </li>
            ))}
          </ul>
        )}
      </div>

      <DeployPanel config={config} wallet={wallet} />

      <VerifyPanel config={config} />

      <SecurityPanel config={config} />
    </div>
  );
}

function VerifyPanel({ config }: { config: DeployConfig }) {
  const { toast } = useToast();
  const chain = getChain(config.chainId);
  const entries = useMemo(() => exportVerifyCommands(config), [config]);
  const apiEnv = chain?.verifyApiEnv ?? "ETHERSCAN_API_KEY";

  async function copy(cmd: string, label: string) {
    if (await copyToClipboard(cmd)) {
      toast({ title: `${label} copied` });
    }
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <BadgeCheck className="h-4 w-4 text-primary" />
          <div>
            <h3 className="text-sm font-semibold">Source verification</h3>
            <p className="text-xs text-muted-foreground">
              After broadcast, paste the deployed addresses into these commands to verify the
              source on{" "}
              <a
                href={chain?.explorer ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {chain?.explorer.replace("https://", "") ?? "the explorer"}
              </a>
              . Constructor args are already ABI-encoded.
            </p>
          </div>
        </div>
        <Badge variant="outline" className="border-primary/40 font-mono text-[10px] text-primary">
          ${apiEnv}
        </Badge>
      </div>

      <div className="mt-4 space-y-3">
        {entries.map((v, i) => (
          <div
            key={i}
            className="space-y-2 rounded-lg border border-border/60 bg-secondary/30 p-3"
            data-testid={`verify-entry-${i}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span>{v.label}</span>
                  <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {v.signature}
                  </code>
                </div>
                <code className="mt-0.5 block break-all font-mono text-[11px] text-muted-foreground">
                  args: ({v.args.join(", ")})
                </code>
              </div>
            </div>

            <DeployCmd
              label="Foundry"
              cmd={v.foundryCmd}
              onCopy={() => copy(v.foundryCmd, `Foundry ${v.label}`)}
            />
            <DeployCmd
              label="Hardhat"
              cmd={v.hardhatCmd}
              onCopy={() => copy(v.hardhatCmd, `Hardhat ${v.label}`)}
            />
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">
        Etherscan V2 (Q4 2024+) issues one API key that works across all Etherscan-family
        chains — set <code className="font-mono">${apiEnv}</code> once and reuse it.
      </p>
    </div>
  );
}

function DeployPanel({ config, wallet }: { config: DeployConfig; wallet: WalletConnection | null }) {
  const { toast } = useToast();
  const chain = getChain(config.chainId);
  const safe = config.token.name.replace(/[^a-zA-Z0-9]/g, "") || "Token";

  const foundryCmd = `PRIVATE_KEY=$KEY forge script script/Deploy${safe}.s.sol --rpc-url ${config.rpcUrl} --broadcast`;
  const hardhatCmd = `npx hardhat run scripts/deploy.js --network ${chain?.shortName ?? "sepolia"}`;

  async function copy(cmd: string, label: string) {
    if (await copyToClipboard(cmd)) {
      toast({ title: `${label} command copied` });
    }
  }

  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Rocket className="h-4 w-4 text-primary" />
          <div>
            <h3 className="text-sm font-semibold">Deploy</h3>
            <p className="text-xs text-muted-foreground">
              Use the exported scripts to compile with a verified solc and broadcast — the
              recommended path for production. The wizard generates the exact command for your
              configuration.
            </p>
          </div>
        </div>
        {wallet && (
          <Badge variant="outline" className="border-primary/40 text-primary">
            <CheckCircle2 className="mr-1 h-3 w-3" /> signer ready
          </Badge>
        )}
      </div>

      <div className="mt-4 space-y-3">
        <DeployCmd label="Foundry" cmd={foundryCmd} onCopy={() => copy(foundryCmd, "Foundry")} />
        <DeployCmd label="Hardhat" cmd={hardhatCmd} onCopy={() => copy(hardhatCmd, "Hardhat")} />
      </div>

      {chain && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          After broadcast, verify on{" "}
          <a
            href={chain.explorer}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline"
            data-testid="link-explorer"
          >
            {chain.explorer.replace("https://", "")} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}

function DeployCmd({ label, cmd, onCopy }: { label: string; cmd: string; onCopy: () => void }) {
  return (
    <div className="rounded-lg border border-border/60 bg-sidebar p-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-wider text-sidebar-foreground/70">
          {label}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={onCopy}
          className="h-7 gap-1 text-xs text-sidebar-foreground/80 hover:text-sidebar-foreground"
          data-testid={`button-copy-cmd-${label.toLowerCase()}`}
        >
          <Copy className="h-3.5 w-3.5" /> Copy
        </Button>
      </div>
      <code className="block break-all font-mono text-xs text-sidebar-foreground">{cmd}</code>
    </div>
  );
}

function SecurityPanel({ config }: { config: DeployConfig }) {
  const items = [
    {
      label: "Run Slither static analysis",
      cmd: "slither .",
      href: "https://github.com/crytic/slither",
    },
    {
      label: "Set up monitoring on OpenZeppelin Defender",
      cmd: "Add Sentinels for Transfer + ownership events",
      href: "https://defender.openzeppelin.com",
    },
    {
      label: "Index events with The Graph",
      cmd: `subgraph entities: Transfer, ${
        config.vesting.enabled ? "ERC20Released, " : ""
      }OwnershipTransferred`,
      href: "https://thegraph.com",
    },
    {
      label: "Transfer ownership to a multisig (Safe)",
      cmd: `token.transferOwnership(<safe-address>)`,
      href: "https://safe.global",
    },
  ];
  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-primary" />
        <div>
          <h3 className="text-sm font-semibold">Post-deploy checklist</h3>
          <p className="text-xs text-muted-foreground">
            Make this contract observable, monitored, and verifiable.
          </p>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((it, i) => (
          <li
            key={i}
            className="flex items-start justify-between gap-3 rounded-md border border-border/60 bg-secondary/30 p-3"
            data-testid={`security-item-${i}`}
          >
            <div className="min-w-0">
              <div className="text-sm font-medium">{it.label}</div>
              <code className="mt-0.5 block break-all font-mono text-xs text-muted-foreground">
                {it.cmd}
              </code>
            </div>
            <a
              href={it.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-card px-2 py-1 text-xs text-primary hover-elevate"
            >
              Open <ExternalLink className="h-3 w-3" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone,
  testId,
}: {
  label: string;
  value: string;
  sub?: string;
  tone: "ok" | "warn" | "muted";
  testId?: string;
}) {
  const tones: Record<typeof tone, string> = {
    ok: "text-primary",
    warn: "text-amber-500",
    muted: "text-foreground",
  };
  return (
    <div
      className="rounded-lg border border-border/60 bg-card p-3 shadow-sm"
      data-testid={testId}
    >
      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className={`mt-1 truncate text-base font-semibold ${tones[tone]}`}>{value}</div>
      {sub && <div className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {k}
      </div>
      <div className="mt-0.5 font-mono text-foreground">{v}</div>
    </div>
  );
}

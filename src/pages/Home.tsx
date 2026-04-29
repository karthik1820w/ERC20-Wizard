import { AppHeader } from "@/components/AppHeader";
import { Wizard } from "@/components/wizard/Wizard";
import { CliPanel } from "@/components/CliPanel";

export default function Home() {
  return (
    <div className="relative min-h-screen w-full bg-background text-foreground">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] grid-bg opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[400px] w-[800px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <AppHeader />

      <main className="mx-auto w-full max-w-7xl px-4 pb-24 pt-10 sm:px-6">
        <section className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-primary">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Contract Layer · Schema-first · No lock-in
          </div>
          <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Deploy production ERC-20 + vesting in{" "}
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              six guided steps
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
            Configure once. Export everywhere — JSON / YAML schema, Foundry script, Hardhat
            deploy, and an ABI reference. Dry-run on testnets, deploy from a wallet, ship to
            CI/CD without touching Solidity.
          </p>
        </section>

        <section className="mt-12">
          <Wizard />
        </section>

        <section id="cli" className="mt-16">
          <CliPanel />
        </section>

        <footer className="mt-16 border-t border-border/60 pt-6 text-center text-xs text-muted-foreground">
          <span className="font-mono">schema v1.0.0</span> · OpenZeppelin Contracts v5 · ethers.js v6 ·
          ERC-20 + Vesting Wizard
        </footer>
      </main>
    </div>
  );
}

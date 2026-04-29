# ERC-20 + Vesting Wizard

A schema-first React + Vite single-page web app that walks users through
deploying an OpenZeppelin-based ERC-20 token (with optional vesting wallets) in
six guided steps. 100% client-side, ethers v6, no backend required.

## Quick start

```bash
pnpm install
pnpm dev
```

Open http://localhost:25185

## Build

```bash
pnpm build
pnpm preview
```

## Project structure

```
src/
  App.tsx                       Theme + router shell
  pages/
    Home.tsx                    Hero + wizard + CLI panel + footer
    not-found.tsx
  components/
    AppHeader.tsx               Top bar (theme toggle, GitHub, docs)
    Stepper.tsx                 6-step navigator
    CodeBlock.tsx               Syntax-blocked viewer with copy/download
    CliPanel.tsx                Headless CLI script preview
    wizard/
      Wizard.tsx                State container + step orchestration
      ImportSchemaDialog.tsx    Paste/upload JSON or YAML to pre-populate
      Step1Token.tsx            Token basics + OZ extension toggles
      Step2Vesting.tsx          VestingWallet schedules
      Step3Chain.tsx            Network selection + RPC override
      Step4Wallet.tsx           Injected wallet OR RPC + private key
      Step5Schema.tsx           JSON / YAML / Solidity / Foundry / Hardhat / README
      Step6Deploy.tsx           Live RPC dry-run + deploy commands + checklist
  lib/
    chains.ts                   Chain registry (8 networks)
    types.ts                    TokenConfig / VestingConfig / DeployConfig
    contracts.ts                Solidity source generator + gas heuristic
    exporters.ts                JSON / YAML / Foundry / Hardhat / README emitters
    web3.ts                     Wallet connection helpers (ethers v6)
    utils.ts                    cn(), copyToClipboard()
```

## Key design decisions

- **Schema-first.** `DeployConfig` is the canonical input. Every other
  artifact (Solidity, Foundry script, Hardhat script, README) is derived from
  it. JSON/YAML can be checked into source control and used by the CLI for
  CI/CD parity.
- **Deploy via exported scripts.** The wizard does not broadcast deployment
  transactions itself — it generates the exact Foundry / Hardhat command for
  the user's configuration and shows live gas estimates from the user's RPC.
  This keeps the user in control of compiler version, optimizer settings, and
  block-explorer verification.
- **Two signer modes.** Step 4 supports either an injected EIP-1193 wallet
  (MetaMask, Rabby, etc.) or RPC + private key for headless / CI use.

## Tech stack

- React 19 + Vite 7
- Tailwind v4 (inline `@theme` config)
- shadcn-style UI (Radix primitives in `src/components/ui/`)
- wouter routing
- ethers v6
- js-yaml
- TanStack Query (provider only)

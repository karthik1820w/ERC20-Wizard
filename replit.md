# ERC-20 + Vesting Wizard

Schema-first React 19 + Vite 7 single-page app that walks users through deploying
an OpenZeppelin ERC-20 (+ optional vesting) in 6 guided steps.

## Stack
- React 19, Vite 7, TypeScript 5.7
- Tailwind v4 (inline `@theme` in `src/index.css`), Radix UI (shadcn-style in
  `src/components/ui/`), `wouter`, `ethers` v6, `js-yaml`
- Path alias `@/*` → `./src/*`
- Workflow: `PORT=5000 BASE_PATH=/ npm run dev`

## Layout
- `src/components/wizard/` — step components, `Wizard.tsx` is the shell
- `src/lib/` — `chains.ts`, `contracts.ts` (Solidity source generator + ABIs),
  `web3.ts`, `exporters.ts`, `types.ts`, `deploy.ts` (in-browser deploy),
  `wizard-token-artifact.json` (precompiled bytecode + ABI, generated)
- `src/components/ui/` — Radix-based primitives (do not edit unless adding new)
- `compiler/WizardToken.sol` — canonical ERC-20 used by the in-browser deploy
- `scripts/compile-wizard-token.mjs` — solc build that produces
  `src/lib/wizard-token-artifact.json` from the canonical contract +
  `@openzeppelin/contracts` (resolved from `node_modules`)

## Step 6 — Deploy
- Simple "Ready to deploy" hero (token / supply / network / vesting summary)
- Big **Deploy to {network}** button broadcasts a real transaction via
  `ContractFactory(abi, bytecode, signer).deploy(name, symbol, supplyWhole, owner)`
- The canonical contract is OZ ERC-20 + Ownable + Mintable + Burnable + Permit
  with decimals=18. If the user has pausable, custom decimals, or vesting
  enabled, the button is gated and the user is told to use the exported scripts
  instead.
- An "Advanced — exported scripts & verification" section is collapsed below
  the deploy hero with Foundry/Hardhat commands, source verification readiness,
  per-contract verify commands, and the post-deploy checklist.

## Persistence
- Wizard state is persisted to `localStorage` under
  `erc20-wizard:state:v1`; restored on load with a toast.
- Verification readiness ack is per-env-var under
  `erc20-wizard:verify-ready:<ENV_NAME>`.

## Scripts
- `npm run dev` — Vite dev server
- `npm run build` — production build to `dist/public/`
- `npm run typecheck` — `tsc --noEmit`
- `npm run compile:contract` — recompile the canonical bytecode from
  `compiler/WizardToken.sol`. Run once after changing the canonical contract,
  the solc version, or the OZ version. Output is committed.

## Notes for future agents
- The browser bundle does **not** ship a Solidity compiler at runtime — only the
  pre-built artifact JSON. To support more feature combinations (e.g.,
  pausable in-browser), add additional canonical contracts under `compiler/`
  and emit one artifact per variant from the compile script.
- Never bundle the user's private key; `connectRpc` in `web3.ts` is local-only.
- The wizard is a standalone project (was originally part of a pnpm workspace
  but has been de-workspaced — all `catalog:` / `workspace:*` deps were
  replaced with concrete versions).

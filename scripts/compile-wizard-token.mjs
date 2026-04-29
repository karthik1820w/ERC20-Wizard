#!/usr/bin/env node
/**
 * Compiles compiler/WizardToken.sol with solc + OpenZeppelin imports
 * resolved from node_modules, and writes the bytecode + ABI to
 * src/lib/wizard-token-artifact.json.
 *
 * Run once whenever the canonical contract or solc/OZ version changes:
 *   npm run compile:contract
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import solc from "solc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");

const sourcePath = path.join(root, "compiler", "WizardToken.sol");
const outPath = path.join(root, "src", "lib", "wizard-token-artifact.json");
const sourceText = fs.readFileSync(sourcePath, "utf-8");

function findImport(importPath) {
  const candidate = path.join(root, "node_modules", importPath);
  if (fs.existsSync(candidate)) {
    return { contents: fs.readFileSync(candidate, "utf-8") };
  }
  return { error: `File not found: ${importPath}` };
}

const input = {
  language: "Solidity",
  sources: {
    "WizardToken.sol": { content: sourceText },
  },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: "paris",
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode.object", "metadata"],
      },
    },
  },
};

const output = JSON.parse(
  solc.compile(JSON.stringify(input), { import: findImport }),
);

if (output.errors) {
  const fatal = output.errors.filter((e) => e.severity === "error");
  for (const e of output.errors) {
    process.stderr.write(`${e.severity}: ${e.formattedMessage}\n`);
  }
  if (fatal.length > 0) {
    process.exit(1);
  }
}

const contract = output.contracts["WizardToken.sol"]["WizardToken"];
if (!contract) {
  console.error("WizardToken contract missing from compilation output");
  process.exit(1);
}

const artifact = {
  contractName: "WizardToken",
  compiler: { name: "solc", version: solc.version() },
  abi: contract.abi,
  bytecode: "0x" + contract.evm.bytecode.object,
  bytecodeSize: contract.evm.bytecode.object.length / 2,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(artifact, null, 2));
console.log(
  `Wrote ${outPath} — ${artifact.bytecodeSize} bytes, solc ${artifact.compiler.version}`,
);

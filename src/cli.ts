#!/usr/bin/env node
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  checkForUpdates,
  errorMessage,
} from "./application/check-for-updates.js";
import { FileReleaseStore } from "./infrastructure/file-release-store.js";
import { JsonFileSource } from "./infrastructure/json-file-source.js";

const example = fileURLToPath(
  new URL("../examples/releases.example.json", import.meta.url),
);
const noUpdates = "Nenhuma novidade de firmware.";

async function run() {
  const { values } = parseArgs({
    options: {
      "source-file": { type: "string" },
      state: { type: "string", default: "state.json" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(
      "Radar de Firmware\nUso: radar-firmware [--source-file ARQUIVO] [--state ARQUIVO]",
    );
    return;
  }
  const file = resolve(values["source-file"] ?? example);
  const state = resolve(values.state);
  if (file === state)
    throw new Error("O arquivo de fonte e o estado devem ser diferentes.");
  const result = await checkForUpdates(
    [new JsonFileSource("exemplo", file)],
    new FileReleaseStore(state),
  );
  for (const { sourceId, message } of result.failures)
    console.error(`Aviso [${sourceId}]: ${message}`);
  if (!result.checked)
    throw new Error("Nenhuma fonte pôde ser verificada; estado preservado.");
  const lines = result.added.map(({ product, version, notes, url }) =>
    [`${product} ${version}`, notes, url].filter(Boolean).join(" | "),
  );
  console.log(lines.join("\n") || noUpdates);
}

await run().catch((error: unknown) => {
  console.error(`Erro: ${errorMessage(error)}`);
  process.exitCode = 1;
});

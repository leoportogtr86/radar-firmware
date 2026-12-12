#!/usr/bin/env node
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  checkForUpdates,
  errorMessage,
} from "./application/check-for-updates.js";
import { formatUpdates } from "./application/update-report.js";
import { FileReleaseStore } from "./infrastructure/file-release-store.js";
import { JsonFileSource } from "./infrastructure/json-file-source.js";

const example = fileURLToPath(
  new URL("../examples/releases.example.json", import.meta.url),
);

async function run() {
  const { values } = parseArgs({
    options: {
      "source-file": { type: "string" },
      state: { type: "string", default: "state.json" },
      markdown: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(
      "Radar de Firmware\nUso: radar-firmware [--source-file ARQUIVO] [--state ARQUIVO] [--markdown]",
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
  console.log(formatUpdates(result.added, values.markdown ?? false));
}

await run().catch((error: unknown) => {
  console.error(`Erro: ${errorMessage(error)}`);
  process.exitCode = 1;
});

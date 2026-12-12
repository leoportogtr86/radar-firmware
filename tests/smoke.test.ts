import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "radar-firmware-"));
});
afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

function run(...args: string[]) {
  return spawnSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "src/cli.ts",
      "--state",
      join(directory, "state.json"),
      ...args,
    ],
    { encoding: "utf8" },
  );
}

it("lista a demo, não repete e após mudança mostra só a versão nova", () => {
  const source = join(directory, "source.json");
  const fixture = readFileSync("examples/releases.example.json", "utf8");
  writeFileSync(source, fixture);
  expect(run("--source-file", source).stdout).toContain("Pedal de Exemplo 1.0");
  expect(run("--source-file", source).stdout).toBe(
    "Nenhuma novidade de firmware.\n",
  );
  writeFileSync(source, fixture.replace('"1.1"', '"1.2"'));
  expect(run("--source-file", source).stdout.trim()).toBe(
    "Pedal de Exemplo 1.2 | Novo banco de presets simulado.",
  );
});

it("não sobrescreve um estado corrompido", () => {
  const state = join(directory, "state.json");
  writeFileSync(state, "{");
  const result = run();
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("JSON inválido");
  expect(readFileSync(state, "utf8")).toBe("{");
});

it("avisa sobre falha de fonte e não apaga o estado anterior", () => {
  expect(run().status).toBe(0);
  const state = join(directory, "state.json");
  const before = readFileSync(state, "utf8");
  const failed = run("--source-file", join(directory, "ausente.json"));
  expect(failed.status).toBe(1);
  expect(failed.stderr).toContain("Aviso [exemplo]");
  expect(readFileSync(state, "utf8")).toBe(before);
});

it("gera Markdown agrupado e sem repetir versões", () => {
  const report = run("--markdown");
  expect(report.status).toBe(0);
  expect(report.stdout).toContain("# Radar de Firmware\n\n## Pedal de Exemplo");
  expect(report.stdout.match(/^## Pedal de Exemplo$/gm)).toHaveLength(1);
  expect(report.stdout).toContain("- **1\\.0**");
  expect(run("--markdown").stdout).toBe("Nenhuma novidade de firmware.\n");
});

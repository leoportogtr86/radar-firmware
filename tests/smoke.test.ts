import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

it("abre a CLI", () => {
  expect(
    execFileSync(process.execPath, ["--import", "tsx", "src/cli.ts"], {
      encoding: "utf8",
    }),
  ).toContain("Radar de Firmware");
});

import { randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { errorMessage } from "../application/check-for-updates.js";
import type { ReleaseStore } from "../application/ports.js";
import type { FirmwareRelease } from "../domain/firmware-release.js";
import { parseReleaseJson } from "./release-json.js";

export class FileReleaseStore implements ReleaseStore {
  constructor(private readonly path: string) {}

  async load(): Promise<FirmwareRelease[]> {
    try {
      return parseReleaseJson(await readFile(this.path, "utf8"));
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT")
        return [];
      throw new Error(
        `Não foi possível ler o estado (${this.path}): ${errorMessage(error)}`,
      );
    }
  }

  async save(releases: readonly FirmwareRelease[]): Promise<void> {
    const temporary = `${this.path}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, JSON.stringify(releases, null, 2) + "\n", {
        flag: "wx",
        mode: 0o600,
      });
      await rename(temporary, this.path);
    } catch (error) {
      await rm(temporary, { force: true }).catch(() => undefined);
      throw new Error(
        `Não foi possível salvar o estado (${this.path}): ${errorMessage(error)}`,
      );
    }
  }
}

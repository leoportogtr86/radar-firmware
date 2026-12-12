import { readFile } from "node:fs/promises";
import type { FirmwareSource } from "../application/ports.js";
import { parseReleaseJson } from "./release-json.js";

export class JsonFileSource implements FirmwareSource {
  constructor(
    readonly id: string,
    private readonly path: string,
  ) {}

  async releases() {
    return parseReleaseJson(await readFile(this.path, "utf8"));
  }
}

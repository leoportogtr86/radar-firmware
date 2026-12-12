import type { FirmwareRelease } from "../domain/firmware-release.js";

export interface FirmwareSource {
  readonly id: string;
  releases(): Promise<readonly FirmwareRelease[]>;
}

export interface ReleaseStore {
  load(): Promise<readonly FirmwareRelease[]>;
  save(releases: readonly FirmwareRelease[]): Promise<void>;
}

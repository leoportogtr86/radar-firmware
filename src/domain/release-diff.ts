import { releaseKey, type FirmwareRelease } from "./firmware-release.js";

export function diffReleases(
  previous: readonly FirmwareRelease[],
  current: readonly FirmwareRelease[],
) {
  const before = new Set(previous.map(releaseKey));
  const now = new Set(current.map(releaseKey));
  return {
    added: current.filter((release) => !before.has(releaseKey(release))),
    removed: previous.filter((release) => !now.has(releaseKey(release))),
    unchanged: current.filter((release) => before.has(releaseKey(release))),
  };
}

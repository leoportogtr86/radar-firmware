import { releaseKey } from "../domain/firmware-release.js";
import { diffReleases } from "../domain/release-diff.js";
import type { FirmwareSource, ReleaseStore } from "./ports.js";

export function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.replace(/[\u0000-\u001F\u007F]/g, " ").trim() || "erro desconhecido"
  );
}

async function checkSource(source: FirmwareSource) {
  try {
    const releases = await source.releases();
    if (releases.some((release) => release.sourceId !== source.id)) {
      throw new Error("A fonte retornou um sourceId incompatível.");
    }
    if (new Set(releases.map(releaseKey)).size !== releases.length) {
      throw new Error("A fonte retornou versões duplicadas.");
    }
    return { ok: true, releases } as const;
  } catch (error) {
    return {
      ok: false,
      sourceId: source.id,
      message: errorMessage(error),
    } as const;
  }
}

export async function checkForUpdates(
  sources: readonly FirmwareSource[],
  store: ReleaseStore,
) {
  if (
    !sources.length ||
    new Set(sources.map(({ id }) => id)).size !== sources.length
  ) {
    throw new Error("Cadastre pelo menos uma fonte, sem repetir IDs.");
  }
  const previous = await store.load();
  const results = await Promise.all(sources.map(checkSource));
  const failures = results.flatMap((result) =>
    result.ok ? [] : [{ sourceId: result.sourceId, message: result.message }],
  );
  const verified = new Set(sources.map(({ id }) => id));
  for (const failure of failures) verified.delete(failure.sourceId);

  const confirmed = results.flatMap((result) =>
    result.ok ? result.releases : [],
  );
  const diff = diffReleases(
    previous.filter(({ sourceId }) => verified.has(sourceId)),
    confirmed,
  );
  if (verified.size) {
    await store.save([
      ...previous.filter(({ sourceId }) => !verified.has(sourceId)),
      ...confirmed,
    ]);
  }
  return { ...diff, failures, checked: verified.size };
}

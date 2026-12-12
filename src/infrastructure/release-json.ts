import {
  releaseKey,
  type FirmwareRelease,
} from "../domain/firmware-release.js";

const singleLine = (value: unknown): value is string =>
  typeof value === "string" &&
  value.trim() === value &&
  value.length > 0 &&
  !/[\u0000-\u001f\u007f]/.test(value);

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function isWebUrl(value: unknown): value is string {
  if (!singleLine(value)) return false;
  try {
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function decodeRelease(value: unknown, index: number): FirmwareRelease {
  if (!value || typeof value !== "object")
    throw new Error(`Entrada ${index + 1} inválida.`);
  const { sourceId, product, version, releasedAt, url, notes } =
    value as Record<string, unknown>;
  if (
    !singleLine(sourceId) ||
    !/^[a-z0-9][a-z0-9-]*$/.test(sourceId) ||
    !singleLine(product) ||
    !singleLine(version) ||
    (releasedAt !== undefined && !isDate(releasedAt)) ||
    (url !== undefined && !isWebUrl(url)) ||
    (notes !== undefined && !singleLine(notes))
  )
    throw new Error(`Entrada ${index + 1} inválida.`);
  return {
    sourceId,
    product,
    version,
    ...(releasedAt !== undefined && { releasedAt }),
    ...(url !== undefined && { url }),
    ...(notes !== undefined && { notes }),
  };
}

export function parseReleaseJson(raw: string): FirmwareRelease[] {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("JSON inválido.");
  }
  if (!Array.isArray(value)) throw new Error("Esperava uma lista de releases.");
  const releases = value.map(decodeRelease);
  if (new Set(releases.map(releaseKey)).size !== releases.length) {
    throw new Error("O JSON contém releases duplicados.");
  }
  return releases;
}

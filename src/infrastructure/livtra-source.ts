import type { FirmwareSource } from "../application/ports.js";
import type { FirmwareRelease } from "../domain/firmware-release.js";

export const livtraMosaicUrl =
  "https://www.livtramusic.com/downloads?device=MOSAIC";
const sourceId = "livtra-mosaic";
const title = "Livtra Mosaic";
const versionPattern = /^Version\s+([\w][\w.+-]*)$/i;
const entities = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["nbsp", " "],
]);

function cleanText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity: string, code: string) => {
      if (!code.startsWith("#"))
        return entities.get(code.toLowerCase()) ?? entity;
      const hex = code[1]?.toLowerCase() === "x";
      const point = Number.parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
      return point > 31 &&
        point <= 0x10ffff &&
        !(point >= 0xd800 && point <= 0xdfff)
        ? String.fromCodePoint(point)
        : " ";
    })
    .replace(/[\s\u0000-\u001f\u007f]+/g, " ")
    .trim();
}

function versionOf(html: string): string {
  const version = cleanText(html).match(versionPattern)?.[1];
  if (!version)
    throw new Error("Versão Mosaic ausente ou em formato não reconhecido.");
  return version;
}

export function parseLivtraMosaic(html: string): FirmwareRelease[] {
  const cards = [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)]
    .map((match) => match[1] ?? "")
    .filter((card) =>
      /^MOSAIC Firmware$/i.test(
        cleanText(card.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? ""),
      ),
    );
  const card = cards[0];
  if (cards.length !== 1 || !card) {
    throw new Error(
      "Cartão oficial de firmware da Mosaic não encontrado ou ambíguo.",
    );
  }

  const [header = "", details = ""] = card.split(/<details\b/i, 2);
  const current = versionOf(
    header.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "",
  );
  if (!/\bfirmware-release-notes\b/i.test(details)) {
    throw new Error(
      "Histórico oficial da Mosaic não encontrado; retrato não substituído.",
    );
  }

  const entries = [
    ...details.matchAll(
      /<section\b[^>]*class=["'][^"']*\brelease-history-entry\b[^"']*["'][^>]*>([\s\S]*?)<\/section>/gi,
    ),
  ];
  const releases = entries.map(([, section = ""]) => {
    const version = versionOf(
      section.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "",
    );
    const notes = [...section.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)]
      .map(([, line = ""]) => cleanText(line))
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");
    return {
      sourceId,
      product: title,
      version,
      url: livtraMosaicUrl,
      ...(notes && { notes }),
    };
  });
  if (
    releases[0]?.version !== current ||
    new Set(releases.map(({ version }) => version)).size !== releases.length
  ) {
    throw new Error(
      "Histórico da Mosaic incompleto ou inconsistente com a versão em destaque.",
    );
  }
  return releases;
}

export class LivtraSource implements FirmwareSource {
  readonly id = sourceId;

  constructor(private readonly request: typeof fetch = fetch) {}

  async releases(): Promise<FirmwareRelease[]> {
    const response = await this.request(livtraMosaicUrl, {
      headers: { accept: "text/html" },
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok)
      throw new Error(`Downloads da Livtra retornou HTTP ${response.status}.`);
    return parseLivtraMosaic(await response.text());
  }
}

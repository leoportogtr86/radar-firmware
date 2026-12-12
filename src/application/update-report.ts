import type { FirmwareRelease } from "../domain/firmware-release.js";

export const noUpdates = "Nenhuma novidade de firmware.";

function markdownText(value: string): string {
  return value.replace(/[\\`*_{}\[\]()<>#+.!|~&]/g, "\\$&");
}

function markdownLink(url: string): string {
  return url.replace(/[<>()\\]/g, (char) =>
    encodeURIComponent(char).replace(/[()]/g, (paren) =>
      paren === "(" ? "%28" : "%29",
    ),
  );
}

export function formatUpdates(
  releases: readonly FirmwareRelease[],
  markdown: boolean,
): string {
  if (!releases.length) return noUpdates;
  if (!markdown) {
    return releases
      .map(({ product, version, notes, url }) =>
        [`${product} ${version}`, notes, url].filter(Boolean).join(" | "),
      )
      .join("\n");
  }

  const byProduct = new Map<string, FirmwareRelease[]>();
  for (const release of releases) {
    const group = byProduct.get(release.product) ?? [];
    group.push(release);
    byProduct.set(release.product, group);
  }
  const sections = Array.from(byProduct, ([product, group]) => {
    const lines = group.map(({ version, notes, url }) =>
      [
        `- **${markdownText(version)}**`,
        notes && markdownText(notes),
        url && `[Fonte oficial](<${markdownLink(url)}>)`,
      ]
        .filter(Boolean)
        .join(" · "),
    );
    return [`## ${markdownText(product)}`, "", ...lines].join("\n");
  });
  return ["# Radar de Firmware", ...sections].join("\n\n");
}

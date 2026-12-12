import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import {
  LivtraSource,
  livtraMosaicUrl,
  parseLivtraMosaic,
} from "../src/infrastructure/livtra-source.js";

const html = readFileSync(
  new URL("./fixtures/livtra-mosaic.html", import.meta.url),
  "utf8",
);

it("lê só o firmware Mosaic sem confundir a versão do editor", async () => {
  const fetchFixture = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(html));
  const releases = await new LivtraSource(fetchFixture).releases();
  expect(releases).toEqual([
    {
      sourceId: "livtra-mosaic",
      product: "Livtra Mosaic",
      version: "1.2",
      url: livtraMosaicUrl,
      notes: "Descrição de teste & ajuste A.",
    },
    {
      sourceId: "livtra-mosaic",
      product: "Livtra Mosaic",
      version: "1.12",
      url: livtraMosaicUrl,
    },
  ]);
  expect(fetchFixture).toHaveBeenCalledOnce();
  expect(fetchFixture.mock.calls[0]?.[0]).toBe(livtraMosaicUrl);
});

it("rejeita página sem tarjeta confiável e histórico truncado", () => {
  expect(() => parseLivtraMosaic("<h2>Editor</h2>")).toThrow("Cartão oficial");
  expect(() =>
    parseLivtraMosaic(
      html.replace('class="firmware-release-notes"', 'class="broken"'),
    ),
  ).toThrow("Histórico oficial");
  expect(() =>
    parseLivtraMosaic(html.replace("<p>Version 1.2</p>", "<p>Version 9</p>")),
  ).toThrow("inconsistente");
});

it("falha visivelmente quando o servidor retorna erro", async () => {
  const serverError = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response("", { status: 503 }));
  await expect(new LivtraSource(serverError).releases()).rejects.toThrow(
    "HTTP 503",
  );
});

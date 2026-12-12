import { expect, it, vi } from "vitest";
import type { FirmwareRelease } from "../src/domain/firmware-release.js";
import { checkForUpdates } from "../src/application/check-for-updates.js";

const demo = { sourceId: "demo", product: "Pedal", version: "1" };
const remote = { sourceId: "rede", product: "Pedal real", version: "1.2" };
const source = { id: "demo", releases: async () => [demo] };
const offline = {
  id: "rede",
  releases: async () => {
    throw new Error("Sem rede");
  },
};

function fakeStore(initial: readonly FirmwareRelease[] = []) {
  let state = initial;
  return {
    load: async () => state,
    save: vi.fn(async (next: readonly FirmwareRelease[]) => {
      state = next;
    }),
  };
}

it("salva a primeira rodada e não repete versões", async () => {
  const store = fakeStore();
  expect((await checkForUpdates([source], store)).added).toEqual([demo]);
  expect(await store.load()).toEqual([demo]);
  expect((await checkForUpdates([source], store)).added).toEqual([]);
});

it("preserva a fonte que falhou e a fonte não consultada", async () => {
  const ignored = { ...demo, sourceId: "ignorada" };
  const store = fakeStore([remote, ignored]);
  const result = await checkForUpdates([source, offline], store);
  expect(result).toMatchObject({
    added: [demo],
    removed: [],
    checked: 1,
    failures: [{ sourceId: "rede", message: "Sem rede" }],
  });
  expect(await store.load()).toEqual([remote, ignored, demo]);
});

it("não grava se nenhuma fonte responder", async () => {
  const store = fakeStore([remote]);
  expect((await checkForUpdates([offline], store)).checked).toBe(0);
  expect(store.save).not.toHaveBeenCalled();
});

it("não confia em resultados com sourceId errado", async () => {
  const store = fakeStore([remote]);
  const spoof = { id: "rede", releases: async () => [demo] };
  const result = await checkForUpdates([spoof], store);
  expect(result.failures[0]?.message).toContain("incompatível");
  expect(await store.load()).toEqual([remote]);
});

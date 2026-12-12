import { describe, it, expect } from "vitest";
import { diffReleases } from "../src/domain/release-diff.js";

const release = (version: string, sourceId = "demo") => ({
  sourceId,
  product: "Pedal",
  version,
});
describe("diffReleases", () => {
  it("separa novos, removidos e mantidos sem ordenar versões", () => {
    const one = release("1.9");
    const two = release("1.10");
    const other = release("1.9", "outra");
    expect(diffReleases([one, other], [other, two])).toEqual({
      added: [two],
      removed: [one],
      unchanged: [other],
    });
  });

  it("trata dados extras como metadados, não como uma nova versão", () => {
    const old = release("1.2");
    const withNotes = { ...old, notes: "Notas" };
    expect(diffReleases([old], [withNotes])).toEqual({
      added: [],
      removed: [],
      unchanged: [withNotes],
    });
  });
});

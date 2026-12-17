import { expect, it } from "vitest";
import { nextRestore, RESTORES } from "../src/quests/restore";
import { HOMES, PLACES, setBridge, terrain, walkable } from "../src/town/map";

it("repairs come back in order, then stop", () => {
  expect(nextRestore([])!.id).toBe("fountain");
  expect(nextRestore(["bridge", "fountain"])!.id).toBe("lanterns");
  expect(nextRestore(RESTORES.map(r => r.id))).toBeUndefined();
});
it("nothing is restored inside a building or in the river", () => {
  for (const { id, spots } of RESTORES) for (const [c, r] of spots) {
    expect(["water", "bridge"], id).not.toContain(terrain[c][r]);
    for (const p of [...PLACES, ...HOMES]) expect(c >= p.c && c < p.c + p.w && r >= p.r && r < p.r + p.d, `${id} in ${p.id}`).toBe(false);
  }
});
it("the bridge can only be crossed once mended", () => {
  expect(walkable(3, 12)).toBe(false); setBridge(true); expect(walkable(3, 12)).toBe(true);
});

import { expect, it } from "vitest";
import * as save from "../src/core/save";

it("saves from before the music setting get it switched on, and keep their own choices", () => {
  const old = save.migrate({ ...save.fresh(), coins: 9, settings: { sound: false } });
  expect(old.settings).toEqual({ sound: false, music: true });
  expect(old.coins).toBe(9);
});
it("resetting clears everything but the sound settings", () => {
  Object.assign(save.S, { coins: 900, built: ["bridge"], intro: true, puzzles: { "level:bridge": { found: [], done: true } } });
  save.S.settings.music = false;
  save.resetSave();
  expect(save.S).toEqual({ ...save.fresh(), settings: { sound: true, music: false } });
});

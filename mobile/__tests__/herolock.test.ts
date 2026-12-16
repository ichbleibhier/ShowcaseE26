/* THE TODAY HERO IS LOCKED (owner, 7 Dec 2026: "do a full design redo besides the hero in the first
   page because I really like it"; OWNER-DECISIONS #16, docs/native/REDESIGN.md).
   This fails if any hero file changes. Only the owner unlocks it: then update the hashes here in the
   same commit, and say in the commit message that the owner asked for the change. */
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { join } from "path";

/* 2026-12-16, owner's ask: "the history tab header is very bland and empty add a bigger
   liquid shape to it and maybe some other flair". Two hashes moved for it.
   GlassCanvas.tsx 57845c9e... -> the hash below: it now draws the screen's composition
   (up to three shapes) instead of one. glass.generated.ts fbbffe56... -> the hash below:
   regenerated for History's blob, its two accents and the shared live3dSpot.
   Today is unaffected, and glassmotion.test.ts now asserts that outright. */
const LOCKED: Record<string, string> = {
  "src/ui/glass/GlassCanvas.tsx": "a44d36119e865abcc14a1796f36c6e31c273d4a81e2947a97946f3c4be4532b6",
  "src/ui/glass/GlassHero.tsx": "56fc4d0720d53b1019c9849ca449bf6c4ad50d795323b7dc3f246e240a6a0b93",
  "src/ui/glass/figure.ts": "c6e4e0ca2e65ef14b1316ee66ed822c63b533907f1b4ce7842b0ab538ef32a7f",
  "src/ui/glass/glass.generated.ts": "a1e63dd495f8ae878697135c0a0721f12cae4c03e7fa772bdf32b4c9ea3845ff",
  "src/ui/glass/motion.ts": "fceef3a706d48cfe1aa18dd15c08bd7d6ce22d0f91aad2feaa41d7ec8eb4c898",
  "src/ui/Hero.tsx": "34fd08ff895f386c7933cbe4b4c8225466e1b9633fb00e5ae66fb4acf758c6d5"
};

describe("the Today hero is locked", () => {
  for (const [file, hash] of Object.entries(LOCKED)) {
    it(file + " is unchanged", () => {
      const now = createHash("sha256").update(readFileSync(join(__dirname, "..", file))).digest("hex");
      expect(now).toBe(hash);
    });
  }
});

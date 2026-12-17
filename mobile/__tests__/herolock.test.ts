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
   Today is unaffected, and glassmotion.test.ts now asserts that outright.
   16 Dec, same screen, owner's follow-up ("i dont like the star its tacky and the shading
   isn't so clean"): the capsule went, the composition is a blob and one ring, and History
   now wears its own shade (deepsplit). Both hashes moved again for that; Today still does
   not, which the same test still proves.
   17 Dec: the ring became a chain and the shade became steel, so the generated file moved
   once more. GlassCanvas did not: it already reads the look per screen. */
const LOCKED: Record<string, string> = {
  "src/ui/glass/GlassCanvas.tsx": "39284fa6e291a2cbda1c6ef2ecf8e84143206b878974b69d2fa976ba62c95093",
  "src/ui/glass/GlassHero.tsx": "56fc4d0720d53b1019c9849ca449bf6c4ad50d795323b7dc3f246e240a6a0b93",
  "src/ui/glass/figure.ts": "c6e4e0ca2e65ef14b1316ee66ed822c63b533907f1b4ce7842b0ab538ef32a7f",
  "src/ui/glass/glass.generated.ts": "61f3e0c210dd5131df7c07d0f0e85052f05ebf68408d97097beb766f832da697",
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

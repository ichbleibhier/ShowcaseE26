/* THE TODAY HERO IS LOCKED (owner, 7 Dec 2026: "do a full design redo besides the hero in the first
   page because I really like it"; OWNER-DECISIONS #16, docs/native/REDESIGN.md).
   This fails if any hero file changes. Only the owner unlocks it: then update the hashes here in the
   same commit, and say in the commit message that the owner asked for the change. */
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { join } from "path";

const LOCKED: Record<string, string> = {
  "src/ui/glass/GlassCanvas.tsx": "57845c9efe76345f61dfaa5f46457a836738ae7a52909fecda8ad8790140a075",
  "src/ui/glass/GlassHero.tsx": "56fc4d0720d53b1019c9849ca449bf6c4ad50d795323b7dc3f246e240a6a0b93",
  "src/ui/glass/figure.ts": "c6e4e0ca2e65ef14b1316ee66ed822c63b533907f1b4ce7842b0ab538ef32a7f",
  "src/ui/glass/glass.generated.ts": "fbbffe565ea54a788676d0183465f41003675d2ced982c9f90310e586186ffdb",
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

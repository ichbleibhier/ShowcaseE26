/* The pre-rendered liquid glass art, the same clips the web app plays (glass/layout.js).
   Owner decisions D-017 and D-020: Today, a rest day and Plan keep the ORIGINAL
   pre-rendered glass. Each clip has the screen's word baked in, so the word is given to
   screen readers as a label instead of drawn twice. */
export const HERO = {
  "push-a": { video: require("../../assets/hero/hero-today-push-a.mp4"), poster: require("../../assets/hero/hero-today-push-a.webp") },
  "push-b": { video: require("../../assets/hero/hero-today-push-b.mp4"), poster: require("../../assets/hero/hero-today-push-b.webp") },
  "pull-a": { video: require("../../assets/hero/hero-today-pull-a.mp4"), poster: require("../../assets/hero/hero-today-pull-a.webp") },
  "pull-b": { video: require("../../assets/hero/hero-today-pull-b.mp4"), poster: require("../../assets/hero/hero-today-pull-b.webp") },
  "legs-a": { video: require("../../assets/hero/hero-today-legs-a.mp4"), poster: require("../../assets/hero/hero-today-legs-a.webp") },
  "legs-b": { video: require("../../assets/hero/hero-today-legs-b.mp4"), poster: require("../../assets/hero/hero-today-legs-b.webp") },
  rest: { video: require("../../assets/hero/hero-rest.mp4"), poster: require("../../assets/hero/hero-rest.webp") },
  program: { video: require("../../assets/hero/hero-program.mp4"), poster: require("../../assets/hero/hero-program.webp") },
  settings: { video: require("../../assets/hero/hero-settings.mp4"), poster: require("../../assets/hero/hero-settings.webp") },
} as const;
export type HeroKey = keyof typeof HERO;
/* index.html GLASS_DAY: only these six days have art; any other day gets no clip rather
   than another day's word. */
export const GLASS_DAY: Record<string, HeroKey> = {
  pushA: "push-a", pushB: "push-b", pullA: "pull-a", pullB: "pull-b", legsA: "legs-a", legsB: "legs-b",
};

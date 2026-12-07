# Lead's critique of the owner's iPhone screenshots (7 Dec 2026, 12:46 local, build from native-mobile 61207a6)

Files: docs/native/redesign/device/*-before.png. Theme to keep: dark glass, liquid glass shapes (OWNER-DECISIONS #16).

## Everywhere
* The floating tab bar covers the last content on every screen ("You missed a workout this cycle", "not
  trained yet", the heatmap legend). Content needs a bottom inset equal to the bar's height + safe area.
* Cards are flat grey slabs with a thin outline: they do not belong to the hero's glass world. They should
  be frosted glass (blur over the dark gradient, soft specular top edge, faint inner glow), not grey boxes.
* Too many outlined pills of equal weight (Plan buttons, Research chips, Body chips): no hierarchy.
* Section labels ("your body", "your muscles", "new this week", "under target this week") are small grey
  text with no rhythm; spacing between sections varies.
* Screen headers ("history  79 sessions") are fine; keep them consistent.

## Today (rest day). THE HERO IS LOCKED: the day pills, "rest" headline and glass capsule stay.
* Under the hero it drops to plain text and a flat card: "3 days done in a row...", a lone "1 week on
  target +1" pill, then a centred "Rest day" card that reads like a dialog. Needs a composed glass panel
  with the streak as a real stat, and the rest message in the app's type scale (not centred body copy).

## History
* The giant "79" with a glass blob is strong (keep the idea), but "history" overlaps the 7 and a
  glass blob covers "sessions logged". Fix the layering and spacing.
* "new record" card and the 18-week heatmap are flat grey; the heatmap is plain grey dots. Make the heatmap
  luminous (lit cells glow, rest cells dim glass, missed cells dashed) and the record card glass.

## Body
* "Ease off" status: good size, but the copy still shows a dash joint ("lighter day — you've"); check the
  current build (lane CE rewrote these on the web; the phone may be older).
* The muscle map colours (olive, mustard, sage) look muddy on black. Use a luminous scale that fits the
  dark glass theme, with a clear legend.
* The chips row (tired / sets / ready / growth / overdoing) is fine in shape but heavy.

## Plan
* Four outlined pill buttons fight each other ("Full plan", "Build a new plan", "Import a plan", "What
  changed 366"). One primary action, the rest quiet. The "366" badge looks like an error count.
* "under target this week" card is a muddy brown gradient with coral bars and a coral "session" label:
  off-theme. Bars should be glass tracks with a luminous fill.

## Research
* Filters take the whole first screen; the papers start below the fold. Collapse filters into one row
  (search + "Filters · 2 on" sheet), show papers first.
* Huge chips, an underlined "Clear all" link, labels ("topic", "type", "when") floating left of chip
  groups. Rebuild as a sheet with segmented groups.

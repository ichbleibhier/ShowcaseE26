# The evidence behind the scheduling rules (lane AS, phase 2)

Every rule the scheduling engine uses is listed here with how strong its support is. Labels:

* **Strong**: several systematic reviews or meta-analyses agree.
* **Limited**: one meta-analysis with wide intervals, a few RCTs, or results from a narrow population.
* **Heuristic**: what experienced coaches do and what the evidence does not contradict; not tested directly.
* **Assumption**: a choice the app makes because it has to choose something. It is written down so it can be
  changed, and it is never shown to the user as a scientific fact.

The app already has a volume model with its own sources (`index.html` near `VOL_CURVE_PCT`, and
`docs/volume-science.md`). This document does not repeat it; it reuses it.

## 1. What the literature supports

### 1.1 Weekly volume matters more than which day a session falls on (strong)

* When weekly sets are equal, training a muscle once, twice or three times a week grows it about the same.
  Schoenfeld, Grgic & Krieger 2019 (25 studies; J Sports Sci; [PubMed 30558493](https://www.pubmed.gov/30558493/)):
  "strong evidence that resistance training frequency does not significantly or meaningfully impact muscle
  hypertrophy when volume is equated". The earlier 2016 meta-analysis
  ([PubMed 27102172](https://pubmed.ncbi.nlm.nih.gov/27102172/)) favoured twice over once a week, and the
  2019 narrative review ([PubMed 30236847](https://pubmed.ncbi.nlm.nih.gov/30236847/)) and an RCT in trained
  men ([PubMed 30363041](https://pubmed.ncbi.nlm.nih.gov/30363041/)) agree with the 2019 conclusion.
* Strength: frequency effects are also mostly explained by volume (Grgic et al. 2018, Sports Med), with a
  practice benefit for the lift itself. **Limited** for the "practice" part.
* Volume has a dose-response with diminishing returns (Pelland et al. 2025, already the app's curve):
  each extra set buys less, and very little data exists past ~30 weekly fractional sets. **Strong** for the
  shape, **limited** for exact thresholds.

**What this means for scheduling:** what matters over a week or two is *how much* a muscle was trained, not
*which day*. Doing Wednesday's session on Thursday changes almost nothing. Skipping it entirely lowers that
week's volume for its muscles by that session's share. Neither is an emergency.

### 1.2 Counting indirect work: fractional sets (strong for the method, limited for exact weights)

Pelland et al. 2025 compared three ways to count sets (direct only, direct + indirect as full, indirect as
half). Indirect-at-half fit the hypertrophy data best. The app already pays synergists 0.3 to 0.6 and the
target 1.0, with grip and bracing excluded (`muscleFrac`). The scheduling engine counts muscles with
**exactly that function** and does not invent a second table.

Honest limit: a fraction is an average over a meta-analysis. For one person and one exercise it is an
estimate, so the app shows coverage as bands ("well covered", "a bit light", "short"), never as decimals.

### 1.3 Missing a session or a short break costs little (limited, but consistent)

* Periodic 3-week breaks during a 24-week programme ended with similar size and strength to continuous
  training (Ogasawara et al. 2013, untrained young men; single RCT). **Limited.**
* In older adults, muscle size falls only slowly over 12 to 24 weeks of no training, and significantly over
  31 to 52 weeks (Grgic 2022 meta-analysis; [PMC9657634](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9657634/)).
  **Limited** (older adults, wide intervals).
* Size and strength can be kept for weeks to months on much less training if effort stays high
  (Spiering et al. 2021 review, JSCR; [PubMed 33629972](https://pubmed.ncbi.nlm.nih.gov/33629972)).
  Bickel et al. 2011: 1/9 of the original volume held size in young adults for 32 weeks. **Limited.**

**What this means:** one missed workout is never a reason for alarm, for doubling up, or for guilt.
"Skip it and carry on" is a sound choice. "Do it tomorrow" is also sound. The difference only matters when
the *same* muscles are missed again and again.

### 1.4 Recovery takes a variable amount of time; no universal number exists (strong that it varies)

* Muscle protein synthesis stays raised for roughly 24 to 48 hours after a session in trained people, less
  in well-trained ones (MacDougall 1995; Damas 2015). **Limited** in exact hours.
* The time course of muscle damage markers depends on how hard the session was: bigger strength loss at
  24 to 48 hours means a longer recovery (2022 meta-analysis of 141 studies;
  [PMC9282447](https://pmc.ncbi.nlm.nih.gov/articles/PMC9282447)). Typical damage resolves over 2 to 10 days
  after unaccustomed work and much faster after accustomed work (repeated-bout effect). **Strong** that it
  varies; **no** basis for "every muscle needs 48 h".
* Proximity to failure: growth improves as sets end closer to failure, strength much less so
  (Robinson et al. 2024 meta-regressions, Sports Med;
  [Abertay record](https://rke.abertay.ac.uk/en/publications/exploring-the-dose-response-relationship-between-estimated-resist/);
  Refalo et al. 2023 ([PubMed 36334240](https://pubmed.ncbi.nlm.nih.gov/36334240/)): failure is not
  clearly better than near-failure). Training to failure costs more fatigue. **Limited** for exact RIR.

**What this means:** the engine does not compute a "recovery percentage". It uses one coarse, visible rule:
a session whose main muscles were the main muscles of the previous day's session is flagged as *overlap*,
and the app prefers an order that avoids it. The rule is labelled a heuristic in the UI's "Why this?".

### 1.5 Consecutive days are fine when the muscles differ (heuristic, consistent with 1.1 and 1.4)

Splits that train on consecutive days (upper/lower, push/pull/legs) are standard and show the same outcomes
when weekly volume is equal (1.1). Training the *same* muscles hard on two days in a row is what coaches
avoid. **Heuristic.**

### 1.6 Deloads and fatigue (heuristic / consensus)

Bell et al. 2023 Delphi consensus (Sports Med Open;
[PMC10511399](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10511399/)): a deload is "a period of reduced
training stress designed to mitigate physiological and psychological fatigue", usually at the end of a block,
applied pragmatically and individually. Empirical work is "disparate and heterogeneous". The app already has
deloads; the scheduler treats a run of missed sessions as *unplanned reduced training* and does not add a
deload on top of it.

### 1.7 Adherence: plans that fit life get done (strong for the general effect)

* Specific plans ("I will train on X at Y") raise physical activity modestly (implementation intentions;
  meta-analysis of RCTs, [PMC6235272](https://pmc.ncbi.nlm.nih.gov/articles/PMC6235272)).
* About half of people who intend to exercise do not act on it (intention-behaviour gap meta-analysis,
  [PubMed 23480428](https://pubmed.ncbi.nlm.nih.gov/23480428/)).
* Habit-formation interventions build habit strength over the short term
  ([PubMed 37700303](https://pubmed.ncbi.nlm.nih.gov/37700303/)).

**What this means:** the most useful thing the app can do for a person who keeps missing Mondays is to say
so once and offer to move Monday, not to keep reminding them. Patterns are suggested, never applied silently.

## 2. Claims the app will NOT make

* No muscle "recovery %" or "readiness score" for a muscle. The data does not support it per person.
* No "every muscle needs 48 hours".
* No promise that a schedule change produces more growth. The simulations in phase 5 test the *software*
  (coverage, backlog, disruption), not physiology.
* No making up missed volume by adding sets to the next sessions. The volume curve (1.1) says a short gap
  costs little, and cramming raises fatigue. The one exception the brief asks about ("redistribute a
  reasonable amount") is rejected: the evidence gives no benefit and a plausible cost. See DESIGN.md.
* Nothing about pain, illness or injury beyond "rest, and see a professional if it persists": the app does not
  diagnose and always lets the person choose rest.

## 3. The rules the engine uses, and their labels

| Rule | Label |
|---|---|
| A missed session never makes the next one bigger | Strong (1.1, 1.3) + safety |
| Muscles counted with the app's fractional table (`muscleFrac`) | Strong method, limited weights |
| Coverage shown as bands over 14 days, not decimals | Assumption (window length) |
| A muscle is "short" when its 14-day done sets are below half of planned sets **and** below the app's maintenance floor (3 sets/week) | Assumption anchored on Bickel 2011 / Pelland floor |
| Same main muscles as yesterday's session = overlap, avoided when an alternative exists | Heuristic (1.4, 1.5) |
| A missed session is offered only within its own calendar week; the week's close lets the rest go (no backlog) | Assumption, safe by 1.3 |
| One missed workout offered at a time; never two sessions on one day | Assumption + safety, prevents cramming |
| Overlap with yesterday blocks a make-up as the default; overlap with tomorrow does not when the muscles are behind | Heuristic (1.4, 1.5) weighed against 1.1 |
| Back after a long break: the week close starts a fresh week; the existing deload and stall rules handle loads (no new load rule was added) | Heuristic (detraining + repeated-bout effect) |
| A pattern needs at least 3 occurrences in the last 6 weeks before it is suggested | Assumption |
| Pain, illness, low energy reported: rest is always offered first | Safety |

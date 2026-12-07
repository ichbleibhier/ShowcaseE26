/* RESEARCH ON THE PHONE (web: viewResearch, researchDetailHTML, researchSavedHTML). One
   screen with three views — the feed, a paper, and Saved/Read — as on the web. Papers are
   public and read from the offline copy; what is the reader's own (saved, read, seen,
   filters) lives in the synced state. Personalised picks are not here.
   Redesign (lane RP3, Editorial + liquid shapes): "research." head, a quiet search row, papers as hairline rows, the paper as an article. */
import { useTabInset } from "../inset";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Linking, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Chip, PressableScale, Rise, Sheet, Skeleton } from "../kit";
import { E, EFONT, ETYPE } from "../theme";
import { DisplayWord, HairlineRow, PrimaryButton, ScreenHead, SecondaryButton } from "../editorial";
import { eDelay } from "../anim";
import {
  RESEARCH_PAGE, RESEARCH_FRESH_MS, RESEARCH_RECENCY, RESEARCH_TOPICS, RESEARCH_TYPES, byline, filterList, relTime, safeUrl,
  search, sortFeed, typeLabel, waitWords, type Paper,
} from "./model";
import { useResearch } from "./useResearch";
import { ED, HIT, R, SP } from "../tokens";
/* sentence-case labels; no cards. */
const SectionLabel = ({ children }: { children: React.ReactNode }) => <Text accessibilityRole="header" style={[ETYPE.label, { marginHorizontal: ED.gutter, marginTop: ED.section, marginBottom: SP.xs }]}>{children}</Text>;
const CardLabel = ({ children }: { children: string }) => <Text accessibilityRole="header" style={[ETYPE.label, { marginBottom: SP.xs }]}>{children}</Text>;
type View_ = { v: "feed" } | { v: "saved" } | { v: "paper"; id: string };

/* the evidence level: only the strongest designs read green (a done-grade finding); the rest stay quiet */
const evidence = (t?: string) => (t === "meta" || t === "systematic" ? "good" : "neutral") as "good" | "neutral";

/* a plain note: a hairline above and below, no card */
function Note({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <View style={s.note}>
      <Text style={[ETYPE.bodyStrong, { fontSize: 18 }]} accessibilityRole="header">{title}</Text>
      <Text style={[ETYPE.callout, { marginTop: SP.xs }]}>{body}</Text>
      {onRetry ? <View style={{ marginTop: SP.md, alignSelf: "flex-start" }}><SecondaryButton testID="research-retry" title="Try again" onPress={onRetry} /></View> : null}
    </View>
  );
}
/* memoised: the feed re-renders on every keystroke in the search box, and a row only changes when its own flags do.
   The callbacks are stable (they take the id), so memo can skip the rows that did not change. */
const PaperCard = memo(function PaperCard({ p, saved, read, isNew, open, save, i = 0 }: { p: Paper; saved: boolean; read: boolean; isNew: boolean; open: (id: string) => void; save: (id: string) => void; i?: number }) {
  const onOpen = () => open(p.id), onSave = () => save(p.id);
  const hasSum = !!(p.whatTheyStudied && p.whatTheyFound);
  const who = byline(p);
  const kind = typeLabel(p.type).toLowerCase();
  const src = [kind, who].filter(Boolean).join(" · ");
  return (
    <Rise delay={eDelay(i)}>
      <View style={[s.paper, { opacity: read ? 0.6 : 1 }]}>
        <PressableScale testID={`research-paper-${p.id}`} onPress={onOpen} accessibilityRole="button" scale={false}
          accessibilityLabel={`${p.title}. ${who ? who + ". " : ""}${kind}.${isNew ? " New." : ""}${read ? " Read." : ""}`}
          style={{ flex: 1 }} contentStyle={{ paddingVertical: SP.lg }}>
          <Text style={s.pt}>{p.title}</Text>
          {p.quickTakeaway ? <Text style={[ETYPE.callout, { marginTop: SP.xs }]} numberOfLines={2}>{p.quickTakeaway}</Text> : null}
          {hasSum ? null : <Text style={[ETYPE.label, { marginTop: SP.xs }]}>Summary in progress. The paper itself is inside.</Text>}
          <Text style={[ETYPE.label, { marginTop: SP.sm }, evidence(p.type) === "good" && { color: E.green }]} numberOfLines={1}>{src}{isNew ? "  ·  new" : ""}</Text>
        </PressableScale>
        <PressableScale testID={`research-save-${p.id}`} onPress={onSave} accessibilityRole="button" accessibilityLabel={saved ? "Saved, tap to remove" : "Save this paper"}
          accessibilityState={{ selected: saved }} hitSlop={8} feel="select" style={s.save}>
          <Text style={{ color: saved ? E.ink : E.ink3, fontSize: 22 }}>{saved ? "★" : "☆"}</Text>
        </PressableScale>
      </View>
    </Rise>
  );
});
function PaperSkeletons() {
  return (<View testID="research-loading" accessibilityLiveRegion="polite" accessibilityLabel="Loading research">
    {[0, 1, 2].map((k) => (
      <View key={k} style={s.paper}><View style={{ flex: 1, paddingVertical: SP.lg }}><Skeleton height={20} /><Skeleton width="70%" height={20} style={{ marginTop: SP.sm }} /><Skeleton width="90%" height={14} style={{ marginTop: SP.md }} /></View></View>))}
  </View>);
}

export default function ResearchScreen({ onBack, initial }: { onBack?: () => void; initial?: string }) {
  const tabInset = useTabInset();
  const R = useResearch();
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<View_>(initial ? { v: "paper", id: initial } : { v: "feed" });
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(RESEARCH_PAGE);
  const [savedTab, setSavedTab] = useState<"saved" | "read">("saved");
  const [moreOpen, setMoreOpen] = useState(false);
  const [scroll, setScroll] = useState(0);
  const papers = R.cache?.papers || [];
  const heroN = R.loaded ? papers.length : 0;
  const f = R.rs.filters;
  useEffect(() => { setShown(RESEARCH_PAGE); }, [q, f.topics.length, f.types.length, f.recency]);
  /* stable handlers for the memoised cards: they call whatever the hook returned last render */
  const act = useRef({ markSeen: R.markSeen, toggleSave: R.toggleSave });
  act.current = { markSeen: R.markSeen, toggleSave: R.toggleSave };
  const openPaper = useCallback((id: string) => { act.current.markSeen(id); setView({ v: "paper", id }); }, []);
  const savePaper = useCallback((id: string) => { act.current.toggleSave(id); }, []);

  /* the head: the feed gets the big "research." word (glass slot = placeholder until the shapes lane delivers the lens);
     a paper and Saved get a back button and a smaller word or none */
  const backBtn = (on: boolean) => on ? (
    <PressableScale testID="research-back" accessibilityRole="button" accessibilityLabel={view.v === "paper" ? "Back to Research" : view.v === "saved" ? "Back to Research" : "Back"} hitSlop={10}
      onPress={() => (view.v === "feed" ? onBack?.() : setView({ v: "feed" }))} contentStyle={s.backBtn}><Text style={s.back}>‹</Text></PressableScale>
  ) : null;
  const body = (children: React.ReactNode, title: string, back = true) => (
    <ScrollView testID="research-screen" style={{ flex: 1, backgroundColor: E.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: tabInset }}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentOffset={{ x: 0, y: view.v === "feed" ? scroll : 0 }} onScrollEndDrag={(e) => view.v === "feed" && setScroll(e.nativeEvent.contentOffset.y)}>
      {view.v === "feed" ? (
        <View accessible={heroN > 0} accessibilityLabel={heroN > 0 ? `Research, ${heroN} ${heroN === 1 ? "paper" : "papers"}` : undefined}>
          {back && onBack ? <View style={{ paddingHorizontal: ED.gutter }}>{backBtn(true)}</View> : null}
          {/* GLASS SLOT: placeholder (nothing) until the shapes lane sends the Research lens render */}
          <ScreenHead title="Research" meta={heroN > 0 ? `${heroN} ${heroN === 1 ? "paper" : "papers"}` : undefined} word="research" size="l" height={150} />
        </View>
      ) : <View style={s.head}>
        {backBtn(back)}
        <Text style={s.title} accessibilityRole="header">{title}</Text>
      </View>}
      {children}
    </ScrollView>
  );

  /* ---------- a paper ---------- */
  if (view.v === "paper") {
    const p = R.byId(view.id);
    if (!p) return body(<Note title="That paper isn't on this device" body="Open it again from the feed when you have a connection." />, "Paper");
    const saved = !!R.rs.saved[p.id], read = !!R.rs.read[p.id];
    const authors = Array.isArray(p.authors) ? p.authors : [];
    const by = authors.length ? authors.slice(0, 3).join(", ") + (authors.length > 3 ? ", et al." : "") : "";
    const meta = [p.journal, p.published].filter(Boolean).join(" · ");
    const Sec = ({ label, text, tone }: { label: string; text?: string; tone?: "good" }) => text ? (
      <View style={s.sec}><CardLabel>{label}</CardLabel><Text style={[s.read, tone === "good" && { color: E.green }]}>{text}</Text></View>) : null;
    const lim = Array.isArray(p.limitations) ? p.limitations.filter(Boolean) : [];
    const url = safeUrl(p.url);
    return body(
      <View style={{ paddingHorizontal: ED.gutter }}>
        <Rise><Text style={[ETYPE.label, evidence(p.type) === "good" && { color: E.green }]}>{typeLabel(p.type).toLowerCase()}</Text>
          <Text style={s.dt} accessibilityRole="header">{p.title}</Text>
          {by ? <Text style={ETYPE.callout}>{by}</Text> : null}
          {meta ? <Text style={[ETYPE.label, { marginTop: SP.xs }]}>{meta}</Text> : null}</Rise>
        {p.quickTakeaway ? (<View style={s.take}><CardLabel>Quick takeaway</CardLabel><Text style={s.takeText}>{p.quickTakeaway}</Text></View>)
          : (<View style={{ marginTop: SP.lg }}><Note title="No summary yet" body="This paper is verified and listed, but its plain-English summary either hasn't been written yet or didn't pass its accuracy check. The original is linked below." /></View>)}
        <Sec label="What they studied" text={p.whatTheyStudied} />
        <Sec label="Participants" text={p.participants} />
        <Sec label="What they found" text={p.whatTheyFound} />
        <Sec label="What this means for lifters" text={p.forLifters} tone="good" />
        {lim.length ? (<View style={s.sec}><CardLabel>Limitations</CardLabel>{lim.map((x, i) => <Text key={i} style={[s.read, i ? { marginTop: SP.sm } : null]}>• {x}</Text>)}</View>)
          : p.quickTakeaway ? <Sec label="Limitations" text="Not listed for this paper. Read the original before acting on it." /> : null}
        <View style={{ marginTop: ED.section }}>
        {url ? (<>
          <PrimaryButton testID="research-original" title="Original paper →" onPress={() => { Linking.openURL(url).catch(() => {}); }} block />
          {p.doi ? <Text style={[ETYPE.label, { textAlign: "center", marginTop: SP.sm }]} selectable>{p.doi}</Text> : null}
        </>) : null}
        <View style={{ flexDirection: "row", gap: SP.sm, marginTop: SP.sm }}>
          <View style={{ flex: 1 }}><Button testID="research-save" title={saved ? "Saved" : "Save"} kind="quiet" onPress={() => R.toggleSave(p.id)} /></View>
          <View style={{ flex: 1 }}><Button testID="research-read" title={read ? "Read" : "Mark as read"} kind="quiet" onPress={() => R.markRead(p.id)} /></View>
          <View style={{ flex: 1 }}><Button testID="research-share" title="Share" kind="quiet" onPress={() => { Share.share({ title: p.title, message: [p.title, p.quickTakeaway || "", p.url || ""].filter(Boolean).join("\n\n") }).catch(() => {}); }} /></View>
        </View>
        </View>
        <Text style={[ETYPE.label, { marginTop: SP.lg }]}>Summaries are written by AI from the paper and checked against it. Always see the original for the full picture. Not medical advice.</Text>
      </View>, "Paper");
  }

  /* ---------- saved / read ---------- */
  if (view.v === "saved") {
    const pick = (m: Record<string, number>) => papers.filter((p) => p && m[p.id]).sort((a, b) => (m[b.id] || 0) - (m[a.id] || 0));
    const sv = pick(R.rs.saved), rd = pick(R.rs.read), list = savedTab === "read" ? rd : sv;
    return body(<>
      <View style={s.chips}>
        <Chip big testID="research-tab-saved" on={savedTab === "saved"} onPress={() => setSavedTab("saved")} label={`Saved${sv.length ? " (" + sv.length + ")" : ""}`}>{`Saved${sv.length ? " (" + sv.length + ")" : ""}`}</Chip>
        <Chip big testID="research-tab-read" on={savedTab === "read"} onPress={() => setSavedTab("read")} label={`Read${rd.length ? " (" + rd.length + ")" : ""}`}>{`Read${rd.length ? " (" + rd.length + ")" : ""}`}</Chip>
      </View>
      {list.length ? list.map((p, i) => <PaperCard key={p.id} i={i} p={p} saved={!!R.rs.saved[p.id]} read={!!R.rs.read[p.id]} isNew={false}
        open={openPaper} save={savePaper} />)
        : <Note title={savedTab === "read" ? "Nothing marked as read yet" : "Nothing saved yet"} body="Tap the bookmark on any paper and it will be here, readable offline." />}
    </>, "Saved research");
  }

  /* ---------- the feed ---------- */
  const n = papers.length;
  let content: React.ReactNode;
  if (!R.loaded || (!n && R.loading)) {
    content = <PaperSkeletons />;
  } else if (!n) {
    const e = R.error;
    const retry = () => R.check(true);
    if (e?.kind === "offline") content = <Note title="You're offline" body="Research needs a connection the first time. Everything you've already opened or saved stays readable without one." onRetry={retry} />;
    else if (e?.kind === "busy") content = <Note title="The research service is busy" body={`It asked Element 26 to slow down, so the next check is ${waitWords(R.held || Date.now())}. Nothing is wrong with your data, and anything you've already opened or saved is still readable.`} onRetry={retry} />;
    else if (e?.kind === "server") content = <Note title="The research service had a problem" body={`${e.message}. The problem is on the service's side, and your training data isn't involved. It'll be tried again ${waitWords(R.held || Date.now())}.`} onRetry={retry} />;
    else if (e) content = <Note title="Couldn't reach the research service" body={`${e.message}. Your data is fine. Only this screen is affected.`} onRetry={retry} />;
    else if (R.held > Date.now()) content = <Note title="Waiting before asking again" body={`The research service asked Element 26 to slow down. The next check is ${waitWords(R.held)}, or tap below to ask now.`} onRetry={retry} />;
    else content = <Note title="No papers yet" body="Element 26 checks for new research about once a day. Tap below to look now." onRetry={retry} />;
  } else {
    const matched = search(filterList(papers, f), q);
    const sorted = sortFeed(matched);
    const week = Date.now() - 7 * 86400000;
    const fresh = sorted.filter((p) => (p.addedAt || p.publishedAt || 0) >= week);
    const fset = new Set(fresh);
    const rest = sorted.filter((p) => !fset.has(p));
    const card = (p: Paper, i: number) => <PaperCard key={p.id} i={i} p={p} saved={!!R.rs.saved[p.id]} read={!!R.rs.read[p.id]} isNew={!R.rs.seen[p.id]}
      open={openPaper} save={savePaper} />;
    const Sec = ({ t }: { t: string }) => <SectionLabel>{t}</SectionLabel>;
    const age = R.cache?.at ? Date.now() - R.cache.at : 0;
    const asof = `${R.error?.kind === "offline" ? "You're offline. " : ""}${n} paper${n === 1 ? "" : "s"}${R.kept ? ` (${R.kept.kept} of ${R.kept.of} kept, because this device is out of room)` : ""}. ${
      age > RESEARCH_FRESH_MS ? "Showing papers from " + new Date(R.cache!.at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Checked " + (R.cache?.at ? relTime(R.cache.at) : "never")}.${R.loading ? " Checking…" : ""}`;
    let list: React.ReactNode;
    if (q) {
      list = (<><Sec t={`${matched.length} result${matched.length === 1 ? "" : "s"}`} />
        {matched.length ? matched.slice(0, shown).map(card) : <Note title="No verified papers on that yet" body="Everything here has been checked against its source, so the list is narrower than a web search. Try a broader word: “volume” rather than “chest volume”." />}</>);
    } else {
      const page = sorted.length ? fresh.concat(rest).slice(0, shown) : [];
      const nFresh = Math.min(fresh.length, page.length);
      list = (<>
        {nFresh ? <Sec t="New this week" /> : null}{page.slice(0, nFresh).map(card)}
        {page.length > nFresh ? <Sec t="Recent research" /> : null}{page.slice(nFresh).map(card)}
        {fresh.length + rest.length > page.length ? <View style={{ paddingHorizontal: ED.gutter, marginTop: SP.md }}><SecondaryButton testID="research-more" title={`Show more ${fresh.length + rest.length - page.length}`} onPress={() => setShown(shown + RESEARCH_PAGE)} /></View> : null}
        {!sorted.length ? <Note title="Nothing matches those filters" body="Clear one and there will be more to read." /> : null}</>);
    }
    const moreOn = f.types.length + (f.recency !== "latest" ? 1 : 0);
    const any = f.topics.length || f.types.length || f.recency !== "latest";
    const onN = f.topics.length + moreOn;
    const tog = (arr: string[], k: string) => { const i = arr.indexOf(k); if (i > -1) arr.splice(i, 1); else arr.push(k); };
    content = (<>
      <Text style={[ETYPE.callout, { paddingHorizontal: ED.gutter }]}>Research Lab · New science for better training.</Text>
      <View style={s.searchRow}>
        <View style={s.inputWrap}>
          <TextInput testID="research-search" value={q} onChangeText={setQ} placeholder="training to failure, protein, rest periods…" placeholderTextColor={E.ink3} selectionColor={E.ink}
            accessibilityLabel="Search research" returnKeyType="search" autoCorrect={false} autoCapitalize="none" style={s.input} />
        </View>
        <PressableScale testID="research-more-filters" accessibilityRole="button" accessibilityLabel={`Filters${onN ? `, ${onN} on` : ""}`} accessibilityState={{ expanded: moreOpen }} feel="tap"
          onPress={() => setMoreOpen(true)} contentStyle={s.filterBtn}>
          <Text style={[ETYPE.bodyStrong, { fontSize: 15 }, onN ? { color: E.ink } : { color: E.ink2 }]}>{onN ? `Filters · ${onN} on` : "Filters"}</Text>
        </PressableScale>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.topics}>
        {RESEARCH_TOPICS.map((x) => <Chip key={x.k} testID={`research-topic-${x.k}`} label={x.t} on={f.topics.includes(x.k)} onPress={() => R.setFilters((ff) => tog(ff.topics, x.k))}>{x.t.toLowerCase()}</Chip>)}
      </ScrollView>
      {list}
      <HairlineRow testID="research-saved-link" label="Saved research" right={String(Object.keys(R.rs.saved).length)} onPress={() => setView({ v: "saved" })} />
      <Text testID="research-asof" style={[ETYPE.label, { paddingHorizontal: ED.gutter, marginTop: SP.md }]}>{asof}</Text>
      <View style={{ paddingHorizontal: ED.gutter, marginTop: SP.sm }}><Button testID="research-check" title="Check for new research" kind="quiet" disabled={R.loading} onPress={() => R.check(true)} /></View>
      <Sheet visible={moreOpen} onClose={() => setMoreOpen(false)} title="Filters">
        <Text style={[ETYPE.label, { marginBottom: SP.sm }]}>type of study</Text>
        <View style={s.wrap}>{RESEARCH_TYPES.map((x) => <Chip big key={x.k} testID={`research-type-${x.k}`} label={x.t} on={f.types.includes(x.k)} onPress={() => R.setFilters((ff) => tog(ff.types, x.k))}>{x.t.toLowerCase()}</Chip>)}</View>
        <Text style={[ETYPE.label, { marginTop: SP.lg, marginBottom: SP.sm }]}>published</Text>
        <View style={s.wrap}>{RESEARCH_RECENCY.map((x) => <Chip big key={x.k} testID={`research-when-${x.k}`} label={x.t} on={f.recency === x.k} onPress={() => R.setFilters((ff) => { ff.recency = x.k; })}>{x.t.toLowerCase()}</Chip>)}</View>
        <View style={{ flexDirection: "row", gap: SP.sm, marginTop: SP.lg }}>
          <View style={{ flex: 1 }}>{any ? <Button testID="research-clear" title="Clear all" kind="quiet" onPress={() => R.setFilters((ff) => { ff.topics = []; ff.types = []; ff.recency = "latest"; })} /> : null}</View>
          <View style={{ flex: 1 }}><PrimaryButton title="Done" onPress={() => setMoreOpen(false)} /></View>
        </View>
      </Sheet>
    </>);
  }
  return body(content, "Research", !!onBack);
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: ED.gutter, paddingBottom: SP.sm, gap: SP.md },
  backBtn: { width: HIT, height: HIT, borderRadius: R.pill, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: E.hair },
  back: { fontFamily: EFONT.body, fontSize: 30, color: E.ink, lineHeight: 34, marginTop: -3 },
  title: { ...ETYPE.title, flexShrink: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, paddingHorizontal: ED.gutter, marginBottom: SP.md },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm },
  searchRow: { flexDirection: "row", alignItems: "center", gap: SP.sm, paddingHorizontal: ED.gutter, marginTop: SP.md, marginBottom: SP.sm },
  inputWrap: { flex: 1, borderBottomWidth: 1, borderBottomColor: E.hair },
  input: { ...ETYPE.body, color: E.ink, minHeight: 48 },
  filterBtn: { minHeight: 48, paddingHorizontal: SP.sm, alignItems: "center", justifyContent: "center" },
  topics: { gap: SP.sm, paddingHorizontal: ED.gutter, paddingVertical: SP.xs, alignItems: "center" },
  paper: { flexDirection: "row", marginHorizontal: ED.gutter, borderBottomWidth: ED.hair, borderBottomColor: E.hair },
  pt: { fontFamily: EFONT.display, fontSize: 22, lineHeight: 26, letterSpacing: -0.9, color: E.ink },
  save: { width: HIT + SP.xs, minHeight: HIT, alignItems: "flex-end", justifyContent: "flex-start", paddingTop: SP.lg },
  read: { ...ETYPE.body, lineHeight: 26, color: E.ink },
  dt: { fontFamily: EFONT.display, fontSize: 38, lineHeight: 38, letterSpacing: -2.2, color: E.ink, marginTop: SP.sm, marginBottom: SP.md },
  sec: { marginTop: SP.xl, paddingTop: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair },
  take: { marginTop: SP.xl, paddingTop: SP.md, borderTopWidth: ED.hair, borderTopColor: E.hair },
  takeText: { fontFamily: EFONT.display, fontSize: 24, lineHeight: 29, letterSpacing: -0.9, color: E.ink },
  note: { marginHorizontal: ED.gutter, marginTop: SP.md, paddingVertical: SP.lg, borderTopWidth: ED.hair, borderBottomWidth: ED.hair, borderColor: E.hair },
});

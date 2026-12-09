/* RESEARCH ON THE PHONE (web: viewResearch, researchDetailHTML, researchSavedHTML). One
   screen with three views — the feed, a paper, and Saved/Read — as on the web. Papers are
   public and read from the offline copy; what is the reader's own (saved, read, seen,
   filters) lives in the synced state. Relevant to your training (lane FG): up to three picks, first, from ./picks.
   Redesign (lane RB3): papers first. One search row, a "Filters · N on" glass sheet, glass reading cards. */
import { useTabInset } from "../inset";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Linking, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Button, Chip, GlassCard, PressableScale, Rise, Segmented, Sheet, Skeleton } from "../kit";
import { ACCENT, C, DEPTH, FONT, GLASS, TYPE } from "../theme";
import {
  RESEARCH_PAGE, RESEARCH_FRESH_MS, RESEARCH_RECENCY, RESEARCH_TOPICS, RESEARCH_TYPES, byline, filterList, relTime, safeUrl,
  search, sortFeed, typeLabel, waitWords, type Paper,
} from "./model";
import { useResearch } from "./useResearch";
import { GlassHead } from "../editorial/GlassHead";
import { useApp } from "../../state/AppState";
import { researchPicksFor } from "./picks";
import { GAP, GUTTER, HIT, R, SP } from "../tokens";
/* labels read lowercase (the web's voice) without changing the text itself */
const SectionLabel = ({ children }: { children: React.ReactNode }) => <Text accessibilityRole="header" style={[TYPE.caption, { marginHorizontal: GUTTER + SP.xs, marginTop: GAP.section, marginBottom: SP.sm, textTransform: "lowercase" }]}>{children}</Text>;
/* F1 (owner pick): ONE "filters · N" pill beside search opens the sheet; what is on shows as removable chips.
   TOPIC_ON_PAGE keeps the scrolling Topic row on the page as well (the existing test presses research-topic-* there). Set it
   false and Topic lives only in the sheet, which then takes the research-topic-* ids. */
const TOPIC_ON_PAGE = true;
const RECENCY_SHORT: Record<string, string> = { latest: "latest", m1: "month", m3: "3 mo", y1: "year", all: "all" };
const GroupLabel = ({ label, hint }: { label: string; hint: string }) => (
  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: SP.sm }}>
    <Text accessibilityRole="header" style={[TYPE.bodyStrong, { fontSize: 15, textTransform: "lowercase" }]}>{label}</Text>
    <Text style={[TYPE.caption, { textTransform: "lowercase" }]}>{hint}</Text>
  </View>);
function ActiveChip({ id, label, onRemove }: { id: string; label: string; onRemove: () => void }) {
  return (
    <PressableScale testID={id} accessibilityRole="button" accessibilityLabel={`Remove filter: ${label}`} feel="tap" onPress={onRemove}
      contentStyle={{ minHeight: HIT - 8, flexDirection: "row", alignItems: "center", gap: SP.sm, borderRadius: R.pill, borderCurve: "continuous", borderWidth: 1, borderColor: GLASS.regular.border, paddingLeft: SP.md, paddingRight: SP.sm }}>
      <Text style={[TYPE.callout, { color: C.text, textTransform: "lowercase" }]}>{label}</Text>
      <Text style={[TYPE.callout, { color: C.faint }]}>×</Text>
    </PressableScale>);
}
const CardLabel = ({ children }: { children: string }) => <Text accessibilityRole="header" style={[TYPE.caption, { marginBottom: SP.sm, textTransform: "lowercase" }]}>{children}</Text>;
type View_ = { v: "feed" } | { v: "saved" } | { v: "paper"; id: string };

/* the evidence level reads as a tone: strongest designs glow mint, mid-level ice, the rest stay quiet */
const evidence = (t?: string) => (t === "meta" || t === "systematic" ? "good" : t === "rct" || t === "controlled" ? "accent" : "neutral") as "good" | "accent" | "neutral";

function Note({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <GlassCard blur={false} style={{ marginTop: SP.sm }}>
      <Text style={TYPE.headline} accessibilityRole="header">{title}</Text>
      <Text style={[TYPE.callout, { marginTop: SP.xs }]}>{body}</Text>
      {onRetry ? <Button testID="research-retry" title="Try again" kind="secondary" onPress={onRetry} /> : null}
    </GlassCard>
  );
}
/* memoised: the feed re-renders on every keystroke in the search box, and a card only changes when its own flags do.
   The callbacks are stable (they take the id), so memo can skip the cards that did not change. */
const PaperCard = memo(function PaperCard({ p, saved, read, isNew, open, save, i = 0, why }: { p: Paper; saved: boolean; read: boolean; isNew: boolean; open: (id: string) => void; save: (id: string) => void; i?: number; why?: string }) {
  const onOpen = () => open(p.id), onSave = () => save(p.id);
  const hasSum = !!(p.whatTheyStudied && p.whatTheyFound);
  const who = byline(p);
  return (
    <Rise index={i}>
      <GlassCard blur={false} pad={false} tone={isNew && !read ? "accent" : "neutral"} style={{ opacity: read ? 0.72 : 1 }}>
        <View style={s.paper}>
          <PressableScale testID={`research-paper-${p.id}`} onPress={onOpen} accessibilityRole="button" scale={false}
            accessibilityLabel={`${why ? why + " " : ""}${p.title}. ${who ? who + ". " : ""}${typeLabel(p.type).toLowerCase()}.${isNew ? " New." : ""}${read ? " Read." : ""}`}
            style={{ flex: 1 }} contentStyle={{ paddingVertical: SP.lg, paddingLeft: SP.lg }}>
            <View style={s.tags}>
              <Chip tone={evidence(p.type)}>{typeLabel(p.type).toLowerCase()}</Chip>
              {isNew ? <Chip tone="accent">new</Chip> : null}
            </View>
            {why ? <Text testID={`research-why-${p.id}`} style={[TYPE.caption, { marginBottom: SP.xs }]}>{why}</Text> : null}
            <Text style={s.pt}>{p.title}</Text>
            {who ? <Text style={[TYPE.caption, { marginTop: SP.xs }]} numberOfLines={1}>{who}</Text> : null}
            {p.quickTakeaway ? <Text style={[TYPE.callout, { marginTop: SP.sm }]} numberOfLines={3}>{p.quickTakeaway}</Text> : null}
            {hasSum ? null : <Text style={[TYPE.caption, { marginTop: SP.sm }]}>Summary in progress. The paper itself is inside.</Text>}
          </PressableScale>
          <PressableScale testID={`research-save-${p.id}`} onPress={onSave} accessibilityRole="button" accessibilityLabel={saved ? "Saved, tap to remove" : "Save this paper"}
            accessibilityState={{ selected: saved }} hitSlop={8} feel="select" style={s.save}>
            <Text style={{ color: saved ? ACCENT.ink : C.faint, fontSize: 22, textShadowColor: saved ? ACCENT.glow : "transparent", textShadowRadius: 10 }}>{saved ? "★" : "☆"}</Text>
          </PressableScale>
        </View>
      </GlassCard>
    </Rise>
  );
});
function PaperSkeletons() {
  return (<View testID="research-loading" accessibilityLiveRegion="polite" accessibilityLabel="Loading research">
    {[0, 1, 2].map((k) => (
      <GlassCard key={k} blur={false}><Skeleton width={72} height={22} radius={R.pill} /><Skeleton height={20} style={{ marginTop: SP.md }} />
        <Skeleton width="70%" height={20} style={{ marginTop: SP.sm }} /><Skeleton width="90%" height={14} style={{ marginTop: SP.md }} /></GlassCard>))}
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
  const app = useApp();
  useEffect(() => { setShown(RESEARCH_PAGE); }, [q, f.topics.length, f.types.length, f.recency]);
  /* stable handlers for the memoised cards: they call whatever the hook returned last render */
  const act = useRef({ markSeen: R.markSeen, toggleSave: R.toggleSave });
  act.current = { markSeen: R.markSeen, toggleSave: R.toggleSave };
  const openPaper = useCallback((id: string) => { act.current.markSeen(id); setView({ v: "paper", id }); }, []);
  const savePaper = useCallback((id: string) => { act.current.toggleSave(id); }, []);

  const body = (children: React.ReactNode, title: string, back = true) => (
    <ScrollView testID="research-screen" style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: tabInset }}
      keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentOffset={{ x: 0, y: view.v === "feed" ? scroll : 0 }} onScrollEndDrag={(e) => view.v === "feed" && setScroll(e.nativeEvent.contentOffset.y)}>
      {view.v === "feed" && heroN > 0 ? <View style={{ marginTop: -(insets.top + 8) }}><View style={{ paddingTop: insets.top }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: GUTTER, paddingTop: SP.md }}>
          <Text accessibilityRole="header" style={TYPE.bodyStrong}>research</Text>
          <Text testID="hero-top-right" style={TYPE.caption}>{`${heroN} ${heroN === 1 ? "paper" : "papers"}`}</Text>
        </View>
        {/* the lens head has "re / search." baked in; the paper count is in the meta line above */}
        <GlassHead head="research" label={`Research, ${heroN} ${heroN === 1 ? "paper" : "papers"}`} testID="research-head" /></View></View> : null}
      {view.v === "feed" && heroN > 0 ? null : <View style={s.head}>
        {back && (onBack || view.v !== "feed") ? (
          <PressableScale testID="research-back" accessibilityRole="button" accessibilityLabel={view.v === "paper" ? "Back to Research" : view.v === "saved" ? "Back to Research" : "Back"} hitSlop={10}
            onPress={() => (view.v === "feed" ? onBack?.() : setView({ v: "feed" }))} contentStyle={s.backBtn}><Text style={s.back}>‹</Text></PressableScale>
        ) : null}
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
      <GlassCard blur={false} tone={tone ?? "neutral"} style={{ marginHorizontal: 0, marginTop: SP.md }}><CardLabel>{label}</CardLabel><Text style={s.read}>{text}</Text></GlassCard>) : null;
    const lim = Array.isArray(p.limitations) ? p.limitations.filter(Boolean) : [];
    const url = safeUrl(p.url);
    return body(
      <View style={{ paddingHorizontal: GUTTER }}>
        {/* the trefoil head, "paper." baked in */}
        <GlassHead head="paper" label="Paper" testID="paper-head" style={{ marginHorizontal: -GUTTER }} />
        <Rise><View style={s.tags}><Chip tone={evidence(p.type)}>{typeLabel(p.type).toLowerCase()}</Chip></View>
          <Text style={s.dt} accessibilityRole="header">{p.title}</Text>
          {by ? <Text style={TYPE.callout}>{by}</Text> : null}
          {meta ? <Text style={[TYPE.caption, { marginTop: SP.xs }]}>{meta}</Text> : null}</Rise>
        {p.quickTakeaway ? (<GlassCard tone="accent" style={{ marginHorizontal: 0, marginTop: SP.lg }}><CardLabel>Quick takeaway</CardLabel><Text style={[TYPE.headline, { fontWeight: "500", lineHeight: 28 }]}>{p.quickTakeaway}</Text></GlassCard>)
          : (<View style={{ marginTop: SP.lg }}><Note title="No summary yet" body="This paper is verified and listed, but its plain-English summary either hasn't been written yet or didn't pass its accuracy check. The original is linked below." /></View>)}
        <Sec label="What they studied" text={p.whatTheyStudied} />
        <Sec label="Participants" text={p.participants} />
        <Sec label="What they found" text={p.whatTheyFound} />
        <Sec label="What this means for lifters" text={p.forLifters} tone="good" />
        {lim.length ? (<GlassCard blur={false} style={{ marginHorizontal: 0, marginTop: SP.md }}><CardLabel>Limitations</CardLabel>{lim.map((x, i) => <Text key={i} style={[s.read, i ? { marginTop: SP.sm } : null]}>• {x}</Text>)}</GlassCard>)
          : p.quickTakeaway ? <Sec label="Limitations" text="Not listed for this paper. Read the original before acting on it." /> : null}
        <View style={{ marginTop: GAP.group }}>
        {url ? (<>
          <Button testID="research-original" title="Original paper →" onPress={() => { Linking.openURL(url).catch(() => {}); }} />
          {p.doi ? <Text style={[TYPE.caption, { textAlign: "center" }]} selectable>{p.doi}</Text> : null}
        </>) : null}
        <View style={{ flexDirection: "row", gap: SP.sm }}>
          <View style={{ flex: 1 }}><Button testID="research-save" title={saved ? "Saved" : "Save"} kind="quiet" onPress={() => R.toggleSave(p.id)} /></View>
          <View style={{ flex: 1 }}><Button testID="research-read" title={read ? "Read" : "Mark as read"} kind="quiet" onPress={() => R.markRead(p.id)} /></View>
          <View style={{ flex: 1 }}><Button testID="research-share" title="Share" kind="quiet" onPress={() => { Share.share({ title: p.title, message: [p.title, p.quickTakeaway || "", p.url || ""].filter(Boolean).join("\n\n") }).catch(() => {}); }} /></View>
        </View>
        </View>
        <Text style={[TYPE.caption, { marginTop: SP.lg, color: C.faint }]}>Summaries are written by AI from the paper and checked against it. Always see the original for the full picture. Not medical advice.</Text>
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
    /* lane FG: the web's "Relevant to your training", first, only with no search and no topic or type filter */
    const picks = !q && !f.topics.length && !f.types.length ? researchPicksFor(app.state, sorted) : [];
    const picked = new Set(picks.map((x) => x.p.id));
    const fresh = sorted.filter((p) => (p.addedAt || p.publishedAt || 0) >= week && !picked.has(p.id));
    const fset = new Set(fresh);
    const rest = sorted.filter((p) => !fset.has(p) && !picked.has(p.id));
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
        {picks.length ? <View testID="research-picks"><Sec t="Relevant to your training" />{picks.map((x, i) => <PaperCard key={x.p.id} i={i} p={x.p} why={x.why}
          saved={!!R.rs.saved[x.p.id]} read={!!R.rs.read[x.p.id]} isNew={!R.rs.seen[x.p.id]} open={openPaper} save={savePaper} />)}</View> : null}
        {nFresh ? <Sec t="New this week" /> : null}{page.slice(0, nFresh).map(card)}
        {page.length > nFresh ? <Sec t="Recent research" /> : null}{page.slice(nFresh).map(card)}
        {fresh.length + rest.length > page.length ? <Button testID="research-more" kind="secondary" title={`Show more ${fresh.length + rest.length - page.length}`} onPress={() => setShown(shown + RESEARCH_PAGE)} /> : null}
        {!sorted.length ? <Note title="Nothing matches those filters" body="Clear one and there will be more to read." /> : null}</>);
    }
    const moreOn = f.types.length + (f.recency !== "latest" ? 1 : 0);
    const any = f.topics.length || f.types.length || f.recency !== "latest";
    const onN = f.topics.length + moreOn;
    const shownN = search(filterList(papers, f), q).length;
    const tog = (arr: string[], k: string) => { const i = arr.indexOf(k); if (i > -1) arr.splice(i, 1); else arr.push(k); };
    content = (<>
      <Text style={[TYPE.caption, { paddingHorizontal: GUTTER + SP.xs, textTransform: "lowercase" }]}>Research Lab · New science for better training.</Text>
      <View style={s.searchRow}>
        <View style={s.inputWrap}>
          <TextInput testID="research-search" value={q} onChangeText={setQ} placeholder="search papers" placeholderTextColor={C.faint} selectionColor={ACCENT.solid}
            accessibilityLabel="Search research" returnKeyType="search" autoCorrect={false} autoCapitalize="none" style={s.input} />
        </View>
        <PressableScale testID="research-more-filters" accessibilityRole="button" accessibilityLabel={`Filters${onN ? `, ${onN} on` : ""}`} accessibilityState={{ expanded: moreOpen }} feel="tap"
          onPress={() => setMoreOpen(true)}>
          <LinearGradient colors={C.prism as any} start={{ x: 0, y: 0.3 }} end={{ x: 1, y: 0.7 }} style={s.rim}>
            <View style={s.filterBtn}><Text style={[TYPE.bodyStrong, { fontSize: 15, textTransform: "lowercase" }]}>{onN ? `filters · ${onN}` : "filters"}</Text></View>
          </LinearGradient>
        </PressableScale>
      </View>
      {any ? (
        <View testID="research-active" style={s.chips}>
          {f.topics.map((k) => <ActiveChip key={"t" + k} id={`research-active-topic-${k}`} label={RESEARCH_TOPICS.find((x) => x.k === k)?.t ?? k} onRemove={() => R.setFilters((ff) => tog(ff.topics, k))} />)}
          {f.types.map((k) => <ActiveChip key={"y" + k} id={`research-active-type-${k}`} label={RESEARCH_TYPES.find((x) => x.k === k)?.t ?? k} onRemove={() => R.setFilters((ff) => tog(ff.types, k))} />)}
          {f.recency !== "latest" ? <ActiveChip id="research-active-when" label={RESEARCH_RECENCY.find((x) => x.k === f.recency)?.t ?? f.recency} onRemove={() => R.setFilters((ff) => { ff.recency = "latest"; })} /> : null}
          <PressableScale testID="research-active-clear" accessibilityRole="button" accessibilityLabel="Clear all filters" feel="tap"
            onPress={() => R.setFilters((ff) => { ff.topics = []; ff.types = []; ff.recency = "latest"; })} contentStyle={{ minHeight: HIT, justifyContent: "center", paddingHorizontal: SP.xs }}>
            <Text style={[TYPE.caption, { textDecorationLine: "underline", textTransform: "lowercase" }]}>clear all</Text>
          </PressableScale>
        </View>) : null}
      {TOPIC_ON_PAGE ? (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.topics}>
            {RESEARCH_TOPICS.map((x) => <Chip key={x.k} testID={`research-topic-${x.k}`} label={x.t} on={f.topics.includes(x.k)} onPress={() => R.setFilters((ff) => tog(ff.topics, x.k))}>{x.t.toLowerCase()}</Chip>)}
          </ScrollView>
          <LinearGradient pointerEvents="none" colors={["rgba(10,10,10,0)", "#0a0a0a"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 48 }} />
        </View>) : null}
      {list}
      <PressableScale testID="research-saved-link" accessibilityRole="button" onPress={() => setView({ v: "saved" })} scale={false} style={{ marginTop: SP.lg }}>
        <GlassCard blur={false} pad={false}><View style={s.savedLink}><Text style={TYPE.bodyStrong}>Saved research</Text><Chip tone="accent">{String(Object.keys(R.rs.saved).length)}</Chip></View></GlassCard></PressableScale>
      <Text testID="research-asof" style={[TYPE.caption, { paddingHorizontal: GUTTER + SP.xs, marginTop: SP.sm, color: C.faint }]}>{asof}</Text>
      <Button testID="research-check" title="Check for new research" kind="quiet" disabled={R.loading} onPress={() => R.check(true)} />
      <Sheet visible={moreOpen} onClose={() => setMoreOpen(false)} title="filters">
        <GroupLabel label="topic" hint="pick any" />
        <View style={s.wrap}>{RESEARCH_TOPICS.map((x) => <Chip big key={x.k} testID={`${TOPIC_ON_PAGE ? "research-sheet-topic" : "research-topic"}-${x.k}`} label={x.t} on={f.topics.includes(x.k)} onPress={() => R.setFilters((ff) => tog(ff.topics, x.k))}>{x.t.toLowerCase()}</Chip>)}</View>
        <View style={{ height: SP.lg }} />
        <GroupLabel label="type of study" hint="pick any" />
        <View style={s.wrap}>{RESEARCH_TYPES.map((x) => <Chip big key={x.k} testID={`research-type-${x.k}`} label={x.t} on={f.types.includes(x.k)} onPress={() => R.setFilters((ff) => tog(ff.types, x.k))}>{x.t.toLowerCase()}</Chip>)}</View>
        <View style={{ height: SP.lg }} />
        <GroupLabel label="published" hint="pick one" />
        <Segmented compact value={f.recency} items={RESEARCH_RECENCY.map((x) => ({ id: x.k, label: RECENCY_SHORT[x.k] || x.t.toLowerCase(), testID: `research-when-${x.k}`, onPress: () => R.setFilters((ff) => { ff.recency = x.k; }) }))} />
        <View style={{ flexDirection: "row", gap: SP.sm, marginTop: SP.lg }}>
          <View style={{ flex: 0.4 }}>{any ? <Button testID="research-clear" title="clear" kind="quiet" onPress={() => R.setFilters((ff) => { ff.topics = []; ff.types = []; ff.recency = "latest"; })} /> : null}</View>
          <View style={{ flex: 1 }}><Button flat testID="research-sheet-done" title={`show ${shownN} paper${shownN === 1 ? "" : "s"}`} onPress={() => setMoreOpen(false)} /></View>
        </View>
      </Sheet>
    </>);
  }
  return body(content, "Research", !!onBack);
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: GUTTER, paddingBottom: SP.sm, gap: SP.md },
  backBtn: { width: HIT, height: HIT, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: GLASS.regular.tint, borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border },
  back: { fontFamily: FONT, fontSize: 30, color: C.text, lineHeight: 34, marginTop: -3 },
  title: { ...TYPE.title, flexShrink: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, paddingHorizontal: GUTTER, marginBottom: SP.md },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: SP.xs, marginBottom: SP.sm },
  searchRow: { flexDirection: "row", alignItems: "center", gap: SP.sm, paddingHorizontal: GUTTER, marginTop: SP.sm, marginBottom: SP.md },
  inputWrap: { flex: 1, borderRadius: R.pill, backgroundColor: GLASS.thin.tint, borderWidth: 1, borderColor: GLASS.regular.border, borderCurve: "continuous" },
  input: { ...TYPE.body, color: C.text, minHeight: 48, paddingHorizontal: SP.lg },
  rim: { borderRadius: R.pill, borderCurve: "continuous", padding: 1.5 },
  filterBtn: { minHeight: 45, borderRadius: R.pill, borderCurve: "continuous", paddingHorizontal: SP.lg, alignItems: "center", justifyContent: "center", backgroundColor: "#0a0a0a" },
  topics: { gap: SP.sm, paddingHorizontal: GUTTER, paddingVertical: SP.xs, alignItems: "center" },
  paper: { flexDirection: "row" },
  pt: { ...TYPE.bodyStrong, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  save: { width: HIT + SP.xs, minHeight: HIT, alignItems: "center", justifyContent: "flex-start", paddingTop: SP.md },
  read: { ...TYPE.body, lineHeight: 25, color: C.text },
  dt: { ...TYPE.title, marginBottom: SP.sm },
  savedLink: { flexDirection: "row", justifyContent: "space-between", minHeight: 56, alignItems: "center", paddingHorizontal: SP.lg },
});

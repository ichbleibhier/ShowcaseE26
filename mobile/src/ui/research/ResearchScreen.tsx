/* RESEARCH ON THE PHONE (web: viewResearch, researchDetailHTML, researchSavedHTML). One
   screen with three views — the feed, a paper, and Saved/Read — as on the web. Papers are
   public and read from the offline copy; what is the reader's own (saved, read, seen,
   filters) lives in the synced state. Personalised picks are not here. */
import { useTabInset } from "../inset";
import { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Card } from "../kit";
import { C, FONT, T } from "../theme";
import {
  RESEARCH_PAGE, RESEARCH_FRESH_MS, RESEARCH_RECENCY, RESEARCH_TOPICS, RESEARCH_TYPES, byline, filterList, relTime, safeUrl,
  search, sortFeed, typeLabel, waitWords, type Paper,
} from "./model";
import { useResearch } from "./useResearch";
import { GlassHero } from "../glass/GlassHero";
import { WebCard, W } from "../look2/parts";

import { FS, R, SP } from "../tokens";
type View_ = { v: "feed" } | { v: "saved" } | { v: "paper"; id: string };

function Chip({ label, on, onPress, id }: { label: string; on: boolean; onPress: () => void; id: string }) {
  return (
    <Pressable testID={id} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }}
      style={[s.chip, on && s.chipOn]}><Text style={[s.chipT, on && { color: C.bg }]}>{label}</Text></Pressable>
  );
}
function Note({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <Card>
      <Text style={T.h2} accessibilityRole="header">{title}</Text>
      <Text style={[T.small, { marginTop: SP.xs }]}>{body}</Text>
      {onRetry ? <Button testID="research-retry" title="Try again" kind="quiet" onPress={onRetry} /> : null}
    </Card>
  );
}
function PaperCard({ p, saved, read, isNew, onOpen, onSave }: { p: Paper; saved: boolean; read: boolean; isNew: boolean; onOpen: () => void; onSave: () => void }) {
  const hasSum = !!(p.whatTheyStudied && p.whatTheyFound);
  const who = byline(p);
  return (
    <WebCard pad={false} style={StyleSheet.flatten([s.paper, read ? { opacity: 0.7 } : {}]) as object}>
      <Pressable testID={`research-paper-${p.id}`} onPress={onOpen} accessibilityRole="button"
        accessibilityLabel={`${p.title}. ${who ? who + ". " : ""}${typeLabel(p.type).toLowerCase()}.${isNew ? " New." : ""}${read ? " Read." : ""}`}
        style={{ flex: 1 }}>
        <Text style={s.pt}>{p.title}</Text>
        <Text style={[T.small, s.meta]}>{who ? who + " · " : ""}{typeLabel(p.type)}{isNew ? " · NEW" : ""}</Text>
        {hasSum ? null : <Text style={[T.small, { marginTop: SP.sm }]}>Summary in progress. The paper itself is inside.</Text>}
      </Pressable>
      <Pressable testID={`research-save-${p.id}`} onPress={onSave} accessibilityRole="button" accessibilityLabel={saved ? "Saved, tap to remove" : "Save this paper"}
        accessibilityState={{ selected: saved }} hitSlop={8} style={s.save}>
        <Text style={{ color: saved ? C.warn : C.dim, fontSize: FS.title }}>{saved ? "★" : "☆"}</Text>
      </Pressable>
    </WebCard>
  );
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

  const body = (children: React.ReactNode, title: string, back = true) => (
    <ScrollView testID="research-screen" style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: tabInset }}
      keyboardShouldPersistTaps="handled" contentOffset={{ x: 0, y: view.v === "feed" ? scroll : 0 }} onScrollEndDrag={(e) => view.v === "feed" && setScroll(e.nativeEvent.contentOffset.y)}>
      {view.v === "feed" && heroN > 0 ? <View style={{ marginTop: -(insets.top + 8) }}><View style={{ paddingTop: insets.top }}>
        <GlassHero scene="history" text={String(heroN)} label={`Research, ${heroN} ${heroN === 1 ? "paper" : "papers"}`} top={{ title: "research", right: `${heroN} ${heroN === 1 ? "paper" : "papers"}` }} /></View></View> : null}
      {view.v === "feed" && heroN > 0 ? null : <View style={s.head}>
        {back && (onBack || view.v !== "feed") ? (
          <Pressable testID="research-back" accessibilityRole="button" accessibilityLabel={view.v === "paper" ? "Back to Research" : view.v === "saved" ? "Back to Research" : "Back"} hitSlop={10}
            onPress={() => (view.v === "feed" ? onBack?.() : setView({ v: "feed" }))}><Text style={s.back}>‹</Text></Pressable>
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
    const meta = [p.journal, p.published, typeLabel(p.type)].filter(Boolean).join(" · ");
    const Sec = ({ label, text }: { label: string; text?: string }) => text ? (<View style={s.sec}><Text style={T.label}>{label}</Text><Text style={[T.body, { marginTop: SP.xs }]}>{text}</Text></View>) : null;
    const lim = Array.isArray(p.limitations) ? p.limitations.filter(Boolean) : [];
    const url = safeUrl(p.url);
    return body(
      <View style={{ paddingHorizontal: SP.lg }}>
        <Text style={s.dt} accessibilityRole="header">{p.title}</Text>
        {by ? <Text style={T.small}>{by}</Text> : null}
        <Text style={T.small}>{meta}</Text>
        {p.quickTakeaway ? (<Card style={{ marginHorizontal: 0, marginTop: SP.lg }}><Text style={T.label}>Quick takeaway</Text><Text style={[T.body, { marginTop: SP.xs }]}>{p.quickTakeaway}</Text></Card>)
          : (<View style={{ marginTop: SP.lg }}><Note title="No summary yet" body="This paper is verified and listed, but its plain-English summary either hasn't been written yet or didn't pass its accuracy check. The original is linked below." /></View>)}
        <Sec label="What they studied" text={p.whatTheyStudied} />
        <Sec label="Participants" text={p.participants} />
        <Sec label="What they found" text={p.whatTheyFound} />
        <Sec label="What this means for lifters" text={p.forLifters} />
        {lim.length ? (<View style={s.sec}><Text style={T.label}>Limitations</Text>{lim.map((x, i) => <Text key={i} style={[T.body, { marginTop: SP.xs }]}>• {x}</Text>)}</View>)
          : p.quickTakeaway ? <Sec label="Limitations" text="Not listed for this paper. Read the original before acting on it." /> : null}
        {url ? (<>
          <Button testID="research-original" title="Original paper →" onPress={() => { Linking.openURL(url).catch(() => {}); }} />
          {p.doi ? <Text style={[T.small, { textAlign: "center" }]} selectable>{p.doi}</Text> : null}
        </>) : null}
        <View style={{ flexDirection: "row", gap: SP.sm, marginTop: SP.sm }}>
          <View style={{ flex: 1 }}><Button testID="research-save" title={saved ? "Saved" : "Save"} kind="quiet" onPress={() => R.toggleSave(p.id)} /></View>
          <View style={{ flex: 1 }}><Button testID="research-read" title={read ? "Read" : "Mark as read"} kind="quiet" onPress={() => R.markRead(p.id)} /></View>
          <View style={{ flex: 1 }}><Button testID="research-share" title="Share" kind="quiet" onPress={() => { Share.share({ title: p.title, message: [p.title, p.quickTakeaway || "", p.url || ""].filter(Boolean).join("\n\n") }).catch(() => {}); }} /></View>
        </View>
        <Text style={[T.small, { marginTop: SP.lg }]}>Summaries are written by AI from the paper and checked against it. Always see the original for the full picture. Not medical advice.</Text>
      </View>, "Paper");
  }

  /* ---------- saved / read ---------- */
  if (view.v === "saved") {
    const pick = (m: Record<string, number>) => papers.filter((p) => p && m[p.id]).sort((a, b) => (m[b.id] || 0) - (m[a.id] || 0));
    const sv = pick(R.rs.saved), rd = pick(R.rs.read), list = savedTab === "read" ? rd : sv;
    return body(<>
      <View style={s.chips}>
        <Chip id="research-tab-saved" label={`Saved${sv.length ? " (" + sv.length + ")" : ""}`} on={savedTab === "saved"} onPress={() => setSavedTab("saved")} />
        <Chip id="research-tab-read" label={`Read${rd.length ? " (" + rd.length + ")" : ""}`} on={savedTab === "read"} onPress={() => setSavedTab("read")} />
      </View>
      {list.length ? list.map((p) => <PaperCard key={p.id} p={p} saved={!!R.rs.saved[p.id]} read={!!R.rs.read[p.id]} isNew={false}
        onOpen={() => { R.markSeen(p.id); setView({ v: "paper", id: p.id }); }} onSave={() => R.toggleSave(p.id)} />)
        : <Note title={savedTab === "read" ? "Nothing marked as read yet" : "Nothing saved yet"} body="Tap the bookmark on any paper and it will be here, readable offline." />}
    </>, "Saved research");
  }

  /* ---------- the feed ---------- */
  const n = papers.length;
  let content: React.ReactNode;
  if (!R.loaded || (!n && R.loading)) {
    content = <Text testID="research-loading" accessibilityLiveRegion="polite" style={[T.small, { paddingHorizontal: SP.lg }]}>Loading research</Text>;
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
    const card = (p: Paper) => <PaperCard key={p.id} p={p} saved={!!R.rs.saved[p.id]} read={!!R.rs.read[p.id]} isNew={!R.rs.seen[p.id]}
      onOpen={() => { R.markSeen(p.id); setView({ v: "paper", id: p.id }); }} onSave={() => R.toggleSave(p.id)} />;
    const Sec = ({ t }: { t: string }) => <Text style={[T.label, s.secH]} accessibilityRole="header">{t}</Text>;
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
        {fresh.length + rest.length > page.length ? <Button testID="research-more" kind="quiet" title={`Show more ${fresh.length + rest.length - page.length}`} onPress={() => setShown(shown + RESEARCH_PAGE)} /> : null}
        {!sorted.length ? <Note title="Nothing matches those filters" body="Clear one and there will be more to read." /> : null}</>);
    }
    const moreOn = f.types.length + (f.recency !== "latest" ? 1 : 0);
    const any = f.topics.length || f.types.length || f.recency !== "latest";
    const tog = (arr: string[], k: string) => { const i = arr.indexOf(k); if (i > -1) arr.splice(i, 1); else arr.push(k); };
    content = (<>
      <Text style={[T.small, { paddingHorizontal: SP.lg + 4, textTransform: "lowercase", fontSize: 14 }]}>Research Lab · New science for better training.</Text>
      <TextInput testID="research-search" value={q} onChangeText={setQ} placeholder="training to failure, protein, rest periods…" placeholderTextColor={C.faint}
        accessibilityLabel="Search research" returnKeyType="search" autoCorrect={false} autoCapitalize="none" style={s.input} />
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: SP.sm }}>
        <Text style={[T.label, s.flab, { marginTop: 0, marginBottom: 0, paddingRight: 0 }]}>Topic</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: SP.sm, paddingHorizontal: SP.md }}>
          {RESEARCH_TOPICS.map((x) => <Chip key={x.k} id={`research-topic-${x.k}`} label={x.t} on={f.topics.includes(x.k)} onPress={() => R.setFilters((ff) => tog(ff.topics, x.k))} />)}</ScrollView>
      </View>
      <Pressable testID="research-more-filters" accessibilityRole="button" accessibilityState={{ expanded: moreOpen || moreOn > 0 }} onPress={() => setMoreOpen(!moreOpen)} style={{ paddingHorizontal: SP.lg + 4, paddingVertical: SP.md }}>
        <Text style={[T.body, { color: W.ink2 }]}>More filters{moreOn ? ` · ${moreOn} on` : ""}  ›</Text></Pressable>
      {moreOpen || moreOn ? (<>
        <Text style={[T.label, s.flab]}>Type</Text>
        <View style={s.chips}>{RESEARCH_TYPES.map((x) => <Chip key={x.k} id={`research-type-${x.k}`} label={x.t} on={f.types.includes(x.k)} onPress={() => R.setFilters((ff) => tog(ff.types, x.k))} />)}</View>
        <Text style={[T.label, s.flab]}>When</Text>
        <View style={s.chips}>{RESEARCH_RECENCY.map((x) => <Chip key={x.k} id={`research-when-${x.k}`} label={x.t} on={f.recency === x.k} onPress={() => R.setFilters((ff) => { ff.recency = x.k; })} />)}</View>
      </>) : null}
      {any ? <Button testID="research-clear" title="Clear all" kind="quiet" onPress={() => R.setFilters((ff) => { ff.topics = []; ff.types = []; ff.recency = "latest"; })} /> : null}
      {list}
      <Pressable testID="research-saved-link" accessibilityRole="button" onPress={() => setView({ v: "saved" })} style={s.savedLink}>
        <Text style={T.body}>Saved research</Text><Text style={T.body}>{Object.keys(R.rs.saved).length}</Text></Pressable>
      <Text testID="research-asof" style={[T.small, { paddingHorizontal: SP.lg, marginTop: SP.sm }]}>{asof}</Text>
      <Button testID="research-check" title="Check for new research" kind="quiet" disabled={R.loading} onPress={() => R.check(true)} />
    </>);
  }
  return body(content, "Research", !!onBack);
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", paddingHorizontal: SP.lg, paddingBottom: SP.sm, gap: SP.sm },
  back: { fontFamily: FONT, fontSize: 34, color: C.text, lineHeight: 36, paddingRight: SP.sm },
  title: { fontFamily: FONT, fontSize: 34, fontWeight: "700", letterSpacing: -1, color: C.text, flexShrink: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: SP.sm, paddingHorizontal: SP.lg, marginBottom: SP.sm },
  chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: SP.lg, borderRadius: R.pill, borderWidth: 1, borderColor: W.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.text, borderColor: C.text },
  chipT: { fontFamily: FONT, fontSize: FS.meta, color: C.text },
  flab: { paddingHorizontal: SP.lg + 4, marginTop: SP.sm, marginBottom: SP.sm, textTransform: "lowercase", fontSize: 13, fontWeight: "500", letterSpacing: 0, color: W.ink2 },
  input: { fontFamily: FONT, fontSize: 16, color: C.text, backgroundColor: C.card, borderRadius: 28, borderWidth: 1, borderColor: W.line, marginHorizontal: SP.lg, marginVertical: SP.md, paddingHorizontal: SP.lg, minHeight: 48 },
  paper: { flexDirection: "row", padding: SP.lg, marginHorizontal: SP.lg, marginBottom: SP.md },
  meta: { textTransform: "uppercase", letterSpacing: 0.3, color: W.ink2 },
  pt: { fontFamily: FONT, fontSize: FS.strong, fontWeight: "700", color: C.text, marginBottom: SP.sm, lineHeight: 22 },
  save: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  secH: { paddingHorizontal: SP.lg + 4, marginTop: SP.lg, marginBottom: SP.sm, textTransform: "lowercase", fontSize: 13, fontWeight: "500", letterSpacing: 0, color: W.ink2 },
  sec: { marginTop: SP.lg },
  dt: { fontFamily: FONT, fontSize: FS.big, fontWeight: "700", letterSpacing: -0.6, color: C.text, marginBottom: SP.sm, lineHeight: 31 },
  savedLink: { flexDirection: "row", justifyContent: "space-between", minHeight: 48, alignItems: "center", marginHorizontal: SP.lg, marginTop: SP.sm },
});

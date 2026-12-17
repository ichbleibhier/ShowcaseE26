/* SETTINGS > GYMS AND EQUIPMENT (lane H): index.html prefsGymHTML and gymGearHTML. The gyms the
   phone knows, a home gym, rename and forget, and the kit per gym (plates, dumbbell gap, stack
   step, heaviest dumbbell, Smith carriage, bar), falling back to the usual kit. A gym is added by
   typing its name: no location is read and no permission is asked. */
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import { useApp } from "../../state/AppState";
import type { State } from "@element26/core";
import { Button, Card, Label } from "../kit";
import { C, FONT, GLASS, T, TYPE } from "../theme";
import { Chip, ChipRow, Item, Seg } from "./controls";
import { useEdit } from "./useEdit";
import { ConvertSheet } from "../workout/BarSheet";
import { convertApply, convertFacts, CONVERT_LEFT_ALONE, type ConvertFacts } from "../workout/barkit";
import { announce } from "../a11y";
import {
  addGym, BAR_CHOICES, clearGymKit, DB_STEPS, fmtNum, forgetGym, gymBits, gymById, gymHasOwnKit, gymsOf, homeId, kgIn, newId, PLATE_PICK, PLATE_STEPS,
  platesOwned, prefsOf, renameGym, setGymNum, setPref, setUsualNum, STACK_STEPS, toggleGymPlate, toggleHome, toggleUsualPlate, type Gym,
} from "./prefs";

import { FS, R, SP } from "../tokens";
type NumKey = "dbStep" | "dbMax" | "plateStep" | "stackStep" | "smith" | "bar";

/* a typed figure that commits when you leave the box, as the web's onchange does */
function Typed({ label, value, placeholder, onCommit, testID }: { label: string; value: number | null | undefined; placeholder: string; onCommit: (raw: string) => void; testID?: string }) {
  const [t, setT] = useState(value == null ? "" : String(value));
  useEffect(() => { setT(value == null ? "" : String(value)); }, [value]);
  return <TextInput testID={testID} accessibilityLabel={label} value={t} onChangeText={setT} onEndEditing={() => onCommit(t)} onBlur={() => onCommit(t)}
    keyboardType="decimal-pad" placeholder={placeholder} placeholderTextColor={C.faint} style={s.input} />;
}

export function Gyms() {
  const app = useApp();
  const edit = useEdit();
  const st = app.state;
  const kg = kgIn(st);
  const unit = kg ? "kg" : "lb";
  const k = kg ? "kg" : "lb";
  const gs = gymsOf(st);
  const p = prefsOf(st);
  const fmt = (n: number) => fmtNum(n) + " " + unit;
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState("");
  /* THE OLD NUMBERS, AFTER THE CONVENTION CHANGES (index.html openBarModeConvert). Switching between
     "bar and plates" and "plates only" does not change what was lifted, only the number written for
     it, so everything already written is offered the same change. */
  const [convert, setConvert] = useState<{ facts: ConvertFacts; state: State; to: string; from: string } | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [rename, setRename] = useState("");
  /* the gym the kit section is about: the one picked, else home, else the first */
  const g: Gym | null = gymById(st, sel) || gymById(st, homeId(st)) || gs[0] || null;
  const home = gymById(st, homeId(st));
  const usual = home || gs.slice().sort((a, b) => (b.n || 0) - (a.n || 0))[0] || null;

  const doAdd = () => {
    const name = adding.trim();
    edit((x) => addGym(x, name, newId(), Date.now()), (name || "My gym") + " added");
    setAdding("");
  };
  const confirmForget = (x: Gym) => Alert.alert("Forget " + x.name + "?",
    "The place and the bar weights you set there are deleted. Sessions already logged there keep the name on them. Nothing in your history is changed or removed.",
    [{ text: "Keep it", style: "cancel" }, { text: "Forget it", style: "destructive", onPress: () => { edit((s) => forgetGym(s, x.id), x.name + " forgotten"); if (sel === x.id) setSel(null); } }]);
  const gnum = (key: NumKey, word: string) => (raw: string) => g && edit((s) => setGymNum(s, g.id, key, raw), word + " at " + g.name + " saved");
  const stepRow = (label: string, key: "dbStep" | "plateStep" | "stackStep", steps: number[], usualV: number | null | undefined) => {
    if (!g) return null;
    const own = (g as any)[key] as number | undefined;
    const shown = own != null ? own : usualV;
    const inList = steps.some((v) => v === shown);
    return (
      <Item title={label} say={own != null ? "Set for this gym." : shown ? "Inherited from your usual kit (" + fmt(shown) + "). Change it here and this gym keeps its own." : "Not set here or in your usual kit."}>
        <ChipRow>
          {steps.map((v) => <Chip key={v} testID={"gym-" + key + "-" + v} title={fmtNum(v)} on={shown === v} onPress={() => edit((s) => setGymNum(s, g.id, key, v), label + " at " + g.name + ": " + fmt(v))} />)}
        </ChipRow>
        <Typed testID={"gym-" + key + "-typed"} label={label + ", typed"} value={own != null && !inList ? own : null} placeholder={"Other, in " + unit} onCommit={gnum(key, label)} />
      </Item>);
  };

  const plates = g && Array.isArray(g.plates) && g.plates.length ? g.plates : null;
  const shownPlates = plates || platesOwned(p);
  const barW = p.barWeight == null ? null : Number(p.barWeight);
  const bars = BAR_CHOICES[k];
  return (<>
    <Card>
      <Label>Where you train</Label>
      {gs.length ? (<>
        <Text style={T.body} testID="gym-count">{gs.length} {gs.length === 1 ? "gym" : "gyms"} Element 26 knows</Text>
        <Text style={[T.small, { marginBottom: SP.sm }]}>{usual ? "Your usual is " + usual.name + (usual.n ? ", where " + usual.n + " of your sessions happened." : ".") : "None of them is marked as your usual yet."}</Text>
      </>) : <Text style={[T.small, { marginBottom: SP.sm }]}>No gyms yet. Add the room you lift in and Element 26 files each session under it.</Text>}
      {gs.map((x) => {
        const isHome = homeId(st) === x.id;
        const bits = gymBits(st, x, fmt);
        return (
          <View key={x.id} style={s.gym} testID={"gym-" + x.id}>
            {renaming === x.id ? (<>
              <TextInput testID="gym-rename-input" accessibilityLabel="Rename gym" value={rename} onChangeText={setRename} maxLength={40} autoFocus style={s.input} />
              <ChipRow>
                <Chip testID="gym-rename-save" title="Save" onPress={() => { if (!rename.trim()) return; edit((z) => renameGym(z, x.id, rename), "Renamed"); setRenaming(null); }} />
                <Chip testID="gym-rename-cancel" title="Cancel" onPress={() => setRenaming(null)} />
              </ChipRow>
            </>) : (<>
              <Text style={TYPE.bodyStrong}>{x.name}</Text>
              <Text style={T.small}>{bits.length ? bits.join(" · ") : "not trained at yet"}</Text>
              <ChipRow>
                <Chip testID={"gym-home-" + x.id} on={isHome} title={isHome ? "★ Home" : "☆ Home"} label={isHome ? "Stop treating " + x.name + " as home" : "Make " + x.name + " my home gym"}
                  onPress={() => edit((z) => toggleHome(z, x.id), isHome ? x.name + " is no longer your home gym" : x.name + " is your home gym")} />
                <Chip testID={"gym-kit-" + x.id} title="Equipment" label={"Equipment at " + x.name} on={g?.id === x.id} onPress={() => setSel(x.id)} />
                <Chip testID={"gym-ren-" + x.id} title="Rename" label={"Rename " + x.name} onPress={() => { setRename(x.name); setRenaming(x.id); }} />
                <Chip testID={"gym-del-" + x.id} title="Forget" label={"Forget " + x.name} onPress={() => confirmForget(x)} />
              </ChipRow>
            </>)}
          </View>);
      })}
      {gs.length ? <Text style={[T.small, { marginTop: SP.xs }]}>{home
        ? "★ marks your home gym, " + home.name + ". Sessions logged before you set gyms up carry no gym at all, and those are read as " + home.name + ", shown as \"" + home.name + " (assumed)\", so you can see where the app is guessing."
        : "No home gym set. Tap ☆ on the one you train at most, and sessions logged before you set gyms up will be read as that gym rather than as nowhere."}</Text> : null}
      <Text style={[TYPE.bodyStrong, { marginTop: SP.lg }]}>Add a gym</Text>
      <Text style={T.small}>Just a label, so sessions logged here say where they were. Type the name: the phone never reads your location for this.</Text>
      <TextInput testID="gym-add-input" accessibilityLabel="Gym name" value={adding} onChangeText={setAdding} maxLength={40} placeholder="e.g. home gym" placeholderTextColor={C.faint} style={s.input} />
      <Button testID="gym-add" kind="quiet" title="Add this gym" onPress={doAdd} />
    </Card>

    {g ? (
      <Card>
        <Label>{"Kit at " + g.name}</Label>
        <Text style={T.small}>{plates ? "What this room has. Element 26 only suggests a weight you could load here."
          : "This gym has not been given its own kit, so it uses your usual. Change anything below and " + g.name + " keeps its own from then on."}</Text>
        <Item title={"Plates at " + g.name} say={shownPlates.length ? "One on each end, so the smallest change is two of the smallest: " + fmt(Math.min(...shownPlates) * 2) + "."
          : "Nothing ticked here or in your usual kit, so a suggested weight can land on a number this rack cannot make."}>
          <ChipRow>
            {PLATE_PICK[k].map((v) => <Chip key={v} testID={"gym-plate-" + v} title={fmtNum(v)} on={shownPlates.indexOf(v) > -1} label={fmtNum(v) + " " + unit + " plates"}
              onPress={() => edit((z) => toggleGymPlate(z, g.id, v), (shownPlates.indexOf(v) > -1 ? "No " + fmtNum(v) + "s at " : fmtNum(v) + "s at ") + g.name)} />)}
          </ChipRow>
        </Item>
        {shownPlates.length ? null : stepRow("Smallest plate, one side", "plateStep", PLATE_STEPS[k], p.plateStep)}
        {stepRow("Gap from one dumbbell to the next", "dbStep", DB_STEPS[k], p.dbStep)}
        {stepRow("What a cable or machine stack moves in", "stackStep", STACK_STEPS[k], p.stackStep)}
        <Item title="Heaviest dumbbell on the rack" say="A rack that ends there makes every suggestion past it a weight that is not in the building. Told, Element 26 stops there.">
          <Typed testID="gym-dbMax" label="Heaviest dumbbell on the rack" value={g.dbMax} placeholder={p.dbMax != null ? fmtNum(p.dbMax) + ", your usual" : "not set"} onCommit={gnum("dbMax", "Heaviest dumbbell")} />
        </Item>
        <Item title="What the empty Smith carriage weighs" say={"They run from about " + (kg ? "3" : "6") + " to " + (kg ? "10" : "25") + "+ " + unit + " depending on the machine, and every warm-up and comparison comes off it."}>
          <Typed testID="gym-smith" label="What the empty Smith carriage weighs" value={g.smith} placeholder={p.smithWeight != null ? fmtNum(p.smithWeight) + ", your usual" : "not set"} onCommit={gnum("smith", "Smith carriage")} />
        </Item>
        <Item title="What a straight barbell weighs here" say="Only used where you write the bar into the number.">
          <Typed testID="gym-bar" label="What a straight barbell weighs here" value={g.bar} placeholder={p.barWeight != null ? fmtNum(p.barWeight) + ", your usual" : "not set"} onCommit={gnum("bar", "Bar")} />
        </Item>
        <Button testID="gym-kit-clear" kind="quiet" title={"Use my usual kit at " + g.name} disabled={!gymHasOwnKit(g)}
          onPress={() => edit((z) => clearGymKit(z, g.id), g.name + " uses your usual kit")} />
      </Card>
    ) : null}

    <Card>
      <Label>{gs.length ? "Your usual kit, what a gym falls back to" : "Your kit"}</Label>
      <Text style={T.small}>{gs.length ? "Used by any gym that has not named its own, and by anything asked with no gym at all." : "No gyms saved yet, so this is what every suggestion is worked out from. Add a gym and anything different about it overrides these."}</Text>
      <Item title="The number you write down for a barbell" say="Either way it is the whole load, never one side. Same for a Smith machine.">
        <Seg label="Bar in the number" testID="barmode" value={p.barMode === "plates" ? "plates" : "total"} onPick={(v) => {
            const from = p.barMode === "plates" ? "plates" : "total";
            void edit((z) => {
              const next = setPref(z, "barMode", v);
              if (v !== from) { const f = convertFacts(next, app.active, Date.now(), v, from); if (f) setConvert({ facts: f, state: next, to: v, from }); }
              return next;
            }, v === "total" ? "Bar and plates" : "Plates only");
          }}
          opts={[{ v: "total", t: "Bar + plates", d: "A " + (barW ?? (kg ? 20 : 45)) + " " + unit + " bar with a " + (kg ? 20 : 45) + " on each end is " + ((barW ?? (kg ? 20 : 45)) + (kg ? 40 : 90)) + "." },
            { v: "plates", t: "Plates only", d: "The same bar is " + (kg ? 40 : 90) + ", the plates with the bar left out." }]} />
      </Item>
      {p.barMode !== "plates" ? (
        <Item title="Your bar weighs" say="Warm-up percentages come off this, and so does every load the app works out for you.">
          <ChipRow>
            {bars.map((v) => <Chip key={v} testID={"bar-" + v} title={v + " " + unit} on={barW === v} onPress={() => edit((z) => setUsualNum(z, "barWeight", v), "Bar " + v + " " + unit)} />)}
            <Chip testID="bar-none" title="Rather not say" on={barW == null} onPress={() => edit((z) => setUsualNum(z, "barWeight", null), "Bar weight not set")} />
          </ChipRow>
          <Typed testID="bar-typed" label="What your bar weighs, typed" value={barW != null && bars.indexOf(barW) < 0 ? barW : null} placeholder={"Something else, in " + unit} onCommit={(r) => edit((z) => setUsualNum(z, "barWeight", r), "Bar weight saved")} />
        </Item>) : null}
      <Item title="The plates you have, each side" say={platesOwned(p).length ? "A bar takes one on each end, so the smallest change is two of the smallest: " + fmt(Math.min(...platesOwned(p)) * 2) + "."
        : "Nothing ticked and no step remembered, so a suggested weight can land on a number your rack cannot make."}>
        <ChipRow>
          {PLATE_PICK[k].map((v) => <Chip key={v} testID={"usual-plate-" + v} title={fmtNum(v)} on={platesOwned(p).indexOf(v) > -1} label={fmtNum(v) + " " + unit + " plates"}
            onPress={() => edit((z) => toggleUsualPlate(z, v), "Plates updated")} />)}
        </ChipRow>
      </Item>
      {([["The gap from one dumbbell to the next on the rack", "dbStep", DB_STEPS[k]], ["What a cable or machine stack moves in", "stackStep", STACK_STEPS[k]]] as const).map(([label, key, steps]) => (
        <Item key={key} title={label}>
          <ChipRow>{steps.map((v) => <Chip key={v} testID={"usual-" + key + "-" + v} title={fmtNum(v)} on={p[key] === v} onPress={() => edit((z) => setUsualNum(z, key, v), label + ": " + fmt(v))} />)}</ChipRow>
          <Typed testID={"usual-" + key + "-typed"} label={label + ", typed"} value={p[key] != null && (steps as readonly number[]).indexOf(p[key]) < 0 ? p[key] : null} placeholder={"Other, in " + unit} onCommit={(r) => edit((z) => setUsualNum(z, key, r), label + " saved")} />
        </Item>))}
      <Item title="What the empty Smith machine carriage weighs">
        <Typed testID="usual-smith" label="What the empty Smith carriage weighs" value={p.smithWeight} placeholder={(kg ? "10" : "25") + " if you leave it blank"} onCommit={(r) => edit((z) => setUsualNum(z, "smithWeight", r), "Smith carriage saved")} />
      </Item>
    </Card>
    {convert ? <ConvertSheet facts={convert.facts}
      onGo={() => { const c = convert; setConvert(null);
        const r = convertApply(c.state, app.active, Date.now(), c.to, c.from);
        void app.replaceState(() => r.state); announce(r.said, { queue: true }); }}
      onLeave={() => { setConvert(null); announce(CONVERT_LEFT_ALONE, { queue: true }); }} /> : null}
  </>);
}
const s = StyleSheet.create({
  gym: { padding: SP.md, marginBottom: SP.sm, borderRadius: R.inner, borderCurve: "continuous", backgroundColor: GLASS.thin.tint, borderWidth: StyleSheet.hairlineWidth, borderColor: GLASS.regular.border },
  input: { minHeight: 48, borderRadius: R.inner, borderCurve: "continuous", borderWidth: 1, borderColor: GLASS.regular.border, backgroundColor: GLASS.thin.tint, color: C.text, paddingHorizontal: SP.md, fontFamily: FONT, fontSize: FS.strong, marginVertical: SP.sm },
});

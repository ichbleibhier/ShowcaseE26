/* THE GLOSSARY ON THE PHONE (index.html openGlossary). A list of the words the app uses, and behind
   each one the web's own entry. The web opens a term from the word itself, anywhere it is written;
   a phone's text is not clickable the same way, so the list is the way in, and a screen that wants
   to send somebody to one term opens GlossarySheet with that id. */
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, PressableScale, Sheet } from "../kit";
import { E, ETYPE } from "../theme";
import { SP, R } from "../tokens";
import { HairlineRow } from "../editorial";
import { terms, termBlocks, termTitle, type Block } from "./glossary";

function Para({ b }: { b: Block }) {
  return (
    <Text style={[b.lead ? ETYPE.bodyStrong : ETYPE.callout, { marginBottom: SP.md }]}>
      {b.item ? "\u00b7  " : ""}
      {b.runs.map((r, i) => <Text key={i} style={r.bold ? ETYPE.bodyStrong : undefined}>{r.text}</Text>)}
    </Text>
  );
}

/* One term, open. `id` null means the list. */
export function GlossarySheet({ id, onClose }: { id: string; onClose: () => void }) {
  const blocks = termBlocks(id);
  const title = termTitle(id) || "This word";
  return (
    <Sheet visible onClose={onClose} testID="glossary-term" title={title}>
      <ScrollView style={{ maxHeight: 420 }}>
        {blocks.length ? blocks.map((b, i) => <Para key={i} b={b} />)
          : <Text style={ETYPE.callout}>There is no entry for this word yet.</Text>}
      </ScrollView>
      <View style={{ marginTop: SP.sm }}>
        <Button testID="glossary-got-it" title="Got it" onPress={onClose} />
      </View>
    </Sheet>
  );
}

/* The list, and the term it opens. This is what a Settings row shows. */
export function GlossaryList({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const list = terms();
  return (
    <>
      <Sheet visible={visible && !open} onClose={onClose} testID="glossary-list" title="Words this app uses"
        sub="Every number the app shows you has a definition behind it, with the reasoning rather than a one line gloss.">
        <ScrollView style={{ maxHeight: 440 }}>
          {list.map((t, i) => (
            <HairlineRow key={t.id} testID={`glossary-${t.id}`} label={t.title} last={i === list.length - 1}
              spoken={`${t.title}. Opens the definition`} onPress={() => setOpen(t.id)} />
          ))}
        </ScrollView>
      </Sheet>
      {open ? <GlossarySheet id={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

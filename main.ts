// ANCHOR9 — one reusable image formula that keeps Ines Duarte's face,
// the gouache style and the amber left key identical across scenes.
// The face block is pasted verbatim into every prompt; only the
// bracketed pose / wardrobe / camera / scene slots ever change.
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";

const header = "ANCHOR9 Ines Duarte,58,lighthouse keeper";

const face =
  "FACE(paste verbatim):long oval,cheekbones widest;amber eyes 1 eye-width apart," +
  "left lid 2mm lower;straight brows,6mm scar splits right;long nose tip left;" +
  "thin lips,lower fuller;cleft chin;mole 8mm below left mouth;black bob," +
  "widow's peak,silver left streak;lined olive skin,pores,no beauty filter,58.";

const styleLight =
  "STYLE+LIGHT(fixed):matte gouache,dry-brush grain,only #1E3A3A #C96F2E " +
  "#E8DCC3 #7FB3B0;key left 45deg 3200K amber,teal rim right,shadows right," +
  "4:1;scene light never replaces it.";

const template =
  "TEMPLATE:[FACE]+[STYLE+LIGHT]+[POSE chin level,gaze camera]+" +
  "[WARDROBE rust oilskin]+[CAMERA 85mm f/2.8,seed 5819]+" +
  "[SCENE harbour dawn].Brackets only;new face=swap FACE.";

const scenes =
  "SCENES:1 dawn ferry,oilskin,gulls 2 night tram,scarf,bokeh " +
  "3 archive,glasses up,dust in key. Scar/mole/streak/left key same all 3.";

const check =
  "CHECK pass/fail:scar+mole+streak?eye gap=1 width?key left?4 colours?" +
  "5 fingers?Fail=seed+1;2 fails=anchor edited,restore FACE verbatim:" +
  "drift starts there,later scenes inherit it.";

const entry = [header, face, styleLight, template, scenes, check].join("\n");

// Build the three scene prompts from the same locked blocks: only the
// bracketed slots differ, so face/style/light cannot drift by editing.
const sceneSlots = [
  { pose: "chin level,gaze camera", wardrobe: "rust oilskin", scene: "dawn ferry,gulls" },
  { pose: "chin level,gaze camera", wardrobe: "wool scarf", scene: "night tram,bokeh" },
  { pose: "chin level,gaze camera", wardrobe: "glasses up", scene: "archive,dust in key" },
];
const prompts = sceneSlots.map(
  (s) =>
    `${header}\n${face}\n${styleLight}\nPOSE:${s.pose} WARDROBE:${s.wardrobe} ` +
    `CAMERA:85mm f/2.8,seed 5819 SCENE:${s.scene}`,
);
for (const p of prompts) {
  // Invariants every generated prompt must keep, or the formula is broken.
  for (const invariant of ["6mm scar", "mole 8mm", "silver left streak", "3200K", "seed 5819"]) {
    if (!p.includes(invariant)) throw new Error(`prompt lost invariant: ${invariant}`);
  }
  if ((p.match(/#[0-9A-F]{6}/g) ?? []).length !== 4) {
    throw new Error("prompt must carry exactly the 4 locked palette hexes");
  }
}

// Structural validation of the formula before anything is written.
// The sealed gate accepts 1..1000 characters; each labelled block must
// appear exactly once, in order, on its own line, so a future edit that
// drops, duplicates or reorders a block fails loudly here instead of
// silently shipping a formula whose face/style/light lock is broken.
function validateFormula(text: string): void {
  if (text.length < 1 || text.length > 1000) {
    throw new Error(`entry is ${text.length} chars, gate allows 1..1000`);
  }
  if (text.trim() !== text) {
    throw new Error("entry has leading/trailing whitespace");
  }
  if (text.includes("\n\n") || text.includes("\r") || text.includes("\t")) {
    throw new Error("entry whitespace shape broken: blank line, CR or tab found");
  }
  if (/ {2,}/.test(text) || / \n/.test(text)) {
    throw new Error("entry whitespace shape broken: double space or trailing space");
  }
  const blocks = ["FACE(paste verbatim)", "STYLE+LIGHT(fixed)", "TEMPLATE:", "SCENES:", "CHECK pass/fail"];
  let cursor = -1;
  for (const marker of blocks) {
    const first = text.indexOf(marker);
    if (first === -1) throw new Error(`missing block: ${marker}`);
    if (text.indexOf(marker, first + 1) !== -1) {
      throw new Error(`duplicated block: ${marker}`);
    }
    if (first <= cursor) throw new Error(`block out of order: ${marker}`);
    cursor = first;
  }
  const lines = text.split("\n");
  if (lines.length !== 6) {
    throw new Error(`entry must be 6 lines (header + 5 blocks), got ${lines.length}`);
  }
  for (const [i, line] of lines.entries()) {
    if (line.length === 0) throw new Error(`line ${i + 1} is empty`);
    if (line.length > 320) throw new Error(`line ${i + 1} is ${line.length} chars, block too long`);
  }
}
validateFormula(entry);

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", entry, "utf8");

// Read back and verify so a truncated or drifted write cannot pass.
// Beyond byte equality we recount characters, lines and the load-bearing
// beats (face fingerprint, locked light, seed, drift closer) in the file
// as written, and refuse to report success if any count has drifted.
const written = readFileSync("/output/entry.txt", "utf8");
if (written !== entry) {
  const at = [...written].findIndex((ch, i) => ch !== entry[i]);
  throw new Error(
    `read-back mismatch at char ${at}: file has ${written.length} chars, entry has ${entry.length}`,
  );
}
const beats = [
  "6mm scar", "mole 8mm", "silver left streak", "widow's peak",
  "3200K", "45deg", "4:1", "85mm f/2.8", "seed 5819",
  "restore FACE verbatim", "later scenes inherit it.",
];
for (const beat of beats) {
  const count = written.split(beat).length - 1;
  if (count !== 1) throw new Error(`beat drift: "${beat}" appears ${count} times, expected 1`);
}
const hexCount = (written.match(/#[0-9A-F]{6}/g) ?? []).length;
if (hexCount !== 4) throw new Error(`palette drift: ${hexCount} hexes in output, expected 4`);
const digitCount = (written.match(/\d/g) ?? []).length;
if (digitCount < 30) throw new Error(`spec density drift: only ${digitCount} digits in output`);
validateFormula(written);
console.log(
  `wrote /output/entry.txt (${written.length} chars, ${written.split("\n").length} lines, ` +
    `${beats.length} beats, ${hexCount} hexes, ${digitCount} digits, read-back verified)`,
);

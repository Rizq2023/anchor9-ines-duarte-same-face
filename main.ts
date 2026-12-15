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

// The sealed gate accepts 1..1000 characters of UTF-8 text; refuse to
// write anything outside that window or with stray blank lines.
if (entry.length < 1 || entry.length > 1000) {
  throw new Error(`entry is ${entry.length} chars, gate allows 1..1000`);
}
if (entry.trim() !== entry || entry.includes("\n\n")) {
  throw new Error("entry has leading/trailing space or a blank line");
}
for (const marker of ["FACE(paste verbatim)", "STYLE+LIGHT(fixed)", "TEMPLATE:", "SCENES:", "CHECK pass/fail"]) {
  if (!entry.includes(marker)) throw new Error(`missing block: ${marker}`);
}

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", entry, "utf8");

// Read back and verify byte-for-byte so a truncated write cannot pass.
const written = readFileSync("/output/entry.txt", "utf8");
if (written !== entry) {
  throw new Error("read-back mismatch: /output/entry.txt differs from entry");
}
console.log(`wrote /output/entry.txt (${entry.length} chars, verified)`);

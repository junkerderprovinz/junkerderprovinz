/**
 * Generates the GitHub profile banners as light and dark pairs whose background
 * matches GitHub's canvas (#ffffff, #0d1117), so they show no edge:
 *
 *   profile-banner.{svg,png} / profile-banner-dark.{svg,png}   hero: lettering and claim
 *   section-<slug>.{svg,png} / section-<slug>-dark.{svg,png}    slim section headers
 *   footer-knight.{svg,png} / footer-knight-dark.{svg,png}      the knight above the donation buttons
 *
 * The README's <picture> elements point at the SVGs, because hero and knight are animated;
 * the PNGs are a still fallback. Text is converted to paths with opentype.js, so the
 * SVGs need no font. Deps (global): opentype.js, @resvg/resvg-js.
 * The lettering and the section titles are set in Bree Serif Regular and every other
 * hero line in Bree Light, read as TTF from HOUSE_FONTS (default
 * %LOCALAPPDATA%\halleluja-fonts). The knight is knight-cutout.png, a 540x400 cut of the
 * wallpaper artwork, linked through xlink:href because Illustrator reads no plain href.
 * Run: node .github/assets/gen-profile-banner.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const require = createRequire(import.meta.url);
const groot = execSync("npm root -g").toString().trim();
const opentype = require(`${groot}/opentype.js`);
const { Resvg } = require(`${groot}/@resvg/resvg-js`);
const __dir = dirname(fileURLToPath(import.meta.url));

const NAME = "Junker der Provinz";
// Bree's capitals sit tight against each other, so the lettering is spaced out a little.
const NAME_OPTS = { letterSpacing: 0.06 };
// Names no platform, so it stays true whatever the next app runs on.
const TAG = "One knight's crusade: building free, private, good-looking software.";
const TAG2 = "All knight long!";
// What the caret adds to the claim while it idles.
const SC_MOSTLY = " Mostly.";
const SC_FORGING = " Still forging.";
const SECTIONS = [
  { slug: "apps", title: "Apps" },
  { slug: "images", title: "Images" },
  { slug: "wrappers", title: "Wrappers" },
  { slug: "plugins", title: "Plugins" },
  { slug: "themes", title: "Themes" },
  { slug: "feed", title: "Feed" },
  { slug: "focus", title: "Focus" },
  { slug: "support", title: "Support" },
];

// One entry per GitHub theme. The sheen that sweeps across the name is a hue rather
// than white or black: the name is near-black on one theme and near-white on the
// other, so a change in brightness would vanish on one of them. It is the bright
// yellow of the avatar, used undiluted on both themes even though its lit strokes
// carry little contrast against white.
const SHEEN = "#ffe600";
const THEMES = [
  { suffix: "", bg: "#ffffff", fg: "#1f2328", sub: "#59636e", rule: "#d0d7de", accent: "#8b949e", sheen: SHEEN, mote: "#e0a020" },
  { suffix: "-dark", bg: "#0d1117", fg: "#f0f6fc", sub: "#9198a1", rule: "#30363d", accent: "#6e7681", sheen: SHEEN, mote: "#ffd980" },
];

// The house typeface is licensed, so it is read from a local folder and never committed.
const fonts = process.env.HOUSE_FONTS ?? join(process.env.LOCALAPPDATA ?? tmpdir(), "halleluja-fonts");
function houseFont(file) {
  const b = readFileSync(join(fonts, file));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
const bree = houseFont("bree-serif-regular.ttf");
const claimFont = houseFont("bree-light.ttf");

// Largest size up to cap that fits maxW. opentype.js emits NaN for some glyphs
// at certain sizes, so those sizes are skipped.
function fitSize(fnt, text, maxW, cap, opts = {}) {
  let size = Math.min(cap, Math.floor((100 * maxW) / fnt.getAdvanceWidth(text, 100, opts)));
  for (; size > 10; size--) {
    if (!fnt.getPath(text, 0, 0, size, opts).toPathData(2).includes("NaN")) return size;
  }
  throw new Error("no NaN-free size");
}
const sc = (fnt, s) => s / fnt.unitsPerEm;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Writes the .svg and renders the .png from `still`. Animated markup needs a separate
// still version: resvg has no timeline and rasterises the document as authored, so an
// element that fades in from opacity 0 would come out blank.
function emit(name, svg, bg, still = svg) {
  writeFileSync(join(__dir, `${name}.svg`), svg);
  const png = new Resvg(still, { background: bg, fitTo: { mode: "original" } }).render().asPng();
  writeFileSync(join(__dir, `${name}.png`), png);
}

const HW = 1600;
// The lettering is what the banner exists to say, so it gets most of the width and
// clearly more weight than the claim underneath.
const nameSize = fitSize(bree, NAME, 1280, 176, NAME_OPTS);
const tagSize = fitSize(claimFont, TAG, 1090, 56);
// The ornament under the name, embedded as drawn and recoloured per theme.
const ornRaw = readFileSync(join(__dir, "hero-rule-ornament.svg"), "utf8");
const ornM = ornRaw.match(/viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"/);
const ornVW = parseFloat(ornM[1]), ornVH = parseFloat(ornM[2]);
const ornGeom = [...ornRaw.matchAll(/<(?:path|polygon)\b[^>]*\/>/g)].map((m) => m[0].replace(/\s*class="[^"]*"/, "")).join("");
const ornWidth = 520, ornScale = ornWidth / ornVW, ornHeight = ornVH * ornScale;
const ornX = (HW - ornWidth) / 2;
const gapNameRule = 30, gapRuleTag = 30;
const nameAsc = bree.ascender * sc(bree, nameSize);
const nameCap = bree.tables.os2.sCapHeight * sc(bree, nameSize);
const nameDesc = -bree.descender * sc(bree, nameSize);
const tagAsc = claimFont.ascender * sc(claimFont, tagSize);
const tagDesc = -claimFont.descender * sc(claimFont, tagSize);
const gapTagTag2 = 22;
const heroBlockH = nameCap + gapNameRule + ornHeight + gapRuleTag + tagAsc + tagDesc + gapTagTag2 + tagAsc + tagDesc;
// Anchored at the top of the capitals rather than centred by the font's metrics: the ascent
// of a large Bree Serif is mostly empty space above the caps, so a metrically centred block
// looks low.
const capTop = 106;
// The height follows the text block, with a little more room below than above, so
// the banner stays balanced when the claim changes length.
const HH = Math.round(capTop + heroBlockH + 52);
const nameBaseline = Math.round(capTop + nameCap);
const ornY = Math.round(nameBaseline + gapNameRule);
const tagBaseline = Math.round(ornY + ornHeight + gapRuleTag + tagAsc);
const nameX = (HW - bree.getAdvanceWidth(NAME, nameSize, NAME_OPTS)) / 2;
const tag2Baseline = Math.round(tagBaseline + tagDesc + gapTagTag2 + tagAsc);
const tag2X = Math.round((HW - claimFont.getAdvanceWidth(TAG2, tagSize)) / 2);
const tag2Path = claimFont.getPath(TAG2, tag2X, tag2Baseline, tagSize).toPathData(2);
const tagX = Math.round((HW - claimFont.getAdvanceWidth(TAG, tagSize)) / 2);
const namePath = bree.getPath(NAME, nameX, nameBaseline, nameSize, NAME_OPTS).toPathData(2);
const tagPath = claimFont.getPath(TAG, tagX, tagBaseline, tagSize).toPathData(2);

// The claim types itself out, gets the last word wrong and fixes it. The typo is a
// transposition ("softwrae"), so both endings are the same four glyphs, both
// spellings are equally wide, and the line does not shift when it is corrected.
const FIX_RIGHT = "are.";
const FIX_WRONG = "rae.";
const TAG_STEM = TAG.slice(0, -FIX_RIGHT.length);   // "...good-looking softw"
const TAG_TYPO = TAG_STEM + FIX_WRONG;
if (!TAG.endsWith(FIX_RIGHT)) throw new Error(`TAG must end in "${FIX_RIGHT}" for the typo animation`);
// Both spellings start at the same pen position and share every glyph up to the
// stem, so swapping the layers mid-animation is invisible.
const tagTypoPath = claimFont.getPath(TAG_TYPO, tagX, tagBaseline, tagSize).toPathData(2);

// Timeline as [ms, revealed width]. Widths rather than character counts, because
// Bree Light is proportional: an "i" and a "w" are not one step.
const TYPE_MS = 82, DEL_MS = 62, PAUSE_TYPO = 620, PAUSE_FIX = 240;
const runW = (s) => claimFont.getAdvanceWidth(s, tagSize);
// An even beat looks mechanical, so punctuation and spaces get a pause and every key
// a small wobble. The wobble comes from the index rather than a random number, so
// regenerating gives byte-identical output.
const keyDelay = (ch, i) => {
  let d = TYPE_MS;
  if (",:".includes(ch)) d += 130;
  else if (ch === " ") d += 22;
  else if (ch === "-") d += 40;
  return d + (((i * 37) % 25) - 12);
};
const typeSteps = [];
let tms = 0;
for (let i = 0; i <= TAG_STEM.length; i++) {
  typeSteps.push([tms, runW(TAG_STEM.slice(0, i))]);
  tms += keyDelay(TAG_STEM[i] || "", i);
}
for (let i = 1; i <= FIX_WRONG.length; i++) {
  typeSteps.push([tms, runW(TAG_STEM + FIX_WRONG.slice(0, i))]);
  tms += keyDelay(FIX_WRONG[i] || "", TAG_STEM.length + i);
}
tms += PAUSE_TYPO;                                     // the typo sits there a moment
typeSteps.push([tms, runW(TAG_TYPO)]);
for (let i = FIX_WRONG.length - 1; i >= 0; i--) { tms += DEL_MS; typeSteps.push([tms, runW(TAG_STEM + FIX_WRONG.slice(0, i))]); }
tms += PAUSE_FIX;
typeSteps.push([tms, runW(TAG_STEM)]);
const swapMs = tms;                                    // typo layer out, real one in
for (let i = 1; i <= FIX_RIGHT.length; i++) { tms += keyDelay(FIX_RIGHT[i - 1], i); typeSteps.push([tms, runW(TAG_STEM + FIX_RIGHT.slice(0, i))]); }
const typeMs = tms;

// The untyped remainder is hidden by a rect in the background colour that slides
// right, rather than by an animated clipPath. On a flat background the two look the
// same, the rect does not rely on the renderer re-evaluating clip geometry every
// frame, and cover and caret can share one keyframe list.
const TAG2_TYPO = "All night long!";
const FIX_AT = "All ".length;
const l2Steps = [];
let l2 = 0;
for (let i = 0; i <= TAG2_TYPO.length; i++) {
  l2Steps.push([l2, runW(TAG2_TYPO.slice(0, i))]);
  l2 += keyDelay(TAG2_TYPO[i] || "", i + 5);
}
const l2Hold = l2 + 900;
const l2Swap = l2Hold + 970;
const l2End = l2Swap + 700;
const l2Wipe = [...l2Steps, [l2Swap, runW(TAG2)], [l2End, HW]];
const l2Keys = (pts) => pts.map(([ms, w]) => `${((ms / l2End) * 100).toFixed(3)}%{transform:translateX(${w.toFixed(2)}px)}`).join("");
const wipeTop = tagBaseline - tagAsc - 4;
const wipeH = tagAsc + tagDesc + 8;
const caretW = Math.max(2, Math.round(tagSize * 0.055));
const caretTop = tagBaseline - tagAsc * 0.82;
const caretH = tagAsc * 0.82 + tagDesc * 0.55;
// steps(1,end) on the animation makes every interval hold its value and jump at its
// end, which is what typing looks like; a smooth tween would read as a wipe.
const caretKeys = typeSteps.map(([ms, w]) => `${((ms / typeMs) * 100).toFixed(3)}%{transform:translateX(${w.toFixed(2)}px)}`).join("");

const caretTop2 = tag2Baseline - tagAsc * 0.82;
const L2_0 = typeMs + 1010;
const R2x = Math.round(tag2X + runW(TAG2));
const R2y = caretTop2;
const HOLD = "steps(1,end)", GLIDE = "ease-in-out";
const frPts = [
  ...typeSteps.map(([ms, w]) => [ms, tagX + w, caretTop, HOLD]),
  [typeMs + 450, tagX + runW(TAG), caretTop, GLIDE],
  ...l2Steps.map(([ms, w]) => [L2_0 + ms, tag2X + w, R2y, HOLD]),
  [L2_0 + l2Hold, tag2X + runW(TAG2_TYPO), R2y, GLIDE],
  [L2_0 + l2Hold + 320, tag2X + runW(TAG2_TYPO.slice(0, FIX_AT)), R2y, HOLD],
  [L2_0 + l2Swap, tag2X + runW(TAG2.slice(0, FIX_AT + 1)), R2y, HOLD],
  [L2_0 + l2End, tag2X + runW(TAG2.slice(0, FIX_AT + 1)), R2y, GLIDE],
];
const frEnd = L2_0 + l2End + 600;
frPts.push([frEnd, R2x, R2y, HOLD]);
const frKeys = frPts.map(([ms, x, y, fn]) => `${((ms / frEnd) * 100).toFixed(3)}%{transform:translate(${x.toFixed(2)}px,${y.toFixed(2)}px);animation-timing-function:${fn}}`).join("");

// Once the claim is typed, the caret plays four idle scenes with long pauses between
// them, in a loop. They run on a nested element: the typing holds its end state
// (`forwards`), and a second animation of the same property on the same element would
// replace it rather than continue from where it stopped.
const claimW = runW(TAG);
const relDotless = runW(TAG.slice(0, -1)) - claimW;          // caret left of the full stop
const relBang = runW(TAG.slice(0, -1) + "!") - claimW;       // ... and right of an exclamation
const wipeScene = [], caretScene = [], windows = {};
let scMs = 0;

// Types `text` on the end, lets it sit, then takes it back. Cover and caret move
// together here, because the added text has to be revealed as it is typed.
function sceneAppend(text, key, hold = 1500, W = wipeScene, C = caretScene) {
  const start = scMs;
  W.push([scMs, 0]); C.push([scMs, 0]);
  for (let i = 1; i <= text.length; i++) {
    scMs += keyDelay(text[i - 1], i);
    W.push([scMs, runW(text.slice(0, i))]); C.push([scMs, runW(text.slice(0, i))]);
  }
  scMs += hold;
  W.push([scMs, runW(text)]); C.push([scMs, runW(text)]);
  for (let i = text.length - 1; i >= 0; i--) {
    scMs += DEL_MS;
    W.push([scMs, runW(text.slice(0, i))]); C.push([scMs, runW(text.slice(0, i))]);
  }
  windows[key] = [start, scMs + 300];    // layer visible only across its own scene
}

// Deletes the full stop, thinks, puts an exclamation mark there, thinks better of it.
// `dot` is a small cover over the full stop: the "!" is drawn at the same pen
// position, so without it both would show at once.
function sceneBang(hold = 1500) {
  wipeScene.push([scMs, 0]); caretScene.push([scMs, 0]);
  scMs += 240; wipeScene.push([scMs, relDotless]); caretScene.push([scMs, relDotless]);
  scMs += 430; wipeScene.push([scMs, relDotless]); caretScene.push([scMs, relDotless]);
  const on = scMs;
  scMs += 130; wipeScene.push([scMs, relBang]); caretScene.push([scMs, relBang]);
  scMs += hold; wipeScene.push([scMs, relBang]); caretScene.push([scMs, relBang]);
  scMs += 240; wipeScene.push([scMs, relDotless]); caretScene.push([scMs, relDotless]);
  const off = scMs + 380;
  scMs += 380; wipeScene.push([scMs, relDotless]); caretScene.push([scMs, relDotless]);
  scMs += 130; wipeScene.push([scMs, 0]); caretScene.push([scMs, 0]);
  windows.bang = [on, off];
  windows.dotcover = [on - 240, off];   // covers from the moment the stop is deleted
}

// Walks back through the line a word at a time and returns. Only the caret moves:
// the cover stays where it is, so nothing is hidden while the caret travels.
function sceneReread() {
  const stops = ["software.", "good-looking software.", "private, good-looking software."]
    .map((tail) => -runW(tail));
  wipeScene.push([scMs, 0]); caretScene.push([scMs, 0]);
  for (const s of stops) { scMs += 340; caretScene.push([scMs, s]); }
  scMs += 1100; caretScene.push([scMs, stops[stops.length - 1]]);
  for (const s of [...stops].reverse().slice(1)) { scMs += 300; caretScene.push([scMs, s]); }
  scMs += 320; caretScene.push([scMs, 0]);
  wipeScene.push([scMs, 0]);
}

const wipeStill = [], caretStill = [];
const STILL = " (still)";
function sceneZzz() {
  windows.zzz = [scMs, scMs + 3300];
  scMs += 3600;
}

const IDLE_GAP = 5000;
const TRAVEL = 600;
const caretCyc = [];
function cyclePts(list, from, baseX, baseY, travel, glide = false) {
  const seg = list.slice(from);
  if (travel) caretCyc.push([seg[0][0] - TRAVEL, R2x, R2y, GLIDE]);
  seg.forEach(([ms, off], i) => {
    const last = i === seg.length - 1;
    caretCyc.push([ms, baseX + off, baseY, glide || (travel && last) ? GLIDE : HOLD]);
  });
  if (travel) caretCyc.push([seg[seg.length - 1][0] + TRAVEL, R2x, R2y, HOLD]);
}
const E1x = tagX + claimW;
let from;
scMs += IDLE_GAP; from = caretScene.length; sceneAppend(SC_MOSTLY, "mostly"); cyclePts(caretScene, from, E1x, caretTop, true);
scMs += IDLE_GAP; from = caretScene.length; sceneAppend(SC_FORGING, "forging"); cyclePts(caretScene, from, E1x, caretTop, true);
scMs += IDLE_GAP; from = caretScene.length; sceneBang(); cyclePts(caretScene, from, E1x, caretTop, true);
scMs += IDLE_GAP; from = caretScene.length; sceneReread(); cyclePts(caretScene, from, E1x, caretTop, true, true);
scMs += IDLE_GAP; from = caretStill.length; sceneAppend(STILL, "still", 1600, wipeStill, caretStill); cyclePts(caretStill, from, R2x, R2y, false);
scMs += IDLE_GAP; sceneZzz();
scMs += IDLE_GAP;
const cycleMs = scMs;
const cyc = (ms) => ((ms / cycleMs) * 100).toFixed(4);
const sceneKeys = (pts) => `0%{transform:translateX(0)}` +
  pts.map(([ms, x]) => `${cyc(ms)}%{transform:translateX(${x.toFixed(2)}px)}`).join("") +
  `100%{transform:translateX(0)}`;
// step-end so a layer switches on and off cleanly instead of fading across a minute.
const ccyKeys = `0%{transform:translate(0px,0px);animation-timing-function:linear}` +
  caretCyc.map(([ms, x, y, fn]) => `${cyc(ms)}%{transform:translate(${(x - R2x).toFixed(2)}px,${(y - R2y).toFixed(2)}px);animation-timing-function:${fn}}`).join("") +
  `100%{transform:translate(0px,0px)}`;
const visKeys = (k) => {
  const [a, b] = windows[k];
  return `0%{opacity:0}${cyc(a)}%{opacity:1}${cyc(b)}%{opacity:0}100%{opacity:0}`;
};

// The scene texts, each drawn at the pen position the claim ends on, so the added
// words continue the line rather than sitting beside it.
const scMostlyPath = claimFont.getPath(SC_MOSTLY, tagX + claimW, tagBaseline, tagSize).toPathData(2);
const scForgingPath = claimFont.getPath(SC_FORGING, tagX + claimW, tagBaseline, tagSize).toPathData(2);
const dotX = tagX + claimW + relDotless;
const scBangPath = claimFont.getPath("!", dotX, tagBaseline, tagSize).toPathData(2);
const tag2TypoPath = claimFont.getPath(TAG2_TYPO, tag2X, tag2Baseline, tagSize).toPathData(2);
const stillX = Math.round(tag2X + runW(TAG2));
const stillPath = claimFont.getPath(STILL, stillX, tag2Baseline, tagSize).toPathData(2);
const nameEndX = Math.round(nameX + bree.getAdvanceWidth(NAME, nameSize, NAME_OPTS));
const zzzSize = Math.round(nameSize * 0.3);
const zzzPath = bree.getPath("Zzz", nameEndX + 16, Math.round(nameBaseline - nameCap * 0.8), zzzSize).toPathData(2);
const STAR = 24;
const starPath = `M0 ${-STAR}L${STAR * 0.2} ${-STAR * 0.2}L${STAR} 0L${STAR * 0.2} ${STAR * 0.2}L0 ${STAR}L${-STAR * 0.2} ${STAR * 0.2}L${-STAR} 0L${-STAR * 0.2} ${-STAR * 0.2}Z`;
const starX = nameEndX - 20, starY = Math.round(nameBaseline - nameCap * 0.9);
const dotCoverW = Math.ceil(runW(".")) + 3;

// GitHub serves an <img>-embedded SVG through camo as image/svg+xml, so the animation
// can live in this repo's own asset instead of on a third-party service.
//
// CSS animation rather than SMIL, because only CSS can be switched off for a reader
// who asked for less motion (see the reduced-motion block). Scripts are blocked in
// this context; inline <style> is not.
//
// The name and claim fade up, the ornament unrolls from its centre, and a band of
// gold crosses the name every few seconds, clipped to the letterforms so it reads as
// light on the type rather than a sliding rectangle.
const nameTop = nameBaseline - nameAsc;
const nameH = nameAsc + nameDesc;
const SHEEN_W = 130;      // width of the light band
const SHEEN_SKEW = 24;    // degrees off vertical, so it reads as a reflection
// A skewed rect leans by tan(skew) * height; widen it by that much on both sides so
// the lean cannot expose a clipped corner mid-sweep.
const skewPad = Math.ceil(Math.tan((SHEEN_SKEW * Math.PI) / 180) * nameH) + 20;
const sheenFrom = -(SHEEN_W + skewPad * 2);

// The claim starts typing once the ornament has finished unrolling (.65 + .9), and
// the sheen waits until the typing is done, so the two never compete for attention.
const TYPE_AT = 1.7;
const typeEndS = TYPE_AT + frEnd / 1000;
const line2At = +(TYPE_AT + L2_0 / 1000).toFixed(2);
const l2Dur = (l2End / 1000).toFixed(3);
const SHEEN_AT = +(typeEndS + 0.9).toFixed(2);
const swapAtS = +(TYPE_AT + swapMs / 1000).toFixed(3);
// The caret keeps blinking after the typing ends, so the finished line still reads as
// a text field and the idle scenes have something to start from.
const BLINK_S = 0.9;
const typeDurS = (typeMs / 1000).toFixed(3);
const cycleS = (cycleMs / 1000).toFixed(2);

const heroStyle = `
    .jdp-up{opacity:0;transform:translateY(16px);animation:jdp-up .8s cubic-bezier(.2,.7,.3,1) forwards}
    .jdp-name{animation-delay:.15s}
    .jdp-l2swap-off{animation:jdp-off .01s linear ${(line2At + l2Swap / 1000).toFixed(3)}s forwards}
    .jdp-l2real{opacity:0;animation:jdp-on .01s linear ${(line2At + l2Swap / 1000).toFixed(3)}s forwards}
    .jdp-l2wipe{animation:jdp-l2wipe ${l2Dur}s steps(1,end) ${line2At}s both}
    .jdp-stillwipe{animation:jdp-stillwipe ${cycleS}s steps(1,end) ${typeEndS.toFixed(2)}s infinite}
    .jdp-stillvis{opacity:0;animation:jdp-vis-still ${cycleS}s step-end ${typeEndS.toFixed(2)}s infinite}
    .jdp-zzz{opacity:0;animation:jdp-vis-zzz ${cycleS}s step-end ${typeEndS.toFixed(2)}s infinite}
    .jdp-zzz-in{animation:jdp-blink 1.1s step-end infinite}
    .jdp-flash{opacity:0;transform-box:fill-box;transform-origin:center;animation:jdp-flash 7s ease-out ${SHEEN_AT}s infinite}
    .jdp-rule{transform:scaleX(0);transform-box:view-box;transform-origin:${HW / 2}px ${ornY}px;animation:jdp-rule .9s cubic-bezier(.2,.7,.3,1) .65s forwards}
    .jdp-wipe{animation:jdp-caret ${typeDurS}s steps(1,end) ${TYPE_AT}s both}
    .jdp-wipe-x{animation:jdp-wipescene ${cycleS}s steps(1,end) ${typeEndS.toFixed(2)}s infinite}
    .jdp-cfr{animation:jdp-cfr ${(frEnd / 1000).toFixed(3)}s linear ${TYPE_AT}s both}
    .jdp-ccy{animation:jdp-ccy ${cycleS}s linear ${typeEndS.toFixed(2)}s infinite}
    .jdp-blink{opacity:0;animation:jdp-blink ${BLINK_S}s step-end ${TYPE_AT}s infinite}
    .jdp-typo{animation:jdp-off .01s linear ${swapAtS}s forwards}
    .jdp-real{opacity:0;animation:jdp-on .01s linear ${swapAtS}s forwards}
    .jdp-sc{opacity:0;animation-duration:${cycleS}s;animation-timing-function:step-end;animation-delay:${typeEndS.toFixed(2)}s;animation-iteration-count:infinite}
    .jdp-sc-mostly{animation-name:jdp-vis-mostly}
    .jdp-sc-forging{animation-name:jdp-vis-forging}
    .jdp-sc-bang{animation-name:jdp-vis-bang}
    .jdp-sc-dot{animation-name:jdp-vis-dotcover}
    .jdp-sheen{transform:translateX(${sheenFrom}px);animation:jdp-sheen 7s ease-in-out ${SHEEN_AT}s infinite}
    @keyframes jdp-up{to{opacity:1;transform:translateY(0)}}
    @keyframes jdp-rule{to{transform:scaleX(1)}}
    @keyframes jdp-caret{${caretKeys}}
    @keyframes jdp-blink{0%,70%{opacity:1}71%,100%{opacity:0}}
    @keyframes jdp-off{to{opacity:0}}
    @keyframes jdp-on{to{opacity:1}}
    @keyframes jdp-wipescene{${sceneKeys(wipeScene)}}
    @keyframes jdp-cfr{${frKeys}}
    @keyframes jdp-ccy{${ccyKeys}}
    @keyframes jdp-l2wipe{${l2Keys(l2Wipe)}}
    @keyframes jdp-stillwipe{${sceneKeys(wipeStill)}}
    @keyframes jdp-vis-still{${visKeys("still")}}
    @keyframes jdp-vis-zzz{${visKeys("zzz")}}
    @keyframes jdp-flash{0%,33%{opacity:0;transform:scale(.3)}36%{opacity:1;transform:scale(1)}46%,100%{opacity:0;transform:scale(1.3)}}
    @keyframes jdp-vis-mostly{${visKeys("mostly")}}
    @keyframes jdp-vis-forging{${visKeys("forging")}}
    @keyframes jdp-vis-bang{${visKeys("bang")}}
    @keyframes jdp-vis-dotcover{${visKeys("dotcover")}}
    @keyframes jdp-sheen{0%{transform:translateX(${sheenFrom}px)}34%,100%{transform:translateX(${HW + skewPad}px)}}
    @media (prefers-reduced-motion:reduce){
      .jdp-up{opacity:1;transform:none;animation:none}
      .jdp-rule{transform:none;animation:none}
      .jdp-sheen{display:none}
      .jdp-wipe,.jdp-cfr,.jdp-typo,.jdp-sc,.jdp-l2typo,.jdp-l2wipe,.jdp-stillvis,.jdp-zzz,.jdp-flash{display:none}
      .jdp-real,.jdp-l2real{opacity:1;animation:none}
    }`;

function heroSvg(t, animated) {
  const cls = (c) => (animated ? ` class="${c}"` : "");
  // The sheen is a separate layer clipped to the name, and it exists only in the
  // animated file: parked off-canvas it would be invisible anyway, but leaving it
  // out keeps the PNG's markup to what the PNG actually shows.
  const defs = animated
    ? `
  <defs>
    <style>${heroStyle}
    </style>
    <clipPath id="jdp-nameclip"><path d="${namePath}"/></clipPath>
    <linearGradient id="jdp-sheengrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${t.sheen}" stop-opacity="0"/>
      <stop offset=".45" stop-color="${t.sheen}" stop-opacity="1"/>
      <stop offset=".55" stop-color="${t.sheen}" stop-opacity="1"/>
      <stop offset="1" stop-color="${t.sheen}" stop-opacity="0"/>
    </linearGradient>
  </defs>`
    : "";
  const sheen = animated
    ? `
  <g clip-path="url(#jdp-nameclip)">
    <g class="jdp-sheen"><rect x="${-skewPad}" y="${nameTop.toFixed(1)}" width="${SHEEN_W + skewPad * 2}" height="${nameH.toFixed(1)}" transform="skewX(${-SHEEN_SKEW})" fill="url(#jdp-sheengrad)"/></g>
  </g>`
    : "";
  // Both spellings are drawn; the cover hides whatever is not typed yet, and the
  // swap between them happens while the cover sits exactly at the end of the shared
  // stem, so the change of layer cannot be seen. The still version draws neither the
  // typo nor the cover: it is the finished line.
  // Order matters: the full stop is covered before the "!" is drawn over it, and the
  // travelling cover sits above everything the claim is made of. Cover and caret are
  // each two nested groups, outer = the one-off typing, inner = the idle scenes.
  const claim = animated
    ? `
  <path class="jdp-typo" d="${tagTypoPath}" fill="${t.fg}"/>
  <path class="jdp-real" d="${tagPath}" fill="${t.fg}"/>
  <path class="jdp-sc jdp-sc-mostly" d="${scMostlyPath}" fill="${t.fg}"/>
  <path class="jdp-sc jdp-sc-forging" d="${scForgingPath}" fill="${t.fg}"/>
  <rect class="jdp-sc jdp-sc-dot" x="${dotX.toFixed(1)}" y="${wipeTop.toFixed(1)}" width="${dotCoverW}" height="${wipeH.toFixed(1)}" fill="${t.bg}"/>
  <path class="jdp-sc jdp-sc-bang" d="${scBangPath}" fill="${t.fg}"/>
  <g class="jdp-wipe"><g class="jdp-wipe-x"><rect x="${tagX.toFixed(1)}" y="${wipeTop.toFixed(1)}" width="${HW}" height="${wipeH.toFixed(1)}" fill="${t.bg}"/></g></g>
`
    : `
  <path d="${tagPath}" fill="${t.fg}"/>`;
  const wipeTop2 = tag2Baseline - tagAsc - 4;
  const line2 = animated
    ? `
  <path class="jdp-l2typo jdp-l2swap-off" d="${tag2TypoPath}" fill="${t.fg}"/>
  <path class="jdp-l2real" d="${tag2Path}" fill="${t.fg}"/>
  <g class="jdp-stillvis"><path d="${stillPath}" fill="${t.fg}"/><g class="jdp-stillwipe"><rect x="${stillX}" y="${wipeTop2.toFixed(1)}" width="${HW}" height="${wipeH.toFixed(1)}" fill="${t.bg}"/></g></g>
  <g class="jdp-l2wipe"><rect x="${tag2X}" y="${wipeTop2.toFixed(1)}" width="${Math.ceil(runW(TAG2)) + 4}" height="${wipeH.toFixed(1)}" fill="${t.bg}"/></g>
  <g class="jdp-cfr"><g class="jdp-ccy"><rect class="jdp-blink" x="0" y="0" width="${caretW}" height="${caretH.toFixed(1)}" fill="${t.fg}"/></g></g>
  <g class="jdp-zzz"><path class="jdp-zzz-in" d="${zzzPath}" fill="${t.fg}"/></g>
  <g transform="translate(${starX} ${starY})"><path class="jdp-flash" d="${starPath}" fill="${t.sheen}"/></g>`
    : `
  <path d="${tag2Path}" fill="${t.fg}"/>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HW} ${HH}" width="${HW}" height="${HH}" role="img" aria-label="Junker der Provinz. One knight's crusade: building free, private, good-looking software. All knight long!">${defs}
  <rect width="${HW}" height="${HH}" fill="${t.bg}"/>
  <path${cls("jdp-up jdp-name")} d="${namePath}" fill="${t.fg}"/>
  <g${cls("jdp-rule")}><g transform="translate(${ornX},${ornY}) scale(${ornScale.toFixed(4)})" fill="${t.fg}">${ornGeom}</g></g>${claim}${line2}${sheen}
</svg>
`;
}

for (const t of THEMES) {
  emit(`profile-banner${t.suffix}`, heroSvg(t, true), t.bg, heroSvg(t, false));
}

// Section headers render at a fixed display width (the README sets <img width="480">)
// rather than 100%, so the title's position does not depend on GitHub's column width.
// Coordinates are doubled for crispness; at half scale the title lands on GitHub's
// list indent (2em = 32px), flush with the list below, and the bar sits in the bullet
// gutter.
const SECTION_W = 480;
const SW = SECTION_W * 2, SH = 112, barX = 30, barW = 8;
// The visible ink, not the pen, has to start at TITLE_X; otherwise the serif's left
// side bearing pushes the title a few pixels right of the list text.
const TITLE_X = 64;
const penFor = (fnt, text, y, size) => TITLE_X - fnt.getPath(text, 0, y, size).getBoundingBox().x1;
// The bar reaches from above the ascenders to below the descenders. The title is
// anchored at the top of its capitals, like the name in the hero, because the tall
// ascent of Bree Serif would push a metrically centred title low.
const barTop = 15, barH = 81, sCapTop = 40;
// Largest size up to 60 at which every title renders without NaN at its real pen
// position. opentype.js can emit NaN there even when (0,0) is clean, and the baseline
// depends on the size, so both are picked together.
let titleSize, sBaseline;
for (let size = 60; size > 10; size--) {
  sBaseline = Math.round(sCapTop + bree.tables.os2.sCapHeight * sc(bree, size));
  if (SECTIONS.every((s) => !bree.getPath(s.title, penFor(bree, s.title, sBaseline, size), sBaseline, size).toPathData(2).includes("NaN"))) {
    titleSize = size;
    break;
  }
}
if (!titleSize) throw new Error("no NaN-free section title size");

for (const s of SECTIONS) {
  const titlePath = bree.getPath(s.title, penFor(bree, s.title, sBaseline, titleSize), sBaseline, titleSize).toPathData(2);
  for (const t of THEMES) {
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" width="${SW}" height="${SH}" role="img" aria-label="${esc(s.title)}">
  <rect width="${SW}" height="${SH}" fill="${t.bg}"/>
  <rect x="${barX}" y="${barTop}" width="${barW}" height="${barH}" rx="4" fill="${t.accent}"/>
  <path d="${titlePath}" fill="${t.fg}"/>
</svg>
`;
    emit(`section-${s.slug}${t.suffix}`, svg, t.bg);
  }
}

// The knight above the donation buttons. His light is drawn in the wallpaper's own
// coordinates, where the artwork spans 1100x619, and KNIGHT_CROP is the part of that
// space knight-cutout.png was cut from, so the viewBox is the crop and nothing moves.
const KNIGHT_CROP = { x: 250, y: 30, w: 770, h: 570 };
const knightPng = readFileSync(join(__dir, "knight-cutout.png")).toString("base64");
const knightStyle = `
    .kn-cone{animation:kn-cone 4.6s linear infinite}
    .kn-core{animation:kn-core 3.2s linear infinite}
    .kn-sway{animation:kn-sway 9s linear infinite}
    .kn-ray1{animation:kn-ray1 5s linear infinite}
    .kn-ray2{animation:kn-ray2 6s linear infinite}
    .kn-face{animation:kn-face 4.6s linear infinite}
    .kn-chest{animation:kn-chest 4.6s linear .6s infinite}
    .kn-edge{animation:kn-cone 3.6s linear infinite}
    .kn-mote{animation:kn-mote var(--d) linear var(--t) infinite}
    @keyframes kn-cone{50%{opacity:1}}
    @keyframes kn-core{50%{opacity:.3}}
    @keyframes kn-sway{50%{transform:rotate(1.2deg)}}
    @keyframes kn-ray1{50%{opacity:.9}}
    @keyframes kn-ray2{50%{opacity:.1}}
    @keyframes kn-face{50%{opacity:.9}}
    @keyframes kn-chest{50%{opacity:.9}}
    @keyframes kn-mote{0%{opacity:0;transform:none}33%{opacity:.95}67%{opacity:.6}100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
    @media (prefers-reduced-motion:reduce){
      .kn-cone,.kn-core,.kn-sway,.kn-ray1,.kn-ray2,.kn-face,.kn-chest,.kn-edge,.kn-mote{animation:none}
    }`;
const knightDefs = `
    <linearGradient id="kn-conegrad" gradientUnits="userSpaceOnUse" x1="340" y1="370" x2="590" y2="190">
      <stop offset="0" stop-color="#ffe2a0" stop-opacity=".8"/><stop offset=".5" stop-color="#e8a820" stop-opacity=".3"/><stop offset="1" stop-color="#e8a820" stop-opacity=".08"/>
    </linearGradient>
    <linearGradient id="kn-coregrad" gradientUnits="userSpaceOnUse" x1="340" y1="370" x2="570" y2="210">
      <stop offset="0" stop-color="#ffeab8" stop-opacity=".7"/><stop offset=".7" stop-color="#ffd980" stop-opacity=".25"/><stop offset="1" stop-color="#ffd980" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="kn-facegrad" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd980" stop-opacity=".5"/><stop offset="1" stop-color="#e8a820" stop-opacity="0"/></radialGradient>
    <filter id="kn-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="kn-soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5"/></filter>
    <mask id="kn-behind" maskUnits="userSpaceOnUse" x="${KNIGHT_CROP.x}" y="${KNIGHT_CROP.y}" width="${KNIGHT_CROP.w}" height="${KNIGHT_CROP.h}"><rect x="${KNIGHT_CROP.x}" y="${KNIGHT_CROP.y}" width="${KNIGHT_CROP.w}" height="${KNIGHT_CROP.h}" fill="#fff"/><polygon points="271,296 388,322 440,445 325,425" fill="#000"/></mask>`;

// Dust rises from the top edge of the screen towards the knight's face. Each mote starts
// partway through its flight so the air is full from the first frame. It rests at opacity 0,
// so the PNG and reduced motion show none.
const knightDust = (fill) => Array.from({ length: 18 }, (_, i) => {
  const u = 0.1 + ((i * 7) % 18) / 22;
  const x = 271 + u * 117, y = 296 + u * 26 - 10 - (i % 3) * 4;
  const dx = 150 + (i % 5) * 28, dy = -80 - (i % 4) * 38 - (i % 3) * 14;
  const d = 4 + (i % 4);
  const style = `--d:${d}s;--t:-${((i / 18) * d).toFixed(2)}s;--dx:${dx}px;--dy:${dy}px`;
  return `
    <circle class="kn-mote" style="${style}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${4 + (i % 3) * 2}" fill="${fill}" opacity="0"/>`;
}).join("");

// The light rests in its attributes, which is what the PNG and reduced motion show, and
// the CSS animates over them. The mask cuts the screen, which stands in front of the
// light, out of the cone. The sway turns about the screen's corner, moved to the origin
// first because a CSS rotation turns about the origin.
function knightSvg(cls, dust) {
  return `
  <g>
    <image xlink:href="data:image/png;base64,${knightPng}" x="${KNIGHT_CROP.x}" y="${KNIGHT_CROP.y}" width="${KNIGHT_CROP.w}" height="${KNIGHT_CROP.h}"/>
    <g mask="url(#kn-behind)">
      <g filter="url(#kn-soft)">
        <g transform="translate(360 380)"><g${cls("kn-sway")} transform="rotate(-1.2)"><g transform="translate(-360 -380)">
          <polygon${cls("kn-cone")} opacity=".2" points="271,296 388,322 440,445 520,470 720,440 705,200 590,70 420,170" fill="url(#kn-conegrad)"/>
          <polygon${cls("kn-core")} opacity=".9" points="300,305 388,322 430,430 600,400 640,250 560,150" fill="url(#kn-coregrad)"/>
        </g></g></g>
      </g>
      <g filter="url(#kn-soft2)" opacity=".5">
        <polygon${cls("kn-ray1")} opacity=".15" points="300,305 388,322 640,215 600,150" fill="#ffe2a0"/>
        <polygon${cls("kn-ray2")} opacity=".8" points="388,322 440,445 690,330 680,270" fill="#ffe2a0"/>
      </g>
    </g>
    <g filter="url(#kn-soft2)" style="mix-blend-mode:screen">
      <ellipse${cls("kn-face")} opacity=".2" cx="548" cy="225" rx="95" ry="85" fill="url(#kn-facegrad)"/>
      <ellipse${cls("kn-chest")} opacity=".25" cx="590" cy="350" rx="110" ry="70" fill="url(#kn-facegrad)"/>
    </g>
    <polyline${cls("kn-edge")} opacity=".2" points="271,296 388,322 440,445" fill="none" stroke="#ffe2a0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" filter="url(#kn-soft2)"/>${dust}
  </g>`;
}

function footerSvg(t, animated) {
  const cls = (c) => (animated ? ` class="${c}"` : "");
  const { x, y, w, h } = KNIGHT_CROP;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="A knight working on a laptop">
  <defs>${animated ? `
    <style>${knightStyle}
    </style>` : ""}${knightDefs}
  </defs>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${t.bg}"/>${knightSvg(cls, animated ? knightDust(t.mote) : "")}
</svg>
`;
}

for (const t of THEMES) {
  emit(`footer-knight${t.suffix}`, footerSvg(t, true), t.bg, footerSvg(t, false));
}

console.log(`profile banners ok: hero (${HW}x${HH}) + ${SECTIONS.length} sections (${SW}x${SH}), knight, light+dark`);

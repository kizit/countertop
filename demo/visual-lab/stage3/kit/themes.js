/* Prototype themes. Each is a bundle of the properties a Countertop theme already has (colors, fonts, surfaces, shapes, spacing, background)
   plus the two proposed additions: `family` (tile presentation family) and `icons` (recommended informational icon treatment). */
window.S3 = window.S3 || {};
S3.THEMES = {
  darksky: { name: "Dark Sky", mode: "dark", family: "standard", icons: "color", fontBody: "Outfit", fontDisplay: "Outfit", weight: 300,
    bg: "linear-gradient(180deg,#0e1a33 0%,#16294d 48%,#27406b 100%)", ink: "#f3f6fb", mute: "rgba(243,246,251,.66)", line: "rgba(255,255,255,.16)",
    fill: "rgba(14,24,48,.58)", solid: "#14213f", accent: "#ffb866", accent2: "#7cc4ff", good: "#7be0a5", warn: "#ffd166", bad: "#ff8a80", on: "#1a1206", surface: "see", edge: "hair", radius: 20, pad: "normal", titles: true, caps: true },
  newspaper: { name: "Newspaper", mode: "light", family: "editorial", icons: "mono", fontBody: "Fraunces", fontDisplay: "DM Serif Display", weight: 400,
    bg: "#f2ecdf", ink: "#1c1a16", mute: "#5e584c", line: "#1c1a16", fill: "transparent", solid: "#f2ecdf", accent: "#a02a1c", accent2: "#2f4a5c", good: "#3f6b3a", warn: "#9a6a12", bad: "#a02a1c", on: "#fff", surface: "clear", edge: "none", radius: 0, pad: "normal", titles: true, caps: true, rule: true },
  hearth: { name: "Hearth", mode: "light", family: "standard", icons: "accent", fontBody: "Nunito", fontDisplay: "Fraunces", weight: 400,
    bg: "#f3eadd", ink: "#2b221b", mute: "#6d5f52", line: "rgba(66,44,26,.14)", fill: "#fbf6ee", solid: "#fbf6ee", accent: "#c4623a", accent2: "#5f8a72", good: "#4f8a63", warn: "#b9801f", bad: "#b8422f", on: "#fff", surface: "solid", edge: "soft", radius: 26, pad: "roomy", titles: true, caps: false },
  nordic: { name: "Nordic", mode: "light", family: "standard", icons: "color", fontBody: "Outfit", fontDisplay: "Outfit", weight: 300,
    bg: "linear-gradient(180deg,#e9e6df 0%,#dedacf 100%)", ink: "#25302d", mute: "#667069", line: "rgba(37,48,45,.14)", fill: "rgba(255,255,255,.62)", solid: "#f6f3ec", accent: "#3f7461", accent2: "#c98b4b", good: "#3f7461", warn: "#b5822f", bad: "#b5503f", on: "#fff", surface: "see", edge: "hair", radius: 18, pad: "normal", titles: true, caps: false },
  japandi: { name: "Warm Japandi", mode: "light", family: "editorial", icons: "mono", fontBody: "Fraunces", fontDisplay: "Fraunces", weight: 300,
    bg: "#e8dfd0", ink: "#2e2a24", mute: "#6e6558", line: "rgba(46,42,36,.28)", fill: "transparent", solid: "#e8dfd0", accent: "#8a5a3c", accent2: "#5b6b4f", good: "#5b6b4f", warn: "#a77a2a", bad: "#9a4a36", on: "#fff", surface: "clear", edge: "hair", radius: 6, pad: "roomy", titles: true, caps: true, rule: true },
  instrument: { name: "Instrument", mode: "dark", family: "instrument", icons: "accent", fontBody: "Space Grotesk", fontDisplay: "Space Grotesk", weight: 300,
    bg: "#07090c", ink: "#eef1f4", mute: "rgba(238,241,244,.6)", line: "rgba(255,255,255,.14)", fill: "#12161b", solid: "#12161b", accent: "#ff6a3d", accent2: "#5ad1e6", good: "#59d985", warn: "#ffc247", bad: "#ff5d6c", on: "#1a0a04", surface: "solid", edge: "hair", radius: 16, pad: "normal", titles: true, caps: true },
  instrumentlight: { name: "Instrument Light", mode: "light", family: "instrument", icons: "accent", fontBody: "Space Grotesk", fontDisplay: "Space Grotesk", weight: 300,
    bg: "#e7eaee", ink: "#12171d", mute: "#59626d", line: "rgba(18,23,29,.16)", fill: "#ffffff", solid: "#ffffff", accent: "#1f5eff", accent2: "#e5602d", good: "#1f9d55", warn: "#c58a07", bad: "#d6403a", on: "#fff", surface: "solid", edge: "hair", radius: 16, pad: "normal", titles: true, caps: true },
  ambient: { name: "Ambient (photo)", mode: "dark", family: "standard", icons: "mono", fontBody: "Outfit", fontDisplay: "Outfit", weight: 200,
    bg: "#101820", ink: "#ffffff", mute: "rgba(255,255,255,.78)", line: "rgba(255,255,255,.34)", fill: "rgba(10,14,20,.34)", solid: "rgba(10,14,20,.66)", accent: "#ffd9a8", accent2: "#a9d4ff", good: "#9be7b4", warn: "#ffd98a", bad: "#ffa39a", on: "#1a1206", surface: "clear", edge: "none", radius: 28, pad: "roomy", titles: false, caps: false },
  signature: { name: "Countertop Signature", mode: "dark", family: "instrument", icons: "color", fontBody: "Outfit", fontDisplay: "Fraunces", weight: 300,
    bg: "linear-gradient(180deg,#141a33 0%,#2a2347 46%,#5a3550 100%)", ink: "#f7f1ec", mute: "rgba(247,241,236,.68)", line: "rgba(255,236,220,.2)", fill: "rgba(20,16,38,.5)", solid: "#1e1936", accent: "#ffb27a", accent2: "#6fd6c8", good: "#7ee0b0", warn: "#ffd27a", bad: "#ff8f8a", on: "#1a0f08", surface: "see", edge: "hair", radius: 22, pad: "normal", titles: false, caps: true }
};
// Night variants: dimmer, calmer; the same theme at night (what a scheduled theme or Night page would do).
// Scenes the Ambient theme can sit on, with the measured character that decides ink and scrim (bright => dark ink; busy => a panel behind text).
S3.SCENES = { goldenHour: { bright: false, busy: false }, morning: { bright: true, busy: false }, dusk: { bright: false, busy: false }, sage: { bright: true, busy: false }, snow: { bright: true, busy: true } };
S3.night = th => Object.assign({}, th, { mode: "dark", bg: "#04060b", ink: "#d9a678", mute: "rgba(217,166,120,.6)", line: "rgba(217,166,120,.16)", fill: "rgba(217,166,120,.06)", solid: "#0a0d14", accent: "#e08a4a", accent2: "#8a7bd0", on: "#120a04", icons: "mono" });

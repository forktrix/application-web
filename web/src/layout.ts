/** When the words of the story sit below the server instead of beside it. The same rule is in site.css. */
export const STACKED = "(max-width: 620px), (max-aspect-ratio: 1/1)";

/** How far night has fallen at a place in the story, 0 to 1. */
export const nightAt = (t: number) => { const x = Math.max(0, Math.min(1, (t - 3.2) / 0.6)); return x * x * x * (x * (x * 6 - 15) + 10); };

/** Gives the menu bar the colour of the picture behind it, so that the words can pass under it unseen. */
export function sky(t: number) {
  const n = nightAt(t), day = [236, 238, 239], night = [14, 17, 17];
  // The scene mixes light, not screen values.
  const light = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4), screen = (v: number) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
  const colour = `rgb(${day.map((d, i) => screen(light(d) + (light(night[i]!) - light(d)) * n)).join(" ")})`;
  if (colour !== last) document.body.style.setProperty("--sky", (last = colour));
}
let last = "";

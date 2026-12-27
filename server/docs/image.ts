/** Reads the type and size of a PNG or WebP picture from its first bytes. */
export function imageInfo(b: Uint8Array): { ext: "png" | "webp"; w: number; h: number } | null {
  if (b.length < 30) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), tag = (i: number) => String.fromCharCode(...b.subarray(i, i + 4));
  if (v.getUint32(0) === 0x89504e47 && tag(12) === "IHDR") return { ext: "png", w: v.getUint32(16), h: v.getUint32(20) };
  if (tag(0) !== "RIFF" || tag(8) !== "WEBP") return null;
  const u24 = (i: number) => b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16);
  if (tag(12) === "VP8 ") return { ext: "webp", w: v.getUint16(26, true) & 0x3fff, h: v.getUint16(28, true) & 0x3fff };
  if (tag(12) === "VP8L") { const n = v.getUint32(21, true); return { ext: "webp", w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  if (tag(12) === "VP8X") return { ext: "webp", w: 1 + u24(24), h: 1 + u24(27) };
  return null;
}

/**
 * The scroll story as a short film: small pictures of the 3D scene, shown while the scene itself is still
 * downloading, and for good where 3D does not work. `npm run film` makes them again after a change to scene.ts.
 *
 * File: one byte with the number of pictures, then for each one its place in the story (a byte, in eighths)
 * and its length (4 bytes, little endian), then the pictures. The most useful ones come first, so the film
 * plays, a little roughly, long before the whole file is here.
 */
export interface Film {
  /** Go to a place in the story, 0 to 4. */
  set(t: number): void;
  /** The place of the picture that is showing: its background decides the colour of the text. */
  shown(): number;
  /** Ends when all pictures are here; true if they are. */
  whole: Promise<boolean>;
  stop(): void;
}

export function createFilm(poster: HTMLImageElement, url: string, still: boolean, changed: () => void): Film {
  const canvas = Object.assign(document.createElement("canvas"), { className: "film" }), c = canvas.getContext("2d")!;
  const pictures = new Map<number, ImageBitmap>();
  let t = 0, goal = 0, now = 0, last = 0, moving = false, over = false;
  poster.parentElement!.after(canvas);

  function draw() {
    // The nearest picture we have. The still picture under this canvas is place 0.
    let best = 0;
    for (const at of pictures.keys()) if (Math.abs(at / 8 - t) < Math.abs(best / 8 - t)) best = at;
    const p = pictures.get(best), w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)), h = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 1.5));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (p) {
      const s = Math.max(w / p.width, h / p.height);
      c.drawImage(p, (w - p.width * s) / 2, (h - p.height * s) / 2, p.width * s, p.height * s);
    } else c.clearRect(0, 0, w, h);
    if (now !== best / 8) { now = best / 8; changed(); }
  }
  function step(time: number) {
    if (over) return;
    const dt = Math.min(0.05, Math.max(0, (time - last) / 1000));
    last = time;
    t = still || Math.abs(goal - t) < 0.004 ? goal : t + (goal - t) * (1 - Math.exp(-9 * dt));
    draw();
    moving = t !== goal;
    if (moving) requestAnimationFrame(step);
  }
  const wake = () => { if (!moving && !over) { moving = true; last = performance.now(); requestAnimationFrame(step); } };
  addEventListener("resize", wake);

  async function load() {
    // The opening picture comes first: without it the page is empty.
    if (!poster.complete) await Promise.race([new Promise((r) => { poster.onload = poster.onerror = r; }), new Promise((r) => setTimeout(r, 1500))]);
    const r = await fetch(url, { priority: "high" });
    if (!r.ok || !r.body) throw new Error(`The film answered ${r.status}`);
    const reader = r.body.getReader();
    let have = new Uint8Array(0);
    const take = async (n: number) => {
      while (have.length < n) {
        const { done, value } = await reader.read();
        if (done) throw new Error("The film is cut short");
        const more = new Uint8Array(have.length + value.length);
        more.set(have);
        more.set(value, have.length);
        have = more;
      }
      const part = have.slice(0, n);
      have = have.slice(n);
      return part;
    };
    const count = (await take(1))[0]!, head = new DataView((await take(count * 5)).buffer), decoding: Promise<void>[] = [];
    for (let i = 0; i < count; i++) {
      const at = head.getUint8(i * 5), bytes = await take(head.getUint32(i * 5 + 1, true));
      decoding.push(createImageBitmap(new Blob([bytes], { type: "image/webp" })).then((b) => { if (over) b.close(); else { pictures.set(at, b); wake(); } }));
    }
    await Promise.all(decoding);
    return true;
  }
  return {
    set(n) { goal = still ? Math.round(n) : n; wake(); },
    shown: () => now,
    whole: load().catch(() => false),
    stop() {
      over = true;
      removeEventListener("resize", wake);
      canvas.remove();
      pictures.forEach((b) => b.close());
      pictures.clear();
    },
  };
}

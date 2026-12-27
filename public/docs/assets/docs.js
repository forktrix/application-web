// Search, theme, copy buttons, picture zoom and the "On this page" marker.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  // Theme: follows the system until the reader chooses.
  $(".theme").onclick = () => {
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("docs-theme", root.dataset.theme); } catch {}
  };

  const menu = $(".menu");
  menu.onclick = () => menu.setAttribute("aria-expanded", document.body.classList.toggle("nav-open"));

  // Copy. The clipboard API exists only on HTTPS and localhost, so there is
  // an older way for plain http:// addresses.
  async function copy(text) {
    if (isSecureContext && navigator.clipboard) { try { await navigator.clipboard.writeText(text); return true; } catch {} }
    const t = Object.assign(document.createElement("textarea"), { value: text });
    t.style.cssText = "position:fixed;left:-9999px";
    document.body.append(t); t.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch {}
    t.remove(); return ok;
  }
  for (const b of $$(".copy")) b.onclick = async () => {
    const pre = b.closest(".code").querySelector("code");
    const ok = await copy(pre.textContent);
    if (!ok) getSelection().selectAllChildren(pre);
    b.textContent = ok ? "Copied" : "Selected, press Ctrl+C"; b.classList.toggle("done", ok);
    setTimeout(() => { b.textContent = "Copy"; b.classList.remove("done"); }, ok ? 1600 : 4000);
  };

  // Zoom a screenshot.
  const box = $(".lightbox"), close = $("button", box);
  for (const z of $$(".zoom")) z.onclick = () => {
    const img = $$("img", z).find((i) => i.offsetParent) || $("img", z);
    close.replaceChildren(Object.assign(new Image(), { src: img.currentSrc || img.src, alt: img.alt }));
    box.showModal();
  };
  close.onclick = () => box.close();
  box.onclick = (e) => e.target === box && box.close();

  // Open the troubleshooting entry a link points at.
  const reveal = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.matches("details")) { d.open = true; d.scrollIntoView(); } };
  addEventListener("hashchange", reveal); reveal();

  // On this page.
  const links = new Map($$(".toc a").map((a) => [a.hash.slice(1), a]));
  if (links.size) {
    const heads = [...links.keys()].map((i) => document.getElementById(i));
    const mark = () => {
      let on = heads[0]; for (const h of heads) if (h.getBoundingClientRect().top < 130) on = h;
      if (innerHeight + scrollY >= root.scrollHeight - 4) on = heads.at(-1);
      links.forEach((a, i) => a.classList.toggle("on", i === on.id));
    };
    addEventListener("scroll", mark, { passive: true }); mark();
  }

  // Search.
  const dlg = $(".search"), input = $("input", dlg), list = $("ul", dlg); let sel = 0;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const titles = Object.fromEntries((window.SEARCH_INDEX || []).filter((e) => !e.h).map((e) => [e.p, e.t]));
  function find(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return [];
    return SEARCH_INDEX.map((e) => {
      const t = e.t.toLowerCase(), c = e.c.toLowerCase(); let s = 0;
      for (const w of words) { const a = t.includes(w), b = c.includes(w); if (!a && !b) return null; s += a ? 6 + (t.startsWith(w) ? 3 : 0) : 1; }
      return { e, s: s + (e.h ? 0 : 2) };
    }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 12).map((r) => r.e);
  }
  function show() {
    const q = input.value, words = q.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const mark = (s) => (words.length ? esc(s).replace(new RegExp(`(${words.map(esc).join("|")})`, "gi"), "<mark>$1</mark>") : esc(s));
    const r = find(q); sel = 0;
    list.innerHTML = r.map((e, i) => {
      const at = Math.max(0, e.c.toLowerCase().indexOf((words[0] || "").toLowerCase()) - 30);
      return `<li><a href="/docs/${e.p === "index" ? "" : e.p}${e.h ? "#" + e.h : ""}" class="${i ? "" : "sel"}"><b>${mark(e.t)}</b><small>${e.h ? esc(titles[e.p]) + ": " : ""}${mark(e.c.slice(at, at + 120))}</small></a></li>`;
    }).join("") || (q.trim() ? `<li class="none">Nothing matches “${esc(q)}”.</li>` : "");
  }
  const open = () => { dlg.showModal(); input.select(); };
  $(".search-open").onclick = open; input.oninput = show;
  dlg.onclick = (e) => { if (e.target === dlg || e.target.closest("a")) dlg.close(); };
  dlg.onkeydown = (e) => {
    const a = $$("a", list); if (!a.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); a[sel].classList.remove("sel"); sel = (sel + (e.key === "ArrowDown" ? 1 : a.length - 1)) % a.length; a[sel].classList.add("sel"); a[sel].scrollIntoView({ block: "nearest" }); }
    if (e.key === "Enter") { e.preventDefault(); a[sel].click(); }
  };
  addEventListener("keydown", (e) => { if (e.key === "/" && !dlg.open && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(); } });
})();

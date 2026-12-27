// The admin. Text is saved as a draft while you type; Publish puts it on the site.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const body = $("#body"), frame = $("#preview"), root = document.documentElement;
  let state, doc = null, dirty = false, saving = null, saveTimer, seeTimer, seeNo = 0, lastProblem = "";

  async function api(action, data) {
    const get = data === undefined || data instanceof URLSearchParams;
    let r;
    try {
      r = await fetch(`/api/admin/${action}${get && data ? "?" + data : ""}`, get ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    } catch { throw new Error("No connection to the site. Your text stays here; try again in a moment."); }
    const out = await r.json().catch(() => ({ error: "The site did not answer properly. Try again in a minute." }));
    if (!r.ok) throw new Error(out.error);
    return out;
  }
  let toastTimer;
  function toast(text, link) {
    const t = $("#toast");
    t.replaceChildren(text, ...(link ? [el("a", { href: link, target: "_blank", textContent: "View it" })] : []));
    t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), link ? 7000 : 4000);
  }

  // ---- Dialogs ----
  for (const c of $$("dialog .cancel")) c.onclick = () => c.closest("dialog").close("");
  const wait = (d) => new Promise((done) => { d.returnValue = ""; d.showModal(); d.onclose = () => done(d.returnValue === "ok"); });
  async function ask({ title, text = "", label, ok }) {
    const d = $("#ask"), input = $("input", d);
    $("h2", d).textContent = title; $("p", d).textContent = text; $("p", d).hidden = !text;
    $("label", d).hidden = !label; $("label span", d).textContent = label || ""; input.value = ""; input.required = !!label;
    $(".primary", d).textContent = ok;
    return (await wait(d)) && (label ? input.value.trim() : true);
  }

  // ---- The list on the left ----
  const link = (i) => {
    const a = el("a", { href: `#${i.kind}/${i.name}` }, el("span", { textContent: i.title }));
    if (i.draft) a.append(el("i", { className: "dot", textContent: i.live ? "Edited" : "Draft" }));
    if (doc && doc.kind === i.kind && doc.name === i.name) a.setAttribute("aria-current", "page");
    return el("li", {}, a);
  };
  async function refresh() {
    state = await api("state");
    const group = (name, items) => items.length ? [el("h2", { textContent: name }), el("ul", {}, ...items.map(link))] : [];
    $("#list").replaceChildren(...group("Updates", state.updates), ...group("New pages", state.new), ...state.groups.flatMap((g) => group(g.name, g.pages)));
    const drafts = [...state.updates, ...state.new, ...state.groups.flatMap((g) => g.pages)].filter((i) => i.draft);
    $("#drafts").replaceChildren(...(drafts.length ? [el("h2", { textContent: "Not published yet" }), ...drafts.map((i) =>
      el("a", { href: `#${i.kind}/${i.name}` }, i.title, el("small", { textContent: i.live ? "Changes to a published page" : i.kind === "updates" ? "New update" : "New page" })))] : []));
  }

  // ---- Fields above the text ----
  function field(key, label, span, input) {
    input.name = key; input.value = doc.meta[key] || "";
    const wrap = el("label", {}, el("span", { textContent: label }), input);
    wrap.style.gridColumn = `span ${span}`;
    return wrap;
  }
  function placeField() {
    const s = el("select", { name: "place" }), here = (g, after) => `${g}|${after}`;
    let current = "";
    for (const g of state.groups) {
      const o = el("optgroup", { label: g.name });
      const names = g.pages.map((p) => p.name), at = names.indexOf(doc.name);
      if (at >= 0) current = here(g.name, names[at - 1] || "");
      if (!names.includes("index")) o.append(el("option", { value: here(g.name, ""), textContent: `First in ${g.name}` }));
      for (const p of g.pages) if (p.name !== doc.name) o.append(el("option", { value: here(g.name, p.name), textContent: `After ${p.title}` }));
      s.append(o);
    }
    const want = doc.meta.place || current;
    if (want && !$$("option", s).some((o) => o.value === want)) s.prepend(el("option", { value: want, textContent: `New section: ${want.split("|")[0]}` }));
    s.append(el("option", { value: "+", textContent: "In a new section…" }));
    s.value = want;
    s.onchange = async () => {
      if (s.value !== "+") return;
      const name = await ask({ title: "New section", text: "Sections are the headings in the menu.", label: "Name", ok: "Add section" });
      if (name) { const v = here(name.replaceAll("|", " "), ""); s.prepend(el("option", { value: v, textContent: `New section: ${name}` })); s.value = v; } else s.value = want;
      changed();
    };
    s.dataset.was = want;
    const wrap = el("label", {}, el("span", { textContent: "Place in the menu" }), s); wrap.style.gridColumn = "span 3";
    return wrap;
  }
  function fields() {
    const f = $("#fields"), text = (p = {}) => el("input", { type: "text", maxLength: 300, ...p });
    if (doc.kind === "updates") {
      const month = (doc.meta.date || "").length === 7;
      f.replaceChildren(field("title", "Title", 7, text({ maxLength: 120 })), field("date", "Date", 3, el("input", { type: month ? "month" : "date" })),
        field("kind", "Type", 2, el("select", {}, ...state.kinds.map((k) => el("option", { textContent: k })))));
    } else {
      f.replaceChildren(field("title", "Title", doc.name === "index" ? 8 : 5, text({ maxLength: 120 })), field("nav", "Name in the menu, if shorter", 4, text({ maxLength: 60 })),
        ...(doc.name === "index" ? [] : [placeField()]), field("description", "Introduction, shown under the title and in search results", 12, text()));
    }
  }
  function meta() {
    const m = { ...doc.meta };
    for (const i of $$("input, select", $("#fields"))) {
      if (i.name === "place") { if (i.value !== "+" && (i.value !== i.dataset.was || doc.meta.place)) m.place = i.value; } else m[i.name] = i.value;
    }
    return m;
  }

  // ---- Open, save, preview ----
  const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  function resetFrame() {
    return new Promise((done) => {
      frame.onload = () => {
        const d = frame.contentDocument;
        d.addEventListener("click", (e) => { if (e.target.closest("a, button")) e.preventDefault(); });
        done();
      };
      frame.srcdoc = `<!doctype html><html data-theme="${isDark() ? "dark" : "light"}"><base href="/"><link rel="stylesheet" href="/docs/assets/docs.css"><body class="${doc.name === "index" && doc.kind === "pages" ? "home" : "doc"}"><main><article></article></main></body></html>`;
    });
  }
  const payload = () => ({ kind: doc.kind, name: doc.name, meta: meta(), body: body.value, rev: doc.rev });
  async function see() {
    const no = ++seeNo, d = doc;
    try {
      const p = await api("preview", payload());
      if (no !== seeNo || d !== doc) return;
      $("article", frame.contentDocument).innerHTML = p.html;
      lastProblem = p.problem;
    } catch (e) { if (no !== seeNo || d !== doc) return; lastProblem = e.message; }
    status();
  }
  function status(saveError) {
    const s = $("#status"), empty = !body.value.trim();
    s.textContent = saveError ? "Not saved" : dirty ? "Saving…" : !doc.draft ? "Published" : doc.live ? "Changes saved, not published yet" : "Draft saved, not published yet";
    const p = $("#problem"), text = saveError || (empty ? "" : lastProblem);
    p.hidden = !text; p.textContent = text ? (saveError ? text : `Fix before publishing. ${text}`) : "";
    $("#publish").disabled = !!text || empty || (!doc.draft && !dirty);
    $("#heading").textContent = meta().title || "Untitled";
    $("#publish").textContent = doc.live ? "Publish changes" : "Publish";
    $("#discard").hidden = !doc.draft; $("#discard").textContent = doc.live ? "Discard changes" : "Delete draft";
    $("#offline").hidden = !doc.live || doc.fixed; $("#public").hidden = !doc.live;
  }
  function changed() {
    if (!doc) return;
    dirty = true; clearTimeout(saveTimer); clearTimeout(seeTimer);
    saveTimer = setTimeout(() => flush().catch(() => {}), 800); seeTimer = setTimeout(see, 250);
    status();
  }
  async function flush() {
    clearTimeout(saveTimer);
    while (saving) await saving.catch(() => {});
    if (!dirty || !doc) return;
    const d = doc, first = !d.draft, sent = payload();
    dirty = false;
    saving = api("save", sent);
    try {
      d.rev = (await saving).rev; d.draft = true; d.meta = sent.meta;
      if (d === doc) status();
      if (first || sent.meta.title !== d.title) { d.title = sent.meta.title; refresh(); }
    } catch (e) { if (d === doc) { dirty = true; status(e.message); } throw e; } finally { saving = null; }
  }
  let openNo = 0;
  async function open() {
    // Someone can click the next page before this one has arrived. Only the last click counts.
    const no = ++openNo, old = () => no !== openNo;
    try { await flush(); } catch { if (doc) { history.replaceState(null, "", `#${doc.kind}/${doc.name}`); toast("Fix the problem first, or your last words would be lost."); } return; }
    if (old()) return;
    const [kind, name] = location.hash.slice(1).split("/");
    let next = null;
    doc = null; seeNo++; clearTimeout(seeTimer); $("#edit").inert = true;
    if (name) try { next = await api("doc", new URLSearchParams({ kind, name })); } catch (e) { if (!old()) toast(e.message); }
    if (old()) return;
    doc = next;
    await refresh();
    if (old()) return;
    $("#edit").inert = false;
    const list = kind === "people" && state.me.role === "owner";
    $("#to-people").hidden = state.me.role !== "owner"; $("#people").hidden = !list; if (list) await people();
    if (old()) return;
    $("#start").hidden = !!doc || list; $("#edit").hidden = !doc;
    document.title = (doc ? `${doc.title} · ` : "") + "Admin · Forktrix";
    if (!doc) return;
    dirty = false; lastProblem = ""; $(".more").open = false;
    fields();
    body.value = doc.body; body.scrollTop = 0; body.setSelectionRange(0, 0);
    body.placeholder = doc.kind === "updates" ? "What is new, in one or two sentences. Then say how to use it, or what was wrong before.\n\nUse the buttons above for lists, pictures and commands." : "Start with what the reader can do after reading this page.\n\nUse the buttons above for headings, steps, pictures and commands.";
    const html = doc.ext === "html"; $(".tools").hidden = html; $("#html-hint").hidden = !html;
    const q = new URLSearchParams({ kind: doc.kind, name: doc.name });
    $("#full").href = `/api/admin/full?${q}`; $("#public").href = doc.kind === "pages" ? `/docs/${doc.name === "index" ? "" : doc.name}` : `/docs/changelog#${doc.name}`;
    const h = $("#history"), sel = $("select", h); h.hidden = !doc.history.length;
    sel.replaceChildren(el("option", { value: "", textContent: "Choose a date…" }), ...doc.history.map((v) =>
      el("option", { value: v.id, textContent: `Until ${new Date(v.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}, replaced by ${v.by}` })));
    status(); await resetFrame(); if (!old()) await see();
  }

  // ---- People ----
  let findTimer;
  async function people() {
    const q = $("#find").value, r = await api("people", new URLSearchParams({ find: q }));
    if (q !== $("#find").value) return;
    $("#count").textContent = q ? `${r.people.length} found` : `${r.total} ${r.total === 1 ? "account" : "accounts"}${r.total > 100 ? ". The newest 100 are shown; use the search for others." : ""}`;
    $("#people tbody").replaceChildren(...r.people.map((p) => {
      const access = el("td");
      if (p.role === "owner") access.append("Owner");
      else if (!p.confirmed) access.append("Email not confirmed");
      else access.append(el("button", { type: "button", textContent: p.role === "editor" ? "Remove as editor" : "Make editor", onclick: act(async () => {
        const add = p.role !== "editor";
        if (add && !(await ask({ title: `Make ${p.email} an editor?`, text: "They will be able to change and publish every article on the site.", ok: "Make editor" }))) return;
        await api("editor", { id: p.id, editor: add }); await people(); toast(add ? "They can now edit the site." : "They can no longer edit the site.");
      }) }));
      return el("tr", {}, el("td", { textContent: p.name || "No name" }), el("td", {}, p.email, ...(p.role === "editor" ? [el("small", { textContent: "Editor" })] : [])), el("td", { textContent: new Date(p.joined).toLocaleDateString([], { dateStyle: "medium" }) }), access);
    }));
  }
  $("#find").oninput = () => { clearTimeout(findTimer); findTimer = setTimeout(() => people().catch((e) => toast(e.message)), 250); };

  // ---- Buttons ----
  const act = (f) => async () => { try { await f(); } catch (e) { toast(e.message); } };
  for (const b of $$("[data-new]")) b.onclick = act(async () => {
    const kind = b.dataset.new, update = kind === "updates";
    const title = await ask({ title: update ? "New update" : "New page", label: "Title", ok: "Start writing", text: update ? "Name the change itself, such as “One-click PostgreSQL”." : "Name the task or feature, such as “Back up your files”. It also becomes the page's address." });
    if (title) { const { name } = await api("create", { kind, title }); location.hash = `${kind}/${name}`; }
  });
  $("#publish").onclick = act(async () => {
    await flush();
    const { url } = await api("publish", { kind: doc.kind, name: doc.name });
    await open(); toast("Published.", url);
  });
  $("#discard").onclick = act(async () => {
    const live = doc.live;
    if (!(await ask({ title: live ? "Discard your changes?" : "Delete this draft?", text: live ? "The published text stays as it is. You can bring your changes back under Earlier versions." : "It was never published. This cannot be undone.", ok: live ? "Discard changes" : "Delete draft" }))) return;
    clearTimeout(saveTimer); if (saving) await saving.catch(() => {}); dirty = false;
    await api("discard", { kind: doc.kind, name: doc.name });
    if (live) await open(); else location.hash = "";
    toast(live ? "Changes discarded." : "Draft deleted.");
  });
  $("#offline").onclick = act(async () => {
    if (!(await ask({ title: "Take this off the site?", text: "Readers will no longer see it. The text is kept as a draft, so you can publish it again.", ok: "Take off the site" }))) return;
    await flush(); await api("offline", { kind: doc.kind, name: doc.name }); await open(); toast("Taken off the site.");
  });
  $("#history select").onchange = act(async () => {
    const s = $("#history select"), id = s.value; if (!id) return;
    s.value = ""; $(".more").open = false;
    if (!(await ask({ title: "Bring back this version?", text: "It replaces the text in the editor. Nothing changes on the site until you publish.", ok: "Bring it back" }))) return;
    const v = await api("earlier", new URLSearchParams({ kind: doc.kind, name: doc.name, id }));
    doc.meta = { ...v.meta, ...(doc.meta.place ? { place: doc.meta.place } : {}) }; fields(); body.value = v.body; changed();
  });
  $("#full").onclick = async (e) => { if (dirty) { e.preventDefault(); const w = window.open("about:blank"); try { await flush(); w.location = $("#full").href; } catch { w.close(); } } };
  document.addEventListener("click", (e) => { if (!e.target.closest(".more")) $(".more").open = false; });
  $("#theme").onclick = () => {
    root.dataset.theme = isDark() ? "light" : "dark"; try { localStorage.setItem("docs-theme", root.dataset.theme); } catch {}
    if (doc) frame.contentDocument.documentElement.dataset.theme = root.dataset.theme;
  };

  // ---- Writing tools ----
  // insertText keeps the browser's own undo working.
  function put(text, from = body.selectionStart, to = body.selectionEnd) {
    body.focus(); body.setSelectionRange(from, to);
    if (!document.execCommand("insertText", false, text)) { body.setRangeText(text, from, to, "end"); changed(); }
  }
  const chosen = () => body.value.slice(body.selectionStart, body.selectionEnd);
  function wrap(mark, sample, end = mark) {
    const t = chosen() || sample, at = body.selectionStart;
    put(mark + t + end); body.setSelectionRange(at + mark.length, at + mark.length + t.length);
  }
  // Where a new block can go: after the paragraph, command or note the cursor is in.
  // Inside steps and problems it stays inside, because those hold other blocks.
  function gap(from) {
    const inside = []; let at = 0, fence = false;
    for (const line of body.value.split("\n")) {
      const t = line.trim(), open = !inside.length || /^(steps|issue)$/.test(inside.at(-1));
      if (at >= from && !fence && open && (!t || t === ":::")) return at;
      if (t.startsWith("```")) fence = !fence;
      else if (!fence && t === ":::") inside.pop();
      else if (!fence && t.startsWith(":::")) inside.push(t.slice(3).split(" ")[0]);
      at += line.length + 1;
    }
    return body.value.length;
  }
  function block(text, select) {
    const at = gap(body.selectionEnd), before = body.value.slice(0, at), after = body.value.slice(at);
    const lead = !before || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n", tail = !after || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
    put(lead + text + (select ? tail : "\n\n" + after.replace(/^\n+/, "")), at, select ? at : body.value.length);
    const s = at + lead.length + (select ? text.indexOf(select) : text.length + 2); // with nothing to replace, carry on writing below
    body.setSelectionRange(s, s + (select || "").length);
  }
  async function addLink() {
    const d = $("#link"), f = $("form", d), from = body.selectionStart, to = body.selectionEnd;
    f.text.value = chosen(); f.url.value = "";
    f.page.replaceChildren(el("option", { value: "", textContent: "Choose a page…" }), ...state.groups.flatMap((g) => g.pages).map((p) => el("option", { value: `${p.name}.html`, textContent: p.title })));
    if (!(await wait(d))) return;
    const url = f.url.value || f.page.value;
    if (url) put(`[${f.text.value.replace(/[[\]]/g, "")}](${url.replace(/[()\s]/g, encodeURIComponent)})`, from, to); else toast("Choose a page or type a web address.");
  }
  const TOOLS = [
    ["Heading", "A new part of the page", () => block("## Heading", "Heading")],
    ["Bold", "Important words, and the names of buttons", () => wrap("**", "bold words")],
    ["Link", "Link to a page or website", addLink],
    ["Place", "A place in the dashboard, such as Build → Drive", () => wrap("[[", "Build → Drive", "]]")],
    ["List", "A list with dots. Select several lines to turn them into one", () => (chosen().includes("\n") ? put(chosen().split("\n").filter((l) => l.trim()).map((l) => `- ${l}`).join("\n")) : block("- First\n- Second", "First"))],
    ["Command", "A command with a Copy button", () => block("```On the PC\nsudo forktrix-cloud-agent deployments enable\n```", "sudo forktrix-cloud-agent deployments enable")],
    ["Code", "A short command or file name inside a sentence", () => wrap("`", "code")],
    ["Steps", "Numbered steps", () => block(":::steps\n### First step\n\nWhat to do.\n\n### Second step\n\nWhat to do next.\n:::", "First step")],
    ["Picture", "Upload a picture, or use one you have", () => addPicture()],
    ["Note", "Something worth noticing", () => block(":::note\nText of the note.\n:::", "Text of the note.")],
    ["Warning", "Something that can go wrong", () => block(":::warning\n**What can go wrong.** How to avoid it.\n:::", "What can go wrong.")],
    ["Table", "Rows and columns", () => block("| Name | What it does |\n| --- | --- |\n| First | Text |\n| Second | Text |", "First")],
    ["Problem", "A problem that opens to show its fix", () => block(":::issue The message or problem\nWhy it happens, and how to fix it.\n:::", "The message or problem")],
  ];
  $(".tools").append(...TOOLS.map(([name, title, run]) => el("button", { type: "button", textContent: name, title, onclick: run })));
  body.oninput = changed; $("#fields").oninput = changed; $("#fields").onsubmit = (e) => e.preventDefault();
  addEventListener("keydown", (e) => {
    if (!(e.metaKey || e.ctrlKey) || !doc) return;
    if (e.key === "s") { e.preventDefault(); flush().then(() => toast("Saved as a draft."), () => {}); }
    if (document.activeElement === body && doc.ext === "md") { if (e.key === "b") { e.preventDefault(); wrap("**", "bold words"); } if (e.key === "k") { e.preventDefault(); addLink(); } }
  });

  // ---- Pictures ----
  // Drawn again on a canvas, which shrinks big files and drops hidden details such as location.
  async function shrink(file) {
    let img; try { img = await createImageBitmap(file); } catch { throw new Error("This browser cannot open that picture. Use a PNG or JPEG file."); }
    const k = Math.min(1, 2400 / img.width), c = el("canvas", { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.9));
    return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(",")[1]); f.readAsDataURL(blob); });
  }
  async function addPicture(file) {
    const d = $("#pic"), f = $("form", d), bad = $(".bad", d), lib = $(".library", d), at = body.selectionEnd;
    f.reset(); bad.hidden = true; let pick = "";
    if (file) { const t = new DataTransfer(); t.items.add(file); f.light.files = t.files; }
    const mark = () => $$("button", lib).forEach((b) => b.setAttribute("aria-checked", b.dataset.name === pick));
    lib.replaceChildren(...Object.entries(state.pictures).map(([name, p]) => el("button", { type: "button", role: "radio", title: name, onclick: () => { pick = name; f.light.value = f.dark.value = ""; mark(); } },
      el("img", { src: `/docs/assets/img/${(isDark() && p.dark) || p.light || p.dark}`, alt: "", loading: "lazy" }), name)));
    $$("button", lib).forEach((b, i) => (b.dataset.name = Object.keys(state.pictures)[i])); mark();
    f.light.onchange = () => { pick = ""; mark(); if (!f.name.value && f.light.files[0]) f.name.value = f.light.files[0].name.replace(/\.\w+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50); };
    if (file) f.light.onchange();
    const button = $(".primary", d);
    f.onsubmit = async (e) => {
      if (e.submitter !== button) return;
      e.preventDefault(); bad.hidden = true; button.disabled = true;
      try {
        let name = pick;
        if (f.light.files[0] || f.dark.files[0]) {
          const files = {}; for (const t of ["light", "dark"]) if (f[t].files[0]) files[t] = await shrink(f[t].files[0]);
          name = (await api("picture", { name: f.name.value, files })).name; await refresh();
        }
        if (!name) throw new Error("Upload a picture or choose one below.");
        const clean = (s) => s.replace(/[\[\]"\n]/g, "'").trim();
        d.close(); body.focus(); body.setSelectionRange(at, at);
        block(`![${clean(f.alt.value)}](${name}${f.caption.value.trim() ? ` "${clean(f.caption.value)}"` : ""})`);
      } catch (x) { bad.textContent = x.message; bad.hidden = false; } finally { button.disabled = false; }
    };
    d.showModal();
  }
  const image = (list) => [...(list || [])].find((x) => x.type.startsWith("image/"));
  body.addEventListener("paste", (e) => { const f = image(e.clipboardData.files); if (f && doc.ext === "md") { e.preventDefault(); addPicture(f); } });
  body.addEventListener("dragover", (e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); });
  body.addEventListener("drop", (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); const f = image(e.dataTransfer.files); if (f && doc.ext === "md") addPicture(f); });

  addEventListener("hashchange", () => open().catch((e) => toast(e.message)));
  addEventListener("beforeunload", (e) => { if (dirty) { flush().catch(() => {}); e.preventDefault(); } });
  open().catch((e) => toast(e.message));
})();

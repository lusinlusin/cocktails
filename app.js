(() => {
  const { ingredients, recipes, tagGroups: TAG_GROUPS = [] } = window.BAR;
  const TAG_ZH = Object.assign({}, ...TAG_GROUPS.map(g => g.tags));
  const CARD_TAGS = new Set(TAG_GROUPS.filter(g => g.onCards).flatMap(g => Object.keys(g.tags)));
  const ING = Object.fromEntries(ingredients.map(i => [i.id, i]));
  const NUM = Object.fromEntries(recipes.map((r, i) => [r.id, String(i + 1).padStart(2, "0")]));
  const CATS = [
    ["spirit", "Spirits"], ["liqueur", "Liqueurs & amari"], ["bitters", "Bitters"],
    ["syrup", "Syrups"], ["fresh", "Fresh & juice"], ["mixer", "Mixers"],
    ["pantry", "Pantry"], ["garnish", "Garnish"]
  ];
  const FLAVORS = [["sweet", "Sweet", "甜"], ["sour", "Sour", "酸"], ["bitter", "Bitter", "苦"], ["strong", "Strong", "烈"], ["refreshing", "Refreshing", "清爽"]];
  const FAMILIES = ["Vodka", "Gin", "Whiskey", "Tequila", "Rum"];

  /* My Bar lives in this browser's localStorage. A ?have= link shows someone else's bar
     without touching yours; it only becomes yours once you change a selection. */
  const KEY = "cocktail.have";
  const loadBar = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const known = ids => ids.filter(id => ING[id]);
  const sharedParam = new URLSearchParams(location.search).get("have");

  const state = { have: new Set(), shared: sharedParam != null, q: "", base: null, tags: new Set(), openRows: new Set(), flavor: {}, unit: "oz", servings: 1 };
  known(state.shared ? sharedParam.split(",") : loadBar()).forEach(id => state.have.add(id));

  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- matching ---------- */
  const ancestors = id => { const out = []; let c = ING[id]; while (c && c.parent) { out.push(c.parent); c = ING[c.parent]; } return out; };
  function owns(req) {
    if (state.have.has(req)) return true;
    for (const h of state.have) if (ancestors(h).includes(req)) return true;
    return !!ING[req]?.from?.some(owns);
  }
  const opts = l => l.any || [l.id];
  const lineOk = l => opts(l).some(owns);
  const required = r => r.ingredients.filter(l => !l.garnish);
  const missing = r => required(r).filter(l => !lineOk(l));
  const shortName = l => opts(l).map(id => ING[id].en).join(" / ");
  const families = r => [...new Set(required(r).flatMap(l => opts(l).map(id => ING[id]).filter(i => i.cat === "spirit").map(i => i.family)))];

  /* ---------- filters ---------- */
  // One filter row per tag group, tags in each row ordered by how many drinks use them.
  const TAG_ROWS = (() => {
    const n = {}; recipes.forEach(r => r.tags.forEach(t => n[t] = (n[t] || 0) + 1));
    const grouped = new Set(Object.keys(TAG_ZH));
    return TAG_GROUPS.map((g, i) => ({
      label: g.label,
      tags: Object.keys(n).filter(t => t in g.tags || (i === 0 && !grouped.has(t))).sort((a, b) => n[b] - n[a] || a.localeCompare(b))
    })).filter(row => row.tags.length);
  })();

  function matches(r) {
    if (state.q) {
      const hay = [r.name, r.zh, ...r.tags, ...r.tags.map(t => TAG_ZH[t] || ""), r.method, r.glass,
        ...r.ingredients.flatMap(l => opts(l).flatMap(id => [ING[id].en, ING[id].zh]))].join(" ").toLowerCase();
      if (!state.q.toLowerCase().split(/\s+/).every(w => hay.includes(w))) return false;
    }
    if (state.base && !families(r).includes(state.base)) return false;
    for (const t of state.tags) if (!r.tags.includes(t)) return false;
    for (const [k, v] of Object.entries(state.flavor)) {
      if (v === "low" && r.flavor[k] > 2) return false;
      if (v === "high" && r.flavor[k] < 3) return false;
    }
    return true;
  }

  /* ---------- amounts ---------- */
  function fracOz(x) {
    const F = [[0, ""], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, ""]];
    let w = Math.floor(x), rem = x - w;
    const hit = F.find(([v]) => Math.abs(v - rem) < 0.04);
    if (!hit) return String(+x.toFixed(2));
    if (hit[0] === 1) { w += 1; return String(w); }
    return (w ? w : "") + hit[1] || "0";
  }
  const fmtMl = ml => String(ml >= 100 ? Math.round(ml) : Math.round(ml * 2) / 2);
  function fmtAmt(l, mult) {
    if (l.unit === "top") return "Top";
    if (l.amt == null) return "";
    const vals = Array.isArray(l.amt) ? l.amt : [l.amt];
    if (l.unit === "oz" || l.unit === "ml") {
      const out = vals.map(v => { const oz = (l.unit === "oz" ? v : v / 30) * mult; return state.unit === "oz" ? fracOz(oz) : fmtMl(oz * 30); });
      return out.join("–") + " " + state.unit;
    }
    const out = vals.map(v => String(+(v * mult).toFixed(2)));
    if (l.unit === "dash") return out.join("–") + (out.length === 1 && out[0] === "1" ? " dash" : " dashes");
    return out.join("–");
  }

  /* ---------- picker ---------- */
  function renderPicker() {
    $("#picker").innerHTML = CATS.map(([cat, label]) => {
      const items = ingredients.filter(i => i.cat === cat);
      if (!items.length) return "";
      return `<div class="pick-group"><h3>${label}</h3><div class="chips">${items.map(i =>
        `<button class="chip ing ${state.have.has(i.id) ? "on" : ""}" data-ing="${i.id}">${esc(i.pick || i.en)}<small>${esc(i.pickZh || i.zh)}</small></button>`
      ).join("")}</div></div>`;
    }).join("");
    const n = state.have.size;
    $("#barCount").textContent = n ? `${n} selected` : "";
    $("#sharedNote").hidden = !state.shared;
  }

  /* ---------- filter chips ---------- */
  const tagLabel = t => esc(t) + (TAG_ZH[t] ? `<small>${esc(TAG_ZH[t])}</small>` : "");
  const TOP_TAGS = 8; // a long row shows its most-used tags; the rest sit behind "+N more"
  function renderFilters() {
    $("#baseChips").innerHTML = FAMILIES.filter(f => recipes.some(r => families(r).includes(f)))
      .map(f => `<button class="chip ${state.base === f ? "on" : ""}" data-base="${f}">${f}</button>`).join("");
    $("#flavorChips").innerHTML = FLAVORS.map(([k, en, zh]) => {
      const v = state.flavor[k];
      const txt = v === "low" ? `Low ${en.toLowerCase()}` : v === "high" ? `High ${en.toLowerCase()}` : en;
      return `<button class="chip tri ${v ? "on" : ""}" data-flavor="${k}" title="Click to cycle: any → low → high">${txt}<small>${zh}</small></button>`;
    }).join("");
    $("#tagRows").innerHTML = TAG_ROWS.map(({ label, tags }) => {
      // A row only folds when it is long; a selected tag stays visible while folded.
      const foldable = tags.length > TOP_TAGS + 2, open = state.openRows.has(label);
      const shown = foldable && !open ? tags.filter((t, i) => i < TOP_TAGS || state.tags.has(t)) : tags;
      const hidden = tags.length - shown.length;
      const more = foldable && (open || hidden)
        ? `<button class="chip more" data-more="${esc(label)}" aria-expanded="${open}">${open ? "Show less" : `+${hidden} more`}</button>` : "";
      return `<div class="filter-row"><span class="filter-label">${esc(label)}</span><div class="chips">${
        shown.map(t => `<button class="chip ${state.tags.has(t) ? "on" : ""}" data-tag="${esc(t)}">${tagLabel(t)}</button>`).join("")}${more}</div></div>`;
    }).join("");
    const on = (state.base ? 1 : 0) + state.tags.size + Object.keys(state.flavor).length;
    $("#filterCount").textContent = on ? `${on} active` : "";
  }

  /* ---------- cards ---------- */
  /* ---------- taste wheel ---------- */
  // Axes clockwise from the top, so fresh/citrus drinks lean top-right and boozy/bitter ones bottom-left.
  const WHEEL = ["refreshing", "sour", "sweet", "bitter", "strong"].map(k => FLAVORS.find(f => f[0] === k));
  const WHEEL_SIZE = {
    sm: { W: 190, H: 104, R: 36, cy: 56, gap: 6, dot: 2.5, fs: 10, lh: 12 },
    lg: { W: 320, H: 230, R: 80, cy: 124, gap: 10, dot: 4, fs: 13, lh: 16 }
  };
  const n1 = v => +v.toFixed(1);
  function wheel(f, size) {
    const { W, H, R, cy, gap, dot, fs, lh } = WHEEL_SIZE[size], cx = W / 2, lg = size === "lg";
    const ang = i => -Math.PI / 2 + i * 2 * Math.PI / WHEEL.length;
    const at = (i, r) => [n1(cx + r * Math.cos(ang(i))), n1(cy + r * Math.sin(ang(i)))];
    const poly = ps => ps.map(p => p.join(",")).join(" ");
    const rings = [1, 2, 3, 4, 5].map(l =>
      `<polygon class="ring${l === 5 ? " outer" : ""}" points="${poly(WHEEL.map((_, i) => at(i, R * l / 5)))}"/>`).join("");
    const spokes = WHEEL.map((_, i) => { const [x, y] = at(i, R); return `<line class="spoke" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; }).join("");
    const vals = WHEEL.map(([k], i) => at(i, R * (f[k] || 0) / 5));
    const dots = WHEEL.map(([k, en], i) => `<circle class="pt" cx="${vals[i][0]}" cy="${vals[i][1]}" r="${dot}"><title>${en}: ${f[k]}/5</title></circle>`).join("");
    const labels = WHEEL.map(([k, en, zh], i) => {
      const [x, y] = at(i, R + gap), c = Math.cos(ang(i)), s = Math.sin(ang(i)), lines = lg ? 2 : 1;
      const anchor = Math.abs(c) < 0.2 ? "middle" : c > 0 ? "start" : "end";
      const base = s < -0.9 ? y - (lines - 1) * lh - 2          // top: text sits above the point
        : s > 0.5 ? y + fs * 0.85                                  // bottom: text hangs below
        : y + fs * 0.35 - (lines - 1) * lh / 2;                    // sides: centred on the point
      const val = lg ? `<tspan class="val" x="${x}" dy="${lh}">${f[k]}/5</tspan>` : "";
      return `<text x="${x}" y="${n1(base)}" text-anchor="${anchor}">${en} <tspan class="zh">${zh}</tspan>${val}</text>`;
    }).join("");
    const aria = "Taste: " + WHEEL.map(([k, en]) => `${en} ${f[k]} of 5`).join(", ");
    return `<svg class="wheel ${size}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${rings}${spokes}<polygon class="area" points="${poly(vals)}"/>${dots}${labels}</svg>`;
  }

  function card(r, miss) {
    const barOn = state.have.size > 0;
    const ings = required(r).map(l => {
      const bad = barOn && !lineOk(l);
      return `<span class="${bad ? "miss" : ""}">${esc(shortName(l))}</span>`;
    }).join('<span class="dot">·</span>');
    const need = !barOn || !miss.length ? "" : miss.length === 1
      ? `<p class="need">Need ${esc(shortName(miss[0]))}</p>`
      : `<p class="need far">Missing ${miss.length}</p>`;
    return `<a class="card" href="#/${r.id}" data-id="${r.id}">
      <div class="card-head">
        <div class="card-top"><span class="num">${NUM[r.id]}</span><span class="meta">${esc(r.method)} · ${esc(r.glass)}</span></div>
        <h3>${esc(r.name)}</h3><p class="zh">${esc(r.zh)}</p>
        <p class="ings">${ings}</p>
        ${need}
      </div>
      <div class="flav">${wheel(r.flavor, "sm")}</div>
      <div class="chips card-tags">${r.tags.filter(t => CARD_TAGS.has(t)).map(t => `<span class="chip static">${tagLabel(t)}</span>`).join("")}</div>
    </a>`;
  }

  function nextBuys(list) {
    const m = new Map();
    for (const r of list) {
      const miss = missing(r);
      if (miss.length !== 1) continue;
      for (const id of opts(miss[0])) { if (!m.has(id)) m.set(id, []); m.get(id).push(r); }
    }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length || ING[a[0]].en.localeCompare(ING[b[0]].en)).slice(0, 5);
  }

  function renderResults() {
    const list = recipes.filter(matches);
    const out = [];
    if (!list.length) {
      out.push(`<p class="empty">No drinks match these filters. <button class="link" id="resetFilters">Reset filters</button></p>`);
    } else if (!state.have.size) {
      out.push(`<div class="grid">${list.map(r => card(r, [])).join("")}</div>`);
    } else {
      const withMiss = list.map(r => [r, missing(r)]);
      const ready = withMiss.filter(([, m]) => m.length === 0);
      const one = withMiss.filter(([, m]) => m.length === 1);
      const rest = withMiss.filter(([, m]) => m.length > 1).sort((a, b) => a[1].length - b[1].length);
      const buys = nextBuys(list);
      if (buys.length) {
        out.push(`<div class="buys"><h2>Best bottle to add next</h2><ol>${buys.map(([id, rs]) =>
          `<li><b>${esc(ING[id].en)}</b> <span class="zhs">${esc(ING[id].zh)}</span><span class="unlock">+${rs.length} · ${rs.map(r => esc(r.name)).join(", ")}</span></li>`
        ).join("")}</ol></div>`);
      }
      const sec = (title, items, cls) => items.length ? `<h2 class="sec ${cls}">${title} <span>${items.length}</span></h2><div class="grid">${items.map(([r, m]) => card(r, m)).join("")}</div>` : "";
      out.push(ready.length ? sec("Ready to make", ready, "ok") : `<h2 class="sec ok">Ready to make <span>0</span></h2><p class="empty">Nothing yet — pick a few more ingredients.</p>`);
      out.push(sec("One ingredient away", one, "one"));
      out.push(sec("Further away", rest, "far"));
    }
    $("#results").innerHTML = out.join("");
    const ready = recipes.filter(r => !missing(r).length).length;
    $("#count").textContent = `${recipes.length} drinks` + (state.have.size ? ` · ${ready} ready to make` : "");
  }

  /* ---------- method highlighting ---------- */
  // Bartending verbs set in bold, and this recipe's own ingredients (by name or `aka`) marked.
  const ACTIONS = ["dry-shake", "double-strain", "shake", "stir", "strain", "muddle", "pour", "add", "top", "fill", "garnish", "serve", "float", "rinse", "express"];
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const alt = words => [...new Set(words.map(w => w.toLowerCase()))].sort((a, b) => b.length - a.length).map(reEsc).join("|");
  function stepMarker(r) {
    const names = r.ingredients.flatMap(l => opts(l).flatMap(id => [ING[id].en, ...(ING[id].aka || [])]));
    const re = new RegExp(`(?<![\\w-])(?:(${alt(names)})|(${alt(ACTIONS)}))(?![\\w-])`, "gi");
    return s => {
      let out = "", last = 0;
      for (const m of s.matchAll(re)) {
        out += esc(s.slice(last, m.index)) + (m[1] ? `<span class="hl-ing">${esc(m[0])}</span>` : `<b class="hl-act">${esc(m[0])}</b>`);
        last = m.index + m[0].length;
      }
      return out + esc(s.slice(last));
    };
  }

  /* ---------- detail ---------- */
  function renderDetail(id) {
    const r = recipes.find(x => x.id === id);
    if (!r) return closeDetail();
    const barOn = state.have.size > 0;
    const mark = l => !barOn ? "" : lineOk(l) ? `<span class="mk ok" title="You have this">✓</span>` : `<span class="mk no" title="Missing">✕</span>`;
    const row = l => {
      const en = l.label || shortName(l);
      const zh = opts(l).map(i => ING[i].zh).join(" / ");
      return `<li><span class="amt">${fmtAmt(l, state.servings)}</span><span class="nm">${esc(en)}<small>${esc(zh)}${l.note ? " · " + esc(l.note) : ""}</small></span>${mark(l)}</li>`;
    };
    const req = required(r), gar = r.ingredients.filter(l => l.garnish), markStep = stepMarker(r);
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      <p class="eyebrow">No. ${NUM[r.id]} · ${esc(families(r).join(" / "))}</p>
      <h2 class="d-title">${esc(r.name)}</h2>
      <p class="d-zh">${esc(r.zh)}</p>
      <dl class="d-meta">
        <div><dt>Method</dt><dd>${esc(r.method)}</dd></div>
        <div><dt>Glass</dt><dd>${esc(r.glass)}</dd></div>
        ${r.ice ? `<div><dt>Ice</dt><dd>${esc(r.ice)}</dd></div>` : ""}
      </dl>

      <section>
        <div class="d-head">
          <h3>Ingredients</h3>
          <div class="controls">
            <div class="stepper"><button data-serv="-1" aria-label="Fewer">−</button><span>${state.servings} ${state.servings === 1 ? "serving" : "servings"}</span><button data-serv="1" aria-label="More">+</button></div>
            <div class="seg"><button data-unit="oz" class="${state.unit === "oz" ? "on" : ""}">oz</button><button data-unit="ml" class="${state.unit === "ml" ? "on" : ""}">ml</button></div>
          </div>
        </div>
        <ul class="ing-list">${req.map(row).join("")}</ul>
        ${gar.length ? `<h4>Garnish <span class="opt">optional</span></h4><ul class="ing-list gar">${gar.map(row).join("")}</ul>` : ""}
      </section>

      <section>
        <h3>Method</h3>
        <ol class="steps">${r.steps.map(s => `<li>${markStep(s)}</li>`).join("")}</ol>
        ${r.filled ? `<p class="filled">${esc(r.filled)}</p>` : ""}
        ${r.tips ? r.tips.map(t => `<p class="tip"><b>Tip</b> ${esc(t)}</p>`).join("") : ""}
        ${r.batch ? `<p class="tip"><b>Batch</b> ${esc(r.batch)}</p>` : ""}
      </section>

      <section class="d-taste">
        <h3>Taste</h3>
        ${wheel(r.flavor, "lg")}
        <div class="chips d-tags">${r.tags.map(t => `<span class="chip static">${tagLabel(t)}</span>`).join("")}</div>
      </section>`;
    $("#overlay").hidden = false;
    document.body.classList.add("noscroll");
  }

  function closeDetail() {
    $("#overlay").hidden = true;
    document.body.classList.remove("noscroll");
    if (location.hash) history.pushState(null, "", location.pathname + location.search);
  }

  const currentId = () => location.hash.startsWith("#/") ? decodeURIComponent(location.hash.slice(2)) : null;
  function route() { const id = currentId(); if (id) { state.servings = 1; renderDetail(id); } else { $("#overlay").hidden = true; document.body.classList.remove("noscroll"); } }

  /* ---------- my bar: save / share ---------- */
  function dropSharedParam() {
    const p = new URLSearchParams(location.search);
    p.delete("have");
    const qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }
  // Any edit makes the current selection this browser's own bar.
  function barChanged() {
    try { localStorage.setItem(KEY, JSON.stringify([...state.have])); } catch { /* storage blocked: keep it for this visit only */ }
    if (state.shared) { state.shared = false; dropSharedParam(); }
    renderPicker(); renderResults();
  }
  function backToMyBar() {
    state.have = new Set(known(loadBar()));
    state.shared = false;
    dropSharedParam();
    renderPicker(); renderResults();
  }
  const shareUrl = () => location.href.split(/[?#]/)[0] + (state.have.size ? "?have=" + [...state.have].join(",") : "");

  function renderAll() { renderPicker(); renderFilters(); renderResults(); }

  /* ---------- events ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a");
    if (!t) { if (e.target === $("#overlay")) closeDetail(); return; }
    const d = t.dataset;
    if (d.ing) { state.have.has(d.ing) ? state.have.delete(d.ing) : state.have.add(d.ing); barChanged(); }
    else if (d.base) { state.base = state.base === d.base ? null : d.base; renderFilters(); renderResults(); }
    else if (d.tag) { state.tags.has(d.tag) ? state.tags.delete(d.tag) : state.tags.add(d.tag); renderFilters(); renderResults(); }
    else if (d.flavor) {
      const v = state.flavor[d.flavor];
      if (!v) state.flavor[d.flavor] = "low"; else if (v === "low") state.flavor[d.flavor] = "high"; else delete state.flavor[d.flavor];
      renderFilters(); renderResults();
    }
    else if (d.serv) { state.servings = Math.min(24, Math.max(1, state.servings + +d.serv)); renderDetail(currentId()); }
    else if (d.unit) { state.unit = d.unit; renderDetail(currentId()); }
    else if (t.id === "closeDetail") closeDetail();
    else if (t.id === "clearBar") { state.have.clear(); barChanged(); }
    else if (t.id === "myBar") backToMyBar();
    else if (t.id === "resetFilters") { state.base = null; state.tags.clear(); state.flavor = {}; state.q = ""; $("#search").value = ""; renderFilters(); renderResults(); }
    else if (t.id === "copyLink") {
      const done = () => { t.textContent = "Copied"; setTimeout(() => t.textContent = "Copy link", 1400); };
      const url = shareUrl();
      navigator.clipboard?.writeText(url).then(done, () => prompt("Copy this link:", url)) ?? prompt("Copy this link:", url);
    }
    else if (t.id === "barToggle") { const open = $("#bar").classList.toggle("open"); t.setAttribute("aria-expanded", open); }
    else if (t.id === "filterToggle") { const open = $("#filters").classList.toggle("open"); t.setAttribute("aria-expanded", open); }
    else if (d.more) { state.openRows.has(d.more) ? state.openRows.delete(d.more) : state.openRows.add(d.more); renderFilters(); }
  });
  $("#search").addEventListener("input", e => { state.q = e.target.value.trim(); renderResults(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#overlay").hidden) closeDetail(); });
  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", route);

  renderAll();
  route();
})();

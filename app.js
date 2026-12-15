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
    $("#detail").className = "detail";
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      ${returnToMap ? `<p class="back-row"><button class="link" id="backToMap">← Taste map</button></p>` : ""}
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

  /* ---------- taste map ("Help me pick") ---------- */
  // Four quadrants: bitter ↔ sweet across, easy-drinking ↔ strong up and down.
  // Rough on purpose: each axis is a score minus its opposite, read as a continuous value, with a small
  // per-drink nudge so drinks with equal scores don't stack. The centre means "balanced".
  const AXES = {
    x: { lo: ["Bitter", "苦"], hi: ["Sweet", "甜"], at: f => f.sweet - f.bitter },
    y: { lo: ["Easy-drinking", "好入口"], hi: ["Strong", "烈"], at: f => f.strong - f.refreshing }
  };
  const QUADS = [ // [left/right, top/bottom, name, Chinese]
    [-1, 1, "Bitter & strong", "苦而烈"], [1, 1, "Sweet & strong", "甜而烈"],
    [-1, -1, "Bitter & easy", "苦而好入口"], [1, -1, "Sweet & easy", "甜而好入口"]
  ];
  let returnToMap = false; // a drink opened from the map closes back to the map
  // On touch screens the first tap on a dot names it, the second opens it.
  let lastPointer = "mouse", armedDot = null, showMapTip = () => {};
  document.addEventListener("pointerdown", e => { lastPointer = e.pointerType; }, true);
  const unit = (s, k) => { let h = 2166136261 ^ k; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }; // stable 0–1 per drink

  function renderPick() {
    const barOn = state.have.size > 0, filtered = recipes.some(r => !matches(r));
    $("#detail").className = "detail wide";
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      <p class="eyebrow">Help me pick · 帮我选</p>
      <h2 class="d-title">Taste map</h2>
      <p class="d-zh">Roughly where each drink sits: bitter to sweet across, easy-drinking to strong up and down. Pick one to open its recipe.</p>
      ${barOn ? `<div class="map-bar"><span class="map-legend"><span class="k ok">Ready to make</span><span class="k one">One away</span><span class="k far">Further</span></span></div>` : ""}
      <div class="map" id="map"></div>
      ${filtered ? `<p class="map-note">Faded dots don't match your current filters.</p>` : ""}`;
    $("#overlay").hidden = false;
    document.body.classList.add("noscroll");
    drawMap();
  }

  let measureCtx;
  const textWidth = (s, font) => {
    measureCtx = measureCtx || document.createElement("canvas").getContext("2d");
    measureCtx.font = font;
    return measureCtx.measureText(s).width;
  };
  function drawMap() {
    const box = $("#map");
    if (!box) return;
    const W = Math.round(box.clientWidth), small = W < 520;
    const H = Math.round(small ? W * 1.1 : Math.min(500, Math.max(340, W * 0.6)));
    const FS = small ? 11 : 12, QS = small ? 14 : 16;
    const sans = getComputedStyle(document.body).fontFamily;
    const serif = getComputedStyle(document.documentElement).getPropertyValue("--serif");
    const P = { l: 10, r: 10, t: 26, b: 26 }; // room for the pole names above and below
    const cx = (P.l + W - P.r) / 2, cy = (P.t + H - P.b) / 2;
    const iw = (W - P.l - P.r) / 2 - 16, ih = (H - P.t - P.b) / 2 - 16;
    const barOn = state.have.size > 0;
    const status = p => !barOn ? "" : !p.miss.length ? "ok" : p.miss.length === 1 ? "one" : "far";

    const pts = recipes.map((r, i) => ({
      i, r, miss: missing(r), on: matches(r),
      vx: AXES.x.at(r.flavor) + (unit(r.id, 1) - 0.5) * 0.7,
      vy: AXES.y.at(r.flavor) + (unit(r.id, 2) - 0.5) * 0.7
    }));
    // Both halves of an axis share one scale, set by the drink farthest from the middle.
    const xm = Math.max(...pts.map(p => Math.abs(p.vx))) + 0.8, ym = Math.max(...pts.map(p => Math.abs(p.vy))) + 0.8;
    pts.forEach(p => { p.x = cx + p.vx / xm * iw; p.y = cy - p.vy / ym * ih; });
    // Push apart dots that land too close to read or tap.
    const GAP = 18;
    for (let k = 0; k < 80; k++) {
      let moved = false;
      for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
        const A = pts[a], B = pts[b];
        let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
        if (d >= GAP) continue;
        if (d < 0.01) { const t = unit(B.r.id, 3) * 2 * Math.PI; dx = Math.cos(t); dy = Math.sin(t); d = 1; }
        const push = (GAP - d) / 2;
        A.x -= dx / d * push; A.y -= dy / d * push; B.x += dx / d * push; B.y += dy / d * push;
        moved = true;
      }
      pts.forEach(p => { p.x = Math.min(W - P.r - 8, Math.max(P.l + 8, p.x)); p.y = Math.min(H - P.b - 8, Math.max(P.t + 8, p.y)); });
      if (!moved) break;
    }

    // Pole names at the four ends of the cross, quadrant names in the corners.
    const taken = pts.map(p => [p.x - 6, p.y - 6, p.x + 6, p.y + 6]);
    const textBox = (x, y, anchor, w, h) => { const x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2; return [x0, y - h, x0 + w, y + 2]; };
    const poleText = ([en, zh], x, y, anchor) => {
      taken.push(textBox(x, y, anchor, textWidth(`${en} ${zh}`, `600 ${FS}px ${sans}`), FS));
      return `<text class="pole" font-size="${FS}" x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}">${en} <tspan class="zh">${zh}</tspan></text>`;
    };
    const poles = poleText(AXES.x.lo, P.l, cy - 8, "start") + poleText(AXES.x.hi, W - P.r, cy - 8, "end")
      + poleText(AXES.y.hi, cx, P.t - 10, "middle") + poleText(AXES.y.lo, cx, H - 8, "middle");
    const quads = QUADS.map(([sx, sy, en, zh]) => {
      const x = sx < 0 ? P.l + 2 : W - P.r - 2, y = sy > 0 ? P.t + QS : H - P.b - 4, anchor = sx < 0 ? "start" : "end";
      taken.push(textBox(x, y, anchor, textWidth(en, `italic 500 ${QS}px ${serif}`) + textWidth(" " + zh, `${FS}px ${sans}`), QS));
      return `<text class="quad" font-size="${QS}" x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}">${en}<tspan class="zh" font-size="${FS}"> ${zh}</tspan></text>`;
    }).join("");
    const cross = `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${n1(cy)}" y2="${n1(cy)}"/><line class="axis" x1="${n1(cx)}" x2="${n1(cx)}" y1="${P.t}" y2="${H - P.b}"/>`;

    // Name labels: right, left, above, below or a diagonal of the dot, the first that touches nothing.
    // Crowded dots choose first; a name with no clean spot is left off, and hover or tap still shows it.
    const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const inside = b => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H;
    pts.forEach(p => { p.crowd = pts.filter(q => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 60).length; });
    [...pts].sort((a, b) => b.crowd - a.crowd || a.x - b.x).forEach(p => {
      if (!p.on) return;
      const w = textWidth(p.r.name, `${FS}px ${sans}`), h = FS, base = FS * 0.35;
      const spots = [
        [p.x + 9, p.y + base, "start", [p.x + 8, p.y - h / 2, p.x + 10 + w, p.y + h / 2]],
        [p.x - 9, p.y + base, "end", [p.x - 10 - w, p.y - h / 2, p.x - 8, p.y + h / 2]],
        [p.x, p.y - 10, "middle", [p.x - w / 2, p.y - 10 - h, p.x + w / 2, p.y - 8]],
        [p.x, p.y + 10 + h * 0.8, "middle", [p.x - w / 2, p.y + 8, p.x + w / 2, p.y + 10 + h]],
        [p.x + 4, p.y - 9, "start", [p.x + 4, p.y - 9 - h, p.x + 4 + w, p.y - 7]],
        [p.x - 4, p.y - 9, "end", [p.x - 4 - w, p.y - 9 - h, p.x - 4, p.y - 7]],
        [p.x + 4, p.y + 9 + h * 0.8, "start", [p.x + 4, p.y + 7, p.x + 4 + w, p.y + 9 + h]],
        [p.x - 4, p.y + 9 + h * 0.8, "end", [p.x - 4 - w, p.y + 7, p.x - 4, p.y + 9 + h]]
      ];
      const roomy = b => [b[0] - 4, b[1], b[2] + 4, b[3]]; // keep a little air between neighbouring names
      const cost = s => (inside(s[3]) ? 0 : 1e6) + taken.reduce((c, b, j) => j === p.i ? c : c + overlap(roomy(s[3]), b), 0);
      const spot = spots.find(s => cost(s) === 0);
      if (spot) { p.label = spot; taken.push(spot[3]); }
    });

    const scores = f => `sweet ${f.sweet}, bitter ${f.bitter}, strong ${f.strong}, refreshing ${f.refreshing}`;
    const dots = [...pts].sort((a, b) => a.on - b.on).map(p => `
      <a class="pt ${status(p)}${p.on ? "" : " off"}" href="#/${p.r.id}" data-map="${p.r.id}" aria-label="${esc(`${p.r.name}: ${scores(p.r.flavor)}`)}">
        <circle class="hitarea" cx="${n1(p.x)}" cy="${n1(p.y)}" r="14"/>
        <circle class="halo" cx="${n1(p.x)}" cy="${n1(p.y)}" r="9"/>
        <circle class="dot" cx="${n1(p.x)}" cy="${n1(p.y)}" r="5"/>
        ${p.label ? `<text class="pt-label" font-size="${FS}" x="${n1(p.label[0])}" y="${n1(p.label[1])}" text-anchor="${p.label[2]}">${esc(p.r.name)}</text>` : ""}
      </a>`).join("");
    box.innerHTML = `<svg class="map-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Taste map: bitter to sweet across, easy-drinking to strong up">${quads}${cross}${poles}${dots}</svg><div class="map-tip" hidden></div>`;

    // Hover or keyboard focus names the drink and, with a bar set, says whether you can make it.
    const tip = box.querySelector(".map-tip");
    const show = (a, touch) => {
      const p = pts.find(q => q.r.id === a.dataset.map);
      const line = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; tip.append(e); };
      tip.replaceChildren();
      line("b", "", p.r.name); line("span", "zh", p.r.zh);
      if (barOn) line("div", "st " + status(p), !p.miss.length ? "Ready to make" : p.miss.length === 1 ? `Need ${shortName(p.miss[0])}` : `Missing ${p.miss.length}`);
      if (touch) line("div", "hint", "Tap again to open");
      tip.hidden = false;
      let left = p.x + 14, top = p.y - tip.offsetHeight - 10;
      if (left + tip.offsetWidth > W) left = p.x - tip.offsetWidth - 14;
      if (top < 0) top = p.y + 14;
      tip.style.left = left + "px"; tip.style.top = top + "px";
    };
    box.onpointerover = box.onfocusin = e => { const a = e.target.closest("a.pt"); if (a) show(a); };
    box.onpointerout = e => {
      if (e.pointerType === "touch") return; // a tap keeps its tooltip until the next tap
      if (!e.relatedTarget || !e.target.closest("a.pt")?.contains(e.relatedTarget)) tip.hidden = true;
    };
    box.onfocusout = () => { if (lastPointer !== "touch") tip.hidden = true; };
    box.onclick = e => { if (!e.target.closest("a.pt")) { tip.hidden = true; armedDot = null; } };
    showMapTip = a => show(a, true);
    armedDot = null;
  }

  function closeDetail() {
    if (returnToMap) { returnToMap = false; history.back(); return; }
    $("#overlay").hidden = true;
    document.body.classList.remove("noscroll");
    if (location.hash) history.pushState(null, "", location.pathname + location.search);
  }

  const currentId = () => location.hash.startsWith("#/") ? decodeURIComponent(location.hash.slice(2)) : null;
  function route() {
    $("#overlay").scrollTop = 0;
    if (location.hash === "#pick") { returnToMap = false; return renderPick(); }
    const id = currentId();
    if (id) { state.servings = 1; renderDetail(id); }
    else { returnToMap = false; $("#overlay").hidden = true; document.body.classList.remove("noscroll"); }
  }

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
    else if (d.map) {
      e.preventDefault();
      if (lastPointer === "touch" && e.detail !== 0 && armedDot !== d.map) { armedDot = d.map; showMapTip(t); return; }
      returnToMap = true; location.hash = "/" + d.map;
    }
    else if (t.id === "pickBtn") location.hash = "pick";
    else if (t.id === "closeDetail" || t.id === "backToMap") closeDetail();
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
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (location.hash === "#pick") drawMap(); }, 120); });
  document.fonts?.ready.then(() => { if (location.hash === "#pick") drawMap(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#overlay").hidden) closeDetail(); });
  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", route);

  renderAll();
  route();
})();

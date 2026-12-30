(() => {
  const { ingredients, recipes, tagGroups: TAG_GROUPS = [] } = window.BAR;
  const TAG_ZH = Object.assign({}, ...TAG_GROUPS.map(g => g.tags));
  const CARD_TAGS = new Set(TAG_GROUPS.filter(g => g.onCards).flatMap(g => Object.keys(g.tags)));
  const ING = Object.fromEntries(ingredients.map(i => [i.id, i]));
  const NUM = Object.fromEntries(recipes.map((r, i) => [r.id, String(i + 1).padStart(2, "0")]));
  const BY_ID = Object.fromEntries(recipes.map(r => [r.id, r]));
  const CATS = [
    ["spirit", "Spirits"], ["liqueur", "Liqueurs & amari"], ["beer", "Beer"], ["wine", "Wine & vermouth"], ["bitters", "Bitters"],
    ["syrup", "Syrups"], ["fresh", "Fresh & juice"], ["mixer", "Mixers"],
    ["pantry", "Pantry"], ["garnish", "Garnish"]
  ];
  const FLAVORS = [["sweet", "Sweet", "甜"], ["sour", "Sour", "酸"], ["bitter", "Bitter", "苦"], ["strong", "Strong", "烈"], ["refreshing", "Refreshing", "清爽"]];
  const FAMILIES = ["Vodka", "Gin", "Whiskey", "Tequila", "Mezcal", "Rum", "Brandy", "Soju", "Beer", "Sparkling wine"];

  /* My Bar lives in this browser's localStorage. A ?have= link shows someone else's bar
     without touching yours; it only becomes yours once you change a selection. */
  const KEY = "cocktail.have";
  const LANG_KEY = "cocktail.methodLang"; // "en" or "zh": which language the Method section shows
  const BAR_LANG_KEY = "cocktail.barLang";  // "en" or "zh": My Bar's ingredient names, one language at a time
  const MAP_LANG_KEY = "cocktail.mapLang";  // "en" or "zh": the drinks' names on the taste map
  const UNIT_KEY = "cocktail.unit";         // "oz" or "ml": how amounts are shown on the drink pages
  const DRAFT_KEY = "cocktail.stockDraft";
  const SORT_KEY = "cocktail.sort";         // how the menu is ordered: menu | base | signature
  const VIEW_KEY = "cocktail.view";         // grid (cards) or list  // the stock page's unsent edits, on this device
  const TODAY_ONLY_KEY = "cocktail.todayOnly"; // "0" once "Show all" was picked: today's menu then lists every drink
  const REPO = "lusinlusin/cocktails";      // "Publish" opens a stock issue here (.github/workflows/today-stock.yml)
  const loadBar = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const known = ids => ids.filter(id => ING[id]);
  const sharedParam = new URLSearchParams(location.search).get("have");

  const state = { have: new Set(), shared: sharedParam != null, q: "", base: null, tags: new Set(), openRows: new Set(), today: null, published: null, todayOnly: localStorage.getItem(TODAY_ONLY_KEY) !== "0", draft: null, lang: localStorage.getItem(LANG_KEY) === "zh" ? "zh" : "en", barLang: localStorage.getItem(BAR_LANG_KEY) === "zh" ? "zh" : "en", mapLang: localStorage.getItem(MAP_LANG_KEY) === "zh" ? "zh" : "en", flavor: {}, unit: localStorage.getItem(UNIT_KEY) === "ml" ? "ml" : "oz", servings: 1 };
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
  const families = r => [...new Set(required(r).flatMap(l => opts(l).map(id => ING[id]).filter(i => i.family).map(i => i.family)))];

  /* ---------- today's stock ---------- */
  // today.json (written by the publish workflow) lists the bar's stock: `have` and `low` ingredient ids;
  // anything not listed is out. Only with "on": true does the menu show today's availability. With no
  // file, or "on": false, the site is the plain menu.
  // Levels: 2 have, 1 low, 0 out. Stock follows the same rules as My Bar (bourbon counts as whiskey,
  // sugar as simple syrup), and a line with alternatives is as good as its best one.
  const LEVELS = [[2, "Have", "有"], [1, "Low", "少"], [0, "Out", "无"]];
  const stockMap = s => new Map([...(s.have || []).map(id => [id, 2]), ...(s.low || []).map(id => [id, 1])].filter(([id]) => ING[id]));
  function level(req, st) {
    let v = st.get(req) || 0;
    for (const [h, lv] of st) if (lv > v && ancestors(h).includes(req)) v = lv;
    for (const f of ING[req]?.from || []) v = Math.max(v, level(f, st));
    return v;
  }
  // A drink is as available as its scarcest required line; garnishes never count.
  function stockStatus(r, st) {
    const lines = required(r).map(l => [l, Math.max(...opts(l).map(id => level(id, st)))]);
    const at = v => lines.filter(([, x]) => x === v).map(([l]) => l);
    return { lv: Math.min(...lines.map(([, x]) => x)), out: at(0), low: at(1) };
  }
  const todayOf = r => state.today?.status[r.id];
  const fmtWhen = iso => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  /* ---------- filters ---------- */
  // One filter row per tag group, tags in each row ordered by how many drinks use them.
  const TAG_ROWS = (() => {
    const n = {}; recipes.forEach(r => r.tags.forEach(t => n[t] = (n[t] || 0) + 1));
    const grouped = new Set(Object.keys(TAG_ZH));
    return TAG_GROUPS.map((g, i) => ({
      label: g.label, folded: !!g.folded,
      // a group's `first` tags ("Mocktail") lead the row, whatever their count
      tags: Object.keys(n).filter(t => t in g.tags || (i === 0 && !grouped.has(t)))
        .sort((a, b) => ((g.first || []).includes(b) - (g.first || []).includes(a)) || n[b] - n[a] || a.localeCompare(b))
    })).filter(row => row.tags.length);
  })();

  const hiddenToday = r => state.today && state.todayOnly && todayOf(r).lv === 0;
  function matches(r) {
    if (hiddenToday(r)) return false;
    if (state.q) {
      const hay = [r.name, r.zh, ...r.tags, ...r.tags.map(t => TAG_ZH[t] || ""), r.method, r.glass,
        ...r.ingredients.flatMap(l => opts(l).flatMap(id => [ING[id].en, ING[id].zh])),
        ...(r.variants?.list || []).flatMap(v => [v.name, v.zh]),
        r.mocktail ? "virgin non-alcoholic alcohol-free zero-proof 无酒精 不含酒精" : ""].join(" ").toLowerCase(); // other words for "Mocktail"
      if (!state.q.toLowerCase().split(/\s+/).every(w => hay.includes(w))) return false;
    }
    if (state.base && !families(r).includes(state.base)) return false;
    for (const t of state.tags) if (!r.tags.includes(t)) return false;
    for (const [k, v] of Object.entries(state.flavor)) {
      if (v === "low" && Math.round(r.flavor[k]) > 2) return false;
      if (v === "high" && Math.round(r.flavor[k]) < 3) return false;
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
  const SPOON_ML = 5;      // a bar spoon or a teaspoon: 5 ml
  function fmtAmt(l, mult) {
    if (l.unit === "top") return "Top";
    if (l.amt == null) return "";
    const vals = Array.isArray(l.amt) ? l.amt : [l.amt];
    if (l.unit === "oz" || l.unit === "ml") {
      const out = vals.map(v => { const oz = (l.unit === "oz" ? v : v / 30) * mult; return state.unit === "oz" ? fracOz(oz) : fmtMl(oz * 30); });
      return out.join("–") + " " + state.unit;
    }
    if ((l.unit === "barspoon" || l.unit === "tsp") && state.unit === "ml")
      return vals.map(v => fmtMl(v * SPOON_ML * mult)).join("–") + " ml";
    const out = vals.map(v => String(+(v * mult).toFixed(2)));
    if (l.unit === "dash") return out.join("–") + (out.length === 1 && out[0] === "1" ? " dash" : " dashes");
    if (l.unit === "barspoon") return out.join("–") + (out.length === 1 && out[0] === "1" ? " bar spoon" : " bar spoons");
    if (l.unit === "tsp") return out.join("–") + " tsp";
    if (l.unit === "bottle" || l.unit === "can") return out.join("–") + " " + l.unit + (out.length === 1 && out[0] === "1" ? "" : "s");
    return out.join("–");
  }
  // An amount written in text as {15 ml} or {40-50 ml} (Method steps, ingredient notes) follows oz / ml and the servings.
  const amtTokens = html => html.replace(/\{(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?\s*(oz|ml)\}/gi,
    (m, a, b, u) => `<span class="v-amt">${fmtAmt({ amt: b ? [+a, +b] : +a, unit: u.toLowerCase() }, state.servings)}</span>`);

  /* ---------- picker ---------- */
  function renderPicker() {
    const zh = state.barLang === "zh";
    $("#picker").innerHTML = CATS.map(([cat, label]) => {
      const items = ingredients.filter(i => i.cat === cat);
      if (!items.length) return "";
      return `<div class="pick-group"><h3>${label}</h3><div class="chips">${items.map(i =>
        // one language at a time (the EN / 中文 switch); the other shows on hover
        `<button class="chip ing ${state.have.has(i.id) ? "on" : ""}" data-ing="${i.id}"${zh ? ' lang="zh"' : ""} title="${esc(zh ? i.pick || i.en : i.pickZh || i.zh)}">${esc(zh ? i.pickZh || i.zh : i.pick || i.en)}</button>`
      ).join("")}</div></div>`;
    }).join("");
    document.querySelectorAll("[data-barlang]").forEach(b => { const on = b.dataset.barlang === state.barLang; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const n = state.have.size;
    $("#barCount").textContent = n ? `${n} selected` : "";
    $("#barBtnCount").textContent = n ? ` · ${n}` : "";
    $("#sharedNote").hidden = !state.shared;
  }

  /* ---------- filter chips ---------- */
  const tagLabel = t => esc(t) + (TAG_ZH[t] ? `<small>${esc(TAG_ZH[t])}</small>` : "");
  const MORE_KEY = "__more"; // state.openRows key for the folded rows (tagGroups with folded: true)
  function renderFilters() {
    $("#baseChips").innerHTML = FAMILIES.filter(f => recipes.some(r => families(r).includes(f)))
      .map(f => `<button class="chip ${state.base === f ? "on" : ""}" data-base="${f}">${f}</button>`).join("");
    $("#flavorChips").innerHTML = FLAVORS.map(([k, en, zh]) => {
      const v = state.flavor[k];
      const txt = v === "low" ? `Low ${en.toLowerCase()}` : v === "high" ? `High ${en.toLowerCase()}` : en;
      return `<button class="chip tri ${v ? "on" : ""}" data-flavor="${k}" title="Click to cycle: any → low → high">${txt}<small>${zh}</small></button>`;
    }).join("");
    // Folded rows (Other) stay hidden until "More"; one with a selected tag always shows, so no active filter is out of sight.
    const moreOpen = state.openRows.has(MORE_KEY);
    const rowOn = row => !row.folded || moreOpen || row.tags.some(t => state.tags.has(t));
    const visible = TAG_ROWS.filter(rowOn), hiddenRows = TAG_ROWS.length - visible.length;
    const lastFolded = [...visible].reverse().find(r => r.folded);
    $("#tagRows").innerHTML = visible.map(row => {
      const { label, tags } = row; // every tag of a row shows; only the folded rows (Other) wait behind "More"
      let more = "";
      if (hiddenRows && row === visible[visible.length - 1])
        more += `<button class="chip more" data-more="${MORE_KEY}" aria-expanded="false">More<small>更多</small></button>`;
      else if (moreOpen && row === lastFolded && !TAG_ROWS.some(r => r.folded && r.tags.some(t => state.tags.has(t))))
        more += `<button class="chip more" data-more="${MORE_KEY}" aria-expanded="true">Less<small>收起</small></button>`;
      return `<div class="filter-row"><span class="filter-label">${esc(label)}</span><div class="chips">${
        tags.map(t => `<button class="chip ${state.tags.has(t) ? "on" : ""}" data-tag="${esc(t)}">${tagLabel(t)}</button>`).join("")}${more}</div></div>`;
    }).join("");
    const on = (state.base ? 1 : 0) + state.tags.size + Object.keys(state.flavor).length;
    $("#filterCount").textContent = on ? `${on} active` : "";
  }

  /* ---------- cards ---------- */
  /* ---------- taste wheel ---------- */
  // Axes clockwise from the top, so fresh/citrus drinks lean top-right and boozy/bitter ones bottom-left.
  const WHEEL = ["refreshing", "sour", "sweet", "bitter", "strong"].map(k => FLAVORS.find(f => f[0] === k));
  const WHEEL_SIZE = {
    mini: { W: 44, H: 44, R: 19, cy: 23.5, dot: 0, bare: true }, // "Similar drinks": just the shape, no labels
    xs: { W: 132, H: 84, R: 26, cy: 45, gap: 5, dot: 2.2, fs: 9, lh: 11, zhOff: true }, // phone cards: beside the text, English labels only
    sm: { W: 190, H: 104, R: 36, cy: 56, gap: 6, dot: 2.5, fs: 10, lh: 12 },
    lg: { W: 320, H: 230, R: 80, cy: 124, gap: 10, dot: 4, fs: 13, lh: 16 }
  };
  const n1 = v => +v.toFixed(1);
  // Taste scores may have decimals (e.g. 3.5). The taste map uses them as they are; everything that shows a score
  // (the taste wheel, its numbers, the Low/High filters) rounds it to a whole number first.
  const wholeScores = f => Object.fromEntries(FLAVORS.map(([k]) => [k, Math.round(f[k] || 0)]));
  function wheel(f, size) {
    f = wholeScores(f);
    const { W, H, R, cy, gap, dot, fs, lh, zhOff, bare } = WHEEL_SIZE[size], cx = W / 2, lg = size === "lg";
    const ang = i => -Math.PI / 2 + i * 2 * Math.PI / WHEEL.length;
    const at = (i, r) => [n1(cx + r * Math.cos(ang(i))), n1(cy + r * Math.sin(ang(i)))];
    const poly = ps => ps.map(p => p.join(",")).join(" ");
    const rings = [1, 2, 3, 4, 5].map(l =>
      `<polygon class="ring${l === 5 ? " outer" : ""}" points="${poly(WHEEL.map((_, i) => at(i, R * l / 5)))}"/>`).join("");
    const spokes = WHEEL.map((_, i) => { const [x, y] = at(i, R); return `<line class="spoke" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; }).join("");
    const vals = WHEEL.map(([k], i) => at(i, R * (f[k] || 0) / 5));
    const dots = bare ? "" : WHEEL.map(([k, en], i) => `<circle class="pt" cx="${vals[i][0]}" cy="${vals[i][1]}" r="${dot}"><title>${en}: ${f[k]}/5</title></circle>`).join("");
    const labels = bare ? "" : WHEEL.map(([k, en, zh], i) => {
      const [x, y] = at(i, R + gap), c = Math.cos(ang(i)), s = Math.sin(ang(i)), lines = lg ? 2 : 1;
      const anchor = Math.abs(c) < 0.2 ? "middle" : c > 0 ? "start" : "end";
      const base = s < -0.9 ? y - (lines - 1) * lh - 2          // top: text sits above the point
        : s > 0.5 ? y + fs * 0.85                                  // bottom: text hangs below
        : y + fs * 0.35 - (lines - 1) * lh / 2;                    // sides: centred on the point
      const val = lg ? `<tspan class="val" x="${x}" dy="${lh}">${f[k]}/5</tspan>` : "";
      return `<text x="${x}" y="${n1(base)}" text-anchor="${anchor}">${en}${zhOff ? "" : ` <tspan class="zh">${zh}</tspan>`}${val}</text>`;
    }).join("");
    const aria = "Taste: " + WHEEL.map(([k, en]) => `${en} ${f[k]} of 5`).join(", ");
    // the filled shape and its dots are one group, so the recipe page can draw them in from the centre
    return `<svg class="wheel ${size}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${aria}">${rings}${spokes}<g class="shape" style="transform-origin:${cx}px ${cy}px"><polygon class="area" points="${poly(vals)}"/>${dots}</g>${labels}</svg>`;
  }

  // Small marks (a recipe's `badge`): bottom-right of its card, and after the number at the top of the recipe.
  // label: hover text; text: words shown next to the mark in the recipe (none for bolt). Colours: --snow, --bolt in style.css.
  const BADGES = {
    snow: { label: "Snow",
      svg: [0, 60, 120].map(a => `<g transform="rotate(${a} 12 12)"><path d="M12 2.5v19"/><path d="M9.6 4.6 12 7l2.4-2.4"/><path d="M9.6 19.4 12 17l2.4 2.4"/></g>`).join("") },
    bolt: { label: "Lightning", svg: '<path d="M13.8 2 4.8 13.6h6.3L10 22l9.2-11.8h-6.4z"/>' }  // a solid bolt
  };
  const badge = r => {
    const b = BADGES[r.badge];
    return b ? `<span class="badge ${r.badge}" role="img" aria-label="${b.label}" title="${b.label}"><svg viewBox="0 0 24 24" aria-hidden="true">${b.svg}</svg></span>` : "";
  };
  const detailMark = r => {
    const b = BADGES[r.badge];
    return b ? ` · <span class="d-mark ${r.badge}" title="${b.label}"><svg viewBox="0 0 24 24" aria-hidden="true">${b.svg}</svg>${b.text ? esc(b.text) : `<span class="sr">${b.label}</span>`}</span>` : "";
  };
  // just the icon, for a list row (home list view, party picker)
  const markIcon = r => {
    const b = BADGES[r.badge];
    return b ? `<span class="d-mark ${r.badge}" title="${b.label}"><svg viewBox="0 0 24 24" aria-hidden="true">${b.svg}</svg><span class="sr">${b.label}</span></span>` : "";
  };
  function ingsHTML(r) {
    const barOn = state.have.size > 0;
    // Cards keep the ingredient line short: four or more base spirits fold into "5 spirits" (hover lists them),
    // and an either/or line uses its label, with "or" written as "/", when that is shorter ("Bitters" for orange / Angostura).
    // A plain line whose ingredient an earlier item already shows by name or `aka` ("Blue curaçao" after "Curaçao / melon liqueur")
    // is folded into that item, so no name shows twice; the item is marked missing if either line is.
    // Lines that share a `cardLabel` ("White & dark rum") show once on the card, the same way.
    const lines = required(r);
    const spirits = lines.filter(l => opts(l).every(id => ING[id].cat === "spirit"));
    const fold = spirits.length >= 4;
    const cardName = l => {
      if (l.cardLabel) return l.cardLabel; // a short name just for cards ("Tropical juice")
      const lab = l.any && l.label ? l.label.replace(/,? or |, /g, " / ") : "";
      return lab && lab.length < shortName(l).length ? lab : shortName(l);
    };
    const items = [];
    for (const l of lines) {
      if (fold && spirits.includes(l)) {
        if (l !== spirits[0]) continue;
        items.push({ lines: spirits, title: spirits.map(shortName).join(", "), name: `${spirits.length} spirits` });
        continue;
      }
      const into = items.find(it => !it.title && (l.cardLabel ? it.name === l.cardLabel
        : !l.any && it.lines.some(x => opts(x).includes(l.id)) && [ING[l.id].en, ...(ING[l.id].aka || [])].some(n => it.name.toLowerCase().includes(n.toLowerCase()))));
      if (into) into.lines.push(l);
      else items.push({ lines: [l], name: cardName(l) });
    }
    return items.map(it => `<span class="${barOn && it.lines.some(x => !lineOk(x)) ? "miss" : ""}"${it.title ? ` title="${esc(it.title)}"` : ""}>${esc(it.name)}</span>`)
      .join('<span class="dot">·</span><wbr>'); // lines break only after a dot, never inside a name
  }
  // The small red / grey lines under a drink: today's menu, and what My Bar is missing.
  function statusHTML(r, miss) {
    const need = !state.have.size || !miss.length ? "" : miss.length === 1
      ? `<p class="need">Need ${esc(shortName(miss[0]))}</p>`
      : `<p class="need far">Missing ${miss.length}</p>`;
    const td = todayOf(r);
    const today = !td || td.lv === 2 ? "" : td.lv === 1
      ? `<p class="today-st low">Limited today <small>今日少量</small></p>`
      : `<p class="today-st out">Not today <small>今天没有</small></p>`;
    return today + need;
  }
  function card(r, miss) {
    const td = todayOf(r);
    return `<a class="card${td && td.lv === 0 ? " not-today" : ""}" href="#/${r.id}" data-id="${r.id}">
      <div class="card-head">
        <div class="card-top"><span class="num">${NUM[r.id]}</span><span class="meta">${esc(r.method)}<span class="sep">·</span>${glassIcons(r.glass)}</span></div>
        <h3>${esc(r.name)}</h3><p class="zh">${esc(r.zh)}</p>
        <p class="ings">${ingsHTML(r)}</p>
        ${statusHTML(r, miss)}
      </div>
      <div class="flav">${wheel(r.flavor, "sm")}${wheel(r.flavor, "xs")}</div>
      <div class="chips card-tags">${r.tags.filter(t => CARD_TAGS.has(t)).map(t => `<span class="chip static">${tagLabel(t)}</span>`).join("")}</div>
      ${badge(r)}
    </a>`;
  }

  // List view: one row per drink, in aligned columns: number, name, base, strongest taste, main style, glass, mark.
  // Main style: the first taste-and-aroma tag (the ones the cards show) in the recipe's own tag order.
  // Base: the first spirit (or beer); four or more spirits read "4 spirits"; none (Jägerbomb): the first ingredient.
  // Strongest taste: the highest score on the taste wheel; a tie goes to the less common one
  // (bitter, sour, strong, sweet, then refreshing).
  const TASTE_ORDER = ["bitter", "sour", "strong", "sweet", "refreshing"];
  function listBase(r) {
    const barOn = state.have.size > 0, lines = required(r);
    const spirits = lines.filter(l => opts(l).every(id => ING[id].cat === "spirit"));
    const cls = ok => barOn && !ok ? ' class="miss"' : "";
    if (spirits.length >= 4) return `<span${cls(spirits.every(lineOk))} title="${esc(spirits.map(shortName).join(", "))}">${spirits.length} spirits</span>`;
    const l = lines.find(x => opts(x).some(id => ING[id].family)) || lines[0];
    const lab = l.any && l.label ? l.label.replace(/,? or |, /g, " / ") : "";
    return `<span${cls(lineOk(l))}>${esc(lab && lab.length < shortName(l).length ? lab : shortName(l))}</span>`;
  }
  function topTaste(r) {
    const best = Math.max(...TASTE_ORDER.map(k => r.flavor[k] || 0));
    const k = TASTE_ORDER.find(k => (r.flavor[k] || 0) === best);
    const [, en, zh] = FLAVORS.find(([key]) => key === k);
    return `<span class="chip static">${en}<small>${zh}</small></span>`;
  }
  function row(r, miss) {
    const td = todayOf(r), b = BADGES[r.badge];
    // One line per drink: today's status and what My Bar is missing go in the hover text, not a second line
    // (a drink that's out today is also faded).
    const note = [td && td.lv === 0 ? "Not today · 今天没有" : td && td.lv === 1 ? "Limited today · 今日少量" : "",
      miss.length === 1 ? `Need ${shortName(miss[0])}` : miss.length > 1 ? `Missing ${miss.length}` : ""].filter(Boolean).join(" · ");
    const mark = markIcon(r);
    return `<a class="row${td && td.lv === 0 ? " not-today" : td && td.lv === 1 ? " low-today" : ""}" href="#/${r.id}" data-id="${r.id}"${note ? ` title="${esc(note)}"` : ""}>
      <span class="num">${NUM[r.id]}</span>
      <span class="r-name"><b>${esc(r.name)}</b>&ensp;<small>${esc(r.zh)}</small></span>
      <span class="r-info"><span class="r-base">${listBase(r)}</span><span class="r-feat">${topTaste(r)}</span><span class="r-style">${(t => t ? `<span class="chip static">${tagLabel(t)}</span>` : "")(r.tags.find(t => CARD_TAGS.has(t)))}</span></span>
      <span class="r-glass">${glassIcons(r.glass)}</span>
      <span class="r-mark">${mark}</span>
    </a>`;
  }
  // A run of drinks as cards or as list rows, whichever view is on. items: [[recipe, missing], …]
  // In the list view every group and section goes into one table (renderResults wraps it), so the
  // columns line up from the first row to the last, across the Base / Signature groups too.
  const block = items => state.view === "list"
    ? items.map(([r, m]) => row(r, m)).join("")
    : `<div class="grid">${items.map(([r, m]) => card(r, m)).join("")}</div>`;

  function nextBuys(list) {
    const m = new Map();
    for (const r of list) {
      const miss = missing(r);
      if (miss.length !== 1) continue;
      for (const id of opts(miss[0])) { if (!m.has(id)) m.set(id, []); m.get(id).push(r); }
    }
    // ingredients that open exactly the same drinks are alternatives (any one will do): one row for them
    const g = new Map();
    for (const [id, rs] of m) { const k = rs.map(r => r.id).join(","); if (!g.has(k)) g.set(k, [[], rs]); g.get(k)[0].push(id); }
    const en = id => ING[id].en;
    return [...g.values()].map(([ids, rs]) => [ids.sort((a, b) => en(a).localeCompare(en(b))), rs])
      .sort((a, b) => b[1].length - a[1].length || en(a[0][0]).localeCompare(en(b[0][0]))).slice(0, 5);
  }
  const orList = (xs, sep, or) => xs.length < 2 ? xs[0] : xs.slice(0, -1).join(sep) + or + xs[xs.length - 1];

  /* ---------- sort ----------
     Menu: the numbered order. Base: grouped by each drink's first base spirit, in the filter's order
     (four or more spirits: "Mixed").
     Signature: drinks with the lightning first, then the snowflake, then the rest ("Classic"). Remembered in this browser. */
  const SORTS = [["menu", "Menu", "菜单"], ["base", "Base", "基酒"], ["signature", "Signature", "特调"]];
  state.sort = SORTS.some(([k]) => k === localStorage.getItem(SORT_KEY)) ? localStorage.getItem(SORT_KEY) : "menu";
  const VIEWS = [["grid", "Cards", "卡片"], ["list", "List", "列表"]];
  state.view = localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  const ORDER = Object.fromEntries(recipes.map((r, i) => [r.id, i]));
  const BADGE_RANK = { bolt: 0, snow: 1 };
  // A drink with four or more base spirits (the Long Islands) is "Mixed" rather than filed under its first one.
  const baseOf = r => r.base || (required(r).filter(l => opts(l).every(id => ING[id].cat === "spirit")).length >= 4 ? "Mixed" : (families(r)[0] || "Other"));
  const BASE_ORDER = [...FAMILIES, "Mixed", "Any spirit", "Other"];
  const groupKey = r => state.sort === "base" ? baseOf(r) : state.sort === "signature" ? (r.badge || "other") : "";
  const rank = r => state.sort === "base" ? BASE_ORDER.indexOf(baseOf(r)) : state.sort === "signature" ? (BADGE_RANK[r.badge] ?? 9) : 0;
  const bySort = (a, b) => rank(a) - rank(b) || ORDER[a.id] - ORDER[b.id];
  const groups = list => { const m = new Map(); list.forEach(r => { const k = groupKey(r); m.has(k) ? m.get(k).push(r) : m.set(k, [r]); }); return m; };
  const groupLabel = key => BADGES[key] ? `<span class="d-mark ${key}" title="${BADGES[key].label}"><svg viewBox="0 0 24 24" aria-hidden="true">${BADGES[key].svg}</svg><span class="sr">${BADGES[key].label}</span></span>`
    : key === "other" ? "Classic<small>经典</small>" : esc(key);
  function renderSort() {
    $("#sortRow").innerHTML = `<span class="filter-label">Sort</span><div class="seg sm" role="group" aria-label="Sort the menu">${SORTS.map(([k, en, zh]) =>
      `<button data-sort="${k}" class="${state.sort === k ? "on" : ""}" aria-pressed="${state.sort === k}">${en}<small>${zh}</small></button>`).join("")}</div>
      <div class="seg sm view-seg" role="group" aria-label="Show the menu as">${VIEWS.map(([k, en, zh]) =>
      `<button data-view="${k}" class="${state.view === k ? "on" : ""}" aria-pressed="${state.view === k}">${en}<small>${zh}</small></button>`).join("")}</div>`;
  }

  function renderResults() {
    const list = recipes.filter(matches).sort(bySort);
    const out = [], lead = [];
    if (!list.length) {
      out.push(recipes.some(hiddenToday)
        ? `<p class="empty">Nothing on today's menu matches. <button class="link" id="resetFilters">Reset filters</button> <button class="link" data-todayonly="1">Show all drinks</button></p>`
        : `<p class="empty">No drinks match these filters. <button class="link" id="resetFilters">Reset filters</button></p>`);
    } else if (!state.have.size) {
      if (state.sort === "menu") out.push(block(list.map(r => [r, []])));
      else for (const [key, rs] of groups(list)) out.push(`<h3 class="sub-sec">${groupLabel(key)}<span class="n">${rs.length}</span></h3>${block(rs.map(r => [r, []]))}`);
    } else {
      const withMiss = list.map(r => [r, missing(r)]);
      const ready = withMiss.filter(([, m]) => m.length === 0);
      const one = withMiss.filter(([, m]) => m.length === 1);
      const rest = withMiss.filter(([, m]) => m.length > 1).sort((a, b) => a[1].length - b[1].length || bySort(a[0], b[0]));
      const buys = nextBuys(list);
      if (buys.length) {
        lead.push(`<div class="buys"><h2>Best bottle to add next</h2><ol>${buys.map(([ids, rs]) =>
          `<li><b>${esc(orList(ids.map(id => ING[id].en), ", ", " or "))}</b> <span class="zhs">${esc(orList(ids.map(id => ING[id].zh), "、", "或"))}</span><span class="unlock">+${rs.length} · ${rs.map(r => esc(r.name)).join(", ")}</span></li>`
        ).join("")}</ol></div>`);
      }
      const sec = (title, items, cls) => items.length ? `<h2 class="sec ${cls}">${title} <span>${items.length}</span></h2>${block(items)}` : "";
      out.push(ready.length ? sec("Ready to make", ready, "ok") : `<h2 class="sec ok">Ready to make <span>0</span></h2><p class="empty">Nothing yet — pick a few more ingredients.</p>`);
      out.push(sec("One ingredient away", one, "one"));
      out.push(sec("Further away", rest, "far"));
    }
    $("#results").innerHTML = lead.join("") + (state.view === "list" && list.length ? `<div class="list">${out.join("")}</div>` : out.join(""));
    const ready = recipes.filter(r => !missing(r).length).length;
    const onToday = state.today ? recipes.filter(r => todayOf(r).lv > 0).length : 0;
    $("#count").textContent = `${recipes.length} drinks` + (state.today ? ` · ${onToday} on today` : "") + (state.have.size ? ` · ${ready} ready to make` : "");
    renderJump();
  }

  /* ---------- My Bar panel on a computer ----------
     Folded away by default; the My Bar button opens it as a column on the left and the menu moves over
     (nothing is covered). Open or closed is remembered in this browser; a shared-bar link opens it.
     On a phone the bar keeps its own fold, so the button is hidden there. */
  const BAR_KEY = "cocktail.barOpen";
  state.barOpen = state.shared || localStorage.getItem(BAR_KEY) === "1";
  function applyBar() {
    $("main.layout").classList.toggle("bar-closed", !state.barOpen);
    $("#barBtn").classList.toggle("on", state.barOpen);
    $("#barBtn").setAttribute("aria-expanded", state.barOpen);
    sizeCards();
  }
  // Cards keep the width they have with My Bar open; folding the bar away just makes room for another column.
  // The width is worked out for the open layout (cards at least 250px, 16px apart) and set as --card-w.
  const BAR_SPACE = 300 + 36; // the bar column and the gap after it (style.css .layout)
  function sizeCards() {
    const layout = $("main.layout");
    if (innerWidth <= 820) { layout.style.removeProperty("--card-w"); return; }
    // measured on the page container, which is the same width whether the bar is open or not
    const cs = getComputedStyle(layout), closedW = layout.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const openW = closedW - BAR_SPACE;
    const n = Math.max(1, Math.floor((openW + 16) / (250 + 16)));
    // as wide as n columns allow with the bar open, but no wider than lets n + 1 fit with it folded
    const w = Math.min((openW - (n - 1) * 16) / n, (closedW - n * 16) / (n + 1));
    layout.style.setProperty("--card-w", Math.floor(w * 100) / 100 + "px");
  }
  let sizeTimer = 0;
  window.addEventListener("resize", () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(sizeCards, 80); });

  /* ---------- quick-jump index (computers with a mouse) ----------
     A column of small dots at the right edge, one per drink in the order shown (filters and sort included),
     with a gap between groups. The dots of the drinks now on screen are dark. Hovering opens it into a list
     of numbers and names (group names too); clicking one scrolls to that drink. */
  function renderJump() {
    const nav = $("#jump"), parts = [...$("#results").querySelectorAll(".sub-sec, .sec, [data-id]")];
    if (!parts.some(e => e.dataset.id)) { nav.hidden = true; nav.innerHTML = ""; return; }
    const heading = h => { const c = h.cloneNode(true); c.querySelectorAll(".n, .sr, h2 > span").forEach(x => x.remove()); return c.innerHTML; };
    nav.innerHTML = `<ol>${parts.map(e => e.dataset.id
      ? `<li><a href="#/${e.dataset.id}" data-jump="${e.dataset.id}"><span class="lbl"><span class="no">${NUM[e.dataset.id]}</span>${esc(BY_ID[e.dataset.id].name)}</span><span class="d"></span></a></li>`
      : `<li class="grp"><span class="lbl">${heading(e)}</span></li>`).join("")}</ol><div class="jump-bubble" hidden></div>`;
    nav.hidden = false;
    // on a touch screen the dots fill at most about two thirds of the screen height, however many drinks there are
    const n = parts.filter(e => e.dataset.id).length, g = parts.length - n;
    nav.style.setProperty("--jh", Math.max(7, Math.min(13, innerHeight * 0.62 / (n + 0.75 * g))).toFixed(1) + "px");
    spyJump();
  }
  function spyJump() {
    const nav = $("#jump");
    if (nav.hidden) return;
    const vh = innerHeight;
    nav.querySelectorAll("a[data-jump]").forEach(a => {
      const r = $("#results").querySelector(`[data-id="${a.dataset.jump}"]`)?.getBoundingClientRect();
      a.classList.toggle("on", !!r && r.bottom > vh * 0.12 && r.top < vh * 0.88);
    });
  }
  let spyFrame = 0;
  const spySoon = () => { cancelAnimationFrame(spyFrame); spyFrame = requestAnimationFrame(spyJump); };
  window.addEventListener("scroll", spySoon, { passive: true });
  window.addEventListener("resize", spySoon);
  function jumpTo(id) {
    if (performance.now() - scrubEnded < 400) return; // the tap that ended a scrub has already moved the page
    const el = $("#results").querySelector(`[data-id="${id}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "center" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }

  /* On a touch screen the dots are a scrubber, like the A–Z strip in a phone's contacts: press and slide along
     them and a bubble names the drink under your finger (with its group) while the page follows; let go and it
     stays there. A tap jumps straight to that drink. The touch area is much wider than the dots. */
  let scrub = null, scrubEnded = 0;
  const jumpNav = $("#jump");
  // On a phone the dots sit over the right edge: while the sort row (Sort · Cards / List) is on screen they step aside,
  // so its buttons can't be caught by mistake; they come back once you scroll into the drinks.
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => jumpNav.classList.toggle("by-top", e.isIntersecting)).observe($("#sortRow"));
  function scrubAt(y) {
    const links = [...jumpNav.querySelectorAll("a[data-jump]")];
    if (!links.length) return;
    let best = links[0], gap = Infinity;
    for (const a of links) { const r = a.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - y); if (d < gap) { gap = d; best = a; } }
    if (scrub.cur === best) return;
    scrub.cur?.classList.remove("cur");
    best.classList.add("cur");
    scrub.cur = best;
    let li = best.closest("li").previousElementSibling;
    while (li && !li.classList.contains("grp")) li = li.previousElementSibling;
    const id = best.dataset.jump, bubble = jumpNav.querySelector(".jump-bubble"), r = best.getBoundingClientRect();
    bubble.innerHTML = `${li ? `<small>${li.querySelector(".lbl").innerHTML}</small>` : ""}<b>${NUM[id]}</b> ${esc(BY_ID[id].name)}`;
    bubble.style.top = (r.top + r.height / 2 - jumpNav.getBoundingClientRect().top) + "px";
    bubble.hidden = false;
    $("#results").querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: "center" });
  }
  jumpNav.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return; // a mouse uses the hover list and a click
    e.preventDefault();
    try { jumpNav.setPointerCapture(e.pointerId); } catch { /* capture not available */ }
    scrub = { cur: null };
    jumpNav.classList.add("scrubbing");
    scrubAt(e.clientY);
  });
  jumpNav.addEventListener("pointermove", e => { if (scrub) { e.preventDefault(); scrubAt(e.clientY); } });
  const endScrub = () => {
    if (!scrub) return;
    const id = scrub.cur?.dataset.jump;
    scrub.cur?.classList.remove("cur");
    scrub = null;
    scrubEnded = performance.now();
    jumpNav.classList.remove("scrubbing");
    const el = id && $("#results").querySelector(`[data-id="${id}"]`);
    if (el) { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
    setTimeout(() => { const b = jumpNav.querySelector(".jump-bubble"); if (b && !scrub) b.hidden = true; }, 500);
    spyJump();
  };
  jumpNav.addEventListener("pointerup", endScrub);
  jumpNav.addEventListener("pointercancel", endScrub);

  // The strip above the menu while today's menu is on: what's on, when it was updated, and show all / only today's.
  function renderToday() {
    const t = state.today, el = $("#today");
    el.hidden = !t;
    if (!t) { el.innerHTML = ""; return; }
    const on = recipes.filter(r => todayOf(r).lv > 0).length, low = recipes.filter(r => todayOf(r).lv === 1).length;
    el.innerHTML = `<span class="lbl">Today's menu<small>今日供应</small></span>
      <span class="sum">${on} of ${recipes.length} on${low ? ` · ${low} limited` : ""}</span>
      <span class="when">Updated ${esc(fmtWhen(t.updated))}</span>
      <button class="link" data-todayonly="1" aria-pressed="${!state.todayOnly}">${state.todayOnly ? "Show all 显示全部" : "Only today's 只看今天的"}</button>`;
  }

  /* ---------- method highlighting ---------- */
  // Bartending verbs set in bold, and this recipe's own ingredients (by name or `aka`) marked.
  const ACTIONS = ["dry-shake", "double-strain", "shake", "stir", "strain", "muddle", "pour", "add", "top", "fill", "garnish", "serve", "float", "rinse", "express", "empty", "drink", "blend", "drop"];
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const alt = words => [...new Set(words.map(w => w.toLowerCase()))].sort((a, b) => b.length - a.length).map(reEsc).join("|");
  function stepMarker(r) {
    // a "choose any one" line is also marked by its own word: "Any spirit" → "spirit"
    const names = r.ingredients.flatMap(l => [...opts(l).flatMap(id => [ING[id].en, ...(ING[id].aka || [])]), ...(/^any (.+)$/i.exec(l.label || "")?.slice(1) || [])]);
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

  // The same for the Chinese steps: their verbs, and the recipe's ingredients by Chinese name.
  // 装满 is skipped where it only describes ("装满冰的调酒杯"), as "filled" is in English.
  const ZH_ACTIONS = "装满(?!冰的)|干摇|摇匀|搅拌|滤入|捣碎|倒入|加入|加满|补上|装入|装饰|上桌|倒掉|喝掉|捣压|打到|放入|倒|搅";
  function stepMarkerZh(r) {
    const names = r.ingredients.flatMap(l => [...opts(l).flatMap(id => [ING[id].zh, ING[id].pickZh, ...(ING[id].akaZh || [])].filter(Boolean)),
      ...(/^任选一种(.+)$/.exec(l.labelZh || "")?.slice(1) || [])]); // "任选一种烈酒" → "烈酒"
    const re = new RegExp(`(${alt(names)})|(${ZH_ACTIONS})`, "gi"); // alt() lowercases, so "Amarena 樱桃" needs i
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
  // Glasses drawn as simple line icons (32×32). "Coupe or rocks" shows both; a glass with no icon keeps its name.
  const GLASS_ICONS = {
    coupe: '<path d="M5 8h22"/><path d="M5 8c0 4.4 4.9 7 11 7s11-2.6 11-7"/><path d="M16 15v11"/><path d="M10.5 26.5h11"/>',
    rocks: '<path d="M8 10l1.2 16.5h13.6L24 10"/><path d="M9 22.5h14"/>',
    highball: '<path d="M10.5 3.5l.9 23h9.2l.9-23"/><path d="M11.2 23h9.6"/>',
    martini: '<path d="M5 7h22L16 18z"/><path d="M16 18v8"/><path d="M11 26.5h10"/>',
    flute: '<path d="M12.5 3.5h7l-.6 11a2.9 2.9 0 0 1-5.8 0z"/><path d="M16 17.5v9"/><path d="M12 26.5h8"/>',
    wine: '<path d="M10 4h12c0 7-2.5 11-6 11s-6-4-6-11z"/><path d="M16 15v11"/><path d="M11 26.5h10"/>',
    bottle: '<path d="M14 3.5h4v7l2.5 3.5v12.5h-9V14l2.5-3.5z"/><path d="M11.5 18.5h9"/>',
    hurricane: '<path d="M11 3.5h10c.4 3.6-2 5.4-2 8.4 0 2.6 2.4 4 1.7 6.9-.5 2-2.4 3.1-4.7 3.1s-4.2-1.1-4.7-3.1c-.7-2.9 1.7-4.3 1.7-6.9 0-3-2.4-4.8-2-8.4z"/><path d="M16 21.9v4.6"/><path d="M12 26.5h8"/>',
    pint: '<path d="M9 4h14l-1.6 22.5H10.6z"/><path d="M9.5 9.5h13"/>',
    "mule mug": '<path d="M7 9.5h14v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/><path d="M21 13h2.5a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2H21"/>',
    mug: '<path d="M7 11h14v13.5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/><path d="M21 14h2.5a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2H21"/><path d="M11.5 3.5c-1.2 1.4 1.2 2.6 0 4"/><path d="M16.5 3.5c-1.2 1.4 1.2 2.6 0 4"/>'
  };
  function glassIcons(glass) {
    const kinds = glass.toLowerCase().split(/\s+or\s+/);
    if (!kinds.every(k => GLASS_ICONS[k])) return esc(glass);
    return `<span class="glass-ico" role="img" aria-label="${esc(glass)}" title="${esc(glass)}">${
      kinds.map(k => `<svg viewBox="0 0 32 32" aria-hidden="true">${GLASS_ICONS[k]}</svg>`).join('<span class="or" aria-hidden="true">/</span>')}</span>`;
  }
  // A one-sentence intro under the name (blurb and/or blurbZh in data.js); nothing when there is none.
  function detailBlurb(r) {
    const en = r.blurb ? `<span>${esc(r.blurb)}</span>` : "";
    // A run of emoji at the end stays together, with the two characters before it, so no leaf is left alone on a line.
    const keepEmoji = t => esc(t).replace(/(.{0,2}\p{Extended_Pictographic}[\p{Extended_Pictographic}\u200d\ufe0f]*)$/u, '<span class="nw">$1</span>');
    const zh = r.blurbZh ? `<span lang="zh">${keepEmoji(r.blurbZh)}</span>` : "";
    return en || zh ? `<p class="d-blurb">${en}${en && zh ? "<br>" : ""}${zh}</p>` : "";
  }
  function detailToday(r) {
    const td = todayOf(r);
    if (!td || td.lv === 2) return "";
    const names = ls => esc(ls.map(shortName).join(", "));
    return td.lv === 1
      ? `<p class="d-today low"><b>Limited today</b> 今日少量 · running low on ${names(td.low)}</p>`
      : `<p class="d-today out"><b>Not today</b> 今天没有 · out of ${names(td.out)}</p>`;
  }
  // "Similar drinks" at the foot of a recipe: the three whose taste scores are closest (straight-line distance over
  // the five scores), each shared style tag pulling a drink a little closer. With today's menu on, only drinks
  // that can be made today.
  function similar(r, n = 3) {
    const tags = new Set(r.tags.filter(t => CARD_TAGS.has(t) && t !== "Mocktail")); // "Mocktail" says nothing about the taste
    const dist = o => Math.hypot(...FLAVORS.map(([k]) => (r.flavor[k] || 0) - (o.flavor[k] || 0))) - 0.6 * o.tags.filter(t => tags.has(t)).length;
    return recipes.filter(o => o !== r && (!state.today || todayOf(o).lv > 0))
      .map(o => [dist(o), o]).sort((a, b) => a[0] - b[0] || ORDER[a[1].id] - ORDER[b[1].id]).slice(0, n).map(x => x[1]);
  }
  // The drinks before and after this one, in the order the menu shows them now (sort, filters, My Bar sections);
  // a drink the menu isn't showing falls back to the whole list in menu order.
  function neighbours(id) {
    let ids = [...$("#results").querySelectorAll("[data-id]")].map(e => e.dataset.id);
    if (!ids.includes(id)) ids = recipes.map(r => r.id);
    const i = ids.indexOf(id);
    return [ids[i - 1] || null, ids[i + 1] || null];
  }
  // Move to another drink from inside a recipe (Similar drinks, ← →, a swipe): the address changes in place,
  // so Back still leaves the recipe in one step. dir ("prev" / "next") picks which way the page slides in.
  let goDir = null, goFar = false; // far: after a swipe the new page comes in from further out
  function go(id, dir, far) {
    if (!BY_ID[id]) return;
    goDir = dir || "next";
    goFar = !!far;
    history.replaceState(null, "", location.pathname + location.search + "#/" + id);
    route();
  }
  function renderDetail(id) {
    const r = recipes.find(x => x.id === id);
    if (!r) return closeDetail();
    const isNew = overlayKey !== r.id; // opened or changed to another drink, not a redraw of the same one
    const barOn = state.have.size > 0;
    const st = state.today ? stockMap(state.published) : null; // today's stock, when the menu is on
    const mark = l => !barOn ? "" : lineOk(l) ? `<span class="mk ok" title="You have this">✓</span>` : `<span class="mk no" title="Missing">✕</span>`;
    const row = l => {
      const en = l.label || shortName(l);
      const zh = l.labelZh || opts(l).map(i => ING[i].zh).join(" / ");
      const note = l.noteZh || l.note;
      // With today's menu on, an ingredient that's out today is faded and struck through (garnishes too); the amount stays.
      const out = st && Math.max(...opts(l).map(id => level(id, st))) === 0;
      const choices = l.choices ? `<span class="choices">${opts(l).map(id => {
        const dim = (st && level(id, st) === 0) || (barOn && !owns(id));
        return `<span${dim ? ' class="dim"' : ""}>${esc(ING[id].en)} <small>${esc(ING[id].zh)}</small></span>`;
      }).join("")}</span>` : "";
      return `<li${out ? ' class="st-out" title="Out today · 今天没有"' : ""}><span class="amt">${fmtAmt(l, state.servings)}</span><span class="nm"><span class="nm-t">${esc(en)}&ensp;<small>${esc(zh)}${note ? " · " + amtTokens(esc(note)) : ""}</small></span>${choices}</span>${mark(l)}</li>`;
    };
    const req = required(r), gar = r.ingredients.filter(l => l.garnish);
    // A redraw (servings, oz / ml, language) keeps keyboard focus on the button that was pressed.
    const act = document.activeElement;
    const keep = act && $("#detail").contains(act) ? ["serv", "unit", "lang"].map(k => act.dataset[k] != null && `[data-${k}="${act.dataset[k]}"]`).find(Boolean) : null;
    // Method in one language at a time; a line with no Chinese falls back to English.
    const zh = state.lang === "zh", markEn = stepMarker(r), markZh = stepMarkerZh(r);
    const step = (s, i) => amtTokens(zh && r.stepsZh?.[i] ? markZh(r.stepsZh[i]) : markEn(s));
    const note = (en, cn) => esc(zh && cn ? cn : en);
    // Variants follow the Method EN / 中文 switch; an amount written {2 oz} or {2-3 oz} follows oz / ml and the servings.
    // An ingredient a variant `uses` that's out today (menu on) or not in My Bar (when My Bar has anything) is faded
    // and struck through, as in the ingredient list; the rest of the text stays plain.
    const vMiss = id => st && level(id, st) === 0 ? "Out today · 今天没有" : barOn && !owns(id) ? "Not in My Bar · 我的吧台里没有" : "";
    const vText = (en, cn, uses = []) => {
      const s = zh && cn ? cn : en, byName = new Map();
      for (const id of uses) for (const n of (zh ? [ING[id].zh, ING[id].pickZh, ...(ING[id].akaZh || [])] : [ING[id].en, ...(ING[id].aka || [])]))
        if (n && !byName.has(n.toLowerCase())) byName.set(n.toLowerCase(), id);
      const nameRe = byName.size ? (zh ? `|(${alt([...byName.keys()])})` : `|(?<![\\w-])(${alt([...byName.keys()])})(?![\\w-])`) : "";
      const re = new RegExp(`\\{(\\d+(?:\\.\\d+)?)(?:-(\\d+(?:\\.\\d+)?))?\\s*(oz|ml)\\}${nameRe}`, "gi");
      let out = "", last = 0;
      for (const m of s.matchAll(re)) {
        out += esc(s.slice(last, m.index));
        if (m[4]) {
          const why = vMiss(byName.get(m[4].toLowerCase()));
          out += why ? `<span class="v-miss" title="${why}">${esc(m[4])}</span>` : esc(m[4]);
        } else out += `<span class="v-amt">${fmtAmt({ amt: m[2] ? [+m[1], +m[2]] : +m[1], unit: m[3] }, state.servings)}</span>`;
        last = m.index + m[0].length;
      }
      return out + esc(s.slice(last));
    };
    const zhAttr = zh ? ' lang="zh"' : "";
    const vr = r.variants;
    const [prev, next] = neighbours(r.id);
    const navLink = (o, dir) => o
      ? `<a class="${dir}" href="#/${o}" data-go="${o}" data-dir="${dir}" rel="${dir}"><span class="arr" aria-hidden="true">${dir === "prev" ? "←" : "→"}</span><span class="nv"><small>${dir === "prev" ? "Previous" : "Next"} · No. ${NUM[o]}</small><b>${esc(BY_ID[o].name)}</b></span></a>`
      : "<span></span>";
    // a redraw of the same drink keeps the opening animation's class, so it neither stops short nor plays again
    $("#detail").className = "detail drink" + (isNew ? "" : ["rise", "go-next", "go-prev", "far"].filter(c => $("#detail").classList.contains(c)).map(c => " " + c).join(""));
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      ${returnToMap ? `<p class="back-row"><button class="link" id="backToMap">← Taste map</button></p>` : ""}
      <p class="eyebrow">No. ${NUM[r.id]}${(b => b ? " · " + esc(b) : "")(r.base || families(r).join(" / "))}${detailMark(r)}</p>
      <h2 class="d-title">${esc(r.name)}</h2>
      <p class="d-zh">${esc(r.zh)}</p>
      ${detailBlurb(r)}
      ${detailToday(r)}
      <div class="d-band${r.photo ? " has-photo" : ""}">
        <dl class="d-meta">
          <div><dt>Method</dt><dd>${esc(r.method)}</dd></div>
          <div><dt>Glass</dt><dd>${glassIcons(r.glass)}</dd></div>
          ${r.ice ? `<div><dt>Ice</dt><dd>${esc(r.ice)}</dd></div>` : ""}
        </dl>
        ${r.photo ? `<button class="d-photo" data-photo="img/${esc(r.photo)}" aria-label="Photo of ${esc(r.name)}: view larger"><img src="img/${esc(r.photo)}" alt="${esc(r.name)}" decoding="async"></button>` : ""}
      </div>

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
        <div class="d-head">
          <h3>Method</h3>
          <div class="seg sm" role="group" aria-label="Method language"><button data-lang="en" class="${zh ? "" : "on"}" aria-pressed="${!zh}">EN</button><button data-lang="zh" class="${zh ? "on" : ""}" aria-pressed="${zh}" lang="zh">中文</button></div>
        </div>
        <ol class="steps"${zh ? ' lang="zh"' : ""}>${r.steps.map((s, i) => `<li>${step(s, i)}</li>`).join("")}</ol>
        ${r.filled ? `<p class="filled">${esc(r.filled)}</p>` : ""}
        ${r.tips ? r.tips.map((t, i) => `<p class="tip"><b>${zh ? "提示" : "Tip"}</b> ${note(t, r.tipsZh?.[i])}</p>`).join("") : ""}
        ${r.batch ? `<p class="tip"><b>${zh ? "批量" : "Batch"}</b> ${note(r.batch, r.batchZh)}</p>` : ""}
        ${r.mocktail ? `<p class="tip"><b>${zh ? "无酒精版" : "Mocktail"}</b> ${amtTokens(note(r.mocktail, r.mocktailZh))}</p>` : ""}
      </section>

      ${vr ? `<section class="d-variants">
        <h3>Variants</h3>
        ${vr.intro ? `<p class="v-intro"${zhAttr}>${vText(vr.intro, vr.introZh)}</p>` : ""}
        <ul class="v-list">${vr.list.map(v => `<li><span class="v-name">${esc(v.name)}&ensp;<small>${esc(v.zh || "")}</small></span><span class="v-how"${zhAttr}>${vText(v.how, v.howZh, v.uses)}</span></li>`).join("")}</ul>
      </section>` : ""}

      <section class="d-taste">
        <h3>Taste</h3>
        ${wheel(r.flavor, "lg")}
        <div class="chips d-tags">${r.tags.map(t => `<span class="chip static">${tagLabel(t)}</span>`).join("")}</div>
      </section>

      <section class="d-sim">
        <h3>Similar drinks</h3>
        <div class="sim-list">${similar(r).map(o =>
          `<a class="sim" href="#/${o.id}" data-go="${o.id}">${wheel(o.flavor, "mini")}<span class="sim-t"><b>${esc(o.name)}</b><small>${esc(o.zh)}</small></span></a>`).join("")}</div>
      </section>

      <nav class="d-nav" aria-label="Previous and next drink">${navLink(prev, "prev")}${navLink(next, "next")}</nav>`;
    if (isNew) {
      const box = $("#detail"), w = box.querySelector(".wheel.lg");
      void box.offsetWidth; // so the same slide can play again
      box.classList.add("fresh");
      if (goDir) box.classList.add("go-" + goDir);
      if (goDir && goFar) box.classList.add("far");
      // the taste wheel draws itself in when it scrolls into view
      if ("IntersectionObserver" in window) new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { w.classList.add("in"); io.disconnect(); } }, { threshold: 0.5 }).observe(w);
      else w.classList.add("in");
    }
    goDir = null; goFar = false;
    showOverlay(r.id, r.name);
    if (keep) $("#detail").querySelector(keep)?.focus({ preventScroll: true });
    // A badge's effect plays once when its recipe opens, not again when the same page re-renders (servings, oz/ml, language).
    const fx = FX[r.badge];
    if (!fx) { stopFx(); fxFor = null; }
    else if (fxFor !== r.id) { fxFor = r.id; fx(); }
  }

  /* ---------- effects when a marked recipe opens ----------
     Each plays once in a fixed layer over the recipe card (from its top edge to the bottom of the screen), then the
     layer is removed. They animate transforms and opacity only, which browsers do cheaply, and never take clicks.
     Nothing plays when the system asks for reduced motion. */
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let fxEl = null, fxTimer = 0, fxFor = null;
  function stopFx() {
    clearTimeout(fxTimer);
    window.removeEventListener("resize", placeFx);
    fxEl?.remove();
    fxEl = null;
  }
  function placeFx() {
    if (!fxEl) return;
    const box = $("#detail").getBoundingClientRect(), top = Math.max(0, box.top);
    Object.assign(fxEl.style, { left: box.left + "px", width: box.width + "px", top: top + "px" });
    fxEl.style.setProperty("--fall", Math.round(innerHeight - top + 30) + "px");
  }
  function newFx(kind, seconds) { // an empty layer for one effect, removed after `seconds`
    stopFx();
    if (reduceMotion.matches) return null;
    fxEl = document.createElement("div");
    fxEl.className = "fx " + kind;
    fxEl.setAttribute("aria-hidden", "true");
    document.body.append(fxEl);
    placeFx();
    window.addEventListener("resize", placeFx);
    fxTimer = setTimeout(stopFx, seconds * 1000);
    return fxEl;
  }

  /* Snow (badge "snow"): blue flakes drift down over the recipe, all gone within 6 s. Every opening is a new
     random pattern. They don't all start at the top: most begin already part-way down, at evenly spread heights,
     so the snow fills more than half the card from the first second instead of falling as one row; the rest keep
     coming in from the top. */
  function startSnow() {
    const SNOW_SECONDS = 6;                    // everything is gone by then
    const el = newFx("snowfall", SNOW_SECONDS + 0.3);
    if (!el) return;
    const n = innerWidth < 600 ? 30 : 44;      // flakes: phone : computer
    const START_SPREAD = 0.7;                  // already-falling flakes start anywhere in the top 70% of their path
    const rnd = (a, b) => a + Math.random() * (b - a);
    // Spread the already-falling flakes evenly in height, in a shuffled order so height and left-right don't line up.
    const order = [...Array(n).keys()].sort(() => Math.random() - 0.5);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const size = rnd(9, 22), fall = rnd(4.5, 5.8);   // seconds for one flake to cross the whole screen
      let wait;
      if (i % 5 < 2) wait = rnd(0, Math.min(1.5, SNOW_SECONDS - fall));         // 2 in 5 come in from the top, over the first 1.5 s
      else wait = -((order[i] + rnd(0, 1)) / n) * START_SPREAD * fall;           // the rest start part-way down (negative delay)
      last = Math.max(last, wait + fall);
      const f = document.createElement("span");
      f.className = "flake";
      f.style.cssText = `left:${((i + rnd(0.1, 0.9)) / n * 100).toFixed(1)}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;animation-duration:${fall.toFixed(2)}s;animation-delay:${wait.toFixed(2)}s`;
      f.innerHTML = `<span style="animation-duration:${rnd(2.6, 4.2).toFixed(2)}s;animation-delay:-${rnd(0, 4).toFixed(2)}s;opacity:${rnd(0.45, 0.9).toFixed(2)}"><svg viewBox="0 0 24 24">${BADGES.snow.svg}</svg></span>`;
      el.append(f);
    }
  }

  /* Lightning (badge "bolt"), under 3 s. Both strikes are finely jagged, forked channels (like real lightning)
     with a white-hot core, a pink body and a soft pink halo, and a new shape each time. First a big one strikes
     down the whole card with a soft pink flash, flickers once and fades. Then a second one in the middle of the
     screen flickers like return strokes before it fades. Two soft flashes of the card at most, so nothing strobes. */
  function startBolt() {
    const el = newFx("boltfx", 2.8);
    if (!el) return;
    const w = el.clientWidth, h = el.clientHeight, rnd = (a, b) => a + Math.random() * (b - a);
    const d = pts => "M" + pts.map(p => p.map(v => v.toFixed(1)).join(" ")).join("L");
    // A lightning channel: the line is split again and again at random midpoints (midpoint displacement),
    // which gives the fine, natural jags of real lightning. Kept inside the card.
    const crack = (x1, y1, x2, y2, disp, out) => {
      if (disp < 3) { out.push([x2, y2]); return out; }
      const mx = Math.max(w * 0.04, Math.min(w * 0.96, (x1 + x2) / 2 + rnd(-1, 1) * disp)), my = (y1 + y2) / 2 + rnd(-0.2, 0.2) * disp;
      crack(x1, y1, mx, my, disp / 2, out);
      return crack(mx, my, x2, y2, disp / 2, out);
    };
    // Branches leave the trunk going down and outward, some with a smaller fork of their own.
    const forks = (trunk, len, n, from, to, spread = [0.45, 0.9]) => {
      const out = [];
      for (let t = 0; t < n; t++) {
        const [bx, by] = trunk[Math.floor(trunk.length * rnd(from, to))];
        const side = Math.random() < 0.5 ? -1 : 1, blen = len * rnd(0.14, 0.32);
        const tw = crack(bx, by, bx + side * blen * rnd(...spread), by + blen, blen * 0.22, [[bx, by]]);
        out.push({ d: d(tw), thin: false, o: rnd(0.5, 0.85) });
        if (Math.random() < 0.55) {
          const [cx, cy] = tw[Math.floor(tw.length * rnd(0.3, 0.6))], clen = blen * rnd(0.3, 0.5);
          out.push({ d: d(crack(cx, cy, cx + side * clen * rnd(0.3, 0.8), cy + clen, clen * 0.25, [[cx, cy]])), thin: true, o: rnd(0.4, 0.7) });
        }
      }
      return out;
    };
    const twigPaths = (list, extra = "") => list.map(t => `<path class="twig${t.thin ? " thin" : ""}" d="${t.d}" style="opacity:${t.o.toFixed(2)}"${extra}/>`).join("");

    // First strike: top of the card to the bottom of the screen, thick, drawn down fast, with 4–6 wider branches.
    const x1 = w * rnd(0.3, 0.7);
    const main = crack(x1, -6, Math.max(w * 0.1, Math.min(w * 0.9, x1 + rnd(-0.3, 0.3) * w)), h + 6, Math.min(h * 0.22, w * 0.32), [[x1, -6]]);   // a narrow phone screen gets less sideways wander
    const mainTw = forks(main, h, 4 + Math.floor(Math.random() * 3), 0.06, 0.72, [0.6, 1.15]);
    const P1 = ' pathLength="1"';
    const big = `<defs><filter id="bolt-blur-big" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="8"/></filter></defs>
      <g class="halo" filter="url(#bolt-blur-big)"><path d="${d(main)}"${P1}/>${twigPaths(mainTw, P1)}</g>
      <g class="chan"><path class="trunk" d="${d(main)}"${P1}/>${twigPaths(mainTw, P1)}</g>
      <g class="hot"><path class="trunk" d="${d(main)}"${P1}/>${twigPaths(mainTw.filter(t => !t.thin), P1)}</g>`;

    // Second strike: in the middle of the screen, about two thirds of its height, flickering like return strokes.
    const top2 = h * rnd(0.12, 0.2), bot2 = Math.min(h * rnd(0.78, 0.88), top2 + h * 0.75);
    const x0 = w * rnd(0.38, 0.62), len = bot2 - top2;
    const trunk = crack(x0, top2, x0 + rnd(-0.12, 0.12) * w, bot2, len * 0.18, [[x0, top2]]);
    const twigs = twigPaths(forks(trunk, len, 2 + Math.floor(Math.random() * 3), 0.12, 0.65));
    const strike = `<g class="halo" filter="url(#bolt-blur)"><path d="${d(trunk)}"/>${twigs}</g>
      <g class="channel"><path class="trunk" d="${d(trunk)}"/>${twigs}</g>
      <path class="hot" d="${d(trunk)}"/>`;
    el.innerHTML = `<div class="flash"></div>
      <svg class="big" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${big}</svg>
      <svg class="strike" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
        <defs><filter id="bolt-blur" x="-20%" y="-10%" width="140%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs>
        ${strike}</svg>`;
  }
  const FX = { snow: startSnow, bolt: startBolt };

  /* ---------- taste map ("Help me pick") ---------- */
  // Four quadrants: dry ↔ sweet across, light ↔ strong up and down.
  // Dry ↔ sweet is whether the sugar wins against the sourness or the bitterness, whichever is stronger,
  // so a sour (Daiquiri) and a bitter drink (Negroni) are both on the dry side, and the balanced
  // equal-parts Paper Plane sits by the centre. Sweetness counts 3 times as much: each point of
  // sweetness above or below 3 moves a drink 3 steps, each point of sourness/bitterness 1 step.
  // (At 3, a sweet-2 drink with no sourness, like the Old Fashioned, stays drier than a sweet-3 sour,
  // like the Whisky Sour, by more than the per-drink nudge can undo.)
  // Light ↔ strong works the same way: strength counts 3 times as much as refreshing, so a hot drink
  // (not refreshing) doesn't read as strong, and a very refreshing Long Island still reads as strong.
  // Rough on purpose: each axis is a score minus its opposite, read as a continuous value, with a small
  // per-drink nudge so drinks with equal scores don't stack. The centre means "balanced".
  const AXES = {
    x: { lo: ["Dry", "干"], hi: ["Sweet", "甜"], at: f => 3 * (f.sweet - 3) - (Math.max(f.sour, f.bitter) - 3) },
    y: { lo: ["Light", "轻盈"], hi: ["Strong", "烈"], at: f => 3 * (f.strong - 3) - (f.refreshing - 3) }
  };
  const QUADS = [ // [key, left/right, top/bottom, name, Chinese]
    ["lt", -1, 1, "Bold", "浓烈"], ["rt", 1, 1, "Rich", "醇厚"],
    ["lb", -1, -1, "Refreshing", "清爽"], ["rb", 1, -1, "Easy-drinking", "好入口"]
  ];
  let mapZoom = null;       // a QUADS key while that quadrant fills the map
  // Pinched in (or ctrl + scroll / trackpad pinch): the view's top-left corner as a fraction of the whole map, and how many times bigger.
  let mapView = null;       // { fx, fy, k }
  const MAP_MAX = 4;
  let mapDragged = false;   // a pinch or drag just ended: the click that follows opens nothing
  // The snowflake/lightning switch above the map: dots become their marks (blue snowflake, pink bolt, grey dot for the rest).
  const MARKS_KEY = "cocktail.mapMarks";
  let mapMarks = localStorage.getItem(MARKS_KEY) === "1";
  // The Show buttons above the map: all drinks, only today's, or only the signature ones (a snowflake or a bolt).
  // Hidden drinks are not drawn at all, so they leave their room to the others. Remembered per browser.
  const MAP_SHOW_KEY = "cocktail.mapShow";
  let mapShow = ["today", "marked"].includes(localStorage.getItem(MAP_SHOW_KEY)) ? localStorage.getItem(MAP_SHOW_KEY) : "all";
  const mapShowing = () => mapShow === "today" && !state.today ? "all" : mapShow; // "Today" needs a published stock list
  const mapKeeps = r => ({ all: true, today: todayOf(r)?.lv !== 0, marked: !!BADGES[r.badge] })[mapShowing()];
  let returnToMap = false; // a drink opened from the map closes back to the map
  // On touch screens the first tap on a dot names it, the second opens it.
  let lastPointer = "mouse", armedDot = null, showMapTip = () => {};
  document.addEventListener("pointerdown", e => { lastPointer = e.pointerType; }, true);
  const unit = (s, k) => { let h = 2166136261 ^ k; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }; // stable 0–1 per drink

  function renderPick() {
    $("#detail").className = "detail wide";
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      <p class="eyebrow">Help me pick · 帮我选</p>
      <h2 class="d-title">Taste map</h2>
      <p class="d-zh">Roughly where each drink sits: dry to sweet across, light to strong up and down. Pick one to open its recipe.</p>
      <div class="map-bar" id="mapBar"></div>
      <div class="map" id="map"></div>
      <p class="map-note" id="mapNote"></p>`;
    showOverlay("#pick", "Taste map");
    mapGestures($("#map"));
    drawMap();
  }

  let measureCtx;
  const textWidth = (s, font) => {
    measureCtx = measureCtx || document.createElement("canvas").getContext("2d");
    measureCtx.font = font;
    return measureCtx.measureText(s).width;
  };
  // Push apart dots that sit too close to read or tap, keeping them inside the box.
  function relax(list, [x0, y0, x1, y1], gap = 18) {
    for (let k = 0; k < 80; k++) {
      let moved = false;
      for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
        const A = list[a], B = list[b];
        let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        if (d < 0.01) { const t = unit(B.r.id, 3) * 2 * Math.PI; dx = Math.cos(t); dy = Math.sin(t); d = 1; }
        const push = (gap - d) / 2;
        A.x -= dx / d * push; A.y -= dy / d * push; B.x += dx / d * push; B.y += dy / d * push;
        moved = true;
      }
      list.forEach(p => { p.x = Math.min(x1, Math.max(x0, p.x)); p.y = Math.min(y1, Math.max(y0, p.y)); });
      if (!moved) break;
    }
  }

  function drawMap() {
    const box = $("#map");
    if (!box) return;
    const W = Math.round(box.clientWidth), small = W < 520;
    const Ho = Math.round(small ? W * 1.1 : Math.min(500, Math.max(340, W * 0.6))); // the whole map
    // LS: the drinks' names, in English or Chinese (the EN / 中文 switch), the same size in both
    const mapZh = state.mapLang === "zh", nameOf = r => mapZh ? r.zh : r.name;
    const FS = small ? 11 : 12, QS = small ? 14 : 16, LS = small ? 10 : 11;
    const sans = getComputedStyle(document.body).fontFamily;
    const serif = getComputedStyle(document.documentElement).getPropertyValue("--serif");
    const P = { l: 10, r: 10, t: 26, b: 26 }; // room for the pole names above and below
    const cx = (P.l + W - P.r) / 2, cy = (P.t + Ho - P.b) / 2;
    const iw = (W - P.l - P.r) / 2 - 16, ih = (Ho - P.t - P.b) / 2 - 16;
    const barOn = state.have.size > 0;
    const status = p => !barOn ? "" : !p.miss.length ? "ok" : p.miss.length === 1 ? "one" : "far";

    // The whole map is always laid out first, so a zoomed quadrant keeps the same arrangement, only bigger.
    const all = recipes.map(r => ({
      r, miss: missing(r), on: matches(r) && todayOf(r)?.lv !== 0,
      vx: AXES.x.at(r.flavor) + (unit(r.id, 1) - 0.5) * 0.7,
      vy: AXES.y.at(r.flavor) + (unit(r.id, 2) - 0.5) * 0.7
    }));
    // Both halves of an axis share one scale, set by the drink farthest from the middle
    // (of every drink, so a dot stays where it was when the Show buttons hide its neighbours).
    const xm = Math.max(...all.map(p => Math.abs(p.vx))) + 0.8, ym = Math.max(...all.map(p => Math.abs(p.vy))) + 0.8;
    const pts = all.filter(p => mapKeeps(p.r));
    pts.forEach(p => { p.x = cx + p.vx / xm * iw; p.y = cy - p.vy / ym * ih; });
    relax(pts, [P.l + 8, P.t + 8, W - P.r - 8, Ho - P.b - 8]);
    pts.forEach(p => {
      p.q = (p.x < cx ? "l" : "r") + (p.y < cy ? "t" : "b");
      p.reach = Math.hypot((p.x - cx) / iw, (p.y - cy) / ih); // how far from "balanced"
    });
    const count = q => pts.filter(p => p.q === q).length;
    if (mapZoom && !count(mapZoom)) mapZoom = null; // a corner left empty by the Show buttons can't stay zoomed
    const zq = mapZoom && QUADS.find(q => q[0] === mapZoom);
    const pv = !zq && mapView;
    const H = zq && small ? Math.round(W * 1.45) : Ho; // a zoomed quadrant gets more height on a phone

    let shown = pts;
    if (zq) {
      // Zoom from the centre corner out to just past this quadrant's farthest drinks.
      const [, sx, sy] = zq;
      shown = pts.filter(p => p.q === mapZoom);
      const xs = shown.map(p => p.x), ys = shown.map(p => p.y), m = 24;
      const minW = 0.4 * (W - P.r - cx), minH = 0.4 * (Ho - P.b - cy);
      const x0 = sx < 0 ? Math.max(P.l, Math.min(cx - minW, Math.min(...xs) - m)) : cx;
      const x1 = sx < 0 ? cx : Math.min(W - P.r, Math.max(cx + minW, Math.max(...xs) + m));
      const y0 = sy > 0 ? Math.max(P.t, Math.min(cy - minH, Math.min(...ys) - m)) : cy;
      const y1 = sy > 0 ? cy : Math.min(Ho - P.b, Math.max(cy + minH, Math.max(...ys) + m));
      shown.forEach(p => { p.x = P.l + (p.x - x0) / (x1 - x0) * (W - P.l - P.r); p.y = P.t + (p.y - y0) / (y1 - y0) * (H - P.t - P.b); });
      relax(shown, [P.l + 12, P.t + 12, W - P.r - 12, H - P.b - 12]);
    } else if (pv) {
      // Pinched: the whole layout, magnified; only the drinks in view are drawn.
      const x0 = pv.fx * W, y0 = pv.fy * Ho;
      pts.forEach(p => { p.x = (p.x - x0) * pv.k; p.y = (p.y - y0) * pv.k; });
      shown = pts.filter(p => p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < H + 10);
    }

    // Everything that a name must not cover: dots, pole names, quadrant names.
    const taken = shown.map(p => ({ b: [p.x - 6, p.y - 6, p.x + 6, p.y + 6], own: p }));
    const textBox = (x, y, anchor, w, h) => { const x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2; return [x0, y - h, x0 + w, y + 2]; };
    const pole = ([en, zh], x, y, anchor) => {
      taken.push({ b: textBox(x, y, anchor, textWidth(`${en} ${zh}`, `600 ${FS}px ${sans}`), FS) });
      return `<text class="pole" font-size="${FS}" x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}">${en} <tspan class="zh">${zh}</tspan></text>`;
    };
    const quadName = ([key, sx, sy, en, zh], link) => {
      const x = sx < 0 ? P.l + 2 : W - P.r - 2, y = sy > 0 ? P.t + QS : H - P.b - 4, anchor = sx < 0 ? "start" : "end";
      const b = textBox(x, y, anchor, textWidth(en, `italic 500 ${QS}px ${serif}`) + textWidth(" " + zh, `${FS}px ${sans}`), QS);
      taken.push({ b });
      const text = `<text class="quad" font-size="${QS}" x="${n1(x)}" y="${n1(y)}" text-anchor="${anchor}">${en}<tspan class="zh" font-size="${FS}"> ${zh}</tspan></text>`;
      if (!link) return text;
      const hit = `<rect class="hitarea" x="${n1(b[0] - 8)}" y="${n1(b[1] - 8)}" width="${n1(b[2] - b[0] + 16)}" height="${n1(b[3] - b[1] + 16)}"/>`;
      return `<a class="quad-link" href="#pick" data-zoom="${key}" aria-label="Zoom into ${en}">${hit}${text}</a>`;
    };
    let furniture;
    if (pv) {
      // Pinched: the axes where they now fall, and an axis name only while its end is in view.
      const tx = x => (x - pv.fx * W) * pv.k, ty = y => (y - pv.fy * Ho) * pv.k;
      const clip = (a, hi) => Math.min(hi, Math.max(0, a));
      const ay = ty(cy), ax = tx(cx);
      const seen = (x, y) => x >= 0 && x <= W && y >= FS && y <= H;
      const poles = [[AXES.x.lo, tx(P.l), ay - 8, "start"], [AXES.x.hi, tx(W - P.r), ay - 8, "end"],
        [AXES.y.hi, ax, ty(P.t) - 10, "middle"], [AXES.y.lo, ax, ty(Ho - P.b) + 18, "middle"]];
      furniture = (ay >= 0 && ay <= H ? `<line class="axis" x1="${n1(clip(tx(P.l), W))}" x2="${n1(clip(tx(W - P.r), W))}" y1="${n1(ay)}" y2="${n1(ay)}"/>` : "")
        + (ax >= 0 && ax <= W ? `<line class="axis" x1="${n1(ax)}" x2="${n1(ax)}" y1="${n1(clip(ty(P.t), H))}" y2="${n1(clip(ty(Ho - P.b), H))}"/>` : "")
        + poles.filter(([, x, y]) => seen(x, y)).map(([n, x, y, a]) => pole(n, x, y, a)).join("");
    } else if (!zq) {
      furniture = QUADS.map(q => quadName(q, count(q[0]) > 0)).join("")
        + `<line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${n1(cy)}" y2="${n1(cy)}"/><line class="axis" x1="${n1(cx)}" x2="${n1(cx)}" y1="${P.t}" y2="${H - P.b}"/>`
        + pole(AXES.x.lo, P.l, cy - 8, "start") + pole(AXES.x.hi, W - P.r, cy - 8, "end")
        + pole(AXES.y.hi, cx, P.t - 10, "middle") + pole(AXES.y.lo, cx, H - 8, "middle");
    } else {
      // Zoomed: the two half-axes this quadrant touches run along its inner edges.
      const [, sx, sy] = zq;
      const xV = sx > 0 ? P.l : W - P.r, yH = sy > 0 ? H - P.b : P.t;
      furniture = `<line class="axis" x1="${xV}" x2="${xV}" y1="${P.t}" y2="${H - P.b}"/><line class="axis" x1="${P.l}" x2="${W - P.r}" y1="${yH}" y2="${yH}"/>`
        + pole(sy > 0 ? AXES.y.hi : AXES.y.lo, xV, sy > 0 ? P.t - 10 : H - 8, sx > 0 ? "start" : "end")
        + pole(sx > 0 ? AXES.x.hi : AXES.x.lo, sx > 0 ? W - P.r : P.l, sy > 0 ? yH + 16 : yH - 8, sx > 0 ? "end" : "start")
        + quadName(zq, false);
    }

    // Name labels: right, left, above, below or a diagonal of the dot, the first that touches nothing.
    // When not every name fits, the ones that matter most go first: drinks you can make (with a bar set),
    // then the most distinctive, farthest from the middle. The rest stay dots until you zoom in.
    // Zoomed in, the faded drinks get their (faded) names too, after all the others.
    const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const inside = b => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H;
    const rank = p => ({ ok: 0, one: 1, far: 2 })[status(p)] || 0;
    const zoomed = !!(zq || pv);
    shown.filter(p => p.on || zoomed).sort((a, b) => b.on - a.on || rank(a) - rank(b) || b.reach - a.reach).forEach(p => {
      const w = textWidth(nameOf(p.r), `${LS}px ${sans}`), h = LS * 1.2, base = LS * 0.35;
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
      const cost = s => (inside(s[3]) ? 0 : 1e6) + taken.reduce((c, t) => t.own === p ? c : c + overlap(roomy(s[3]), t.b), 0);
      const spot = spots.find(s => cost(s) === 0);
      if (spot) { p.label = spot; taken.push({ b: spot[3] }); }
    });

    const scores = f => (w => `sweet ${w.sweet}, bitter ${w.bitter}, strong ${w.strong}, refreshing ${w.refreshing}`)(wholeScores(f));
    // with the marks switch on, a snowflake or bolt stands in for the dot (a card-coloured disc behind keeps gridlines off it);
    // the other drinks keep their usual dots
    const shape = p => {
      const b = mapMarks && BADGES[p.r.badge], s = p.r.badge === "bolt" ? 18 : 16;
      return b ? `<circle class="mk-bg" cx="${n1(p.x)}" cy="${n1(p.y)}" r="8"/><svg class="mk ${p.r.badge}" x="${n1(p.x - s / 2)}" y="${n1(p.y - s / 2)}" width="${s}" height="${s}" viewBox="0 0 24 24" overflow="visible">${b.svg}</svg>`
        : `<circle class="dot" cx="${n1(p.x)}" cy="${n1(p.y)}" r="5"/>`;
    };
    const dots = [...shown].sort((a, b) => a.on - b.on).map(p => `
      <a class="pt ${mapMarks && BADGES[p.r.badge] ? "marked" : status(p)}${p.on ? "" : " off"}" href="#/${p.r.id}" data-map="${p.r.id}" aria-label="${esc(`${p.r.name}: ${scores(p.r.flavor)}`)}">
        <circle class="hitarea" cx="${n1(p.x)}" cy="${n1(p.y)}" r="14"/>
        <circle class="halo" cx="${n1(p.x)}" cy="${n1(p.y)}" r="${mapMarks && BADGES[p.r.badge] ? 11 : 9}"/>
        ${shape(p)}
        ${p.label ? `<text class="pt-label" font-size="${LS}" x="${n1(p.label[0])}" y="${n1(p.label[1])}" text-anchor="${p.label[2]}"${mapZh ? ' lang="zh"' : ""}>${esc(nameOf(p.r))}</text>` : ""}
      </a>`).join("");
    const label = zq ? `Taste map, ${zq[3]} quadrant` : "Taste map: dry to sweet across, light to strong up";
    box.classList.toggle("zoomed", !!pv);
    box.innerHTML = `<svg class="map-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${label}">${furniture}${dots}</svg><div class="map-tip" hidden></div>`;

    // Above the map: the way back out of a zoom, the Show buttons, and the My Bar key. Below: what to do next.
    const icon = k => `<svg class="${k}" viewBox="0 0 24 24" aria-hidden="true">${BADGES[k].svg}</svg>`;
    const touch = matchMedia("(hover: none)").matches;
    const showing = mapShowing();
    const showSeg = `<span class="seg sm map-show" role="group" aria-label="Show">`
      + [["all", "All", "全部"], ...(state.today ? [["today", "Today", "今天能做"]] : []), ["marked", "Signature", "特调"]]
        .map(([k, en, zh]) => `<button data-mapshow="${k}" class="${showing === k ? "on" : ""}" aria-pressed="${showing === k}">${en}<small lang="zh">${zh}</small></button>`).join("")
      + `</span>`;
    const bar = (zq || pv ? `<button class="link" id="mapAll">← Whole map 全图</button>` : "")
      + showSeg
      + (barOn ? `<span class="map-legend"><span class="k ok">Ready to make</span><span class="k one">One away</span><span class="k far">Further</span></span>` : "")
      + `<span class="map-tools"><span class="seg sm map-lang" role="group" aria-label="Drink names in"><button data-maplang="en" class="${mapZh ? "" : "on"}" aria-pressed="${!mapZh}">EN</button><button data-maplang="zh" lang="zh" class="${mapZh ? "on" : ""}" aria-pressed="${mapZh}">中文</button></span>`
      + (zq || touch ? "" : `<span class="map-zoom" role="group" aria-label="Zoom"><button data-mzoom="out" aria-label="Zoom out" title="Zoom out"${pv ? "" : " disabled"}>−</button><button data-mzoom="in" aria-label="Zoom in" title="Zoom in"${pv && pv.k >= MAP_MAX - 0.01 ? " disabled" : ""}>+</button></span>`)
      + `<button class="map-marks${mapMarks ? " on" : ""}" id="mapMarks" aria-pressed="${mapMarks}" title="Snowflake & lightning">${icon("snow")}${icon("bolt")}<span class="sr">Show snowflake and lightning marks</span></button></span>`;
    $("#mapBar").innerHTML = bar;
    $("#mapBar").hidden = !bar;
    const unnamed = shown.filter(p => p.on && !p.label).length;
    $("#mapNote").textContent = [
      zq ? `${shown.length} ${shown.length === 1 ? "drink" : "drinks"} here.`
        : pv ? (touch ? "Drag to look around; pinch in, or ← Whole map, to go back." : "Drag to look around; ← Whole map goes back.")
        : unnamed ? `${unnamed} more ${unnamed === 1 ? "name" : "names"} show when you zoom in: ${touch ? "pinch the map, or " : "use + above the map, or "}pick a corner's name.`
        : `${touch ? "Pinch the map or pick" : "Use + or pick"} a corner's name to zoom in.`,
      pts.every(p => p.on) ? "" : pts.some(p => todayOf(p.r)?.lv === 0) ? "Faded dots aren't on today's menu or don't match your filters." : "Faded dots don't match your current filters."
    ].filter(Boolean).join(" ");

    // Hover or keyboard focus names the drink and, with a bar set, says whether you can make it.
    const tip = box.querySelector(".map-tip");
    const show = (a, touch) => {
      const p = shown.find(q => q.r.id === a.dataset.map);
      const line = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; tip.append(e); };
      tip.replaceChildren();
      // after a tap the tooltip itself opens the drink (that's where people tap next)
      tip.classList.toggle("tap", !!touch); tip.dataset.open = touch ? p.r.id : "";
      line("b", "", p.r.name); line("span", "zh", p.r.zh);
      if (barOn) line("div", "st " + status(p), !p.miss.length ? "Ready to make" : p.miss.length === 1 ? `Need ${shortName(p.miss[0])}` : `Missing ${p.miss.length}`);
      const td = todayOf(p.r);
      if (td && td.lv < 2) line("div", "st " + (td.lv ? "one" : "far"), td.lv ? "Limited today" : "Not today");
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
    box.onclick = e => {
      const open = e.target.closest(".map-tip.tap")?.dataset.open;
      if (open) { returnToMap = true; location.hash = "/" + open; return; }
      if (!e.target.closest("a.pt")) { tip.hidden = true; armedDot = null; }
    };
    showMapTip = a => show(a, true);
    armedDot = null;
  }

  // Pinch the map to zoom anywhere (on a computer: trackpad pinch, − / + above the map, or ⌘ / Ctrl + scroll); once zoomed, drag to look around.
  // While fingers move, the drawing is only stretched; when they lift, the map is drawn again at the new size,
  // so the names are placed again and more of them fit. The quadrant zoom (a corner's name) works as before.
  const mg = { ptrs: new Map(), g: null, live: null, box: null, wheelT: 0 };
  // is Ctrl or ⌘ physically held? (a trackpad pinch also reports ctrlKey, without the key)
  let mgKeyHeld = false;
  window.addEventListener("keydown", e => { if (e.key === "Control" || e.key === "Meta") mgKeyHeld = true; });
  window.addEventListener("keyup", e => { if (e.key === "Control" || e.key === "Meta") mgKeyHeld = false; });
  window.addEventListener("blur", () => { mgKeyHeld = false; });
  const WHOLE = { fx: 0, fy: 0, k: 1 };
  const mgSize = () => { const s = mg.box.querySelector("svg"); return [s.width.baseVal.value, s.height.baseVal.value]; };
  const mgAt = e => { const r = mg.box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const mgMid = p => ({ x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 });
  const mgClamp = v => { const k = Math.min(MAP_MAX, Math.max(1, v.k)), m = 1 - 1 / k; return { k, fx: Math.min(m, Math.max(0, v.fx)), fy: Math.min(m, Math.max(0, v.fy)) }; };
  // view v0 scaled to k, keeping the spot under `from` (where it was) under `to` (where it is now)
  const mgZoom = (v0, k, from, to) => { const [W, H] = mgSize(); return { k, fx: v0.fx + from.x / (W * v0.k) - to.x / (W * k), fy: v0.fy + from.y / (H * v0.k) - to.y / (H * k) }; };
  function mgShow(v) { // stretch the drawing made for mapView so it shows view v
    const [W, H] = mgSize(), r = mapView || WHOLE, svg = mg.box.querySelector("svg");
    mg.live = v; mapDragged = true;
    mg.box.classList.add("pinching");
    mg.box.querySelector(".map-tip").hidden = true;
    svg.style.transformOrigin = "0 0";
    svg.style.transform = `translate(${(r.fx - v.fx) * W * v.k}px, ${(r.fy - v.fy) * H * v.k}px) scale(${v.k / r.k})`;
  }
  function mgFinish() {
    mg.g = null;
    if (!mg.live || !mg.box?.isConnected) { mg.live = null; return; }
    mapView = mg.live.k > 1.02 ? mg.live : null; mg.live = null;
    mg.box.classList.remove("pinching");
    drawMap();
  }
  function mgBegin() {
    const p = [...mg.ptrs.values()];
    mg.g = { v: mg.live || mapView || WHOLE, p: p.map(q => ({ ...q })), d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  }
  function mapGestures(box) {
    box.addEventListener("pointerdown", e => {
      mapDragged = false;
      if (mapZoom || (e.pointerType === "mouse" && (e.button !== 0 || !mapView))) return; // a mouse only drags once zoomed
      mg.box = box; mg.ptrs.set(e.pointerId, mgAt(e)); mgBegin();
    });
    // iOS: no page zoom or scrolling while two fingers (or one, zoomed in) are on the map
    box.addEventListener("touchmove", e => { if (!mapZoom && (e.touches.length > 1 || mapView)) e.preventDefault(); }, { passive: false });
    box.addEventListener("gesturestart", e => {
      e.preventDefault();
      if (mapZoom || mg.ptrs.size) return; // on a phone the fingers are already handled
      mg.box = box; const at = mgAt(e); mg.g = { v: mapView || WHOLE, at }; // Safari on a Mac: trackpad pinch
    });
    box.addEventListener("gesturechange", e => { e.preventDefault(); if (mg.g?.at) mgShow(mgClamp(mgZoom(mg.g.v, mg.g.v.k * e.scale, mg.g.at, mg.g.at))); });
    box.addEventListener("gestureend", e => { e.preventDefault(); if (mg.g?.at) mgFinish(); });
    box.addEventListener("wheel", e => {
      // a trackpad pinch arrives as ctrl + scroll; a mouse wheel zooms with Ctrl or, on a Mac, ⌘
      if (!(e.ctrlKey || e.metaKey) || mapZoom) return;
      e.preventDefault();
      // Wheels report in pixels, lines or pages, and a Mac mouse notch (about 4) is far smaller than a Windows one (100):
      // with a key held, each notch zooms a clear step; a trackpad pinch (no key held) follows the fingers smoothly.
      const px = e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? 400 : 1);
      const keyed = e.metaKey || mgKeyHeld;
      const d = Math.sign(px) * Math.min(40, Math.max(keyed ? 15 : 0, Math.abs(px)));
      mg.box = box; const v0 = mg.live || mapView || WHOLE, at = mgAt(e);
      mgShow(mgClamp(mgZoom(v0, v0.k * Math.exp(-d / 60), at, at)));
      clearTimeout(mg.wheelT); mg.wheelT = setTimeout(mgFinish, 160);
    }, { passive: false });
  }
  window.addEventListener("pointermove", e => {
    if (!mg.g || !mg.ptrs.has(e.pointerId)) return;
    mg.ptrs.set(e.pointerId, mgAt(e));
    const p = [...mg.ptrs.values()], g = mg.g;
    if (p.length > 1 && g.d) {
      mgShow(mgClamp(mgZoom(g.v, g.v.k * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / g.d, mgMid(g.p), mgMid(p))));
    } else if (p.length === 1 && g.v.k > 1) {
      if (!mg.live && Math.hypot(p[0].x - g.p[0].x, p[0].y - g.p[0].y) < 6) return; // a little wobble is still a tap
      mgShow(mgClamp(mgZoom(g.v, g.v.k, g.p[0], p[0])));
    }
  });
  // the − / + buttons: zoom around the middle of what's in view
  function mapZoomBy(f) {
    mg.box = $("#map"); if (!mg.box) return;
    const [W, H] = mgSize(), c = { x: W / 2, y: H / 2 }, v0 = mapView || WHOLE, v = mgClamp(mgZoom(v0, v0.k * f, c, c));
    mapView = v.k > 1.02 ? v : null; drawMap();
  }
  const mgUp = e => { if (!mg.ptrs.delete(e.pointerId)) return; if (mg.ptrs.size) mgBegin(); else mgFinish(); };
  window.addEventListener("pointerup", mgUp);
  window.addEventListener("pointercancel", mgUp);
  // the click that ends a pinch or a drag doesn't open the drink under it
  document.addEventListener("click", e => {
    if (mapDragged && e.target.closest?.("#map")) { e.preventDefault(); e.stopImmediatePropagation(); }
    mapDragged = false;
  }, true);

  /* ---------- stock page (#stock) and review page (#review?…) ---------- */
  // A bartender marks the bar's stock on #stock and sends the owner a #review link with it. The owner
  // checks the changes there and publishes through a GitHub issue; the site only changes after that.
  const publishedMap = () => state.published ? stockMap(state.published) : new Map();
  const idsAt = (st, v) => ingredients.filter(i => (st.get(i.id) || 0) === v).map(i => i.id);
  const ingNames = ids => ids.map(id => ING[id].pick || ING[id].en).join(", ");
  // Unsent edits survive a reload on this device, until a newer stock is published.
  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (d && d.base === (state.published?.updated || null)) return stockMap(d);
    } catch { /* no draft */ }
    return publishedMap();
  }
  function saveDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ base: state.published?.updated || null, have: idsAt(state.draft, 2), low: idsAt(state.draft, 1) })); } catch { /* storage blocked */ }
  }
  const reviewHash = st => "#review?" + new URLSearchParams({ have: idsAt(st, 2).join(","), low: idsAt(st, 1).join(","), t: Math.floor(Date.now() / 1000) }).toString().replace(/%2C/g, ",");

  function stockSummary(st) {
    const n = [0, 0, 0]; recipes.forEach(r => n[stockStatus(r, st).lv]++);
    return `<b>${n[2] + n[1]} of ${recipes.length}</b> drinks on${n[1] ? ` · ${n[1]} limited` : ""}<small>${n[2] + n[1]} 杯能做${n[1] ? `，${n[1]} 杯少量` : ""}</small>`;
  }
  const levelSeg = (id, v, label) => `<div class="seg st" role="group" aria-label="${esc(label)}">${LEVELS.map(([lv, en, zh]) =>
    `<button data-stock="${id}" data-lv="${lv}" class="lv${lv}${v === lv ? " on" : ""}" aria-pressed="${v === lv}">${en}<small>${zh}</small></button>`).join("")}</div>`;

  function renderStock() {
    if (!state.draft) state.draft = loadDraft();
    const st = state.draft, pub = state.published;
    $("#detail").className = "detail wide";
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      <p class="eyebrow">Bar stock · 吧台库存</p>
      <h2 class="d-title">What's in stock?</h2>
      <p class="d-zh">Mark each one Have, Low or Out, then send it to the owner. The site doesn't change until they publish it.<br>每样选「有 / 少 / 无」，然后发给店主。店主发布后网站才会更新。</p>
      <div class="stock-tools">
        <button class="link" data-all="2">All in 全部有</button>
        <button class="link" data-all="0">All out 全部无</button>
        ${pub ? `<button class="link" id="stockReset">Reset to published 恢复已发布</button><span class="when">Published ${esc(fmtWhen(pub.updated))}${pub.on ? "" : " · menu off"}</span>` : ""}
      </div>
      <div class="stock-nav" id="stockNav">
        <input type="search" id="stockSearch" class="p-search" placeholder="Search ingredients… 搜索材料" autocomplete="off" value="${esc(stockQ)}">
        <div class="stock-jump" id="stockJump" role="group" aria-label="Jump to a section">${STOCK_CATS.map(([cat, label]) =>
          `<button class="chip" data-sjump="${cat}">${label}<small></small></button>`).join("")}</div>
      </div>
      ${STOCK_CATS.map(([cat, label]) => `<div class="stock-group" data-cat="${cat}">
          <div class="stock-head"><h3>${label}</h3><span class="stock-all"><button class="link" data-sall="${cat}" data-lv="2">All in 全有</button><button class="link" data-sall="${cat}" data-lv="0">All out 全无</button></span></div>
          <ul class="stock-list">${ingredients.filter(i => i.cat === cat).map(i =>
          `<li class="stock-row" data-stext="${esc([i.en, i.zh, i.pick, i.pickZh, ...(i.aka || []), ...(i.akaZh || [])].filter(Boolean).join(" ").toLowerCase())}"><span class="nm">${esc(i.pick || i.en)}<small>${esc(i.pickZh || i.zh)}</small></span>${levelSeg(i.id, st.get(i.id) || 0, i.en)}</li>`).join("")}</ul></div>`).join("")}
      <p class="empty" id="stockEmpty" hidden>No ingredient matches. 没有匹配的材料。</p>
      <div class="stock-foot">
        <p class="stock-sum" id="stockSum">${stockSummary(st)}</p>
        <button class="pick-btn" id="sendStock">Send to owner<small>发给店主</small></button>
        <p class="stock-more"><a class="link" href="${reviewHash(st)}" id="reviewSelf">Publish myself 自己发布</a><a class="link" href="#party">Party 派对清单</a>${
          pub?.on ? `<a class="link" href="#review?off=1">Turn off today's menu 关闭今日供应</a>` : ""}</p>
      </div>`;
    showOverlay("#stock", "Bar stock");
    stockCounts(); filterStock(); stockSpy();
  }
  /* The bar that stays at the top of the stock page: a search box and one button per section.
     A button jumps to its section and says how many of its ingredients are out or low; the section now at the
     top of the screen is outlined. The search hides the rows (and sections) that don't match, by English or
     Chinese name. Each section's own "All in / All out" sets the rows showing in it (all of them with no search). */
  const STOCK_CATS = CATS.filter(([cat]) => ingredients.some(i => i.cat === cat));
  let stockQ = "";
  function stockCounts() {
    for (const [cat] of STOCK_CATS) {
      const lv = ingredients.filter(i => i.cat === cat).map(i => state.draft.get(i.id) || 0);
      const out = lv.filter(v => v === 0).length, low = lv.filter(v => v === 1).length;
      const el = $(`[data-sjump="${cat}"] small`);
      if (el) el.innerHTML = [out ? `<span class="o">${out} out</span>` : "", low ? `<span class="l">${low} low</span>` : ""].filter(Boolean).join(" · ");
    }
  }
  function filterStock() {
    const q = stockQ.toLowerCase();
    document.querySelectorAll(".stock-row").forEach(li => { li.hidden = !!q && !li.dataset.stext.includes(q); });
    let any = false;
    document.querySelectorAll(".stock-group").forEach(g => {
      g.hidden = !g.querySelector(".stock-row:not([hidden])");
      any = any || !g.hidden;
      const b = $(`[data-sjump="${g.dataset.cat}"]`);
      if (b) b.disabled = g.hidden;
    });
    if ($("#stockEmpty")) $("#stockEmpty").hidden = any;
  }
  // where a section's heading should stop: just under the bar once it's stuck to the top of the screen
  const stockEdge = () => $("#overlay").getBoundingClientRect().top + $("#stockNav").offsetHeight;
  function stockJump(cat) {
    const g = $(`.stock-group[data-cat="${cat}"]`);
    if (g) $("#overlay").scrollBy({ top: g.getBoundingClientRect().top - stockEdge() - 10, behavior: reduceMotion.matches ? "auto" : "smooth" });
  }
  function stockSpy() {
    const nav = $("#stockNav");
    if (!nav) return;
    const edge = stockEdge() + 40, groups = [...document.querySelectorAll(".stock-group:not([hidden])")];
    const ov = $("#overlay"), atEnd = ov.scrollTop + ov.clientHeight >= ov.scrollHeight - 2; // at the very bottom it's the last section
    const here = atEnd && ov.scrollTop > 0 ? groups[groups.length - 1] : groups.filter(g => g.getBoundingClientRect().top <= edge).pop() || groups[0];
    const row = $("#stockJump");
    for (const b of row.children) {
      const on = !!here && b.dataset.sjump === here.dataset.cat;
      if (on && !b.classList.contains("here") && row.scrollWidth > row.clientWidth) row.scrollLeft = b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; // keep it in view on a phone
      b.classList.toggle("here", on);
    }
  }
  let stockSpyFrame = 0;
  $("#overlay").addEventListener("scroll", () => {
    if (location.hash !== "#stock") return;
    cancelAnimationFrame(stockSpyFrame);
    stockSpyFrame = requestAnimationFrame(stockSpy);
  }, { passive: true });
  // A tap changes rows in place (their buttons, the section counts and the summary), so the page doesn't jump.
  function setStock(ids, lv) {
    for (const id of [].concat(ids)) {
      lv ? state.draft.set(id, lv) : state.draft.delete(id);
      document.querySelectorAll(`[data-stock="${id}"]`).forEach(b => { const on = +b.dataset.lv === lv; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    }
    saveDraft();
    stockCounts();
    $("#stockSum").innerHTML = stockSummary(state.draft);
    $("#reviewSelf").href = reviewHash(state.draft);
  }
  // The phone's share sheet where there is one (WeChat, Messages…), otherwise copy the link.
  function sendStock(btn) {
    const url = location.origin + location.pathname + reviewHash(state.draft);
    if (navigator.share) { navigator.share({ title: "Bar stock", text: "Today's bar stock, for you to review and publish", url }).catch(() => {}); return; }
    const label = btn.firstChild, done = () => { label.textContent = "Link copied"; setTimeout(() => label.textContent = "Send to owner", 1600); };
    navigator.clipboard?.writeText(url).then(done, () => prompt("Copy this link:", url)) ?? prompt("Copy this link:", url);
  }

  function parseReview() {
    const q = location.hash.indexOf("?"), p = new URLSearchParams(q < 0 ? "" : location.hash.slice(q + 1));
    const t = +p.get("t") || null;
    if (p.get("off")) return { off: true, t };
    const list = k => (p.get(k) || "").split(",").filter(Boolean);
    return { off: false, t, st: stockMap({ have: list("have"), low: list("low") }) };
  }
  // GitHub's new-issue page with the stock filled in; the workflow publishes it when the owner submits it.
  function issueUrl(rv) {
    let title, lines, data;
    if (rv.off) {
      title = "Turn off today's menu";
      lines = ["Turns off today's menu: the site goes back to the full menu."];
      data = { on: false };
    } else {
      const on = recipes.filter(r => stockStatus(r, rv.st).lv > 0).length;
      title = "Today's stock · " + new Date((rv.t || Date.now() / 1000) * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      lines = [`**Drinks on:** ${on} of ${recipes.length}`, `**Low:** ${ingNames(idsAt(rv.st, 1)) || "none"}`, `**Out:** ${ingNames(idsAt(rv.st, 0)) || "none"}`];
      data = { on: true, have: idsAt(rv.st, 2), low: idsAt(rv.st, 1) };
    }
    const body = [...lines, "", "Submitting this issue publishes it to the site. Only issues opened by the repo owner are applied.", "",
      "<!-- cocktail-stock: the block below is what gets published -->", "```json", JSON.stringify(data), "```"].join("\n");
    return `https://github.com/${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }

  function renderReview() {
    const rv = parseReview(), pub = state.published, pubSt = publishedMap();
    const drinks = rs => rs.map(r => esc(r.name)).join(", ");
    const row = (label, zh, value, cls = "") => value ? `<dt>${label}<small>${zh}</small></dt><dd class="${cls}">${value}</dd>` : "";
    let main;
    if (rv.off) {
      main = `<p class="rv-lead">The site goes back to the full menu, as it was before. The stock list is kept for next time.<br>网站恢复成完整菜单，库存记录会保留到下次。</p>`;
    } else {
      const now = Object.fromEntries(recipes.map(r => [r.id, stockStatus(r, rv.st)]));
      const was = Object.fromEntries(recipes.map(r => [r.id, stockStatus(r, pubSt)]));
      const lv = (st, id) => st.get(id) || 0;
      const ing = test => ingNames(ingredients.filter(i => test(lv(pubSt, i.id), lv(rv.st, i.id))).map(i => i.id));
      const changes = !pub ? "" : [
        row("Now out", "没有了", esc(ing((a, b) => a > 0 && b === 0)), "out"),
        row("Running low", "快没了", esc(ing((a, b) => b === 1 && a !== 1)), "low"),
        row("Back in", "有了", esc(ing((a, b) => b === 2 && a !== 2)), "ok"),
        row("Drinks now on", "新能做", drinks(recipes.filter(r => !was[r.id].lv && now[r.id].lv)), "ok"),
        row("Drinks now off", "做不了了", drinks(recipes.filter(r => was[r.id].lv && !now[r.id].lv)), "out")
      ].join("");
      const status = !pub ? "Nothing is published yet: publishing turns today's menu on. 还没发布过，发布后网站会显示今日供应。"
        : !pub.on ? "Today's menu is off: publishing turns it on. 今日供应目前是关的，发布后会打开。" : "";
      const on = recipes.filter(r => now[r.id].lv === 2), low = recipes.filter(r => now[r.id].lv === 1), off = recipes.filter(r => !now[r.id].lv);
      main = `
        ${status ? `<p class="rv-lead">${status}</p>` : ""}
        ${pub ? `<section><h3>Changes</h3><p class="rv-since">Since the stock published ${esc(fmtWhen(pub.updated))} · 与上次发布相比</p>
          ${changes ? `<dl class="rv-list">${changes}</dl>` : `<p class="rv-none">No changes. 没有变化。</p>`}</section>` : ""}
        <section><h3>Drinks with this stock</h3><dl class="rv-list">
          ${row("On", "能做", drinks(on), "ok")}${row("Limited", "少量", drinks(low), "low")}${row("Not today", "今天没有", drinks(off), "out")}
        </dl></section>
        <details class="rv-full"><summary>Full stock 全部库存</summary><dl class="rv-list">
          ${LEVELS.map(([v, en, zh]) => row(en, zh, esc(ingNames(idsAt(rv.st, v))))).join("")}
        </dl></details>`;
    }
    $("#detail").className = "detail";
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      <p class="eyebrow">Review · 审核${rv.t ? ` · sent ${esc(fmtWhen(rv.t * 1000))}` : ""}</p>
      <h2 class="d-title">${rv.off ? "Turn off today's menu" : "Today's stock"}</h2>
      <p class="d-zh">${rv.off ? "关闭今日供应" : "今日库存"}</p>
      ${main}
      <div class="rv-acts">
        <a class="pick-btn" href="${esc(issueUrl(rv))}" target="_blank" rel="noopener">Publish on GitHub<small>发布</small></a>
        ${rv.off ? "" : `<button class="link" id="reviewEdit">Edit 修改</button>`}
      </div>
      <p class="rv-note">Opens a GitHub issue with this filled in. Submit it and the site updates in a minute or two. Only issues from the owner's GitHub account are published.<br>会打开一个填好内容的 GitHub issue，提交后一两分钟网站就会更新。只有店主的 GitHub 账号提交的才会生效。</p>`;
    showOverlay("#review", "Review stock");
  }

  /* ---------- party planner (hidden page #party) ----------
     Four steps: pick the drinks → how many people / servings → the combined ingredients, ticking what you
     already have → the shopping list (copy or share it, and see what else the same shopping lets you make).
     Kept in this browser; a #party?d=…&n=…&s=… link opens someone else's list at the shopping step.
     Reached from a link at the foot of the stock page; nothing on the menu points here. */
  const PARTY_KEY = "cocktail.party";
  const PARTY_DEFAULT = () => ({ picks: [], guests: 8, per: {}, have: {}, step: 1 });
  const party = (() => {
    try {
      const p = JSON.parse(localStorage.getItem(PARTY_KEY) || "null");
      if (p && Array.isArray(p.picks)) return Object.assign(PARTY_DEFAULT(), p, { picks: p.picks.filter(id => BY_ID[id]) });
    } catch { /* nothing saved */ }
    return PARTY_DEFAULT();
  })();
  const saveParty = () => { try { localStorage.setItem(PARTY_KEY, JSON.stringify(party)); } catch { /* storage blocked */ } };
  const servingsOf = id => party.per[id] ?? party.guests;
  const SHOPS = [["liquor", "Liquor store", "酒类店", ["spirit", "liqueur", "wine", "bitters", "beer"]], ["grocery", "Grocery", "超市", ["fresh", "mixer", "syrup", "pantry"]], ["garnish", "Garnish", "装饰", ["garnish"]]];
  const TOP_ML = 100;      // a "top with" is counted as about 100 ml a drink
  const ICE_KG = 0.5;      // ice: about half a kilo a person
  const JUICE_PER_FRUIT = { lime: [30, "lime"], lemon: [45, "lemon"] };

  // Everything the picked drinks need, one row per ingredient (either/or lines stay one row), amounts added up.
  function partyItems() {
    const map = new Map();
    for (const id of party.picks) {
      const r = BY_ID[id], n = servingsOf(id);
      for (const l of r.ingredients) {
        // a garnish is kept apart by what it is ("lime slice" and "lime wheel" are two rows); "(optional)" doesn't count
        const ids = opts(l), key = l.garnish ? "g:" + (l.label || ING[ids[0]].en).toLowerCase().replace(/\s*\(optional\)/, "") : ids.slice().sort().join("|");
        let it = map.get(key);
        if (!it) {
          const i0 = ING[ids[0]];
          it = { key, line: l, ids, garnish: !!l.garnish, cat: l.garnish ? "garnish" : i0.cat, ml: 0, dash: 0, count: 0, some: 0, counts: {}, bottle: 0, can: 0, top: 0, uses: [],
            en: l.garnish ? (l.label || i0.en) : (l.any ? (l.label || ids.map(x => ING[x].en).join(" / ")).replace(/,? or |, /g, " / ") : i0.en),
            zh: l.garnish ? (l.labelZh || i0.zh) : (l.any ? (l.labelZh || ids.map(x => ING[x].zh).join(" / ")) : i0.zh) };
          map.set(key, it);
        }
        const amt = Array.isArray(l.amt) ? l.amt[l.amt.length - 1] : l.amt;
        if (l.unit === "oz") it.ml += amt * 30 * n;
        else if (l.unit === "ml") it.ml += amt * n;
        else if (l.unit === "dash") it.dash += amt * n;
        else if (l.unit === "barspoon" || l.unit === "tsp") it.ml += amt * SPOON_ML * n;
        else if (l.unit === "whole") { const w = wholeNoun(l); it.counts[w] = (it.counts[w] || 0) + amt * n; }
        else if (l.unit === "bottle") it.bottle += amt * n;
        else if (l.unit === "can") it.can += amt * n;
        else if (l.unit === "top") it.top += n;
        else if (l.garnish) it.count += n; // a garnish: one a drink
        else it.some += n;                 // no amount given ("Mint leaves"): a few a drink
        if (!it.uses.includes(r.name)) it.uses.push(r.name);
      }
    }
    const items = [...map.values()];
    const people = party.guests;
    items.push({ key: "ice", ice: true, cat: "pantry", en: "Ice", zh: "冰块", kg: Math.ceil(people * ICE_KG), uses: [], ids: [] });
    return items;
  }
  const fmtL = ml => ml >= 1000 ? `${+(ml / 1000).toFixed(1)} L` : `${Math.round(ml)} ml`;
  // Amounts are written in English, so anyone can shop from the list.
  const plural = (n, one, many = /s$/.test(one) ? one : one + "s") => `${n} ${n === 1 ? one : many}`;
  // "Mint sprigs" → "mint sprigs", "Egg white" → "egg whites": what a whole-number line counts
  const wholeNoun = l => { const s = (l.label || ING[opts(l)[0]].en).toLowerCase(); return s.endsWith("s") ? s : s + "s"; };
  // a garnish is one a drink: say what it is ("8 lemon wheels", "8 picks", "8 cherries"), or just the number when it's an either/or
  function garnishText(it) {
    const s = (it.line.label || ING[it.ids[0]].en).toLowerCase().replace(/\s*\(optional\)/, ""), n = it.count;
    let t = /on a pick/.test(s) ? plural(n, "pick") : /cherry$/.test(s) ? plural(n, "cherry", "cherries")
      : / or /.test(s) ? `${n}, one per drink` : plural(n, s);
    const fruit = s.match(/^(lime|lemon|orange) (slice|wheel|wedge)$/);
    if (fruit) t += ` (≈ ${plural(Math.ceil(n / (fruit[2] === "wedge" ? 6 : 8)), fruit[1])})`;
    return t;
  }
  function amountText(it) {
    if (it.ice) return `about ${it.kg} kg (${ICE_KG} kg per person)`;
    const out = [];
    if (it.ml) {
      const juice = JUICE_PER_FRUIT[it.ids[0]];
      if (it.cat === "spirit" || it.cat === "liqueur" || it.cat === "wine") out.push(`${fmtL(it.ml)} · ${plural(Math.ceil(it.ml / 750), "bottle")} (750 ml)`);
      else if (juice && !it.ids[1]) out.push(`${fmtL(it.ml)} ≈ ${plural(Math.ceil(it.ml / juice[0]), juice[1])}`);
      else out.push(fmtL(it.ml));
    }
    if (it.top) out.push(`${it.ml ? "plus " : ""}to top ${plural(it.top, "drink")}, about ${fmtL(it.top * TOP_ML)}`);
    if (it.dash) out.push(`about ${Math.round(it.dash)} dashes · 1 bottle is plenty`);
    if (it.bottle) out.push(plural(it.bottle, "bottle"));
    if (it.can) out.push(plural(it.can, "can"));
    for (const [w, v] of Object.entries(it.counts || {})) out.push(w === "egg whites" ? `${v} egg whites (${plural(v, "egg")})` : `${v} ${w}`);
    if (it.count) out.push(garnishText(it));
    if (it.some) out.push(`a few for ${plural(it.some, "drink")}`);
    if (it.ids.includes("simple_syrup")) out.push("or make it: sugar + water, 1 : 1");
    if (it.ids.includes("cherry_syrup")) out.push("or use the syrup from a jar of Amarena cherries");
    return out.join(" · ");
  }
  // Already have it? What you tick here wins; otherwise My Bar decides.
  const partyHave = it => it.key in party.have ? party.have[it.key] : (it.ice ? false : it.ids.some(owns));

  function partySteps() {
    const names = [["Drinks", "选酒"], ["People", "人数"], ["Have", "已有"], ["Shopping", "清单"]];
    return `<ol class="p-steps">${names.map(([en, zh], i) =>
      `<li class="${party.step === i + 1 ? "on" : party.step > i + 1 ? "done" : ""}"><button class="link" data-pstep="${i + 1}"${i + 1 > 1 && !party.picks.length ? " disabled" : ""}>${i + 1} ${en}<small>${zh}</small></button></li>`).join("")}</ol>`;
  }
  function renderParty() {
    const q = location.hash.indexOf("?");
    if (q >= 0) { // someone's shared list: take it, then tidy the address
      const p = new URLSearchParams(location.hash.slice(q + 1));
      const d = (p.get("d") || "").split(",").filter(id => BY_ID[id]);
      if (d.length) {
        Object.assign(party, PARTY_DEFAULT(), { picks: d, guests: Math.min(200, Math.max(1, +p.get("n") || 8)), step: 4 });
        (p.get("s") || "").split(",").forEach(x => { const [id, v] = x.split(":"); if (BY_ID[id] && +v > 0) party.per[id] = Math.min(500, +v); });
        // what the sender already has, so the shopping list is the same one they saw (not worked out from this browser's bar)
        if (p.has("h")) { const h = new Set((p.get("h") || "").split(",")); partyItems().forEach(it => { party.have[it.key] = h.has(it.key); }); }
        saveParty();
      }
      history.replaceState(null, "", location.pathname + location.search + "#party");
    }
    if (!party.picks.length) party.step = 1;
    const step = party.step;
    const head = `<button class="close" id="closeDetail" aria-label="Close">✕</button>
      <p class="eyebrow">Party · 派对清单</p>${partySteps()}`;
    let body = "", foot = "";
    if (step === 1) {
      body = `<h2 class="d-title">Which drinks?</h2>
        <p class="d-zh">Tick the drinks you'll make for sure.<br>勾选这次一定要做的酒。</p>
        <input type="search" id="partySearch" class="p-search" placeholder="Search drinks, ingredients…" autocomplete="off">
        ${["bolt", "snow", "other"].map(key => [key, recipes.filter(r => (BADGE_RANK[r.badge] === undefined ? "other" : r.badge) === key)]).filter(([, rs]) => rs.length).map(([key, rs]) =>
        `<div class="p-grp"><h3 class="sub-sec">${groupLabel(key)}<span class="n">${rs.length}</span></h3>
        <ul class="p-pick">${rs.map(r => `<li data-ptext="${esc([r.name, r.zh, ...r.ingredients.flatMap(l => opts(l).map(x => ING[x].en + " " + ING[x].zh))].join(" ").toLowerCase())}">
          <button class="p-row${party.picks.includes(r.id) ? " on" : ""}" data-ppick="${r.id}" aria-pressed="${party.picks.includes(r.id)}">
            <span class="p-box" aria-hidden="true"></span><span class="num">${NUM[r.id]}</span>
            <span class="p-nm"><b>${esc(r.name)}</b>&ensp;<small>${esc(r.zh)}</small></span><span class="p-base">${listBase(r)}</span><span class="p-mark">${markIcon(r)}</span></button></li>`).join("")}</ul></div>`).join("")}`;
      foot = `<p class="stock-sum" id="partySum">${party.picks.length} selected<small>已选 ${party.picks.length} 杯</small></p>
        <button class="pick-btn" data-pstep="2"${party.picks.length ? "" : " disabled"} id="partyNext">Next<small>下一步</small></button>`;
    } else if (step === 2) {
      body = `<h2 class="d-title">How many people?</h2>
        <p class="d-zh">Each drink is made for everyone unless you change it.<br>每杯默认按人数做，也可以单独改。</p>
        <div class="p-guests"><span>People<small>人数</small></span>
          <div class="stepper"><button data-pguests="-1" aria-label="Fewer">−</button><span>${party.guests} ${party.guests === 1 ? "person" : "people"}</span><button data-pguests="1" aria-label="More">+</button></div></div>
        <ul class="p-serv">${party.picks.map(id => `<li><span class="p-nm"><b>${esc(BY_ID[id].name)}</b>&ensp;<small>${esc(BY_ID[id].zh)}</small></span>
          <div class="stepper"><button data-pserv="${id}" data-d="-1" aria-label="Fewer">−</button><span>${plural(servingsOf(id), "drink")}</span><button data-pserv="${id}" data-d="1" aria-label="More">+</button></div></li>`).join("")}</ul>`;
      foot = `<button class="link" data-pstep="1">← Drinks 选酒</button><button class="pick-btn" data-pstep="3">Next<small>下一步</small></button>`;
    } else if (step === 3) {
      const items = partyItems();
      body = `<h2 class="d-title">What do you have?</h2>
        <p class="d-zh">Everything these drinks need, added up. Tick what you already have; the rest goes on the shopping list.<br>这几杯酒要用的材料，已经合计好了。勾掉已经有的，剩下的就是购物清单。</p>
        ${SHOPS.map(([shop, en, zh, cats]) => {
          const rows = items.filter(it => cats.includes(it.cat)), had = rows.filter(partyHave).length;
          return rows.length ? `<div class="stock-group"><div class="p-gh"><h3>${en}<small>${zh}</small></h3><span class="p-all">
            <button class="link" data-phaveall="${shop}" data-v="1"${had === rows.length ? " disabled" : ""}>All 全选</button>
            <button class="link" data-phaveall="${shop}" data-v="0"${had ? "" : " disabled"}>Clear 全部取消</button></span></div><ul class="p-items">${rows.map(it => `<li>
            <button class="p-row${partyHave(it) ? " on" : ""}" data-phave="${esc(it.key)}" aria-pressed="${partyHave(it)}"><span class="p-box" aria-hidden="true"></span>
            <span class="p-nm"><b>${esc(it.en)}</b>&ensp;<small>${esc(it.zh)}</small><span class="p-amt">${esc(amountText(it))}</span>${it.uses.length ? `<span class="p-uses">${esc(it.uses.join(", "))}</span>` : ""}</span></button></li>`).join("")}</ul></div>` : "";
        }).join("")}`;
      const toBuy = items.filter(it => !partyHave(it)).length;
      foot = `<p class="stock-sum">${toBuy} to buy<small>还要买 ${toBuy} 样</small></p><button class="link" data-pstep="2">← People 人数</button><button class="pick-btn" data-pstep="4">Shopping list<small>购物清单</small></button>`;
    } else {
      const items = partyItems(), buy = items.filter(it => !partyHave(it));
      body = `<h2 class="d-title">Shopping list</h2>
        <p class="d-zh">${party.picks.map(id => `${esc(BY_ID[id].name)} ×${servingsOf(id)}`).join(" · ")} · ${party.guests} people 人</p>
        ${buy.length ? SHOPS.map(([shop, en, zh, cats]) => {
          const rows = buy.filter(it => cats.includes(it.cat));
          return rows.length ? `<div class="stock-group"><h3>${en}<small>${zh}</small></h3><ul class="p-shop">${rows.map(it =>
            `<li><span class="p-nm"><b>${esc(it.en)}</b>&ensp;<small>${esc(it.zh)}</small></span><span class="p-amt">${esc(amountText(it))}</span></li>`).join("")}</ul></div>` : "";
        }).join("") : `<p class="empty">Nothing to buy: you have everything.<br>什么都不用买，材料都齐了。</p>`}
        ${partyBonus()}`;
      foot = `<button class="link" data-pstep="3">← Have 已有</button><button class="link" id="partyReset">Start over 重新开始</button><a class="link" href="#print?set=party">Print menu 打印酒单</a>
        <button class="link" id="partyLink">Share link 分享链接</button><button class="pick-btn" id="partyCopy">Copy list<small>复制清单</small></button>`;
    }
    $("#detail").className = "detail wide party";
    $("#detail").innerHTML = head + body + `<div class="stock-foot p-foot">${foot}</div>`;
    showOverlay("#party", "Party list");
  }
  // Once you have everything on the list, which other drinks could you make too?
  function partyBonus() {
    const items = partyItems(), set = new Set(state.have);
    items.forEach(it => { if (it.ice) return; if (!it.ids.some(owns)) set.add(it.ids[0]); });
    const ownsIn = req => set.has(req) || [...set].some(h => ancestors(h).includes(req)) || !!ING[req]?.from?.some(ownsIn);
    const extra = recipes.filter(r => !party.picks.includes(r.id) && required(r).every(l => opts(l).some(ownsIn)));
    return extra.length ? `<div class="p-bonus"><h3>With the same shopping you can also make<small>买齐之后还能顺便做</small></h3>
      <p>${extra.map(r => `<a href="#/${r.id}">${esc(r.name)}</a>`).join(" · ")}</p></div>` : "";
  }
  function partyText() {
    const buy = partyItems().filter(it => !partyHave(it));
    const lines = [`Party shopping list 派对购物清单 · ${party.guests} people 人`, party.picks.map(id => `${BY_ID[id].name} ×${servingsOf(id)}`).join(", "), ""];
    for (const [, en, zh, cats] of SHOPS) {
      const rows = buy.filter(it => cats.includes(it.cat));
      if (!rows.length) continue;
      lines.push(`${en} ${zh}`, ...rows.map(it => `- ${it.en} ${it.zh}: ${amountText(it)}`), "");
    }
    if (!buy.length) lines.push("Nothing to buy 什么都不用买");
    return lines.join("\n").trim();
  }
  const partyLink = () => location.origin + location.pathname + "#party?d=" + party.picks.join(",") + "&n=" + party.guests +
    (Object.keys(party.per).length ? "&s=" + Object.entries(party.per).filter(([id]) => party.picks.includes(id)).map(([id, v]) => `${id}:${v}`).join(",") : "") +
    "&h=" + partyItems().filter(partyHave).map(it => encodeURIComponent(it.key)).join(",");
  function shareOrCopy(btn, payload, doneLabel) {
    if (navigator.share) { navigator.share(payload).catch(() => {}); return; }
    const text = payload.url || payload.text, old = btn.innerHTML;
    const done = () => { btn.innerHTML = doneLabel; setTimeout(() => btn.innerHTML = old, 1600); };
    navigator.clipboard?.writeText(text).then(done, () => prompt("Copy:", text)) ?? prompt("Copy:", text);
  }

  /* ---------- the overlay as a dialog ----------
     Opening it moves keyboard focus inside and Tab stays inside; closing puts focus back where it was (the card
     that was opened). `key` says what is showing (a drink's id, "#pick", …), so a redraw of the same page
     doesn't move focus again. The browser tab is named after what's open. */
  let overlayKey = null, lastFocus = null;
  const setTitle = t => { document.title = t ? `${t} · Cocktails` : "Cocktails"; };
  function showOverlay(key, label) {
    const ov = $("#overlay"), box = $("#detail");
    if (ov.hidden) { lastFocus = document.activeElement; box.classList.add("rise"); setTimeout(placeFx, 300); }
    box.setAttribute("aria-label", label);
    setTitle(label);
    ov.hidden = false;
    document.body.classList.add("noscroll");
    if (overlayKey !== key || !box.contains(document.activeElement)) box.focus({ preventScroll: true });
    overlayKey = key;
  }
  function hideOverlay() {
    const was = overlayKey;
    $("#overlay").hidden = true;
    document.body.classList.remove("noscroll");
    overlayKey = null;
    setTitle();
    // back to what opened it; if that's gone (the menu was redrawn) or nothing had focus, the card of the drink just closed
    const back = lastFocus?.isConnected && lastFocus !== document.body ? lastFocus : BY_ID[was] ? $("#results").querySelector(`[data-id="${was}"]`) : null;
    lastFocus = null;
    if (was) back?.focus({ preventScroll: true });
  }
  /* ---------- a menu to print (#print) ----------
     One sheet for the table: the drinks' names and what's in them, grouped by base spirit; no recipes.
     Which drinks: what the menu is showing now (filters, search, today's menu), today's, the party picks, or all.
     Printing shows only the sheet (style.css, @media print); the print dialog's "Save as PDF" works too.
     An open recipe prints the same way: just the recipe. */
  let printSet = "now";
  const PRINT_SETS = [["now", "Showing now", "当前显示"], ["today", "Today", "今日供应"], ["party", "Party picks", "派对"], ["all", "All", "全部"]];
  function printIds(set) {
    if (set === "now") return [...$("#results").querySelectorAll("[data-id]")].map(e => e.dataset.id);
    if (set === "today") return state.today ? recipes.filter(r => todayOf(r).lv > 0).map(r => r.id) : [];
    if (set === "party") return party.picks.filter(id => BY_ID[id]);
    return recipes.map(r => r.id);
  }
  function renderPrint() {
    const sets = PRINT_SETS.map(([k, en, zh]) => [k, en, zh, printIds(k).length]).filter(([k, , , n]) => n || k === "now");
    if (!sets.some(([k]) => k === printSet)) printSet = "now";
    const list = printIds(printSet).map(id => BY_ID[id]).sort((a, b) => ORDER[a.id] - ORDER[b.id]);
    const byBase = new Map();
    for (const r of list) { const k = baseOf(r); byBase.has(k) ? byBase.get(k).push(r) : byBase.set(k, [r]); }
    const item = r => `<div class="sh-item"><p class="sh-name"><b>${esc(r.name)}</b>${markIcon(r)}<span lang="zh">${esc(r.zh)}</span></p><p class="sh-ings">${ingsHTML(r)}</p></div>`;
    // a group's heading stays with its first drink, so a column or page never ends on a bare heading
    const groupsHTML = BASE_ORDER.filter(k => byBase.has(k)).map(k => { const [first, ...rest] = byBase.get(k);
      return `<section class="sh-grp"><div class="sh-keep"><h3>${esc(k)}</h3>${item(first)}</div>${rest.map(item).join("")}</section>`; }).join("");
    const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    $("#detail").className = "detail wide";
    $("#detail").innerHTML = `
      <button class="close" id="closeDetail" aria-label="Close">✕</button>
      <div class="no-print">
        <p class="eyebrow">Print · 打印酒单</p>
        <h2 class="d-title">A menu for the table</h2>
        <p class="d-zh">Names and what's in them, on one sheet. Pick which drinks, then print it or save it as a PDF.</p>
        <div class="print-bar">
          <div class="seg sm" role="group" aria-label="Which drinks">${sets.map(([k, en, zh, n]) =>
            `<button data-printset="${k}" class="${k === printSet ? "on" : ""}" aria-pressed="${k === printSet}">${en}<small>${zh}</small> ${n}</button>`).join("")}</div>
          <button class="pick-btn" id="printGo"${list.length ? "" : " disabled"}>Print<small>打印</small></button>
        </div>
      </div>
      <div class="sheet${list.length > 24 ? " dense" : ""}">
        <header class="sh-head"><p class="eyebrow">House menu</p><h2>Cocktails</h2><p class="sh-date">${date}</p></header>
        ${list.length ? `<div class="sh-cols">${groupsHTML}</div>` : `<p class="empty">No drinks to print: nothing is showing on the menu right now.</p>`}
      </div>`;
    showOverlay("#print", "Print menu");
  }

  function closeDetail() {
    stopFx(); fxFor = null;
    if (returnToMap) { returnToMap = false; history.back(); return; }
    mapZoom = null; mapView = null;
    hideOverlay();
    if (location.hash) history.pushState(null, "", location.pathname + location.search);
  }

  const currentId = () => location.hash.startsWith("#/") ? decodeURIComponent(location.hash.slice(2)) : null;
  function route() {
    $("#overlay").scrollTop = 0;
    if (!location.hash.startsWith("#/")) { stopFx(); fxFor = null; }
    if (location.hash === "#pick") { returnToMap = false; return renderPick(); }
    if (location.hash === "#stock") { returnToMap = false; return todayReady.then(renderStock); }
    if (location.hash.startsWith("#review")) { returnToMap = false; return todayReady.then(renderReview); }
    if (location.hash.startsWith("#party")) { returnToMap = false; return todayReady.then(renderParty); }
    if (location.hash.startsWith("#print")) { // "#print?set=party" starts on the party picks
      returnToMap = false;
      printSet = (location.hash.match(/[?&]set=(\w+)/) || [])[1] || "now";
      return todayReady.then(renderPrint);
    }
    const id = currentId();
    if (id) { state.servings = 1; renderDetail(id); }
    else { returnToMap = false; mapZoom = null; mapView = null; hideOverlay(); }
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

  function renderAll() { renderPicker(); renderFilters(); renderToday(); renderSort(); renderResults(); }

  // The light / dark button says what a press will do. (index.html picks the theme before the page draws.)
  const THEME_KEY = "cocktail.theme"; // "dark" or "light" once the visitor chose; none: follow the system
  function labelTheme() {
    const to = document.documentElement.dataset.theme === "dark" ? "Light mode" : "Dark mode";
    $("#themeBtn").setAttribute("aria-label", to);
    $("#themeBtn").title = to;
  }
  labelTheme();
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => setTimeout(labelTheme));

  /* ---------- events ---------- */
  // A recipe's photo, enlarged over everything; a click anywhere (or Esc) puts it away.
  function zoomPhoto(src, alt) {
    const z = $("#zoom"), img = z.querySelector("img");
    img.src = src; img.alt = alt;
    z.hidden = false;
  }
  const closeZoom = () => { $("#zoom").hidden = true; };
  document.addEventListener("click", e => {
    if (!$("#zoom").hidden) { closeZoom(); return; }
    const t = e.target.closest("button, a");
    if (!t) { if (e.target === $("#overlay")) closeDetail(); return; }
    const d = t.dataset;
    if (d.jump) { e.preventDefault(); jumpTo(d.jump); }
    else if (d.go) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(d.go, d.dir); }
    else if (d.ppick) {
      const id = d.ppick, i = party.picks.indexOf(id);
      i < 0 ? party.picks.push(id) : party.picks.splice(i, 1);
      party.picks.sort((a, b) => ORDER[a] - ORDER[b]);
      saveParty();
      t.classList.toggle("on", i < 0); t.setAttribute("aria-pressed", i < 0);
      $("#partySum").innerHTML = `${party.picks.length} selected<small>已选 ${party.picks.length} 杯</small>`;
      $("#partyNext").disabled = !party.picks.length;
      document.querySelectorAll(".p-steps [data-pstep]").forEach(b => { if (+b.dataset.pstep > 1) b.disabled = !party.picks.length; });
    }
    else if (d.pstep) { party.step = +d.pstep; saveParty(); renderParty(); $("#overlay").scrollTop = 0; }
    else if (d.pguests) { party.guests = Math.min(200, Math.max(1, party.guests + +d.pguests)); saveParty(); renderParty(); }
    else if (d.pserv) { party.per[d.pserv] = Math.min(500, Math.max(1, servingsOf(d.pserv) + +d.d)); saveParty(); renderParty(); }
    else if (d.phaveall) {
      const cats = SHOPS.find(x => x[0] === d.phaveall)[3];
      partyItems().filter(it => cats.includes(it.cat)).forEach(it => { party.have[it.key] = d.v === "1"; });
      saveParty(); renderParty();
    }
    else if (d.phave) {
      const it = partyItems().find(x => x.key === d.phave);
      if (it) { party.have[it.key] = !partyHave(it); saveParty(); renderParty(); }
    }
    else if (t.id === "partyReset") { Object.assign(party, PARTY_DEFAULT()); saveParty(); renderParty(); $("#overlay").scrollTop = 0; }
    else if (t.id === "partyCopy") shareOrCopy(t, { title: "Party shopping list", text: partyText() }, "Copied<small>已复制</small>");
    else if (t.id === "partyLink") shareOrCopy(t, { title: "Party shopping list", url: partyLink() }, "Link copied 已复制");
    else if (t.id === "barBtn") { state.barOpen = !state.barOpen; try { localStorage.setItem(BAR_KEY, state.barOpen ? "1" : "0"); } catch { /* storage blocked */ } applyBar(); spySoon(); }
    else if (d.ing) { state.have.has(d.ing) ? state.have.delete(d.ing) : state.have.add(d.ing); barChanged(); }
    else if (d.barlang) { state.barLang = d.barlang; try { localStorage.setItem(BAR_LANG_KEY, d.barlang); } catch { /* storage blocked */ } renderPicker(); }
    else if (d.stock) setStock(d.stock, +d.lv);
    else if (d.sjump) stockJump(d.sjump);
    else if (d.sall) setStock([...document.querySelectorAll(`.stock-group[data-cat="${d.sall}"] .stock-row:not([hidden]) [data-stock][data-lv="2"]`)].map(b => b.dataset.stock), +d.lv);
    else if (d.all) { state.draft = new Map(+d.all ? ingredients.map(i => [i.id, +d.all]) : []); saveDraft(); renderStock(); }
    else if (t.id === "stockReset") { state.draft = publishedMap(); try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage blocked */ } renderStock(); }
    else if (t.id === "sendStock") sendStock(t);
    else if (t.id === "reviewEdit") { state.draft = new Map(parseReview().st); saveDraft(); location.hash = "stock"; }
    else if (d.todayonly) {
      state.todayOnly = !state.todayOnly;
      try { localStorage.setItem(TODAY_ONLY_KEY, state.todayOnly ? "1" : "0"); } catch { /* storage blocked */ }
      renderToday(); renderResults();
    }
    else if (d.view) { state.view = d.view; try { localStorage.setItem(VIEW_KEY, d.view); } catch { /* storage blocked */ } renderSort(); renderResults(); }
    else if (d.sort) { state.sort = d.sort; try { localStorage.setItem(SORT_KEY, d.sort); } catch { /* storage blocked */ } renderSort(); renderResults(); }
    else if (d.base) { state.base = state.base === d.base ? null : d.base; renderFilters(); renderResults(); }
    else if (d.tag) { state.tags.has(d.tag) ? state.tags.delete(d.tag) : state.tags.add(d.tag); renderFilters(); renderResults(); }
    else if (d.flavor) {
      const v = state.flavor[d.flavor];
      if (!v) state.flavor[d.flavor] = "low"; else if (v === "low") state.flavor[d.flavor] = "high"; else delete state.flavor[d.flavor];
      renderFilters(); renderResults();
    }
    else if (d.serv) { state.servings = Math.min(24, Math.max(1, state.servings + +d.serv)); renderDetail(currentId()); }
    else if (d.unit) { state.unit = d.unit; try { localStorage.setItem(UNIT_KEY, d.unit); } catch { /* storage blocked */ } renderDetail(currentId()); }
    else if (d.lang) { state.lang = d.lang; localStorage.setItem(LANG_KEY, d.lang); renderDetail(currentId()); }
    else if (d.map) {
      e.preventDefault();
      if (lastPointer === "touch" && e.detail !== 0 && armedDot !== d.map) { armedDot = d.map; showMapTip(t); return; }
      returnToMap = true; location.hash = "/" + d.map;
    }
    else if (d.zoom) { e.preventDefault(); mapZoom = d.zoom; mapView = null; drawMap(); }
    else if (d.mzoom) mapZoomBy(d.mzoom === "in" ? 1.6 : 1 / 1.6);
    else if (d.mapshow) { mapShow = d.mapshow; try { localStorage.setItem(MAP_SHOW_KEY, mapShow); } catch { /* storage blocked */ } drawMap(); }
    else if (d.maplang) { state.mapLang = d.maplang; try { localStorage.setItem(MAP_LANG_KEY, d.maplang); } catch { /* storage blocked */ } drawMap(); }
    else if (t.id === "mapAll") { mapZoom = null; mapView = null; drawMap(); }
    else if (t.id === "mapMarks") { mapMarks = !mapMarks; try { localStorage.setItem(MARKS_KEY, mapMarks ? "1" : "0"); } catch { /* storage blocked */ } drawMap(); }
    else if (d.photo) zoomPhoto(d.photo, t.querySelector("img").alt);
    else if (d.printset) { printSet = d.printset; renderPrint(); }
    else if (t.id === "printGo") window.print();
    else if (t.id === "themeBtn") {
      // the other one; picking what the system already uses goes back to following the system
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      try { next === system ? localStorage.removeItem(THEME_KEY) : localStorage.setItem(THEME_KEY, next); } catch { /* storage blocked */ }
      if (next !== system) document.documentElement.dataset.theme = next; // shows even when storage is blocked
      window.applyTheme?.();
      labelTheme();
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
  // the party page's own search: hide the drinks that don't match, without redrawing (keeps the ticks and focus)
  document.addEventListener("input", e => {
    if (e.target.id === "stockSearch") { stockQ = e.target.value.trim(); filterStock(); stockSpy(); return; } // the stock page's search, the same way
    if (e.target.id !== "partySearch") return;
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll(".p-pick li").forEach(li => { li.hidden = !!q && !li.dataset.ptext.includes(q); });
    document.querySelectorAll(".p-grp").forEach(g => { g.hidden = !g.querySelector("li:not([hidden])"); });
  });
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (location.hash === "#pick") drawMap(); }, 120); });
  document.fonts?.ready.then(() => { if (location.hash === "#pick") drawMap(); });
  // Tab stays inside the open overlay
  document.addEventListener("keydown", e => {
    if (e.key !== "Tab" || $("#overlay").hidden) return;
    const box = $("#detail"), a = document.activeElement;
    const f = [...box.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter(el => el.getClientRects().length);
    if (!f.length) return e.preventDefault();
    const first = f[0], last = f[f.length - 1];
    if (a === box || !box.contains(a)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey ? a === first : a === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  });
  // ← → on an open recipe: the drink before / after it on the menu
  document.addEventListener("keydown", e => {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.metaKey || e.ctrlKey || e.altKey || $("#overlay").hidden || !currentId() || !$("#zoom").hidden) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    const [prev, next] = neighbours(currentId()), to = e.key === "ArrowLeft" ? prev : next;
    if (to) { e.preventDefault(); go(to, e.key === "ArrowLeft" ? "prev" : "next"); }
  });
  // …and on a touch screen, a sideways swipe across the recipe. The page follows the finger: past about a quarter
  // of the screen (or with a quick flick) letting go moves on to the next / previous drink, otherwise it springs back.
  // With no drink that way, the page resists and springs back. A touch that starts at the very left edge is left
  // to the browser (its own Back gesture); the right edge only keeps a sliver, because a swipe to the left usually
  // starts there. Anything mostly up-and-down is a scroll (style.css: touch-action).
  // How easily it goes: SWIPE_SLANT is how far from level a drag may be and still count as sideways (1.2 ≈ 40°),
  // swipeFar how far to drag before letting go moves on, SWIPE_FLICK the speed (px per ms) that counts as a flick.
  const SWIPE_SLANT = 1.2, SWIPE_FLICK = 0.35;
  const swipeFar = w => Math.min(76, w * 0.2);
  let swipe = null, swipeBusy = false;
  const swipeBox = $("#detail");
  const swipeClear = () => { swipeBox.style.transition = swipeBox.style.transform = swipeBox.style.opacity = ""; };
  swipeBox.addEventListener("touchstart", e => {
    const t = e.touches[0];
    swipe = !swipeBusy && e.touches.length === 1 && currentId() && $("#zoom").hidden && t.clientX > 24 && t.clientX < innerWidth - 8
      ? { x: t.clientX, y: t.clientY, axis: null, dx: 0, trail: [], nb: neighbours(currentId()) } : null;
  }, { passive: true });
  swipeBox.addEventListener("touchmove", e => {
    if (!swipe) return;
    if (e.touches.length > 1) { if (swipe.axis === "x") swipeClear(); swipe = null; return; } // a second finger: a pinch, not a swipe
    const t = e.touches[0], dy = t.clientY - swipe.y;
    let dx = t.clientX - swipe.x;
    if (!swipe.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      swipe.axis = SWIPE_SLANT * Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (swipe.axis === "x") { swipe.x = t.clientX; dx = 0; swipeBox.style.transition = "none"; } // start here, so the page doesn't jump
    }
    if (swipe.axis !== "x") return;
    swipe.dx = (dx > 0 ? swipe.nb[0] : swipe.nb[1]) ? dx : dx * 0.25;
    // where the finger was over the last tenth of a second, for the flick's speed (one slow last move doesn't cancel it)
    const now = performance.now();
    swipe.trail.push({ x: t.clientX, at: now });
    while (swipe.trail.length > 2 && now - swipe.trail[0].at > 100) swipe.trail.shift();
    swipeBox.style.transform = `translateX(${swipe.dx.toFixed(1)}px)`;
    swipeBox.style.opacity = Math.max(0.35, 1 - Math.abs(swipe.dx) / swipeBox.clientWidth).toFixed(2);
  }, { passive: true });
  const swipeEnd = e => {
    const s = swipe;
    swipe = null;
    if (!s || s.axis !== "x") return;
    const w = swipeBox.clientWidth, to = s.dx > 0 ? s.nb[0] : s.nb[1], dir = s.dx > 0 ? "prev" : "next";
    const a = s.trail[0], b = s.trail[s.trail.length - 1], v = a && b !== a ? (b.x - a.x) / Math.max(1, b.at - a.at) : 0;
    const flick = Math.abs(s.dx) > 24 && Math.abs(v) > SWIPE_FLICK && Math.sign(v) === Math.sign(s.dx);
    const still = reduceMotion.matches;
    if (e.type === "touchend" && to && (Math.abs(s.dx) > swipeFar(w) || flick)) {
      // off to the side, then the other drink comes in from the opposite side
      swipeBusy = true;
      swipeBox.style.transition = still ? "none" : "transform .16s ease-in, opacity .16s ease-in";
      swipeBox.style.transform = `translateX(${s.dx > 0 ? w : -w}px)`;
      swipeBox.style.opacity = "0";
      setTimeout(() => { swipeClear(); swipeBusy = false; if (currentId()) go(to, dir, true); }, still ? 0 : 160);
    } else {
      swipeBox.style.transition = still ? "none" : "transform .22s cubic-bezier(.2, .7, .2, 1), opacity .22s ease-out";
      swipeBox.style.transform = swipeBox.style.opacity = "";
      setTimeout(() => { if (!swipe && !swipeBusy) swipeBox.style.transition = ""; }, 240);
    }
  };
  swipeBox.addEventListener("touchend", swipeEnd, { passive: true });
  swipeBox.addEventListener("touchcancel", swipeEnd, { passive: true });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !$("#zoom").hidden) { closeZoom(); return; }
    if (e.key !== "Escape" || $("#overlay").hidden) return;
    if (location.hash === "#pick" && (mapZoom || mapView)) { mapZoom = null; mapView = null; drawMap(); } else closeDetail();
  });
  // Hidden way to the stock page: five quick taps on the footer line. There is no visible link.
  // The listener sits on the footer itself so iOS Safari delivers taps on plain text.
  let footTaps = 0, footLast = 0;
  $("#foot").addEventListener("click", e => {
    if (e.target.closest("a")) return; // the Print menu link is not a tap on the line
    const now = Date.now();
    footTaps = now - footLast < 700 ? footTaps + 1 : 1;
    footLast = now;
    if (footTaps >= 5) { footTaps = 0; location.hash = "#stock"; }
  });
  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", route);

  // today.json is fetched fresh each visit (GitHub Pages would otherwise serve a copy up to 10 minutes old).
  // Until it arrives, or if there is none, the page is the plain menu.
  const todayReady = fetch("today.json?t=" + Date.now(), { cache: "no-store" })
    .then(res => res.ok ? res.json() : null).catch(() => null)
    .then(json => {
      if (!json || typeof json !== "object" || !json.updated) return; // the repo's starting file is just {"on": false}
      state.published = { on: json.on === true, updated: json.updated || null, have: json.have || [], low: json.low || [] };
      if (!state.published.on) return;
      const st = stockMap(state.published);
      state.today = { updated: state.published.updated, status: Object.fromEntries(recipes.map(r => [r.id, stockStatus(r, st)])) };
    });

  // The menu waits a moment for today.json (so it doesn't show the plain menu and then change), then fades in once.
  const results = $("#results");
  results.classList.add("wait");
  const reveal = () => {
    if (!results.classList.contains("wait")) return;
    results.classList.replace("wait", "intro");
    setTimeout(() => results.classList.remove("intro"), 1200);
  };
  setTimeout(reveal, 500);
  applyBar();
  renderAll();
  route();
  todayReady.then(() => {
    if (state.today) {
      renderAll();
      if (currentId()) renderDetail(currentId()); else if (location.hash === "#pick") drawMap();
    }
    reveal();
  });
})();

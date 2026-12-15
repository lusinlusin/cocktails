// Turns a stock issue into today.json. Run by .github/workflows/today-stock.yml with the issue body in
// BODY and its creation time in OPENED. The site's review page writes the issue: a JSON block after the
// "cocktail-stock" marker, either {"on": true, "have": [...], "low": [...]} or {"on": false}.
// Anything wrong stops the run and leaves the reason in $RUNNER_TEMP/stock-error.txt for the issue comment.
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = process.env.STOCK_ROOT || path.join(__dirname, "..", "..");

function fail(msg) {
  console.error(msg);
  if (process.env.RUNNER_TEMP) fs.writeFileSync(path.join(process.env.RUNNER_TEMP, "stock-error.txt"), msg);
  process.exit(1);
}

// The ingredient ids the site knows, read from data.js.
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "data.js"), "utf8"), ctx);
const known = new Set(ctx.window.BAR.ingredients.map(i => i.id));

const m = (process.env.BODY || "").match(/cocktail-stock[\s\S]*?```json\s*([\s\S]*?)```/);
if (!m) fail("there's no stock block in the issue. Publish from the site's review page.");
let data;
try { data = JSON.parse(m[1]); } catch { fail("the stock block isn't valid JSON."); }
if (!data || typeof data !== "object" || typeof data.on !== "boolean") fail('the stock block needs "on": true or false.');

const file = path.join(root, "today.json");
let prev = {};
try { prev = JSON.parse(fs.readFileSync(file, "utf8")); } catch { /* first publish */ }

// A list of ingredient ids. Ids data.js no longer has are dropped (an old link can carry them).
function list(key) {
  const v = data[key];
  if (v === undefined) return null;
  if (!Array.isArray(v) || !v.every(id => typeof id === "string")) fail(`"${key}" must be a list of ingredient ids.`);
  const unknown = v.filter(id => !known.has(id));
  if (unknown.length) console.log(`Ignoring ids not in data.js: ${unknown.join(", ")}`);
  return [...new Set(v.filter(id => known.has(id)))].sort();
}
let have = list("have"), low = list("low");
if (data.on && (!have || !low)) fail('turning the menu on needs "have" and "low" lists.');
// Turning the menu off keeps the last stock, so the next update starts from it.
have = have || prev.have || [];
low = (low || prev.low || []).filter(id => !have.includes(id));

const out = { on: data.on, updated: process.env.OPENED || new Date().toISOString(), have, low };
fs.writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
console.log(`today.json: menu ${out.on ? "on" : "off"}, ${have.length} have, ${low.length} low.`);

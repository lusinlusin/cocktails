# Cocktails

A static cocktail menu for GitHub Pages: recipe cards with a taste wheel (sweet, sour, bitter, strong, refreshing), a detail view (oz/ml, servings scaling, and an EN / 中文 switch for the method that each browser remembers), tag and taste filters, and a "What's in your bar?" picker that sorts drinks into Ready to make, One ingredient away and Further away. It also suggests which bottle would unlock the most new drinks.

"Help me pick" opens a four-quadrant taste map (`#pick`): bitter ↔ sweet across (sweet − bitter), easy-drinking ↔ strong up and down (strong − refreshing). Positions are rough on purpose: no ticks, a small fixed nudge per drink, and dots pushed apart so none overlap. The axes and quadrant names are `AXES` and `QUADS` in `app.js`. When not every name fits, drinks you can make are named first, then the ones farthest from the middle; click a quadrant's name to zoom into it and see all its names (`← All` or Esc zooms back out). Click a dot to open the recipe; closing it returns to the map, still zoomed. On a touch screen the first tap names the dot and the second opens it.

## Files
- `index.html`, `style.css`, `app.js`: the site
- `data.js`: all ingredients and recipes. This is the only file you need to edit to add drinks.
- `today.json`: today's bar stock, written by the publish workflow (see Today's menu)
- `stamp.sh`: run it before committing a change to `style.css`, `data.js` or `app.js`. It puts a version made from their contents into `index.html` (`app.js?v=…`), so a browser that has the old files cached still picks up the new ones.

## Adding a drink
Add an object to `recipes` in `data.js` (see the schema comment at the top of that file). Each ingredient must refer to an `id` in `ingredients`. If it's a new ingredient, add it there first.

Cards and the recipe page draw the glass as a line icon for Coupe, Rocks, Highball, Martini, Flute and Wine ("Coupe or rocks" shows both). Any other glass name is shown as text; to give it an icon, add it to `GLASS_ICONS` in `app.js`.

## My Bar and sharing
Each visitor's picker selection is saved in their own browser (`localStorage`), so it's still there next visit. It isn't shared with anyone and doesn't sync between devices or browsers.

**Copy link** gives a URL with the selection in it (`?have=gin,lime,...`). Opening that link shows that bar without overwriting the visitor's own saved bar. A note in the picker says so, with a **Back to my bar** button. If the visitor changes a selection while viewing the link, the shared bar becomes their saved bar.

## Today's menu (bar stock)
Off by default: with `today.json` at `{"on": false}` the site is the plain menu. It only changes when the owner publishes a stock.

1. **Stock page** `…/cocktails/#stock` (no visible link: tap the footer line "Drink responsibly · 1 oz ≈ 30 ml" five times quickly; send the address to whoever keeps the bar). Each ingredient is Have, Low or Out; "All in" / "All out" set everything at once. Edits are kept on that device until a newer stock is published. **Send to owner** opens the phone's share sheet (or copies the link) with a `#review?have=…&low=…` link. Nothing is sent to a server.
2. **Review page** `#review?…` shows what changed since the published stock (ingredients now out, running low or back in; drinks now on or off) and every drink's status with this stock. **Edit** goes back to the stock page with it.
3. **Publish on GitHub** opens a new issue in `lusinlusin/cocktails` with the stock filled in. When the repo owner submits it, `.github/workflows/today-stock.yml` runs `.github/scripts/publish-stock.js`, which writes `today.json`, pushes it and closes the issue; the site updates a minute or two later. Issues from anyone else are ignored, and an issue the script can't read gets a comment saying why.

While the menu is on, a strip above the menu says what's on and when it was updated. Drinks that can't be made today are hidden ("Show all" brings them back, faded); drinks that need something running low say "Limited today". A drink is as available as its scarcest required ingredient (garnishes don't count), with the same rules as My Bar (bourbon counts as whiskey, sugar as simple syrup). The stock page's "Turn off today's menu" publishes `{"on": false}`: the site goes back to the plain menu and keeps the last stock for next time.

Ingredients missing from `today.json` count as out, so a newly added ingredient is out until the next stock update.

The workflow pushes to `main`, so pull before pushing other changes: `git pull --rebase`.

## Publish
Push to GitHub → Settings → Pages → Deploy from branch → `main` / root. For each update: `git pull --rebase`, `./stamp.sh`, commit, push; Pages rebuilds in about a minute.

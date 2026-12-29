# Tokens per $5

The tracker compares 48 subscription plans from 20 providers for DeepSeek V4.1 Flash 1214. The header names the model and gives the latest check date. Each plan has its own date and source in [data.json](data.json).

## Reading the chart

The stack of blue chips in the navy header echoes the site mark. The chart gives each provider’s color the same white background. The monthly price column lets you compare the cost of a subscription with its token allowance.

The chart starts with the highest worst-case estimate. A solid bar reaches the worst case, then stripes in a lighter tint of the same color extend to the best case. Both values appear as text. Plans with equal estimates have a single solid bar. Mistral Vibe Free, Max and Team have no comparable estimate. They show N/A, take no rank and have zero-width bars. The single listed Openscale Unlimited plan is the exception: it has no finite allowance, so it ranks first with a full-width bar and ∞ worst/best values (its four tiers are described on the provider page).

The default unit is $5. Selecting $10 doubles estimates before rounding in the chart, tooltips and table, and remembers the choice for the current tab in `sessionStorage`. The methodology uses the same formatter, including for DeepRelay’s approximate ceilings and the range we replaced for Synthetic Go. The bar widths and sort order stay the same. Plan prices and usage limits stay in their original units. The CSV always exports the original per-$5 fields, including zeros for the three plans without estimates.

## Provider colors and logos

The provider map in [shared.js](shared.js) pairs each data key with a logo slug and the `chartColorHex` value from the color research. Nine chart colors match the brand colors. RouterPlus uses a darker blue to distinguish it from Ozore. Mistral Vibe uses the deep red stop (`#C4001D`) from Mistral’s gradient to distinguish it from OpenKodo’s orange. OpenCode and Ollama use different grays to separate them from Vercel. Token Harbor, DeepRelay and OpenDesign use darker versions for contrast on white.

The fills for 100millionseek and OpenKodo measure 2.54:1 and 2.85:1 against white. A one-pixel inner edge darkens each provider color with 24% black. Those two edges measure 4.20:1 and 4.66:1 on white, and 3.72:1 and 4.12:1 on the mobile track (`#edf1f7`). The text uses dark ink regardless of provider.

The chart and table display the 20 provider icons at 24–30px beside each plan name. Fifteen are copies of the supplied 512px PNGs. The [Mistral tile](logos/mistralvibe.png) uses just the pixel emblem from [Mistral’s wordmark](https://mistral.ai/images/logos/logo-mistral.svg). A square crop of the original SVG (`viewBox="0 -26 234 234"`) keeps the emblem’s colors and proportions legible at small sizes. The UnoRouter, Openscale, xKiro, and OMP Pass tiles are generated initials tiles in their chart colors.

The [white whale](logos/deepseek-whale-white.png) beside the model name is a recolor derived from the transparency of [DeepSeek’s favicon](https://www.deepseek.com/favicon.ico). DeepSeek supplies the blue original. The footer credits the model with a link to DeepSeek. The stacked chips in the navigation and browser tab identify the tracker.

The logos have empty alt text because the names appear alongside them. If a provider icon fails to load, initials appear on a darkened provider tile. A new provider without a map entry gets a slate tile.

## Provider directory and plan details

A closed “Browse 20 providers” disclosure sits above the chart controls. Opening it shows an alphabetical grid of providers (four columns on desktop, two on tablets, one on narrow phones). Each entry links to `/<slug>/`, and multi-plan providers include a separate button that expands their tiers and monthly prices in place, one group at a time.

Each chart row links directly to its tier fragment on the provider page (for example `/opendesign/#go-plus`). OpenDesign Go Ultra ($200) and ($300) carry an outlined amber “Provisional” label in both the chart and the table. Hovering or focusing a chart row highlights the matching table row when the table is open, and vice versa.

The “Plan details” table starts closed below the chart while keeping its search box and match count visible. Opening the summary, typing a query, or following `#plans` reveals the table; clearing a search leaves it open. Legacy `#plan-N` links still open the table, clear a conflicting filter if needed, and expand that row. Table sorting stays independent of the chart. Search checks the full model list and expands notes when the match is in a collapsed field.

A “How we calculate this” link sits beside the chart hint and mobile key. It opens `#methodology` in place, moves focus to the summary, and pairs with a “Back to rankings” link inside.

Long model lists would more than double the height of many chart rows. Readers can turn on Show models in the chart. The table always shows the summary. Both put DeepSeek V4.1 Flash 1214 first when listed, followed by up to two other models and a +N more count. The CSV preserves every model in its original order.

The opening question states the full-use assumption. The methodology explains the calculation in dollars and gives the reason for each disputed or revised estimate. The chart’s mix percentages remain unpublished.

Plan detail text is trimmed in `data.json` to decision-relevant facts (usage limits ≤160 chars, notes ≤180, yearly discount ≤35). On provider pages the notes render as a highlighted point list — the catch first, then highlights such as a reduced context window or req/concurrency caps, split on `;` — and the “Limits and speed” disclosure shows usage limits, speed and yearly discount with no duplicated notes. Speed renders three labelled lines, `Official`, `Live`, and `Reported`, each ≤80 chars (numbers only, each tagged marketing/user report/live status where applicable), and is omitted entirely when none exists. OpenDesign’s higher tiers inherit the Go tier’s user-reported speed. The CSV exports `tpsOfficial`, `tpsLive`, and `tpsReported` instead of the former single `tps` column. Full audit text remains in `research/`; the provisional flags for the two lower OpenDesign Ultra tiers remain in their notes.

## Responsive layout and access

At 800px and below, each bar spans the row beneath the plan and monthly price. The two estimates carry their own labels. Chart text stays at least 14px at default zoom. At 1120px and below, the table groups labeled fields by plan. At 680px and below, those fields stack in one column.

Keyboard users can skip to the table, change units with the arrow keys and open a plan with Enter. Focus outlines remain visible against the header and chart. The Download CSV border measures 3.87:1 against the lightest header color (`#143474`). The search count is a live status message. The desktop chart keeps the scale and legend in view while scrolling.

## Local checks

Run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the local page](http://127.0.0.1:8000/). The browser loads the data and icons from the same directory tree. The site uses system fonts and inline SVG. It needs no build step or external libraries.

At 320px, 390px and 1440px, switch between units and compare the leading estimate of 7.5B with 15B. Check an unequal range and an N/A row in both views. Search for a model beyond the first three, then export the CSV while filtered. It should contain all 48 plans.

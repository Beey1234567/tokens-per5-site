# Tokens per $5

The tracker compares 48 subscriptions from 20 providers for DeepSeek V4.1 Flash 1214. The home page starts with the model, the full-use assumption and the most recent check date. Each plan has its own date and source in [data.json](data.json).

## Layout and visual identity

The stacked blue chips identify the tracker in the navigation and browser tab. A pale blue band separates navigation from the rankings. The [local whale](logos/deepseek-whale-white.png) masks a blue gradient and a fine dot pattern. The curves beneath it use inline SVG. On phones the model name breaks across two lines so the whale still fits beside it.

The chart and provider tiers use white backgrounds, dark text and tabular figures. Blue identifies controls and links. Amber draws attention to the first catch in each plan. Typography uses system fonts throughout. The page loads its data, scripts and images from the same directory tree. Internal links are relative so the site works at the domain root or under a project path.

## Reading the chart

The note below the controls explains the token mix. Estimates assume 97% cached input, 2% fresh input and 1% output. These percentages refer to all tokens. Individual cache reports stay in the plan notes. Where rates vary by time of day, peak pricing gives the worst case and off-peak pricing gives the best case.

Plans start in descending order by worst-case estimate. A solid bar reaches the worst case. Stripes extend it to the best case. Both values appear as text. When the estimates agree, the bar is solid. The desktop scale and legend stay in view while scrolling.

Openscale Unlimited ranks first by token allowance. It has a full bar and two ∞ values. Its provider page explains the four tiers. Mistral Vibe Free, Max and Team have no comparable estimate. They show N/A, have no rank and draw no bar.

The $10 option doubles estimates before rounding in the chart, tooltips, table, methodology and provider pages. The scale doubles with the values, so bar widths and sort order stay the same. Prices, limits and original notes keep their published units. The current tab remembers the selection in `sessionStorage`.

## Provider colors and logos

The provider map in [shared.js](shared.js) pairs each provider with its logo slug and researched `chartColorHex`. RouterPlus uses a darker blue to separate it from Ozore. Mistral Vibe uses the deep red stop from Mistral’s gradient to distinguish it from OpenKodo’s orange. OpenCode and Ollama use different grays to separate them from Vercel. Token Harbor, DeepRelay and OpenDesign use darker versions for contrast on white. Each bar has a one-pixel inner edge made by mixing the provider color with 24% black.

The chart and table show 24–30px icons beside each plan. Fifteen come from the supplied 512px PNGs. The [Mistral tile](logos/mistralvibe.png) uses the pixel emblem from its wordmark. UnoRouter, Openscale, xKiro and OMP Pass use their official icons rasterized to 512px. Logos have empty alt text because the names appear alongside them. If an icon fails to load, the provider’s initials take its place.

## Opening a plan

The Details button opens the plan under its chart row. The plan name and bar link to the corresponding tier, such as `opendesign/#go-plus`. Open chart panels survive a change of unit or sort order. Hovering or focusing a chart row highlights the matching table row and vice versa.

The chart, search table and provider tiers use the same detail renderer. It splits the original notes into points and highlights the first one. Context limits and data retention terms appear where the provider notes state them. Speed has separate Official, Live and Reported lines when available. The rest of the panel shows usage limits, monthly price and yearly discount.

In the chart and table, Official plan sits beside Last checked in the expanded panel. The same link sits beside Full plan details on each provider tier. It opens the tier’s `source` in a new tab. Some providers share a pricing page across tiers.

Host location appears beside the price and discount in expanded details when the provider has an entry in `providerLocations` in [shared.js](shared.js). The map uses exact provider names as keys. Each value can include `operator` (city and country or country alone), `code` (two-letter uppercase country code for the decorative flag) and `hosting` (separately labeled regions). Omit unknown fields. The operator’s country stays visible as text.

Provider pages keep the catch visible while the facts are closed. Full plan details reveals the remaining fields beneath it. The date stays under the tier name. Up to two tiers can stay open for comparison. A single tier opens by default. Following a tier link opens it and focuses its heading.

The provider directory above the chart opens an alphabetical grid. Each provider name is a link. A separate arrow expands tiers and monthly prices for one provider at a time.

## Search, methodology and export

The headers identify DeepSeek V4.1 Flash 1214. Full model lists remain searchable and available in the CSV.

The Plan details table starts closed with search and its match count visible. Typing a query, following `#plans` or pressing the heading opens it. Matches in usage limits, speed or notes automatically expand the relevant rows. Model matches return the plan without displaying the list. Clearing search leaves the table open. Legacy `#plan-N` links clear a conflicting filter, open that row and focus its button. Table sorting is independent of chart sorting.

How we calculate this opens the methodology and focuses its summary. The text explains full use, disputed estimates and the two provisional OpenDesign Ultra tiers. The return link leads back to the rankings.

Download CSV sits beside the export note in the footer on every page. It always includes all 48 plans, original model lists and per-$5 estimates. Unavailable estimates export as zero and uncapped estimates as Unlimited. Speed columns are `tpsOfficial`, `tpsLive` and `tpsReported`.

## Responsive layout and access

At 920px and below, each bar spans the row beneath the plan name and price. Both estimates have their own labels, and Details stays beside them. Chart text stays at least 14px at default zoom. At 1120px and below, the table groups labeled fields by plan. At 740px and below those fields stack.

At 800px and below, Menu opens a vertical list of links that floats over the page just below the header. Escape returns focus to Menu. Selecting a link, clicking outside or moving focus away closes the list.

Use the arrow keys to switch units. Enter follows a plan link. Enter or Space toggles details. Escape closes the panel from its button or a link inside it and returns focus to the button. Reduced motion disables transitions and chart reordering animations.

## Local checks

Run `python3 -m http.server 8000 --bind 127.0.0.1` and open [the local page](http://127.0.0.1:8000/). No build step or third-party library is needed.

At 320px, 390px and 1440px, switch units and compare 100millionseek Scale at 7.5B and 15B. Check an unequal range, an unlimited plan and an N/A row. Open Details, try Escape and follow the tier link. Search for a model found only in the CSV and export while filtered. The file should still contain all plans.

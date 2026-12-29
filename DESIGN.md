# Tokens per $5

The tracker compares 35 researched subscription plans for DeepSeek V4.1 Flash 1214. [data.json](data.json) provides each plan’s source, `lastChecked` date and notes on estimates, disputes and provisional values.

## Page and hierarchy

The header shows plan and provider counts and the latest check date. **Methodology** explains the calculation and summarizes key caveats. The searchable table contains the full row notes. Selecting a chart row jumps to its details and clears the search if it hid that plan.

The chart and table show DeepSeek V4.1 Flash 1214 first when listed, up to two other models, and a `+N more` count. Search covers the full model lists, and the CSV exports them in their original order.

## Visual system and chart

Warm gray surrounds white surfaces. Dark text, orange bars and a small inline coin illustration keep the ranking prominent. Inter and JetBrains Mono fall back to local system fonts. There are no external font, image or library requests.

Estimates use the same token mix ruler per $5 at full cap. The chart does not publish the mix percentages. Annual discounts are excluded. Plans default to worst-case order. Solid orange shows the worst case, and the light striped extension ends at the best case. Chart sorting and table sorting are independent.

Mistral Vibe Free, Max and Team display N/A in the chart and table. They have zero-width bars and no rank. The CSV preserves the source data’s zero sentinels for these tiers.

## Responsive layout and accessibility

At 760px and below, the plan and both numbers sit above a full-width bar, with labels at least 14px at default zoom. At 1120px and below, table rows become labeled groups with separate sort controls. A single column replaces paired fields on phones.

Native controls, a skip link, visible focus, row and column headers, announced search counts and explicit screen-reader labels support keyboard and assistive technology use. The stripe pattern and numbers distinguish the estimates without relying on color.

## Local preview and checks

Serve this folder with a static HTTP server, for example `python3 -m http.server 8000 --bind 127.0.0.1`, and open [the local page](http://127.0.0.1:8000/). The browser fetches the JSON at runtime. No build is required.


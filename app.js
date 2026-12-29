"use strict";

const $ = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
});
const date = iso => dateFormat.format(new Date(iso));
const price = n => "$" + n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

function tokens(n) {
  const [divisor, suffix] = n >= 1e9 ? [1e9, "B"] : n >= 1e6 ? [1e6, "M"] : n >= 1e3 ? [1e3, "K"] : [1, ""];
  return Number((n / divisor).toPrecision(3)) + suffix;
}

const tokenEstimate = n => n === 0 ? "N/A" : tokens(n);

function modelSummary(models) {
  const target = "DeepSeek V4.1 Flash 1214";
  let featured = models.indexOf(target);
  if (featured === -1) {
    featured = models.findIndex(model => model.startsWith(target + " (") || model === "deepseek-v4.1-flash:1214");
  }
  const ordered = featured === -1 ? models : [models[featured], ...models.filter((_, i) => i !== featured)];
  const names = ordered.slice(0, 3);
  if (ordered.length > names.length) names.push("+" + (ordered.length - names.length) + " more");
  return names.join(", ");
}

function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function planLabel(plan) {
  const label = element("span", "plan-label");
  const mark = element("span", "mark", plan.provider[0]);
  mark.setAttribute("aria-hidden", "true");
  label.append(mark, element("span", "", plan.name));
  return label;
}

let plans = [];
const tableSort = { key: "tokensPer5Worst", descending: true };

function sortValue(plan, key) {
  const value = plan[key];
  if (key.startsWith("tokens") && value === 0) return "";
  if (key === "weeklyCap") {
    const match = value.match(/^([\d.]+)\s*([KMB])?\s*tokens$/i);
    if (match) return Number(match[1]) * ({ K: 1e3, M: 1e6, B: 1e9 }[match[2]?.toUpperCase()] || 1);
  }
  if (key === "tps" && value !== "" && Number.isFinite(Number(value))) return Number(value);
  if (key === "yearlyDiscount" && value === "None") return "0%";
  return value;
}

function sorted(items, key, descending) {
  return [...items].sort((a, b) => {
    const x = sortValue(a, key), y = sortValue(b, key);
    if (x === "" || y === "") {
      return Number(x === "") - Number(y === "") || collator.compare(a.name, b.name);
    }
    if (typeof x !== typeof y) return typeof x === "number" ? -1 : 1;
    const order = typeof x === "number" ? x - y : collator.compare(x, y);
    return (descending ? -order : order) || collator.compare(a.name, b.name);
  });
}

function drawChart() {
  const key = $("ranking").value;
  const ranked = sorted(plans, key, key.startsWith("tokens"));
  // Four equal intervals, rounded up to a readable tick step at any scale.
  const step = Math.max(...plans.map(p => p.tokensPer5Best)) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(step || 1));
  const tick = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * magnitude >= step);
  const max = 4 * tick * magnitude;
  $("axis").replaceChildren(...[0, 1, 2, 3, 4].map(i => element("span", "", tokens(max * i / 4))));
  $("bars").replaceChildren();
  let rank = 0;
  for (const plan of ranked) {
    const item = element("li");
    const link = element("a", "chart-grid");
    const id = "plan-" + plans.indexOf(plan);
    link.href = "#" + id;
    const hasEstimate = plan.tokensPer5Best > 0;
    link.title = hasEstimate
      ? `Worst case ${plan.tokensPer5Worst.toLocaleString("en-US")}, best case ${plan.tokensPer5Best.toLocaleString("en-US")} tokens per $5. View details.`
      : "Tokens per $5 unavailable. View details.";
    link.addEventListener("click", () => {
      if (!$(id)) {
        $("search").value = "";
        drawTable();
      }
    });
    const label = planLabel(plan);
    label.lastElementChild.append(element("span", "chart-models", modelSummary(plan.models)));
    const position = element("span", "rank", hasEstimate ? String(++rank).padStart(2, "0") : "—");
    if (!hasEstimate) position.setAttribute("aria-hidden", "true");
    label.prepend(position);
    const track = element("span", "track");
    const range = element("span", "range extension");
    const solid = element("span", "solid");
    range.style.width = (plan.tokensPer5Best / max * 100) + "%";
    solid.style.width = (plan.tokensPer5Worst / (plan.tokensPer5Best || 1) * 100) + "%";
    range.append(solid);
    track.append(range);
    const worst = element("span", "worst", tokenEstimate(plan.tokensPer5Worst));
    const best = element("span", "best", tokenEstimate(plan.tokensPer5Best));
    worst.prepend(element("span", "sr", "Worst case "));
    best.prepend(element("span", "sr", "Best case "));
    link.append(label, track, worst, best);
    item.append(link);
    $("bars").append(item);
  }
}

const fields = [
  ["name", "Plan"],
  ["pricePerMonth", "Monthly", price],
  ["weeklyCap", "Weekly cap"],
  ["tps", "TPS"],
  ["models", "Models", modelSummary],
  ["yearlyDiscount", "Yearly discount"],
  ["notes", "Notes"],
  ["lastChecked", "Last checked", date],
  ["source", "Source"]
];

function changeSort(key) {
  tableSort.descending = tableSort.key === key ? !tableSort.descending : ["lastChecked", "tokensPer5Worst", "tokensPer5Best"].includes(key);
  tableSort.key = key;
  drawTable();
}

function initTable() {
  for (const [key, label] of fields) {
    const th = element("th", key);
    th.scope = "col";
    if (key === "source") {
      th.textContent = label;
    } else {
      const button = element("button", "", label);
      button.type = "button";
      button.addEventListener("click", () => changeSort(key));
      th.append(button);
      $("table-sort").add(new Option(label, key));
    }
    $("columns").append(th);
  }
  $("table-sort").add(new Option("Worst case", "tokensPer5Worst"));
  $("table-sort").add(new Option("Best case", "tokensPer5Best"));
  $("table-sort").addEventListener("change", event => changeSort(event.target.value));
  $("direction").addEventListener("click", () => changeSort(tableSort.key));
  $("search").addEventListener("input", drawTable);
  $("clear").addEventListener("click", () => {
    $("search").value = "";
    drawTable();
    $("search").focus();
  });
}

function drawTable() {
  const query = $("search").value.trim().toLowerCase();
  const visible = plans.filter(plan => [
    plan.provider, tokenEstimate(plan.tokensPer5Worst), tokenEstimate(plan.tokensPer5Best),
    ...fields.map(([key, , format]) => {
      if (key === "models") return plan.models.join(", ");
      return format ? format(plan[key]) : plan[key];
    })
  ].join(" ").toLowerCase().includes(query));
  const { key, descending } = tableSort;
  for (const th of $("columns").children) {
    if (th.className === key) th.setAttribute("aria-sort", descending ? "descending" : "ascending");
    else th.removeAttribute("aria-sort");
  }
  $("matches").textContent = `${visible.length} of ${plans.length} plans`;
  $("empty").hidden = visible.length > 0;
  $("table-sort").value = key;
  $("direction").textContent = descending ? "Descending ↓" : "Ascending ↑";
  $("rows").replaceChildren();
  for (const plan of sorted(visible, key, descending)) {
    const row = document.createElement("tr");
    row.id = "plan-" + plans.indexOf(plan);
    row.tabIndex = -1;
    for (const [key, label, format] of fields) {
      const cell = element(key === "name" ? "th" : "td", key);
      cell.dataset.label = label;
      if (key === "name") {
        cell.scope = "row";
        const estimate = plan.tokensPer5Best > 0
          ? `${tokenEstimate(plan.tokensPer5Worst)} – ${tokenEstimate(plan.tokensPer5Best)} per $5`
          : "N/A";
        cell.append(planLabel(plan), element("span", "values", estimate));
      } else if (key === "source" && /^https?:\/\//i.test(plan.source)) {
        const link = element("a", "source-link", "Source");
        link.href = plan.source;
        link.setAttribute("aria-label", "Source for " + plan.name);
        link.innerHTML += ' <svg class="icon" aria-hidden="true"><use href="#external"/></svg>';
        cell.append(link);
      } else {
        cell.textContent = (format ? format(plan[key]) : plan[key]) || "—";
      }
      row.append(cell);
    }
    $("rows").append(row);
  }
}

function downloadCSV() {
  const keys = Object.keys(plans[0]);
  const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
  const lines = [keys, ...plans.map(plan => keys.map(key => plan[key]))];
  const file = new Blob([lines.map(line => line.map(quote).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "tokens-per-5.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function init() {
  try {
    const response = await fetch("data.json");
    if (!response.ok) throw new Error(response.statusText);
    plans = await response.json();
    if (!plans.length) throw new Error("No plans");
    const providers = new Set(plans.map(p => p.provider));
    const latest = plans.map(p => p.lastChecked).sort().pop();
    $("meta").replaceChildren(
      element("span", "", plans.length + " plans"),
      element("span", "", providers.size + " providers"),
      element("span", "", "Last checked " + date(latest))
    );
    $("ranking").addEventListener("change", drawChart);
    initTable();
    drawChart();
    drawTable();
    $("download").disabled = false;
    $("download").addEventListener("click", downloadCSV);
    $("rankings").hidden = $("plans").hidden = false;
    if (location.hash) $(location.hash.slice(1))?.scrollIntoView();
  } catch (error) {
    console.error(error);
    $("meta").textContent = "Plans unavailable";
    $("error").hidden = false;
    $("error").textContent = location.protocol === "file:"
      ? "Open the site through a local static server so the browser can load data.json."
      : "Couldn’t load the plan data. Check data.json and reload the page.";
  }
}

init();

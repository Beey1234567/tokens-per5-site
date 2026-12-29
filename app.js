"use strict";

const $ = id => document.getElementById(id);
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
});
const date = iso => dateFormat.format(new Date(iso));
const price = n => "$" + n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

// chartColorHex from the provider research. Keep display choices out of the CSV.
const brands = new Map([
  ["100millionseek", ["100millionseek", "#10B981"]],
  ["RouterPlus", ["routerplus", "#2449B8"]],
  ["Token Harbor", ["tokenharbor", "#6B8A00"]],
  ["OpenKodo", ["openkodo", "#FF6A3D"]],
  ["OpenCode", ["opencode", "#626262"]],
  ["Vercel", ["vercel", "#000000"]],
  ["Command Code", ["commandcode", "#2E1B9C"]],
  ["Synthetic", ["synthetic", "#4338CA"]],
  ["DeepRelay", ["deeprelay", "#2E94C6"]],
  ["Experiential", ["experiential", "#168A49"]],
  ["Fireworks Nexus", ["fireworksnexus", "#7A155C"]],
  ["Ollama", ["ollama", "#8A8A8A"]],
  ["Ozore", ["ozore", "#6366F1"]],
  ["NanoGPT", ["nanogpt", "#015A9E"]],
  ["OpenDesign", ["opendesign", "#218C00"]],
  ["Mistral Vibe", ["mistralvibe", "#C4001D"]]
]);

function tokens(n) {
  const [divisor, suffix] = n >= 1e9 ? [1e9, "B"] : n >= 1e6 ? [1e6, "M"] : n >= 1e3 ? [1e3, "K"] : [1, ""];
  return Number((n / divisor).toFixed(suffix === "B" ? 3 : 2)) + suffix;
}

let multiplier = 1;
const tokenEstimate = n => n === 0 ? "N/A" : tokens(n * multiplier);

function updateUnit() {
  const amount = Number(document.querySelector('input[name="unit"]:checked').value);
  multiplier = amount / 5;
  const title = "Tokens per " + price(amount);
  document.title = title + " · DeepSeek V4.1 Flash 1214 plans";
  $("brand-title").textContent = $("chart-heading").textContent = title;
  for (const label of document.querySelectorAll(".unit-price")) label.textContent = price(amount);
  for (const field of document.querySelectorAll("[data-estimate]")) {
    const plan = plans.find(p => p.name === field.dataset.estimate);
    if (plan) field.textContent = tokenEstimate(plan.tokensPer5Worst);
  }
  for (const field of document.querySelectorAll("[data-per5]")) {
    field.textContent = tokenEstimate(Number(field.dataset.per5));
  }
  $("notes-unit").hidden = multiplier === 1;
  drawChart();
  drawTable();
}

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
  const [slug, color] = brands.get(plan.provider) || [];
  const mark = element("span", "mark");
  mark.setAttribute("aria-hidden", "true");
  function fallback() {
    mark.classList.add("initials");
    if (color) mark.style.setProperty("--provider", color);
    mark.textContent = plan.provider.split(/\s+/).map(word => word[0]).join("").slice(0, 2);
  }
  if (slug) {
    const logo = element("img");
    logo.alt = "";
    logo.addEventListener("error", fallback, { once: true });
    logo.src = "logos/" + slug + ".png";
    mark.append(logo);
  } else {
    fallback();
  }
  label.append(mark, element("span", "plan-name", plan.name));
  return label;
}

let plans = [];
const expandedPlans = new Set();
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
  $("axis").replaceChildren(...[0, 1, 2, 3, 4].map(i => element("span", "", tokens(max * multiplier * i / 4))));
  $("bars").setAttribute("aria-label", "Plans sorted by " + $("ranking").selectedOptions[0].text);
  $("bars").replaceChildren();
  let rank = 0;
  for (const plan of ranked) {
    const item = element("li");
    const link = element("a", "chart-grid");
    const id = "plan-" + plans.indexOf(plan);
    link.href = "#" + id;
    const brand = brands.get(plan.provider);
    if (brand) link.style.setProperty("--provider", brand[1]);
    const hasEstimate = plan.tokensPer5Best > 0;
    link.title = hasEstimate
      ? `Worst case ${(plan.tokensPer5Worst * multiplier).toLocaleString("en-US")}, best case ${(plan.tokensPer5Best * multiplier).toLocaleString("en-US")} tokens per ${price(5 * multiplier)}. View details.`
      : "No estimate available. View details.";
    link.addEventListener("click", () => revealPlan(id));
    const label = planLabel(plan);
    label.lastElementChild.append(element("span", "chart-models", modelSummary(plan.models)));
    const position = element("span", "rank", hasEstimate ? String(++rank).padStart(2, "0") : "—");
    if (!hasEstimate) position.setAttribute("aria-hidden", "true");
    const monthly = element("span", "monthly", price(plan.pricePerMonth));
    monthly.append(element("span", "unit", "/mo"));
    const track = element("span", "track");
    track.setAttribute("aria-hidden", "true");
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
    link.append(position, label, monthly, track, worst, best);
    item.append(link);
    $("bars").append(item);
  }
}

const fields = [
  ["name", "Plan"],
  ["pricePerMonth", "Monthly", price],
  ["tokensPer5Worst", "Worst case", tokenEstimate],
  ["tokensPer5Best", "Best case", tokenEstimate],
  ["models", "Models", modelSummary],
  ["yearlyDiscount", "Yearly discount"],
  ["lastChecked", "Last checked", date],
  ["source", "Source"]
];

const extraFields = [
  ["weeklyCap", "Usage limits"],
  ["tps", "Speed (TPS)"],
  ["notes", "Notes"]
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
  for (const [key, label] of extraFields) $("table-sort").add(new Option(label, key));
  $("table-sort").addEventListener("change", event => changeSort(event.target.value));
  $("direction").addEventListener("click", () => changeSort(tableSort.key));
  $("search").addEventListener("input", drawTable);
  $("clear").addEventListener("click", () => {
    $("search").value = "";
    drawTable();
    $("search").focus();
  });
}

function revealPlan(id) {
  if (!$(id)) {
    $("search").value = "";
    drawTable();
  }
  const button = $(id)?.querySelector(".expand");
  if (button?.getAttribute("aria-expanded") === "false") button.click();
}

function setExpanded(row, button, plan, expanded) {
  button.setAttribute("aria-expanded", String(expanded));
  if (!expanded) {
    $(row.id + "-info").remove();
    return;
  }
  const info = element("tr", "more");
  info.id = row.id + "-info";
  const cell = element("td");
  cell.colSpan = fields.length;
  const list = element("dl");
  for (const [key, label] of extraFields) {
    const group = element("div", key);
    group.append(element("dt", "", label), element("dd", "", plan[key] || "—"));
    list.append(group);
  }
  cell.append(list);
  info.append(cell);
  row.after(info);
}

function drawTable() {
  const query = $("search").value.trim().toLowerCase();
  const matches = values => values.join(" ").toLowerCase().includes(query);
  const inNotes = new Set();
  const visible = plans.filter(plan => {
    if (matches([
      plan.provider,
      ...fields.map(([key, , format]) => {
        if (key === "models") return plan.models.join(", ");
        return format ? format(plan[key]) : plan[key];
      })
    ])) return true;
    if (matches(extraFields.map(([key]) => plan[key]))) {
      inNotes.add(plan);
      return true;
    }
    return false;
  });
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
    const button = element("button", "expand");
    button.type = "button";
    button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#chevron"/></svg>';
    button.append(planLabel(plan), element("span", "sr", " usage limits, speed and notes"));
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      if (open) expandedPlans.add(plan);
      else expandedPlans.delete(plan);
      setExpanded(row, button, plan, open);
    });
    for (const [key, label, format] of fields) {
      const cell = element(key === "name" ? "th" : "td", key);
      cell.dataset.label = label;
      if (key === "name") {
        cell.scope = "row";
        cell.append(button);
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
    if (inNotes.has(plan) || expandedPlans.has(plan)) {
      setExpanded(row, button, plan, true);
    }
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
      element("span", "", "Checked " + date(latest))
    );
    $("ranking").addEventListener("change", drawChart);
    document.querySelector('a[href="#methodology"]').addEventListener("click", () => {
      $("methodology").open = true;
    });
    initTable();
    document.querySelector(".units").addEventListener("change", updateUnit);
    updateUnit();
    $("download").disabled = false;
    $("download").addEventListener("click", downloadCSV);
    $("rankings").hidden = $("plans").hidden = false;
    const target = location.hash.slice(1);
    if (target === "methodology") $("methodology").open = true;
    if (/^plan-\d+$/.test(target)) revealPlan(target);
    if (target) $(target)?.scrollIntoView();
  } catch (error) {
    console.error(error);
    $("meta").textContent = "Plans unavailable";
    $("error").hidden = false;
    $("error").textContent = location.protocol === "file:"
      ? "Open the site through a local static server so the browser can load data.json."
      : "We couldn’t load the plans. Reload the page to try again.";
  }
}

init();

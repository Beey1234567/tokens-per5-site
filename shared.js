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
  ["Mistral Vibe", ["mistralvibe", "#C4001D"]],
  ["UnoRouter", ["unorouter", "#9333EA"]],
  ["Openscale", ["openscale", "#C026D3"]],
  ["xKiro", ["xkiro", "#0E7490"]],
  ["OMP Pass", ["omppass", "#9A3412"]]
]);

function tokens(n) {
  const [divisor, suffix] = n >= 1e9 ? [1e9, "B"] : n >= 1e6 ? [1e6, "M"] : n >= 1e3 ? [1e3, "K"] : [1, ""];
  return Number((n / divisor).toFixed(suffix === "B" ? 3 : 2)) + suffix;
}

let plans = [];
let multiplier = 1;
const tokenEstimate = n => n === 0 ? "N/A" : n < 0 ? "∞" : tokens(n * multiplier);

function applyUnit(amount) {
  const unit = amount === 10 ? 10 : 5;
  multiplier = unit / 5;
  const title = "Tokens per " + price(unit);
  if (/Tokens per \$\d+/.test(document.title)) {
    document.title = document.title.replace(/Tokens per \$\d+/, title);
  } else {
    document.title = title + " · DeepSeek V4.1 Flash 1214 plans";
  }
  const brandTitle = $("brand-title");
  if (brandTitle) brandTitle.textContent = title;
  const chartHeading = $("chart-heading");
  if (chartHeading) chartHeading.textContent = title;
  for (const label of document.querySelectorAll(".unit-price")) label.textContent = price(unit);
  for (const field of document.querySelectorAll("[data-estimate]")) {
    const plan = plans.find(p => p.name === field.dataset.estimate);
    if (plan) field.textContent = tokenEstimate(plan.tokensPer5Worst);
  }
  for (const field of document.querySelectorAll("[data-per5]")) {
    field.textContent = tokenEstimate(Number(field.dataset.per5));
  }
  const notesUnit = $("notes-unit");
  if (notesUnit) notesUnit.hidden = multiplier === 1;
  if (typeof window.__unitRedraw === "function") window.__unitRedraw();
}

function readStoredUnit() {
  try {
    const saved = sessionStorage.getItem("tokens-unit");
    return saved === "10" ? 10 : 5;
  } catch {
    return 5;
  }
}

function writeStoredUnit(amount) {
  try {
    sessionStorage.setItem("tokens-unit", String(amount));
  } catch {
    // Ignore storage failures in restricted contexts.
  }
}

function syncUnitInputs(amount) {
  for (const input of document.querySelectorAll('input[name="unit"]')) {
    input.checked = Number(input.value) === amount;
  }
}

function bindUnitControls(redraw) {
  if (typeof redraw === "function") window.__unitRedraw = redraw;
  for (const input of document.querySelectorAll('input[name="unit"]')) {
    input.addEventListener("change", () => {
      if (!input.checked) return;
      const amount = Number(input.value) === 10 ? 10 : 5;
      writeStoredUnit(amount);
      applyUnit(amount);
    });
  }
  const initial = readStoredUnit();
  syncUnitInputs(initial);
  applyUnit(initial);
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    const stored = readStoredUnit();
    syncUnitInputs(stored);
    applyUnit(stored);
  });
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

// Speed as three labelled lines (official vs live vs user-reported); null when none exists.
function speedLines(plan) {
  const official = (plan.tpsOfficial || "").trim();
  const live = (plan.tpsLive || "").trim();
  const reported = (plan.tpsReported || "").trim();
  if (!official && !live && !reported) return null;
  const box = element("div", "speed-lines");
  for (const [label, value] of [["Official", official], ["Live", live], ["Reported", reported]]) {
    if (!value) continue;
    const line = element("div", "speed-line");
    line.append(element("span", "speed-label", label), element("span", "speed-value", value));
    box.append(line);
  }
  return box;
}

// Catch highlights as a point list: first point is the catch, rest are key limits.
function catchPoints(plan) {
  const points = (plan.notes || "").split(/\s*;\s*/).map(s => s.trim()).filter(Boolean);
  if (!points.length) return null;
  const list = element("ul", "catch-points");
  points.forEach((point, i) => {
    const item = element("li", i === 0 ? "catch-first" : "");
    if (i === 0) item.append(element("span", "catch-label", "Catch"));
    item.append(document.createTextNode(point));
    list.append(item);
  });
  return list;
}

function sourceLink(plan) {
  if (!/^https?:\/\//i.test(plan.source)) return element("span", "", plan.source || "Not listed");
  const link = element("a", "source-link", "Source");
  link.href = plan.source;
  link.setAttribute("aria-label", "Source for " + plan.name);
  link.innerHTML += ' <svg class="icon" aria-hidden="true"><use href="#external"/></svg>';
  return link;
}

// Keep context limits in the original catch points, with the provider's wording.
function planDetails(plan) {
  const box = element("div", "plan-details");
  const points = catchPoints(plan);
  if (points) box.append(points);
  const list = element("dl", "plan-facts");
  function add(label, value, className = "") {
    const group = element("div", className);
    const content = element("dd");
    content.append(value);
    group.append(element("dt", "", label), content);
    list.append(group);
  }
  add("Usage limits", plan.weeklyCap || "Not stated", "detail-cap");
  const speed = speedLines(plan);
  if (speed) add("Speed (tokens/s)", speed, "detail-speed");
  add("Monthly price", price(plan.pricePerMonth));
  add("Yearly discount", plan.yearlyDiscount || "None");
  const checked = element("span", "checked");
  checked.append(date(plan.lastChecked), " ", sourceLink(plan));
  add("Last checked", checked);
  const models = element("ul", "model-list");
  for (const model of plan.models) models.append(element("li", "", model));
  add("Models (" + plan.models.length + ")", models, "detail-models");
  box.append(list);
  return box;
}

// Escape works from a disclosure button and from links inside its panel.
function bindEscape(button, panel) {
  function close(event) {
    if (event.key !== "Escape" || button.getAttribute("aria-expanded") !== "true") return;
    event.stopPropagation();
    button.click();
    button.focus();
  }
  button.addEventListener("keydown", close);
  panel.addEventListener("keydown", close);
}

function planLabel(plan, base = "") {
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
    logo.src = base + "logos/" + slug + ".png";
    mark.append(logo);
  } else {
    fallback();
  }
  label.append(mark, element("span", "plan-name", plan.name));
  return label;
}

function planFragment(plan) {
  let tier = plan.name;
  if (tier.toLowerCase().startsWith(plan.provider.toLowerCase())) {
    tier = tier.slice(plan.provider.length).trim();
  }
  if (!tier) tier = plan.name;
  return tier
    .toLowerCase()
    .replace(/\$(?=\d)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// All provider shells and the home page use the same navigation and export.
function setupNavigation() {
  const download = $("download");
  download.classList.remove("control");
  document.querySelector("footer").prepend(download);
  const links = document.querySelector(".jumps");
  links.id = "nav-links";
  const toggle = element("button", "menu-toggle", "Menu");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", links.id);
  toggle.innerHTML += '<svg class="icon" aria-hidden="true"><use href="#chevron"/></svg>';
  toggle.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
  });
  links.addEventListener("click", () => toggle.setAttribute("aria-expanded", "false"));
  bindEscape(toggle, links);
  links.before(toggle);
}

setupNavigation();

function downloadCSV() {
  if (!plans.length) return;
  const keys = Object.keys(plans[0]);
  const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
  const cell = (plan, key) => (key.startsWith("tokensPer5") && plan[key] < 0 ? "Unlimited" : plan[key]);
  const lines = [keys, ...plans.map(plan => keys.map(key => cell(plan, key)))];
  const file = new Blob([lines.map(line => line.map(quote).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "tokens-per-5.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

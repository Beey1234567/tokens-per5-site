"use strict";

(() => {
  // Provider-prefixed fallbacks for shared.js contract (used only if shared.js is absent).
  const pv$ = id => (typeof $ === "function" ? $(id) : document.getElementById(id));
  const pvDateFormat = typeof dateFormat !== "undefined"
    ? dateFormat
    : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const pvDate = iso => (typeof date === "function" ? date(iso) : pvDateFormat.format(new Date(iso)));
  const pvPrice = n => (typeof price === "function"
    ? price(n)
    : "$" + n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }));
  const pvCollator = typeof collator !== "undefined"
    ? collator
    : new Intl.Collator("en", { numeric: true, sensitivity: "base" });

  const pvBrands = typeof brands !== "undefined" ? brands : new Map([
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

  let pvLocalMultiplier = 1;
  function pvGetMultiplier() {
    return typeof multiplier === "number" ? multiplier : pvLocalMultiplier;
  }
  function pvTokens(n) {
    if (typeof tokens === "function") return tokens(n);
    const [divisor, suffix] = n >= 1e9 ? [1e9, "B"] : n >= 1e6 ? [1e6, "M"] : n >= 1e3 ? [1e3, "K"] : [1, ""];
    return Number((n / divisor).toFixed(suffix === "B" ? 3 : 2)) + suffix;
  }
  function pvTokenEstimate(n) {
    if (typeof tokenEstimate === "function") return tokenEstimate(n);
    return n === 0 ? "N/A" : pvTokens(n * pvGetMultiplier());
  }
  function pvElement(tag, className = "", text = "") {
    if (typeof element === "function") return element(tag, className, text);
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function pvModelSummary(models) {
    if (typeof modelSummary === "function") return modelSummary(models);
    const target = "DeepSeek V4.1 Flash 1214";
    let featured = models.indexOf(target);
    if (featured === -1) {
      featured = models.findIndex(m => m.startsWith(target + " (") || m === "deepseek-v4.1-flash:1214");
    }
    const ordered = featured === -1 ? models : [models[featured], ...models.filter((_, i) => i !== featured)];
    const names = ordered.slice(0, 3);
    if (ordered.length > names.length) names.push("+" + (ordered.length - names.length) + " more");
    return names.join(", ");
  }
  function pvPlanFragment(plan) {
    if (typeof planFragment === "function") return planFragment(plan);
    let shortName = plan.name;
    if (shortName.toLowerCase().startsWith(plan.provider.toLowerCase())) {
      shortName = shortName.slice(plan.provider.length).trim();
    }
    return shortName
      .toLowerCase()
      .replace(/\$(\d+)/g, "$1")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "plan";
  }

  let pvAllPlans = [];
  function pvDownloadCSV() {
    if (typeof downloadCSV === "function") {
      downloadCSV();
      return;
    }
    if (!pvAllPlans.length) return;
    const keys = Object.keys(pvAllPlans[0]);
    const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
    const lines = [keys, ...pvAllPlans.map(plan => keys.map(key => plan[key]))];
    const file = new Blob([lines.map(line => line.map(quote).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8"
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "tokens-per-5.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function pvApplyUnitFallback(amount, redraw) {
    pvLocalMultiplier = amount / 5;
    const title = "Tokens per " + pvPrice(amount);
    const brandTitle = pv$("brand-title");
    if (brandTitle) brandTitle.textContent = title;
    for (const label of document.querySelectorAll(".unit-price")) label.textContent = pvPrice(amount);
    const notesUnit = pv$("notes-unit");
    if (notesUnit) notesUnit.hidden = pvLocalMultiplier === 1;
    if (typeof redraw === "function") redraw();
  }

  function pvBindUnitControls(redraw) {
    if (typeof bindUnitControls === "function") {
      bindUnitControls(redraw);
      return;
    }
    let initial = 5;
    try {
      const saved = Number(sessionStorage.getItem("tokens-unit"));
      if (saved === 5 || saved === 10) initial = saved;
    } catch (_) {}
    const radios = document.querySelectorAll('input[name="unit"]');
    for (const radio of radios) {
      radio.checked = Number(radio.value) === initial;
      radio.addEventListener("change", () => {
        const val = Number(radio.value);
        try { sessionStorage.setItem("tokens-unit", String(val)); } catch (_) {}
        pvApplyUnitFallback(val, redraw);
      });
    }
    pvApplyUnitFallback(initial, redraw);
  }

  // Factual provider-wide intros supported by data.json notes.
  const PROVIDER_INTROS = {
    "100millionseek": "Headline prices require crypto (USDC or USDT); card and PayPal cost more. Unused daily tokens expire at 00:00 UTC.",
    "Command Code": "Zero data retention is opt-in, and whether DeepSeek 1214 counts as ZDR-included or extra is not stated.",
    "DeepRelay": "DeepRelay splits monthly and weekly allowances into separate input and output buckets, and cached input counts in full.",
    "Experiential": "DeepSeek is included inside a 700-credit daily allowance that resets at 00:00 UTC with no rollover.",
    "Fireworks Nexus": "Monthly usage is dollar-metered across all Auto-routed open models, with an unpublished 5-hour session cap.",
    "Mistral Vibe": "Only Pro has a comparable estimate, based on an assumed $300 Vibe pool that requires Mistral's own harness. Free, Team and Max publish no numeric allowance.",
    "NanoGPT": "NanoGPT Pro counts cached input in full against its weekly limit. Output doesn't count.",
    "Ollama": "Ollama Pro gives $60 in monthly usage credits that halve at weekday peak rates (12:00–18:00 UTC).",
    "OpenCode": "OpenCode Go plans meter API-value credits with a 2x weekday peak multiplier and require a coding-agent session header.",
    "OpenDesign": "All seven tiers are ranked on the peak chart rate. The $200, $300 and $400 Ultra names refer to annual equivalents; monthly prices are $500, $750 and $1,000.",
    "OpenKodo": "OpenKodo meters a vendor-list-price budget with fixed 5-hour and 7-day caps from the start of each billing period.",
    "Ozore": "Ozore Basic's estimate is disputed because Ozore does not publish a cached-token rate.",
    "RouterPlus": "RouterPlus debits all usage at DeepSeek peak rates 24/7, with 20% of a new pass usable in the first 24 hours.",
    "Synthetic": "Synthetic Go's estimate was revised down from the original chart to match its $2.10 weekly credit quota.",
    "Token Harbor": "Token Harbor releases its 4-week allowance in four 7-day windows at a temporary 2x promo rate for DeepSeek 1214.",
    "Vercel": "Vercel Token Pass bills per team at flat DeepSeek off-peak list rates, with zero data retention included."
  };

  // Reviewed caveat excerpt end-markers keyed by exact plan name.
  // If a marker is missing or appears more than once in plan.notes, fall back to the full note.
  const CAVEAT_END_MARKERS = {
    "100millionseek Starter": "expiring 00:00 UTC, no rollover.",
    "100millionseek Builder": "expiring 00:00 UTC, no rollover.",
    "100millionseek Scale": "expiring 00:00 UTC, no rollover.",
    "Command Code GOAT": "(chat/responses/messages endpoints).",
    "DeepRelay Base": "both buckets exhausted).",
    "DeepRelay Plus": "both buckets exhausted).",
    "Experiential Pro": "(pure-rate range 43.8M-8.75B).",
    "Fireworks Nexus Pro": "Flex selectability on Nexus not documented.",
    "Mistral Vibe Free": "no included API (402 without PAYG).",
    "Mistral Vibe Pro": "counts toward API allowance per current docs).",
    "Mistral Vibe Team": "no listed DeepSeek 1214 Vibe model.",
    "Mistral Vibe Max": "do not infer $1,500 pool.",
    "NanoGPT Pro": "ZDR-only routing opted in.",
    "Ollama Pro": "(purchased credits expire in 1 year).",
    "OpenCode Go": "needs heavy caching off-peak.",
    "OpenCode Go Plus": "needs heavy caching off-peak.",
    "OpenDesign Go": "sensitivity in research file).",
    "OpenDesign Go Plus": "319M/$5 in research file).",
    "OpenDesign Go Pro": "143M/$5 in research file).",
    "OpenDesign Go Max": "119M/$5 in research file).",
    "OpenDesign Go Ultra ($200)": "$200 label is annual-equivalent).",
    "OpenDesign Go Ultra ($300)": "$300 label is annual-equivalent).",
    "OpenDesign Go Ultra ($400)": "$400 label is annual-equivalent).",
    "OpenKodo Lite": "(estimate, mix unpublished).",
    "OpenKodo Pro": "(estimate, mix unpublished).",
    "Ozore Basic": "only 25.6-102.6M per $5).",
    "RouterPlus Pass": "use credit, not the Pass.",
    "RouterPlus Pass Plus": "use credit, not the Pass.",
    "RouterPlus Pass Max": "use credit, not the Pass.",
    "Synthetic Go": "no Fast/Infinite/free-reset/priority on Go.",
    "Token Harbor Agent": "(~5x below chart).",
    "Token Harbor Office": "(Agent tier disputed by a holder).",
    "Token Harbor Frontier": "(Agent tier disputed by a holder).",
    "Vercel Token Pass": "cancellation without notice/refund).",
    "Vercel Token Pass Plus": "multi-account/team stacking banned."
  };

  const PROVISIONAL_PLANS = new Set([
    "OpenDesign Go Ultra ($200)",
    "OpenDesign Go Ultra ($300)"
  ]);

  const DISPUTED_PLANS = new Set([
    "Ozore Basic"
  ]);

  const NA_REASONS = {
    "Mistral Vibe Free": "No numeric token or dollar allowance published for DeepSeek 1214.",
    "Mistral Vibe Team": "No numeric allowance published; DeepSeek 1214 is not listed for Vibe.",
    "Mistral Vibe Max": "Docs say 5x Pro with no verified dollar base or listed 1214 allowance."
  };

  function getCaveatExcerpt(plan) {
    const note = plan.notes || "";
    const marker = CAVEAT_END_MARKERS[plan.name];
    if (!marker) return note;
    const first = note.indexOf(marker);
    if (first === -1) return note;
    const second = note.indexOf(marker, first + 1);
    if (second !== -1) return note;
    return note.slice(0, first + marker.length);
  }

  function resolveSlugFromPath() {
    const segments = location.pathname.split("/").filter(Boolean);
    if (!segments.length) return "";
    let last = segments[segments.length - 1];
    if (last.toLowerCase() === "index.html" && segments.length >= 2) {
      last = segments[segments.length - 2];
    }
    return last.replace(/\.html$/i, "").toLowerCase();
  }

  function lookupProviderBySlug(slug) {
    for (const [providerName, [brandSlug, color]] of pvBrands.entries()) {
      if (brandSlug.toLowerCase() === slug) {
        return { providerName, slug: brandSlug, color };
      }
    }
    return null;
  }

  function announceStatus(message) {
    const status = pv$("copy-status");
    if (!status) return;
    status.textContent = "";
    requestAnimationFrame(() => {
      status.textContent = message;
    });
  }

  async function copyUrlWithFallback(url, label, button, container) {
    const existingFallback = container.querySelector(".copy-fallback");
    if (existingFallback) existingFallback.remove();

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }

    if (copied) {
      announceStatus("Copied link to " + label + ".");
      const original = button.dataset.label || button.textContent;
      button.dataset.label = original;
      button.querySelector("span").textContent = "Copied";
      button.focus();
      setTimeout(() => {
        const span = button.querySelector("span");
        if (span) span.textContent = original;
      }, 2000);
      return;
    }

    const fallback = pvElement("div", "copy-fallback");
    const inputId = "copy-input-" + Math.random().toString(36).slice(2, 8);
    const lbl = pvElement("label", "", "Copy this link");
    lbl.htmlFor = inputId;
    const input = pvElement("input");
    input.id = inputId;
    input.type = "text";
    input.readOnly = true;
    input.value = url;
    input.addEventListener("focus", () => input.select());
    fallback.append(lbl, input);
    container.append(fallback);
    announceStatus("Clipboard unavailable. Select and copy the link shown.");
    input.focus();
    input.select();
  }

  function buildProviderTile(providerName, slug, color) {
    const tile = pvElement("span", "provider-tile");
    tile.setAttribute("aria-hidden", "true");
    tile.style.setProperty("--provider", color);
    function fallback() {
      tile.classList.add("initials");
      tile.replaceChildren(providerName.split(/\s+/).map(w => w[0]).join("").slice(0, 2));
    }
    const img = pvElement("img");
    img.alt = "";
    img.width = 38;
    img.height = 38;
    img.addEventListener("error", fallback, { once: true });
    img.src = "../logos/" + slug + ".png";
    tile.append(img);
    return tile;
  }

  function renderError(title, message, showRetry) {
    const root = pv$("provider-root");
    const status = pv$("provider-status");
    if (status) status.textContent = title;
    if (!root) return;
    const box = pvElement("section", "panel provider-error");
    box.setAttribute("role", "alert");
    box.append(pvElement("h2", "", title), pvElement("p", "", message));
    const actions = pvElement("div", "provider-error-actions");
    if (showRetry) {
      const retry = pvElement("button", "control", "Try again");
      retry.type = "button";
      retry.addEventListener("click", () => location.reload());
      actions.append(retry);
    }
    const home = pvElement("a", "control", "Back to home");
    home.href = "../";
    const rankings = pvElement("a", "control", "Back to rankings");
    rankings.href = "../#rankings";
    actions.append(home, rankings);
    box.append(actions);
    root.replaceChildren(box);
  }

  async function init() {
    const slug = resolveSlugFromPath();
    const match = lookupProviderBySlug(slug);
    if (!match) {
      renderError(
        "Unknown provider",
        "No provider matches this address. Check the URL or return to the full rankings.",
        false
      );
      return;
    }

    const { providerName, color } = match;
    document.documentElement.style.setProperty("--provider", color);

    let allPlans;
    try {
      const response = await fetch("../data.json");
      if (!response.ok) throw new Error(response.statusText || "Fetch failed");
      allPlans = await response.json();
      if (!Array.isArray(allPlans) || !allPlans.length) throw new Error("No plans");
    } catch (err) {
      console.error(err);
      const msg = location.protocol === "file:"
        ? "Open the site through a local static server so the browser can load data.json."
        : "We couldn't load these plans.";
      renderError("Plans unavailable", msg, true);
      return;
    }

    pvAllPlans = allPlans;
    if (typeof plans !== "undefined") {
      // Populate shared.js global plans array so downloadCSV() exports all 35 canonical rows.
      plans = allPlans;
    }

    const downloadBtn = pv$("download");
    if (downloadBtn) {
      downloadBtn.disabled = false;
      downloadBtn.addEventListener("click", pvDownloadCSV);
    }

    const providerPlans = allPlans
      .filter(p => p.provider === providerName)
      .sort((a, b) => (a.pricePerMonth - b.pricePerMonth) || pvCollator.compare(a.name, b.name));

    if (!providerPlans.length) {
      renderError(
        "No plans found",
        "No plans are currently listed for " + providerName + ".",
        false
      );
      return;
    }

    const latestCheck = providerPlans.map(p => p.lastChecked).sort().pop();
    const providerUrl = location.origin + location.pathname.replace(/[^/]+\/?$/, "") + match.slug + "/";

    // Update hero header
    const heroSlot = pv$("provider-hero-content");
    if (heroSlot) {
      const top = pvElement("div", "provider-top");
      const idBlock = pvElement("div", "provider-id");
      const tile = buildProviderTile(providerName, match.slug, color);
      const titles = pvElement("div", "provider-titles");
      titles.append(pvElement("h1", "", providerName + " plans"));

      const modelLine = pvElement("div", "provider-model");
      modelLine.append(
        document.createTextNode("DeepSeek V4.1 Flash "),
        pvElement("span", "ver", "1214")
      );
      titles.append(modelLine);

      const meta = pvElement("div", "provider-meta");
      meta.append(
        pvElement("span", "", providerPlans.length === 1 ? "1 plan" : providerPlans.length + " plans"),
        pvElement("span", "", "Checked " + pvDate(latestCheck))
      );
      titles.append(meta);

      const introText = PROVIDER_INTROS[providerName];
      if (introText) {
        titles.append(pvElement("p", "provider-intro", introText));
      }

      idBlock.append(tile, titles);

      const actions = pvElement("div", "provider-actions");
      const backTop = pvElement("a", "back-link", "Back to rankings");
      backTop.href = "../#rankings";
      const copyProviderBtn = pvElement("button", "copy-btn");
      copyProviderBtn.type = "button";
      copyProviderBtn.dataset.label = "Copy provider link";
      copyProviderBtn.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy provider link</span>';
      copyProviderBtn.addEventListener("click", () => {
        copyUrlWithFallback(providerUrl, providerName + " plans", copyProviderBtn, heroSlot);
      });
      actions.append(backTop, copyProviderBtn);

      top.append(idBlock, actions);
      heroSlot.replaceChildren(top);
    }

    // Build main panel
    const root = pv$("provider-root");
    const panel = pvElement("section", "panel provider-panel");
    panel.id = "provider-plans";
    panel.setAttribute("aria-labelledby", "plans-heading");

    const toolbar = pvElement("div", "provider-toolbar");
    const tbLeft = pvElement("div", "provider-toolbar-left");
    const heading = pvElement("h2", "", "Tokens per $5");
    heading.id = "chart-heading";
    const orderLabel = pvElement("span", "sort-order-label", "Monthly price, low to high");
    tbLeft.append(heading, orderLabel);

    const tbRight = pvElement("div", "provider-toolbar-right");
    const units = pvElement("div", "units");
    units.setAttribute("role", "group");
    units.setAttribute("aria-label", "Compare token allowances");
    units.innerHTML =
      '<label><input type="radio" name="unit" value="5" checked><span>Per $5</span></label>' +
      '<label><input type="radio" name="unit" value="10"><span>Per $10</span></label>';
    tbRight.append(units);
    toolbar.append(tbLeft, tbRight);
    panel.append(toolbar);

    const notesUnitBanner = pvElement("p", "notes-unit-banner", "Estimates in the notes are per $5.");
    notesUnitBanner.id = "notes-unit";
    notesUnitBanner.hidden = true;
    panel.append(notesUnitBanner);

    // Jump chips when >= 4 tiers
    if (providerPlans.length >= 4) {
      const chipsNav = pvElement("nav", "tier-chips");
      chipsNav.setAttribute("aria-label", "Jump to a tier");
      for (const plan of providerPlans) {
        const frag = pvPlanFragment(plan);
        let shortLabel = plan.name;
        if (shortLabel.toLowerCase().startsWith(providerName.toLowerCase())) {
          shortLabel = shortLabel.slice(providerName.length).trim();
        }
        const chip = pvElement("a", "tier-chip");
        chip.href = "#" + frag;
        chip.append(
          document.createTextNode(shortLabel),
          pvElement("span", "chip-price", pvPrice(plan.pricePerMonth))
        );
        chipsNav.append(chip);
      }
      panel.append(chipsNav);
    }

    // Track open tiers (max 2 open at a time)
    const openQueue = [];
    const tierControls = new Map();

    function setTierOpen(frag, shouldOpen) {
      const ctrl = tierControls.get(frag);
      if (!ctrl) return;
      const isOpen = ctrl.toggle.getAttribute("aria-expanded") === "true";
      if (shouldOpen === isOpen) return;
      if (shouldOpen) {
        if (openQueue.length >= 2) {
          const oldest = openQueue.shift();
          if (oldest && oldest !== frag) {
            const oldCtrl = tierControls.get(oldest);
            if (oldCtrl) {
              oldCtrl.toggle.setAttribute("aria-expanded", "false");
              oldCtrl.details.hidden = true;
            }
          }
        }
        openQueue.push(frag);
      } else {
        const idx = openQueue.indexOf(frag);
        if (idx !== -1) openQueue.splice(idx, 1);
      }
      ctrl.toggle.setAttribute("aria-expanded", String(shouldOpen));
      ctrl.details.hidden = !shouldOpen;
    }

    const list = pvElement("ol", "tier-list");
    const estimateUpdaters = [];

    for (const plan of providerPlans) {
      const frag = pvPlanFragment(plan);
      const li = pvElement("li");
      const article = pvElement("article", "tier");
      article.id = frag;

      // Head: name + badges + price
      const head = pvElement("div", "tier-head");
      const nameGroup = pvElement("div", "tier-name-group");
      const h3 = pvElement("h3", "tier-heading", plan.name);
      h3.tabIndex = -1;
      nameGroup.append(h3);

      if (PROVISIONAL_PLANS.has(plan.name)) {
        nameGroup.append(pvElement("span", "badge badge-provisional", "Provisional"));
      }
      if (DISPUTED_PLANS.has(plan.name)) {
        nameGroup.append(pvElement("span", "badge badge-disputed", "Disputed"));
      }

      const priceEl = pvElement("div", "tier-price", pvPrice(plan.pricePerMonth));
      if (plan.name === "Mistral Vibe Team") {
        priceEl.append(pvElement("span", "price-sub", "/user/mo (min 2 seats)"));
      } else {
        priceEl.append(pvElement("span", "price-sub", "/mo"));
      }
      head.append(nameGroup, priceEl);
      article.append(head);

      // Estimates
      const estRow = pvElement("div", "tier-estimates");
      const isNA = plan.tokensPer5Worst === 0 && plan.tokensPer5Best === 0;

      const worstPair = pvElement("div", "estimate-pair");
      worstPair.append(pvElement("span", "estimate-label", "Worst case"));
      const worstVal = pvElement("span", "estimate-value " + (isNA ? "is-na" : "is-worst"), pvTokenEstimate(plan.tokensPer5Worst));
      worstPair.append(worstVal);

      const bestPair = pvElement("div", "estimate-pair");
      bestPair.append(pvElement("span", "estimate-label", "Best case"));
      const bestVal = pvElement("span", "estimate-value " + (isNA ? "is-na" : ""), pvTokenEstimate(plan.tokensPer5Best));
      bestPair.append(bestVal);

      estRow.append(worstPair, bestPair);

      if (isNA && NA_REASONS[plan.name]) {
        estRow.append(pvElement("span", "estimate-note", NA_REASONS[plan.name]));
      } else if (plan.name === "Mistral Vibe Pro") {
        estRow.append(pvElement("span", "estimate-note", "Assumes $300 Vibe pool; requires Mistral's own Vibe harness. DeepSeek 1214 access is unverified."));
      }

      estimateUpdaters.push(() => {
        worstVal.textContent = pvTokenEstimate(plan.tokensPer5Worst);
        bestVal.textContent = pvTokenEstimate(plan.tokensPer5Best);
      });
      article.append(estRow);

      // Models + source + date
      const metaRow = pvElement("div", "tier-meta-row");
      const modelsBox = pvElement("div", "tier-models");
      modelsBox.append(
        pvElement("span", "tier-models-label", "Models:"),
        pvElement("span", "tier-models-summary", pvModelSummary(plan.models))
      );

      let fullModelsBox = null;
      if (plan.models.length > 3) {
        const moreBtn = pvElement("button", "models-expand-btn", "Show all " + plan.models.length + " models");
        moreBtn.type = "button";
        moreBtn.setAttribute("aria-expanded", "false");
        fullModelsBox = pvElement("div", "tier-full-models", plan.models.join(", "));
        fullModelsBox.hidden = true;
        moreBtn.addEventListener("click", () => {
          const open = moreBtn.getAttribute("aria-expanded") !== "true";
          moreBtn.setAttribute("aria-expanded", String(open));
          fullModelsBox.hidden = !open;
          moreBtn.textContent = open ? "Show fewer models" : "Show all " + plan.models.length + " models";
        });
        modelsBox.append(moreBtn);
      }

      const sourceRow = pvElement("div", "tier-source-row");
      if (/^https?:\/\//i.test(plan.source)) {
        const srcLink = pvElement("a", "source-link", "Source");
        srcLink.href = plan.source;
        srcLink.setAttribute("aria-label", "Source for " + plan.name);
        srcLink.innerHTML += ' <svg class="icon" aria-hidden="true"><use href="#external"/></svg>';
        sourceRow.append(srcLink);
      }
      sourceRow.append(pvElement("span", "", "Checked " + pvDate(plan.lastChecked)));

      metaRow.append(modelsBox, sourceRow);
      article.append(metaRow);
      if (fullModelsBox) article.append(fullModelsBox);

      // Short caveat excerpt
      const excerpt = getCaveatExcerpt(plan);
      if (excerpt) {
        article.append(pvElement("p", "tier-caveat", excerpt));
      }

      // Actions: Limits and notes + Copy plan link
      const tierActions = pvElement("div", "tier-actions");
      const detailsId = frag + "-details";
      const limitsBtn = pvElement("button", "limits-toggle");
      limitsBtn.type = "button";
      limitsBtn.setAttribute("aria-expanded", "false");
      limitsBtn.setAttribute("aria-controls", detailsId);
      limitsBtn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#chevron"/></svg><span>Limits and notes</span>';

      const copyPlanBtn = pvElement("button", "copy-btn");
      copyPlanBtn.type = "button";
      copyPlanBtn.dataset.label = "Copy plan link";
      copyPlanBtn.innerHTML = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>Copy plan link</span>';
      copyPlanBtn.addEventListener("click", () => {
        copyUrlWithFallback(providerUrl + "#" + frag, plan.name, copyPlanBtn, article);
      });

      tierActions.append(limitsBtn, copyPlanBtn);
      article.append(tierActions);

      // Disclosure panel (dl)
      const details = pvElement("div", "tier-details");
      details.id = detailsId;
      details.hidden = true;
      const dl = pvElement("dl");

      const dlFields = [
        ["Usage limits", plan.weeklyCap || "Not stated", "detail-cap"],
        ["Speed (TPS)", plan.tps || "Not stated", "detail-tps"],
        ["Yearly discount", plan.yearlyDiscount || "Not stated", "detail-discount"],
        ["Full notes", plan.notes || "Not stated", "detail-notes"]
      ];
      for (const [label, value, cls] of dlFields) {
        const group = pvElement("div", cls);
        group.append(pvElement("dt", "", label), pvElement("dd", "", value));
        if (cls === "detail-notes") {
          const unitHint = pvElement("p", "notes-unit-inline", "Estimates in the notes are per $5.");
          unitHint.hidden = true;
          group.append(unitHint);
        }
        dl.append(group);
      }
      details.append(dl);
      article.append(details);

      tierControls.set(frag, { toggle: limitsBtn, details, heading: h3, article });
      limitsBtn.addEventListener("click", () => {
        const willOpen = limitsBtn.getAttribute("aria-expanded") !== "true";
        setTierOpen(frag, willOpen);
      });

      li.append(article);
      list.append(li);
    }

    panel.append(list);

    // Bottom navigation after plans
    const footNav = pvElement("div", "provider-foot-nav");
    const backBottom = pvElement("a", "back-link back-link-light", "Back to rankings");
    backBottom.href = "../#rankings";
    footNav.append(backBottom);
    panel.append(footNav);

    root.replaceChildren(panel);

    // Open single-tier providers by default
    if (providerPlans.length === 1) {
      setTierOpen(pvPlanFragment(providerPlans[0]), true);
    }

    // Unit redraw callback
    function redrawForUnit() {
      const amount = 5 * pvGetMultiplier();
      document.title = providerName + " plans · DeepSeek V4.1 Flash 1214 · Tokens per " + pvPrice(amount);
      heading.textContent = "Tokens per " + pvPrice(amount);
      const isPer10 = pvGetMultiplier() !== 1;
      notesUnitBanner.hidden = !isPer10;
      for (const hint of document.querySelectorAll(".notes-unit-inline")) {
        hint.hidden = !isPer10;
      }
      for (const fn of estimateUpdaters) fn();
    }

    pvBindUnitControls(redrawForUnit);

    // Recheck sessionStorage on browser Back (bfcache / pageshow)
    window.addEventListener("pageshow", () => {
      try {
        const saved = Number(sessionStorage.getItem("tokens-unit"));
        const targetAmount = saved === 10 ? 10 : 5;
        if (targetAmount !== 5 * pvGetMultiplier()) {
          const radio = document.querySelector('input[name="unit"][value="' + targetAmount + '"]');
          if (radio) radio.checked = true;
          if (typeof applyUnit === "function") applyUnit(targetAmount);
          else pvApplyUnitFallback(targetAmount, redrawForUnit);
        }
      } catch (_) {}
    });

    // Hash handling on load and hashchange
    function openHashTarget() {
      const target = location.hash.slice(1);
      if (!target) return;
      const ctrl = tierControls.get(target);
      if (!ctrl) return;
      setTierOpen(target, true);
      ctrl.article.scrollIntoView();
      ctrl.heading.focus({ preventScroll: true });
    }

    openHashTarget();
    window.addEventListener("hashchange", openHashTarget);
  }

  init();
})();

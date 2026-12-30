(() => {
  "use strict";

  /* ----------------------------------------------------------
     Data model
     ---------------------------------------------------------- */
  const CATEGORIES = [
    { id: "food",          label: "Food",          color: "var(--cat-food)",          hex: "#e2a33d" },
    { id: "transport",     label: "Transport",     color: "var(--cat-transport)",     hex: "#5b9bd1" },
    { id: "housing",       label: "Housing",       color: "var(--cat-housing)",       hex: "#9b8ad1" },
    { id: "utilities",     label: "Utilities",     color: "var(--cat-utilities)",     hex: "#36b88c" },
    { id: "entertainment", label: "Entertainment", color: "var(--cat-entertainment)", hex: "#d1738a" },
    { id: "health",        label: "Health",        color: "var(--cat-health)",        hex: "#6fbf73" },
    { id: "shopping",      label: "Shopping",      color: "var(--cat-shopping)",      hex: "#cf9a5f" },
    { id: "other",         label: "Other",         color: "var(--cat-other)",         hex: "#8f959c" },
  ];
  const catById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

  const STORE_KEY_EXPENSES = "ledger.expenses.v1";
  const STORE_KEY_BUDGETS = "ledger.budgets.v1";

  const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const toLocalDateString = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  function defaultBudgets() {
    return { food: 400, transport: 150, housing: 1200, utilities: 200, entertainment: 100, health: 100, shopping: 150, other: 0 };
  }

  function loadExpenses() {
    try {
      const raw = localStorage.getItem(STORE_KEY_EXPENSES);
      if (!raw) return seedExpenses();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return seedExpenses();
      return parsed.filter((e) =>
        e &&
        typeof e.id === "string" &&
        /^[a-zA-Z0-9_-]+$/.test(e.id) &&
        typeof e.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
        typeof e.description === "string" &&
        typeof e.category === "string" &&
        Number.isFinite(Number(e.amount)) &&
        Number(e.amount) > 0
      );
    } catch {
      return seedExpenses();
    }
  }
  function saveExpenses(list) {
    try { localStorage.setItem(STORE_KEY_EXPENSES, JSON.stringify(list)); } catch {}
  }
  function loadBudgets() {
    try {
      const raw = localStorage.getItem(STORE_KEY_BUDGETS);
      if (!raw) return defaultBudgets();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return defaultBudgets();
      const defaults = defaultBudgets();
      CATEGORIES.forEach((c) => {
        const value = Number(parsed[c.id]);
        defaults[c.id] = Number.isFinite(value) && value >= 0 ? value : 0;
      });
      return defaults;
    } catch {
      return defaultBudgets();
    }
  }
  function saveBudgets(obj) {
    try { localStorage.setItem(STORE_KEY_BUDGETS, JSON.stringify(obj)); } catch {}
  }
  function seedExpenses() {
    const today = new Date();
    const y = today.getFullYear(), m = today.getMonth();
    const d = (day) => toLocalDateString(new Date(y, m, day));
    return [
      { id: uid(), date: d(2), category: "housing", description: "Rent", amount: 1150 },
      { id: uid(), date: d(3), category: "food", description: "Groceries", amount: 62.4 },
      { id: uid(), date: d(4), category: "transport", description: "Metro card", amount: 25 },
      { id: uid(), date: d(6), category: "utilities", description: "Electricity bill", amount: 58.2 },
      { id: uid(), date: d(8), category: "entertainment", description: "Movie tickets", amount: 24 },
      { id: uid(), date: d(10), category: "food", description: "Groceries", amount: 71.1 },
      { id: uid(), date: d(12), category: "shopping", description: "New shoes", amount: 89 },
      { id: uid(), date: d(14), category: "food", description: "Dinner out", amount: 38.5 },
      { id: uid(), date: d(16), category: "health", description: "Pharmacy", amount: 19.75 },
    ];
  }

  let expenses = loadExpenses();
  let budgets = loadBudgets();

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth(); // 0-indexed

  /* ----------------------------------------------------------
     DOM refs
     ---------------------------------------------------------- */
  const $ = (sel) => document.querySelector(sel);
  const form = $("#expenseForm");
  const amountInput = $("#amount");
  const descInput = $("#description");
  const categorySelect = $("#category");
  const dateInput = $("#date");
  const monthLabel = $("#monthLabel");
  const totalSpentEl = $("#totalSpent");
  const alertBanner = $("#alertBanner");
  const alertList = $("#alertList");
  const budgetListEl = $("#budgetList");
  const ledgerBody = $("#ledgerBody");
  const ledgerEmpty = $("#ledgerEmpty");
  const categoryEmpty = $("#categoryEmpty");
  const entryCount = $("#entryCount");
  const budgetDialog = $("#budgetDialog");
  const budgetFields = $("#budgetFields");
  const budgetForm = $("#budgetForm");

  const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

  /* ----------------------------------------------------------
     Init static UI
     ---------------------------------------------------------- */
  function populateCategorySelect() {
    categorySelect.innerHTML = CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join("");
  }
  function setDefaultDate() {
    dateInput.value = toLocalDateString(new Date());
  }

  /* ----------------------------------------------------------
     Derived data helpers
     ---------------------------------------------------------- */
  function expensesForMonth(year, month) {
    return expenses
      .filter((e) => {
        const d = new Date(e.date + "T00:00:00");
        return d.getFullYear() === year && d.getMonth() === month;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  }

  function totalsByCategory(monthExpenses) {
    const totals = {};
    CATEGORIES.forEach((c) => (totals[c.id] = 0));
    monthExpenses.forEach((e) => { totals[e.category] = (totals[e.category] || 0) + Number(e.amount); });
    return totals;
  }

  function fmtMoney(n) {
    const sign = n < 0 ? "-" : "";
    return `${sign}₹${Math.abs(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  /* ----------------------------------------------------------
     Render: header / month nav
     ---------------------------------------------------------- */
  function renderHeader(monthExpenses) {
    monthLabel.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
    const total = monthExpenses.reduce((s, e) => s + Number(e.amount), 0);
    const budgetTotal = Object.values(budgets).reduce((s, v) => s + Number(v || 0), 0);
    totalSpentEl.textContent = fmtMoney(total);
    $("#categoryTotal").textContent = fmtMoney(total);
    $("#trendTotal").textContent = fmtMoney(total);
    $("#ledgerTotal").textContent = `Total ${fmtMoney(total)}`;
    totalSpentEl.classList.remove("over", "warn");
    if (budgetTotal > 0) {
      if (total > budgetTotal) totalSpentEl.classList.add("over");
      else if (total > budgetTotal * 0.9) totalSpentEl.classList.add("warn");
    }
  }

  /* ----------------------------------------------------------
     Render: budget alerts
     ---------------------------------------------------------- */
  function renderAlerts(catTotals) {
    const items = [];
    CATEGORIES.forEach((c) => {
      const budget = Number(budgets[c.id] || 0);
      if (budget <= 0) return;
      const spent = catTotals[c.id] || 0;
      const pct = spent / budget;
      if (pct >= 1) {
        items.push(`<div class="alert-item"><strong>${c.label}</strong> is over budget — ${fmtMoney(spent)} of ${fmtMoney(budget)} spent.</div>`);
      } else if (pct >= 0.9) {
        items.push(`<div class="alert-item"><strong>${c.label}</strong> is at ${Math.round(pct * 100)}% of its ${fmtMoney(budget)} budget.</div>`);
      }
    });
    if (items.length) {
      alertList.innerHTML = items.join("");
      alertBanner.hidden = false;
    } else {
      alertBanner.hidden = true;
      alertList.innerHTML = "";
    }
  }

  /* ----------------------------------------------------------
     Render: budgets panel
     ---------------------------------------------------------- */
  function renderBudgets(catTotals) {
    budgetListEl.innerHTML = CATEGORIES.map((c) => {
      const budget = Number(budgets[c.id] || 0);
      const spent = catTotals[c.id] || 0;
      const scale = Math.max(1000, Math.ceil(Math.max(budget, spent) * 2 / 100) * 100);
      let fillColor = "var(--mint)";
      if (budget > 0) {
        if (spent / budget >= 1) fillColor = "var(--red)";
        else if (spent / budget >= 0.9) fillColor = "var(--amber)";
      }
      return `
        <li class="budget-row">
          <div class="budget-row-top">
            <span class="budget-cat"><span class="cat-dot" style="background:${c.color}"></span>${c.label}</span>
            <span class="budget-figures">
              <span class="spent">${fmtMoney(spent)}</span>
              <span class="budget-separator"${budget > 0 ? "" : " hidden"}> / </span>
              <span class="budget-limit-value"${budget > 0 ? "" : " hidden"}>${fmtMoney(budget)}</span>
              <span class="no-budget-note"${budget > 0 ? " hidden" : ""}>no limit</span>
            </span>
          </div>
          <div class="budget-track" role="slider" tabindex="0" aria-label="${c.label} monthly budget" aria-valuemin="0" aria-valuemax="${scale}" aria-valuenow="${budget}" aria-valuetext="${budget > 0 ? fmtMoney(budget) : "No limit"}" data-category="${c.id}" data-scale="${scale}" data-spent="${spent}">
            <div class="budget-fill" style="width:${Math.min(spent / scale, 1) * 100}%; background:${budget > 0 ? fillColor : "var(--line)"}"></div>
            <span class="budget-limit-marker" style="left:${Math.min(budget / scale, 1) * 100}%"></span>
          </div>
        </li>`;
    }).join("");
  }

  /* ----------------------------------------------------------
     Render: ledger table
     ---------------------------------------------------------- */
  let lastAddedId = null;

  function renderLedger(monthExpenses) {
    entryCount.textContent = `${monthExpenses.length} ${monthExpenses.length === 1 ? "entry" : "entries"}`;

    if (!monthExpenses.length) {
      ledgerBody.innerHTML = "";
      ledgerEmpty.hidden = false;
      return;
    }
    ledgerEmpty.hidden = true;

    let running = 0;
    const rows = monthExpenses.map((e) => {
      running += Number(e.amount);
      const c = catById(e.category);
      const isNew = e.id === lastAddedId;
      const d = new Date(e.date + "T00:00:00");
      const dateStr = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      return `
        <tr data-id="${e.id}" class="${isNew ? "row-new" : ""}">
          <td class="col-date">${dateStr}</td>
          <td class="col-desc">${escapeHtml(e.description)}</td>
          <td class="col-cat"><span class="cat-pill"><span class="cat-dot" style="background:${c.color}"></span>${c.label}</span></td>
          <td class="col-amt">${fmtMoney(Number(e.amount))}</td>
          <td class="col-run">${fmtMoney(running)}</td>
          <td class="col-del"><button class="row-delete" aria-label="Delete entry" data-id="${e.id}">✕</button></td>
        </tr>`;
    });
    ledgerBody.innerHTML = rows.join("");
    lastAddedId = null;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* ----------------------------------------------------------
     Charts
     ---------------------------------------------------------- */
  function renderCategoryChart(catTotals) {
    const entries = CATEGORIES
      .map((c) => ({ ...c, value: catTotals[c.id] || 0 }))
      .filter((c) => c.value > 0);

    const chart = $("#categoryChart");
    if (!entries.length) {
      chart.hidden = true;
      categoryEmpty.textContent = "No expenses logged yet this month.";
      categoryEmpty.hidden = false;
      return;
    }
    categoryEmpty.hidden = true;
    chart.hidden = false;

    const total = entries.reduce((sum, entry) => sum + entry.value, 0);
    let offset = 0;
    const segments = entries.map((entry) => {
      const percent = entry.value / total * 100;
      const segment = `
        <circle cx="70" cy="70" r="50" pathLength="100"
          stroke="${entry.hex}"
          stroke-dasharray="${percent} ${100 - percent}"
          stroke-dashoffset="${-offset}"
          tabindex="0" role="img"
          aria-label="${entry.label}: ${fmtMoney(entry.value)}"
          data-tooltip-label="${entry.label}"
          data-tooltip-value="${fmtMoney(entry.value)}">
          <title>${escapeHtml(entry.label)}: ${fmtMoney(entry.value)}</title>
        </circle>`;
      offset += percent;
      return segment;
    }).join("");

    chart.innerHTML = `
      <div class="category-chart-layout">
        <svg class="category-donut" viewBox="0 0 140 140" role="group"
          aria-label="Monthly spending by category, total ${fmtMoney(total)}">
          <circle class="category-donut-track" cx="70" cy="70" r="50"></circle>
          <g transform="rotate(-90 70 70)">${segments}</g>
          <text class="donut-caption" x="70" y="65">TOTAL</text>
          <text class="donut-total" x="70" y="82">${fmtMoney(total)}</text>
        </svg>
        <ul class="chart-legend" aria-label="Category totals">
          ${entries.map((entry) => `
            <li>
              <span class="legend-category">
                <span class="legend-swatch" style="background:${entry.hex}"></span>
                ${escapeHtml(entry.label)}
              </span>
              <span class="legend-value">${fmtMoney(entry.value)}</span>
            </li>`).join("")}
        </ul>
      </div>`;
  }

  function renderTrendChart(monthExpenses) {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const perDay = new Array(daysInMonth).fill(0);
    monthExpenses.forEach((e) => {
      const day = Number(e.date.slice(8, 10));
      perDay[day - 1] += Number(e.amount);
    });

    const chart = $("#trendChart");
    const empty = $("#trendEmpty");
    const maxValue = Math.max(...perDay);
    empty.hidden = monthExpenses.length > 0;

    const left = 44;
    const right = 696;
    const top = 14;
    const bottom = 154;
    const plotHeight = bottom - top;
    const slotWidth = (right - left) / daysInMonth;
    const barWidth = Math.min(14, slotWidth * 0.68);
    const grid = [0, 0.5, 1].map((fraction) => {
      const y = bottom - plotHeight * fraction;
      const tickValue = maxValue * fraction;
      const tickLabel = tickValue >= 1000
        ? `₹${(tickValue / 1000).toFixed(1)}k`
        : `₹${Math.round(tickValue)}`;
      return `
        <line class="trend-gridline" x1="${left}" y1="${y}" x2="${right}" y2="${y}"></line>
        <text class="trend-y-label" x="${left - 6}" y="${y + 3}" text-anchor="end">${tickLabel}</text>`;
    }).join("");
    const bars = perDay.map((value, index) => {
      if (!value) return "";
      const height = Math.max(2, value / maxValue * plotHeight);
      const x = left + index * slotWidth + (slotWidth - barWidth) / 2;
      const y = bottom - height;
      return `
        <rect class="trend-bar" x="${x}" y="${y}" width="${barWidth}" height="${height}" rx="2"
          tabindex="0" role="img"
          aria-label="Day ${index + 1}: ${fmtMoney(value)}"
          data-tooltip-label="Day ${index + 1}"
          data-tooltip-value="${fmtMoney(value)}">
          <title>Day ${index + 1}: ${fmtMoney(value)}</title>
        </rect>`;
    }).join("");
    const labelEvery = Math.ceil(daysInMonth / 7);
    const dayLabels = perDay.map((_, index) => {
      const day = index + 1;
      if (index % labelEvery !== 0 && day !== daysInMonth) return "";
      const x = left + index * slotWidth + slotWidth / 2;
      return `<text class="trend-x-label" x="${x}" y="176" text-anchor="middle">${day}</text>`;
    }).join("");

    chart.innerHTML = `
      <svg class="trend-svg" viewBox="0 0 700 190" preserveAspectRatio="none" role="group"
        aria-label="Daily spending for ${MONTH_NAMES[viewMonth]} ${viewYear}">
        ${grid}
        ${bars}
        ${dayLabels}
      </svg>`;
  }

  function bindChartTooltip(holder, tooltip) {
    function show(point, clientX, clientY) {
      tooltip.textContent = `${point.dataset.tooltipLabel}: ${point.dataset.tooltipValue}`;
      const bounds = holder.getBoundingClientRect();
      const x = Math.max(12, Math.min(bounds.width - 12, clientX - bounds.left));
      const y = Math.max(42, clientY - bounds.top);
      tooltip.style.left = `${x}px`;
      tooltip.style.top = `${y}px`;
      tooltip.hidden = false;
    }

    holder.addEventListener("pointermove", (event) => {
      const point = event.target.closest("[data-tooltip-label]");
      if (!point || !holder.contains(point)) {
        tooltip.hidden = true;
        return;
      }
      show(point, event.clientX, event.clientY);
    });
    holder.addEventListener("pointerleave", () => { tooltip.hidden = true; });
    holder.addEventListener("focusin", (event) => {
      const point = event.target.closest("[data-tooltip-label]");
      if (!point) return;
      const bounds = point.getBoundingClientRect();
      show(point, bounds.left + bounds.width / 2, bounds.top);
    });
    holder.addEventListener("focusout", () => { tooltip.hidden = true; });
  }

  /* ----------------------------------------------------------
     Master render
     ---------------------------------------------------------- */
  function renderAll() {
    const monthExpenses = expensesForMonth(viewYear, viewMonth);
    const catTotals = totalsByCategory(monthExpenses);

    renderHeader(monthExpenses);
    renderAlerts(catTotals);
    renderBudgets(catTotals);
    renderLedger(monthExpenses);
    renderCategoryChart(catTotals);
    renderTrendChart(monthExpenses);
  }

  function initAmbientBackground() {
    const canvas = document.getElementById("ambientBackground");
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    const pointer = { x: -1000, y: -1000 };
    const particles = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      particles.length = 0;
      const count = Math.min(180, Math.max(70, Math.floor((width * height) / 10000)));
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.18,
          vy: (Math.random() - 0.5) * 0.18,
          radius: Math.random() * 1.4 + 0.35,
          alpha: Math.random() * 0.42 + 0.12,
        });
      }
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);

      particles.forEach((particle, index) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x < -10) particle.x = width + 10;
        if (particle.x > width + 10) particle.x = -10;
        if (particle.y < -10) particle.y = height + 10;
        if (particle.y > height + 10) particle.y = -10;

        const dx = particle.x - pointer.x;
        const dy = particle.y - pointer.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > 0 && distance < 120) {
          const force = (120 - distance) / 120;
          particle.x += (dx / distance) * force * 1.2;
          particle.y += (dy / distance) * force * 1.2;
        }

        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(194, 230, 215, ${particle.alpha})`;
        context.fill();

        for (let j = index + 1; j < particles.length; j += 1) {
          const other = particles[j];
          const lineDx = particle.x - other.x;
          const lineDy = particle.y - other.y;
          const lineDistance = Math.sqrt(lineDx * lineDx + lineDy * lineDy);
          if (lineDistance < 105) {
            context.beginPath();
            context.moveTo(particle.x, particle.y);
            context.lineTo(other.x, other.y);
            context.strokeStyle = `rgba(194, 230, 215, ${(1 - lineDistance / 105) * 0.09})`;
            context.lineWidth = 0.6;
            context.stroke();
          }
        }
      });

      animationFrame = window.requestAnimationFrame(draw);
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    }, { passive: true });
    window.addEventListener("pointerleave", () => {
      pointer.x = -1000;
      pointer.y = -1000;
    });

    resize();
    draw();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        window.cancelAnimationFrame(animationFrame);
      } else {
        draw();
      }
    });
  }

  document.querySelectorAll(".panel").forEach((panel) => {
    panel.addEventListener("pointermove", (event) => {
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty("--pointer-x", `${event.clientX - rect.left}px`);
      panel.style.setProperty("--pointer-y", `${event.clientY - rect.top}px`);
    });
  });

  let activeBudgetSlider = null;
  function setBudgetFromSlider(slider, requestedValue) {
    const category = slider.dataset.category;
    const scale = Number(slider.dataset.scale);
    const step = Math.max(10, Math.round(scale / 100));
    const value = Math.max(0, Math.min(scale, Math.round(requestedValue / step) * step));
    budgets[category] = value;

    const row = slider.closest(".budget-row");
    const spent = Number(slider.dataset.spent);
    const fill = row.querySelector(".budget-fill");
    fill.style.width = `${Math.min(spent / scale, 1) * 100}%`;
    fill.style.background = value > 0 && spent / value >= 1
      ? "var(--red)"
      : value > 0 && spent / value >= 0.9
        ? "var(--amber)"
        : value > 0 ? "var(--mint)" : "var(--line)";
    row.querySelector(".budget-limit-marker").style.left = `${value / scale * 100}%`;
    row.querySelector(".budget-limit-value").textContent = fmtMoney(value);
    row.querySelector(".budget-limit-value").hidden = value <= 0;
    row.querySelector(".budget-separator").hidden = value <= 0;
    row.querySelector(".no-budget-note").hidden = value > 0;
    slider.setAttribute("aria-valuenow", String(value));
    slider.setAttribute("aria-valuetext", value > 0 ? fmtMoney(value) : "No limit");
  }

  function budgetValueAtPointer(slider, clientX) {
    const bounds = slider.getBoundingClientRect();
    const position = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
    return position * Number(slider.dataset.scale);
  }

  function commitBudgetSlider() {
    if (!activeBudgetSlider) return;
    saveBudgets(budgets);
    const monthExpenses = expensesForMonth(viewYear, viewMonth);
    renderHeader(monthExpenses);
    renderAlerts(totalsByCategory(monthExpenses));
    activeBudgetSlider = null;
  }

  budgetListEl.addEventListener("pointerdown", (event) => {
    const slider = event.target.closest(".budget-track");
    if (!slider || event.button !== 0) return;
    event.preventDefault();
    activeBudgetSlider = slider;
    slider.setPointerCapture(event.pointerId);
    setBudgetFromSlider(slider, budgetValueAtPointer(slider, event.clientX));
  });

  budgetListEl.addEventListener("pointermove", (event) => {
    if (!activeBudgetSlider || !activeBudgetSlider.hasPointerCapture(event.pointerId)) return;
    setBudgetFromSlider(activeBudgetSlider, budgetValueAtPointer(activeBudgetSlider, event.clientX));
  });

  budgetListEl.addEventListener("pointerup", (event) => {
    if (activeBudgetSlider?.hasPointerCapture(event.pointerId)) {
      activeBudgetSlider.releasePointerCapture(event.pointerId);
      commitBudgetSlider();
    }
  });

  budgetListEl.addEventListener("pointercancel", commitBudgetSlider);

  budgetListEl.addEventListener("keydown", (event) => {
    const slider = event.target.closest(".budget-track");
    if (!slider) return;
    const current = Number(budgets[slider.dataset.category] || 0);
    const scale = Number(slider.dataset.scale);
    const step = Math.max(10, Math.round(scale / 100));
    let next;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = current + step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = current - step;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = scale;
    else return;
    event.preventDefault();
    setBudgetFromSlider(slider, next);
    saveBudgets(budgets);
    const monthExpenses = expensesForMonth(viewYear, viewMonth);
    renderHeader(monthExpenses);
    renderAlerts(totalsByCategory(monthExpenses));
  });

  /* ----------------------------------------------------------
     Events
     ---------------------------------------------------------- */
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const amount = parseFloat(amountInput.value);
    if (!amount || amount <= 0) return;

    const entry = {
      id: uid(),
      date: dateInput.value || toLocalDateString(new Date()),
      category: categorySelect.value,
      description: descInput.value.trim() || "Untitled",
      amount,
    };
    expenses.push(entry);
    saveExpenses(expenses);
    lastAddedId = entry.id;

    const d = new Date(entry.date + "T00:00:00");
    viewYear = d.getFullYear();
    viewMonth = d.getMonth();

    form.reset();
    setDefaultDate();
    renderAll();
  });

  ledgerBody.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".row-delete");
    if (!btn) return;
    const id = btn.dataset.id;
    expenses = expenses.filter((e) => e.id !== id);
    saveExpenses(expenses);
    renderAll();
  });

  $("#prevMonth").addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderAll();
  });
  $("#nextMonth").addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderAll();
  });

  /* ----------------------------------------------------------
     Budget dialog
     ---------------------------------------------------------- */
  $("#editBudgets").addEventListener("click", () => {
    budgetFields.innerHTML = CATEGORIES.map((c) => `
      <div class="budget-field-row">
        <label for="bud-${c.id}"><span class="cat-dot" style="background:${c.color}"></span>${c.label}</label>
        <input type="number" min="0" step="1" id="bud-${c.id}" value="${Number(budgets[c.id] || 0)}" />
      </div>
    `).join("");
    budgetDialog.showModal();
  });

  $("#cancelBudgets").addEventListener("click", () => budgetDialog.close());

  budgetForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    CATEGORIES.forEach((c) => {
      const el = document.getElementById(`bud-${c.id}`);
      budgets[c.id] = el ? Math.max(0, parseFloat(el.value) || 0) : 0;
    });
    saveBudgets(budgets);
    budgetDialog.close();
    renderAll();
  });

  /* ----------------------------------------------------------
     Boot
     ---------------------------------------------------------- */
  populateCategorySelect();
  setDefaultDate();
  renderAll();
  bindChartTooltip($("#categoryChartHolder"), $("#categoryTooltip"));
  bindChartTooltip($("#trendChartHolder"), $("#trendTooltip"));
  initAmbientBackground();
})();

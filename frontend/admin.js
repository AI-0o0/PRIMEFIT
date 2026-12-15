// Admin dashboard: loads /api/admin/stats and renders full or orders-only view.

const dashboardStatus = document.querySelector("#dashboard-status");
const dashboardRefresh = document.querySelector("#dashboard-refresh");
const kpiGrid = document.querySelector("#kpi-grid");
const chartGrid = document.querySelector("#dashboard-chart-grid");
const chartTitle = document.querySelector("#chart-title");
const chartSubtitle = document.querySelector("#chart-subtitle");
const statsChart = document.querySelector("#stats-chart");
const lowStockPanel = document.querySelector("#low-stock-panel");
const lowStockSubtitle = document.querySelector("#low-stock-subtitle");
const lowStockList = document.querySelector("#low-stock-list");
const recentOrdersWrap = document.querySelector("#recent-orders");
const dashboardIntro = document.querySelector("#dashboard-intro");

const adminCurrency = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

const adminDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

const adminDateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit"
});

function formatAdminPrice(value) {
  return adminCurrency.format(Number(value) || 0);
}

function formatAdminDate(value, withTime) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return withTime ? adminDateTimeFormat.format(date) : adminDateFormat.format(date);
}

function formatCompactNumber(value) {
  const number = Number(value) || 0;
  if (Math.abs(number) >= 1000000) return (number / 1000000).toFixed(1).replace(/\.0$/, "") + "m";
  if (Math.abs(number) >= 1000) return (number / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return String(Math.round(number));
}

function renderKpis(stats) {
  kpiGrid.replaceChildren();
  const kpis = stats.kpis || {};
  const cards = stats.view === "orders"
    ? [
        { label: "Orders today", value: kpis.ordersToday, note: "Placed since midnight" },
        { label: "Pending orders", value: kpis.pendingOrders, note: "Waiting to be confirmed" },
        { label: "Total orders", value: kpis.totalOrders, note: "All time" },
        { label: "Delivered orders", value: kpis.deliveredOrders, note: "Completed" }
      ]
    : [
        { label: "Total revenue", value: formatAdminPrice(kpis.totalRevenue), note: "Excludes cancelled orders", accent: true },
        { label: "Orders today", value: kpis.ordersToday, note: "Placed since midnight" },
        { label: "Total products", value: kpis.totalProducts, note: "Products in catalog" },
        { label: "Registered users", value: kpis.registeredUsers, note: "Customer accounts" }
      ];

  for (const card of cards) {
    const article = document.createElement("article");
    article.className = "admin-kpi" + (card.accent ? " admin-kpi-accent" : "");
    const label = document.createElement("span");
    label.className = "admin-kpi-label";
    label.textContent = card.label;
    const value = document.createElement("strong");
    value.className = "admin-kpi-value";
    value.textContent = String(card.value ?? 0);
    const note = document.createElement("span");
    note.className = "admin-kpi-note";
    note.textContent = card.note;
    article.append(label, value, note);
    kpiGrid.append(article);
  }
}

function formatChartAxis(value, valueKey) {
  if (valueKey === "revenue") return formatCompactNumber(value);
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function renderStatsChart(series, valueKey, formatValue) {
  statsChart.replaceChildren();
  if (!Array.isArray(series) || !series.length) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = "No chart data yet.";
    statsChart.append(empty);
    return;
  }

  const width = 720;
  const height = 230;
  const pad = { top: 18, right: 14, bottom: 30, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const values = series.map(function (point) { return Number(point[valueKey]) || 0; });
  const max = Math.max.apply(null, values.concat([0]));
  const ceiling = max > 0 ? max : 1;
  const x = function (index) {
    return series.length <= 1 ? pad.left : pad.left + (index / (series.length - 1)) * plotW;
  };
  const y = function (value) {
    return pad.top + plotH - (value / ceiling) * plotH;
  };

  const gridLines = [0, 0.5, 1].map(function (ratio) {
    const lineY = pad.top + plotH - ratio * plotH;
    const labelValue = ceiling * ratio;
    return '<line class="admin-chart-grid" x1="' + pad.left + '" y1="' + lineY.toFixed(1) +
      '" x2="' + (width - pad.right) + '" y2="' + lineY.toFixed(1) + '"/>' +
      '<text class="admin-chart-label" x="' + (pad.left - 8) + '" y="' + (lineY + 3).toFixed(1) +
      '" text-anchor="end">' + formatChartAxis(labelValue, valueKey) + '</text>';
  }).join("");

  const points = series.map(function (point, index) {
    return [x(index), y(Number(point[valueKey]) || 0)];
  });
  const linePath = points.map(function (point, index) {
    return (index ? "L" : "M") + point[0].toFixed(1) + " " + point[1].toFixed(1);
  }).join(" ");
  const areaPath = linePath + " L " + x(series.length - 1).toFixed(1) + " " + (pad.top + plotH).toFixed(1) +
    " L " + pad.left.toFixed(1) + " " + (pad.top + plotH).toFixed(1) + " Z";

  const labelIndexes = [0, 6, 12, 18, 24, series.length - 1];
  const xLabels = Array.from(new Set(labelIndexes)).filter(function (index) {
    return index >= 0 && index < series.length;
  }).map(function (index) {
    return '<text class="admin-chart-label" x="' + x(index).toFixed(1) + '" y="' + (height - 8) +
      '" text-anchor="middle">' + String(series[index].date || "").slice(5) + '</text>';
  }).join("");

  const dots = series.map(function (point, index) {
    const pointValue = Number(point[valueKey]) || 0;
    const dateLabel = String(point.date || "");
    return '<circle class="admin-chart-dot" cx="' + points[index][0].toFixed(1) + '" cy="' +
      points[index][1].toFixed(1) + '" r="3"><title>' + dateLabel + ": " +
      formatValue(pointValue) + '</title></circle>';
  }).join("");

  statsChart.innerHTML = '<svg viewBox="0 0 ' + width + " " + height +
    '" role="img" aria-label="' + chartTitle.textContent.replace(/"/g, "&quot;") + '">' +
    gridLines +
    '<path class="admin-chart-area" d="' + areaPath + '"/>' +
    '<path class="admin-chart-line" d="' + linePath + '"/>' +
    dots + xLabels + '</svg>';
}

function renderLowStock(stats) {
  if (!lowStockPanel || !lowStockList) return;
  const items = Array.isArray(stats.lowStock) ? stats.lowStock : [];
  if (lowStockSubtitle) {
    const threshold = stats.lowStockThreshold ?? 5;
    lowStockSubtitle.textContent = "Products with " + threshold + " or fewer units left.";
  }
  lowStockList.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = "All products are above the low-stock threshold.";
    lowStockList.append(empty);
    return;
  }
  const list = document.createElement("ul");
  list.className = "admin-list";
  for (const item of items) {
    const row = document.createElement("li");
    row.className = "admin-list-row";
    const main = document.createElement("div");
    main.className = "admin-list-main";
    const title = document.createElement("span");
    title.className = "admin-list-title";
    title.textContent = item.name;
    const sub = document.createElement("span");
    sub.className = "admin-list-sub";
    sub.textContent = (item.category || "Uncategorized") + " · " + formatAdminPrice(item.price);
    main.append(title, sub);
    const badge = document.createElement("span");
    badge.className = "admin-badge " + (item.stock <= 0 ? "admin-badge-muted" : "admin-badge-accent");
    badge.textContent = item.stock <= 0 ? "Out of stock" : item.stock + " left";
    row.append(main, badge);
    list.append(row);
  }
  lowStockList.append(list);
}

function renderRecentOrders(orders) {
  recentOrdersWrap.replaceChildren();
  if (!Array.isArray(orders) || !orders.length) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = "No orders yet.";
    recentOrdersWrap.append(empty);
    return;
  }

  const table = document.createElement("table");
  table.className = "admin-table";
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of ["Order", "Customer", "Items", "Total", "Status", "Date"]) {
    const th = document.createElement("th");
    th.textContent = label;
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement("tbody");
  for (const order of orders) {
    const row = document.createElement("tr");

    const idCell = document.createElement("td");
    idCell.className = "admin-cell-strong";
    idCell.textContent = "#" + String(order.id || "").slice(-6).toUpperCase();
    row.append(idCell);

    const customerCell = document.createElement("td");
    customerCell.textContent = order.fullName || "Guest";
    row.append(customerCell);

    const itemsCell = document.createElement("td");
    itemsCell.textContent = String(order.itemCount ?? 0);
    row.append(itemsCell);

    const totalCell = document.createElement("td");
    totalCell.className = "admin-cell-strong";
    totalCell.textContent = formatAdminPrice(order.totalPrice);
    row.append(totalCell);

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = "admin-status";
    status.dataset.status = order.status || "pending";
    status.textContent = order.status || "pending";
    statusCell.append(status);
    row.append(statusCell);

    const dateCell = document.createElement("td");
    dateCell.className = "admin-cell-muted";
    dateCell.textContent = formatAdminDate(order.createdAt, true);
    row.append(dateCell);

    tbody.append(row);
  }
  table.append(tbody);
  recentOrdersWrap.append(table);
}

function renderDashboard(stats) {
  const ordersOnly = stats.view === "orders";
  if (dashboardIntro) {
    dashboardIntro.textContent = ordersOnly
      ? "Orders-focused overview for the support team."
      : "A quick snapshot of store performance, orders and stock.";
  }
  renderKpis(stats);
  if (ordersOnly) {
    if (chartGrid) chartGrid.classList.add("admin-grid-single");
    if (lowStockPanel) lowStockPanel.hidden = true;
    if (chartTitle) chartTitle.textContent = "Orders — last 30 days";
    if (chartSubtitle) chartSubtitle.textContent = "Daily orders placed in the store.";
    renderStatsChart(stats.ordersChart, "orders", function (value) { return value + " orders"; });
  } else {
    if (chartGrid) chartGrid.classList.remove("admin-grid-single");
    if (lowStockPanel) lowStockPanel.hidden = false;
    if (chartTitle) chartTitle.textContent = "Revenue — last 30 days";
    if (chartSubtitle) chartSubtitle.textContent = "Daily revenue excluding cancelled orders.";
    renderStatsChart(stats.revenueChart, "revenue", formatAdminPrice);
    renderLowStock(stats);
  }
  renderRecentOrders(stats.recentOrders);
}

async function loadAdminDashboard() {
  dashboardStatus.textContent = "Loading dashboard…";
  if (dashboardRefresh) dashboardRefresh.disabled = true;
  try {
    const stats = await request("/api/admin/stats");
    renderDashboard(stats);
    dashboardStatus.textContent = "";
  } catch (error) {
    dashboardStatus.textContent = error.status === 403
      ? "You do not have permission to view the dashboard."
      : error.message;
  } finally {
    if (dashboardRefresh) dashboardRefresh.disabled = false;
  }
}

(async function initDashboard() {
  const user = await initAdminShell("dashboard", "Dashboard");
  if (!user) return;
  if (dashboardRefresh) dashboardRefresh.addEventListener("click", loadAdminDashboard);
  await loadAdminDashboard();
})();

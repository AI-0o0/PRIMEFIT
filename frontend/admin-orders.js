// Admin orders: list, filter tabs, expandable line items and status updates.

const ORDERS_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const ORDERS_STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

const ordersTbody = document.querySelector("#orders-tbody");
const ordersStatus = document.querySelector("#orders-status");
const ordersSummary = document.querySelector("#orders-summary");
const ordersRefresh = document.querySelector("#orders-refresh");
const orderTabs = document.querySelector("#order-tabs");

const ordersCurrency = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

const ordersDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit"
});

const expandedOrders = new Set();
let adminOrders = [];
let activeOrderFilter = "";

function formatOrderPrice(value) {
  return ordersCurrency.format(Number(value) || 0);
}

function formatOrderDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return ordersDateFormat.format(date);
}

function orderStatusLabel(status) {
  return ORDERS_STATUS_LABELS[status] || String(status || "pending");
}

function shortOrderId(id) {
  return "#" + String(id || "").slice(-6).toUpperCase();
}

function orderItemCount(order) {
  return (order.items || []).reduce(function (sum, item) {
    return sum + (Number(item.quantity) || 0);
  }, 0);
}

function updateOrderCounts() {
  const counts = { all: adminOrders.length };
  for (const status of ORDERS_STATUSES) counts[status] = 0;
  for (const order of adminOrders) {
    const status = order.status || "pending";
    if (counts[status] === undefined) counts[status] = 0;
    counts[status] += 1;
  }
  for (const badge of orderTabs.querySelectorAll("[data-count]")) {
    const key = badge.dataset.count;
    badge.textContent = String(counts[key] || 0);
  }
}

function buildOrderDetails(order) {
  const wrap = document.createElement("div");
  wrap.className = "admin-order-details";

  const meta = document.createElement("div");
  meta.className = "admin-order-meta";
  for (const [label, value] of [
    ["Email", order.email || "—"],
    ["Address", order.address || "—"],
    ["Payment", order.paymentMethod || "—"]
  ]) {
    const item = document.createElement("div");
    item.className = "admin-order-meta-item";
    const name = document.createElement("span");
    name.className = "admin-order-meta-label";
    name.textContent = label;
    const text = document.createElement("span");
    text.className = "admin-order-meta-value";
    text.textContent = value;
    item.append(name, text);
    meta.append(item);
  }
  wrap.append(meta);

  const table = document.createElement("table");
  table.className = "admin-table admin-order-items";
  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of ["Item", "Quantity", "Unit price", "Line total"]) {
    const th = document.createElement("th");
    th.textContent = label;
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement("tbody");
  for (const item of order.items || []) {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    nameCell.className = "admin-cell-strong";
    nameCell.textContent = item.name || "Product";
    row.append(nameCell);

    const qtyCell = document.createElement("td");
    qtyCell.textContent = String(item.quantity || 0);
    row.append(qtyCell);

    const priceCell = document.createElement("td");
    priceCell.textContent = formatOrderPrice(item.price);
    row.append(priceCell);

    const totalCell = document.createElement("td");
    totalCell.className = "admin-cell-strong";
    totalCell.textContent = formatOrderPrice((Number(item.price) || 0) * (Number(item.quantity) || 0));
    row.append(totalCell);
    tbody.append(row);
  }
  table.append(tbody);
  wrap.append(table);

  const foot = document.createElement("p");
  foot.className = "admin-order-total";
  foot.textContent = "Order total: " + formatOrderPrice(order.totalPrice);
  wrap.append(foot);
  return wrap;
}

function renderOrderRow(order) {
  const status = order.status || "pending";
  const row = document.createElement("tr");
  row.dataset.orderId = order._id;

  const idCell = document.createElement("td");
  idCell.className = "admin-cell-strong";
  const idText = document.createElement("span");
  idText.textContent = shortOrderId(order._id);
  idText.title = order._id;
  const expandButton = document.createElement("button");
  expandButton.type = "button";
  expandButton.className = "admin-expand-button";
  const isExpanded = expandedOrders.has(order._id);
  expandButton.setAttribute("aria-expanded", isExpanded ? "true" : "false");
  expandButton.setAttribute("aria-label", (isExpanded ? "Hide" : "View") + " items for order " + shortOrderId(order._id));
  expandButton.textContent = isExpanded ? "Hide items" : "View items";
  expandButton.addEventListener("click", function () {
    if (expandedOrders.has(order._id)) expandedOrders.delete(order._id);
    else expandedOrders.add(order._id);
    renderOrders();
  });
  idCell.append(idText, expandButton);

  const customerCell = document.createElement("td");
  customerCell.className = "admin-cell-strong";
  customerCell.textContent = order.fullName || "Guest";

  const phoneCell = document.createElement("td");
  phoneCell.textContent = order.phone || "—";

  const cityCell = document.createElement("td");
  cityCell.textContent = order.city || "—";

  const itemsCell = document.createElement("td");
  itemsCell.textContent = String(orderItemCount(order));

  const totalCell = document.createElement("td");
  totalCell.className = "admin-cell-strong";
  totalCell.textContent = formatOrderPrice(order.totalPrice);

  const paymentCell = document.createElement("td");
  paymentCell.textContent = order.paymentMethod || "—";

  const dateCell = document.createElement("td");
  dateCell.className = "admin-cell-muted";
  dateCell.textContent = formatOrderDate(order.createdAt);

  const statusCell = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = "admin-status";
  badge.dataset.status = status;
  badge.textContent = orderStatusLabel(status);
  statusCell.append(badge);

  const updateCell = document.createElement("td");
  const select = document.createElement("select");
  select.className = "admin-status-select";
  select.setAttribute("aria-label", "Status for order " + shortOrderId(order._id));
  select.dataset.orderId = order._id;
  for (const optionStatus of ORDERS_STATUSES) {
    const option = new Option(orderStatusLabel(optionStatus), optionStatus);
    if (optionStatus === status) option.selected = true;
    select.add(option);
  }
  select.addEventListener("change", function () {
    updateOrderStatus(order, select);
  });
  updateCell.append(select);

  row.append(idCell, customerCell, phoneCell, cityCell, itemsCell, totalCell, paymentCell, dateCell, statusCell, updateCell);

  const fragment = document.createDocumentFragment();
  fragment.append(row);
  if (isExpanded) {
    const detailsRow = document.createElement("tr");
    detailsRow.className = "admin-order-details-row";
    const detailsCell = document.createElement("td");
    detailsCell.colSpan = 10;
    detailsCell.append(buildOrderDetails(order));
    detailsRow.append(detailsCell);
    fragment.append(detailsRow);
  }
  return fragment;
}

function filteredOrders() {
  return adminOrders.filter(function (order) {
    return !activeOrderFilter || (order.status || "pending") === activeOrderFilter;
  });
}

function ordersEmptyState(title, message, actionLabel, onAction) {
  const ui = window.PrimeFitUI;
  if (!ui) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = message;
    return empty;
  }
  return ui.emptyState({ icon: "orders", title: title, message: message, actionLabel: actionLabel, onAction: onAction });
}

function exportOrdersCsv() {
  const ui = window.PrimeFitUI;
  if (!ui) return;
  const rows = [["Order", "Customer", "Phone", "City", "Items", "Total", "Payment", "Date", "Status"]];
  for (const order of filteredOrders()) {
    rows.push([
      order._id,
      order.fullName || "Guest",
      order.phone || "",
      order.city || "",
      orderItemCount(order),
      order.totalPrice,
      order.paymentMethod || "",
      formatOrderDate(order.createdAt),
      orderStatusLabel(order.status || "pending")
    ]);
  }
  ui.downloadCsv("primefit-orders.csv", rows);
  ui.toast("Exported " + (rows.length - 1) + " order" + (rows.length === 2 ? "" : "s") + " to CSV.", { type: "success" });
}

function renderOrders() {
  updateOrderCounts();
  ordersTbody.replaceChildren();

  const filtered = filteredOrders();

  const total = adminOrders.length;
  ordersSummary.textContent = "Showing " + filtered.length + " of " + total + " order" + (total === 1 ? "" : "s") +
    (activeOrderFilter ? " (" + orderStatusLabel(activeOrderFilter) + ")" : "") + ".";

  for (const tab of orderTabs.querySelectorAll(".admin-tab")) {
    tab.setAttribute("aria-selected", tab.dataset.status === activeOrderFilter ? "true" : "false");
  }

  if (!filtered.length) {
    const emptyRow = ordersTbody.insertRow();
    const emptyCell = emptyRow.insertCell();
    emptyCell.colSpan = 10;
    if (total) {
      emptyCell.append(ordersEmptyState(
        "No orders in this status",
        "Switch back to All orders or pick another status to keep reviewing.",
        "Show all orders",
        function () { activeOrderFilter = ""; renderOrders(); }
      ));
    } else {
      emptyCell.append(ordersEmptyState(
        "No orders yet",
        "New customer orders will appear here as soon as checkout is completed.",
        "Refresh orders",
        loadOrders
      ));
    }
    return;
  }

  for (const order of filtered) {
    ordersTbody.append(renderOrderRow(order));
  }
}

async function loadOrders() {
  const ui = window.PrimeFitUI;
  ordersStatus.textContent = "";
  ordersSummary.textContent = "";
  if (ui) ui.tableSkeleton(ordersTbody, 10, 5);
  if (ordersRefresh) ordersRefresh.disabled = true;
  try {
    const orders = await request("/api/orders");
    adminOrders = Array.isArray(orders) ? orders : [];
    renderOrders();
  } catch (error) {
    ordersTbody.replaceChildren();
    ordersSummary.textContent = "Unable to load orders.";
    ordersStatus.textContent = error.status === 403
      ? "You do not have permission to view orders."
      : error.message;
    if (ui) ui.toast(ordersStatus.textContent, { type: "error" });
  } finally {
    if (ordersRefresh) ordersRefresh.disabled = false;
  }
}

async function updateOrderStatus(order, select) {
  const ui = window.PrimeFitUI;
  const previousStatus = order.status || "pending";
  const nextStatus = select.value;
  if (nextStatus === previousStatus) return;

  if (nextStatus === "cancelled") {
    const confirmed = await ui.confirm({
      tone: "danger",
      title: "Cancel order " + shortOrderId(order._id) + "?",
      message: "The order will be marked as cancelled and its reserved stock will be returned to the catalog. This cannot be undone.",
      confirmLabel: "Cancel order",
      cancelLabel: "Keep order"
    });
    if (!confirmed) {
      select.value = previousStatus;
      return;
    }
  }

  select.disabled = true;
  ordersStatus.textContent = "Updating order " + shortOrderId(order._id) + "…";
  try {
    const updated = await request("/api/orders/" + order._id + "/status", "PUT", { status: nextStatus });
    const index = adminOrders.findIndex(function (item) { return item._id === order._id; });
    if (index !== -1) adminOrders[index] = updated;
    renderOrders();
    const message = nextStatus === "cancelled"
      ? "Order " + shortOrderId(order._id) + " cancelled. Reserved stock restored."
      : "Order " + shortOrderId(order._id) + " marked as " + orderStatusLabel(nextStatus).toLowerCase() + ".";
    ordersStatus.textContent = message;
    if (ui) ui.toast(message, { type: nextStatus === "cancelled" ? "warning" : "success" });
  } catch (error) {
    select.value = previousStatus;
    select.disabled = false;
    ordersStatus.textContent = error.message || "Could not update the order status.";
    if (ui) ui.toast(ordersStatus.textContent, { type: "error" });
  }
}

(async function initOrdersPage() {
  const user = await initAdminShell("orders", "Orders");
  if (!user) return;

  orderTabs.addEventListener("click", function (event) {
    const tab = event.target.closest(".admin-tab");
    if (!tab) return;
    activeOrderFilter = tab.dataset.status || "";
    renderOrders();
  });
  if (ordersRefresh) ordersRefresh.addEventListener("click", loadOrders);
  const exportButton = document.querySelector("#orders-export");
  if (exportButton) exportButton.addEventListener("click", exportOrdersCsv);

  await loadOrders();
})();

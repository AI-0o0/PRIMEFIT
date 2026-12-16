const accountApp = document.querySelector("#account-app");
const accountPageStatus = document.querySelector("#account-page-status");
const accountIdentity = document.querySelector("#account-identity");
const accountOrdersList = document.querySelector("#account-orders-list");
const accountOrdersEmpty = document.querySelector("#account-orders-empty");
const accountOrdersSummary = document.querySelector("#account-orders-summary");
const accountOrdersStatus = document.querySelector("#account-orders-status");
const accountOrdersRefresh = document.querySelector("#account-orders-refresh");
const accountProfileForm = document.querySelector("#account-profile-form");
const accountPasswordForm = document.querySelector("#account-password-form");
const accountProfileStatus = document.querySelector("#account-profile-status");
const accountPasswordStatus = document.querySelector("#account-password-status");
const accountThemeStatus = document.querySelector("#account-theme-status");
const accountThemeInputs = document.querySelectorAll('input[name="account-theme"]');
const accountLogout = document.querySelector("#account-logout");

const ACCOUNT_THEME_MESSAGES = {
  auto: "Appearance set to Auto. PrimeFit follows your device light or dark setting.",
  light: "Appearance set to Light for this device.",
  dark: "Appearance set to Dark for this device."
};

const ACCOUNT_STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled"
};
const ACCOUNT_ORDER_STEPS = ["pending", "confirmed", "shipped", "delivered"];
const accountCurrency = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});
const accountDateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short"
});

let currentAccountUser = null;
let customerOrders = [];
const expandedAccountOrders = new Set();

function accountPrice(value) {
  return accountCurrency.format(Number(value) || 0);
}

function accountDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : accountDateFormat.format(date);
}

function accountStatusLabel(status) {
  return ACCOUNT_STATUS_LABELS[status] || String(status || "pending");
}

function setAccountMessage(element, message, state) {
  element.textContent = message || "";
  if (state) element.dataset.state = state;
  else delete element.dataset.state;
}

function accountUi() {
  return window.PrimeFitUI || null;
}

function showAccountToast(message, type) {
  const ui = accountUi();
  if (ui) ui.toast(message, { type: type || "info" });
}

function buildAccountOrdersEmptyState() {
  const ui = accountUi();
  if (!ui) return;
  accountOrdersEmpty.replaceChildren(ui.emptyState({
    icon: "orders",
    title: "No orders yet",
    message: "Your completed orders will appear here with their delivery progress.",
    actionLabel: "Browse products",
    href: "products.html"
  }));
}

function showAccountOrderSkeletons() {
  const ui = accountUi();
  accountOrdersList.replaceChildren();
  if (!ui) return;
  for (let index = 0; index < 2; index += 1) {
    const order = document.createElement("div");
    order.className = "ui-skeleton-order";
    order.setAttribute("aria-hidden", "true");
    for (let line = 0; line < 3; line += 1) {
      const bar = document.createElement("span");
      bar.className = "ui-skeleton ui-skeleton-line";
      order.append(bar);
    }
    accountOrdersList.append(order);
  }
  accountOrdersList.setAttribute("aria-busy", "true");
}

function fillAccountProfile(user) {
  for (const field of ["name", "email", "phone", "city", "address"]) {
    accountProfileForm.elements[field].value = user[field] || "";
  }
  accountProfileForm.elements.currentPassword.value = "";
}

function updateAccountIdentity() {
  accountIdentity.textContent = currentAccountUser.name + " · " + currentAccountUser.email;
}

function syncAccountThemeChoice() {
  const preference = window.PrimeFitTheme ? window.PrimeFitTheme.get() : "auto";
  for (const input of accountThemeInputs) {
    input.checked = input.value === preference;
  }
}

function saveAccountTheme(preference) {
  const next = window.PrimeFitTheme ? window.PrimeFitTheme.set(preference) : "auto";
  syncAccountThemeChoice();
  setAccountMessage(accountThemeStatus, ACCOUNT_THEME_MESSAGES[next], "success");
  showAccountToast(ACCOUNT_THEME_MESSAGES[next], "info");
}

function buildAccountTrack(status) {
  const track = document.createElement("ol");
  track.className = "account-order-track";
  track.dataset.orderTrack = "";
  track.dataset.currentStatus = status;

  if (status === "cancelled") {
    const cancelled = document.createElement("li");
    cancelled.className = "account-track-step account-track-cancelled";
    const dot = document.createElement("span");
    dot.className = "account-track-dot";
    dot.setAttribute("aria-hidden", "true");
    const label = document.createElement("strong");
    label.textContent = "Cancelled";
    const note = document.createElement("small");
    note.textContent = "Reserved stock was returned to the catalog.";
    cancelled.append(dot, label, note);
    track.append(cancelled);
    return track;
  }

  const currentIndex = Math.max(0, ACCOUNT_ORDER_STEPS.indexOf(status));
  ACCOUNT_ORDER_STEPS.forEach(function (step, index) {
    const item = document.createElement("li");
    item.className = "account-track-step";
    item.dataset.state = index < currentIndex ? "complete" : index === currentIndex ? "current" : "upcoming";
    item.dataset.step = step;
    const dot = document.createElement("span");
    dot.className = "account-track-dot";
    dot.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "account-track-label";
    label.textContent = ACCOUNT_STATUS_LABELS[step];
    item.append(dot, label);
    track.append(item);
  });
  return track;
}

function buildAccountOrderDetails(order) {
  const details = document.createElement("div");
  details.className = "account-order-details";
  details.id = "account-order-details-" + order._id;
  details.hidden = !expandedAccountOrders.has(order._id);

  const grid = document.createElement("div");
  grid.className = "account-order-details-grid";

  const itemsSection = document.createElement("section");
  const itemsTitle = document.createElement("h4");
  itemsTitle.textContent = "Line items";
  const list = document.createElement("ul");
  list.className = "account-line-items";
  for (const item of order.items || []) {
    const row = document.createElement("li");
    row.className = "account-line-item";
    const name = document.createElement("span");
    name.textContent = item.name || "Product";
    const quantity = document.createElement("small");
    quantity.textContent = "Qty " + (Number(item.quantity) || 0) + " × " + accountPrice(item.price);
    const total = document.createElement("strong");
    total.textContent = accountPrice((Number(item.price) || 0) * (Number(item.quantity) || 0));
    row.append(name, quantity, total);
    list.append(row);
  }
  itemsSection.append(itemsTitle, list);

  const addressSection = document.createElement("section");
  const addressTitle = document.createElement("h4");
  addressTitle.textContent = "Delivery address";
  const address = document.createElement("div");
  address.className = "account-address";
  for (const value of [
    order.fullName || "—",
    [order.address, order.city].filter(Boolean).join(", ") || "—",
    order.phone || "—",
    order.email || "—"
  ]) {
    const line = document.createElement("p");
    line.textContent = value;
    address.append(line);
  }
  addressSection.append(addressTitle, address);
  grid.append(itemsSection, addressSection);
  details.append(grid);
  return details;
}

function buildAccountOrder(order) {
  const status = order.status || "pending";
  const expanded = expandedAccountOrders.has(order._id);
  const article = document.createElement("article");
  article.className = "account-order";
  article.dataset.orderId = order._id;

  const top = document.createElement("div");
  top.className = "account-order-top";
  const heading = document.createElement("div");
  const title = document.createElement("h3");
  title.className = "account-order-id";
  title.textContent = "Order #" + order._id;
  const date = document.createElement("p");
  date.className = "account-order-date";
  date.textContent = accountDate(order.createdAt);
  heading.append(title, date);
  const badge = document.createElement("span");
  badge.className = "account-status";
  badge.dataset.status = status;
  badge.textContent = accountStatusLabel(status);
  top.append(heading, badge);

  const summary = document.createElement("p");
  summary.className = "account-order-items-summary";
  summary.textContent = (order.items || []).map(function (item) {
    return (item.name || "Product") + " × " + (Number(item.quantity) || 0);
  }).join(" · ") || "No items";

  const meta = document.createElement("div");
  meta.className = "account-order-meta";
  const total = document.createElement("span");
  total.textContent = "Total: ";
  const totalValue = document.createElement("strong");
  totalValue.textContent = accountPrice(order.totalPrice);
  total.append(totalValue);
  const payment = document.createElement("span");
  payment.textContent = "Payment: " + (order.paymentMethod || "—");
  meta.append(total, payment);

  const actions = document.createElement("div");
  actions.className = "account-order-actions";
  const expand = document.createElement("button");
  expand.type = "button";
  expand.className = "store-button account-order-expand";
  expand.textContent = expanded ? "Hide details" : "View details";
  expand.setAttribute("aria-expanded", expanded ? "true" : "false");
  expand.setAttribute("aria-controls", "account-order-details-" + order._id);
  expand.addEventListener("click", function () {
    if (expandedAccountOrders.has(order._id)) expandedAccountOrders.delete(order._id);
    else expandedAccountOrders.add(order._id);
    renderAccountOrders();
  });
  actions.append(expand);

  if (status === "pending" || status === "confirmed") {
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "store-button account-cancel-order";
    cancel.textContent = "Cancel order";
    cancel.addEventListener("click", function () { cancelAccountOrder(order, cancel); });
    actions.append(cancel);
  }

  article.append(top, summary, meta, buildAccountTrack(status), actions, buildAccountOrderDetails(order));
  return article;
}

function renderAccountOrders() {
  accountOrdersList.removeAttribute("aria-busy");
  accountOrdersList.replaceChildren();
  accountOrdersEmpty.hidden = customerOrders.length !== 0;
  accountOrdersSummary.textContent = customerOrders.length
    ? customerOrders.length + " order" + (customerOrders.length === 1 ? "" : "s") + " linked to your account."
    : "No orders linked to your account.";
  for (const order of customerOrders) {
    accountOrdersList.append(buildAccountOrder(order));
  }
}

async function loadAccountOrders() {
  setAccountMessage(accountOrdersStatus, "");
  accountOrdersRefresh.disabled = true;
  accountOrdersEmpty.hidden = true;
  accountOrdersSummary.textContent = "";
  showAccountOrderSkeletons();
  try {
    const orders = await request("/api/account/orders");
    customerOrders = Array.isArray(orders) ? orders : [];
    renderAccountOrders();
  } catch (error) {
    customerOrders = [];
    renderAccountOrders();
    setAccountMessage(accountOrdersStatus, error.message, "error");
    showAccountToast(error.message, "error");
  } finally {
    accountOrdersRefresh.disabled = false;
  }
}

async function cancelAccountOrder(order, button) {
  const ui = accountUi();
  const itemCount = (order.items || []).reduce(function (sum, item) {
    return sum + (Number(item.quantity) || 0);
  }, 0);
  const confirmed = await ui.confirm({
    tone: "danger",
    title: "Cancel order #" + order._id + "?",
    message: itemCount + " item" + (itemCount === 1 ? "" : "s") + " · total " + accountPrice(order.totalPrice) +
      ". The reserved stock will be returned to the catalog and this cannot be undone.",
    confirmLabel: "Cancel order",
    cancelLabel: "Keep order"
  });
  if (!confirmed) return;

  if (ui) ui.setBusy(button, true);
  else button.disabled = true;
  setAccountMessage(accountOrdersStatus, "Cancelling order…");
  try {
    const updated = await request("/api/account/orders/" + order._id + "/cancel", "PUT");
    const index = customerOrders.findIndex(function (item) { return item._id === order._id; });
    if (index !== -1) customerOrders[index] = updated;
    renderAccountOrders();
    const message = "Order #" + order._id + " cancelled. Reserved stock restored.";
    setAccountMessage(accountOrdersStatus, message, "success");
    showAccountToast(message, "success");
  } catch (error) {
    if (ui) ui.setBusy(button, false);
    else button.disabled = false;
    setAccountMessage(accountOrdersStatus, error.message, "error");
    showAccountToast(error.message, "error");
  }
}

accountProfileForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  setAccountMessage(accountProfileStatus, "");
  const submit = accountProfileForm.querySelector("button[type=submit]");
  const data = {
    name: accountProfileForm.elements.name.value,
    email: accountProfileForm.elements.email.value,
    phone: accountProfileForm.elements.phone.value,
    city: accountProfileForm.elements.city.value,
    address: accountProfileForm.elements.address.value
  };
  const emailChanged = data.email.trim().toLowerCase() !== currentAccountUser.email;
  if (emailChanged) {
    data.currentPassword = accountProfileForm.elements.currentPassword.value;
    if (!data.currentPassword) {
      setAccountMessage(accountProfileStatus, "Enter your current password to change your email.", "error");
      return;
    }
  }

  if (accountUi()) accountUi().setBusy(submit, true);
  try {
    const result = await request("/api/account/profile", "PUT", data);
    currentAccountUser = result.user;
    fillAccountProfile(currentAccountUser);
    updateAccountIdentity();
    await refreshAuthNav(currentAccountUser);
    setAccountMessage(accountProfileStatus, "Information saved.", "success");
    showAccountToast("Your information was saved.", "success");
  } catch (error) {
    setAccountMessage(accountProfileStatus, error.message, "error");
    showAccountToast(error.message, "error");
  } finally {
    submit.disabled = false;
    if (accountUi()) accountUi().setBusy(submit, false);
  }
});

accountPasswordForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  setAccountMessage(accountPasswordStatus, "");
  const data = {
    currentPassword: accountPasswordForm.elements.currentPassword.value,
    newPassword: accountPasswordForm.elements.newPassword.value,
    confirmPassword: accountPasswordForm.elements.confirmPassword.value
  };
  if (data.newPassword.length < 8) {
    setAccountMessage(accountPasswordStatus, "Password must be at least 8 characters.", "error");
    return;
  }
  if (data.newPassword !== data.confirmPassword) {
    setAccountMessage(accountPasswordStatus, "New passwords do not match.", "error");
    return;
  }

  const submit = accountPasswordForm.querySelector("button[type=submit]");
  if (accountUi()) accountUi().setBusy(submit, true);
  else submit.disabled = true;
  try {
    const result = await request("/api/account/password", "PUT", data);
    currentAccountUser = result.user;
    accountPasswordForm.reset();
    setAccountMessage(accountPasswordStatus, "Password changed. Your current session is still active.", "success");
    showAccountToast("Password changed.", "success");
  } catch (error) {
    setAccountMessage(accountPasswordStatus, error.message, "error");
    showAccountToast(error.message, "error");
  } finally {
    if (accountUi()) accountUi().setBusy(submit, false);
    else submit.disabled = false;
  }
});

accountOrdersRefresh.addEventListener("click", loadAccountOrders);
for (const input of accountThemeInputs) {
  input.addEventListener("change", function () {
    if (input.checked) saveAccountTheme(input.value);
  });
}
accountLogout.addEventListener("click", async function () {
  accountLogout.disabled = true;
  try {
    await request("/api/auth/logout", "POST");
  } catch (error) {
    // Continue to the public store even if the session already expired.
  }
  location.replace("index.html");
});

(async function initAccountPage() {
  syncAccountThemeChoice();
  const user = await getCurrentUser();
  if (!user) {
    location.replace("login.html?next=account.html");
    return;
  }
  currentAccountUser = user;
  fillAccountProfile(user);
  updateAccountIdentity();
  accountPageStatus.textContent = "";
  accountApp.hidden = false;
  buildAccountOrdersEmptyState();
  await loadAccountOrders();
})();

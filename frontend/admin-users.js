// Admin Users & Roles: directory, role filters, staff creation and account controls.
// Super admin can manage accounts; admin gets a read-only directory.

const USER_ROLES = ["customer", "support", "admin", "super_admin"];
const USER_ROLE_LABELS = {
  customer: "Customer",
  support: "Support",
  admin: "Admin",
  super_admin: "Super admin"
};
const USER_FILTERS = ["all", "customers", "admins", "support"];
const USER_FILTER_LABELS = {
  all: "All",
  customers: "Customers",
  admins: "Admins",
  support: "Support"
};

const usersTbody = document.querySelector("#users-tbody");
const usersStatus = document.querySelector("#users-status");
const usersSummary = document.querySelector("#users-summary");
const userTabs = document.querySelector("#user-tabs");
const staffForm = document.querySelector("#staff-form");
const staffFormPanel = document.querySelector("#staff-form-panel");
const usersViewNote = document.querySelector("#users-view-note");

const usersDateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric"
});

let adminUsersList = [];
let currentAdminAccount = null;
let usersCanManage = false;
let activeUserFilter = "all";

function userRoleLabel(role) {
  return USER_ROLE_LABELS[role] || String(role || "customer");
}

function userRoleBadgeClass(role) {
  if (role === "super_admin") return "admin-badge admin-badge-accent";
  if (role === "admin") return "admin-badge admin-badge-outline";
  if (role === "support") return "admin-badge";
  return "admin-badge admin-badge-muted";
}

function formatUserDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return usersDateFormat.format(date);
}

function matchesUserFilter(user, filter) {
  if (filter === "all") return true;
  if (filter === "customers") return user.role === "customer";
  if (filter === "admins") return user.role === "admin" || user.role === "super_admin";
  if (filter === "support") return user.role === "support";
  return true;
}

function userFilterCounts() {
  const counts = {};
  for (const filter of USER_FILTERS) {
    counts[filter] = adminUsersList.filter(function (user) {
      return matchesUserFilter(user, filter);
    }).length;
  }
  return counts;
}

function updateUserCounts() {
  const counts = userFilterCounts();
  for (const badge of userTabs.querySelectorAll("[data-count]")) {
    badge.textContent = String(counts[badge.dataset.count] || 0);
  }
}

function replaceUser(updated) {
  const index = adminUsersList.findIndex(function (user) { return user.id === updated.id; });
  if (index === -1) return;
  adminUsersList[index] = Object.assign({}, adminUsersList[index], updated);
}

function buildUserRow(user) {
  const row = document.createElement("tr");
  row.dataset.userId = user.id;

  const nameCell = document.createElement("td");
  nameCell.className = "admin-cell-strong";
  const nameText = document.createElement("span");
  nameText.textContent = user.name;
  nameCell.append(nameText);
  if (currentAdminAccount && user.id === currentAdminAccount.id) {
    const you = document.createElement("span");
    you.className = "admin-user-you";
    you.textContent = "(you)";
    nameCell.append(you);
  }

  const emailCell = document.createElement("td");
  emailCell.textContent = user.email;

  const roleCell = document.createElement("td");
  const roleWrap = document.createElement("div");
  roleWrap.className = "admin-role-cell";
  const badge = document.createElement("span");
  badge.className = userRoleBadgeClass(user.role);
  badge.textContent = userRoleLabel(user.role);
  const roleSelect = document.createElement("select");
  roleSelect.className = "admin-role-select";
  roleSelect.setAttribute("aria-label", "Role for " + user.name);
  for (const role of USER_ROLES) {
    const option = new Option(userRoleLabel(role), role);
    if (role === user.role) option.selected = true;
    roleSelect.add(option);
  }
  if (!usersCanManage) {
    roleSelect.disabled = true;
  } else {
    roleSelect.addEventListener("change", function () {
      changeUserRole(user, roleSelect);
    });
  }
  roleWrap.append(badge, roleSelect);
  roleCell.append(roleWrap);

  const joinedCell = document.createElement("td");
  joinedCell.className = "admin-cell-muted";
  joinedCell.textContent = formatUserDate(user.createdAt);

  const ordersCell = document.createElement("td");
  ordersCell.textContent = String(user.orderCount || 0);

  const activeCell = document.createElement("td");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "admin-toggle";
  toggle.setAttribute("role", "switch");
  toggle.setAttribute("aria-checked", user.isActive ? "true" : "false");
  toggle.setAttribute("aria-label", (user.isActive ? "Disable " : "Enable ") + user.name);
  if (!usersCanManage) toggle.disabled = true;
  const track = document.createElement("span");
  track.className = "admin-toggle-track";
  const thumb = document.createElement("span");
  thumb.className = "admin-toggle-thumb";
  track.append(thumb);
  const label = document.createElement("span");
  label.className = "admin-toggle-label";
  label.textContent = user.isActive ? "Active" : "Disabled";
  toggle.append(track, label);
  if (usersCanManage) {
    toggle.addEventListener("click", function () {
      toggleUserActive(user, toggle);
    });
  }
  activeCell.append(toggle);

  row.append(nameCell, emailCell, roleCell, joinedCell, ordersCell, activeCell);
  return row;
}

function renderUsers() {
  updateUserCounts();
  usersTbody.replaceChildren();

  const filtered = adminUsersList.filter(function (user) {
    return matchesUserFilter(user, activeUserFilter);
  });

  const total = adminUsersList.length;
  usersSummary.textContent = "Showing " + filtered.length + " of " + total + " user" + (total === 1 ? "" : "s") +
    (activeUserFilter === "all" ? "" : " (" + USER_FILTER_LABELS[activeUserFilter] + ")") + ".";

  for (const tab of userTabs.querySelectorAll(".admin-tab")) {
    tab.setAttribute("aria-selected", tab.dataset.filter === activeUserFilter ? "true" : "false");
  }

  if (!filtered.length) {
    const emptyRow = usersTbody.insertRow();
    const emptyCell = emptyRow.insertCell();
    emptyCell.colSpan = 6;
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = total ? "No users match this filter." : "No users yet.";
    emptyCell.append(empty);
    return;
  }

  for (const user of filtered) {
    usersTbody.append(buildUserRow(user));
  }
}

async function loadUsers() {
  usersSummary.textContent = "Loading users…";
  try {
    const users = await request("/api/admin/users");
    adminUsersList = Array.isArray(users) ? users : [];
    renderUsers();
  } catch (error) {
    usersSummary.textContent = "Unable to load users.";
    usersStatus.textContent = error.status === 403
      ? "You do not have permission to view users."
      : error.message;
  }
}

async function changeUserRole(user, select) {
  const previousRole = user.role;
  const nextRole = select.value;
  if (nextRole === previousRole) return;

  select.disabled = true;
  usersStatus.textContent = "Updating " + user.name + "…";
  try {
    const updated = await request("/api/admin/users/" + user.id + "/role", "PUT", { role: nextRole });
    replaceUser(updated);
    renderUsers();
    usersStatus.textContent = updated.name + " is now " + userRoleLabel(updated.role) + ".";
  } catch (error) {
    select.value = previousRole;
    select.disabled = false;
    usersStatus.textContent = error.message || "Could not change the role.";
  }
}

async function toggleUserActive(user, button) {
  button.disabled = true;
  usersStatus.textContent = "Updating " + user.name + "…";
  try {
    const updated = await request("/api/admin/users/" + user.id + "/active", "PUT", {
      isActive: !user.isActive
    });
    replaceUser(updated);
    renderUsers();
    usersStatus.textContent = updated.isActive
      ? updated.name + " has been enabled."
      : updated.name + " has been disabled.";
  } catch (error) {
    button.disabled = false;
    usersStatus.textContent = error.message || "Could not update the account.";
  }
}

async function handleStaffSubmit(event) {
  event.preventDefault();
  usersStatus.textContent = "";
  const submitButton = staffForm.querySelector("button[type=submit]");
  submitButton.disabled = true;
  const data = Object.fromEntries(new FormData(staffForm));
  try {
    const created = await request("/api/admin/users", "POST", data);
    staffForm.reset();
    usersStatus.textContent = "Account created for " + created.email + " (" + userRoleLabel(created.role) + ").";
    await loadUsers();
  } catch (error) {
    usersStatus.textContent = error.message || "Could not create the account.";
  } finally {
    submitButton.disabled = false;
  }
}

(async function initUsersPage() {
  const user = await initAdminShell("users", "Users & Roles", { roles: ["super_admin", "admin"] });
  if (!user) return;

  currentAdminAccount = user;
  usersCanManage = user.role === "super_admin";

  if (staffFormPanel) staffFormPanel.hidden = !usersCanManage;
  if (usersViewNote) usersViewNote.hidden = usersCanManage;

  userTabs.addEventListener("click", function (event) {
    const tab = event.target.closest(".admin-tab");
    if (!tab) return;
    activeUserFilter = tab.dataset.filter || "all";
    renderUsers();
  });

  if (usersCanManage && staffForm) {
    staffForm.addEventListener("submit", handleStaffSubmit);
  }

  await loadUsers();
})();

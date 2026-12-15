// Shared admin shell: role guard, sidebar, top header, theme toggle and logout.

const ADMIN_THEME_KEY = "primefit-admin-theme";
const ADMIN_ROLE_LABELS = {
  super_admin: "Super admin",
  admin: "Admin",
  support: "Support"
};

const ADMIN_ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  products: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8 12 3 3 8l9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>',
  orders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l1 4H5l1-4Z"/><path d="M5 7v13h14V7"/><path d="M9 11h6"/><path d="M9 15h6"/></svg>',
  users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.1-5.5 6.5-5.5s5.9 2 6.5 5.5"/><path d="M16 5.2a3.3 3.3 0 0 1 0 6.1"/><path d="M17.5 15.2c2.2.6 3.6 2.2 4 4.8"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></svg>',
  logout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4"/><path d="M18 12H9"/></svg>'
};

const ADMIN_NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", href: "admin.html", roles: ["super_admin", "admin", "support"] },
  { id: "products", label: "Products", href: "admin-products.html", roles: ["super_admin", "admin"] },
  { id: "orders", label: "Orders", href: "admin-orders.html", roles: ["super_admin", "admin", "support"] },
  { id: "users", label: "Users", href: "admin-users.html", roles: ["super_admin", "admin", "support"] },
  { id: "settings", label: "Settings", href: "admin-settings.html", roles: ["super_admin", "admin", "support"] }
];

function adminNavIcon(name) {
  return ADMIN_ICONS[name] || "";
}

function adminInitials(name) {
  const parts = String(name || "Admin").trim().split(/\s+/).filter(Boolean);
  const letters = parts.slice(0, 2).map(function (part) { return part[0]; }).join("");
  return (letters || "A").toUpperCase();
}

function canUseAdminItem(user, item) {
  return user.role === "super_admin" || item.roles.includes(user.role);
}

function currentAdminTheme() {
  const root = document.documentElement;
  if (root.classList.contains("dark")) return "dark";
  if (root.classList.contains("light")) return "light";
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyAdminTheme(theme) {
  document.documentElement.classList.remove("light", "dark");
  document.documentElement.classList.add(theme === "dark" ? "dark" : "light");
}

function updateAdminThemeButton(button) {
  const theme = currentAdminTheme();
  const next = theme === "dark" ? "light" : "dark";
  button.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  button.setAttribute("aria-label", "Switch to " + next + " mode");
  button.title = "Switch to " + next + " mode";
}

function setupAdminThemeToggle() {
  const button = document.querySelector("#admin-theme-toggle");
  if (!button) return;
  updateAdminThemeButton(button);
  button.addEventListener("click", function () {
    const next = currentAdminTheme() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(ADMIN_THEME_KEY, next);
    } catch (error) {
      // Theme still switches for this page view.
    }
    applyAdminTheme(next);
    updateAdminThemeButton(button);
  });
}

function buildAdminSidebar(user, active) {
  const sidebar = document.querySelector("#admin-sidebar");
  if (!sidebar) return;
  sidebar.replaceChildren();

  const head = document.createElement("div");
  head.className = "admin-sidebar-head";
  const wordmark = document.createElement("a");
  wordmark.className = "wordmark admin-wordmark";
  wordmark.href = "admin.html";
  wordmark.textContent = "PRIMEFIT";
  const tag = document.createElement("span");
  tag.className = "admin-brand-tag";
  tag.textContent = "Admin area";
  head.append(wordmark, tag);
  sidebar.append(head);

  const label = document.createElement("p");
  label.className = "admin-nav-label";
  label.textContent = "Workspace";
  sidebar.append(label);

  const nav = document.createElement("nav");
  nav.className = "admin-nav";
  nav.setAttribute("aria-label", "Admin navigation");

  for (const item of ADMIN_NAV_ITEMS) {
    if (!canUseAdminItem(user, item)) continue;
    const link = document.createElement("a");
    link.className = "admin-nav-link";
    link.href = item.href;
    if (item.id === active) link.setAttribute("aria-current", "page");
    const icon = document.createElement("span");
    icon.className = "admin-nav-icon";
    icon.innerHTML = adminNavIcon(item.id);
    const text = document.createElement("span");
    text.textContent = item.label;
    link.append(icon, text);
    nav.append(link);
  }

  const divider = document.createElement("div");
  divider.className = "admin-nav-divider";
  nav.append(divider);

  const logoutButton = document.createElement("button");
  logoutButton.type = "button";
  logoutButton.className = "admin-nav-link admin-logout-button";
  logoutButton.id = "admin-logout";
  const logoutIcon = document.createElement("span");
  logoutIcon.className = "admin-nav-icon";
  logoutIcon.innerHTML = adminNavIcon("logout");
  const logoutText = document.createElement("span");
  logoutText.textContent = "Logout";
  logoutButton.append(logoutIcon, logoutText);
  logoutButton.addEventListener("click", function () { logout(); });
  nav.append(logoutButton);
  sidebar.append(nav);

  const foot = document.createElement("p");
  foot.className = "admin-sidebar-foot";
  foot.textContent = "PrimeFit store management";
  sidebar.append(foot);
}

function buildAdminTopbar(user, title) {
  const topbar = document.querySelector("#admin-topbar");
  if (!topbar) return;
  topbar.replaceChildren();

  const copy = document.createElement("div");
  copy.className = "admin-topbar-copy";
  const eyebrow = document.createElement("p");
  eyebrow.className = "admin-topbar-eyebrow";
  eyebrow.textContent = "PrimeFit admin";
  const heading = document.createElement("h1");
  heading.className = "admin-topbar-title";
  heading.textContent = title;
  copy.append(eyebrow, heading);

  const meta = document.createElement("div");
  meta.className = "admin-topbar-meta";

  const themeButton = document.createElement("button");
  themeButton.type = "button";
  themeButton.id = "admin-theme-toggle";
  themeButton.className = "admin-theme-toggle";
  meta.append(themeButton);

  const chip = document.createElement("div");
  chip.className = "admin-user-chip";
  const avatar = document.createElement("span");
  avatar.className = "admin-user-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = adminInitials(user.name);
  const userCopy = document.createElement("span");
  userCopy.className = "admin-user-copy";
  const name = document.createElement("span");
  name.className = "admin-user-name";
  name.textContent = user.name;
  const role = document.createElement("span");
  role.className = "admin-role-badge";
  role.textContent = ADMIN_ROLE_LABELS[user.role] || user.role;
  userCopy.append(name, role);
  chip.append(avatar, userCopy);
  meta.append(chip);

  topbar.append(copy, meta);
  setupAdminThemeToggle();
}

async function initAdminShell(active, title, options) {
  const user = await requireAdminPage();
  if (!user) return null;
  const allowedRoles = options && options.roles;
  if (Array.isArray(allowedRoles) && user.role !== "super_admin" && !allowedRoles.includes(user.role)) {
    location.replace(ADMIN_PAGE);
    return null;
  }
  document.title = title + " | PrimeFit Admin";
  buildAdminSidebar(user, active);
  buildAdminTopbar(user, title);
  const status = document.querySelector("#admin-status");
  if (status) status.hidden = true;
  const app = document.querySelector("#admin-app");
  if (app) app.hidden = false;
  return user;
}

// Shared auth helpers for the store pages.
// The auth cookie is httpOnly; the browser sends it automatically.

const ADMIN_PAGE = "admin.html";
const STAFF_ROLES = ["support", "admin", "super_admin"];

function isStaffRole(role) {
  return STAFF_ROLES.includes(role);
}

function isAdminPage() {
  const page = location.pathname.split("/").pop() || "";
  return page.startsWith("admin") ||
    Boolean(document.body && document.body.classList.contains("admin-body"));
}

// Allow only same-origin relative paths in the ?next= parameter.
function safeNextPath(value) {
  if (typeof value !== "string") return "";
  const raw = value.trim();
  if (!raw || raw.length > 300) return "";
  if (raw.startsWith("//") || raw.includes("\\") || /^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    return "";
  }
  try {
    const url = new URL(raw, location.href);
    if (url.origin !== location.origin) return "";
    const page = url.pathname.split("/").pop();
    if (page === "login.html" || page === "signup.html") return "";
    return url.pathname + url.search + url.hash;
  } catch (error) {
    return "";
  }
}

function currentNextParam() {
  return safeNextPath(new URLSearchParams(location.search).get("next"));
}

function authPageLink(page) {
  const next = currentNextParam();
  return next ? page + "?next=" + encodeURIComponent(next) : page;
}

async function getCurrentUser() {
  try {
    const result = await request("/api/auth/me");
    return result.user || null;
  } catch (error) {
    return null;
  }
}

async function refreshAuthNav(user) {
  const containers = document.querySelectorAll("[data-auth-nav]");
  if (!containers.length) return null;
  const current = user === undefined ? await getCurrentUser() : user;
  for (const container of containers) {
    container.replaceChildren();
    if (current) {
      // Customers open their account by clicking their name. Staff keep the
      // existing name + Admin link behavior.
      const name = document.createElement(current.role === "customer" ? "a" : "span");
      name.className = "store-user-name";
      name.textContent = current.name;
      if (current.role === "customer") {
        name.href = "account.html";
        name.setAttribute("aria-label", "Open my account");
      }
      container.append(name);
      if (isStaffRole(current.role)) {
        const admin = document.createElement("a");
        admin.href = ADMIN_PAGE;
        admin.textContent = "Admin";
        container.append(admin);
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = "store-auth-button";
      button.textContent = "Logout";
      button.addEventListener("click", () => logout());
      container.append(button);
    } else {
      const login = document.createElement("a");
      login.href = authPageLink("login.html");
      login.textContent = "Login";
      const signup = document.createElement("a");
      signup.href = authPageLink("signup.html");
      signup.textContent = "Sign up";
      container.append(login, signup);
    }
  }
  return current;
}

async function logout() {
  try {
    await request("/api/auth/logout", "POST");
  } catch (error) {
    // Reload anyway: the page will show the real auth state.
  }
  if (isAdminPage()) {
    location.replace("index.html");
  } else {
    location.reload();
  }
}

async function requireAdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    const page = location.pathname.split("/").pop() || ADMIN_PAGE;
    location.replace("login.html?next=" + encodeURIComponent(page));
    return null;
  }
  if (!isStaffRole(user.role)) {
    location.replace("index.html");
    return null;
  }
  return user;
}

async function redirectIfLoggedIn() {
  const user = await getCurrentUser();
  if (!user) return null;
  if (isStaffRole(user.role)) {
    location.replace(ADMIN_PAGE);
  } else {
    location.replace(currentNextParam() || "index.html");
  }
  return user;
}

// Fill every [data-auth-nav] container on the page automatically.
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => refreshAuthNav());
  } else {
    refreshAuthNav();
  }
}

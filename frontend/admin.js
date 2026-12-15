const adminPanel = document.querySelector("#admin-panel");
const adminStatus = document.querySelector("#admin-status");

async function initAdminPage() {
  const user = await requireAdminPage();
  if (!user) return;
  document.querySelector("#admin-name").textContent = user.name;
  adminPanel.hidden = false;
}

document.querySelector("#admin-logout").addEventListener("click", () => logout());
initAdminPage();

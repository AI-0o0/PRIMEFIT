// Temporary initializer for admin sections that are filled in by later steps.

(async function initAdminPlaceholder() {
  const active = document.body.dataset.adminPage || "";
  const title = document.body.dataset.adminTitle || "Admin";
  await initAdminShell(active, title);
})();

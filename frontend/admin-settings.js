// Admin settings: store contact information. Super admin can edit; admin is read-only.

const settingsForm = document.querySelector("#settings-form");
const settingsStatus = document.querySelector("#settings-status");
const settingsSave = document.querySelector("#settings-save");
const settingsViewNote = document.querySelector("#settings-view-note");
const settingsFields = ["storeName", "email", "phone", "address"];

let settingsCanEdit = false;

function fillSettingsForm(settings) {
  for (const field of settingsFields) {
    const input = settingsForm.elements[field];
    if (!input || !settings) continue;
    const value = settings[field];
    input.value = typeof value === "string" ? value : "";
  }
}

function setSettingsReadOnly(readOnly) {
  for (const field of settingsFields) {
    const input = settingsForm.elements[field];
    if (!input) continue;
    input.readOnly = readOnly;
    input.setAttribute("aria-readonly", String(readOnly));
  }
}

function setSettingsStatus(message, state) {
  settingsStatus.textContent = message || "";
  if (state) {
    settingsStatus.dataset.state = state;
  } else {
    delete settingsStatus.dataset.state;
  }
}

async function loadSettings() {
  const settings = await request("/api/settings");
  fillSettingsForm(settings);
}

async function handleSettingsSubmit(event) {
  event.preventDefault();
  if (!settingsCanEdit) return;
  const ui = window.PrimeFitUI;
  setSettingsStatus("", "");
  const formData = Object.fromEntries(new FormData(settingsForm));
  const payload = {};
  for (const field of settingsFields) {
    payload[field] = String(formData[field] || "").trim();
  }
  if (ui) ui.setBusy(settingsSave, true);
  else settingsSave.disabled = true;
  try {
    const updated = await request("/api/settings", "PUT", payload);
    fillSettingsForm(updated);
    setSettingsStatus("Store settings saved.", "success");
    if (ui) ui.toast("Store settings saved.", { type: "success" });
  } catch (error) {
    setSettingsStatus(error.message || "Could not save settings.", "error");
    if (ui) ui.toast(error.message || "Could not save settings.", { type: "error" });
  } finally {
    if (ui) ui.setBusy(settingsSave, false);
    else settingsSave.disabled = false;
  }
}

(async function initSettingsPage() {
  const user = await initAdminShell("settings", "Settings", { roles: ["super_admin", "admin"] });
  if (!user) return;

  settingsCanEdit = user.role === "super_admin";
  settingsViewNote.hidden = settingsCanEdit;
  settingsSave.hidden = !settingsCanEdit;
  setSettingsReadOnly(!settingsCanEdit);

  setSettingsStatus("Loading settings…", "");
  try {
    await loadSettings();
    setSettingsStatus("", "");
  } catch (error) {
    setSettingsStatus("Unable to load settings. " + (error.message || "Please try again."), "error");
    return;
  }

  if (settingsCanEdit) {
    settingsForm.addEventListener("submit", handleSettingsSubmit);
  }
})();

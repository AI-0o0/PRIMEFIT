(function () {
  const STORAGE_KEY = "primefit-theme";
  const choices = ["auto", "light", "dark"];

  function readPreference() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return choices.includes(saved) ? saved : "auto";
    } catch (error) {
      return "auto";
    }
  }

  function applyPreference(preference) {
    const next = choices.includes(preference) ? preference : "auto";
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    // Auto removes both classes, so the CSS prefers-color-scheme rule follows the device.
    if (next !== "auto") root.classList.add(next);
    return next;
  }

  const current = applyPreference(readPreference());

  window.PrimeFitTheme = {
    storageKey: STORAGE_KEY,
    choices: choices.slice(),
    get: function () {
      return readPreference();
    },
    set: function (preference) {
      const next = applyPreference(preference);
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (error) {
        // The selected theme still applies for this page if storage is unavailable.
      }
      return next;
    }
  };
})();

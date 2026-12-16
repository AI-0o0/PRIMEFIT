/* Shared PrimeFit UI: toasts, confirmation dialogs, skeletons, sounds and small helpers. */
(function () {
  const UI = {};
  const REDUCED_MOTION = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  const EMPTY_ICONS = {
    cart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h6.9a2 2 0 0 0 1.9-1.4L21 8H7"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></svg>',
    orders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l1 4H5l1-4Z"/><path d="M5 7v13h14V7"/><path d="M9 11h6"/><path d="M9 15h4"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7 2.7C19 15.6 12 20 12 20Z"/></svg>'
  };
  const TOAST_ICONS = { success: "✓", error: "!", warning: "!", info: "i" };
  const TOAST_DURATIONS = { success: 4200, info: 4200, warning: 5600, error: 6500 };
  let toastRegion = null;
  let audioContext = null;

  function prefersReducedMotion() {
    return Boolean(REDUCED_MOTION.matches);
  }

  function ensureToastRegion() {
    if (toastRegion && document.body.contains(toastRegion)) return toastRegion;
    toastRegion = document.createElement("div");
    toastRegion.className = "ui-toast-region";
    toastRegion.setAttribute("aria-label", "Notifications");
    document.body.append(toastRegion);
    return toastRegion;
  }

  function dismissToast(toast) {
    if (!toast || toast.dataset.leaving === "true") return;
    toast.dataset.leaving = "true";
    if (prefersReducedMotion()) {
      toast.remove();
      return;
    }
    toast.classList.add("ui-toast--leaving");
    window.setTimeout(function () { toast.remove(); }, 220);
  }

  function toast(message, options) {
    const settings = options || {};
    const type = TOAST_ICONS[settings.type] ? settings.type : "info";
    const region = ensureToastRegion();
    const active = Array.from(region.querySelectorAll(".ui-toast:not(.ui-toast--leaving)"));
    if (active.length >= 3) dismissToast(active[0]);

    const element = document.createElement("div");
    element.className = "ui-toast";
    element.dataset.type = type;
    if (type === "error") {
      element.setAttribute("role", "alert");
    } else {
      element.setAttribute("role", "status");
      element.setAttribute("aria-live", "polite");
    }

    const icon = document.createElement("span");
    icon.className = "ui-toast-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = TOAST_ICONS[type];

    const copy = document.createElement("div");
    copy.className = "ui-toast-copy";
    const text = document.createElement("p");
    text.className = "ui-toast-message";
    text.textContent = String(message || "");
    copy.append(text);

    if (settings.action && settings.action.label) {
      const action = settings.action.href ? document.createElement("a") : document.createElement("button");
      action.className = "ui-toast-action";
      action.textContent = String(settings.action.label);
      if (settings.action.href) {
        action.href = settings.action.href;
      } else {
        action.type = "button";
        action.addEventListener("click", function () {
          if (typeof settings.action.onClick === "function") settings.action.onClick();
          dismissToast(element);
        });
      }
      copy.append(action);
    }

    const close = document.createElement("button");
    close.type = "button";
    close.className = "ui-toast-close";
    close.setAttribute("aria-label", "Dismiss notification");
    close.textContent = "×";
    close.addEventListener("click", function () { dismissToast(element); });

    element.append(icon, copy, close);
    region.append(element);

    const duration = Number(settings.duration) || TOAST_DURATIONS[type];
    let remaining = duration;
    let startedAt = Date.now();
    let timer = window.setTimeout(function () { dismissToast(element); }, remaining);
    function pause() {
      if (!timer) return;
      window.clearTimeout(timer);
      timer = null;
      remaining = Math.max(800, remaining - (Date.now() - startedAt));
    }
    function resume() {
      if (timer) return;
      startedAt = Date.now();
      timer = window.setTimeout(function () { dismissToast(element); }, remaining);
    }
    element.addEventListener("mouseenter", pause);
    element.addEventListener("mouseleave", resume);
    element.addEventListener("focusin", pause);
    element.addEventListener("focusout", resume);
    return element;
  }

  function setBusy(button, busy) {
    if (!button) return;
    if (busy) {
      button.dataset.busy = "true";
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      button.classList.add("is-busy");
    } else {
      delete button.dataset.busy;
      button.disabled = false;
      button.removeAttribute("aria-busy");
      button.classList.remove("is-busy");
    }
  }

  function confirmDialog(options) {
    const settings = options || {};
    return new Promise(function (resolve) {
      const dialog = document.createElement("dialog");
      dialog.className = "ui-dialog";
      dialog.dataset.tone = settings.tone === "danger" ? "danger" : "normal";

      const inner = document.createElement("div");
      inner.className = "ui-dialog-inner";
      const titleId = "ui-dialog-title-" + Date.now();
      const messageId = "ui-dialog-message-" + Date.now();
      const title = document.createElement("h2");
      title.id = titleId;
      title.textContent = String(settings.title || "Are you sure?");
      const message = document.createElement("p");
      message.id = messageId;
      message.textContent = String(settings.message || "");
      const actions = document.createElement("div");
      actions.className = "ui-dialog-actions";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "store-button ui-dialog-cancel";
      cancel.textContent = String(settings.cancelLabel || "Cancel");
      const confirm = document.createElement("button");
      confirm.type = "button";
      confirm.className = "store-button ui-dialog-confirm";
      if (settings.tone === "danger") confirm.classList.add("store-button-danger");
      else confirm.classList.add("store-primary");
      confirm.textContent = String(settings.confirmLabel || "Confirm");
      actions.append(cancel, confirm);
      inner.append(title, message, actions);
      dialog.append(inner);
      dialog.setAttribute("aria-labelledby", titleId);
      dialog.setAttribute("aria-describedby", messageId);

      function close(result) {
        if (!dialog.open) return;
        dialog.close(result ? "confirm" : "cancel");
      }

      cancel.addEventListener("click", function () { close(false); });
      confirm.addEventListener("click", function () { close(true); });
      dialog.addEventListener("cancel", function (event) {
        event.preventDefault();
        close(false);
      });
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) close(false);
      });
      dialog.addEventListener("close", function () {
        const confirmed = dialog.returnValue === "confirm";
        dialog.remove();
        if (!document.querySelector("dialog.ui-dialog[open]")) {
          document.documentElement.classList.remove("ui-dialog-open");
        }
        resolve(confirmed);
      });

      document.body.append(dialog);
      document.documentElement.classList.add("ui-dialog-open");
      dialog.showModal();
      (settings.tone === "danger" ? cancel : confirm).focus();
    });
  }

  function tableSkeleton(tbody, columns, rows, label) {
    if (!tbody) return;
    tbody.setAttribute("aria-busy", "true");
    if (label) tbody.setAttribute("aria-label", label);
    tbody.replaceChildren();
    for (let rowIndex = 0; rowIndex < (rows || 5); rowIndex += 1) {
      const row = document.createElement("tr");
      row.className = "ui-skeleton-row";
      row.setAttribute("aria-hidden", "true");
      for (let column = 0; column < (columns || 4); column += 1) {
        const cell = document.createElement("td");
        const line = document.createElement("span");
        line.className = "ui-skeleton ui-skeleton-line" + (column === 0 ? " ui-skeleton-short" : "");
        cell.append(line);
        row.append(cell);
      }
      tbody.append(row);
    }
  }

  function emptyState(options) {
    const settings = options || {};
    const wrap = document.createElement("div");
    wrap.className = "ui-empty-state";
    const icon = document.createElement("span");
    icon.className = "ui-empty-icon";
    icon.innerHTML = EMPTY_ICONS[settings.icon] || EMPTY_ICONS.search;
    const title = document.createElement("strong");
    title.textContent = String(settings.title || "Nothing here yet");
    const message = document.createElement("p");
    message.textContent = String(settings.message || "");
    wrap.append(icon, title, message);
    if (settings.actionLabel) {
      const action = settings.href ? document.createElement("a") : document.createElement("button");
      action.className = "store-button";
      action.textContent = String(settings.actionLabel);
      if (settings.actionId) action.id = settings.actionId;
      if (settings.href) {
        action.href = settings.href;
      } else {
        action.type = "button";
        action.addEventListener("click", settings.onAction || function () {});
      }
      wrap.append(action);
    }
    return wrap;
  }

  function sanitizeCsvCell(value) {
    let text = value === null || value === undefined ? "" : String(value);
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function downloadCsv(filename, rows) {
    const csv = rows.map(function (row) {
      return row.map(sanitizeCsvCell).join(",");
    }).join("\r\n");
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function audio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }

  function tone(context, frequency, start, duration, peak, type) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const end = start + duration;
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }

  function unlockAudio() {
    try {
      const context = audio();
      if (context && context.state === "suspended") context.resume();
    } catch (error) {
      // Audio is optional; never block the UI.
    }
  }

  function playAddToCartSound() {
    try {
      const context = audio();
      if (!context) return;
      const now = context.currentTime;
      tone(context, 520, now, 0.08, 0.035, "sine");
      tone(context, 760, now + 0.06, 0.1, 0.026, "sine");
    } catch (error) {
      // Audio is optional.
    }
  }

  function playCheckoutSuccessSound() {
    try {
      const context = audio();
      if (!context) return;
      const now = context.currentTime;
      tone(context, 523.25, now, 0.16, 0.028, "sine");
      tone(context, 659.25, now + 0.12, 0.16, 0.026, "sine");
      tone(context, 783.99, now + 0.24, 0.24, 0.022, "sine");
    } catch (error) {
      // Audio is optional.
    }
  }

  function pulseCartBadge() {
    const badges = document.querySelectorAll("[data-cart-count]");
    for (const badge of badges) {
      badge.classList.remove("cart-count-pulse");
      void badge.offsetWidth;
      badge.classList.add("cart-count-pulse");
      window.setTimeout(function () { badge.classList.remove("cart-count-pulse"); }, 520);
    }
  }

  function flyToCart(source) {
    if (prefersReducedMotion() || !source) return;
    const target = document.querySelector(".store-cart-link");
    const imageSource = source.tagName === "IMG" ? source : source.querySelector("img");
    if (!target || !imageSource || !imageSource.src) return;
    const start = imageSource.getBoundingClientRect();
    const end = target.getBoundingClientRect();
    if (!start.width || !end.width) return;

    const image = document.createElement("img");
    image.className = "ui-fly-to-cart";
    image.src = imageSource.currentSrc || imageSource.src;
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    const size = 64;
    image.style.left = (start.left + start.width / 2 - size / 2) + "px";
    image.style.top = (start.top + start.height / 2 - size / 2) + "px";
    image.style.width = size + "px";
    image.style.height = size + "px";
    document.body.append(image);

    const deltaX = end.left + end.width / 2 - (start.left + start.width / 2);
    const deltaY = end.top + end.height / 2 - (start.top + start.height / 2);
    const animation = image.animate([
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: "translate(" + deltaX + "px, " + deltaY + "px) scale(.18)", opacity: 0.15 }
    ], { duration: 620, easing: "cubic-bezier(.2,.75,.25,1)" });
    animation.finished.finally(function () { image.remove(); });
  }

  function confetti() {
    if (prefersReducedMotion()) return;
    const layer = document.createElement("div");
    layer.className = "ui-confetti";
    layer.setAttribute("aria-hidden", "true");
    const styles = getComputedStyle(document.documentElement);
    const colors = [
      styles.getPropertyValue("--gold").trim() || "#fea500",
      styles.getPropertyValue("--text").trim() || "#1d1d1d",
      styles.getPropertyValue("--muted-text").trim() || "#cfcfcf"
    ];
    for (let index = 0; index < 28; index += 1) {
      const piece = document.createElement("span");
      piece.className = "ui-confetti-piece";
      piece.style.left = (42 + Math.random() * 16) + "vw";
      piece.style.background = colors[index % colors.length];
      piece.style.setProperty("--drift", (Math.random() * 240 - 120) + "px");
      piece.style.setProperty("--spin", (Math.random() * 720 - 360) + "deg");
      piece.style.setProperty("--delay", (Math.random() * 0.2) + "s");
      layer.append(piece);
    }
    document.body.append(layer);
    window.setTimeout(function () { layer.remove(); }, 2800);
  }

  function setFieldError(input, message) {
    if (!input) return;
    const field = input.closest(".store-field") || input.parentElement;
    if (!field) return;
    const id = (input.id || input.name || "field") + "-error";
    let error = field.querySelector(".field-error[data-for='" + id + "']");
    if (!message) {
      if (error) error.remove();
      input.removeAttribute("aria-invalid");
      const described = (input.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter(function (value) { return value && value !== id; })
        .join(" ");
      if (described) input.setAttribute("aria-describedby", described);
      else input.removeAttribute("aria-describedby");
      return;
    }
    if (!error) {
      error = document.createElement("p");
      error.className = "field-error";
      error.id = id;
      error.dataset.for = id;
      const anchor = input.closest(".password-input-wrap") || input;
      anchor.insertAdjacentElement("afterend", error);
    }
    error.textContent = message;
    input.setAttribute("aria-invalid", "true");
    const described = new Set((input.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean));
    described.add(id);
    input.setAttribute("aria-describedby", Array.from(described).join(" "));
  }

  function enhancePasswordFields(root) {
    const scope = root || document;
    for (const input of scope.querySelectorAll('input[type="password"]')) {
      if (input.dataset.passwordToggleReady === "true") continue;
      input.dataset.passwordToggleReady = "true";
      const wrap = document.createElement("span");
      wrap.className = "password-input-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.append(input);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "password-toggle";
      button.textContent = "Show";
      button.setAttribute("aria-label", "Show password");
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", function () {
        const showing = input.type === "text";
        input.type = showing ? "password" : "text";
        button.textContent = showing ? "Show" : "Hide";
        button.setAttribute("aria-label", (showing ? "Show" : "Hide") + " password");
        button.setAttribute("aria-pressed", String(!showing));
        input.focus({ preventScroll: true });
      });
      wrap.append(button);
    }
  }

  UI.toast = toast;
  UI.confirm = confirmDialog;
  UI.setBusy = setBusy;
  UI.tableSkeleton = tableSkeleton;
  UI.emptyState = emptyState;
  UI.downloadCsv = downloadCsv;
  UI.flyToCart = flyToCart;
  UI.pulseCartBadge = pulseCartBadge;
  UI.playAddToCartSound = playAddToCartSound;
  UI.playCheckoutSuccessSound = playCheckoutSuccessSound;
  UI.unlockAudio = unlockAudio;
  UI.confetti = confetti;
  UI.setFieldError = setFieldError;
  UI.enhancePasswordFields = enhancePasswordFields;
  UI.prefersReducedMotion = prefersReducedMotion;

  window.PrimeFitUI = UI;
  enhancePasswordFields(document);
})();

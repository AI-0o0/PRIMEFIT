const signupForm = document.querySelector("#signup-form");
const signupMessage = document.querySelector("#signup-message");
const signupSubmit = signupForm.querySelector("button[type=submit]");
const nextTarget = safeNextPath(new URLSearchParams(location.search).get("next"));
const ui = window.PrimeFitUI;

const loginLink = document.querySelector("#login-link");
if (loginLink && nextTarget) {
  loginLink.href = "login.html?next=" + encodeURIComponent(nextTarget);
}

function buildPasswordStrength() {
  const input = signupForm.elements.password;
  const wrap = document.createElement("div");
  wrap.className = "password-strength";
  wrap.dataset.score = "0";
  const bars = document.createElement("div");
  bars.className = "password-strength-bars";
  for (let index = 0; index < 4; index += 1) {
    const bar = document.createElement("span");
    bar.className = "password-strength-bar";
    bars.append(bar);
  }
  const label = document.createElement("span");
  label.className = "password-strength-label";
  label.setAttribute("aria-live", "polite");
  label.textContent = "Use at least 8 characters.";
  wrap.append(bars, label);
  (input.closest(".password-input-wrap") || input).insertAdjacentElement("afterend", wrap);
  return { wrap: wrap, label: label };
}

const strength = buildPasswordStrength();

function passwordScore(value) {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.max(1, Math.min(4, score));
}

const STRENGTH_LABELS = {
  0: "Use at least 8 characters.",
  1: "Weak password.",
  2: "Fair password.",
  3: "Good password.",
  4: "Strong password."
};

function updatePasswordStrength() {
  const value = signupForm.elements.password.value;
  const score = passwordScore(value);
  strength.wrap.dataset.score = String(score);
  strength.label.textContent = STRENGTH_LABELS[score];
}

function validateField(field) {
  const value = field.value.trim();
  let message = "";
  if (field.name === "name" && value.length < 2) message = "Enter your full name.";
  if (field.name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = "Enter a valid email address.";
  if (field.name === "password" && field.value.length < 8) message = "Password must be at least 8 characters.";
  if (field.name === "confirm") {
    if (!field.value) message = "Confirm your password.";
    else if (field.value !== signupForm.elements.password.value) message = "Passwords do not match.";
  }
  if (ui) ui.setFieldError(field, message);
  else field.setCustomValidity(message);
  return !message;
}

function validateSignup() {
  const fields = ["name", "email", "password", "confirm"].map(function (name) {
    return signupForm.elements[name];
  });
  let firstInvalid = null;
  for (const field of fields.slice().reverse()) {
    if (!validateField(field)) firstInvalid = field;
  }
  if (firstInvalid) firstInvalid.focus();
  return !firstInvalid;
}

for (const name of ["name", "email", "password", "confirm"]) {
  const field = signupForm.elements[name];
  field.addEventListener("blur", function () { validateField(field); });
  field.addEventListener("input", function () {
    if (field.getAttribute("aria-invalid") === "true") validateField(field);
    if (name === "password") {
      updatePasswordStrength();
      if (signupForm.elements.confirm.getAttribute("aria-invalid") === "true") validateField(signupForm.elements.confirm);
    }
    if (name === "confirm" && field.getAttribute("aria-invalid") === "true") validateField(field);
  });
}

signupForm.addEventListener("submit", async event => {
  event.preventDefault();
  signupMessage.textContent = "";
  if (!validateSignup()) {
    signupMessage.textContent = "Check the highlighted fields.";
    return;
  }

  const name = signupForm.elements.name.value.trim();
  const email = signupForm.elements.email.value.trim();
  const password = signupForm.elements.password.value;

  if (ui) ui.setBusy(signupSubmit, true);
  else signupSubmit.disabled = true;
  try {
    await request("/api/auth/signup", "POST", { name, email, password });
    location.replace(nextTarget || "index.html");
  } catch (error) {
    signupMessage.textContent = error.message;
    if (ui) {
      ui.toast(error.message, { type: "error" });
      ui.setBusy(signupSubmit, false);
    } else {
      signupSubmit.disabled = false;
    }
  }
});

redirectIfLoggedIn();

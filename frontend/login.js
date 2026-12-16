const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const loginSubmit = loginForm.querySelector("button[type=submit]");
const nextTarget = safeNextPath(new URLSearchParams(location.search).get("next"));
const ui = window.PrimeFitUI;

// Keep ?next= when moving between login and signup.
const signupLink = document.querySelector("#signup-link");
if (signupLink && nextTarget) {
  signupLink.href = "signup.html?next=" + encodeURIComponent(nextTarget);
}

function validateLoginField(field) {
  const value = field.value.trim();
  let message = "";
  if (field.name === "email") {
    if (!value) message = "Enter your email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) message = "Enter a valid email address.";
  }
  if (field.name === "password" && !field.value) message = "Enter your password.";
  if (ui) ui.setFieldError(field, message);
  else field.setCustomValidity(message);
  return !message;
}

for (const name of ["email", "password"]) {
  const field = loginForm.elements[name];
  field.addEventListener("blur", function () { validateLoginField(field); });
  field.addEventListener("input", function () {
    if (field.getAttribute("aria-invalid") === "true") validateLoginField(field);
  });
}

document.querySelector("#forgot-link").addEventListener("click", event => {
  event.preventDefault();
  loginMessage.textContent = "Password reset is not available yet.";
  if (ui) ui.toast("Password reset is not available yet.", { type: "info" });
});

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "";
  const email = loginForm.elements.email.value.trim();
  const password = loginForm.elements.password.value;
  const emailValid = validateLoginField(loginForm.elements.email);
  const passwordValid = validateLoginField(loginForm.elements.password);
  if (!emailValid || !passwordValid) {
    loginMessage.textContent = "Check the highlighted fields.";
    return;
  }
  if (ui) ui.setBusy(loginSubmit, true);
  else loginSubmit.disabled = true;
  try {
    const result = await request("/api/auth/login", "POST", { email, password });
    const user = result.user;
    if (isStaffRole(user.role)) {
      location.replace(ADMIN_PAGE);
    } else {
      location.replace(nextTarget || "index.html");
    }
  } catch (error) {
    loginMessage.textContent = error.message;
    if (ui) {
      ui.toast(error.message, { type: "error" });
      ui.setBusy(loginSubmit, false);
    } else {
      loginSubmit.disabled = false;
    }
  }
});

redirectIfLoggedIn();

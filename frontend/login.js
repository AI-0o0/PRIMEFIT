const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const loginSubmit = loginForm.querySelector("button[type=submit]");
const nextTarget = safeNextPath(new URLSearchParams(location.search).get("next"));

// Keep ?next= when moving between login and signup.
const signupLink = document.querySelector("#signup-link");
if (signupLink && nextTarget) {
  signupLink.href = "signup.html?next=" + encodeURIComponent(nextTarget);
}

document.querySelector("#forgot-link").addEventListener("click", event => {
  event.preventDefault();
  loginMessage.textContent = "Password reset is not available yet.";
});

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  loginMessage.textContent = "";
  const email = loginForm.elements.email.value.trim();
  const password = loginForm.elements.password.value;
  if (!email || !password) {
    loginMessage.textContent = "Enter your email and password.";
    return;
  }
  loginSubmit.disabled = true;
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
    loginSubmit.disabled = false;
  }
});

redirectIfLoggedIn();

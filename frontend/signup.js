const signupForm = document.querySelector("#signup-form");
const signupMessage = document.querySelector("#signup-message");
const signupSubmit = signupForm.querySelector("button[type=submit]");
const nextTarget = safeNextPath(new URLSearchParams(location.search).get("next"));

const loginLink = document.querySelector("#login-link");
if (loginLink && nextTarget) {
  loginLink.href = "login.html?next=" + encodeURIComponent(nextTarget);
}

signupForm.addEventListener("submit", async event => {
  event.preventDefault();
  signupMessage.textContent = "";
  const name = signupForm.elements.name.value.trim();
  const email = signupForm.elements.email.value.trim();
  const password = signupForm.elements.password.value;
  const confirm = signupForm.elements.confirm.value;

  if (!name || !email || !password || !confirm) {
    signupMessage.textContent = "Fill in all fields.";
    return;
  }
  if (password.length < 8) {
    signupMessage.textContent = "Password must be at least 8 characters.";
    return;
  }
  if (password !== confirm) {
    signupMessage.textContent = "Passwords do not match.";
    return;
  }

  signupSubmit.disabled = true;
  try {
    await request("/api/auth/signup", "POST", { name, email, password });
    location.replace(nextTarget || "index.html");
  } catch (error) {
    signupMessage.textContent = error.message;
    signupSubmit.disabled = false;
  }
});

redirectIfLoggedIn();

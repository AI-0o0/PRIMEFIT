const checkoutForm = document.querySelector("#checkout-form");
const checkoutLayout = document.querySelector("#checkout-layout");
const checkoutEmpty = document.querySelector("#checkout-empty");
const checkoutItems = document.querySelector("#checkout-items");
const confirmation = document.querySelector("#order-confirmation");

function renderCheckout() {
  // Keep the confirmation visible if the cart changes in another tab.
  if (!confirmation.hidden) {
    return;
  }

  const items = getCartItems();
  checkoutLayout.hidden = items.length === 0;
  checkoutEmpty.hidden = items.length > 0;
  checkoutItems.replaceChildren();
  document.querySelector("#checkout-total").textContent = formatPrice(getCartTotal(items));

  for (const item of items) {
    const row = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = `${item.name} × ${item.quantity}`;
    const total = document.createElement("strong");
    total.textContent = formatPrice(item.price * item.quantity);
    row.append(name, total);
    checkoutItems.append(row);
  }
}

checkoutForm.addEventListener("submit", async event => {
  event.preventDefault();
  const ui = window.PrimeFitUI;
  const items = getCartItems();
  if (!items.length) {
    renderCheckout();
    if (ui) ui.toast("Your cart is empty. Add a product before checking out.", { type: "warning" });
    return;
  }

  const data = Object.fromEntries(new FormData(checkoutForm));
  data.paymentMethod = data.payment;
  data.items = items.map(item => ({ product: item._id, quantity: item.quantity }));
  const submit = checkoutForm.querySelector("button[type=submit]");
  if (ui) ui.unlockAudio();
  if (ui) ui.setBusy(submit, true);
  else submit.disabled = true;
  try {
    const order = await request("/api/orders", "POST", data);
    const cleared = saveCart({});
    checkoutForm.reset();
    checkoutLayout.hidden = true;
    confirmation.hidden = false;
    document.querySelector("#confirmation-details").textContent =
      "Order " + order._id + " · " + formatPrice(order.totalPrice) + " · " + order.paymentMethod +
      ". No payment was collected." + (cleared ? "" : " Please clear your cart manually.");
    document.querySelector("#confirmation-title").focus();
    if (ui) {
      ui.toast("Order placed successfully. Thank you for training with PrimeFit.", { type: "success" });
      ui.playCheckoutSuccessSound();
      ui.confetti();
    }
  } catch (error) {
    if (ui) ui.toast(error.message, { type: "error" });
    else document.querySelector("#checkout-status").textContent = error.message;
  } finally {
    if (ui) ui.setBusy(submit, false);
    else submit.disabled = false;
  }
});

async function loadCheckoutUser() {
  const user = await getCurrentUser();
  const hint = document.querySelector("#checkout-auth-hint");
  if (user) {
    const savedValues = {
      fullName: user.name,
      email: user.email,
      phone: user.phone,
      city: user.city,
      address: user.address
    };
    for (const [field, value] of Object.entries(savedValues)) {
      const input = checkoutForm.elements[field];
      if (input && !input.value && value) input.value = value;
    }
  } else if (hint) {
    hint.hidden = false;
    hint.append("Have an account? ");
    const link = document.createElement("a");
    link.href = "login.html?next=" + encodeURIComponent("checkout.html");
    link.textContent = "Log in";
    hint.append(link);
  }
}

startStore(renderCheckout);
loadCheckoutUser();
window.addEventListener("storage", renderCheckout);

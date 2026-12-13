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

checkoutForm.addEventListener("submit", event => {
  event.preventDefault();
  const items = getCartItems();
  if (!items.length) {
    renderCheckout();
    return;
  }

  const payment = new FormData(checkoutForm).get("payment");
  const total = formatPrice(getCartTotal(items));
  if (!saveCart({})) {
    document.querySelector("#checkout-status").textContent = "Your browser couldn’t update the cart. Please try again.";
    return;
  }

  checkoutForm.reset();
  checkoutLayout.hidden = true;
  confirmation.hidden = false;
  document.querySelector("#confirmation-details").textContent = `${total} · ${payment}. No payment was collected.`;
  document.querySelector("#confirmation-title").focus();
});

watchCart(renderCheckout);
renderCheckout();

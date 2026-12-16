const cartLayout = document.querySelector("#cart-layout");
const cartEmpty = document.querySelector("#cart-empty");
const cartItems = document.querySelector("#cart-items");
const cartTemplate = document.querySelector("#cart-item");

function showCartEmptyState() {
  const ui = window.PrimeFitUI;
  if (!ui) return;
  cartEmpty.replaceChildren(ui.emptyState({
    icon: "cart",
    title: "Your cart is empty",
    message: "Find something for your next session and it will show up here.",
    actionLabel: "Browse products",
    href: "products.html",
    actionId: "browse-products"
  }));
}

function restoreCartItem(item, quantity) {
  const ui = window.PrimeFitUI;
  const cart = readCart();
  const restored = Math.min(quantity, Math.min(maxQuantity, item.stock));
  if (restored < 1) return;
  cart[item._id] = restored;
  if (!saveCart(cart)) {
    if (ui) ui.toast("Your browser couldn’t restore the item. Please try again.", { type: "error" });
    return;
  }
  renderCart();
  if (ui) {
    ui.toast(item.name + " restored to your cart.", { type: "success" });
    ui.pulseCartBadge();
  }
}

function updateQuantity(item, change) {
  const ui = window.PrimeFitUI;
  const cart = readCart();
  const current = cart[item._id] || 0;
  const quantity = change === "remove" ? 0 : current + change;

  if (!current || change > 0 && quantity > Math.min(maxQuantity, item.stock)) {
    renderCart();
    return;
  }

  if (quantity > 0) {
    cart[item._id] = quantity;
  } else {
    delete cart[item._id];
  }

  if (!saveCart(cart)) {
    if (ui) ui.toast("Your browser couldn’t update the cart. Please try again.", { type: "error" });
    return;
  }

  renderCart();

  if (change === "remove") {
    if (ui) {
      ui.toast(item.name + " removed from your cart.", {
        type: "info",
        action: { label: "Undo", onClick: function () { restoreCartItem(item, current); } }
      });
    }
  } else if (ui) {
    ui.toast(item.name + " quantity updated to " + quantity + ".", { type: "success" });
  }

  const updatedRow = document.getElementById(item._id);
  if (updatedRow) {
    const button = updatedRow.querySelector(change > 0 ? ".quantity-increase" : ".quantity-decrease");
    (button.disabled ? updatedRow.querySelector(".cart-remove") : button).focus();
  } else {
    const nextButton = cartItems.querySelector(".cart-remove") || document.querySelector("#browse-products");
    if (nextButton) nextButton.focus();
  }
}

function renderCart() {
  const items = getCartItems();
  const count = getItemCount(items);
  cartLayout.hidden = count === 0;
  cartEmpty.hidden = count > 0;
  document.querySelector("#cart-item-count").textContent = count ? `${count} ${count === 1 ? "item" : "items"}` : "";
  document.querySelector("#cart-total").textContent = formatPrice(getCartTotal(items));
  cartItems.replaceChildren();

  for (const item of items) {
    const row = cartTemplate.content.cloneNode(true);
    row.querySelector(".cart-item").id = item._id;
    row.querySelector(".cart-image").src = item.image;
    row.querySelector(".cart-item-name").textContent = item.name;
    const price = row.querySelector(".cart-unit-price");
    price.textContent = formatPrice(item.price) + " each";
    if (item.quantity > item.stock) {
      price.textContent += " · Only " + item.stock + " available. Reduce or remove this item.";
    }
    row.querySelector(".cart-line-total").textContent = formatPrice(item.price * item.quantity);
    row.querySelector(".quantity-value").textContent = item.quantity;

    const decrease = row.querySelector(".quantity-decrease");
    const increase = row.querySelector(".quantity-increase");
    const remove = row.querySelector(".cart-remove");
    decrease.disabled = item.quantity === 1;
    increase.disabled = item.quantity >= Math.min(maxQuantity, item.stock);
    decrease.setAttribute("aria-label", `Decrease quantity of ${item.name}`);
    increase.setAttribute("aria-label", `Increase quantity of ${item.name}`);
    remove.setAttribute("aria-label", `Remove ${item.name}`);
    decrease.addEventListener("click", () => updateQuantity(item, -1));
    increase.addEventListener("click", () => updateQuantity(item, 1));
    remove.addEventListener("click", () => updateQuantity(item, "remove"));
    cartItems.append(row);
  }
}

showCartEmptyState();
startStore(renderCart);
window.addEventListener("storage", renderCart);

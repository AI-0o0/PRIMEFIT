const cartStorageKey = "primefit-cart";
const maxQuantity = 99;
const priceFormat = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

function formatPrice(price) {
  return priceFormat.format(price);
}

// Store quantities by product ID. Product names and prices come from the catalog.
function readCart() {
  const cart = {};

  try {
    const savedCart = JSON.parse(localStorage.getItem(cartStorageKey)) || {};
    for (const product of products) {
      const quantity = savedCart[product.id];
      if (Number.isSafeInteger(quantity) && quantity > 0) {
        cart[product.id] = Math.min(quantity, maxQuantity);
      }
    }
  } catch {
    return {};
  }

  return cart;
}

function saveCart(cart) {
  try {
    localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  } catch {
    return false;
  }

  updateCartCount();
  return true;
}

function getCartItems() {
  const cart = readCart();
  return products
    .filter(product => cart[product.id])
    .map(product => ({ ...product, quantity: cart[product.id] }));
}

function getItemCount(items) {
  return items.reduce((count, item) => count + item.quantity, 0);
}

function getCartTotal(items) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

function updateCartCount() {
  const count = getItemCount(getCartItems());
  for (const badge of document.querySelectorAll("[data-cart-count]")) {
    badge.textContent = count;
  }
}

function watchCart(refresh) {
  window.addEventListener("storage", event => {
    if (event.key === cartStorageKey || event.key === null) {
      refresh();
    }
  });

  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      refresh();
    }
  });
}

updateCartCount();
watchCart(updateCartCount);

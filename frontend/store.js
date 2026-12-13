let products = [];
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
      const quantity = savedCart[product._id];
      if (Number.isSafeInteger(quantity) && quantity > 0) {
        cart[product._id] = Math.min(quantity, maxQuantity);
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
    .filter(product => cart[product._id])
    .map(product => ({ ...product, quantity: cart[product._id] }));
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

function addToCart(product, catalogStatus, amount = 1) {
  const cart = readCart();
  const quantity = cart[product._id] || 0;

  if (quantity + amount > Math.min(maxQuantity, product.stock)) {
    catalogStatus.textContent = `You can add up to ${Math.min(maxQuantity, product.stock)} in total.`;
    return;
  }

  cart[product._id] = quantity + amount;
  catalogStatus.textContent = saveCart(cart)
    ? `Added ${product.name} to your cart.`
    : "Your browser couldn’t save the cart. Please enable site storage and try again.";
}

async function startStore(render) {
  try {
    products = await request("/api/products");
    updateCartCount();
    await render();
    window.addEventListener("storage", updateCartCount);
    window.addEventListener("pageshow", event => {
      if (event.persisted) location.reload();
    });
  } catch (error) {
    document.querySelector(".store-status").textContent = "Unable to load the store. " + error.message;
  }
}

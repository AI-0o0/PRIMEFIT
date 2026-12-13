const searchInput = document.querySelector("#product-search");
const categorySelect = document.querySelector("#product-category");
const productGrid = document.querySelector("#product-grid");
const productCount = document.querySelector("#product-count");
const catalogStatus = document.querySelector("#catalog-status");
const productCard = document.querySelector("#product-card");

for (const category of new Set(products.map(product => product.category))) {
  categorySelect.add(new Option(category, category.toLowerCase()));
}

const categoryFromLink = new URLSearchParams(location.search).get("category");
if (Array.from(categorySelect.options).some(option => option.value === categoryFromLink)) {
  categorySelect.value = categoryFromLink;
}

function addToCart(product) {
  const cart = readCart();
  const quantity = cart[product.id] || 0;

  if (quantity >= maxQuantity) {
    catalogStatus.textContent = `Your cart already has ${maxQuantity} of this item.`;
    return;
  }

  cart[product.id] = quantity + 1;
  catalogStatus.textContent = saveCart(cart)
    ? `Added ${product.name} to your cart.`
    : "Your browser couldn’t save the cart. Please enable site storage and try again.";
}

function renderProducts() {
  const search = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  const matches = products.filter(product => {
    const searchableText = `${product.name} ${product.description} ${product.category}`.toLowerCase();
    const matchesCategory = !category || product.category.toLowerCase() === category;
    return matchesCategory && searchableText.includes(search);
  });

  productGrid.replaceChildren();
  productCount.textContent = `${matches.length} ${matches.length === 1 ? "product" : "products"}`;
  document.querySelector("#no-products").hidden = matches.length > 0;

  for (const product of matches) {
    const card = productCard.content.cloneNode(true);
    const photo = card.querySelector(".product-image");
    photo.src = product.image;
    photo.alt = product.imageAlt;
    card.querySelector(".product-category").textContent = product.category;
    card.querySelector(".product-name").textContent = product.name;
    card.querySelector(".product-description").textContent = product.description;
    card.querySelector(".product-price").textContent = formatPrice(product.price);

    const addButton = card.querySelector(".add-to-cart");
    addButton.setAttribute("aria-label", `Add ${product.name} to cart`);
    addButton.addEventListener("click", () => addToCart(product));
    productGrid.append(card);
  }
}

searchInput.addEventListener("input", renderProducts);
categorySelect.addEventListener("change", renderProducts);
renderProducts();

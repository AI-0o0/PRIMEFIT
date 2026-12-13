const searchInput = document.querySelector("#product-search");
const categorySelect = document.querySelector("#product-category");
const productGrid = document.querySelector("#product-grid");
const productCount = document.querySelector("#product-count");
const catalogStatus = document.querySelector("#catalog-status");
const productCard = document.querySelector("#product-card");

let listing = [];

async function startCatalog() {
  const categories = await request("/api/categories");
  for (const category of categories) {
    categorySelect.add(new Option(category.name, category.name.toLowerCase()));
  }
  categorySelect.value = new URLSearchParams(location.search).get("category") || "";
  if (!categorySelect.value) categorySelect.value = "";
  await loadListing();
}

async function loadListing() {
  const category = categorySelect.value;
  try {
    const result = category ? await request("/api/products?category=" + encodeURIComponent(category)) : products;
    if (category !== categorySelect.value) return;
    listing = result;
    catalogStatus.textContent = "";
    renderProducts();
  } catch (error) {
    catalogStatus.textContent = error.message;
  }
}

function renderProducts() {
  const search = searchInput.value.trim().toLowerCase();
  const matches = listing.filter(product => {
    const searchableText = `${product.name} ${product.description} ${product.category}`.toLowerCase();
    return searchableText.includes(search);
  });

  productGrid.replaceChildren();
  productCount.textContent = `${matches.length} ${matches.length === 1 ? "product" : "products"}`;
  document.querySelector("#no-products").hidden = matches.length > 0;

  for (const product of matches) {
    const card = productCard.content.cloneNode(true);
    const photo = card.querySelector(".product-image");
    photo.src = product.image;
    photo.alt = product.name;
    const url = "product-details.html?id=" + product._id;
    card.querySelector(".photo-link").href = url;
    card.querySelector(".product-name a").href = url;
    card.querySelector(".product-category").textContent = product.category;
    card.querySelector(".product-name a").textContent = product.name;
    card.querySelector(".product-description").textContent = product.description;
    card.querySelector(".product-price").textContent = formatPrice(product.price);

    const addButton = card.querySelector(".add-to-cart");
    addButton.setAttribute("aria-label", `Add ${product.name} to cart`);
    if (!product.stock) {
      addButton.disabled = true;
      addButton.textContent = "Sold out";
    }
    addButton.addEventListener("click", () => addToCart(product, catalogStatus));
    productGrid.append(card);
  }
}

searchInput.addEventListener("input", renderProducts);
categorySelect.addEventListener("change", loadListing);
startStore(startCatalog);

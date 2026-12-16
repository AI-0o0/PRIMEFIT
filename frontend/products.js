const searchInput = document.querySelector("#product-search");
const categorySelect = document.querySelector("#product-category");
const productGrid = document.querySelector("#product-grid");
const productCount = document.querySelector("#product-count");
const catalogStatus = document.querySelector("#catalog-status");
const productCard = document.querySelector("#product-card");
const noProducts = document.querySelector("#no-products");

const WISHLIST_KEY = "primefit-wishlist";
const LOW_STOCK_LIMIT = 5;
const WISHLIST_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7 2.7C19 15.6 12 20 12 20Z"/></svg>';

let listing = [];

function readWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem(WISHLIST_KEY));
    return Array.isArray(saved) ? saved.map(String) : [];
  } catch (error) {
    return [];
  }
}

function saveWishlist(ids) {
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
    return true;
  } catch (error) {
    return false;
  }
}

function renderSkeletons() {
  productGrid.setAttribute("aria-busy", "true");
  productCount.textContent = "";
  noProducts.hidden = true;
  productGrid.replaceChildren();
  for (let index = 0; index < 8; index += 1) {
    const card = document.createElement("article");
    card.className = "product-card ui-skeleton-card";
    card.setAttribute("aria-hidden", "true");
    const media = document.createElement("div");
    media.className = "ui-skeleton ui-skeleton-media";
    const copy = document.createElement("div");
    copy.className = "ui-skeleton-copy";
    for (let line = 0; line < 4; line += 1) {
      const bar = document.createElement("span");
      bar.className = "ui-skeleton ui-skeleton-line";
      copy.append(bar);
    }
    card.append(media, copy);
    productGrid.append(card);
  }
}

function resetFilters() {
  searchInput.value = "";
  categorySelect.value = "";
  loadListing();
}

function buildEmptyState() {
  const ui = window.PrimeFitUI;
  if (!ui) return;
  noProducts.replaceChildren(ui.emptyState({
    icon: "search",
    title: "No products found",
    message: "Try a different search or clear the filters to see the full catalog.",
    actionLabel: "Clear filters",
    actionId: "clear-filters",
    onAction: resetFilters
  }));
}

function buildWishlistButton(product) {
  const saved = readWishlist();
  const isSaved = saved.includes(product._id);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "product-wishlist" + (isSaved ? " is-active" : "");
  button.innerHTML = WISHLIST_ICON;
  button.setAttribute("aria-pressed", isSaved ? "true" : "false");
  button.setAttribute("aria-label", (isSaved ? "Remove " : "Save ") + product.name + (isSaved ? " from" : " to") + " wishlist");
  button.title = isSaved ? "Remove from wishlist" : "Save to wishlist";
  button.addEventListener("click", function () {
    const ids = readWishlist();
    const index = ids.indexOf(product._id);
    const ui = window.PrimeFitUI;
    if (index === -1) {
      ids.push(product._id);
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      button.setAttribute("aria-label", "Remove " + product.name + " from wishlist");
      button.title = "Remove from wishlist";
      if (ui) ui.toast("Saved " + product.name + " to your wishlist.", { type: "success" });
    } else {
      ids.splice(index, 1);
      button.classList.remove("is-active");
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", "Save " + product.name + " to wishlist");
      button.title = "Save to wishlist";
      if (ui) ui.toast("Removed " + product.name + " from your wishlist.", { type: "info" });
    }
    if (!saveWishlist(ids) && ui) {
      ui.toast("Your browser couldn’t save the wishlist. Please enable site storage.", { type: "error" });
    }
  });
  return button;
}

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

  productGrid.removeAttribute("aria-busy");
  productGrid.replaceChildren();
  productCount.textContent = `${matches.length} ${matches.length === 1 ? "product" : "products"}`;
  noProducts.hidden = matches.length > 0;

  for (const product of matches) {
    const card = productCard.content.cloneNode(true);
    const article = card.querySelector(".product-card");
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
    article.append(buildWishlistButton(product));

    if (product.stock > 0 && product.stock <= LOW_STOCK_LIMIT) {
      const lowStock = document.createElement("span");
      lowStock.className = "product-low-stock";
      lowStock.textContent = product.stock === 1 ? "Only 1 left" : "Only " + product.stock + " left";
      article.append(lowStock);
    }

    const addButton = card.querySelector(".add-to-cart");
    addButton.setAttribute("aria-label", `Add ${product.name} to cart`);
    if (!product.stock) {
      addButton.disabled = true;
      addButton.textContent = "Sold out";
    }
    addButton.addEventListener("click", () => addToCart(product, 1, photo));
    productGrid.append(card);
  }
}

renderSkeletons();
buildEmptyState();
searchInput.addEventListener("input", renderProducts);
categorySelect.addEventListener("change", loadListing);
startStore(startCatalog);

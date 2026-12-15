// Admin product management: list, search/filter, add, edit and delete.

const productForm = document.querySelector("#product-form");
const productFields = productForm.elements;
const productSave = productForm.querySelector("button[type=submit]");
const productCancel = document.querySelector("#cancel");
const productFormPanel = document.querySelector("#product-form-panel");
const productFormTitle = document.querySelector("#product-form-title");
const productFormSubtitle = document.querySelector("#product-form-subtitle");
const productsStatus = document.querySelector("#products-status");
const productTableBody = document.querySelector("#products-table tbody");
const productSearch = document.querySelector("#product-search");
const categoryFilter = document.querySelector("#category-filter");
const productFilterCount = document.querySelector("#product-filter-count");

const LOW_STOCK_THRESHOLD = 5;
const productPriceFormat = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

let adminProducts = [];
let adminCategories = [];
let editingProductId = "";

function formatProductPrice(price) {
  return productPriceFormat.format(price);
}

function setCategoryImage() {
  const selected = productFields.category.selectedOptions[0];
  if (selected && selected.dataset.image) {
    productFields.image.value = selected.dataset.image;
  }
}

function resetProductForm() {
  productForm.reset();
  editingProductId = "";
  productSave.textContent = "Add product";
  productCancel.hidden = true;
  productFormTitle.textContent = "Add a product";
  productFormSubtitle.textContent = "Fill in the product details below.";
  if (productFields.category.options.length) {
    productFields.category.selectedIndex = 0;
  }
  setCategoryImage();
}

function startEditingProduct(product) {
  editingProductId = product._id;
  for (const key of ["name", "category", "price", "stock", "description", "image"]) {
    productFields[key].value = product[key];
  }
  productSave.textContent = "Save changes";
  productCancel.hidden = false;
  productFormTitle.textContent = "Edit product";
  productFormSubtitle.textContent = "Update the details for " + product.name + ".";
  productFormPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  productFields.name.focus();
}

function populateCategorySelects() {
  productFields.category.replaceChildren();
  categoryFilter.replaceChildren(new Option("All categories", ""));
  for (const category of adminCategories) {
    const option = new Option(category.name, category.name);
    option.dataset.image = category.image;
    productFields.category.add(option);
    categoryFilter.add(new Option(category.name, category.name));
  }
}

function productStatus(product) {
  if (product.stock <= 0) return { label: "Out of stock", className: "admin-badge-muted" };
  if (product.stock <= LOW_STOCK_THRESHOLD) return { label: "Low stock", className: "admin-badge-accent" };
  return { label: "In stock", className: "" };
}

function renderProductTable() {
  const searchTerm = productSearch.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const filtered = adminProducts.filter(function (product) {
    if (category && product.category !== category) return false;
    if (!searchTerm) return true;
    return [product.name, product.category, product.description]
      .some(function (value) { return String(value || "").toLowerCase().includes(searchTerm); });
  });

  productFilterCount.textContent = "Showing " + filtered.length + " of " + adminProducts.length + " products.";
  productTableBody.replaceChildren();

  if (!filtered.length) {
    const row = productTableBody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 7;
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = adminProducts.length ? "No products match your filters." : "No products yet.";
    cell.append(empty);
    return;
  }

  for (const product of filtered) {
    const row = productTableBody.insertRow();

    const imageCell = row.insertCell();
    const image = document.createElement("img");
    image.className = "admin-product-thumb";
    image.src = product.image;
    image.alt = "";
    image.loading = "lazy";
    imageCell.append(image);

    const nameCell = row.insertCell();
    nameCell.className = "admin-cell-strong";
    nameCell.textContent = product.name;
    nameCell.title = product.description || "";

    row.insertCell().textContent = product.category;
    row.insertCell().textContent = formatProductPrice(product.price);
    row.insertCell().textContent = product.stock;

    const statusCell = row.insertCell();
    const badge = document.createElement("span");
    const status = productStatus(product);
    badge.className = "admin-badge" + (status.className ? " " + status.className : "");
    badge.textContent = status.label;
    statusCell.append(badge);

    const actionsCell = row.insertCell();
    const actions = document.createElement("div");
    actions.className = "admin-inline-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "store-button admin-button-ghost admin-button-small";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", function () { startEditingProduct(product); });
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "store-button admin-button-ghost admin-button-small admin-button-danger";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", function () { removeProduct(product); });
    actions.append(editButton, deleteButton);
    actionsCell.append(actions);
  }
}

async function reloadProducts() {
  adminProducts = await request("/api/products");
  renderProductTable();
}

async function removeProduct(product) {
  if (!confirm("Delete " + product.name + "?")) return;
  try {
    await request("/api/products/" + product._id, "DELETE");
    if (editingProductId === product._id) resetProductForm();
    await reloadProducts();
    alert("Product deleted.");
  } catch (error) {
    productsStatus.textContent = error.message;
    alert(error.message);
  }
}

async function handleProductSubmit(event) {
  event.preventDefault();
  productsStatus.textContent = "";
  productSave.disabled = true;
  const editing = Boolean(editingProductId);
  const data = Object.fromEntries(new FormData(productForm));
  data.price = Number(data.price);
  data.stock = Number(data.stock);
  try {
    if (editingProductId) {
      await request("/api/products/" + editingProductId, "PUT", data);
    } else {
      await request("/api/products", "POST", data);
    }
    resetProductForm();
    await reloadProducts();
    alert(editing ? "Changes saved." : "Product added.");
  } catch (error) {
    productsStatus.textContent = error.message;
    alert(error.message);
  } finally {
    productSave.disabled = false;
  }
}

(async function initProductsPage() {
  const user = await initAdminShell("products", "Products", { roles: ["super_admin", "admin"] });
  if (!user) return;

  try {
    const [products, categories] = await Promise.all([
      request("/api/products"),
      request("/api/categories")
    ]);
    adminProducts = products;
    adminCategories = categories;
  } catch (error) {
    productsStatus.textContent = "Unable to load products. " + error.message;
    return;
  }

  populateCategorySelects();
  resetProductForm();
  renderProductTable();

  productForm.addEventListener("submit", handleProductSubmit);
  productCancel.addEventListener("click", resetProductForm);
  productFields.category.addEventListener("change", setCategoryImage);
  productSearch.addEventListener("input", renderProductTable);
  categoryFilter.addEventListener("change", renderProductTable);
})();

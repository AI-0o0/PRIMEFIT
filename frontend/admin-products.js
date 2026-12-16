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

function filteredProducts() {
  const searchTerm = productSearch.value.trim().toLowerCase();
  const category = categoryFilter.value;
  return adminProducts.filter(function (product) {
    if (category && product.category !== category) return false;
    if (!searchTerm) return true;
    return [product.name, product.category, product.description]
      .some(function (value) { return String(value || "").toLowerCase().includes(searchTerm); });
  });
}

function resetProductFilters() {
  productSearch.value = "";
  categoryFilter.value = "";
  renderProductTable();
}

function productEmptyState(title, message, actionLabel, onAction) {
  const ui = window.PrimeFitUI;
  if (!ui) {
    const empty = document.createElement("p");
    empty.className = "admin-empty";
    empty.textContent = message;
    return empty;
  }
  return ui.emptyState({ icon: "search", title: title, message: message, actionLabel: actionLabel, onAction: onAction });
}

function exportProductsCsv() {
  const ui = window.PrimeFitUI;
  if (!ui) return;
  const rows = [["Name", "Category", "Price", "Stock", "Status", "Description"]];
  for (const product of filteredProducts()) {
    rows.push([
      product.name,
      product.category,
      product.price,
      product.stock,
      productStatus(product).label,
      product.description || ""
    ]);
  }
  ui.downloadCsv("primefit-products.csv", rows);
  ui.toast("Exported " + (rows.length - 1) + " product" + (rows.length === 2 ? "" : "s") + " to CSV.", { type: "success" });
}

function renderProductTable() {
  const filtered = filteredProducts();

  productFilterCount.textContent = "Showing " + filtered.length + " of " + adminProducts.length + " products.";
  productTableBody.replaceChildren();

  if (!filtered.length) {
    const row = productTableBody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 7;
    if (adminProducts.length) {
      cell.append(productEmptyState(
        "No products match your filters",
        "Try a different search term or reset the category filter.",
        "Clear filters",
        resetProductFilters
      ));
    } else {
      cell.append(productEmptyState(
        "No products yet",
        "Add your first product with the form above to start selling.",
        "Add a product",
        function () { productFields.name.focus(); productFormPanel.scrollIntoView({ behavior: "smooth", block: "start" }); }
      ));
    }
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
  const ui = window.PrimeFitUI;
  const confirmed = await ui.confirm({
    tone: "danger",
    title: "Delete " + product.name + "?",
    message: "This removes the product from the catalog permanently. Existing orders keep their saved item details.",
    confirmLabel: "Delete product",
    cancelLabel: "Keep product"
  });
  if (!confirmed) return;
  try {
    await request("/api/products/" + product._id, "DELETE");
    if (editingProductId === product._id) resetProductForm();
    await reloadProducts();
    productsStatus.textContent = "";
    if (ui) ui.toast(product.name + " deleted.", { type: "success" });
  } catch (error) {
    productsStatus.textContent = error.message;
    if (ui) ui.toast(error.message, { type: "error" });
  }
}

async function handleProductSubmit(event) {
  event.preventDefault();
  const ui = window.PrimeFitUI;
  productsStatus.textContent = "";
  if (ui) ui.setBusy(productSave, true);
  else productSave.disabled = true;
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
    const message = editing ? "Product changes saved." : "Product added.";
    if (ui) ui.toast(message, { type: "success" });
  } catch (error) {
    productsStatus.textContent = error.message;
    if (ui) ui.toast(error.message, { type: "error" });
  } finally {
    if (ui) ui.setBusy(productSave, false);
    else productSave.disabled = false;
  }
}

(async function initProductsPage() {
  const user = await initAdminShell("products", "Products", { roles: ["super_admin", "admin"] });
  if (!user) return;

  const ui = window.PrimeFitUI;
  if (ui) ui.tableSkeleton(productTableBody, 7, 5);

  try {
    const [products, categories] = await Promise.all([
      request("/api/products"),
      request("/api/categories")
    ]);
    adminProducts = products;
    adminCategories = categories;
  } catch (error) {
    productTableBody.replaceChildren();
    productsStatus.textContent = "Unable to load products. " + error.message;
    if (ui) ui.toast("Unable to load products. " + error.message, { type: "error" });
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
  const exportButton = document.querySelector("#products-export");
  if (exportButton) exportButton.addEventListener("click", exportProductsCsv);
})();

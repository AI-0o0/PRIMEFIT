const form = document.querySelector("#product-form");
const fields = form.elements;
const save = form.querySelector("button");
const cancel = document.querySelector("#cancel");
const message = document.querySelector(".store-status");
const table = document.querySelector("tbody");
let editingId = "";

function startEditing(product) {
  editingId = product._id;
  for (const key of ["name", "category", "price", "stock", "description", "image"]) {
    fields[key].value = product[key];
  }
  save.textContent = "Save changes";
  cancel.hidden = false;
  message.textContent = "";
  form.scrollIntoView();
  fields.name.focus();
}

function resetForm() {
  form.reset();
  editingId = "";
  save.textContent = "Add product";
  cancel.hidden = true;
  setCategoryImage();
}

function setCategoryImage() {
  const selected = fields.category.selectedOptions[0];
  fields.image.value = selected.dataset.image;
}

async function reloadTable() {
  products = await request("/api/products");
  updateCartCount();
  showTable();
}

async function removeProduct(product) {
  if (!confirm("Delete " + product.name + "?")) return;
  try {
    await request("/api/products/" + product._id, "DELETE");
    if (editingId === product._id) resetForm();
    await reloadTable();
    message.textContent = "Product deleted.";
  } catch (error) {
    message.textContent = error.message;
  }
}

function showTable() {
  table.replaceChildren();
  for (const product of products) {
    const row = table.insertRow();
    row.insertCell().textContent = product.name;
    row.insertCell().textContent = product.category;
    row.insertCell().textContent = formatPrice(product.price);
    row.insertCell().textContent = product.stock;
    const actions = row.insertCell();
    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.onclick = () => startEditing(product);
    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.onclick = () => removeProduct(product);
    actions.append(edit, remove);
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  save.disabled = true;
  const data = Object.fromEntries(new FormData(form));
  try {
    if (editingId) {
      await request("/api/products/" + editingId, "PUT", data);
      message.textContent = "Changes saved.";
    } else {
      await request("/api/products", "POST", data);
      message.textContent = "Product added.";
    }
    resetForm();
    await reloadTable();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    save.disabled = false;
  }
});

async function startManagement() {
  const categories = await request("/api/categories");
  for (const category of categories) {
    const option = new Option(category.name, category.name);
    option.dataset.image = category.image;
    fields.category.add(option);
  }
  setCategoryImage();
  fields.category.onchange = setCategoryImage;
  cancel.onclick = resetForm;
  showTable();
}

startStore(startManagement);

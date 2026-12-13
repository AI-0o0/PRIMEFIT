const details = document.querySelector(".details");
const message = document.querySelector(".store-status");

async function showProduct() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    message.textContent = "Choose a product from the catalog.";
    return;
  }
  const product = await request("/api/products/" + encodeURIComponent(id));
  document.title = product.name + " | PrimeFit";
  const image = details.querySelector("img");
  image.src = product.image;
  image.alt = product.name;
  details.querySelector("h1").textContent = product.name;
  details.querySelector(".product-category").textContent = product.category;
  details.querySelector(".product-description").textContent = product.description;
  details.querySelector(".product-price").textContent = formatPrice(product.price);
  details.querySelector(".availability").textContent = product.stock ? product.stock + " in stock" : "Sold out";
  const form = details.querySelector("form");
  form.hidden = !product.stock;
  const quantity = form.querySelector("input");
  quantity.max = Math.min(product.stock, maxQuantity);
  form.addEventListener("submit", event => {
    event.preventDefault();
    addToCart(product, message, Number(quantity.value));
  });
  details.hidden = false;
}

startStore(showProduct);

async function loadCategories() {
  const section = document.querySelector("#shop");
  try {
    const categories = await request("/api/categories");
    for (const category of categories) {
      const key = category.name.toLowerCase();
      const link = document.createElement("a");
      link.className = "category " + key;
      link.href = "products.html?category=" + encodeURIComponent(key);
      const image = new Image(254, 373);
      image.src = category.image;
      image.alt = category.alt;
      const title = document.createElement("h2");
      title.textContent = category.label;
      link.append(image, title);
      section.append(link);
    }
  } catch (error) {
    section.textContent = "Could not load categories. Open PrimeFit through the local server.";
  }
}

loadCategories().then(showHeadings);

// Fill landing page contact text from the public settings API.
// If the request fails or a field is empty, the hardcoded HTML text stays in place.
(function loadLandingContactInfo() {
  function cleanValue(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function setTextWithIcon(element, value) {
    if (!element) return;
    const icon = element.querySelector("img");
    element.textContent = value;
    if (icon) element.prepend(icon);
  }

  async function applySettings() {
    let settings;
    try {
      const response = await fetch("/api/settings", {
        cache: "no-store",
        credentials: "same-origin"
      });
      if (!response.ok) return;
      settings = await response.json();
    } catch (error) {
      return;
    }
    if (!settings || typeof settings !== "object") return;

    const footer = document.querySelector("footer#contact");
    if (!footer) return;

    const storeName = cleanValue(settings.storeName);
    if (storeName) {
      const wordmark = footer.querySelector(".footer-main > .wordmark");
      if (wordmark) wordmark.textContent = storeName;
      const copyright = footer.querySelector(".footer-bottom p");
      if (copyright) copyright.textContent = "© 2026 " + storeName + ". All Rights Reserved.";
    }

    const email = cleanValue(settings.email);
    if (email) {
      const emailLink = footer.querySelector('.footer-main a[href^="mailto:"]');
      if (emailLink) {
        emailLink.textContent = email;
        emailLink.setAttribute("href", "mailto:" + email);
      }
    }

    const phone = cleanValue(settings.phone);
    if (phone) {
      const phoneLink = footer.querySelector('.contact-info a[href^="tel:"]');
      if (phoneLink) {
        setTextWithIcon(phoneLink, phone);
        phoneLink.setAttribute("href", "tel:" + phone.replace(/[^\d+]/g, ""));
      }
    }

    const address = cleanValue(settings.address);
    if (address) {
      const addressElement = footer.querySelector(".contact-info span");
      if (addressElement) setTextWithIcon(addressElement, address);
    }
  }

  applySettings();
})();

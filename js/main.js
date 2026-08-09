(function () {
  "use strict";

  // Mobile nav toggle
  var toggle = document.querySelector(".nav-toggle");
  var mobileNav = document.getElementById("mobile-nav");

  if (toggle && mobileNav) {
    toggle.addEventListener("click", function () {
      var isOpen = mobileNav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileNav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // GA4 event tracking on every Call / WhatsApp CTA.
  // Fires "contact_click" with which method (call/whatsapp) and which
  // section of the page the click came from, so traffic + actions can
  // both be analyzed in Google Analytics. No-ops safely if gtag isn't
  // loaded yet (e.g. before a real Measurement ID is configured).
  document.querySelectorAll("[data-analytics='contact_click']").forEach(function (el) {
    el.addEventListener("click", function () {
      if (typeof gtag === "function") {
        gtag("event", "contact_click", {
          method: el.getAttribute("data-method") || "unknown",
          location: el.getAttribute("data-loc") || "unknown",
        });
      }
    });
  });
})();

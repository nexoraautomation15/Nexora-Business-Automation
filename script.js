(function () {
  "use strict";

  var WHATSAPP_NUMBER = "919167585525";
  var WEB3FORMS_KEY = "fd22c755-9c98-4566-8c99-34ecffe89f4a";

  function track(eventName, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, params || {});
    }
  }

  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Capture visitor location (best-effort) for owner dashboard/contact context
  var locationField = document.getElementById("leadLocation");
  var visitorLocation = "Unknown";
  function setLocation(text) {
    visitorLocation = text;
    if (locationField) locationField.value = text;
  }
  try {
    fetch("https://ipapi.co/json/", { headers: { "Accept": "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        var parts = [d.city, d.region, d.country_name].filter(Boolean);
        var loc = parts.length ? parts.join(", ") : "Unknown";
        if (d.ip) loc += " (IP: " + d.ip + ")";
        setLocation(loc);
      })
      .catch(function () { /* ignore */ });
  } catch (e) { /* ignore */ }

  // Track contact link clicks
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("wa.me") !== -1) {
      track("contact_click", { method: "whatsapp", link_url: href, page_location: window.location.href });
    } else if (href.indexOf("tel:") === 0) {
      track("contact_click", { method: "phone", link_url: href, page_location: window.location.href });
    } else if (href.indexOf("mailto:") === 0) {
      track("contact_click", { method: "email", link_url: href, page_location: window.location.href });
    }
  });

  var form = document.getElementById("leadForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = document.getElementById("formStatus");
      var submitBtn = document.getElementById("leadSubmit");
      var data = new FormData(form);
      var name = (data.get("name") || "").toString().trim();
      var phone = (data.get("phone") || "").toString().trim();
      var email = (data.get("email") || "").toString().trim();
      var business = (data.get("business") || "").toString().trim();
      var service = (data.get("service") || "").toString().trim();
      var message = (data.get("message") || "").toString().trim();
      var consent = data.get("consent");

      if (!name) {
        var nameInput = form.querySelector('input[name="name"]');
        if (nameInput) nameInput.focus();
        return;
      }
      if (!phone) {
        var phoneInput = form.querySelector('input[name="phone"]');
        if (phoneInput) phoneInput.focus();
        return;
      }
      if (!consent) {
        if (status) { status.textContent = "Please tick the consent box so we can contact you."; status.className = "form-foot error"; }
        return;
      }

      if (status) { status.textContent = "Sending your enquiry..."; status.className = "form-foot"; }
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Sending..."; }

      var payload = {
        access_key: WEB3FORMS_KEY,
        subject: "New Website Enquiry - Nexora (" + service + ")",
        from_name: "Nexora Website",
        name: name,
        phone: phone,
        email: email || "Not provided",
        business: business || "Not provided",
        service: service,
        message: message || "Not provided",
        visitor_location: (locationField && locationField.value) ? locationField.value : visitorLocation,
        page_url: window.location.href,
        referrer: document.referrer || "Direct",
        submitted_at: new Date().toISOString(),
        botcheck: ""
      };

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.success) {
          track("generate_lead", { method: "form", service: service, location: payload.visitor_location });
          if (status) { status.textContent = "Thank you! Your enquiry was sent. We’ll contact you shortly."; status.className = "form-foot success"; }
          form.reset();
          if (locationField) locationField.value = visitorLocation;
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Send enquiry"; }
        } else {
          throw new Error((res && res.message) || "Submission failed");
        }
      })
      .catch(function () {
        // Fallback to WhatsApp so lead is not lost
        track("generate_lead_fallback", { method: "whatsapp", service: service });
        var lines = [
          "Hi Nexora, I'd like a free check.",
          "Name: " + name,
          "Phone: " + phone
        ];
        if (email) lines.push("Email: " + email);
        if (business) lines.push("Business: " + business);
        if (service) lines.push("Interested in: " + service);
        if (message) lines.push("Message: " + message);
        lines.push("Location: " + ((locationField && locationField.value) ? locationField.value : visitorLocation));
        var url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
        if (status) { status.textContent = "Could not send automatically. Opening WhatsApp as backup..."; status.className = "form-foot error"; }
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Send enquiry"; }
        window.open(url, "_blank", "noopener");
      });
    });
  }

  var revealTargets = document.querySelectorAll(".card, .step, .offer-card, .contact-item, .chip, .section-head");
  if ("IntersectionObserver" in window && revealTargets.length) {
    revealTargets.forEach(function (el) { el.classList.add("reveal"); });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealTargets.forEach(function (el) { observer.observe(el); });
  }
})();

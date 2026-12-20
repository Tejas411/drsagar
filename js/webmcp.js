/* WebMCP: read-only tools for in-browser AI agents.
 *
 * Registers tools with navigator.modelContext.registerTool() on page load so an
 * agent running in the visitor's browser can look up the doctor's profile,
 * clinics, contact options and FAQ without scraping the page.
 *
 * Every answer is built from the JSON-LD block in index.html <head>, so there is
 * no second copy of phone numbers, hours or FAQ text to keep in sync here: edit
 * the JSON-LD (which already has to match the visible page) and the tools follow.
 *
 * No-ops in browsers without WebMCP. Nothing here sends data anywhere or takes
 * an action: the booking tool only builds a WhatsApp link for the user to open.
 */
(function () {
  "use strict";

  var mc = navigator.modelContext;
  if (!mc || typeof mc.registerTool !== "function") return;

  // ---- Read the page's structured data --------------------------------------
  var graph = [];
  document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
    try {
      var data = JSON.parse(s.textContent);
      graph = graph.concat(data["@graph"] || [data]);
    } catch (e) { /* ignore malformed blocks */ }
  });

  function isType(node, type) {
    var t = node["@type"];
    return Array.isArray(t) ? t.indexOf(type) !== -1 : t === type;
  }
  function nodesOfType(type) {
    return graph.filter(function (n) { return isType(n, type); });
  }

  var physician = nodesOfType("Physician")[0];
  var clinics = nodesOfType("MedicalClinic");
  var faqPage = nodesOfType("FAQPage")[0];
  if (!physician) return; // only the homepage carries the full graph

  // ---- Helpers ---------------------------------------------------------------
  var DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  function dayRange(days) {
    var idx = days.map(function (d) { return DAYS.indexOf(d); }).sort(function (a, b) { return a - b; });
    var consecutive = idx.every(function (v, i) { return i === 0 || v === idx[i - 1] + 1; });
    if (consecutive && idx.length > 2) return DAYS[idx[0]] + "–" + DAYS[idx[idx.length - 1]];
    return idx.map(function (i) { return DAYS[i]; }).join(" & ");
  }

  // Group opening-hours specs that share the same days into one readable line.
  function formatHours(specs) {
    var groups = {};
    var order = [];
    (specs || []).forEach(function (s) {
      var key = dayRange([].concat(s.dayOfWeek));
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(s.opens + "–" + s.closes);
    });
    return order.map(function (k) { return k + ": " + groups[k].join(", "); });
  }

  var phoneDigits = (physician.telephone || "").replace(/\D/g, "");
  var WHATSAPP_BASE = "https://wa.me/" + phoneDigits;

  function clinicInfo(c) {
    var a = c.address || {};
    var town = a.addressLocality || "";
    return {
      name: c.name,
      town: town,
      address: [town, a.addressRegion, a.postalCode].filter(Boolean).join(", "),
      phone: c.telephone,
      hours: formatHours(c.openingHoursSpecification),
      directions_url: "https://www.google.com/maps/dir/?api=1&destination=" +
        encodeURIComponent(c.name + ", " + town + ", " + (a.addressRegion || "")),
      note: "Call ahead to confirm before your visit."
    };
  }

  function result(data) {
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }

  var towns = clinics.map(function (c) { return (c.address || {}).addressLocality; }).filter(Boolean);

  // ---- Tools -------------------------------------------------------------------
  var tools = [
    {
      name: "get_doctor_profile",
      description: "Get Dr. Sagar Kolhe's profile: specialty, qualifications, conditions treated and languages spoken.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      execute: function () {
        return result({
          name: physician.name,
          job_title: physician.jobTitle,
          specialty: physician.medicalSpecialty,
          description: physician.description,
          qualifications: (physician.hasCredential || []).map(function (c) { return c.name; }),
          conditions_treated: (physician.availableService || []).map(function (s) {
            return { name: s.name, description: s.description };
          }),
          languages: physician.knowsLanguage,
          website: physician.url
        });
      }
    },
    {
      name: "get_clinic_locations",
      description: "List the clinics where Dr. Sagar Kolhe consults, with address, phone number, consulting hours and a Google Maps directions link. Optionally filter by town.",
      inputSchema: {
        type: "object",
        properties: {
          town: { type: "string", enum: towns, description: "Only return the clinic in this town." }
        }
      },
      annotations: { readOnlyHint: true },
      execute: function (input) {
        var town = input && input.town;
        var list = clinics
          .filter(function (c) { return !town || (c.address || {}).addressLocality === town; })
          .map(clinicInfo);
        return result({ clinics: list });
      }
    },
    {
      name: "get_contact_options",
      description: "Get the ways to contact Dr. Sagar Kolhe or book an appointment (phone, WhatsApp, email). No referral is needed.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      execute: function () {
        return result({
          phone: physician.telephone,
          whatsapp: WHATSAPP_BASE,
          email: physician.email,
          referral_required: false,
          emergency_note: "For a life-threatening emergency, go to the nearest hospital emergency department immediately. Do not use WhatsApp or email for emergencies.",
          clinic_phones: clinics.map(function (c) {
            return { clinic: c.name, phone: c.telephone };
          })
        });
      }
    },
    {
      name: "get_faq",
      description: "Get answers to frequently asked questions about consulting Dr. Sagar Kolhe (referrals, what to bring, which clinic, emergencies, languages). Optionally filter by a keyword.",
      inputSchema: {
        type: "object",
        properties: {
          keyword: { type: "string", description: "Only return questions or answers containing this word." }
        }
      },
      annotations: { readOnlyHint: true },
      execute: function (input) {
        var kw = ((input && input.keyword) || "").toLowerCase();
        var items = ((faqPage && faqPage.mainEntity) || []).map(function (q) {
          return { question: q.name, answer: (q.acceptedAnswer || {}).text };
        }).filter(function (qa) {
          return !kw || (qa.question + " " + qa.answer).toLowerCase().indexOf(kw) !== -1;
        });
        return result({ faq: items });
      }
    },
    {
      name: "create_whatsapp_booking_link",
      description: "Build a WhatsApp link with a pre-filled appointment request to Dr. Sagar Kolhe. This does not send anything or confirm a booking: give the link to the user so they can open it and send the message themselves. Do not include medical details.",
      inputSchema: {
        type: "object",
        properties: {
          clinic_town: { type: "string", enum: towns, description: "Preferred clinic town." },
          preferred_day: { type: "string", description: "Preferred day or date, e.g. 'Monday' or '5 January'." },
          patient_name: { type: "string", description: "Name to include in the message." }
        }
      },
      annotations: { readOnlyHint: true },
      execute: function (input) {
        input = input || {};
        var msg = "Hi Dr. Kolhe, I'd like to book an appointment";
        if (input.clinic_town) msg += " at the " + input.clinic_town + " clinic";
        if (input.preferred_day) msg += " on " + input.preferred_day;
        msg += ".";
        if (input.patient_name) msg += " Name: " + input.patient_name + ".";
        return result({
          whatsapp_url: WHATSAPP_BASE + "?text=" + encodeURIComponent(msg),
          message: msg,
          note: "Opening the link lets the user review and send the message in WhatsApp. Sending it requests an appointment; it is not confirmed until the clinic replies."
        });
      }
    }
  ];

  tools.forEach(function (tool) {
    try {
      mc.registerTool(tool);
    } catch (e) {
      // Already registered (e.g. script loaded twice) or API shape changed: skip quietly.
    }
  });
})();

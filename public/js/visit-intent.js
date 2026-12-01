/* Ask the visitor why they came — once every three hours, a few seconds in.
 *
 * Why: the site can measure that someone arrived but not what they wanted.
 * "I need a toilet in the next ten minutes" and "I am planning a trip" are
 * different products. This asks once, stores the answer, and never blocks.
 *
 * Rules:
 *   - random delay between 3 and 9 seconds, so it does not interrupt arrival
 *   - at most once every 3 hours per browser, dismissible, keyboard accessible
 *   - no identifiers: a per-session hash only, no cookies, no IP stored
 *   - failure is silent; the popup never depends on the network
 */
(function () {
  var SB_URL = "https://timnrnmmmmuqmcnuaend.supabase.co";
  var SB_KEY = "sb_publishable_HDo7lgQV4FBbLmfmSmTVmA_mT7NJIJ8";
  var TABLE = "visitor_intent";
  var THREE_HOURS = 3 * 60 * 60 * 1000;

  try {
    var last = +localStorage.getItem("vi_shown_at") || 0;
    if (Date.now() - last < THREE_HOURS) return;
  } catch (e) {
    return; // storage blocked: do not nag on every page
  }

  var OPTIONS = [
    { key: "need_now", label: "I need a toilet right now" },
    { key: "planning", label: "I am planning a trip" },
    { key: "baby_or_family", label: "I need baby changing or family facilities" },
    { key: "safety_women", label: "I am checking if it is safe for women" },
    { key: "work_or_commute", label: "I am looking along my commute" },
    { key: "just_browsing", label: "Just looking around" }
  ];
  var LANGS = [
    { code: "en", label: "English" },
    { code: "hi", label: "हिन्दी" },
    { code: "ta", label: "தமிழ்" },
    { code: "te", label: "తెలుగు" },
    { code: "bn", label: "বাংলা" },
    { code: "mr", label: "मराठी" }
  ];

  var delay = (Math.floor(Math.random() * 6000) + 3000);
  var session = (function () {
    try {
      var s = sessionStorage.getItem("vi_sid");
      if (!s) {
        s = Math.random().toString(36).slice(2, 12);
        sessionStorage.setItem("vi_sid", s);
      }
      return s;
    } catch (e) { return "anon"; }
  })();

  function stamp() { try { localStorage.setItem("vi_shown_at", String(Date.now())); } catch (e) {} }

  function send(intent, language, wantsTranslation) {
    try {
      fetch(SB_URL + "/rest/v1/" + TABLE, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SB_KEY,
          Authorization: "Bearer " + SB_KEY,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          intent: intent,
          language: language || null,
          wants_translation: !!wantsTranslation,
          page: location.pathname.slice(0, 200),
          device: /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop",
          session_hash: session
        })
      }).catch(function () {});
    } catch (e) {}
  }

  function close(el) {
    el.remove();
    document.removeEventListener("keydown", onKey);
  }

  function onKey(ev) {
    if (ev.key === "Escape") {
      var el = document.getElementById("vi-modal");
      if (el) close(el);
    }
  }

  function show() {
    if (document.getElementById("vi-modal")) return;
    stamp();

    var wrap = document.createElement("div");
    wrap.id = "vi-modal";
    wrap.className = "vi-backdrop";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "vi-title");
    wrap.innerHTML =
      '<div class="vi-card">' +
      '<button type="button" class="vi-x" aria-label="Close">×</button>' +
      '<h2 id="vi-title">What brings you here today?</h2>' +
      '<p class="vi-sub">One tap. It tells us which facilities to add first.</p>' +
      '<div class="vi-opts">' +
      OPTIONS.map(function (o) {
        return '<button type="button" class="vi-opt" data-intent="' + o.key + '">' + o.label + "</button>";
      }).join("") +
      "</div>" +
      '<label class="vi-lang">Show this site in ' +
      '<select data-lang>' +
      LANGS.map(function (l) { return '<option value="' + l.code + '">' + l.label + "</option>"; }).join("") +
      "</select></label>" +
      '<p class="vi-note">No account, no tracking cookies.</p>' +
      "</div>";

    document.body.appendChild(wrap);
    document.addEventListener("keydown", onKey);
    var first = wrap.querySelector(".vi-opt");
    if (first) first.focus();

    wrap.querySelector(".vi-x").addEventListener("click", function () { close(wrap); });
    wrap.addEventListener("click", function (ev) {
      if (ev.target === wrap) close(wrap);
    });
    wrap.querySelectorAll("[data-intent]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var lang = wrap.querySelector("[data-lang]").value;
        send(btn.getAttribute("data-intent"), lang, lang !== "en");
        wrap.querySelector(".vi-opts").innerHTML =
          '<p class="vi-thanks">Thank you — noted.</p>' +
          (lang !== "en" ? '<p class="vi-note">Translation into your language is coming next.</p>' : "");
      });
    });
  }

  setTimeout(function () {
    if (document.visibilityState === "visible") show();
  }, delay);
})();

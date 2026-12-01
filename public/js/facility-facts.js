/* Crowdsourced facility facts — one tap, no account.
 *
 * Why this exists: the map knows where a toilet is and what OSM tagged it with.
 * It does not know whether it is clean, whether there is soap or water, or
 * whether a woman would feel safe there at night. Those are the facts a Maps
 * pack cannot show, and they are what a visitor actually decides on.
 *
 * Rules:
 *   - every submission lands as status='pending' and is invisible until approved
 *   - one vote per facility per fact per day, throttled in localStorage
 *   - the block renders only after JS runs, so there is no layout shift and no
 *     empty shell for a crawler to index
 *   - a failure is silent: a broken network must never block the map
 */
(function () {
  var SB_URL = "https://timnrnmmmmuqmcnuaend.supabase.co";
  var SB_KEY = "sb_publishable_HDo7lgQV4FBbLmfmSmTVmA_mT7NJIJ8";
  var TABLE = "toilet_facility_facts";
  var DAY = 86400000;

  var FACTS = [
    { key: "clean", label: "Clean", positive: true },
    { key: "dirty", label: "Not clean", positive: false },
    { key: "soap", label: "Soap", positive: true },
    { key: "no_soap", label: "No soap", positive: false },
    { key: "water", label: "Water", positive: true },
    { key: "no_water", label: "No water", positive: false },
    { key: "baby_changing", label: "Baby changing", positive: true },
    { key: "attendant", label: "Attendant", positive: true },
    { key: "safe_night", label: "Feels safe at night", positive: true },
    { key: "unsafe_night", label: "Not safe at night", positive: false }
  ];

  var counts = {};        // facilityKey -> {fact: n}
  var requested = {};     // facilityKey -> true once fetched

  function hash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return "h" + (h >>> 0).toString(36);
  }

  function voted(key, fact) {
    try { return !!localStorage.getItem("tf:" + hash(key) + ":" + fact); } catch (e) { return false; }
  }
  function markVoted(key, fact) {
    try { localStorage.setItem("tf:" + hash(key) + ":" + fact, String(Date.now())); } catch (e) {}
  }

  function headers() {
    return {
      "Content-Type": "application/json",
      apikey: SB_KEY,
      Authorization: "Bearer " + SB_KEY,
      Prefer: "return=minimal"
    };
  }

  function send(key, city, fact) {
    return fetch(SB_URL + "/rest/v1/" + TABLE, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        facility_key: key.slice(0, 120),
        city_slug: city.slice(0, 60),
        fact: fact,
        status: "pending",
        client_hash: hash(key + fact)
      })
    });
  }

  function loadCounts(key) {
    if (requested[key]) return Promise.resolve(counts[key] || {});
    requested[key] = true;
    return fetch(
      SB_URL + "/rest/v1/" + TABLE + "?facility_key=eq." + encodeURIComponent(key) +
      "&status=eq.approved&select=fact",
      { headers: headers() }
    )
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        var out = {};
        (rows || []).forEach(function (row) { out[row.fact] = (out[row.fact] || 0) + 1; });
        counts[key] = out;
        return out;
      })
      .catch(function () { return {}; });
  }

  function paint(el, key) {
    var c = counts[key] || {};
    el.querySelectorAll("[data-fact]").forEach(function (btn) {
      var fact = btn.getAttribute("data-fact");
      var n = c[fact] || 0;
      var badge = btn.querySelector("[data-fact-n]");
      if (badge) badge.textContent = n ? n : "";
      btn.classList.toggle("is-voted", voted(key, fact));
    });
  }

  function build(el) {
    var key = el.getAttribute("data-facts");
    var city = el.getAttribute("data-city") || "";
    if (!key) return;
    el.innerHTML =
      '<p class="facts-q">Know this place? One tap helps the next person.</p>' +
      '<div class="facts-row">' +
      FACTS.map(function (f) {
        return (
          '<button type="button" class="fact-chip" data-fact="' + f.key + '">' +
          f.label + ' <span data-fact-n></span></button>'
        );
      }).join("") +
      "</div>";

    el.addEventListener("click", function (ev) {
      var btn = ev.target.closest("[data-fact]");
      if (!btn || btn.disabled) return;
      var fact = btn.getAttribute("data-fact");
      if (voted(key, fact)) return;
      btn.disabled = true;
      send(key, city, fact)
        .then(function (r) {
          if (!r.ok) throw new Error("write");
          markVoted(key, fact);
          btn.classList.add("is-voted");
          var q = el.querySelector(".facts-q");
          if (q) q.textContent = "Thank you — your report is queued for review.";
        })
        .catch(function () {
          btn.disabled = false;
          var q = el.querySelector(".facts-q");
          if (q) q.textContent = "Could not send that just now. Try again in a moment.";
        });
    });

    loadCounts(key).then(function () { paint(el, key); });
  }

  function init(root) {
    (root || document).querySelectorAll("[data-facts]").forEach(function (el) {
      if (el.getAttribute("data-facts-ready")) return;
      el.setAttribute("data-facts-ready", "1");
      build(el);
    });
  }

  document.addEventListener("DOMContentLoaded", function () { init(document); });
  // Leaflet builds popups after load, so watch for them.
  document.addEventListener("click", function () { setTimeout(function () { init(document); }, 60); }, true);
  window.addEventListener("load", function () { init(document); });
})();

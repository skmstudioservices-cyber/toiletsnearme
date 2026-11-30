/* analytics.js — SKM first-party analytics beacon (v3.1, 30 Nov 2026)
 *
 * WHAT CHANGED FROM v3
 *   1. LEGACY WRITE IS NOW A FLAG (SEND_LEGACY). v3 always dual-wrote. Dropping
 *      it outright would leave zero data anywhere until analytics-db has rows,
 *      so it stays on until /summary proves the new path — then flip one boolean.
 *   2. QUERY STRING CAPTURED, FILTERED. Campaign attribution needs ?utm_*.
 *      We keep only a small allow-list of parameters and drop everything else,
 *      because arbitrary query strings can carry email addresses, tokens or
 *      search terms that would turn this into personal data.
 *
 * PRIVACY (unchanged): no IP, no cookie, no precise location, no cross-site
 * identifier. The session id is random per tab and dies with the tab.
 *
 * DO NOT add: a cookie, a fingerprint, an email, a phone number, or an
 * unfiltered query string. If a change needs any of those, it needs an owner
 * decision and a consent banner first.
 */
(function () {
  var BATCH = 'https://skm-analytics.india-in.workers.dev/collect';
  var HOST = location.hostname;
  var LEGACY = 'https://digipincode.india-in.workers.dev/api/collect';
  // FLIP THIS TO false once https://skm-analytics.india-in.workers.dev/summary shows every site.
  var SEND_LEGACY = true;

  // Only these query parameters are ever recorded. Anything else is dropped.
  var KEEP_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'src'];

  try {
    if (!navigator.sendBeacon) return;

    var t0 = Date.now(), maxScroll = 0, sent = false;
    var pvStart = Date.now();
    var pageviews = [], events = [], areas = {};

    function istNow() {
      var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var off = -d.getTimezoneOffset(), sign = off >= 0 ? '+' : '-', a = Math.abs(off);
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' +
             pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '.000' +
             sign + pad(Math.floor(a / 60)) + ':' + pad(a % 60);
    }

    function sid() {
      try {
        var k = '_skm_s', v = sessionStorage.getItem(k);
        if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem(k, v); }
        return v;
      } catch (e) { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
    }

    var SESSION = sid();

    // Filtered query string — the whole point of keeping it is campaign attribution.
    function cleanQuery() {
      try {
        var p = new URLSearchParams(location.search), out = [];
        KEEP_PARAMS.forEach(function (k) {
          var v = p.get(k);
          if (v) out.push(k + '=' + encodeURIComponent(String(v).slice(0, 80)));
        });
        return out.length ? '?' + out.join('&') : '';
      } catch (e) { return ''; }
    }

    function device() {
      var w = window.innerWidth || 0;
      return w < 640 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
    }
    function browser() {
      var u = navigator.userAgent;
      if (/Edg\//.test(u)) return 'Edge';
      if (/OPR\//.test(u)) return 'Opera';
      if (/Chrome\//.test(u)) return 'Chrome';
      if (/Firefox\//.test(u)) return 'Firefox';
      if (/Safari\//.test(u)) return 'Safari';
      return 'Other';
    }
    function os() {
      var u = navigator.userAgent;
      if (/Android/.test(u)) return 'Android';
      if (/iPhone|iPad|iPod/.test(u)) return 'iOS';
      if (/Windows/.test(u)) return 'Windows';
      if (/Mac OS X/.test(u)) return 'macOS';
      if (/Linux/.test(u)) return 'Linux';
      return 'Other';
    }
    function refHost() {
      try { return document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { return ''; }
    }

    window.addEventListener('scroll', function () {
      try {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        var p = h > 0 ? Math.round((window.scrollY / h) * 100) : 0;
        if (p > maxScroll) maxScroll = p;
      } catch (e) {}
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      try {
        var seen = new WeakSet();
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting || seen.has(en.target)) return;
            seen.add(en.target);
            var name = (en.target.getAttribute('data-area') || en.target.tagName.toLowerCase());
            areas[name] = (areas[name] || 0) + 1;
          });
        }, { threshold: 0.5 });
        document.querySelectorAll('main > section, main > div, h2').forEach(function (el) { io.observe(el); });
      } catch (e) {}
    }

    function flush() {
      if (sent) return; sent = true;
      var engaged = Date.now() - pvStart;
      var path = location.pathname + cleanQuery();

      pageviews.push({
        path: path,
        title: (document.title || '').slice(0, 200),
        entered_at: istNow(),
        left_at: istNow(),
        engaged_ms: Math.max(0, Math.min(3600000, engaged)),
        scroll_max_pct: maxScroll,
        is_exit: true
      });

      var areaList = Object.keys(areas).map(function (k) {
        return { area_name: k.slice(0, 80), visible_ms: 0, clicks: areas[k], first_seen_at: istNow() };
      }).slice(0, 30);

      var batch = JSON.stringify({
        site: HOST,
        site_name: HOST.replace('.pages.dev', ''),
        session: {
          id: SESSION,
          started_at: istNow(),
          landing_path: path,
          referrer: refHost(),
          device: device(),
          browser: browser(),
          os: os(),
          geo_source: 'edge'
        },
        pageviews: pageviews,
        areas: areaList,
        events: events
      });

      try { navigator.sendBeacon(BATCH, new Blob([batch], { type: 'application/json' })); } catch (e) {}

      // Legacy flat event — ON until /summary shows every site, then flip to false.
      // Dropping it before the new pipeline is proven leaves you with no data at all.
      if (SEND_LEGACY) {
        try {
          navigator.sendBeacon(LEGACY, JSON.stringify({
            host: HOST, path: path, ref: refHost(), event: 'view',
            dwell: Math.min(3600, Math.round((Date.now() - t0) / 1000)), scroll: maxScroll
          }));
        } catch (e) {}
      }
    }

    function keyword(v) {
      v = String(v || '').trim().slice(0, 120);
      if (!v) return;
      events.push({ name: 'search', path: location.pathname, payload: { kw: v } });
    }

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'go') {
        var i = document.getElementById('city');
        if (i) keyword(i.value);
      }
      var a = t.closest && t.closest('a[href]');
      if (a) {
        var href = a.getAttribute('href') || '';
        if (href.charAt(0) !== '#' && href.indexOf(location.hostname) === -1) {
          events.push({ name: 'outbound', path: location.pathname, payload: { to: href.slice(0, 200) } });
        }
      }
    }, true);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'city') keyword(e.target.value);
    }, true);

    window.addEventListener('pagehide', flush, { once: true });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flush();
    });
  } catch (e) { /* analytics must never break a page */ }
})();

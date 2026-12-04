/* Cookieless GoatCounter loader for CastilliAI Studio.
   One config spot: /config/analytics.json
   The counter stays off until site_id is a real GoatCounter code.
   No cookies. Respects Do Not Track and Global Privacy Control.
   The only browser storage is the visitor's own opt-out, under studio-analytics-optout. */
(function () {
  var KEY = 'studio-analytics-optout';

  function optedOut() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  function trackingRefused() {
    var d = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
    var dnt = d === '1' || d === 'yes';
    return dnt || navigator.globalPrivacyControl === true;
  }

  function realId(id) {
    if (!id || typeof id !== 'string') return '';
    var s = id.trim().toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/.test(s)) return '';
    if (/^(todo|placeholder|changeme|example|your-code|yourcode|fixme|insert|xxx)$/.test(s)) return '';
    if (s === 'mtdsoftwarecompare') return '';
    return s;
  }

  function setStatus(text) {
    var st = document.getElementById('studio-optout-status');
    if (st) st.textContent = text;
  }

  function wireToggle(state) {
    var b = document.getElementById('studio-optout');
    if (!b) return;
    function show() {
      var off = optedOut();
      b.textContent = off ? 'Turn analytics back on for this browser' : 'Turn off analytics for this browser';
      b.setAttribute('aria-pressed', off ? 'true' : 'false');
      if (off) {
        setStatus('Analytics is off for this browser. That choice is saved on this device only, and it is not a cookie.');
        return;
      }
      if (!state.ready) {
        setStatus(state.refused
          ? 'Nothing is sent. No GoatCounter site code is set, and this browser also asks not to be tracked.'
          : 'Analytics is allowed in this browser, but nothing is sent until a GoatCounter site code is added.');
        return;
      }
      if (state.refused) {
        setStatus('Nothing is sent from this browser, because it asks not to be tracked (Do Not Track or Global Privacy Control).');
        return;
      }
      setStatus('Analytics is on for this browser. No cookie is set. Turning it off applies from the next page.');
    }
    if (!b.dataset.wired) {
      b.dataset.wired = '1';
      b.addEventListener('click', function () {
        try {
          if (optedOut()) localStorage.removeItem(KEY);
          else localStorage.setItem(KEY, '1');
        } catch (e) {}
        show();
      });
    }
    show();
  }

  var state = { ready: false, refused: trackingRefused() };
  function bootToggle() { wireToggle(state); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootToggle);
  else bootToggle();

  fetch('/config/analytics.json', { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (cfg) {
      state.refused = trackingRefused() && (!cfg || cfg.respect_do_not_track !== false);
      if (!cfg || cfg.provider !== 'goatcounter') {
        wireToggle(state);
        return;
      }
      var id = realId(cfg.site_id);
      state.ready = !!id;
      wireToggle(state);
      if (!id || optedOut() || state.refused) return;
      var g = document.createElement('script');
      g.async = true;
      g.src = 'https://gc.zgo.at/count.js';
      g.setAttribute('data-goatcounter', 'https://' + id + '.goatcounter.com/count');
      document.head.appendChild(g);
    })
    .catch(function () { wireToggle(state); });
})();

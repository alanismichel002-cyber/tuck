// Shared setup used by every page.
(function () {
  var cfg = window.TUCK_CONFIG || {};
  var configured = !!(cfg.SUPABASE_URL && cfg.SUPABASE_URL.indexOf('YOUR-PROJECT-ID') === -1 && window.supabase);

  window.sb = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  window.tuckConfigured = configured;

  // Returns the logged-in user, or null.
  window.getUser = async function () {
    if (!window.sb) return null;
    try {
      var res = await window.sb.auth.getSession();
      return res.data.session ? res.data.session.user : null;
    } catch (e) { return null; }
  };

  // The current access token, for calling Tuck's own functions.
  window.getAccessToken = async function () {
    if (!window.sb) return null;
    var res = await window.sb.auth.getSession();
    return res.data.session ? res.data.session.access_token : null;
  };

  // 'user', 'super_admin', or null when signed out.
  window.getRole = async function (user) {
    if (!window.sb || !user) return null;
    var res = await window.sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
    return res.data && res.data.role ? res.data.role : 'user';
  };

  document.addEventListener('DOMContentLoaded', async function () {
    // Highlight the current page in the nav.
    var here = location.pathname.replace(/\/$/, '/index.html');
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      if (a.getAttribute('href') === here || (here === '/index.html' && a.getAttribute('href') === '/')) a.setAttribute('aria-current', 'page');
    });
    var btn = document.getElementById('nav-account');
    var user = await window.getUser();
    if (user && btn) {
      btn.textContent = 'My profile';
      btn.href = '/profile.html';
    }
    if (user) {
      var role = await window.getRole(user);
      if (role === 'super_admin') {
        var agents = document.getElementById('nav-agents');
        if (agents) agents.hidden = false;
      }
    }
  });

  // Offline support and "Add to Home Screen".
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  // Small helper for status messages.
  window.showMsg = function (el, text, kind) {
    el.textContent = text;
    el.className = 'msg ' + (kind || '');
    el.hidden = !text;
  };
})();

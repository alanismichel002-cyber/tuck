(async function () {
  var form = document.getElementById('reset-form');
  var msg = document.getElementById('msg');
  var save = document.getElementById('save');
  var ready = false;

  if (!sb) { showMsg(msg, 'Supabase is not configured yet (see config.js).', 'error'); return; }

  // The email link signs the person in for recovery and fires PASSWORD_RECOVERY.
  sb.auth.onAuthStateChange(function (event) {
    if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') { ready = true; form.hidden = false; showMsg(msg, ''); }
  });
  if (await getUser()) { ready = true; form.hidden = false; }
  setTimeout(function () {
    if (!ready) showMsg(msg, 'This reset link has expired or was already used. Ask for a new one from the log in page.', 'error');
  }, 2500);

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var p1 = document.getElementById('new-password').value;
    var p2 = document.getElementById('confirm-password').value;
    if (p1.length < 6) { showMsg(msg, 'Password must be at least 6 characters.', 'error'); return; }
    if (p1 !== p2) { showMsg(msg, 'The two passwords do not match.', 'error'); return; }
    save.disabled = true;
    var res = await sb.auth.updateUser({ password: p1 });
    save.disabled = false;
    if (res.error) showMsg(msg, res.error.message, 'error');
    else { showMsg(msg, 'Password updated. Taking you to your profile...', 'ok'); setTimeout(function () { location.href = '/profile.html'; }, 1200); }
  });
})();

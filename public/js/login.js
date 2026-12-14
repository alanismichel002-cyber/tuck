(async function () {
  var params = new URLSearchParams(location.search);
  var mode = params.get('mode') === 'signup' ? 'signup' : 'login';
  // Only allow coming back to a page on this site.
  var next = params.get('next');
  if (!next || !/^\/[A-Za-z0-9_\-]+\.html$/.test(next)) next = '/profile.html';

  var form = document.getElementById('auth-form');
  var msg = document.getElementById('msg');
  var submit = document.getElementById('submit');
  var pw = document.getElementById('password');
  var pwField = document.getElementById('pw-field');

  if (!window.tuckConfigured) document.getElementById('config-banner').hidden = false;

  // Google sends people back here with an error if they cancel or something fails.
  var back = new URLSearchParams(location.search + '&' + location.hash.slice(1));
  if (back.get('error_description')) showMsg(msg, 'Sign-in failed: ' + back.get('error_description'), 'error');

  // Already logged in? Go straight on.
  if (await getUser()) { location.replace(next); return; }

  var TEXT = {
    login: ['Welcome back', 'Use Google, or log in with email and password.', 'Log in', 'New to Tuck?', 'Create an account', 'Continue with Google'],
    signup: ['Create your account', 'Use Google, or sign up with email and a password.', 'Create account', 'Already have an account?', 'Log in', 'Sign up with Google'],
    reset: ['Reset your password', 'Enter your email and we will send you a link to choose a new password.', 'Send reset link', 'Remembered it?', 'Log in', 'Continue with Google']
  };

  function render() {
    var t = TEXT[mode];
    document.getElementById('title').textContent = t[0];
    document.getElementById('subtitle').textContent = t[1];
    submit.textContent = t[2];
    document.getElementById('switch-text').textContent = t[3];
    document.getElementById('switch-btn').textContent = t[4];
    document.getElementById('google-text').textContent = t[5];
    document.getElementById('pw-hint').hidden = mode !== 'signup';
    pwField.hidden = mode === 'reset';
    document.getElementById('forgot-btn').hidden = mode !== 'login';
    pw.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    if (!back.get('error_description')) showMsg(msg, '');
  }

  document.getElementById('switch-btn').addEventListener('click', function () {
    mode = mode === 'login' ? 'signup' : 'login';
    render();
  });
  document.getElementById('forgot-btn').addEventListener('click', function () {
    mode = 'reset';
    render();
    document.getElementById('email').focus();
  });

  // "Continue with Google": Supabase sends the user to Google, then back here.
  document.getElementById('google-btn').addEventListener('click', async function () {
    if (!sb) { showMsg(msg, 'Supabase is not configured yet (see config.js).', 'error'); return; }
    var btn = this;
    btn.disabled = true;
    var res = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: new URL(next, location.href).href, queryParams: { prompt: 'select_account' } }
    });
    if (res.error) { showMsg(msg, res.error.message, 'error'); btn.disabled = false; }
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!sb) { showMsg(msg, 'Supabase is not configured yet (see config.js).', 'error'); return; }
    var email = document.getElementById('email').value.trim();
    var password = pw.value;
    if (!email || email.indexOf('@') < 1) { showMsg(msg, 'Enter a valid email address.', 'error'); return; }
    if (mode !== 'reset' && password.length < 6) { showMsg(msg, 'Password must be at least 6 characters.', 'error'); return; }

    submit.disabled = true;
    try {
      if (mode === 'reset') {
        var r = await sb.auth.resetPasswordForEmail(email, { redirectTo: new URL('/reset.html', location.href).href });
        if (r.error) showMsg(msg, r.error.message, 'error');
        else showMsg(msg, 'If that email has an account, a reset link is on its way. Check your inbox.', 'ok');
        return;
      }
      var res = mode === 'signup'
        ? await sb.auth.signUp({ email: email, password: password })
        : await sb.auth.signInWithPassword({ email: email, password: password });
      if (res.error) { showMsg(msg, res.error.message, 'error'); return; }
      if (res.data.session) location.href = next;
      else showMsg(msg, 'Account created. Check your email to confirm, then log in.', 'ok');
    } catch (err) {
      showMsg(msg, 'Something went wrong. Check your connection and try again.', 'error');
    } finally {
      submit.disabled = false;
    }
  });

  render();
})();

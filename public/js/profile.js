(async function () {
  var user = await getUser();
  // Not logged in? Send them to the login page.
  if (!user) { location.replace('/login.html?next=/profile.html'); return; }

  var card = document.getElementById('card');
  var msg = document.getElementById('msg');
  var save = document.getElementById('save');
  var f = {
    full_name: document.getElementById('full_name'),
    username: document.getElementById('username'),
    savings_goal: document.getElementById('savings_goal'),
    bio: document.getElementById('bio'),
    avatar_url: document.getElementById('avatar_url')
  };
  // Name and photo Google shares when someone signs in with Google.
  var meta = user.user_metadata || {};

  function isHttpUrl(v) {
    try { var u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:'; } catch (e) { return false; }
  }

  function paintHeader(name, photo) {
    var label = name || user.email;
    var avatar = document.getElementById('avatar');
    document.getElementById('greeting').textContent = name ? 'Hi, ' + name.split(' ')[0] : 'Your profile';
    avatar.textContent = '';
    if (photo && isHttpUrl(photo)) {
      var img = document.createElement('img');
      img.src = photo;
      img.alt = '';
      img.referrerPolicy = 'no-referrer'; // Google photos refuse to load without this
      img.onerror = function () { avatar.textContent = label.charAt(0).toUpperCase(); };
      avatar.appendChild(img);
    } else {
      avatar.textContent = label.charAt(0).toUpperCase();
    }
  }

  document.getElementById('email').value = user.email;

  // Load this user's profile row (it may not exist yet).
  var res = await sb.from('profiles').select('full_name, username, savings_goal, bio, avatar_url').eq('id', user.id).maybeSingle();
  if (res.error) {
    showMsg(msg, 'Could not load your profile: ' + res.error.message, 'error');
  } else if (res.data) {
    f.full_name.value = res.data.full_name || '';
    f.username.value = res.data.username || '';
    f.savings_goal.value = res.data.savings_goal || '';
    f.bio.value = res.data.bio || '';
    f.avatar_url.value = res.data.avatar_url || '';
  }
  // First visit after Google sign-in: start with the name and photo from Google.
  if (!f.full_name.value) f.full_name.value = meta.full_name || meta.name || '';
  if (!f.avatar_url.value) f.avatar_url.value = meta.avatar_url || meta.picture || '';
  paintHeader(f.full_name.value.trim(), f.avatar_url.value.trim());
  card.hidden = false;

  // Super admin? Show the way to the Agents page.
  var role = await getRole(user);
  if (role === 'super_admin') document.getElementById('admin-note').hidden = false;

  document.getElementById('profile-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var username = f.username.value.trim();
    if (username && !/^[A-Za-z0-9_]{3,30}$/.test(username)) {
      showMsg(msg, 'Username must be 3–30 letters, numbers, or underscores.', 'error');
      return;
    }
    var avatarUrl = f.avatar_url.value.trim();
    if (avatarUrl && !isHttpUrl(avatarUrl)) {
      showMsg(msg, 'Profile photo must be a full link starting with https://', 'error');
      return;
    }
    save.disabled = true;
    var row = {
      id: user.id,
      full_name: f.full_name.value.trim() || null,
      username: username || null,
      savings_goal: f.savings_goal.value.trim() || null,
      bio: f.bio.value.trim() || null,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString()
    };
    var out = await sb.from('profiles').upsert(row);
    save.disabled = false;
    if (out.error) {
      var text = out.error.code === '23505' ? 'That username is taken. Try another.' : out.error.message;
      showMsg(msg, text, 'error');
    } else {
      paintHeader(row.full_name, row.avatar_url);
      showMsg(msg, 'Profile saved.', 'ok');
    }
  });

  document.getElementById('logout').addEventListener('click', async function () {
    await sb.auth.signOut();
    location.href = '/';
  });
})();

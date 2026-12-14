// Agents page (Agent Console). Only the super admin gets past the checks, and
// the server checks again on every request. Model output is built with textContent (never innerHTML).
(async function () {
  var $ = function (id) { return document.getElementById(id); };
  var state = { agents: [], current: null, history: {}, proposal: null, busy: false, info: null };

  function show(id) {
    ['gate-signin', 'gate-noaccess', 'gate-error', 'console'].forEach(function (x) { $(x).hidden = x !== id; });
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------- safe Markdown ----------
  // Turns the small Markdown subset agents use into DOM nodes. Every piece of
  // text goes in with textContent, so model output can never inject HTML.
  function inline(parent, text) {
    var re = /(\*\*([^*]+)\*\*|`([^`]+)`|\*([^*\s][^*]*)\*)/g;
    var last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      if (m[2] != null) parent.appendChild(el('strong', null, m[2]));
      else if (m[3] != null) parent.appendChild(el('code', null, m[3]));
      else parent.appendChild(el('em', null, m[4]));
      last = re.lastIndex;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
    return parent;
  }
  function renderMarkdown(text) {
    var frag = document.createDocumentFragment();
    var lines = String(text).replace(/\r/g, '').split('\n');
    var list = null, para = [];
    function flushPara() {
      if (para.length) { frag.appendChild(inline(el('p'), para.join(' '))); para = []; }
    }
    function closeList() { list = null; }
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^```/.test(line)) {
        flushPara(); closeList();
        var code = [];
        for (i++; i < lines.length && !/^```/.test(lines[i]); i++) code.push(lines[i]);
        var pre = el('pre', 'md-code');
        pre.appendChild(el('code', null, code.join('\n')));
        frag.appendChild(pre);
        continue;
      }
      var h = /^(#{1,4})\s+(.*)$/.exec(line);
      var ul = /^\s*[-*•]\s+(.*)$/.exec(line);
      var ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
      if (h) { flushPara(); closeList(); frag.appendChild(inline(el('p', 'md-h'), h[2])); }
      else if (ul || ol) {
        flushPara();
        var tag = ul ? 'ul' : 'ol';
        if (!list || list.tagName.toLowerCase() !== tag) { list = el(tag, 'md-list'); frag.appendChild(list); }
        list.appendChild(inline(el('li'), (ul || ol)[1]));
      } else if (!line.trim()) { flushPara(); closeList(); }
      else {
        closeList();
        var whole = /^\*\*([^*]+)\*\*:?$/.exec(line.trim());
        if (whole) { flushPara(); frag.appendChild(el('p', 'md-h', whole[1])); }
        else para.push(line.trim());
      }
    }
    flushPara();
    return frag;
  }

  async function api(path, body) {
    var token = await getAccessToken();
    var res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: Object.assign({ authorization: 'Bearer ' + token }, body ? { 'content-type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    var data = {};
    try { data = await res.json(); } catch (e) { data = { error: 'The server sent an unexpected reply (' + res.status + ').' }; }
    return { status: res.status, data: data };
  }

  // ---------- line diff (LCS on the changed middle) ----------
  function diffLines(a, b) {
    var A = a.split('\n'), B = b.split('\n');
    var start = 0;
    while (start < A.length && start < B.length && A[start] === B[start]) start++;
    var endA = A.length - 1, endB = B.length - 1;
    while (endA >= start && endB >= start && A[endA] === B[endB]) { endA--; endB--; }
    var midA = A.slice(start, endA + 1), midB = B.slice(start, endB + 1);
    var out = [];
    for (var i = Math.max(0, start - 3); i < start; i++) out.push([' ', A[i], i + 1]);
    if (midA.length * midB.length > 4e6) {
      midA.forEach(function (l) { out.push(['-', l]); });
      midB.forEach(function (l) { out.push(['+', l]); });
    } else {
      var n = midA.length, m = midB.length, L = [];
      for (var x = 0; x <= n; x++) { L.push(new Uint32Array(m + 1)); }
      for (x = n - 1; x >= 0; x--) for (var y = m - 1; y >= 0; y--) {
        L[x][y] = midA[x] === midB[y] ? L[x + 1][y + 1] + 1 : Math.max(L[x + 1][y], L[x][y + 1]);
      }
      x = 0; y = 0;
      while (x < n || y < m) {
        if (x < n && y < m && midA[x] === midB[y]) { out.push([' ', midA[x]]); x++; y++; }
        else if (x < n && (y === m || L[x + 1][y] >= L[x][y + 1])) { out.push(['-', midA[x]]); x++; }
        else { out.push(['+', midB[y]]); y++; }
      }
    }
    for (i = endA + 1; i < Math.min(A.length, endA + 4); i++) out.push([' ', A[i]]);
    return out;
  }

  // ---------- team ----------
  function renderTeam() {
    var grid = $('team'); grid.innerHTML = '';
    state.agents.forEach(function (a) {
      var card = el('button', 'agent-card');
      card.type = 'button';
      card.setAttribute('aria-pressed', state.current && state.current.slug === a.slug ? 'true' : 'false');
      var top = el('div', 'agent-top');
      top.appendChild(el('span', 'agent-avatar', a.name.charAt(0)));
      var who = el('div');
      who.appendChild(el('strong', null, a.name));
      who.appendChild(el('span', 'agent-role', a.slug));
      top.appendChild(who);
      top.appendChild(el('span', 'model model-' + a.model, a.model));
      card.appendChild(top);
      card.appendChild(el('p', 'agent-personality', a.personality));
      card.appendChild(el('p', 'agent-meta', a.skills.length + ' skills · ' + a.knowledge.length + ' knowledge files'));
      card.addEventListener('click', function () { selectAgent(a.slug); });
      grid.appendChild(card);
    });
  }

  function selectAgent(slug) {
    state.current = state.agents.find(function (a) { return a.slug === slug; });
    state.proposal = null;
    if (!state.history[slug]) state.history[slug] = [];
    renderTeam();
    var a = state.current;
    $('chat').hidden = false;
    $('chat-title').textContent = 'Chat with ' + a.name;
    $('chat-sub').textContent = a.description;
    var details = $('agent-details'); details.innerHTML = '';
    details.appendChild(el('p', null, 'Brain: ' + a.model + ' (' + a.modelId + ')'));
    details.appendChild(el('p', null, 'Skills: ' + a.skills.join(', ')));
    var ul = el('ul');
    a.knowledge.forEach(function (k) { ul.appendChild(el('li', null, k)); });
    details.appendChild(el('p', null, 'Knowledge it reads first:'));
    details.appendChild(ul);
    renderMessages();
    renderProposal();
    try { sessionStorage.setItem('tuck-agent', slug); } catch (e) { /* ignore */ }
    $('chat').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('prompt').focus({ preventScroll: true });
  }

  function renderMessages() {
    var list = $('messages'); list.innerHTML = '';
    var h = state.history[state.current.slug];
    if (!h.length) {
      list.appendChild(el('p', 'muted', 'Ask ' + state.current.name + ' a question, or ask for a change. Changes are only shipped when you click Approve.'));
    }
    h.forEach(function (m) {
      var b = el('div', 'bubble ' + (m.role === 'user' ? 'me' : 'them'));
      b.appendChild(el('span', 'who', m.role === 'user' ? 'You' : state.current.name));
      if (m.role === 'user') b.appendChild(el('div', 'text', m.content));
      else { var t = el('div', 'text md'); t.appendChild(renderMarkdown(m.content)); b.appendChild(t); }
      if (m.activity && m.activity.length) b.appendChild(el('div', 'activity', m.activity.join(' · ')));
      list.appendChild(b);
    });
    list.scrollTop = list.scrollHeight;
  }

  function renderProposal() {
    var box = $('proposal');
    var p = state.proposal;
    box.hidden = !p;
    if (!p) return;
    $('proposal-summary').textContent = p.summary;
    $('approve-msg').hidden = true;
    var files = $('proposal-files'); files.innerHTML = '';
    p.files.forEach(function (f) {
      var wrap = el('details', 'diff-file');
      wrap.open = true;
      wrap.appendChild(el('summary', null, (f.sha ? 'Edit ' : 'New file ') + f.path));
      var pre = el('pre', 'diff');
      diffLines(f.before, f.after).forEach(function (row) {
        pre.appendChild(el('span', row[0] === '+' ? 'add' : row[0] === '-' ? 'del' : 'ctx', row[0] + ' ' + row[1] + '\n'));
      });
      wrap.appendChild(pre);
      files.appendChild(wrap);
    });
    $('approve').disabled = !state.info.canCommit;
    $('approve').textContent = 'Approve and ship to ' + state.info.branch;
  }

  async function send(text) {
    if (state.busy || !text.trim()) return;
    var slug = state.current.slug;
    var h = state.history[slug];
    h.push({ role: 'user', content: text.trim() });
    state.proposal = null;
    renderMessages(); renderProposal();
    state.busy = true;
    $('send').disabled = true;
    $('thinking').hidden = false;
    $('thinking').textContent = state.current.name + ' is reading the knowledge folder and the code. This can take up to a minute...';
    var r = await api('/api/agent-chat', {
      agent: slug,
      messages: h.map(function (m) { return { role: m.role, content: m.content }; })
    });
    state.busy = false;
    $('send').disabled = false;
    $('thinking').hidden = true;
    if (r.status !== 200) {
      h.push({ role: 'assistant', content: 'Error: ' + (r.data.error || 'something went wrong.') });
    } else {
      h.push({ role: 'assistant', content: r.data.reply, activity: r.data.activity });
      state.proposal = r.data.proposal || null;
      $('usage').textContent = r.data.usedToday + ' of ' + r.data.limit + ' messages used today';
    }
    renderMessages(); renderProposal();
  }

  async function approve() {
    var p = state.proposal;
    if (!p) return;
    var btn = $('approve');
    btn.disabled = true;
    var r = await api('/api/agent-approve', {
      agent: state.current.name,
      proposal: { summary: p.summary, files: p.files.map(function (f) { return { path: f.path, after: f.after, sha: f.sha }; }) }
    });
    var m = $('approve-msg');
    if (r.status === 200) {
      m.className = 'msg ok';
      m.textContent = '';
      m.appendChild(document.createTextNode('Shipped! Committed to ' + r.data.branch + '. Netlify is redeploying; refresh in a minute or two. '));
      var link = el('a', null, 'See the commit');
      link.href = r.data.commit.url; link.target = '_blank'; link.rel = 'noopener';
      m.appendChild(link);
      state.history[state.current.slug].push({ role: 'assistant', content: 'Approved and committed: ' + p.summary });
      state.proposal = null;
      renderMessages();
      $('proposal-files').innerHTML = '';
      $('approve').hidden = true; $('reject').hidden = true;
      setTimeout(function () { $('approve').hidden = false; $('reject').hidden = false; $('proposal').hidden = true; }, 15000);
    } else {
      m.className = 'msg error';
      m.textContent = r.data.error || 'Commit failed.';
      btn.disabled = false;
    }
    m.hidden = false;
  }

  // ---------- start ----------
  $('send-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('prompt').value;
    $('prompt').value = '';
    send(t);
  });
  $('prompt').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('send-form').requestSubmit(); }
  });
  $('approve').addEventListener('click', approve);
  $('reject').addEventListener('click', function () {
    state.history[state.current.slug].push({ role: 'user', content: 'I rejected that change.' });
    state.proposal = null; renderMessages(); renderProposal();
  });
  document.querySelectorAll('[data-example]').forEach(function (b) {
    b.addEventListener('click', function () { $('prompt').value = b.getAttribute('data-example'); $('prompt').focus(); });
  });

  if (!window.tuckConfigured) { $('gate-error-text').textContent = 'Supabase is not configured (see config.js).'; show('gate-error'); return; }
  var user = await getUser();
  if (!user) { show('gate-signin'); return; }
  var r = await api('/api/agents');
  if (r.status === 403) { $('noaccess-email').textContent = user.email || 'your account'; show('gate-noaccess'); return; }
  if (r.status !== 200) {
    $('gate-error-text').textContent = r.status === 404
      ? 'The agent functions are not deployed here. Run the site on Netlify (or with netlify dev).'
      : (r.data.error || 'Could not load the team.');
    show('gate-error');
    return;
  }
  state.info = r.data;
  state.agents = r.data.agents;
  show('console');
  var warn = [];
  if (!r.data.enabled) warn.push('Agents are switched off (AGENTS_ENABLED=false).');
  if (!r.data.canChat) warn.push('ANTHROPIC_API_KEY is not set in Netlify, so agents cannot answer yet.');
  if (!r.data.canCommit) warn.push('GITHUB_TOKEN or GITHUB_REPO is not set, so Approve is disabled.');
  if (warn.length) { $('setup-warn').textContent = warn.join(' '); $('setup-warn').hidden = false; }
  $('team-count').textContent = state.agents.length + ' agents';
  renderTeam();
  var last = null;
  try { last = sessionStorage.getItem('tuck-agent'); } catch (e) { /* ignore */ }
  if (last && state.agents.some(function (a) { return a.slug === last; })) selectAgent(last);
})();

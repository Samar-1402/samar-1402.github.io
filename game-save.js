/* © 2026 Samar (github.com/Samar-1402). All rights reserved. Do not copy, republish or sell this code or game without permission. */
/* game-save.js: one way to save, shared by every game.
   1. This device is the main save. Every write is read back.
   2. Inside Claude, a copy is kept in the player's own Claude account.
   3. On the website, a Sync Code keeps a copy in Supabase (table game_saves, one game_id per game).
   4. Merging never takes anything away, and never doubles or refunds coins.
   In a game:
     const store = GameSave.storage();                 // store.get(key), store.set(key, value)
     const sync  = GameSave.sync({ ... });             // see the notes above sync() */
(function () {
  'use strict';
  /* CLOUD SETTINGS. Paste the two Supabase values between the quotes, once, for every game.
     Use the PUBLIC key only (anon or publishable). Never service_role or secret.
     Left empty, games still save on the device and in Claude. */
  const SUPABASE_URL = 'https://ljptizhejwnpdruuekgn.supabase.co';       // like https://abcdefgh.supabase.co
  const SUPABASE_ANON_KEY = 'sb_publishable_raarDgUynO8_YaQgwDBPOw_VT5ydiRL';  // like eyJ... or sb_publishable_...

  const all = (a, b) => [...new Set([...a, ...b])];
  const nat = v => Number.isFinite(v) && v > 0 ? Math.min(Math.floor(v), 1e12) : 0;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => k + ':' + canon(v[k])).join() + '}' : JSON.stringify(v);
  const fail = why => Object.assign(new Error(why), { why });
  const rand = () => Math.random().toString(36).slice(2, 12);

  /* ---------- 1. the device ---------- */
  // A write that fails is kept in memory for this visit, so play goes on and the game can warn the player.
  function storage() {
    const unsaved = {};
    const s = {
      onSave: () => {}, onTrouble: () => {},
      ok: () => !Object.keys(unsaved).length,
      get(k) { if (k in unsaved) return unsaved[k]; try { return localStorage.getItem(k); } catch (e) { return null; } },
      set(k, v) {
        v = String(v); const was = s.ok(); let done = false;
        try { localStorage.setItem(k, v); done = localStorage.getItem(k) === v; } catch (e) {}
        if (done) delete unsaved[k]; else unsaved[k] = v;
        if (was !== s.ok()) s.onTrouble();
        s.onSave(k); return done;
      }
    };
    s.set('gs_test', Date.now()); try { localStorage.removeItem('gs_test'); } catch (e) {}
    return s;
  }

  /* ---------- 2 to 4. the copies ---------- */
  const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // no look-alikes (0 O 1 I L)
  const dash = c => c.match(/.{4}/g).join('-');
  function newCode() { let s = ''; while (s.length < 12) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && s.length < 12) s += ABC[b % 31]; return s; }
  const cleanCode = raw => { const c = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 12 && [...c].every(x => ABC.includes(x)) ? c : ''; };

  const secretKey = k => { if (/^sb_secret_/.test(k)) return true; try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch (e) { return false; } };

  /* game = {
       id: 'neon-rush-3d',  prefix: 'nr3d_',  store,
       wealth()        coins plus the price of everything bought, on this device
       worthOf(data)   the same for a saved copy
       pack(data)      this device's save, laid over the copy it came from
       merge(data, rich)  add the copy to this device; rich is the wealth to end with. true if it was all written
       claims(data)    optional: one-time rewards in a save, as {id: coins}, so one earned on two devices is paid once
       saveAll()       write everything again, true if it was all read back
       playing()       true while a run is on: nothing is merged during one
       changed()       the copy added something, so redraw the menu
       status()        the online state changed, so redraw the save screen
     } */
  function sync(game) {
    const store = game.store, inClaude = !!(window.claude && typeof window.claude.use === 'function');
    const url = SUPABASE_URL.trim().replace(/\/+$/, ''), key = SUPABASE_ANON_KEY.trim();
    if (secretKey(key)) console.error('Cloud sync is off: SUPABASE_ANON_KEY holds a SECRET key. Replace it with the public key, and make a new secret key in Supabase because this one can be seen by anyone.');
    const web = !inClaude && /^https?:\/\/[^/]+$/.test(url) && !!key && !secretKey(key);
    let quiet = false;   // true while a merge is writing, so it does not start another sync

    // link = what this device knows about a copy. seen: version last merged. base: wealth in it. sent: an upload not yet confirmed
    function linkBook(name) {
      let l = { code: '', seen: '', base: null, sent: '', at: 0, got: null };
      try { const o = obj(JSON.parse(store.get(name) || 'null')); if (typeof o.code === 'string') l = { code: o.code, seen: String(o.seen || ''), base: Number.isFinite(o.base) ? o.base : null, sent: String(o.sent || ''), at: nat(o.at), got: Array.isArray(o.got) ? o.got.map(String) : null }; } catch (e) {}
      return { get: () => l, set(v) { l = v; const was = quiet; quiet = true; try { return store.set(name, JSON.stringify(v)); } finally { quiet = was; } } };
    }
    const site = linkBook(game.prefix + 'sync'), acct = linkBook(game.prefix + 'claude');

    const claims = d => game.claims ? game.claims(d) : {};
    // Add a copy to this device. Untouched since we last looked: our coins count.
    // Changed by another device: theirs plus what was earned here since. Not sure: the bigger. Never the sum.
    function takeIn(L, d, version, clash) {
      const far = game.worthOf(d), here = game.wealth();
      const ours = version === L.seen || (L.sent && d.w === L.sent);
      const adding = !ours && L.base !== null && (!L.sent || clash);
      let rich = ours ? here : Math.max(here, far);
      const theirs = claims(d);
      if (adding) {
        const mineNow = claims(game.pack({}));   // a reward earned on both since we last looked was paid twice: take one back
        const twice = L.got ? Object.keys(theirs).filter(k => k in mineNow && !L.got.includes(k)).reduce((n, k) => n + theirs[k], 0) : 0;
        rich = Math.max(0, far + here - L.base - twice);
      }
      let local; quiet = true; try { local = game.merge(d, rich); } finally { quiet = false; }
      game.changed();
      return { local, L: { ...L, seen: version, base: far, sent: '', got: Object.keys(theirs) } };
    }
    const writeBack = () => { quiet = true; try { return game.saveAll(); } finally { quiet = false; } };

    /* ----- website: Supabase ----- */
    async function api(method, code, extra, body) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
      const h = { apikey: key, 'x-sync-code': code };   // the table only shows a row to someone who sends its exact code
      if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key;
      if (body) { h['Content-Type'] = 'application/json'; h.Prefer = 'return=representation'; }
      try {
        const r = await fetch(url + '/rest/v1/game_saves?select=save_data,updated_at' + (method === 'POST' ? '' : '&sync_code=eq.' + code + '&game_id=eq.' + game.id + (extra || '')),
          { method, headers: h, body: body && JSON.stringify(body), signal: c.signal, cache: 'no-store', credentials: 'omit' });
        if (r.status === 409) return null;
        if (!r.ok) { console.warn('Cloud sync: Supabase answered ' + r.status, await r.text().catch(() => '')); throw fail(r.status >= 500 || r.status === 429 ? 'busy' : 'setup'); }
        const j = await r.json(); if (!Array.isArray(j)) throw fail('busy'); return j[0] || null;
      } catch (e) { if (e.why) throw e; throw fail(navigator.onLine === false ? 'offline' : 'reach'); }
      finally { clearTimeout(t); }
    }
    // kind: 'new' makes the row, 'use' needs it to exist, 'sync' puts it back if it has gone
    async function webSync(code, kind) {
      let L = site.get().code === code ? { ...site.get() } : { code, seen: '', base: null, sent: '', at: 0 }, clash = false;
      for (let go = 0; go < 5; go++) {
        const row = await api('GET', code);
        if (game.playing()) throw fail('run'); if (!row && kind === 'use') throw fail('none'); if (row && kind === 'new') throw fail('taken');
        const d = row ? obj(row.save_data) : {}; let local = true;
        if (row) { const m = takeIn(L, d, row.updated_at, clash); L = m.L; local = site.set(L) && m.local; }
        const out = game.pack(d);
        if (row && canon(out) === canon(d)) { return site.set({ ...L, at: Date.now() }) && local; }
        const w = rand(), mine = game.wealth(); out.w = w; if (row) site.set(L = { ...L, sent: w });
        const body = { save_data: out, updated_at: new Date().toISOString() };
        const got = Object.keys(claims(out));
        const res = row ? await api('PATCH', code, '&updated_at=eq.' + encodeURIComponent(row.updated_at), body)
          : await api('POST', code, '', { sync_code: code, game_id: game.id, ...body });
        if (res) { const a = site.set({ code, seen: res.updated_at, base: mine, sent: '', at: Date.now(), got }); return writeBack() && a && local; }
        clash = true; if (kind === 'new') throw fail('taken');   // another device got in first: read again and merge
      }
      throw fail('busy');
    }

    /* ----- Claude account: one private document per player ----- */
    // state: 'off' not available, 'wait' not heard yet, 'on' saved, 'trouble' could not save
    let ref = null, state = inClaude ? 'wait' : 'off', latest = null, writing = false;
    const say = s => { state = s; game.status(); };
    async function push() {
      if (!ref || !latest) return; if (writing) return soon(1000); if (game.playing()) return soon(3000);
      writing = true;
      try {
        let L = acct.get(), d = {}, local = true;
        if (latest.exists) {
          try { d = obj(JSON.parse(latest.data().json)); } catch (e) { d = {}; }
          const m = takeIn(L, d, String(d.w || ''), false); L = m.L; local = m.local; acct.set(L);
        }
        const out = game.pack(d);
        if (latest.exists && canon(out) === canon(d)) { acct.set({ ...L, at: Date.now() }); say(local ? 'on' : 'trouble'); }
        else {
          const w = rand(), mine = game.wealth(); out.w = w; acct.set(L = { ...L, sent: w });
          await ref.set({ json: JSON.stringify(out), at: Date.now() });
          const back = await ref.get();   // read back before saying "Saved"
          if (!back.exists || JSON.parse(back.data().json).w === undefined) throw fail('reach');
          latest = back; const now = JSON.parse(back.data().json);
          if (now.w === w) acct.set({ code: '', seen: w, base: mine, sent: '', at: Date.now(), got: Object.keys(claims(out)) });
          say(writeBack() && local ? 'on' : 'trouble');
        }
      } catch (e) { console.warn('Claude save:', e.code || e.why || e.message); say('trouble'); setTimeout(() => soon(0), 20000); }
      writing = false;
    }
    async function startClaude() {
      try {
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        const id = db && user ? await user.id() : null;
        if (!id) return say('off');
        ref = db.doc('data/users/' + id + '/save');
        setTimeout(() => { if (!latest) say('trouble'); }, 10000);
        ref.onSnapshot(q => {
          // a cached "nothing there" does not mean nothing is stored, so wait for the real answer
          if (q.metadata && q.metadata.hasPendingWrites) return;
          if (!q.exists && q.metadata && q.metadata.fromCache) return;
          latest = q; soon(300);
        }, () => say('off'));
      } catch (e) { say('off'); }
    }

    /* ----- keeping copies fresh ----- */
    let busy = null, timer = 0;
    function codeSync(code, kind) { if (busy) return busy; return busy = webSync(code, kind).finally(() => { busy = null; }); }
    function soon(ms = 4000) {
      if (inClaude) { if (!ref) return; clearTimeout(timer); timer = setTimeout(push, ms); return; }
      if (!web || !site.get().code) return;
      clearTimeout(timer);
      timer = setTimeout(() => { if (busy) return soon(); if (game.playing() || navigator.onLine === false) return soon(); codeSync(site.get().code, 'sync').then(game.status, () => {}); }, ms);
    }
    store.onSave = k => { if (!quiet && k.startsWith(game.prefix) && k !== game.prefix + 'sync' && k !== game.prefix + 'claude') soon(); };
    addEventListener('online', () => soon(500));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(800); });
    if (inClaude) startClaude(); else soon(1200);

    return {
      inClaude, web,                       // web: Sync Codes can be used here
      claudeState: () => state,
      code: () => web ? site.get().code : '',
      lastAt: () => (inClaude ? acct : site).get().at,
      settle: () => { clearTimeout(timer); return busy ? busy.catch(() => {}) : Promise.resolve(); },
      create: () => codeSync(newCode(), 'new'),
      now: () => codeSync(site.get().code, 'sync'),
      use(raw) { const c = cleanCode(raw); if (!c) return Promise.reject(fail('typo')); if (!web) return Promise.reject(fail(inClaude ? 'claude' : 'setup')); return codeSync(c, 'use'); },
      soon,
      takeOnce(data) { quiet = true; try { return game.merge(data, Math.max(game.wealth(), game.worthOf(data))); } finally { quiet = false; soon(500); } }   // a one-time code typed by hand
    };
  }

  const WHY = {
    offline: 'No internet right now. Your progress is safe on this device and will sync later.',
    reach: 'Could not reach the cloud. Your progress is safe on this device. Try again in a minute.',
    busy: 'The cloud is busy. Your progress is safe on this device. Try again in a minute.',
    setup: 'Cloud sync is not set up correctly yet. Your progress is safe on this device.',
    claude: 'Sync Codes work on the website, not inside Claude. Here your progress is kept in your Claude account.',
    none: 'No save found for that code. Check each letter.',
    typo: 'That code does not look right. Check that you copied all of it.',
    run: 'Finish your run first, then sync.',
    taken: 'Please tap Generate Code again.'
  };

  /* ---------- the save screen, for games that do not draw their own ----------
     const screen = GameSave.screen({ store, tally: () => 'Best 10, 3 jets.' });
     pass screen.status as the game's status(), then screen.attach(sync, button) */
  function screen(opts) {
    const store = opts.store;
    let sync = null;
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>'
      + '*{box-sizing:border-box;margin:0;padding:0;font-family:system-ui,-apple-system,sans-serif}'
      + '.shade{position:fixed;inset:0;z-index:2147483000;background:rgba(5,6,20,.82);display:flex;align-items:center;justify-content:center;padding:16px;touch-action:auto}'
      + '.box{width:100%;max-width:340px;max-height:100%;overflow:auto;background:#171a33;border:1px solid #454a7a;border-radius:18px;padding:18px;color:#fff;text-align:center}'
      + 'h2{font-size:18px;letter-spacing:.14em;margin-bottom:10px}p{font-size:14px;line-height:1.45;color:#d5d8f0;margin-bottom:10px}'
      + 'input{width:100%;font-size:18px;letter-spacing:.08em;text-align:center;text-transform:uppercase;padding:10px;margin-bottom:8px;border-radius:10px;border:2px solid #555b8c;background:#0d0f22;color:#fff;user-select:text;-webkit-user-select:text}'
      + 'button{display:block;width:100%;font-size:15px;font-weight:700;padding:12px;margin-bottom:8px;border:0;border-radius:10px;cursor:pointer;background:#5ce0ff;color:#07101c}'
      + 'button.alt{background:#ffc93c}button.shut{background:#2d3157;color:#fff;margin:0}button:disabled{opacity:.5}'
      + '.msg{min-height:1.4em;font-weight:700}.ok{color:#7dffa0}.bad{color:#ff9c9c}a{color:#9fd8ff;font-size:12px;display:inline-block;margin-top:10px}.hidden{display:none}'
      + '.warn{position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483000;width:auto;background:#ffc93c;color:#221500;font-size:13px}'
      + '</style>'
      + '<button class="warn hidden">⚠ Progress is not being saved. Tap for details.</button>'
      + '<div class="shade hidden" role="dialog" aria-modal="true" aria-label="Sync code"><div class="box">'
      + '<h2>SYNC CODE</h2><p class="info"></p>'
      + '<input class="mine hidden" readonly aria-label="Your code"><button class="copy hidden">COPY</button>'
      + '<button class="new">GENERATE CODE</button><button class="now hidden">SYNC NOW</button>'
      + '<input class="in" placeholder="XXXX-XXXX-XXXX" aria-label="Enter a code" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false"><button class="use alt">USE THIS CODE</button>'
      + '<p class="msg" role="status"></p><button class="shut">CLOSE</button><a href="privacy.html" target="_blank" rel="noopener">Privacy</a>'
      + '</div></div>';
    const $ = c => root.querySelector('.' + c), shade = $('shade'), show = (c, on) => $(c).classList.toggle('hidden', !on);
    // taps and typing here must not steer, jump or start a run in the game behind
    ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'click'].forEach(t => host.addEventListener(t, e => e.stopPropagation()));
    const NOSAVE = 'This browser is not keeping saves. It may be a private window, or its storage is blocked or full.';
    const say = (t, ok) => { const m = $('msg'); m.textContent = t; m.className = 'msg ' + (ok ? 'ok' : t ? 'bad' : ''); };
    const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
    function draw() {
      if (!sync || shade.classList.contains('hidden')) return;
      const has = !!sync.code(), at = sync.lastAt(), when = at ? ' Last saved ' + ago(at) + '.' : '';
      const claude = { wait: 'Checking your Claude account…', on: 'Your progress is saved on this device and in your Claude account.' + when, trouble: 'Your progress is on this device. It could not be saved to your Claude account yet.', off: 'Your progress is saved on this device only.' };
      $('info').textContent = sync.inClaude ? claude[sync.claudeState()] : has ? 'Enter this code on another device to share one save. Keep it private: anyone with it can change your save.' + when
        : sync.web ? 'Your game saves on this device. Get a code to back it up online and play the same save on other devices.' : 'Your game saves on this device. Online sync is not available here.';
      if (has) $('mine').value = dash(sync.code());
      show('mine', has); show('copy', has); show('now', has); show('new', sync.web && !has); show('in', sync.web); show('use', sync.web);
    }
    async function work(f) {
      const buttons = ['new', 'now', 'use'].map($); if (buttons.some(b => b.disabled)) return;
      buttons.forEach(b => b.disabled = true); say('Please wait…', true);
      try {
        await sync.settle(); const word = await f();
        if (word.ok) say(word.text + ' ' + opts.tally(), true); else say('This device could not keep the save. ' + NOSAVE);
      } catch (e) {
        if (!e.why) console.error(e);
        say(e.why === 'run' ? WHY.run : WHY[e.why] || WHY.reach);
      }
      buttons.forEach(b => b.disabled = false); draw();
    }
    const open = () => { $('in').value = ''; say(store.ok() ? '' : NOSAVE); shade.classList.remove('hidden'); draw(); };
    const close = () => shade.classList.add('hidden');
    $('shut').onclick = close; $('warn').onclick = open;
    shade.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    $('new').onclick = () => work(async () => ({ ok: await sync.create(), text: 'Saved!' }));
    $('now').onclick = () => work(async () => ({ ok: await sync.now(), text: 'Synced!' }));
    $('use').onclick = () => { const raw = $('in').value.trim(); if (!raw) return say('Type or paste a code first.'); work(async () => { const ok = await sync.use(raw); $('in').value = ''; $('in').blur(); return { ok, text: 'Loaded!' }; }); };
    $('mine').onclick = () => $('mine').select();
    $('copy').onclick = () => { const hand = () => { $('mine').focus(); $('mine').select(); say('Press and hold the code to copy it.', true); }; try { navigator.clipboard.writeText($('mine').value).then(() => say('Copied!', true), hand); } catch (e) { hand(); } };
    const warn = () => show('warn', !store.ok());
    store.onTrouble = warn;
    return { status: draw, open, attach(s, button) { sync = s; document.body.appendChild(host); warn(); if (button) button.addEventListener('click', e => { e.stopPropagation(); open(); }); } };
  }

  window.GameSave = { storage, sync, screen, dash, WHY, fail, all, nat, obj };
})();

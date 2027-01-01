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
      let l = { code: '', seen: '', base: null, sent: '', at: 0 };
      try { const o = obj(JSON.parse(store.get(name) || 'null')); if (typeof o.code === 'string') l = { code: o.code, seen: String(o.seen || ''), base: Number.isFinite(o.base) ? o.base : null, sent: String(o.sent || ''), at: nat(o.at) }; } catch (e) {}
      return { get: () => l, set(v) { l = v; const was = quiet; quiet = true; try { return store.set(name, JSON.stringify(v)); } finally { quiet = was; } } };
    }
    const site = linkBook(game.prefix + 'sync'), acct = linkBook(game.prefix + 'claude');

    // Add a copy to this device. Untouched since we last looked: our coins count.
    // Changed by another device: theirs plus what was earned here since. Not sure: the bigger. Never the sum.
    function takeIn(L, d, version, clash) {
      const far = game.worthOf(d), here = game.wealth();
      const ours = version === L.seen || (L.sent && d.w === L.sent);
      const rich = ours ? here : L.base !== null && (!L.sent || clash) ? Math.max(0, far + here - L.base) : Math.max(here, far);
      let local; quiet = true; try { local = game.merge(d, rich); } finally { quiet = false; }
      game.changed();
      return { local, L: { ...L, seen: version, base: far, sent: '' } };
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
        const res = row ? await api('PATCH', code, '&updated_at=eq.' + encodeURIComponent(row.updated_at), body)
          : await api('POST', code, '', { sync_code: code, game_id: game.id, ...body });
        if (res) { const a = site.set({ code, seen: res.updated_at, base: mine, sent: '', at: Date.now() }); return writeBack() && a && local; }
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
          if (now.w === w) acct.set({ code: '', seen: w, base: mine, sent: '', at: Date.now() });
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

  window.GameSave = { storage, sync, dash, WHY, fail, all, nat, obj };
})();

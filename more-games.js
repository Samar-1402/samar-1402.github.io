/* More games pop-up, shared by every game on the arcade.
   To add a game: add one entry to GAMES. The first five (minus the game being played) are shown.
   A game with an empty url shows "Coming soon".
   In a game: <script src="more-games.js" data-game="gem-pots" data-button="#moreGames"></script>
   data-game is the game's id in GAMES (so it leaves itself out); data-button is the button that opens this.
   Use a real <button>, never a link: the Claude app follows a tapped link as well as opening the pop-up.
   Or call MoreGames.open({ current: 'gem-pots', opener: button }) yourself. */
(function () {
  'use strict';
  var SITE = 'https://samar-1402.github.io/', SHOW = 5;
  var GAMES = [
    { id: 'neon-rush-3d', name: 'Neon Rush 3D', about: 'Highway racing', url: 'neon-rush-3d.html',
      icon: '<rect width="56" height="56" fill="#2b1250"/><circle cx="28" cy="25" r="11" fill="#f777b3"/><rect y="27" width="56" height="29" fill="#180c30"/><path d="M24 27H32L49 56H7Z" fill="#46307c"/><path d="M28 30V34M28 39V44M28 49V56" stroke="#ffd968" stroke-width="2.8"/>' },
    { id: 'geo-blitz', name: 'Geo Blitz', about: 'Jump-and-dodge levels', url: 'geo-blitz/',
      icon: '<rect width="56" height="56" fill="#1f4650"/><rect y="43" width="56" height="13" fill="#418a8d"/><rect x="11" y="17" width="14" height="14" rx="2" fill="#9ff0cf" transform="rotate(16 18 24)"/><path d="M37 28L46 43H28Z" fill="#f4935f"/>' },
    { id: 'split-and-slice', name: 'Split & Slice', about: 'Shape-cutting puzzles', url: 'split-and-slice.html',
      icon: '<rect width="56" height="56" fill="#0e1424"/><path d="M10 15H31L19 42H10Z" fill="#f1f4ff"/><path d="M37 15H46V42H25Z" fill="#f7c948"/><path d="M40 7L20 50" stroke="#ffeeb5" stroke-width="2.6" stroke-linecap="round"/>' },
    { id: 'nocturne-grid', name: 'Nocturne Grid', about: 'Light-beam puzzles', url: 'nocturne-grid.html',
      icon: '<rect width="56" height="56" fill="#141c48"/><path d="M14 0V56M28 0V56M42 0V56M0 14H56M0 28H56M0 42H56" stroke="#35418a" stroke-width="1.4"/><path d="M0 42H28V14H56" fill="none" stroke="#ffe08a" stroke-width="3.2"/><path d="M23 9L33 19M23 47L33 37" stroke="#bcc8ff" stroke-width="3.2" stroke-linecap="round"/>' },
    { id: 'echo-maze', name: 'Echo Maze', about: 'Dark mazes by sonar', url: 'echo-maze.html',
      icon: '<rect width="56" height="56" fill="#43123f"/><circle cx="28" cy="28" r="20" fill="none" stroke="#a8418f" stroke-width="3" stroke-dasharray="24 7.4"/><circle cx="28" cy="28" r="12.5" fill="none" stroke="#f27ad0" stroke-width="3" stroke-dasharray="32 7.3"/><circle cx="28" cy="28" r="5" fill="#ffe3f6"/>' },
    { id: 'beacon-drift', name: 'Beacon Drift', about: 'Slingshot orbit to orbit', url: 'beacon-drift.html',
      icon: '<rect width="56" height="56" fill="#0d3a5c"/><circle cx="28" cy="28" r="9.5" fill="#6fe0f7"/><ellipse cx="28" cy="28" rx="22" ry="9" fill="none" stroke="#d3f6ff" stroke-width="2.6" transform="rotate(-28 28 28)"/><circle cx="47" cy="17" r="4" fill="#ffd15c"/>' },
    { id: 'gem-pots', name: 'Gem Pots', about: 'Gem-sorting puzzles', url: 'gem-pots.html',
      icon: '<rect width="56" height="56" fill="#3d2470"/><path d="M17 14V40A6 6 0 0 0 23 46H33A6 6 0 0 0 39 40V14" fill="#5a3b9c" stroke="#e3d7ff" stroke-width="2.6"/><path d="M13 14H43" stroke="#e3d7ff" stroke-width="3" stroke-linecap="round"/><path d="M28 9L34 16L28 24L22 16Z" fill="#ff7b9c"/><path d="M28 24L34 30L28 36L22 30Z" fill="#5fe3b1"/><path d="M28 34L33 39L28 44L23 39Z" fill="#ffd15c"/>' },
    { id: 'wrongside', name: 'Wrongside', about: 'Dodge oncoming traffic', url: 'wrongside.html',
      icon: '<rect width="56" height="56" fill="#7c1f25"/><path d="M8 0H48V56H8Z" fill="#2b2230"/><path d="M28 2V12M28 20V30M28 38V48" stroke="#ffd15c" stroke-width="2.4"/><rect x="12" y="5" width="12" height="20" rx="3.5" fill="#f1f4ff"/><rect x="14" y="10" width="8" height="4" rx="1" fill="#101426"/><rect x="32" y="31" width="12" height="20" rx="3.5" fill="#ff6b57"/><rect x="34" y="36" width="8" height="4" rx="1" fill="#101426"/><path d="M18 48V34M13.5 39L18 34L22.500 39" stroke="#ff9d8f" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 9V23M33.500 18L38 23L42.500 18" stroke="#f1f4ff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'neon-clash', name: 'Neon Clash', about: '1v1 arena gun battles', url: 'neon-clash.html',
      icon: '<rect width="56" height="56" fill="#151a3a"/><path d="M28 0V56" stroke="#4a5596" stroke-width="1.6" stroke-dasharray="4 4"/><circle cx="15" cy="38" r="8" fill="#ff5a6e"/><circle cx="41" cy="18" r="8" fill="#4fa8ff"/><path d="M20 34L25 30M36 22L31 26" stroke-width="4.500" stroke="#f1f4ff" stroke-linecap="round"/><path d="M28 23L29.500 27L33.500 28L29.500 29.500L28 33L26.500 29.500L22.500 28L26.500 27Z" fill="#ffe08a"/>' },
    { id: 'neon-rush', name: 'Neon Rush', about: 'Weave through traffic', url: 'neon-rush.html',
      icon: '<rect width="56" height="56" fill="#0b3a40"/><path d="M19 0V56M37 0V56" stroke="#3f9a9c" stroke-width="2" stroke-dasharray="7 6"/><rect x="4" y="8" width="11" height="20" rx="3.5" fill="#ffb14e"/><rect x="6" y="13" width="7" height="4" rx="1" fill="#101426"/><rect x="22.5" y="31" width="11" height="20" rx="3.5" fill="#54f0d8"/><rect x="24.5" y="36" width="7" height="4" rx="1" fill="#101426"/><rect x="41" y="3" width="11" height="20" rx="3.5" fill="#ff6fae"/><rect x="43" y="8" width="7" height="4" rx="1" fill="#101426"/><path d="M24 26L28 21L32 26" stroke="#d6fff8" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'neon-tag', name: 'Neon Tag', about: 'Chase and tag', url: 'neon-tag.html',
      icon: '<rect width="56" height="56" fill="#4a1a6b"/><circle cx="38" cy="21" r="8" fill="#6ff0c2"/><circle cx="19" cy="34" r="9" fill="#ff8a4c"/><path d="M27 29L31 26" stroke="#fff1d6" stroke-width="4" stroke-linecap="round"/><path d="M5 30H8M4 36H7M6 42H9" stroke="#c79be6" stroke-width="2.6" stroke-linecap="round"/>' },
    { id: 'duel-zone', name: 'Duel Zone', about: 'Arena shooter', url: 'duel-zone.html',
      icon: '<rect width="56" height="56" fill="#5a1a1a"/><circle cx="28" cy="28" r="15" fill="none" stroke="#ffd9c9" stroke-width="3"/><path d="M28 7V19M28 37V49M7 28H19M37 28H49" stroke="#ffd9c9" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="28" r="3.500" fill="#ff6b57"/>' },
    { id: 'space-blaster', name: 'Space Blaster', about: 'Shoot asteroids and aliens', url: 'space-blaster.html',
      icon: '<rect width="56" height="56" fill="#17204f"/><path d="M28 24L41 46L28 40L15 46Z" fill="#7fc4ff"/><path d="M28 24L32 40L28 38L24 40Z" fill="#f1f4ff"/><path d="M28 18V9" stroke="#ffe08a" stroke-width="3.500" stroke-linecap="round"/><circle cx="12" cy="15" r="5" fill="#8c93b8"/><circle cx="45" cy="19" r="4" fill="#8c93b8"/>' },
    { id: 'meteor-dodge', name: 'Meteor Dodge', about: 'Dodge the falling rocks', url: 'meteor-dodge-v3.html',
      icon: '<rect width="56" height="56" fill="#33205c"/><path d="M48 6L30 24M50 16L36 30M38 5L25 18" stroke="#ff9d4d" stroke-width="3.500" stroke-linecap="round"/><circle cx="22" cy="32" r="13" fill="#c98a63"/><circle cx="18" cy="29" r="3" fill="#8f5a3d"/><circle cx="26" cy="37" r="4" fill="#8f5a3d"/>' },
    { id: 'taxi-rush', name: 'Taxi Rush', about: 'Pick up, drop off, go', url: 'taxi_rush_v2.html',
      icon: '<rect width="56" height="56" fill="#1d5a4c"/><rect x="23" y="13" width="10" height="6" rx="2" fill="#f1f4ff"/><path d="M15 31L19 20H37L41 31Z" fill="#ffd23f"/><path d="M19 30L22 23H34L37 30Z" fill="#14342d"/><rect x="10" y="30" width="36" height="13" rx="4" fill="#ffd23f"/><path d="M15 36H20M25 36H30M35 36H40" stroke="#14342d" stroke-width="4"/><rect x="14" y="41" width="7" height="6" rx="2" fill="#0d211c"/><rect x="35" y="41" width="7" height="6" rx="2" fill="#0d211c"/>' },
    { id: 'arcade-12', name: 'Arcade 12', about: '12 micro games in one', url: 'arcade-12.html',
      icon: '<rect width="56" height="56" fill="#0f4a6e"/><rect x="9.0" y="14.2" width="7" height="7" rx="2" fill="#ffd15c"/><rect x="19.4" y="14.2" width="7" height="7" rx="2" fill="#6fe0f7"/><rect x="29.8" y="14.2" width="7" height="7" rx="2" fill="#ff7b9c"/><rect x="40.2" y="14.2" width="7" height="7" rx="2" fill="#8df0bd"/><rect x="9.0" y="24.6" width="7" height="7" rx="2" fill="#6fe0f7"/><rect x="19.4" y="24.6" width="7" height="7" rx="2" fill="#ff7b9c"/><rect x="29.8" y="24.6" width="7" height="7" rx="2" fill="#8df0bd"/><rect x="40.2" y="24.6" width="7" height="7" rx="2" fill="#ffd15c"/><rect x="9.0" y="35.0" width="7" height="7" rx="2" fill="#ff7b9c"/><rect x="19.4" y="35.0" width="7" height="7" rx="2" fill="#8df0bd"/><rect x="29.8" y="35.0" width="7" height="7" rx="2" fill="#ffd15c"/><rect x="40.2" y="35.0" width="7" height="7" rx="2" fill="#6fe0f7"/>' },
    { id: 'bacteri-swarm', name: 'Bacteri-Swarm', about: 'Absorb small, dodge big', url: 'bacteri-swarm.html',
      icon: '<rect width="56" height="56" fill="#0e4a3a"/><path d="M28 6V11M28 45V50M6 28H11M45 28H50M12.500 12.500L16 16M40 40L43.500 43.500M43.500 12.500L40 16M12.500 43.500L16 40" stroke="#8df0bd" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="28" r="15.500" fill="#4fd19a"/><circle cx="24" cy="25" r="5" fill="#0e4a3a"/><circle cx="34" cy="32" r="3" fill="#0e4a3a"/>' },
    { id: 'bug-catcher-lab', name: 'Bug Catcher Lab', about: 'Find the hidden bugs', url: 'bug-catcher-lab.html',
      icon: '<rect width="56" height="56" fill="#b7e08a"/><path d="M35 35L46 46" stroke="#6b4423" stroke-width="6" stroke-linecap="round"/><circle cx="25" cy="25" r="15" fill="#f4fde8" stroke="#2d5a2a" stroke-width="3.200"/><circle cx="25" cy="27" r="7.500" fill="#e8453c"/><path d="M18.500 23A7.500 7.500 0 0 1 31.500 23Z" fill="#232323"/><path d="M25 23V34" stroke="#232323" stroke-width="1.800"/><circle cx="22" cy="28.500" r="1.400" fill="#232323"/><circle cx="28" cy="28.500" r="1.400" fill="#232323"/>' },
    { id: 'daily-golf', name: 'Daily Golf', about: 'A new course every day', url: 'daily-golf.html',
      icon: '<rect width="56" height="56" fill="#2f8f57"/><ellipse cx="30" cy="43" rx="17" ry="5.500" fill="#1f6b3f"/><path d="M30 43V10" stroke="#f4fff8" stroke-width="2.800" stroke-linecap="round"/><path d="M31 10L46 16L31 22Z" fill="#ff5f52"/><circle cx="14" cy="38" r="4.500" fill="#ffffff"/>' },
    { id: 'loom', name: 'Loom', about: 'Weave light with mirrors', url: 'loom.html',
      icon: '<rect width="56" height="56" fill="#1b1b2e"/><path d="M0 30L20 28" stroke="#ffffff" stroke-width="3"/><path d="M36 27L56 15" stroke="#ff7b9c" stroke-width="3.200"/><path d="M37 30L56 28" stroke="#ffd15c" stroke-width="3.200"/><path d="M39 33L56 41" stroke="#6fe0f7" stroke-width="3.200"/><path d="M28 14L43 40H13Z" fill="#4d4a86" stroke="#d8d5ff" stroke-width="2.600" stroke-linejoin="round"/>' },
    { id: 'ricochet-zero', name: 'Ricochet Zero', about: 'One shot, bank it in', url: 'ricochet-zero.html',
      icon: '<rect width="56" height="56" fill="#5c3410"/><path d="M7 9H49M7 47H49" stroke="#c98a4a" stroke-width="3.500" stroke-linecap="round"/><path d="M9 20L20 44L33 13L42 31" stroke="#ffd98a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 5"/><circle cx="9" cy="20" r="4.500" fill="#fff3dc"/><circle cx="44" cy="35" r="6" fill="none" stroke="#ff7a4d" stroke-width="3"/>' },
    { id: 'slipstream', name: 'Slipstream', about: 'Neon drift time trials', url: 'slipstream.html',
      icon: '<rect width="56" height="56" fill="#0a3f5e"/><path d="M10 50C10 30 44 34 44 8" stroke="#2f7fa8" stroke-width="15" fill="none"/><path d="M7 50C7 27 40 32 40 12M14 50C14 36 47 38 48 14" stroke="#8fefff" stroke-width="2" fill="none"/><g transform="rotate(24 40 18)"><rect x="35" y="8" width="11" height="18" rx="3.5" fill="#ff5fa2"/><rect x="37" y="13" width="7" height="4" rx="1" fill="#101426"/></g>' },
    { id: 'signal-override', name: 'Signal Override', about: '', url: '',
      icon: '<rect width="56" height="56" fill="#4b124a"/><path d="M5 30H16L22 12L32 45L38 30H51" stroke="#ff86dc" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
    { id: 'synapse-daily', name: 'Synapse Daily', about: '90-second brain workout', url: '',
      icon: '<rect width="56" height="56" fill="#1f3a8a"/><path d="M16 18L29 13L41 22L37 38L21 42L14 31ZM29 13L28 28L41 22M28 28L37 38M28 28L21 42M28 28L16 18" stroke="#86a8ff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="18" r="4" fill="#fff"/><circle cx="29" cy="13" r="3.5" fill="#fff"/><circle cx="41" cy="22" r="4" fill="#fff"/><circle cx="37" cy="38" r="4" fill="#fff"/><circle cx="21" cy="42" r="3.5" fill="#fff"/><circle cx="14" cy="31" r="3" fill="#fff"/><circle cx="28" cy="28" r="6" fill="#ffd15c"/>' },
    { id: 'kick-clash-fc', name: 'Kick Clash FC', about: '5-a-side football', url: 'kick-clash-fc.html',
      icon: '<rect width="56" height="56" fill="#14653a"/><path d="M0 0H14V56H0ZM28 0H42V56H28Z" fill="#1a7a47"/><circle cx="28" cy="28" r="15" fill="#ffffff"/><path d="M28 21L34.500 25.700L32 33.300H24L21.500 25.700Z" fill="#17203a"/><path d="M28 21V13M34.500 25.700L42 23M32 33.300L36.500 40M24 33.300L19.500 40M21.500 25.700L14 23" stroke="#17203a" stroke-width="2.400"/>' }
  ];

  var CSS =
    // !important: a game's own page styles must not change the pop-up
    ':host{all:initial !important;position:fixed !important;inset:0 !important;z-index:2147483000 !important;display:flex !important;overflow-y:auto !important;overscroll-behavior:contain !important;touch-action:pan-y !important;box-sizing:border-box !important;' +
      'padding:max(16px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left)) !important;' +
      'background:rgba(4,6,16,.72) !important;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif !important;-webkit-tap-highlight-color:transparent !important;-webkit-text-size-adjust:100% !important}' +
    '*{box-sizing:border-box;font-family:inherit}' +
    '.box{margin:auto;width:min(400px,100%);padding:18px;border-radius:26px;background:#1c2336;border:1px solid #37425f;color:#f5f7ff}' +
    '.top{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}' +
    'h2{margin:0;font-size:24px;line-height:1.2;font-weight:700}' +
    '.x{width:44px;height:44px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:14px;border:1px solid #44506f;background:none;color:#f5f7ff;cursor:pointer}' +
    'ul{list-style:none;margin:0;padding:0}' +
    'li{display:flex;align-items:center;gap:12px;padding:10px 0}' +
    'li+li{border-top:1px solid #323d58}' +
    'li svg{flex:none;width:56px;height:56px;border-radius:14px}' +
    'li div{flex:1;min-width:0}' +
    'b{display:block;font-size:17px;line-height:22px;font-weight:700}' +
    'p{margin:0;font-size:13px;line-height:18px;color:#b3bdd6}' +
    'em{flex:none;font-style:normal;font-size:13px;font-weight:600;color:#b3bdd6}' +
    'li a{flex:none;height:44px;padding:0 16px;display:flex;align-items:center;border-radius:14px;background:#33405f;color:#f5f7ff;font-size:14px;font-weight:600;text-decoration:none}' +
    '.all{margin-top:10px;min-height:54px;display:flex;align-items:center;justify-content:center;gap:8px;border-radius:18px;background:#f5f7ff;color:#0e1424;font-size:16px;font-weight:700;text-decoration:none}' +
    '@media (hover:hover){.x:hover{background:#29334d}li a:hover{background:#42527a}.all:hover{background:#dfe5fb}}' +
    ':focus-visible{outline:3px solid #ffd15c;outline-offset:2px}' +
    '@media (max-height:520px){.box{padding:12px 18px}li{padding:6px 0}li svg{width:48px;height:48px}.all{min-height:48px;margin-top:6px}}';

  var host = null, opener = null, muted = [], done = null;
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  // While open, the game underneath gets no keys
  function keys(e) {
    e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      var f = host.shadowRoot.querySelectorAll('button,a'), a = host.shadowRoot.activeElement;
      if (e.shiftKey && (a === f[0] || !a)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (a === f[f.length - 1] || !a)) { e.preventDefault(); f[0].focus(); }
    }
  }

  function open(o) {
    if (host) return;
    o = o || {}; opener = o.opener || null; done = o.onClose || null;
    host = document.createElement('div');
    host.setAttribute('role', 'dialog'); host.setAttribute('aria-modal', 'true'); host.setAttribute('aria-label', 'More games');
    var list = GAMES.filter(function (g) { return g.id !== o.current; }).slice(0, SHOW).map(function (g) {
      return '<li><svg viewBox="0 0 56 56" aria-hidden="true">' + g.icon + '</svg><div><b>' + esc(g.name) + '</b><p>' + esc(g.about) + '</p></div>' +
        (g.url ? '<a href="' + SITE + g.url + '" target="_blank" rel="noopener" aria-label="Play ' + esc(g.name) + '">Play</a>' : '<em>Coming soon</em>') + '</li>';
    }).join('');
    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style><div class="box"><div class="top"><h2>More games</h2>' +
      '<button class="x" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>' +
      '<ul>' + list + '</ul><a class="all" href="' + SITE + '" target="_blank" rel="noopener">Play all games online' +
      '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h13M10 4l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>';
    root.querySelector('.x').onclick = close;
    host.addEventListener('click', function (e) { if (e.composedPath()[0] === host) close(); });
    // The Claude app only follows links it can see on the page itself, so pass each tap on to a plain link there
    root.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a');
      if (!link) return;
      e.preventDefault();
      var go = document.createElement('a');
      go.href = link.href; go.target = '_blank'; go.rel = 'noopener'; go.hidden = true;
      document.body.appendChild(go); go.click(); go.remove();
    });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel'].forEach(function (t) {
      host.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
    muted = [].filter.call(document.body.children, function (n) { return !n.inert; });
    muted.forEach(function (n) { n.inert = true; });
    document.body.appendChild(host);
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { window.addEventListener(t, keys, true); });
    root.querySelector('.x').focus({ preventScroll: true });
  }

  function close() {
    if (!host) return;
    ['keydown', 'keyup', 'keypress'].forEach(function (t) { window.removeEventListener(t, keys, true); });
    host.remove(); host = null;
    muted.forEach(function (n) { n.inert = false; }); muted = [];
    if (opener) opener.focus({ preventScroll: true });
    if (done) done();
  }

  // The click is caught first, so a game's own older pop-up only shows if this file did not load
  var tag = document.currentScript, sel = tag && tag.getAttribute('data-button');
  if (sel) window.addEventListener('click', function (e) {
    var b = !host && e.target && e.target.closest && e.target.closest(sel);
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    open({ current: tag.getAttribute('data-game'), opener: b });
  }, true);

  window.MoreGames = { open: open, close: close, isOpen: function () { return !!host; } };
})();

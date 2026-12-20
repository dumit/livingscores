// dumit — the only script. Everything still reads without it; this adds the display panel,
// list filters, and the Find page.
(function () {
  var d = document, root = d.documentElement, KEY = (root.getAttribute('data-site') || 'dumit') + '-look';
  var look = {}; try { look = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  var ZONES = ['tiles', 'every', 'near'];   // each has its own style, kept on its own element as data-tiles
  var STEPS = { fs: [0.85, 1.6, 0.075, '--fs'], lh: [0.85, 1.5, 0.075, '--lh'], tile: [0.6, 1.8, 0.15, '--tk'] };

  function save() { try { localStorage.setItem(KEY, JSON.stringify(look)); } catch (e) {} }
  function paint() {
    d.querySelectorAll('[data-set]').forEach(function (b) {
      var kv = b.getAttribute('data-set').split(':');
      b.setAttribute('aria-pressed', String((look[kv[0]] || root.getAttribute('data-def-' + kv[0])) === kv[1]));
    });
    paintColors();
    Object.keys(STEPS).forEach(function (k) {
      var o = d.querySelector('[data-out="' + k + '"]'); if (o) o.textContent = Math.round((look[k] || 1) * 100) + '%';
    });
  }
  // ---- your own colours
  var CK = ['bg', 'text', 'title', 'link', 'guide'];
  function hex(c) { var x = d.createElement('canvas').getContext('2d'); x.fillStyle = '#000'; x.fillStyle = c; var v = x.fillStyle; if (v.charAt(0) === '#') return v; var m = v.match(/[\d.]+/g) || [0, 0, 0]; return '#' + m.slice(0, 3).map(function (n) { return ('0' + Math.round(n).toString(16)).slice(-2); }).join(''); }
  function current() { var cs = getComputedStyle(root), o = {}; CK.forEach(function (k) { o[k] = hex(cs.getPropertyValue('--' + k).trim()); }); return o; }
  function clearCustom() { delete look.custom; root.removeAttribute('data-custom'); CK.forEach(function (k) { root.style.removeProperty('--' + k); }); }
  function paintColors() { var c = current(); d.querySelectorAll('[data-color]').forEach(function (i) { i.value = c[i.getAttribute('data-color')]; }); var s = d.querySelector('[data-scheme]'); if (s) s.value = CK.map(function (k) { return k + '=' + c[k]; }).join(';'); }
  d.addEventListener('input', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-color'); if (!k) return;
    if (!look.custom) look.custom = current();
    look.custom[k] = e.target.value; root.setAttribute('data-custom', '');
    CK.forEach(function (c) { root.style.setProperty('--' + c, look.custom[c]); });
    save(); paint();
  });
  d.addEventListener('click', function (e) {
    var cp = e.target.closest('[data-copyscheme]');
    if (cp) { var f = d.querySelector('[data-scheme]'); paintColors(); f.hidden = false; f.select(); try { navigator.clipboard.writeText(f.value).then(function () { cp.textContent = 'Copied'; }, function () {}); } catch (err) {} return; }
    var t = e.target.closest('[data-display],[data-set],[data-step],[data-reset]'); if (!t) return;
    var panel = d.getElementById('display');
    if (t.hasAttribute('data-display')) {
      panel.hidden = !panel.hidden;
      d.querySelectorAll('.aa').forEach(function (b) { b.setAttribute('aria-expanded', String(!panel.hidden)); });
      if (!panel.hidden) { paint(); panel.querySelector('button').focus(); }
    } else if (t.hasAttribute('data-set')) {
      var kv = t.getAttribute('data-set').split(':'); look[kv[0]] = kv[1]; if (kv[0] === 'palette') clearCustom(); if (ZONES.indexOf(kv[0]) > -1) d.querySelectorAll('[data-zone="' + kv[0] + '"]').forEach(function (z) { z.setAttribute('data-tiles', kv[1]); }); else root.setAttribute('data-' + kv[0], kv[1]);
      save(); paint();
    } else if (t.hasAttribute('data-step')) {
      var ks = t.getAttribute('data-step').split(':'), s = STEPS[ks[0]];
      var v = Math.min(s[1], Math.max(s[0], (look[ks[0]] || 1) + s[2] * ks[1])); v = Math.round(v * 1000) / 1000;
      look[ks[0]] = v; root.style.setProperty(s[3], v); save(); paint();
    } else {
      look = {}; save(); location.reload();
    }
  });
  paint();
  d.addEventListener('keydown', function (e) { var p = d.getElementById('display'); if (e.key === 'Escape' && p && !p.hidden) { p.hidden = true; } });

  // ---- cards without a picture: as tall as the tallest picture in their row, lettering shrunk until the title fits
  function cards() {
    d.querySelectorAll('[data-tiles] .grid').forEach(function (grid) {
      var on = grid.closest('[data-tiles]').getAttribute('data-tiles') === 'cards' && grid.offsetWidth > 0;
      var tiles = [].slice.call(grid.querySelectorAll('.tile')).filter(function (t) { return !on || t.offsetWidth; });
      var rows = {}, bare = [];
      tiles.forEach(function (t) {
        var ph = t.querySelector('.ph');
        if (ph) { bare.push([t, ph, t.offsetTop]); return; }
        if (on) rows[t.offsetTop] = Math.max(rows[t.offsetTop] || 0, t.querySelector('.frame').offsetHeight);
      });
      bare.forEach(function (b) {
        var h = on && rows[b[2]] > 20 ? rows[b[2]] + 'px' : '';
        if (b[0].style.getPropertyValue('--rp') !== h) { if (h) b[0].style.setProperty('--rp', h); else b[0].style.removeProperty('--rp'); }
      });
      bare.forEach(function (b) {
        var s = b[1].firstElementChild, w = b[1].clientWidth, h = b[1].clientHeight, key = on ? w + 'x' + h : '';
        if (!s || (s._fit || '') === key) return;
        s._fit = key; s.style.fontSize = '';
        if (!on) return;
        for (var f = w * .13; f > 7; f *= .93) { s.style.fontSize = f + 'px'; if (s.offsetTop + s.offsetHeight <= h * .96) break; }
      });
    });
  }
  var due; function cardsSoon() { if (!due) due = requestAnimationFrame(function () { due = 0; cards(); }); }
  if (window.ResizeObserver) { var ro = new ResizeObserver(cardsSoon); d.querySelectorAll('[data-tiles] .grid').forEach(function (g) { ro.observe(g); }); }
  d.addEventListener('load', function (e) { if (e.target.tagName === 'IMG') cardsSoon(); }, true);
  d.addEventListener('click', cards);
  window.addEventListener('resize', cardsSoon);
  cards();

  // ---- lists on theme / tag / section pages: filter chips and sort
  d.querySelectorAll('[data-list]').forEach(function (list) {
    var grid = d.querySelector('.grid');
    list.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-sort')) {
        var groups = [].slice.call(list.querySelectorAll(':scope > .yg')).reverse();
        var eg = list.querySelector('.grid');
        groups.forEach(function (g) { list.insertBefore(g, eg); });
        if (eg) [].slice.call(eg.children).reverse().forEach(function (t) { eg.appendChild(t); });
        b.textContent = b.textContent.indexOf('Newest') === 0 ? 'Oldest first' : 'Newest first';
        return;
      }
      if (!b.hasAttribute('data-f')) return;
      list.querySelectorAll('[data-f]').forEach(function (x) { x.classList.toggle('on', x === b); });
      var f = b.getAttribute('data-f'), kind = f.charAt(0), vals = f.slice(2).split(',');
      function ok(el) {
        if (!f) return true;
        var have = (el.getAttribute({ s: 'data-s', g: 'data-g', t: 'data-t' }[kind]) || '').split(' ');
        return vals.some(function (v) { return have.indexOf(v) > -1; });
      }
      list.querySelectorAll('.row, .tile').forEach(function (r) { r.hidden = !ok(r); });
      list.querySelectorAll('.yg, .ygp').forEach(function (g) { g.hidden = !g.querySelector('.row:not([hidden]), .tile:not([hidden])'); });
      if (grid && kind !== 'g') grid.querySelectorAll('.tile:not(.theme)[data-s]').forEach(function (t) { t.hidden = !ok(t); });
    });
  });
  // a link to one line of a list (…/landing-zones/#D016) opens that line
  function openHash() { var target = location.hash && d.getElementById(decodeURIComponent(location.hash.slice(1))); if (target && target.tagName === 'DETAILS') { target.open = true; target.scrollIntoView({ block: 'center' }); } }
  openHash(); window.addEventListener('hashchange', openHash);

  // ---- Find page
  var res = d.getElementById('results');
  if (res) window.addEventListener('load', function () {
    var D = window.DUMIT; if (!D) return;
    var q = d.getElementById('q'), facets = d.getElementById('facets'), count = d.getElementById('count');
    var P = new URLSearchParams(location.search);
    var st = { q: P.get('q') || '', s: P.get('in') || '', g: (P.get('tags') || '').split(',').filter(Boolean), sort: P.get('sort') || '' };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var hue = function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; };
    var secLabel = {}; D.sections.forEach(function (s) { secLabel[s[0]] = s[1]; });
    var norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    D.items.forEach(function (it) { it._t = norm(it.t); it._d = norm(it.d + ' ' + it.g.join(' ')); });
    q.value = st.q;
    function chip(label, on, attrs) { return '<button type="button" class="chip" aria-pressed="' + on + '" ' + attrs + '>' + esc(label) + '</button>'; }
    function drawFacets() {
      facets.innerHTML =
        '<div><b>In</b>' + chip('Everything', !st.s, 'data-s=""') + D.sections.map(function (s) { return chip(s[1], st.s === s[0], 'data-s="' + s[0] + '"'); }).join('') + '</div>' +
        '<div><b>Tags</b>' + D.tags.map(function (g) { return chip(g[1], st.g.indexOf(g[0]) > -1, 'data-g="' + g[0] + '"'); }).join('') + '</div>' +
        '<div><b>Order</b>' + chip('Best match', !st.sort, 'data-o=""') + chip('Newest', st.sort === 'new', 'data-o="new"') + chip('Oldest', st.sort === 'old', 'data-o="old"') + '</div>';
    }
    function run() {
      var words = norm(st.q).split(/\s+/).filter(Boolean);
      var out = [];
      D.items.forEach(function (it) {
        if (st.s && it.s.indexOf(st.s) < 0) return;
        for (var i = 0; i < st.g.length; i++) if (it.g.indexOf(st.g[i]) < 0) return;
        var score = it.k * 2 + (it.m ? 1 : 0);
        for (var j = 0; j < words.length; j++) {
          var w = words[j], a = it._t.indexOf(w);
          if (a > -1) score += a === 0 ? 30 : 20; else if (it._d.indexOf(w) > -1) score += 6; else return;
        }
        out.push([score, it]);
      });
      out.sort(function (a, b) { return st.sort === 'new' ? b[1].y - a[1].y : st.sort === 'old' ? (a[1].y || 9999) - (b[1].y || 9999) : (b[0] - a[0]) || (b[1].y - a[1].y); });
      count.textContent = out.length + (out.length === 1 ? ' thing' : ' things') + (out.length > 300 ? ' (showing the first 300)' : '');
      res.innerHTML = out.slice(0, 300).map(function (x) {
        var it = x[1], img = it.m ? '<img src="' + esc(/^https?:/.test(it.m) ? it.m : '../' + it.m) + '" alt="" loading="lazy">' : '<span class="ph" style="--h:' + hue(it.t) + '"></span>';
        var meta = [it.s.map(function (s) { return secLabel[s]; }).join(', '), it.d].filter(Boolean).join(' · ');
        var inner = '<span class="thumb">' + img + '</span><span class="rt">' + esc(it.t) + (it.e && it.u ? ' <span class="ext">↗</span>' : '') + '<small>' + esc(meta.slice(0, 170)) + '</small></span><span class="ry">' + (it.y || '') + '</span>';
        return it.u ? '<a class="hit" href="' + esc(it.e ? it.u : '../' + it.u) + '">' + inner + '</a>' : '<div class="hit">' + inner + '</div>';
      }).join('');
      var U = new URLSearchParams(); if (st.q) U.set('q', st.q); if (st.s) U.set('in', st.s); if (st.g.length) U.set('tags', st.g.join(',')); if (st.sort) U.set('sort', st.sort);
      var qs = U.toString(); try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '')); } catch (e) {}
    }
    facets.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-s')) st.s = b.getAttribute('data-s');
      else if (b.hasAttribute('data-o')) st.sort = b.getAttribute('data-o');
      else { var g = b.getAttribute('data-g'), i = st.g.indexOf(g); if (i > -1) st.g.splice(i, 1); else st.g.push(g); }
      drawFacets(); run();
    });
    var timer; q.addEventListener('input', function () { st.q = q.value; clearTimeout(timer); timer = setTimeout(run, 90); });
    drawFacets(); run();
  });
})();

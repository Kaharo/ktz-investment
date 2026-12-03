/* Оболочка сайта. Два режима:
   — широкий экран: сцена 1600×900 принимает пропорции окна, блоки расходятся по ней;
   — телефон и узкий планшет: обычная вёрстка в одну колонку с прокруткой (mobile.css), без масштабирования текста. */
(function () {
  var W = 1600, H = 900;
  var css = document.createElement('style');
  css.textContent = ':where(button){background:transparent;border:0;color:inherit;font:inherit}' +
    'html{-webkit-text-size-adjust:100%;text-size-adjust:100%}' +
    'html,body{margin:0;background:#050d1c;transition:background .4s;overflow-x:hidden;max-width:100%}' +
    'html:not(.ktz-m),html:not(.ktz-m) body{height:100%;overflow:hidden}' +
    'html:not(.ktz-m) #dc-root{position:absolute;left:0;top:0;transform-origin:0 0}';
  document.head.appendChild(css);
  var lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = './mobile.css'; document.head.appendChild(lk);
  var raf = 0, wasM = null;
  function cls(e) { var c = e.className; return typeof c === 'string' ? c : (c && c.baseVal) || ''; }
  /* размер окна: на телефонах innerWidth растёт, если страница шире экрана, поэтому берём наименьшее */
  function vpw() {
    var w = Math.min(window.innerWidth || 1e9, document.documentElement.clientWidth || 1e9);
    try {
      if (window.screen && screen.width >= 320 && matchMedia('(pointer:coarse)').matches) {
        var p = matchMedia('(orientation:portrait)').matches;
        w = Math.min(w, p ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height));
      }
    } catch (e) {}
    return w;
  }
  function vph() { var d = document.documentElement.clientHeight || 1e9; return Math.min(window.innerHeight || 1e9, d); }
  function isMobile() { return vpw() < 900 || vph() < 500; }

  /* телефон: вёрстка потоком; шар ставится под свой блок */
  function fitMobile(r, root) {
    var vw = vpw();
    r.style.transform = ''; r.style.width = ''; r.style.height = ''; root.style.width = ''; root.style.height = '';
    [].forEach.call(root.children, function (e) { if (e.style.translate) e.style.translate = ''; if (e.dataset.kw === '1') e.style.width = ''; });
    var k = Math.min(1, (vw - 28) / 440);
    root.style.setProperty('--ok', k.toFixed(3));
    root.style.setProperty('--mk', (Math.min(vw, 720) / 800).toFixed(4));
    var cv = root.querySelector(':scope > canvas');
    if (!cv) return;
    var q = function (sel) { return root.querySelector(':scope > ' + sel); };
    var ctr = q('.ctr'), cnt = q('.cnt'), col = q('.col'), a, cx, cy, sc, rr = root.getBoundingClientRect(), b, clip = '';
    if (ctr) { a = ctr; cx = 800; cy = 286; sc = k; b = a.getBoundingClientRect(); b = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }
    else if (cnt) { a = cnt; cx = 290; cy = 444; sc = 0.55 * k; b = a.getBoundingClientRect(); b = { x: b.left + b.width / 2, y: b.top + 105 * k }; clip = 'circle(215px at 290px 444px)'; }
    else if (col) { a = col; cx = 800; cy = 304; sc = 0.8 * k; b = a.getBoundingClientRect(); b = { x: b.left + b.width / 2, y: b.top + 190 * k }; }
    else { cv.style.opacity = '0'; return; }
    cv.style.opacity = '';
    cv.style.transformOrigin = cx + 'px ' + cy + 'px';
    cv.style.transform = 'translate(' + Math.round(b.x - rr.left - cx) + 'px,' + Math.round(b.y - rr.top - cy) + 'px) scale(' + sc.toFixed(3) + ')';
    cv.style.clipPath = clip;
  }

  function fit() {
    raf = 0;
    var r = document.getElementById('dc-root'); if (!r) return;
    var root = r.querySelector('.hv,.lv'); if (!root) return;
    var light = /\blight\b/.test(cls(root));
    document.documentElement.style.background = document.body.style.background = light ? '#e9eff7' : '#050d1c';
    var m = isMobile();
    document.documentElement.classList.toggle('ktz-m', m);
    if (m !== wasM) { wasM = m; var cv0 = root.querySelector(':scope > canvas'); if (cv0 && !m) { cv0.style.transform = ''; cv0.style.clipPath = ''; cv0.style.opacity = ''; } }
    if (m) { fitMobile(r, root); return; }
    var vw = vpw(), vh = vph(), a = vw / vh;
    var SW = a >= W / H ? Math.round(H * a) : W, SH = a >= W / H ? H : Math.round(W / a);
    var s = vw / SW, ex = SW - W, ey = SH - H;
    r.style.transform = 'scale(' + s + ')';
    var kids = [].slice.call(root.children).filter(function (e) {
      var cs = getComputedStyle(e); return cs.position === 'absolute' && cs.display !== 'none';
    });
    function size(w, h) {
      r.style.width = w + 'px'; r.style.height = h + 'px'; root.style.width = w + 'px'; root.style.height = h + 'px';
      kids.forEach(function (e) { if (e.dataset.kw === '1') e.style.width = w + 'px'; });
    }
    /* 1) базовая сцена 1600×900: снимаем исходные места блоков */
    size(W, H);
    var base = kids.map(function (e) {
      var c = cls(e), w = e.offsetWidth;
      if (e.dataset.kw === undefined) e.dataset.kw = w >= 1500 && e.tagName !== 'CANVAS' && !/\bmapw\b/.test(c) ? '1' : '0';
      return { l: e.offsetLeft, t: e.offsetTop, w: w, h: e.offsetHeight, c: c };
    });
    var pick = function (re) { for (var i = 0; i < base.length; i++) if (re.test(base[i].c)) return base[i]; };
    var ctr = pick(/\bctr\b/), rows = pick(/\brows\b/);
    /* 2) сцена по размеру окна: разводим блоки */
    size(SW, SH);
    kids.forEach(function (e, i) {
      var b = base[i], dx = 0, dy = 0;
      if (e.tagName === 'CANVAS' || /\bmapw\b/.test(b.c)) {
        var fy = 0.5, fx = 0.5;
        if (e.tagName === 'CANVAS') {
          if (ctr) fy = (ctr.t + ctr.h / 2) / H;
          else if (rows) { fy = (rows.t + rows.h / 2) / H; fx = kids[base.indexOf(rows)].offsetWidth !== rows.w ? 0 : (rows.l + rows.w / 2) / W; }
          else fy = 304 / H;
        }
        dx = ex * fx; dy = ey * fy;
      } else {
        if (b.t + b.h <= 100) dy = 0; else if (b.t >= 850) dy = ey;
        else dy = ey * ((/\bpop\b/.test(b.c) ? b.t + b.h : b.t + b.h / 2) / H);
        if (e.dataset.kw === '1') dx = 0;
        else if (e.offsetWidth !== b.w) dx = 0;            /* блок сам тянется по ширине */
        else if (b.w > 1000) dx = ex / 2;
        else if (b.l + b.w >= 1535) dx = ex; else if (b.l <= 64) dx = 0; else dx = ex * ((b.l + b.w / 2) / W);
      }
      /* блоки, привязанные к правому или нижнему краю, уже сдвинулись сами */
      if (e.offsetWidth === b.w || e.dataset.kw === '1') dx -= e.offsetLeft - b.l; else dx = 0;
      dy -= e.offsetTop - b.t;
      e.style.translate = Math.round(dx) + 'px ' + Math.round(dy) + 'px';
    });
  }
  function plan() { if (!raf) raf = requestAnimationFrame(fit); }
  window.addEventListener('resize', plan);
  window.addEventListener('orientationchange', plan);
  var n = 0, iv = setInterval(function () { plan(); if (++n > 40) clearInterval(iv); }, 150);
  new MutationObserver(plan).observe(document.documentElement, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] });

  /* Озвучка. Чтобы подключить внешний голос (например, ElevenLabs), задайте
     window.KTZ_TTS_URL = '/api/tts' — адрес, который принимает POST {text, lang} и отдаёт аудио.
     Без него используется голос браузера. Повторное нажатие останавливает воспроизведение. */
  var audio = null;
  function pickVoice(lang) {
    var vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [], pre = lang.slice(0, 2).toLowerCase();
    var mine = vs.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(pre) === 0; });
    var best = mine.filter(function (v) { return /natural|neural|google|premium|enhanced|online/i.test(v.name); });
    return best[0] || mine[0] || null;
  }
  if (window.speechSynthesis) { try { speechSynthesis.getVoices(); } catch (e) {} }
  window.KTZ_SAY = function (text, lang) {
    try {
      if (audio && !audio.paused) { audio.pause(); audio = null; return; }
      if (window.speechSynthesis && speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
      if (window.KTZ_TTS_URL) {
        fetch(window.KTZ_TTS_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: text, lang: lang }) })
          .then(function (r) { if (!r.ok) throw new Error('tts'); return r.blob(); })
          .then(function (b) { audio = new Audio(URL.createObjectURL(b)); return audio.play(); })
          .catch(function () { browserSay(text, lang); });
        return;
      }
      browserSay(text, lang);
    } catch (e) {}
  };
  function browserSay(text, lang) {
    if (!window.speechSynthesis) return;
    var u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.95;
    var v = pickVoice(lang); if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
})();

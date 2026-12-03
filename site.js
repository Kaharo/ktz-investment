/* Оболочка сайта: подгонка экрана 1600×900 под окно, фон по теме, озвучка. */
(function () {
  var W = 1600, H = 900;
  var css = document.createElement('style');
  css.textContent = ':where(button){background:transparent;border:0;color:inherit;font:inherit}html,body{height:100%;margin:0;overflow:hidden;background:#050d1c;transition:background .4s}' +
    'body{display:block}' +
    '#dc-root{flex:none}' +
    '#ktz-rot{position:fixed;left:0;right:0;bottom:14px;text-align:center;font:500 13px system-ui,sans-serif;color:#8fa8cc;pointer-events:none;display:none}';
  document.head.appendChild(css);
  var hint = document.createElement('div'); hint.id = 'ktz-rot';
  hint.textContent = 'Поверните устройство горизонтально · Rotate your device';
  var raf = 0;
  function cls(e) { var c = e.className; return typeof c === 'string' ? c : (c && c.baseVal) || ''; }
  /* Адаптивная раскладка: сцена принимает пропорции окна, блоки расходятся по ней равномерно,
     шапка остаётся сверху, подвал — снизу. Размеры блоков и шрифтов задаёт общий масштаб. */
  function fit() {
    raf = 0;
    var r = document.getElementById('dc-root'); if (!r) return;
    var root = r.querySelector('.hv,.lv'); if (!root) return;
    var vw = window.innerWidth, vh = window.innerHeight, a = vw / vh;
    var SW = a >= W / H ? Math.round(H * a) : W, SH = a >= W / H ? H : Math.round(W / a);
    var s = vw / SW, ex = SW - W, ey = SH - H;
    r.style.zoom = s;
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
    if (!hint.parentNode && document.body) document.body.appendChild(hint);
    hint.style.display = vh > vw * 1.15 && vw < 700 ? 'block' : 'none';
    var light = /\blight\b/.test(cls(root));
    document.documentElement.style.background = document.body.style.background = light ? '#e9eff7' : '#050d1c';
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

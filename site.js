/* Оболочка сайта: подгонка экрана 1600×900 под окно, фон по теме, озвучка. */
(function () {
  var W = 1600, H = 900;
  var css = document.createElement('style');
  css.textContent = ':where(button){background:transparent;border:0;color:inherit;font:inherit}html,body{height:100%;margin:0;overflow:hidden;background:#050d1c;transition:background .4s}' +
    'body{display:flex;align-items:center;justify-content:center}' +
    '#dc-root{flex:none;width:' + W + 'px;height:' + H + 'px}' +
    '#ktz-rot{position:fixed;left:0;right:0;bottom:14px;text-align:center;font:500 13px system-ui,sans-serif;color:#8fa8cc;pointer-events:none;display:none}';
  document.head.appendChild(css);
  var hint = document.createElement('div'); hint.id = 'ktz-rot';
  hint.textContent = 'Поверните устройство горизонтально · Rotate your device';
  function fit() {
    var r = document.getElementById('dc-root'); if (!r) return;
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    r.style.zoom = s;
    if (!hint.parentNode && document.body) document.body.appendChild(hint);
    hint.style.display = window.innerHeight > window.innerWidth * 1.15 ? 'block' : 'none';
    var root = r.querySelector('.hv,.lv');
    if (root) {
      var bg = getComputedStyle(root).backgroundColor, light = /\blight\b/.test(root.className);
      document.documentElement.style.background = document.body.style.background = light ? '#e9eff7' : '#050d1c';
    }
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  var n = 0, iv = setInterval(function () { fit(); if (++n > 40) clearInterval(iv); }, 150);
  new MutationObserver(fit).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['class'] });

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

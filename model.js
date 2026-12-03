/* Расчётная модель навигатора. Один расчёт для ИИ-экрана, вида логиста и отчёта.
   На каждый запрос считаются все четыре направления Трансафганского коридора.
   Формулы — раздел «Методика» отчёта; исходные числа — из документов проекта (коды источников S1…S16 в отчёте). */
(function () {
  var RID = ['tk', 'uk', 'tg', 'ug'];
  /* прогноз КТЖ, млн т в год: [транзит России и Беларуси, экспорт Казахстана, импорт в Казахстан] (S1) */
  var DEM = { 2030: [2.5, 3.2, 0.5], 2032: [6.8, 4.0, 1.2], 2034: [16.5, 4.8, 2.0], 2036: [18.5, 5.5, 3.0], 2038: [25.8, 6.3, 4.0], 2040: [28.0, 7.0, 5.0] };
  var BASE = { flow: 3590, tariff: 43 };
  /* ставки, $ за ткм и за тонну (S8, S9, S10, S13, S5, S14) */
  var RATE = { kzT: 0.0259, kzE: 0.0150, cost: 0.0134, mid: 0.0295, af: 0.040, pk: 0.014, pkOpex: 0.974, term: 2.6, termOpex: 0.6, port: 4, portOpex: 0.7, maint: 0.015, disc: 0.08, kzExpKm: 1800, pairs: 14 };
  var PROF = [0.15, 0.30, 0.35, 0.20], Y0 = 2026, Y1 = 2059, START = 2030;
  /* направления: груз в поезде (т), предел массы, км по странам, CAPEX млн $ (дозаполненная смета с резервом 15 %), смета записки млрд $ */
  var R = {
    tk: { pl: 3179, lim: 4500, kz: 1650, mid: 1200, via: 't', af: 1027, pk: 915, cAF: 7817, cKZ: 575, cPKn: 0, cPKr: 1063, capA: 9.454, capB: 6.018, capG: 3.74, gaps: 3, newKm: 1027, port: 'k' },
    uk: { pl: 3179, lim: 4500, kz: 1835, mid: 1456, via: 'u', af: 695, pk: 1540, cAF: 6851, cKZ: 0, cPKn: 1655, cPKr: 1565, capA: 10.071, capB: 7.960, gaps: 0, newKm: 842, port: 'k' },
    tg: { pl: 3431, lim: 6200, kz: 1650, mid: 1200, via: 't', af: 710, pk: 740, cAF: 5085, cKZ: 575, cPKn: 6378, cPKr: 0, capA: 12.038, capB: 9.968, gaps: 1, newKm: 1450, port: 'g' },
    ug: { pl: 3431, lim: 6200, kz: 1835, mid: 1456, via: 'u', af: 1391, pk: 740, cAF: 8765, cKZ: 0, cPKn: 6378, cPKr: 0, capA: 15.143, capB: 13.168, gaps: 0, newKm: 2065, port: 'g' }
  };
  /* вид логиста: длины, км от Аксарайской до границы, до новой дороги, до сети Пакистана */
  var OPS = { tk: { full: 3837, border: 1108, rail: 2308, pak: 2993 }, uk: { full: 3839, border: 625, rail: 2126, pak: 2587 }, tg: { full: 3507, border: 1108, rail: 2308, pak: 0 }, ug: { full: 3805, border: 625, rail: 2126, pak: 0 } };
  var OPS_DEF = { nLoco: 1, prof: 'flat', gauge: '1520', swap: 'border', fleet: 30, paths: 6, shP: 1, speed: 40, dwell: 84, back: 0, shuttle: true };
  var KIND = { hop: { net: 74.5, tare: 25.5, m: 17.7 }, cov: { net: 40, tare: 25, m: 26.6 }, tank: { net: 71.5, tare: 28.5, m: 13 }, plat: { net: 40, tare: 25, m: 26.6 }, cont: { net: 40, tare: 25, m: 26.6 }, half: { net: 155, tare: 45.4, m: 24.2 } };
  var KORDER = ['hop', 'cov', 'tank', 'plat', 'cont', 'half'];
  var CG = [['hop', 2600], ['cont', 520], ['tank', 470], ['hop', 0], ['hop', 0], ['cov', 0], ['half', 0], ['plat', 0], ['hop', 0], ['cov', 0], ['cov', 0], ['tank', 0], ['tank', 0], ['half', 0], ['half', 0], ['plat', 0]];
  var WAVG = (2600 + 520 + 470) / 3, LIM_W = { flat: 6200, mt: 4500 }, LIM_L = 1100, SHUTTLE = 40;
  var CG_DEF = CG.map(function (c, i) { return i < 3; });

  function tonsOf(flow, cg) {
    var t = { hop: 0, cov: 0, tank: 0, plat: 0, cont: 0, half: 0 }, sum = 0;
    CG.forEach(function (c, i) { if (cg[i]) sum += c[1] || WAVG; });
    if (sum > 0) CG.forEach(function (c, i) { if (cg[i]) t[c[0]] += flow * (c[1] || WAVG) / sum; });
    return t;
  }
  /* сколько тонн груза везёт один поезд при выбранных грузах: предел по массе или по длине 1 100 м */
  function payloadMix(cg, lim) {
    var t = tonsOf(1, cg), gross = 0, len = 0;
    KORDER.forEach(function (k) { var w = t[k] / KIND[k].net; gross += w * (KIND[k].tare + KIND[k].net); len += w * KIND[k].m; });
    var tr = Math.max(gross / lim, len / LIM_L);
    return tr > 0 ? 1 / tr : 0;
  }
  function dem(y) {
    if (y > 2040) y = 2040;
    if (DEM[y]) return DEM[y];
    var a = DEM[y - 1], b = DEM[y + 1];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  }
  function npv(cf, r) { var s = 0; for (var i = 0; i < cf.length; i++) s += cf[i] / Math.pow(1 + r, i); return s; }
  function irr(cf) {
    var neg = false, pos = false;
    cf.forEach(function (c) { if (c < 0) neg = true; if (c > 0) pos = true; });
    if (!neg) return { none: true };            /* без вложений */
    if (!pos || npv(cf, -0.3) < 0) return { never: true };   /* не окупается */
    var lo = -0.3, hi = 1;
    for (var i = 0; i < 70; i++) { var m = (lo + hi) / 2; if (npv(cf, m) > 0) lo = m; else hi = m; }
    return { v: (lo + hi) / 2 };
  }

  /* финансовая модель одного направления */
  function fin(id, p) {
    var r = R[id], s = p.flow / BASE.flow, f = p.tariff / BASE.tariff;
    var kzT = RATE.kzT * f, kzE = RATE.kzE * f;
    var mixB = payloadMix(CG_DEF, r.lim), mix = payloadMix(p.cg, r.lim);
    var payload = r.pl * (mixB > 0 && mix > 0 ? mix / mixB : 1);
    var cap = RATE.pairs * payload * 365 / 1e6;
    var names = ['kz', 'mid', 'af', 'pk', 'term', 'port'];
    var capex = { kz: r.cKZ, mid: 0, af: r.cAF, pk: r.cPKn + r.cPKr, term: 0, port: 0 };
    var cfs = { kz: [], mid: [], af: [], pk: [], term: [], port: [], all: [] }, rows = {}, years = [];
    for (var y = Y0; y <= Y1; y++) {
      var i = y - Y0, cx = { kz: i < 2 ? r.cKZ * 0.5 : 0, mid: 0, af: i < 4 ? r.cAF * PROF[i] : 0, pk: i < 4 ? (r.cPKn + r.cPKr) * PROF[i] : 0, term: 0, port: 0 };
      var rev = { kz: 0, mid: 0, af: 0, pk: 0, term: 0, port: 0 }, eb = { kz: 0, mid: 0, af: 0, pk: 0, term: 0, port: 0 }, yr = null;
      if (y >= START) {
        var d = dem(y), tr = d[0] * s, ex = d[1] * s, im = d[2] * s, south = tr + ex, k = south > 0 ? Math.min(1, cap / south) : 0;
        var trM = tr * k, exM = ex * k, tot = trM + exM + im;
        rev.kz = trM * r.kz * kzT + (exM + im) * RATE.kzExpKm * kzE;
        eb.kz = rev.kz - (trM * r.kz + (exM + im) * RATE.kzExpKm) * RATE.cost;
        rev.mid = tot * r.mid * RATE.mid; eb.mid = tot * r.mid * (RATE.mid - RATE.cost);
        rev.af = tot * r.af * RATE.af; eb.af = tot * r.af * (RATE.af - RATE.cost) - RATE.maint * r.cAF;
        rev.pk = tot * r.pk * RATE.pk; eb.pk = rev.pk * (1 - RATE.pkOpex) - RATE.maint * r.cPKn;
        rev.term = tot * RATE.term; eb.term = rev.term * (1 - RATE.termOpex);
        rev.port = tot * RATE.port; eb.port = rev.port * (1 - RATE.portOpex);
        yr = { y: y, demand: south, moved: trM + exM, share: k, trains: south * 1e6 / 365 / payload, imp: im, total: tot };
        years.push(yr);
      }
      var all = 0;
      names.forEach(function (n) { var c = eb[n] - cx[n]; cfs[n].push(c); all += c; });
      cfs.all.push(all);
      if (y === 2030 || y === 2035 || y === 2040) rows[y] = { rev: rev, eb: eb };
    }
    var parts = names.map(function (n) {
      return { id: n, rev35: rows[2035].rev[n], rev40: rows[2040].rev[n], eb40: rows[2040].eb[n], capex: capex[n], npv: npv(cfs[n], RATE.disc), irr: irr(cfs[n]) };
    });
    var cum = 0, payback = null;
    for (var j = 0; j < cfs.all.length; j++) { cum += cfs.all[j]; if (cum >= 0 && j > 3) { payback = Y0 + j; break; } }
    var sum = function (y, key) { var t = 0; names.forEach(function (n) { t += rows[y][key][n]; }); return t; };
    var nAF = parts[2].npv, nPK = parts[3].npv;
    return {
      id: id, payload: payload, cap: cap,
      capA: r.capA, capB: r.capB, capG: r.capG || null, gaps: r.gaps, newKm: r.newKm,
      tt: r.kz * kzT + r.mid * RATE.mid + r.af * RATE.af + r.pk * RATE.pk + RATE.term + RATE.port,
      kzPerT: r.kz * kzT, kzRate: kzT,
      kz30: rows[2030].rev.kz, kz35: rows[2035].rev.kz, kz40: rows[2040].rev.kz, kzE40: rows[2040].eb.kz, kzNpv: parts[0].npv, kzIrr: parts[0].irr,
      rev35: sum(2035, 'rev'), rev40: sum(2040, 'rev'), eb40: sum(2040, 'eb'),
      npv: npv(cfs.all, RATE.disc), irr: irr(cfs.all), payback: payback, vgf: Math.max(0, -nAF) + Math.max(0, -nPK),
      parts: parts, years: years, full: years.filter(function (q) { return q.share < 1; }).map(function (q) { return q.y; })[0] || null,
      km: { kz: r.kz, mid: r.mid, af: r.af, pk: r.pk }, via: r.via, port: r.port
    };
  }

  /* эксплуатация: то же, что calc в виде логиста */
  function ops(id, p) {
    var st = {}, k;
    for (k in OPS_DEF) st[k] = OPS_DEF[k];
    if (p.ops) for (k in p.ops) if (OPS_DEF[k] !== undefined && p.ops[k] !== undefined && p.ops[k] !== null) st[k] = p.ops[k];
    var O = OPS[id], tons = tonsOf(p.flow, p.cg), wag = {}, total = 0;
    KORDER.forEach(function (q) { total += tons[q]; wag[q] = tons[q] / KIND[q].net; });
    var styk = 0;
    if (st.gauge !== '1520') styk++;
    if (O.pak && st.gauge !== '1676') styk++;
    var dL = st.swap === 'border' ? O.border : st.swap === 'rail' ? O.rail : O.full;
    var turnL = (2 * dL / st.speed + 12) / 24, limW = LIM_W[st.prof] * st.nLoco;
    var shTrains = (st.shuttle ? wag.cont : 0) / SHUTTLE, mGross = 0, mLen = 0;
    KORDER.forEach(function (q) { var w = (q === 'cont' && st.shuttle) ? 0 : wag[q]; mGross += w * (KIND[q].tare + KIND[q].net); mLen += w * KIND[q].m; });
    var mTrains = Math.max(mGross / limW, mLen / LIM_L), locoCap = st.fleet / (st.nLoco * turnL);
    var shP = st.shuttle ? Math.min(st.shP, st.paths) : 0, mP = st.paths - shP;
    var runM = Math.min(mTrains, mP), runS = Math.min(shTrains, shP), runT = runM + runS, f = runT > locoCap ? locoCap / runT : 1;
    runM *= f; runS *= f;
    var shareM = mTrains > 0 ? runM / mTrains : 1, shareS = shTrains > 0 ? runS / shTrains : 1, shT = st.shuttle ? tons.cont : 0;
    var share = total > 0 ? ((total - shT) * shareM + shT * shareS) / total : 1;
    return { total: total, share: share, styk: styk, trains: mTrains + shTrains };
  }
  /* оценка: пять составляющих, веса заданы вручную (см. «Методику») */
  function parts5(id, o) {
    return [30 * o.share, 20 * Math.min(1, o.total / 17000), 15 * (1 - (R[id].gaps || 0) / 8), 15 * (1 - 0.25 * o.styk), 20 * 6.018 / R[id].capB];
  }

  var memo = {};
  function norm(p) {
    p = p || {};
    var cg = (p.cg || CG_DEF).slice(0, 16);
    while (cg.length < 16) cg.push(false);
    if (cg.indexOf(true) < 0) cg = CG_DEF.slice();
    return { flow: Number(p.flow) || BASE.flow, tariff: Number(p.tariff) || BASE.tariff, cg: cg, ops: p.ops || null };
  }
  /* главный вызов: все четыре направления при заданных параметрах */
  function run(p) {
    p = norm(p);
    var key = JSON.stringify(p);
    if (memo[key]) return memo[key];
    var out = { p: p, routes: {}, base: p.flow === BASE.flow && p.tariff === BASE.tariff && p.cg.join() === CG_DEF.join() };
    RID.forEach(function (id) {
      var x = fin(id, p), o = ops(id, p), ps = parts5(id, o), sc = o.total > 0 ? Math.round(ps[0] + ps[1] + ps[2] + ps[3] + ps[4]) : 0;
      x.ops = o; x.scoreParts = ps; x.score = sc; x.level = sc >= 75 ? 'ok' : sc >= 50 ? 'mid' : 'no';
      out.routes[id] = x;
    });
    var by = function (fn) { return RID.slice().sort(function (a, b) { return fn(out.routes[b]) - fn(out.routes[a]); }); };
    out.rank = {
      score: by(function (x) { return x.score + (x.irr.v || 0); }),
      capex: by(function (x) { return -x.capA; }),
      kz: by(function (x) { return x.kz40; }),
      irr: by(function (x) { return x.irr.v === undefined ? -1 : x.irr.v; }),
      npv: by(function (x) { return x.npv; }),
      tt: by(function (x) { return -x.tt; }),
      cap: by(function (x) { return x.cap; })
    };
    out.best = out.rank.score[0];
    memo[key] = out;
    return out;
  }
  function saved() {
    try {
      var sv = JSON.parse(window.localStorage.getItem('ktz-nav') || 'null') || {};
      return sv;
    } catch (e) { return {}; }
  }

  window.KTZ = { RID: RID, BASE: BASE, RATE: RATE, R: R, DEM: DEM, CG_DEF: CG_DEF, run: run, saved: saved, npv: npv, V: 2 };
})();

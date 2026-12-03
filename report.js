/* Отчёт навигатора: формируется в момент скачивания по текущим параметрам запроса.
   Считает все четыре направления и заканчивается сравнительным анализом. Каждая цифра — с кодом источника. */
(function () {
  var K = window.KTZ;
  if (!K) return;
  var SRC = [
    ['S1', 'Внутренняя информация КТЖ: прогноз грузопотока 2030–2040 и записка о перспективах, 2026', 'KTZ internal information: freight forecast 2030–2040 and note on prospects, 2026'],
    ['S2', 'Внутренняя информация КТЖ: отправки транзита 2024 — октябрь 2026', 'KTZ internal information: transit shipments 2024 — Oct 2026'],
    ['S4', 'Внутренняя информация: аналитическая записка по вариантам маршрута, 06.10.2026', 'Internal information: analytical note on route options, 06.10.2026'],
    ['S5', 'FAGAS, ТЭО «Мазари-Шариф — Герат» по заказу Всемирного банка и АБР, 10.02.2019 (документ проекта, публичной ссылки нет)', 'FAGAS, Mazar-i-Sharif — Herat feasibility study for the World Bank and ADB, 10.02.2019 (project document, no public link)'],
    ['S8', 'АО «НК «КТЖ», проспект эмиссии, HKEX, 30.06.2026: выручка, грузооборот, транзит, EBITDA за 2023–2025', 'NC KTZ prospectus, HKEX, 30.06.2026: revenue, freight turnover, transit, EBITDA 2023–2025', 'https://www1.hkexnews.hk/app/sehk/2026/108706/a134799/sehk26063003560.pdf'],
    ['S9', 'Orda.kz, 16.10.2025: КТЖ о тарифе на зерно (2 100 км до Сарыагаша около $12, 882 км по Узбекистану $26)', 'Orda.kz, 16.10.2025: KTZ on grain tariffs (2,100 km to Saryagash about $12; 882 km across Uzbekistan $26)', 'https://en.orda.kz/ktz-seeks-to-gradually-raise-grain-transport-tariffs-after-reporting-loss-8848/'],
    ['S10', 'Business Recorder: выручка и расходы Pakistan Railways за 2024–25 финансовый год; объём грузов 8,2 млн т — по сообщению APP', 'Business Recorder: Pakistan Railways revenue and expenses FY2024–25; 8.2 Mt freight as reported by APP', 'https://www.brecorder.com/news/amp/40372312'],
    ['S11', 'Правительство РК, Orda.kz, Fergana: Тургунди — Герат, 120 км, 2026–2027, до $500 млн; протокол КЗ — АФ от 24.04.2025', 'Kazakhstan government, Orda.kz, Fergana: Torghundi — Herat, 120 km, 2026–2027, up to $500m; KZ–AF protocol of 24.04.2025', 'https://primeminister.kz/en/news/kazakhstan-and-afghanistan-agree-on-turkundi-herat-railway-construction-29970'],
    ['S13', 'Dawn: ставки погрузки KGTL, Карачи (Rs 480 за тонну)', 'Dawn: KGTL handling charges, Karachi (Rs 480 per tonne)', 'https://www.dawn.com/news/1816884'],
    ['S14', 'Допущения модели навигатора (перечислены в приложении Б)', 'Navigator model assumptions (listed in Annex B)'],
    ['S15', 'Внутренняя информация: оценка правительства РК, 2026', 'Internal information: Kazakh government estimate, 2026']
  ];
  var libs = null;
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('load ' + src)); }; document.head.appendChild(s); }); }
  function need() { if (!libs) libs = load('./vendor/pdfmake.min.js').then(function () { return load('./vendor/vfs_fonts.js'); }); return libs; }

  function build(o) {
    var ru = o.lang === 'ru', out = K.run(o.p), p = out.p, id = out.routes[o.route] ? o.route : 'tk', X = out.routes[id];
    var t = function (a, b) { return ru ? a : b; };
    var nf = function (v, d) { var x = Number(v).toFixed(d || 0), a = x.split('.'); a[0] = a[0].replace(/\B(?=(\d{3})+(?!\d))/g, ru ? ' ' : ','); return a.join(ru ? ',' : '.').replace('-', '−'); };
    var pc = function (v, d) { return nf(v, d === undefined ? 1 : d) + (ru ? ' %' : '%'); };
    var bn = function (v) { return ru ? nf(v, 2) + ' млрд $' : '$' + nf(v, 2) + 'bn'; };
    var mn = function (v) { return ru ? nf(v, 0) + ' млн $' : '$' + nf(v, 0) + 'M'; };
    var us = function (v, d) { return ru ? nf(v, d || 0) + ' $' : '$' + nf(v, d || 0); };
    var mt = function (v) { return nf(v, 1) + t(' млн т', ' Mt'); };
    var irr = function (q) { return q.none ? t('без вложений', 'no investment') : q.never ? t('не окупается', 'no payback') : pc(q.v * 100); };
    var RN = { tk: t('Туркменистан — Карачи', 'Turkmenistan — Karachi'), uk: t('Узбекистан — Карачи', 'Uzbekistan — Karachi'), tg: t('Туркменистан — Гвадар', 'Turkmenistan — Gwadar'), ug: t('Узбекистан — Гвадар', 'Uzbekistan — Gwadar') };
    var VW = { ok: t('Одобрить', 'Approve'), mid: t('Доработать', 'Rework'), no: t('Отклонить', 'Reject') };
    var CGN = ru ? ['зерно', 'контейнеры', 'нефтепродукты', 'удобрения', 'цемент', 'хлопок', 'руда', 'техника', 'сера', 'мука', 'сахар', 'растительное масло', 'химия', 'уголь', 'металлы', 'лес'] : ['grain', 'containers', 'oil products', 'fertiliser', 'cement', 'cotton', 'ore', 'machinery', 'sulphur', 'flour', 'sugar', 'vegetable oil', 'chemicals', 'coal', 'metals', 'timber'];
    var PN = { kz: t('Казахстан (КТЖ)', 'Kazakhstan (KTZ)'), mid: X.via === 't' ? t('Туркменистан', 'Turkmenistan') : t('Узбекистан', 'Uzbekistan'), af: t('Афганистан', 'Afghanistan'), pk: t('Пакистан', 'Pakistan'), term: t('Терминал перевалки', 'Transshipment terminal'), port: t('Порт', 'Port') };
    var cargo = p.cg.map(function (on, i) { return on ? CGN[i] : null; }).filter(Boolean).join(', ');
    var sc = p.flow / K.BASE.flow, now = new Date(), dd = function (n) { return (n < 10 ? '0' : '') + n; };
    var date = dd(now.getDate()) + '.' + dd(now.getMonth() + 1) + '.' + now.getFullYear() + ' ' + dd(now.getHours()) + ':' + dd(now.getMinutes());
    var RID = K.RID, A = RID.map(function (r) { return out.routes[r]; });
    var H = function (s) { return { text: s, style: 'h', headlineLevel: 1 }; }, P = function (s) { return { text: s, style: 'p' }; }, N = function (s) { return { text: s, style: 'n' }; };
    var th = function (s, al) { return { text: s, style: 'th', alignment: al || 'left' }; };
    var td = function (s, al, b) { return { text: String(s), alignment: al || 'left', bold: !!b }; };
    var lay = { hLineWidth: function (i) { return i === 0 ? 0 : 0.5; }, vLineWidth: function () { return 0; }, hLineColor: function (i) { return i === 1 ? '#0B3A82' : '#D5DCE8'; }, paddingTop: function () { return 4; }, paddingBottom: function () { return 4; }, paddingLeft: function () { return 4; }, paddingRight: function () { return 4; } };
    var tbl = function (w, rows) { return { table: { headerRows: 1, dontBreakRows: true, keepWithHeaderRows: 1, widths: w, body: rows }, layout: lay, style: 'tb', margin: [0, 2, 0, 8] }; };
    var best = function (key) { return out.rank[key][0]; };
    var place = out.rank.score.indexOf(id) + 1;

    var c = [];
    c.push({ text: t('АО «НК «Қазақстан темір жолы» · Инвестиционный навигатор', 'NC Kazakhstan Temir Zholy · Investment Navigator'), style: 'k' });
    c.push({ text: t('Трансафганский коридор: оценка четырёх направлений', 'Trans-Afghan corridor: appraisal of four routes'), style: 't' });
    c.push({ text: t('Отчёт сформирован ', 'Report generated ') + date + t('. Расчёт выполнен по параметрам запроса для всех четырёх направлений.', '. Calculated from the query parameters for all four routes.'), style: 'n' });

    c.push(H(t('1. Запрос и параметры расчёта', '1. Query and calculation parameters')));
    c.push(tbl([170, '*'], [
      [th(t('Параметр', 'Parameter')), th(t('Значение', 'Value'))],
      [td(t('Вопрос', 'Question')), td(o.question || t('Оценить Трансафганский коридор', 'Assess the Trans-Afghan corridor'))],
      [td(t('Направление в фокусе', 'Route in focus')), td(RN[id], 'left', true)],
      [td(t('Грузопоток в сутки (сегодняшняя база)', 'Freight flow per day (today’s base)')), td(nf(p.flow) + t(' т; прогноз спроса КТЖ умножен на ', ' t; KTZ demand forecast multiplied by ') + nf(sc, 2) + t(' (3 590 т = прогноз без изменений)', ' (3,590 t = forecast unchanged)'))],
      [td(t('Тариф КТЖ за тонну транзита', 'KTZ tariff per tonne of transit')), td(us(p.tariff) + t(' на 1 650 км, ставка ', ' over 1,650 km, rate ') + nf(X.kzRate, 4) + t(' $ за ткм', ' $/tkm') + (p.tariff === K.BASE.tariff ? t(' (факт 2025 года, S8)', ' (2025 actual, S8)') : t(' (изменён пользователем; факт 2025 года — 0,0259, S8)', ' (changed by the user; 2025 actual is 0.0259, S8)')))],
      [td(t('Грузы', 'Cargo')), td(cargo)],
      [td(t('Сценарий', 'Scenario')), td(out.base ? t('базовый', 'base case') : t('пользовательский: параметры отличаются от базовых', 'user scenario: parameters differ from the base case'))]
    ]));

    c.push(H(t('2. Вывод', '2. Conclusion')));
    var concl = [
      RN[id] + ': ' + VW[X.level] + ', ' + X.score + (ru ? ' %' : '%') + t('. Место ' + place + ' из 4 по оценке навигатора.', '. Ranked ' + place + ' of 4 by the navigator score.'),
      t('Доход КТЖ: ', 'KTZ revenue: ') + mn(X.kz30) + t(' в 2030 году, ', ' in 2030, ') + mn(X.kz40) + t(' к 2040 году; EBITDA 2040 — ', ' by 2040; EBITDA 2040: ') + mn(X.kzE40) + '.',
      t('Вложения в инфраструктуру: ', 'Infrastructure investment: ') + bn(X.capA) + t(' с резервом 15 % (по записке ', ' with a 15% contingency (') + bn(X.capB) + t(').', ' per the note).'),
      t('Коридор в целом: NPV ', 'Corridor as a whole: NPV ') + mn(X.npv) + t(' при ставке 8 %, IRR ', ' at 8%, IRR ') + irr(X.irr) + (X.payback ? t(', выход в плюс накопленным итогом — ', ', cumulative break-even in ') + X.payback : t(', в пределах расчётного периода не окупается', ', no break-even within the period')) + '.',
      t('Однопутная линия вывозит на юг до ', 'The single-track line carries up to ') + mt(X.cap) + t(' в год', ' a year south') + (X.full ? t('; спрос превышает её с ', '; demand exceeds it from ') + X.full + t(' года.', '.') : t('; до 2040 года спрос её не превышает.', '; demand stays below it until 2040.')),
      out.best === id ? t('По оценке навигатора это лучшее из четырёх направлений при заданных параметрах.', 'By the navigator score this is the best of the four routes at these parameters.') : t('Лучшее по оценке навигатора при заданных параметрах — ', 'The best by the navigator score at these parameters is ') + RN[out.best] + ' (' + out.routes[out.best].score + (ru ? ' %' : '%') + t('). Сравнение — в разделе 6.', '). See section 6 for the comparison.')
    ];
    c.push({ ul: concl, style: 'p' });

    c.push(H(t('3. Направление в фокусе: показатели', '3. Route in focus: indicators')));
    c.push(tbl(['*', 110, 70], [
      [th(t('Показатель', 'Indicator')), th(t('Значение', 'Value'), 'right'), th(t('Источник', 'Source'))],
      [td(t('CAPEX, дозаполненная смета с резервом 15 %', 'CAPEX, completed estimate with 15% contingency')), td(bn(X.capA), 'right', true), td('S4, S11, S14')],
      [td(t('CAPEX по внутренней записке', 'CAPEX per the internal note')), td(bn(X.capB), 'right'), td('S4')],
      [td(t('Участки без сметы в записке', 'Sections with no estimate in the note')), td(X.gaps, 'right'), td('S4')],
      [td(t('Новые линии, км', 'New lines, km')), td(nf(X.newKm), 'right'), td('S4, S11')],
      [td(t('Путь по Казахстану для транзита, км', 'Transit haul across Kazakhstan, km')), td(nf(X.km.kz), 'right'), td('S2')],
      [td(t('Груз в одном поезде, т', 'Payload per train, t')), td(nf(X.payload), 'right'), td('S1, S5, S14')],
      [td(t('Пропускная способность на юг, млн т в год', 'Southbound capacity, Mt a year')), td(nf(X.cap, 1), 'right', true), td('S5')],
      [td(t('Сквозной тариф до порта, $ за тонну', 'Through tariff to port, $ per tonne')), td(nf(X.tt), 'right', true), td('S8–S10, S13')],
      [td(t('Доход КТЖ с тонны транзита, $', 'KTZ revenue per tonne of transit, $')), td(nf(X.kzPerT, 1), 'right'), td('S8')],
      [td(t('Доход КТЖ: 2030 / 2035 / 2040, млн $', 'KTZ revenue: 2030 / 2035 / 2040, $M')), td(nf(X.kz30) + ' / ' + nf(X.kz35) + ' / ' + nf(X.kz40), 'right', true), td('S1, S2, S8')],
      [td(t('NPV КТЖ при 8 %, млн $', 'KTZ NPV at 8%, $M')), td(nf(X.kzNpv), 'right'), td('S14')],
      [td(t('NPV коридора при 8 %, млн $', 'Corridor NPV at 8%, $M')), td(nf(X.npv), 'right', true), td('S14')],
      [td(t('IRR коридора', 'Corridor IRR')), td(irr(X.irr), 'right', true), td('S14')],
      [td(t('Нужно льготных денег (VGF), млн $', 'Concessional funding needed (VGF), $M')), td(nf(X.vgf), 'right'), td('S14')]
    ]));
    if (id === 'tk' && out.base) c.push(N(t('По оценке правительства РК стройка на этом направлении стоит 3,74 млрд $; при такой смете IRR коридора — 18,4 % (расчёт базового сценария; S15, S14).', 'By the Kazakh government estimate construction on this route costs $3.74bn; with that estimate the corridor IRR is 18.4% (base-case calculation; S15, S14).')));

    c.push(H(t('4. Спрос и пропускная способность', '4. Demand and line capacity')));
    c.push(tbl([40, '*', '*', '*', '*'], [[th(t('Год', 'Year')), th(t('Спрос на юг, млн т', 'Demand south, Mt'), 'right'), th(t('Поездов в сутки нужно', 'Trains a day needed'), 'right'), th(t('Вывезем, млн т', 'Carried, Mt'), 'right'), th(t('Доля спроса', 'Share of demand'), 'right')]].concat(
      X.years.filter(function (q) { return q.y % 2 === 0 && q.y <= 2040; }).map(function (q) { return [td(q.y), td(nf(q.demand, 1), 'right'), td(nf(q.trains, 1), 'right'), td(nf(q.moved, 1), 'right'), td(pc(q.share * 100, 0), 'right')]; }))));
    c.push(N(t('Спрос — прогноз КТЖ (S1), транзит и экспорт; предел — 14 пар поездов в сутки (S5). Второго пути в исходных документах нет, поэтому в модели его нет.', 'Demand is the KTZ forecast (S1), transit and exports; the limit is 14 train pairs a day (S5). The source documents contain no second track, so the model has none.')));

    c.push(H(t('5. Участники коридора', '5. Corridor participants')));
    c.push(tbl(['*', 55, 55, 60, 50, 55, 70], [[th(t('Участник', 'Participant')), th(t('Выручка 2035', 'Revenue 2035'), 'right'), th(t('Выручка 2040', 'Revenue 2040'), 'right'), th('EBITDA 2040', 'right'), th('CAPEX', 'right'), th('NPV 8 %', 'right'), th('IRR', 'right')]].concat(
      X.parts.map(function (q) { return [td(PN[q.id]), td(nf(q.rev35), 'right'), td(nf(q.rev40), 'right'), td(nf(q.eb40), 'right'), td(nf(q.capex), 'right'), td(nf(q.npv), 'right'), td(irr(q.irr), 'right')]; }),
      [[td(t('Коридор в целом', 'Corridor as a whole'), 'left', true), td(nf(X.rev35), 'right', true), td(nf(X.rev40), 'right', true), td(nf(X.eb40), 'right', true), td(nf(X.capA * 1000), 'right', true), td(nf(X.npv), 'right', true), td(irr(X.irr), 'right', true)]])));
    c.push(N(t('млн $ в ценах 2025 года. Выручка участника = вывезенные тонны × км по стране × ставка (S1, S2, S8–S10, S13).', '$M in 2025 prices. Participant revenue = tonnes carried × km in the country × rate (S1, S2, S8–S10, S13).')));

    c.push({ text: t('6. Сравнительный анализ четырёх направлений', '6. Comparative analysis of the four routes'), style: 'h' });
    c.push(P(t('Все четыре направления посчитаны при одних и тех же параметрах запроса. Лучшее значение в строке выделено.', 'All four routes are calculated at the same query parameters. The best value in each row is in bold.')));
    var row = function (lab, fn, key, src) { var b = key ? best(key) : null; return [td(lab)].concat(RID.map(function (r) { return td(fn(out.routes[r]), 'right', r === b); })).concat([td(src || '')]); };
    c.push(tbl(['*', 62, 62, 62, 62, 52], [
      [th(t('Показатель', 'Indicator'))].concat(RID.map(function (r) { return th(RN[r].replace(' — ', ' —\n'), 'right'); })).concat([th(t('Источник', 'Source'))]),
      row(t('Оценка навигатора', 'Navigator score'), function (x) { return x.score + (ru ? ' %' : '%'); }, 'score', 'S14'),
      row(t('Вердикт', 'Verdict'), function (x) { return VW[x.level]; }, null, 'S14'),
      row(t('CAPEX с резервом, млрд $', 'CAPEX with contingency, $bn'), function (x) { return nf(x.capA, 2); }, 'capex', 'S4, S11'),
      row(t('CAPEX по записке, млрд $', 'CAPEX per the note, $bn'), function (x) { return nf(x.capB, 2); }, null, 'S4'),
      row(t('Участки без сметы', 'Sections with no estimate'), function (x) { return x.gaps; }, null, 'S4'),
      row(t('Новые линии, км', 'New lines, km'), function (x) { return nf(x.newKm); }, null, 'S4'),
      row(t('Пропускная способность, млн т', 'Capacity, Mt'), function (x) { return nf(x.cap, 1); }, 'cap', 'S5'),
      row(t('Сквозной тариф, $ за т', 'Through tariff, $/t'), function (x) { return nf(x.tt); }, 'tt', 'S8–S10'),
      row(t('Доход КТЖ 2030, млн $', 'KTZ revenue 2030, $M'), function (x) { return nf(x.kz30); }, null, 'S1, S8'),
      row(t('Доход КТЖ 2040, млн $', 'KTZ revenue 2040, $M'), function (x) { return nf(x.kz40); }, 'kz', 'S1, S8'),
      row(t('EBITDA КТЖ 2040, млн $', 'KTZ EBITDA 2040, $M'), function (x) { return nf(x.kzE40); }, null, 'S8'),
      row(t('NPV коридора, млн $', 'Corridor NPV, $M'), function (x) { return nf(x.npv); }, 'npv', 'S14'),
      row(t('IRR коридора', 'Corridor IRR'), function (x) { return irr(x.irr); }, 'irr', 'S14'),
      row(t('Выход в плюс, год', 'Break-even year'), function (x) { return x.payback || '—'; }, null, 'S14'),
      row(t('Льготные деньги (VGF), млн $', 'VGF, $M'), function (x) { return nf(x.vgf); }, null, 'S14')
    ]));
    var bc = out.routes[best('capex')], wc = out.routes[out.rank.capex[3]], bk = out.routes[best('kz')], bi = out.routes[best('irr')], bt = out.routes[best('tt')];
    var pos = A.filter(function (x) { return x.npv > 0; }).map(function (x) { return RN[x.id]; });
    var cmp = [
      t('Дешевле всего строить ', 'The cheapest to build is ') + RN[bc.id] + ' — ' + bn(bc.capA) + t('; самое дорогое — ', '; the most expensive is ') + RN[wc.id] + ', ' + bn(wc.capA) + t(' (дороже на ', ' (') + bn(wc.capA - bc.capA) + t(').', ' more).'),
      t('Больше всего КТЖ зарабатывает на направлении ', 'KTZ earns the most on ') + RN[bk.id] + ' — ' + mn(bk.kz40) + t(' к 2040 году. На направлениях через Узбекистан путь транзита по Казахстану длиннее: 1 835 км против 1 650 км (S2).', ' by 2040. Via Uzbekistan the transit haul across Kazakhstan is longer: 1,835 km against 1,650 km (S2).'),
      t('Лучшая доходность коридора — ', 'The best corridor return is on ') + RN[bi.id] + ': IRR ' + irr(bi.irr) + ', NPV ' + mn(bi.npv) + '. ' + (pos.length ? t('NPV при ставке 8 % положителен: ', 'NPV at 8% is positive for: ') + pos.join(', ') + '.' : t('При ставке 8 % ни одно направление не даёт положительного NPV без льготного финансирования.', 'At 8% none of the routes has a positive NPV without concessional funding.')),
      t('Самый низкий сквозной тариф — ', 'The lowest through tariff is on ') + RN[bt.id] + ', ' + us(bt.tt) + t(' за тонну.', ' per tonne.'),
      t('Направления на Гвадар пропускают больше груза в поезде (предел массы 6 200 т против 4 500 т), но требуют новой дороги в Пакистане (S4, S5).', 'The Gwadar routes carry more per train (6,200 t gross limit against 4,500 t) but need a new line in Pakistan (S4, S5).'),
      t('Полнота сметы: ', 'Estimate completeness: ') + A.map(function (x) { return RN[x.id] + ' — ' + (x.gaps ? x.gaps + t(' уч. без сметы', ' sections missing') : t('полная', 'complete')); }).join('; ') + ' (S4).',
      t('Порядок по оценке навигатора: ', 'Order by navigator score: ') + out.rank.score.map(function (r, i) { return (i + 1) + ') ' + RN[r] + ' — ' + out.routes[r].score + (ru ? ' %' : '%'); }).join('; ') + '.',
      best('irr') !== out.best ? t('Оценка навигатора и доходность расходятся: по оценке впереди ', 'The score and the return disagree: the score favours ') + RN[out.best] + t(' (полная смета), по IRR — ', ' (complete estimate), IRR favours ') + RN[best('irr')] + t('. Выбор зависит от того, что важнее: полнота данных или финансовый результат.', '. The choice depends on what matters more: data completeness or the financial result.') : t('Оценка навигатора и доходность указывают на одно направление: ', 'The score and the return point to the same route: ') + RN[out.best] + '.'
    ];
    c.push({ ul: cmp, style: 'p' });
    c.push({ unbreakable: true, stack: [{ text: t('Из чего складывается оценка', 'What the score is made of'), style: 'h2' }, tbl(['*', 62, 62, 62, 62], [
      [th(t('Составляющая (максимум)', 'Component (maximum)'))].concat(RID.map(function (r) { return th(RN[r].replace(' — ', ' —\n'), 'right'); })),
      [td(t('Перевозка обеспечена поездами и локомотивами (30)', 'Traffic covered by trains and locomotives (30)'))].concat(A.map(function (x) { return td(nf(x.scoreParts[0], 1), 'right'); })),
      [td(t('Груз против ориентира FAGAS 17 000 т в сутки (20)', 'Cargo against the FAGAS benchmark of 17,000 t a day (20)'))].concat(A.map(function (x) { return td(nf(x.scoreParts[1], 1), 'right'); })),
      [td(t('Полнота сметы (15)', 'Estimate completeness (15)'))].concat(A.map(function (x) { return td(nf(x.scoreParts[2], 1), 'right'); })),
      [td(t('Без перегрузки на стыке колей (15)', 'No transshipment at gauge breaks (15)'))].concat(A.map(function (x) { return td(nf(x.scoreParts[3], 1), 'right'); })),
      [td(t('Вложения против самого дешёвого направления (20)', 'Investment against the cheapest route (20)'))].concat(A.map(function (x) { return td(nf(x.scoreParts[4], 1), 'right'); })),
      [td(t('Итого', 'Total'), 'left', true)].concat(A.map(function (x) { return td(x.score, 'right', true); }))
    ])] });
    c.push(N(t('Веса оценки заданы вручную (S14). От 75 — «Одобрить», от 50 — «Доработать», ниже — «Отклонить». NPV и IRR в оценку пока не входят и приведены отдельно.', 'The score weights are set manually (S14). From 75 Approve, from 50 Rework, below that Reject. NPV and IRR are not yet part of the score and are shown separately.')));

    c.push({ text: t('Приложение А. Методика: формулы', 'Annex A. Method: formulas'), style: 'h' });
    c.push(tbl([120, '*', 62], [
      [th(t('Показатель', 'Indicator')), th(t('Формула и исходные данные', 'Formula and inputs')), th(t('Источник', 'Source'))],
      [td(t('Спрос', 'Demand')), td(t('прогноз КТЖ 2030–2040 (транзит, экспорт, импорт) × грузопоток запроса / 3 590 т; нечётные годы — интерполяция; после 2040 года объём постоянный', 'KTZ forecast 2030–2040 (transit, exports, imports) × query flow / 3,590 t; odd years interpolated; flat after 2040')), td('S1, S14')],
      [td(t('Пропускная способность', 'Line capacity')), td(t('14 пар в сутки × груз в поезде × 365; груз в поезде — по нормам вагонов и выбранным грузам, предел 4 500 или 6 200 т брутто и 1 100 м', '14 pairs a day × payload × 365; payload from wagon norms and the chosen cargo, limit 4,500 or 6,200 t gross and 1,100 m')), td('S5, S1')],
      [td(t('Вывезенный объём', 'Volume carried')), td(t('min(спрос на юг, пропускная способность) + импорт', 'min(southbound demand, capacity) + imports')), td('S1, S5')],
      [td(t('Ставка КТЖ, транзит', 'KTZ transit rate')), td(t('827,2 млрд тг / 65,5 млрд ткм / 488,4 тг за $ = 0,0259 $ за ткм; × тариф запроса / 43 $', 'KZT 827.2bn / 65.5bn tkm / 488.4 KZT per $ = $0.0259 per tkm; × query tariff / $43')), td('S8')],
      [td(t('Ставка КТЖ, экспорт и импорт', 'KTZ export and import rate')), td(t('(2 463,2 − 827,2) млрд тг / (288,8 − 65,5) млрд ткм / 488,4 = 0,0150 $ за ткм; путь 1 800 км', '(2,463.2 − 827.2) KZT bn / (288.8 − 65.5) bn tkm / 488.4 = $0.0150 per tkm; haul 1,800 km')), td('S8, S14')],
      [td(t('Себестоимость КТЖ', 'KTZ cost')), td(t('(выручка 2 757,1 − EBITDA 872,5) млрд тг / 288,8 млрд ткм / 488,4 = 0,0134 $ за ткм', '(revenue 2,757.1 − EBITDA 872.5) KZT bn / 288.8 bn tkm / 488.4 = $0.0134 per tkm')), td('S8')],
      [td(t('Ставки соседних дорог', 'Neighbouring railways’ rates')), td(t('Узбекистан и Туркменистан 0,0295 $ за ткм (26 $ за 882 км); Афганистан 0,040 (допущение); Пакистан 0,014; перевалка 2,6 $ за т; порт 4 $ за т', 'Uzbekistan and Turkmenistan $0.0295 per tkm ($26 over 882 km); Afghanistan 0.040 (assumption); Pakistan 0.014; transshipment $2.6/t; port $4/t')), td('S9, S10, S5, S13, S14')],
      [td(t('Сквозной тариф', 'Through tariff')), td(nf(X.km.kz) + '×' + nf(X.kzRate, 4) + ' + ' + nf(X.km.mid) + '×0' + (ru ? ',' : '.') + '0295 + ' + nf(X.km.af) + '×0' + (ru ? ',' : '.') + '040 + ' + nf(X.km.pk) + '×0' + (ru ? ',' : '.') + '014 + 2' + (ru ? ',' : '.') + '6 + 4 = ' + us(X.tt)), td('S2, S4, S8–S10')],
      [td(t('Доход КТЖ за год', 'KTZ revenue per year')), td(t('транзит × км по Казахстану × ставка транзита + (экспорт + импорт) × 1 800 км × ставка экспорта', 'transit × km in Kazakhstan × transit rate + (exports + imports) × 1,800 km × export rate')), td('S1, S2, S8')],
      [td(t('Операционные затраты', 'Operating costs')), td(t('тонно-км × 0,0134 + 1,5 % CAPEX новых линий в год; Пакистан 97,4 % выручки; перевалка 60 %, порт 70 % выручки', 'tkm × 0.0134 + 1.5% of new-line CAPEX a year; Pakistan 97.4% of revenue; transshipment 60%, port 70% of revenue')), td('S8, S10, S14')],
      [td('CAPEX'), td(t('смета участков + участки без сметы по ставкам записки, резерв 15 %; стройка 2026–2029 (15 / 30 / 35 / 20 %); Тургунди — Герат 2026–2027', 'section estimates + missing sections at the note’s rates, 15% contingency; construction 2026–2029 (15 / 30 / 35 / 20%); Torghundi — Herat 2026–2027')), td('S4, S11, S14')],
      [td('NPV, IRR'), td(t('поток = выручка − операционные затраты − CAPEX по всем участникам; 2026–2059; ставка 8 %', 'cash flow = revenue − operating costs − CAPEX across all participants; 2026–2059; 8% rate')), td('S14')],
      [td('VGF'), td(t('отрицательный NPV собственников новых линий в Афганистане и Пакистане с обратным знаком', 'negative NPV of the owners of new lines in Afghanistan and Pakistan, sign reversed')), td('S14')]
    ]));

    c.push(H(t('Приложение Б. Допущения', 'Annex B. Assumptions')));
    c.push({ ul: [
      t('Грузопоток запроса масштабирует прогноз КТЖ пропорционально: 3 590 т в сутки соответствуют прогнозу без изменений. Связь сегодняшней базы с прогнозом — допущение навигатора.', 'The query flow scales the KTZ forecast proportionally: 3,590 t a day corresponds to the unchanged forecast. The link between today’s base and the forecast is a navigator assumption.'),
      t('Тариф запроса масштабирует обе ставки КТЖ: 43 $ за тонну соответствуют фактической транзитной ставке 2025 года на 1 650 км.', 'The query tariff scales both KTZ rates: $43 per tonne corresponds to the actual 2025 transit rate over 1,650 km.'),
      t('Выбор грузов меняет груз в поезде относительно структуры прогноза; доли грузов вне FAGAS приняты средними.', 'The cargo choice changes the payload per train relative to the forecast mix; shares of cargo outside FAGAS are taken as the average.'),
      t('Второго пути нет: в исходных документах он не описан.', 'No second track: the source documents do not describe one.'),
      t('Цены — доллары США 2025 года. Ставка дисконтирования 8 % — допущение. Подвижной состав в CAPEX не входит.', 'Prices are 2025 US dollars. The 8% discount rate is an assumption. Rolling stock is not in CAPEX.'),
      t('Не хватает данных: себестоимость КТЖ по направлениям, сквозная ставка, портовые сборы, график вложений, ставки через Иран и Каспий для сравнения.', 'Data still missing: KTZ cost by direction, the through rate, port charges, the investment schedule, rates via Iran and the Caspian for comparison.')
    ], style: 'p' });

    c.push(H(t('Приложение В. Источники', 'Annex C. Sources')));
    c.push(N(t('Открытые источники даны со ссылками. Документы для служебного пользования обозначены как «внутренняя информация» и не раскрываются.', 'Open sources are given with links. Restricted documents are marked “internal information” and are not disclosed.')));
    c.push(tbl([28, '*'], [[th(t('Код', 'Code')), th(t('Источник', 'Source'))]].concat(SRC.map(function (s) {
      return [td(s[0], 'left', true), { stack: [{ text: ru ? s[1] : s[2] }].concat(s[3] ? [{ text: s[3], link: s[3], color: '#1F5FD0', fontSize: 7.5 }] : []) }];
    }))));

    return {
      name: 'KTZ_Trans-Afghan_4routes_' + id.toUpperCase() + '_' + (ru ? 'RU' : 'EN') + '_' + now.getFullYear() + dd(now.getMonth() + 1) + dd(now.getDate()) + '.pdf',
      doc: {
        pageSize: 'A4', pageMargins: [42, 46, 42, 46], content: c,
        pageBreakBefore: function (cur, after) { return cur.headlineLevel === 1 && after.length < 3; },
        info: { title: t('Трансафганский коридор: оценка четырёх направлений', 'Trans-Afghan corridor: appraisal of four routes'), author: 'KTZ Investment Navigator' },
        footer: function (pg, n) { return { columns: [{ text: t('КТЖ · Инвестиционный навигатор · Трансафганский коридор', 'KTZ · Investment Navigator · Trans-Afghan corridor'), fontSize: 7.5, color: '#6B7A90' }, { text: pg + ' / ' + n, alignment: 'right', fontSize: 7.5, color: '#6B7A90' }], margin: [42, 16, 42, 0] }; },
        defaultStyle: { font: 'Roboto', fontSize: 9, lineHeight: 1.2, color: '#1B2433' },
        styles: {
          k: { fontSize: 8.5, color: '#0B3A82', bold: true, margin: [0, 0, 0, 4] }, t: { fontSize: 19, bold: true, color: '#0B2A5C', margin: [0, 0, 0, 4] },
          h: { fontSize: 12.5, bold: true, color: '#0B3A82', margin: [0, 12, 0, 5] }, h2: { fontSize: 10, bold: true, color: '#0B3A82', margin: [0, 6, 0, 3] },
          p: { margin: [0, 0, 0, 6] }, n: { fontSize: 7.8, color: '#5A6880', margin: [0, 0, 0, 6] }, th: { bold: true, fontSize: 8, color: '#0B3A82' }, tb: { fontSize: 8.3 }
        }
      }
    };
  }

  /* o: { p: {flow, tariff, cg, ops}, route, lang, question } */
  K.report = function (o) {
    var lang = o.lang === 'ru' ? 'ru' : 'en';
    return need().then(function () {
      var r = build({ p: o.p, route: o.route, lang: lang, question: o.question });
      return new Promise(function (ok) { window.pdfMake.createPdf(r.doc).download(r.name, function () { ok(r.name); }); });
    });
  };
  K.reportDoc = build;
})();

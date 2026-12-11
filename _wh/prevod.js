/* Převod webů z Lovable (Kučala, 27. 11. 2026): webhunter.cz
   Běží před aplikací a přesměruje její spojení na Supabase a Propelio:
   - obsah z Propelia (public-content) živě, při výpadku z kopie u webu (/_wh/obsah/<typ>.json),
   - poptávky z formulářů jdou do administrace sreality-cz.cz (poptavka.php) i dál do Propelia / databáze webu,
   - přihlášení a administrace z Lovable už neexistují (správa je v adminu sreality-cz.cz).
   Nastavení: data-poptavka, data-web na <script>. */
(function () {
  var S = document.currentScript;
  var POPTAVKA = (S && S.getAttribute('data-poptavka')) || 'https://sreality-cz.cz/poptavka.php';
  var WEB = (S && S.getAttribute('data-web')) || location.hostname.replace(/^www\./, '');
  var puvodni = window.fetch.bind(window);
  var posledni = 0;

  var POPISKY = {
    full_name: 'Jméno', name: 'Jméno', email: 'E-mail', phone: 'Telefon', message: 'Zpráva', description: 'Popis',
    address: 'Adresa', city: 'Obec', property_type: 'Typ nemovitosti', propertyType: 'Typ nemovitosti',
    layout: 'Dispozice', disposition: 'Dispozice', dispozice: 'Dispozice', rooms: 'Počet pokojů', pocet_pokoju: 'Počet pokojů',
    area_m2: 'Plocha m2', floor_area: 'Plocha m2', podlahova_plocha: 'Plocha m2', land_area_m2: 'Plocha pozemku m2',
    land_area: 'Plocha pozemku m2', plocha_pozemku: 'Plocha pozemku m2', land_type: 'Typ pozemku', typ_pozemku: 'Typ pozemku',
    condition: 'Stav', property_condition: 'Stav', stav: 'Stav', floor: 'Podlaží', podlazi: 'Podlaží', celkem_podlazi: 'Podlaží celkem',
    year_built: 'Rok stavby', construction: 'Konstrukce', konstrukce: 'Konstrukce', ownership: 'Vlastnictví',
    purpose: 'Účel odhadu', bathrooms: 'Koupelny', pocet_koupelen: 'Koupelny', wc: 'WC', pocet_wc: 'WC',
    extras: 'Vybavení', k_tomu: 'Vybavení', doplnujici: 'Doplňující informace', value: 'Odhadnutá cena',
    variant: 'Varianta', title: 'Nemovitost', property_url: 'Odkaz na nemovitost', children: 'Děti',
    rooms_suffix: 'Dispozice', roomType: 'Dispozice', byt_extras: 'Vybavení', dum_extras: 'Vybavení', flatExtras: 'Vybavení',
    houseExtras: 'Vybavení', byt_floor: 'Podlaží', flatFloor: 'Podlaží', total_floors: 'Podlaží celkem', totalFloors: 'Podlaží celkem',
    size: 'Plocha m2', floorArea: 'Plocha m2', landArea: 'Plocha pozemku m2', dum_land_area: 'Plocha pozemku m2',
    houseLandArea: 'Plocha pozemku m2', landType: 'Typ pozemku', source: 'Formulář', rooms_count: 'Počet pokojů',
    source_form: 'Formulář', gdpr_consent: 'Souhlas', gdpr: 'Souhlas', consent: 'Souhlas'
  };
  var VYNECHAT = { source_site: 1, property_id: 1, id: 1, created_at: 1, status: 1, user_id: 1 };

  function text(v) {
    if (v === null || v === undefined || v === '') return '';
    if (Array.isArray(v)) return v.map(text).filter(Boolean).join(', ');
    if (typeof v === 'boolean') return v ? 'ano' : 'ne';
    if (typeof v === 'object') return Object.keys(v).map(function (k) { var t = text(v[k]); return t ? k + ': ' + t : ''; }).filter(Boolean).join('; ');
    return String(v);
  }
  function pole(obj, out, pred) {
    Object.keys(obj || {}).forEach(function (k) {
      if (VYNECHAT[k]) return;
      var v = obj[k];
      if (k === 'payload' || k === 'raw_data' || k === 'data' || (k === 'property' && v && typeof v === 'object' && !Array.isArray(v) && pred !== 'Nemovitost')) {
        pole(v, out, k === 'property' ? 'Nemovitost' : pred); return;
      }
      var t = text(v); if (!t) return;
      var p = (pred ? pred + ' – ' : '') + (POPISKY[k] || k);
      if (!out[p]) out[p] = t.slice(0, 2000);
    });
    return out;
  }
  function odesli(data, druh) {
    var o = pole(Array.isArray(data) ? data[0] : data, {});
    if (!o['Jméno'] && !o['E-mail'] && !o['Telefon']) return;
    var fd = new FormData();
    Object.keys(o).forEach(function (k) { fd.append(k, o[k]); });
    fd.append('Web', WEB);
    fd.append('Stránka', location.pathname);
    fd.append('_typ', 'Poptávka z ' + WEB + (druh ? ' (' + druh + ')' : ''));
    if (/[?&]wh_test=kontrola/.test(location.search) || sessionStorage.getItem('wh_test') === '1') fd.append('_wh_test', 'wh-kontrola-2410');
    posledni = Date.now();
    return puvodni(POPTAVKA, { method: 'POST', body: fd, mode: 'no-cors' }).catch(function () {});
  }
  function odpoved(body, status) {
    return Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body),
      { status: status || 200, headers: { 'Content-Type': 'application/json' } }));
  }
  function telo(init) {
    try { return JSON.parse(init && typeof init.body === 'string' ? init.body : '{}'); } catch (e) { return {}; }
  }
  if (/[?&]wh_test=kontrola/.test(location.search)) try { sessionStorage.setItem('wh_test', '1'); } catch (e) {}
  // návštěvnost do administrace sreality-cz.cz (navstevy.php): bez cookies a IP, návštěva = první stránka v relaci prohlížeče,
  // odkud (jen hostitel) a utm/fbclid/gclid jen u první stránky; SPA: i při změně stránky bez načtení. Roboti (webdriver) ne.
  var NAV = (S && S.getAttribute('data-navstevy')) || POPTAVKA.replace(/poptavka\.php$/, 'navstevy.php');
  var navPosl = '';
  function navstiv() {
    var t = /[?&]wh_test=kontrola/.test(location.search); try { t = t || sessionStorage.getItem('wh_test') === '1'; } catch (e) {}
    if (navigator.webdriver && !t) return;
    var c = location.pathname; if (c === navPosl) return; navPosl = c;
    var n = 0; try { if (!sessionStorage.getItem('wh_nav')) { sessionStorage.setItem('wh_nav', '1'); n = 1; } } catch (e) {}
    var r = '', p = new URLSearchParams(location.search);
    try { r = n && document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    var u = n ? (p.get('utm_source') || (p.get('fbclid') ? 'facebook' : p.get('gclid') ? 'google' : '')) : '';
    var d = JSON.stringify({ c: c, r: r, u: u.slice(0, 40), n: n, t: t ? 1 : 0 });
    try { if (navigator.sendBeacon && navigator.sendBeacon(NAV, new Blob([d], { type: 'text/plain' }))) return; } catch (e) {}
    try { puvodni(NAV, { method: 'POST', body: d, mode: 'no-cors', keepalive: true }); } catch (e) {}
  }
  ['pushState', 'replaceState'].forEach(function (f) {
    var o = history[f]; history[f] = function () { var v = o.apply(this, arguments); setTimeout(navstiv, 50); return v; };
  });
  addEventListener('popstate', function () { setTimeout(navstiv, 50); });
  if (document.readyState === 'complete') setTimeout(navstiv, 1); else addEventListener('load', function () { setTimeout(navstiv, 1); });

  // Ivo/Láďa 26. 11.: Propelio běží dál – obsah živě z Propelia (kopie u webu jen při výpadku),
  // poptávky jdou do adminu sreality-cz.cz A dál původní cestou do Propelia / databáze webu (jako na Lovable).
  // Testovací režim (?wh_test=kontrola) do Propelia ani do databáze webu nic neposílá.
  function test() { try { return /[?&]wh_test=kontrola/.test(location.search) || sessionStorage.getItem('wh_test') === '1'; } catch (e) { return false; } }
  function dal(vstup, init, nahradni) {
    if (test()) return odpoved(nahradni.body, nahradni.status);
    return puvodni(vstup, init).then(function (r) { return r.ok ? r : odpoved(nahradni.body, nahradni.status); },
      function () { return odpoved(nahradni.body, nahradni.status); });
  }
  function kopie(typ) {
    return puvodni('/_wh/obsah/' + typ.replace(/[^a-z_-]/g, '') + '.json').then(function (r) { return r.ok ? r : odpoved({ data: [] }); },
      function () { return odpoved({ data: [] }); });
  }
  window.fetch = function (vstup, init) {
    var url = typeof vstup === 'string' ? vstup : (vstup && vstup.url) || String(vstup);
    var metoda = ((init && init.method) || (vstup && vstup.method) || 'GET').toUpperCase();
    if (url.indexOf('.supabase.co') === -1) return puvodni(vstup, init);
    if (url.indexOf('/auth/v1/') !== -1) return odpoved({ error: 'disabled', error_description: 'Přihlášení je v administraci sreality-cz.cz' }, 400);
    var m = url.match(/functions\/v1\/public-content\?(.*)$/);
    if (m) {
      var typ = new URLSearchParams(m[1]).get('type') || '';
      var ac = typeof AbortController === 'function' ? new AbortController() : null;
      var t = ac ? setTimeout(function () { ac.abort(); }, 5000) : 0;
      return puvodni(vstup, Object.assign({}, init || {}, ac ? { signal: ac.signal } : {})).then(function (r) {
        clearTimeout(t);
        if (!r.ok) return kopie(typ);
        return r.clone().json().then(function (j) {
          var d = j && (j.data || j.items || j);
          return Array.isArray(d) && d.length === 0 ? kopie(typ) : r;
        }, function () { return kopie(typ); });
      }, function () { clearTimeout(t); return kopie(typ); });
    }
    m = url.match(/functions\/v1\/(forward-[a-z-]+)/);
    if (m) {
      // stejnou poptávku aplikace nejdřív ukládá do tabulky a hned ji přeposílá: do adminu jen jednou
      if (Date.now() - posledni > 8000) odesli(telo(init), m[1] === 'forward-property-inquiry' ? 'dotaz na nemovitost' : '');
      return dal(vstup, init, { body: { ok: true } });
    }
    if (/functions\/v1\/track-pageview/.test(url)) return dal(vstup, init, { body: { ok: true } });
    m = url.match(/rest\/v1\/([a-z_]+)/);
    if (m && metoda === 'POST') { odesli(telo(init), ''); return dal(vstup, init, { body: '', status: 201 }); }
    if (m) return odpoved([]);
    return dal(vstup, init, { body: {} });
  };
})();

/* GrafikRota ana sayfa: piyasa kartları, günün videoları, ekonomi gündemi ve ekonomik takvim.
   Kart verisi ticker.js'in "gr:data" / "gr:live" olaylarından; haber, takvim ve videolar sunucudaki
   portal.json ve videos.json'dan gelir. Haberlerde yalnızca başlık gösterilir, bağlantı kaynağa gider. */
(function () {
  "use strict";
  var API = "https://84-200-128-159.sslip.io/";
  var EN = document.documentElement.lang === "en", LOC = EN ? "en-US" : "tr-TR";
  var CARDS = [["endeks", "BIST 100"], ["doviz", "USD/TL"], ["doviz", "EUR/TL"], ["emtia", "GRAM ALTIN"],
               ["kripto", "BTC"], ["emtia", "BRENT"], ["endeks", "S&P 500"], ["endeks", "NASDAQ"]];
  var LINK = { "BIST 100": "BIST 100", "USD/TL": "USD/TL", "EUR/TL": "EUR/TL", "GRAM ALTIN": "Altın (ons)", "BTC": "BTC",
               "BRENT": "Brent", "S&P 500": "S&P 500", "NASDAQ": "Nasdaq 100" };
  var NAMES = EN ? { "BIST 100": "BIST 100", "USD/TL": "USD / TRY", "EUR/TL": "EUR / TRY", "GRAM ALTIN": "Gold (gram, TRY)",
                     "BTC": "Bitcoin", "BRENT": "Brent oil", "S&P 500": "S&P 500", "NASDAQ": "Nasdaq" }
                 : { "BIST 100": "BIST 100", "USD/TL": "Dolar / TL", "EUR/TL": "Euro / TL", "GRAM ALTIN": "Gram altın",
                     "BTC": "Bitcoin", "BRENT": "Brent petrol", "S&P 500": "S&P 500", "NASDAQ": "Nasdaq" };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(p, d) { return p.toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function price(it, fx) {
    var d = fx ? 4 : it.p >= 1 ? 2 : 4;
    return it.u === "$" ? "$" + num(it.p, d) : it.u ? num(it.p, d) + " " + it.u : num(it.p, d);
  }
  function pct(c) { return (c > 0 ? "+" : c < 0 ? "−" : "") + num(Math.abs(c), 2) + "%"; }
  function getJSON(name) {
    return fetch(API + name, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
  }

  /* ---- piyasa kartları ---- */
  function spark(k, up) {
    if (!k || k.length < 3) return "";
    var w = 120, h = 36, min = Math.min.apply(null, k), max = Math.max.apply(null, k), r = max - min || 1;
    var pts = k.map(function (v, i) {
      return (i * w / (k.length - 1)).toFixed(1) + "," + (h - 3 - (v - min) / r * (h - 6)).toFixed(1);
    });
    var col = up ? "var(--green)" : "var(--red)";
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<polygon points="0,' + h + " " + pts.join(" ") + " " + w + "," + h + '" fill="' + col + '" opacity=".12"/>' +
      '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + col + '" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>';
  }

  var cardData = {};
  function renderCard(key) {
    var it = cardData[key], el = document.querySelector('[data-card="' + key + '"]');
    if (!it || !el) return;
    var up = it.c >= 0;
    el.classList.remove("skel");
    el.innerHTML = '<div class="mc-top"><span class="mc-n">' + esc(NAMES[it.s] || it.n) + '</span>' +
      '<span class="mc-c ' + (it.c > 0 ? "up" : it.c < 0 ? "down" : "") + '">' + pct(it.c) + "</span></div>" +
      '<div class="mc-p">' + price(it, key.indexOf("doviz:") === 0) + "</div>" + spark(it.k, up);
  }

  function initCards() {
    var box = $("marketCards");
    if (!box) return;
    box.innerHTML = CARDS.map(function (c) {
      return '<a class="mc skel" href="' + (EN ? "/en/chart.html" : "grafik.html") + '?s=' + encodeURIComponent(LINK[c[1]]) + '" title="' + (EN ? "Open and draw the chart" : "Grafiği aç ve çiz") + '" data-card="' +
        c[0] + ":" + c[1] + '"><div class="mc-top"><span class="mc-n">' + esc(NAMES[c[1]]) + "</span></div></a>";
    }).join("");
    window.addEventListener("gr:data", function (e) {
      var d = e.detail;
      CARDS.forEach(function (c) {
        var key = c[0] + ":" + c[1];
        (d[c[0]] || []).forEach(function (it) {
          if (it.s !== c[1]) return;
          var old = cardData[key];
          if (old && old.live) { it.p = old.p; it.c = old.c; it.live = true; }  // canlı fiyatı geri alma
          cardData[key] = it;
          renderCard(key);
        });
      });
      if (d.t) {
        var t = new Date(d.t);
        $("cardsTime").textContent = (EN ? "Updated " : "Son güncelleme ") + t.toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" });
      }
    });
    window.addEventListener("gr:live", function (e) {
      var m = e.detail;
      Object.keys(cardData).forEach(function (key) {
        var it = cardData[key];
        if (it.b !== m.b) return;
        it.p = m.p; it.c = m.c; it.live = true;
        if (it.k && it.k.length) it.k[it.k.length - 1] = m.p;
        renderCard(key);
      });
    });
  }

  /* ---- videolar ---- */
  var KIND = EN ? { kripto: "Crypto", bist: "BIST", abd: "US stocks", haftalik: "Weekly" }
               : { kripto: "Kripto", bist: "BIST", abd: "ABD", haftalik: "Haftalık" };
  function initVideos() {
    var box = $("videoGrid");
    if (!box) return;
    getJSON("videos.json").then(function (vids) {
      vids = (vids || []).slice(0, 4);
      if (!vids.length) return;
      box.innerHTML = vids.map(function (v) {
        var id = encodeURIComponent(v.id), d = new Date(v.d);
        return '<figure class="vid"><button class="vid-play" data-id="' + id + '" aria-label="' + (EN ? "Play video: " : "Videoyu oynat: ") + esc(v.t) + '">' +
          '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">' +
          '<span class="vid-btn" aria-hidden="true"></span></button>' +
          '<figcaption><span class="vid-k">' + esc(KIND[v.k] || "Video") + " · " +
          d.toLocaleDateString(LOC, { day: "numeric", month: "long" }) + "</span>" + esc(v.t) + "</figcaption></figure>";
      }).join("");
      box.closest("section").hidden = false;
    }).catch(function () {});
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".vid-play");
      if (!b) return;
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + b.getAttribute("data-id") + "?autoplay=1&rel=0&playsinline=1";
      f.title = "GrafikRota video";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      b.replaceWith(f);
    });
  }

  /* ---- gündem + takvim ---- */
  function sameDay(a, b) { return a.toDateString() === b.toDateString(); }
  function hm(d) { return d.toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" }); }

  function when(n, now) {
    var d = new Date(n.d);
    return sameDay(d, now) ? hm(d) : d.toLocaleDateString(LOC, { day: "numeric", month: "short" }) + " " + hm(d);
  }
  function img(n, cls) {
    return n.i ? '<img class="' + cls + '" src="' + esc(n.i) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : "";
  }

  var SL = 8; // manşet şeridindeki haber sayısı
  function renderNews(list) {
    var box = $("newsList");
    if (!box || !list.length) return;
    var now = new Date(), slider = $("newsSlider");
    var top = slider ? list.filter(function (n) { return n.i; }).slice(0, SL) : [];
    if (top.length >= 3) {
      slider.innerHTML = top.map(function (n) {
        return '<a class="sl-card" href="' + esc(n.l) + '" target="_blank" rel="noopener nofollow">' +
          '<span class="sl-img">' + img(n, "") + "</span>" +
          '<span class="sl-t">' + esc(n.t) + "</span>" +
          '<span class="nw-m">' + esc(n.s) + " · " + when(n, now) + "</span></a>";
      }).join("");
      $("manset").hidden = false;
    } else top = [];
    var rest = list.filter(function (n) { return top.indexOf(n) < 0; });
    box.innerHTML = rest.slice(0, 10).map(function (n) {
      return '<li class="' + (n.i ? "has-img" : "") + '"><a href="' + esc(n.l) + '" target="_blank" rel="noopener nofollow">' +
        img(n, "nw-img") + '<span class="nw-tx">' + esc(n.t) +
        '<span class="nw-m">' + esc(n.s) + " · " + when(n, now) + "</span></span></a></li>";
    }).join("");
  }

  /* manşet şeridi: oklar, sürükleme (dokunmatikte kendiliğinden), 6 sn'de bir otomatik ilerleme */
  function initSlider() {
    var s = $("newsSlider");
    if (!s) return;
    function stepW() { var c = s.querySelector(".sl-card"); return c ? c.getBoundingClientRect().width + 16 : 300; }
    function go(dir) {
      var max = s.scrollWidth - s.clientWidth - 2;
      if (dir > 0 && s.scrollLeft >= max) s.scrollTo({ left: 0, behavior: "smooth" });
      else s.scrollBy({ left: dir * stepW(), behavior: "smooth" });
    }
    $("slPrev").addEventListener("click", function () { go(-1); });
    $("slNext").addEventListener("click", function () { go(1); });
    var hold = false;
    s.addEventListener("mouseenter", function () { hold = true; });
    s.addEventListener("mouseleave", function () { hold = false; });
    s.addEventListener("touchstart", function () { hold = true; }, { passive: true });
    s.addEventListener("focusin", function () { hold = true; });
    // fareyle tutup sürükleme
    var dr = null, moved = false;
    s.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dr = { x: e.clientX, l: s.scrollLeft }; moved = false;
    });
    window.addEventListener("pointermove", function (e) {
      if (!dr) return;
      var dx = e.clientX - dr.x;
      if (Math.abs(dx) > 5) { moved = true; s.classList.add("drag"); }
      if (moved) s.scrollLeft = dr.l - dx;
    });
    window.addEventListener("pointerup", function () {
      if (!dr) return;
      dr = null; s.classList.remove("drag");
      setTimeout(function () { moved = false; }, 50);
    });
    s.addEventListener("click", function (e) { if (moved) e.preventDefault(); }, true);
    s.addEventListener("dragstart", function (e) { e.preventDefault(); });
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) setInterval(function () { if (!hold && !document.hidden && !$("manset").hidden) go(1); }, 6000);
  }

  function renderCal(list) {
    var box = $("calList");
    if (!box || !list.length) return;
    var now = new Date(), html = "", day = "";
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    list.forEach(function (c) {
      var d = new Date(c.d);
      if (d < today) return;                       // geçmiş günleri gösterme
      var key = d.toDateString();
      if (key !== day) {
        day = key;
        html += '<li class="cal-day">' + (sameDay(d, now) ? (EN ? "Today · " : "Bugün · ") : "") +
          d.toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long" }) + "</li>";
      }
      var meta = [];
      if (c.fc) meta.push((EN ? "Forecast " : "Beklenti ") + esc(c.fc));
      if (c.pr) meta.push((EN ? "Previous " : "Önceki ") + esc(c.pr));
      html += '<li class="cal-row' + (d < now ? " past" : "") + '"><span class="cal-t">' + hm(d) + "</span>" +
        '<span class="cal-e"><span class="cal-f" aria-hidden="true">' + esc(c.f) + "</span> " + esc(EN ? c.e_en || c.e : c.e) +
        '<span class="cal-m">' + esc(EN ? c.c_en || c.c : c.c) + (meta.length ? " · " + meta.join(" · ") : "") + "</span></span>" +
        '<span class="cal-i i' + c.i + '" title="' + (EN ? (c.i === 3 ? "High" : "Medium") + " impact" : (c.i === 3 ? "Yüksek" : "Orta") + " önem") + '"><i></i><i></i><i></i></span></li>';
    });
    if (html) box.innerHTML = html;
  }

  /* ---- Resmî Gazete (yalnızca Türkçe ana sayfa) ---- */
  function renderRG(rg) {
    var box = $("rgBox"), list = $("rgList");
    if (!box || !rg || !rg.gunler || !rg.gunler.length) return;
    var now = new Date(), html = "", n = 0;
    rg.gunler.forEach(function (g) {
      if (!g.m.length || n >= 8) return;
      var d = new Date(g.d + "T00:00:00");
      html += '<li class="rg-day">' + (sameDay(d, now) ? "Bugün · " : "") +
        d.toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long" }) + "</li>";
      g.m.slice(0, 8 - n).forEach(function (m) {
        n++;
        html += '<li><a href="' + esc(m.u) + '" target="_blank" rel="noopener">' + esc(m.t) + "</a>" +
          (m.b ? '<span class="nw-m">' + esc(m.b) + "</span>" : "") + "</li>";
      });
    });
    var today = rg.gunler[0];
    if (!html) html = '<li class="nw-empty">Son 7 günde piyasaları ilgilendiren yeni bir düzenleme yok.</li>';
    else if (today && today.d === rg.gunler[0].d && !today.m.length && sameDay(new Date(today.d + "T00:00:00"), now))
      html = '<li class="rg-note">Bugünkü sayıda (' + today.sayi + ' madde) piyasaları ilgilendiren düzenleme yok.</li>' + html;
    list.innerHTML = html;
    if (today) $("rgToday").href = today.url;
    box.hidden = false;
  }

  function initPortal() {
    if (!$("newsList") && !$("calList")) return;
    initSlider();
    var load = function () {
      getJSON("portal.json").then(function (p) {
        renderNews((EN ? p.news_en : p.news) || []);
        renderCal(p.cal || []);
      }).catch(function () {});
    };
    load();
    setInterval(load, 300000);
    if ($("rgBox")) getJSON("resmi_gazete.json").then(renderRG).catch(function () {});
  }

  initCards();
  initVideos();
  initPortal();
})();

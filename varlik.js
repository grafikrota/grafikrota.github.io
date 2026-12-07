/* GrafikRota varlık sayfaları (piyasa/<slug>.html) ve varlık listesi (piyasa/).
   Teknik görünüm: sunucudaki analiz/<slug>.json (30 dakikada bir). Canlı fiyat: ticker.js'in
   "gr:data" / "gr:live" olayları. Yorumlar: Telegram tartışma aracı — kanalın ilgili son gönderisinin
   yorumları (posts.json); yorum yapmak için Telegram ile giriş yapılır. */
(function () {
  "use strict";
  var API = "https://84-200-128-159.sslip.io/";
  var B = document.body.dataset;
  var EN = document.documentElement.lang === "en", LOC = EN ? "en-US" : "tr-TR";
  function T(tr, en) { return EN ? en : tr; }
  function fix(str) {   // sunucudaki Türkçe biçimli sayıları ("1.234,56") İngilizce biçime çevir
    if (!EN || !str) return str;
    return String(str).replace(/\d{1,3}(?:\.\d{3})*(?:,\d+)?/g, function (m) {
      return m.replace(/\./g, "\u0001").replace(",", ".").replace(/\u0001/g, ",");
    });
  }
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function getJSON(p) {
    return fetch(API + p, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
  }
  function num(p, d) { return p.toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function pct(c) { return (c > 0 ? "+" : c < 0 ? "−" : "") + num(Math.abs(c), 2) + "%"; }
  function cls(c) { return c > 0 ? "up" : c < 0 ? "down" : ""; }

  /* ---- varlık listesi ---- */
  if (B.hub) {
    getJSON("analiz/_ozet.json").then(function (o) {
      Array.prototype.forEach.call(document.querySelectorAll(".hub-i"), function (a) {
        var x = o[a.getAttribute("data-slug")];
        if (!x) return;
        a.querySelector(".hub-p").textContent = fix(x.p);
        var c = a.querySelector(".hub-c");
        c.textContent = fix(x.ct);
        c.className = "hub-c " + cls(x.c);
      });
    }).catch(function () {});
    return;
  }

  var slug = B.slug;
  if (!slug) return;
  var live = false, usdtry = null;
  function tl(usd) {   // kripto ve ABD sayfalarında TL karşılığı
    return usdtry && usd ? " · ≈ " + num(usd * usdtry, usd * usdtry >= 100 ? 0 : 2) + (EN ? " TRY" : " ₺") : "";
  }

  function setPrice(text, c, when) {
    $("vpPrice").textContent = text;
    var ch = $("vpChange");
    ch.textContent = c == null ? "" : pct(c);
    ch.className = "vp-c " + cls(c);
    if (when) $("vpTime").textContent = when;
  }

  /* görünüm göstergesi: göstergelerin nötr özeti (al/sat dili bilerek yok) */
  function gauge(g, name) {
    var old = $("vpGauge");
    if (!g) { if (old) old.remove(); return; }
    var L = EN ? ["Strongly negative", "Negative", "Neutral", "Positive", "Strongly positive"]
               : ["Güçlü negatif", "Negatif", "Nötr", "Pozitif", "Güçlü pozitif"];
    var C = ["#E5566B", "#E08A6B", "#8C9AB8", "#7FCB9F", "#2FD08A"];
    function pt(deg, r) { var a = deg * Math.PI / 180; return (100 + r * Math.cos(a)).toFixed(1) + " " + (100 - r * Math.sin(a)).toFixed(1); }
    var arcs = "";
    for (var i = 0; i < 5; i++) {
      var a0 = 180 - i * 36 - 1, a1 = 180 - (i + 1) * 36 + 1;
      arcs += '<path d="M' + pt(a0, 80) + " A80 80 0 0 1 " + pt(a1, 80) + '" stroke="' + C[i] +
        '" stroke-width="16" fill="none" opacity="' + (i === g.seviye + 2 ? 1 : 0.35) + '"/>';
    }
    var ang = 180 - (Math.max(-5, Math.min(5, g.skor)) + 5) / 10 * 180;
    var yon = function (v) { return v > 0 ? T("pozitif", "positive") : v < 0 ? T("negatif", "negative") : T("nötr", "neutral"); };
    var cl = function (v) { return v > 0 ? "up" : v < 0 ? "down" : ""; };
    var P = g.parca, parts = [
      [T("EMA dizilimi", "EMA alignment"), P.ema], ["RSI " + g.rsi, P.rsi], ["MACD", P.macd], ["Bollinger", P.bb]];
    var box = old || document.createElement("div");
    box.id = "vpGauge";
    box.className = "vp-gauge";
    box.innerHTML = '<p class="vg-t">' + esc(T("Teknik göstergelere göre " + name + " görünümü", "Technical indicator summary for " + name)) +
      ' <span>' + T("Günlük", "Daily") + '</span></p>' +
      '<svg viewBox="0 0 200 118" role="img" aria-label="' + esc(L[g.seviye + 2]) + '">' + arcs +
      '<line x1="100" y1="100" x2="' + pt(ang, 66).replace(" ", '" y2="') + '" stroke="#F2F4F8" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="100" cy="100" r="6" fill="#F2F4F8"/></svg>' +
      '<p class="vg-l" style="color:' + C[g.seviye + 2] + '">' + esc(L[g.seviye + 2]) + '</p>' +
      '<ul class="vg-p">' + parts.map(function (x) {
        return '<li>' + esc(x[0]) + ': <b class="' + cl(x[1]) + '">' + yon(x[1]) + "</b></li>";
      }).join("") + "</ul>" +
      '<p class="fine">' + T("Göstergelerin otomatik özetidir, yatırım tavsiyesi değildir.",
        "An automatic summary of the indicators, not investment advice.") + "</p>";
    if (!old) $("vpList").parentNode.insertBefore(box, $("vpList"));
  }

  /* teknik görünüm */
  getJSON("analiz/" + encodeURIComponent(slug) + ".json").then(function (a) {
    var en = (EN && a.en) || {};
    if (!live) setPrice(fix(a.price_text), a.change, T("Günlük kapanışa göre", "Based on the daily close"));
    var rows = [
      ["Trend", en.trend || a.trend], ["RSI (14)", en.rsi || a.rsi], ["MACD", en.macd || a.macd], ["Bollinger", en.bb || a.bb],
      ["EMA 20 / 50 / 200", fix([a.ema["20"], a.ema["50"], a.ema["200"]].join(" · "))],
      [T("Destek", "Support"), fix((a.supports || []).join(" · ")) || "—"],
      [T("Direnç", "Resistance"), fix((a.resistances || []).join(" · ")) || "—"]
    ];
    gauge(a.gorunum, a.display || "");
    $("vpList").innerHTML = rows.map(function (r) {
      return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>";
    }).join("");
    var t = new Date(a.t);
    var src = en.source || a.source, note = EN ? en.note : a.note;
    $("vpNote").textContent = T("Günlük mumlardan otomatik hesaplanır · Son güncelleme ", "Calculated automatically from daily candles · Updated ") +
      t.toLocaleString(LOC, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) +
      T(" · Kaynak: ", " · Source: ") + src + (note ? " · " + note : "");
    $("vpCmd").textContent = "/analiz " + a.cmd;
  }).catch(function () {
    if ($("vpList").textContent.indexOf("Yükleniyor") < 0 && $("vpList").textContent.indexOf("Loading") < 0) return;  // sayfada hazır yazılı veri varsa onu bırak
    $("vpList").innerHTML = T("<div><dt>Durum</dt><dd>Veri şu an alınamadı, biraz sonra tekrar dene.</dd></div>",
      "<div><dt>Status</dt><dd>Data is unavailable right now, please try again shortly.</dd></div>");
  });

  /* canlı fiyat (şerit verisi) */
  window.addEventListener("gr:data", function (ev) {
    (ev.detail.doviz || []).forEach(function (it) { if (it.s === "USD/TL") usdtry = it.p; });
    if (!B.tk) return;
    var g = B.tk.split(":")[0], s = B.tk.slice(g.length + 1);
    (ev.detail[g] || []).forEach(function (it) {
      if (it.s !== s || (live && B.b)) return;
      var d = g === "doviz" ? 4 : it.p >= 1 ? 2 : 4;
      var txt = it.u === "$" ? "$" + num(it.p, d) : it.u ? num(it.p, d) + " " + it.u : num(it.p, d);
      live = true;
      setPrice(txt, it.c, g === "kripto" ? T("Canlı · 24 saatlik değişim", "Live · 24h change") + tl(it.p)
        : g === "abd" ? T("Anlık · günlük değişim", "Latest · daily change") + tl(it.p)
        : g === "bist" || g === "endeks" && s === "BIST 100" ? T("15 dk gecikmeli · günlük değişim", "15 min delayed · daily change")
        : T("Anlık · günlük değişim", "Latest · daily change"));
    });
  });
  window.addEventListener("gr:live", function (ev) {
    if (!B.b || ev.detail.b !== B.b) return;
    var p = ev.detail.p;
    live = true;
    setPrice("$" + num(p, p >= 1 ? 2 : 4), ev.detail.c, T("Canlı · 24 saatlik değişim", "Live · 24h change") + tl(p));
  });

  /* yorumlar: Telegram tartışma aracı */
  getJSON("posts.json").then(function (posts) {
    var post = posts[B.yorum] || posts.son;
    var box = $("vpComments");
    if (!post || !/^[\w]+\/\d+$/.test(post)) { box.innerHTML = ""; return; }
    box.innerHTML = "";
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://telegram.org/js/telegram-widget.js?22";
    s.setAttribute("data-telegram-discussion", post);
    s.setAttribute("data-comments-limit", "10");
    s.setAttribute("data-colorful", "1");
    s.setAttribute("data-dark", "1");
    s.setAttribute("data-color", "E8B04A");
    box.appendChild(s);
  }).catch(function () { $("vpComments").innerHTML = ""; });
})();

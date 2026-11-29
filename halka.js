/* GrafikRota halka arz ve rehber sayfaları: son SPK bülteni durumu, ABD IPO takvimi (varsa),
   "kaç lot düşer" hesaplayıcısı ve Telegram yorum kutusu. */
(function () {
  "use strict";
  var API = "https://84-200-128-159.sslip.io/";
  var B = document.body.dataset;
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function getJSON(p) {
    return fetch(API + p, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
  }
  function num(x, d) { return x.toLocaleString("tr-TR", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function parse(v) {   // "40.000.000" / "25,50" → sayı
    v = String(v || "").trim().replace(/\s/g, "");
    if (!v) return NaN;
    if (v.indexOf(",") >= 0) v = v.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, "");
    return parseFloat(v);
  }

  /* son bülten durumu + ABD IPO takvimi */
  if (B.hahub) {
    getJSON("halka_arz.json").then(function (d) {
      var sb = d.son_bulten;
      if (sb && $("haStatus")) {
        var t = new Date(d.t);
        $("haStatus").innerHTML = 'Son kontrol edilen SPK bülteni: <strong><a href="' + esc(sb.url) + '" rel="noopener" target="_blank">' +
          esc(sb.no) + "</a></strong> (" + esc(sb.tarih ? sb.tarih.split("-").reverse().join(".") : "") + ") · Kontrol: " +
          t.toLocaleString("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
      }
    }).catch(function () {});
    getJSON("ipo_abd.json").then(function (d) {
      var list = (d && d.ipo) || [];
      if (!list.length) return;
      $("haAbdT").innerHTML = "<thead><tr><th>Tarih</th><th>Şirket</th><th>Kod</th><th>Borsa</th><th>Durum</th><th class=\"n\">Fiyat</th><th class=\"n\">Pay adedi</th><th class=\"n\">Büyüklük</th></tr></thead><tbody>" +
        list.map(function (x) {
          var d = x.date ? x.date.split("-").reverse().join(".") : "—";
          var v = x.value ? "$" + num(x.value / 1e6, 1) + " mn" : "—";
          return "<tr><td>" + esc(d) + "</td><td>" + esc(x.name) + "</td><td><strong>" + esc(x.symbol || "—") + "</strong></td><td>" +
            esc(x.exchange || "") + "</td><td>" + esc(x.status || "") + "</td><td class=\"n\">" + esc(x.price ? "$" + x.price : "—") +
            "</td><td class=\"n\">" + esc(x.shares ? num(x.shares, 0) : "—") + "</td><td class=\"n\">" + esc(v) + "</td></tr>";
        }).join("") + "</tbody>";
      $("haAbd").hidden = false;
    }).catch(function () {});
  }

  /* tek halka arz sayfası: son fiyat ve getiriyi tazele */
  if (B.ha && $("haSon")) {
    getJSON("halka_arz.json").then(function (d) {
      (d.tr || []).forEach(function (r) {
        if (r.slug !== B.ha || r.son_fiyat == null) return;
        $("haSon").textContent = num(r.son_fiyat, 2) + " TL";
        if (r.getiri != null) {
          var g = $("haGet");
          g.textContent = "(" + (r.getiri > 0 ? "+" : r.getiri < 0 ? "−" : "") + num(Math.abs(r.getiri), 1) + "% halka arzdan bu yana)";
          g.className = r.getiri > 0 ? "up" : r.getiri < 0 ? "down" : "";
        }
      });
    }).catch(function () {});
  }

  /* kaç lot düşer hesaplayıcısı */
  var calc = $("lotCalc");
  if (calc) {
    var run = function () {
      var v = {};
      Array.prototype.forEach.call(calc.querySelectorAll("input"), function (i) { v[i.getAttribute("data-k")] = parse(i.value); });
      var out = [];
      if (v.lot > 0 && v.oran > 0) {
        var bir = v.lot * v.oran / 100;
        out.push("Bireysel yatırımcılara ayrılan: <strong>" + num(Math.floor(bir), 0) + " lot</strong>");
        if (v.kisi > 0) {
          var k = Math.floor(bir / v.kisi);
          out.push("Eşit dağıtımda kişi başı yaklaşık: <strong>" + num(k, 0) + " lot</strong>" +
            (v.fiyat > 0 ? " (≈ " + num(k * v.fiyat, 2) + " TL)" : ""));
        }
        if (v.talep > 0 && v.benim > 0) {
          var o = Math.min(1, bir / v.talep);
          out.push("Oransal dağıtımda karşılanma oranı: <strong>%" + num(o * 100, 1) + "</strong> → sana yaklaşık <strong>" +
            num(Math.floor(v.benim * o), 0) + " lot</strong>");
        }
      }
      $("lotOut").innerHTML = out.length ? out.join("<br>") : "Değerleri girince sonuç burada görünür.";
    };
    calc.addEventListener("input", run);
  }

  /* Telegram yorum kutusu */
  var box = $("vpComments");
  if (box) {
    getJSON("posts.json").then(function (posts) {
      var post = posts[B.yorum] || posts.son;
      if (!post || !/^[\w]+\/\d+$/.test(post)) return;
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://telegram.org/js/telegram-widget.js?22";
      s.setAttribute("data-telegram-discussion", post);
      s.setAttribute("data-comments-limit", "10");
      s.setAttribute("data-colorful", "1");
      s.setAttribute("data-dark", "1");
      s.setAttribute("data-color", "E8B04A");
      box.appendChild(s);
    }).catch(function () {});
  }
})();

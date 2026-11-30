/* GrafikRota kayan fiyat şeridi.
   Döviz, emtia, BIST 30 ve ABD: sunucudaki ticker.json (dakikada bir; BIST 15 dk gecikmeli).
   Kripto: aynı dosyadan gelir, ayrıca Binance WebSocket ile tarayıcıda canlı güncellenir.
   Veriyi "gr:data" / "gr:live" olaylarıyla portal.js'e (piyasa kartları) da iletir. */
(function () {
  "use strict";
  var SRC = "https://84-200-128-159.sslip.io/ticker.json";
  var EN = document.documentElement.lang === "en", LOC = EN ? "en-US" : "tr-TR";
  var GROUPS = EN ? [["endeks", "Indices"], ["doviz", "FX"], ["emtia", "Commodities"], ["kripto", "Crypto"], ["bist", "BIST 30"], ["abd", "US"]]
                  : [["endeks", "Endeks"], ["doviz", "Döviz"], ["emtia", "Emtia"], ["kripto", "Kripto"], ["bist", "BIST 30"], ["abd", "ABD"]];
  var SPEED = 70; // piksel / saniye
  var track = document.getElementById("tickerTrack");
  if (!track) return;
  var keys = "";          // gösterilen sembol listesi; değişince şerit yeniden kurulur
  var ws = null, wsKeys = "";

  function fmt(p, unit, fx) {
    var d = fx ? 4 : p >= 1 ? 2 : p >= 0.01 ? 4 : 6;
    var s = p.toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d });
    return unit === "$" ? "$" + s : unit ? s + " " + unit : s;
  }

  function pct(c) {
    return (c > 0 ? "▲ " : c < 0 ? "▼ " : "• ") + Math.abs(c).toLocaleString(LOC, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "%";
  }

  function setItem(el, p, c, unit) {
    var old = parseFloat(el.getAttribute("data-p"));
    el.setAttribute("data-p", p);
    el.querySelector(".tp").textContent = fmt(p, unit, el.getAttribute("data-k").indexOf("doviz:") === 0);
    var ch = el.querySelector(".tc");
    ch.textContent = pct(c);
    ch.className = "tc " + (c > 0 ? "up" : c < 0 ? "down" : "flat");
    if (!isNaN(old) && old !== p) {
      el.classList.remove("flash-up", "flash-down");
      void el.offsetWidth; // animasyonu yeniden başlat
      el.classList.add(p > old ? "flash-up" : "flash-down");
    }
  }

  function build(data) {
    var html = "";
    GROUPS.forEach(function (g) {
      var list = data[g[0]] || [];
      if (!list.length) return;
      html += '<span class="tg">' + g[1] + "</span>";
      list.forEach(function (it) {
        html += '<a class="ti" href="https://t.me/grafikrota" title="' + it.n + (EN ? ' · get the chart on Telegram' : ' · grafiğini Telegram\'da iste') + '"' +
          ' data-k="' + g[0] + ":" + it.s + '"' + (it.b ? ' data-b="' + it.b + '"' : "") + ' data-u="' + it.u + '">' +
          '<span class="ts">' + it.s + '</span><span class="tp"></span><span class="tc"></span></a>';
      });
    });
    html += '<span class="tn">' + (EN ? "BIST data is delayed by 15 minutes · Not investment advice" : "BIST verileri 15 dk gecikmelidir · Yatırım tavsiyesi değildir") + "</span>";
    // kesintisiz döngü için içerik iki kez
    track.innerHTML = '<div class="tr">' + html + '</div><div class="tr" aria-hidden="true">' + html + "</div>";
    W = track.firstChild.scrollWidth;
    if (!raf) raf = requestAnimationFrame(step);
  }

  /* --- hareket: kendiliğinden kayar; fare üstündeyken durur, tutup sürüklenebilir --- */
  var W = 0, x = 0, raf = 0, lastT = 0, hover = false, holdUntil = 0;
  var drag = null, justDragged = false;
  var STILL = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var box = document.getElementById("ticker");

  function wrap() { if (W > 0) { while (x <= -W) x += W; while (x > 0) x -= W; } }
  function step(t) {
    var dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0;
    lastT = t;
    if (!STILL && !hover && !drag && t > holdUntil) x -= SPEED * dt;
    wrap();
    track.style.transform = "translate3d(" + x + "px,0,0)";
    raf = requestAnimationFrame(step);
  }

  box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover = true; });
  box.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hover = false; });
  box.addEventListener("pointerdown", function (e) {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, sx: e.clientX, x0: x, moved: false };
  });
  box.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx;
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true;
      box.classList.add("dragging");
      try { box.setPointerCapture(e.pointerId); } catch (err) {}
    }
    if (drag.moved) { x = drag.x0 + dx; wrap(); }
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    justDragged = drag.moved;
    drag = null;
    box.classList.remove("dragging");
    holdUntil = performance.now() + (e.pointerType === "mouse" ? 400 : 2500); // dokunmatikte okumaya zaman tanı
    setTimeout(function () { justDragged = false; }, 50);
  }
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", end);
  // sürükleme bittiğinde altındaki bağlantı açılmasın
  box.addEventListener("click", function (e) { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener("dragstart", function (e) { e.preventDefault(); });

  function apply(data) {
    var k = GROUPS.map(function (g) { return (data[g[0]] || []).map(function (i) { return i.s; }).join(","); }).join("|");
    if (k !== keys) { build(data); keys = k; }
    GROUPS.forEach(function (g) {
      (data[g[0]] || []).forEach(function (it) {
        track.querySelectorAll('[data-k="' + g[0] + ":" + it.s + '"]').forEach(function (el) {
          // canlı kripto fiyatı varsa dakikalık dosya onu geri almasın
          if (it.b && el.getAttribute("data-live")) return;
          setItem(el, it.p, it.c, it.u);
        });
      });
    });
    live((data.kripto || []).map(function (i) { return i.b; }).filter(Boolean));
  }

  function live(pairs) {
    var k = pairs.join(",");
    if (!pairs.length || k === wsKeys || !("WebSocket" in window)) return;
    wsKeys = k;
    if (ws) { try { ws.close(); } catch (e) {} }
    var streams = pairs.map(function (p) { return p.toLowerCase() + "@miniTicker"; }).join("/");
    try {
      ws = new WebSocket("wss://stream.binance.com:9443/stream?streams=" + streams);
    } catch (e) { return; }
    var last = {};
    ws.onmessage = function (ev) {
      var m = JSON.parse(ev.data).data;
      if (!m || !m.s) return;
      var now = Date.now();
      if (last[m.s] && now - last[m.s] < 1500) return; // saniyede bir yeter
      last[m.s] = now;
      var p = parseFloat(m.c), o = parseFloat(m.o);
      var c = o ? (p / o - 1) * 100 : 0;
      track.querySelectorAll('[data-b="' + m.s + '"]').forEach(function (el) {
        el.setAttribute("data-live", "1");
        setItem(el, p, c, "$");
      });
      window.dispatchEvent(new CustomEvent("gr:live", { detail: { b: m.s, p: p, c: c } }));
    };
    ws.onclose = function () { wsKeys = ""; };
  }

  function load() {
    fetch(SRC, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) {
        document.getElementById("ticker").classList.add("ready");
        apply(d);
        window.dispatchEvent(new CustomEvent("gr:data", { detail: d })); // piyasa kartları (portal.js)
      })
      .catch(function () { /* veri gelmezse şerit gizli kalır */ });
  }

  load();
  setInterval(load, 60000);
})();

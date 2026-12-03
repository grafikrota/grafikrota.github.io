/* GrafikRota ana sayfa: canlı BTC/USDT grafiği (Binance verisi, TradingView Lightweight Charts™).
   Mumlar + EMA 20/50/200 + Bollinger (20,2), altta RSI (14). WebSocket ile anlık güncellenir.
   Veri alınamazsa örnek görsel olduğu gibi kalır. */
(function () {
  "use strict";
  var box = document.getElementById("heroLive");
  if (!box || !window.LightweightCharts) return;
  var EN = document.documentElement.lang === "en", LOC = EN ? "en-US" : "tr-TR";
  var TF = { "1h": EN ? "1 Hour" : "1 Saatlik", "4h": EN ? "4 Hour" : "4 Saatlik", "1d": EN ? "Daily" : "Günlük" };
  var tf = "4h", ws = null, main = null, rsiC = null, S = {}, rows = [], ro = null;
  var $ = function (s) { return box.querySelector(s); };
  var fmt = function (v, d) { return v.toLocaleString(LOC, { minimumFractionDigits: d, maximumFractionDigits: d }); };

  function ema(v, n) { var k = 2 / (n + 1), o = [], e; v.forEach(function (x, i) { e = i ? x * k + e * (1 - k) : x; o.push(e); }); return o; }
  function boll(v, n) {
    var up = [], lo = [];
    for (var i = 0; i < v.length; i++) {
      if (i < n - 1) { up.push(null); lo.push(null); continue; }
      var s = v.slice(i - n + 1, i + 1), m = s.reduce(function (a, b) { return a + b; }, 0) / n;
      var sd = Math.sqrt(s.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / n);
      up.push(m + 2 * sd); lo.push(m - 2 * sd);
    }
    return [up, lo];
  }
  function rsi(v, n) {
    var o = [null], g = 0, l = 0;
    for (var i = 1; i < v.length; i++) {
      var d = v[i] - v[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= n) { g += up / n; l += dn / n; o.push(i === n ? 100 - 100 / (1 + g / (l || 1e-9)) : null); }
      else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; o.push(100 - 100 / (1 + g / (l || 1e-9))); }
    }
    return o;
  }
  var t3 = function (ms) { return ms / 1000 + 3 * 3600; };   // İstanbul saati

  function opts() {
    return {
      autoSize: true,
      layout: { background: { type: "solid", color: "transparent" }, textColor: "#8C9AB8", fontSize: 11, attributionLogo: false },
      grid: { vertLines: { color: "rgba(28,41,69,.45)" }, horzLines: { color: "rgba(28,41,69,.45)" } },
      rightPriceScale: { borderVisible: false, minimumWidth: 64 }, timeScale: { borderVisible: false, timeVisible: tf !== "1d", rightOffset: 4 },
      crosshair: { mode: 0 }, localization: { locale: LOC, priceFormatter: function (v) { return fmt(v, 0); } },
      handleScroll: false, handleScale: false
    };
  }

  function build() {
    if (main) { main.remove(); rsiC.remove(); }
    var LW = window.LightweightCharts;
    main = LW.createChart($(".hl-main"), opts());
    rsiC = LW.createChart($(".hl-rsi"), opts());
    var line = function (c, col, w) { return c.addLineSeries({ color: col, lineWidth: w || 1.5, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }); };
    S.bu = line(main, "rgba(140,154,184,.35)", 1); S.bl = line(main, "rgba(140,154,184,.35)", 1);
    S.e200 = line(main, "#C46BE0"); S.e50 = line(main, "#5B8DEF"); S.e20 = line(main, "#E8B04A");
    S.c = main.addCandlestickSeries({ upColor: "#2FD08A", downColor: "#E5566B", borderVisible: false, wickUpColor: "#2FD08A", wickDownColor: "#E5566B",
      priceFormat: { type: "price", precision: 0, minMove: 1 } });
    S.r = line(rsiC, "#E8B04A");
    S.r.createPriceLine({ price: 70, color: "rgba(229,86,107,.5)", lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
    S.r.createPriceLine({ price: 30, color: "rgba(47,208,138,.5)", lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
    rsiC.timeScale().applyOptions({ visible: false });
    rsiC.priceScale("right").applyOptions({ scaleMargins: { top: 0.1, bottom: 0.1 } });
  }

  function draw(fit) {
    var cl = rows.map(function (r) { return r.close; }), tm = rows.map(function (r) { return r.time; });
    var pt = function (arr, from) { var o = []; for (var i = from || 0; i < arr.length; i++) if (arr[i] != null) o.push({ time: tm[i], value: arr[i] }); return o; };
    S.c.setData(rows);
    S.e20.setData(pt(ema(cl, 20), 20)); S.e50.setData(pt(ema(cl, 50), 50)); S.e200.setData(pt(ema(cl, 200), 200));
    var b = boll(cl, 20); S.bu.setData(pt(b[0])); S.bl.setData(pt(b[1]));
    var r = rsi(cl, 14); S.r.setData(pt(r));
    if (fit) {
      var rg = { from: rows.length - 90, to: rows.length + 3 };
      main.timeScale().setVisibleLogicalRange(rg); rsiC.timeScale().setVisibleLogicalRange(rg);
    }
    var last = rows[rows.length - 1];
    $(".hl-price").textContent = "$" + fmt(last.close, 2);
    $(".hl-rsiv").textContent = r[r.length - 1] != null ? fmt(r[r.length - 1], 0) : "";
  }

  function change() {   // 24 saatlik değişim
    fetch("https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT").then(function (x) { return x.json(); }).then(function (d) {
      var p = +d.priceChangePercent, el = $(".hl-chg");
      el.textContent = (EN ? "24h: " : "24s: ") + (p >= 0 ? "+" : "−") + fmt(Math.abs(p), 2) + "%";
      el.className = "hl-chg " + (p >= 0 ? "up" : "down");
    }).catch(function () {});
  }

  function live() {
    if (ws) { ws.onclose = null; ws.close(); }
    try { ws = new WebSocket("wss://stream.binance.com:9443/ws/btcusdt@kline_" + tf); } catch (e) { return; }
    var my = tf, pending = false;
    ws.onmessage = function (m) {
      var k = JSON.parse(m.data).k, bar = { time: t3(k.t), open: +k.o, high: +k.h, low: +k.l, close: +k.c };
      var last = rows[rows.length - 1];
      if (last && last.time === bar.time) rows[rows.length - 1] = bar; else if (!last || bar.time > last.time) rows.push(bar);
      if (!pending) { pending = true; setTimeout(function () { pending = false; if (my === tf) draw(false); }, 1000); }
    };
    ws.onclose = function () { if (my === tf && !document.hidden) setTimeout(live, 5000); };
  }

  function load() {
    $(".hl-tf").textContent = TF[tf] + " · " + (EN ? "Crypto" : "Kripto");
    Array.prototype.forEach.call(box.querySelectorAll(".hl-tfs button"), function (b) { b.classList.toggle("on", b.getAttribute("data-tf") === tf); });
    fetch("https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=" + tf + "&limit=400")
      .then(function (x) { return x.ok ? x.json() : Promise.reject(); })
      .then(function (d) {
        rows = d.map(function (k) { return { time: t3(k[0]), open: +k[1], high: +k[2], low: +k[3], close: +k[4] }; });
        if (!rows.length) return Promise.reject();
        box.classList.add("ready");
        build(); draw(true); live(); change();
      })
      .catch(function () { /* örnek görsel kalır */ });
  }

  box.querySelector(".hl-tfs").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || b.getAttribute("data-tf") === tf) return;
    tf = b.getAttribute("data-tf"); load();
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (ws) { ws.onclose = null; ws.close(); ws = null; } }
    else if (rows.length && !ws) load();
  });
  load();
})();

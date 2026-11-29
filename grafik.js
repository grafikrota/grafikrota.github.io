/* GrafikRota "Grafik çiz" sayfası.
   Kripto, ABD, emtia, döviz: TradingView Gelişmiş Grafik aracı (çizim araçları ve indikatörler dahil).
   BIST: TradingView aracı BIST verisini lisans gereği göstermediği için kendi grafiğimiz —
   TradingView Lightweight Charts™ (Apache 2.0) + sunucumuzdaki bist/<SEMBOL>.json (15 dk gecikmeli).
   Çizimler (yatay / trend çizgisi) yalnızca ziyaretçinin tarayıcısında saklanır. */
(function () {
  "use strict";
  var API = "https://84-200-128-159.sslip.io/bist/";
  var EN = document.documentElement.lang === "en", LOC = EN ? "en-US" : "tr-TR";
  function T(tr, en) { return EN ? en : tr; }
  var LAB_EN = { "Kripto": "Crypto", "ABD": "US", "Emtia": "Commodities", "Döviz": "FX", "Altın (ons)": "Gold (oz)",
    "Gümüş": "Silver", "WTI petrol": "WTI oil", "USD/TL": "USD/TRY", "EUR/TL": "EUR/TRY", "GBP/TL": "GBP/TRY" };
  function lab(x) { return EN ? LAB_EN[x] || x : x; }
  var BIST30 = "AKBNK ALARK ASELS ASTOR BIMAS CCOLA EKGYO ENKAI EREGL FROTO GARAN GUBRF HEKTS ISCTR KCHOL KONTR TRALT KRDMD MGROS OYAKC PETKM PGSUS SAHOL SASA SISE TCELL THYAO TOASO TUPRS YKBNK".split(" ");
  // [etiket, TradingView sembolü veya bist:KOD, Telegram /analiz kelimesi]
  var MARKETS = [
    ["kripto", "Kripto", [["BTC", "BINANCE:BTCUSDT", "btc"], ["ETH", "BINANCE:ETHUSDT", "eth"], ["SOL", "BINANCE:SOLUSDT", "sol"],
      ["XRP", "BINANCE:XRPUSDT", "xrp"], ["BNB", "BINANCE:BNBUSDT", "bnb"], ["DOGE", "BINANCE:DOGEUSDT", "doge"],
      ["AVAX", "BINANCE:AVAXUSDT", "avax"], ["ADA", "BINANCE:ADAUSDT", "ada"]]],
    ["bist", "BIST", [["BIST 100", "bist:XU100", "bist100"]].concat(BIST30.map(function (s) { return [s, "bist:" + s, s.toLowerCase()]; }))],
    ["abd", "ABD", [["S&P 500", "FOREXCOM:SPXUSD", "sp500"], ["Nasdaq 100", "FOREXCOM:NSXUSD", "nasdaq"],
      ["AAPL", "NASDAQ:AAPL", "aapl"], ["NVDA", "NASDAQ:NVDA", "nvda"], ["TSLA", "NASDAQ:TSLA", "tsla"],
      ["MSFT", "NASDAQ:MSFT", "msft"], ["AMZN", "NASDAQ:AMZN", "amzn"], ["META", "NASDAQ:META", "meta"],
      ["GOOGL", "NASDAQ:GOOGL", "googl"]]],
    ["emtia", "Emtia", [["Altın (ons)", "OANDA:XAUUSD", "altın"], ["Gümüş", "OANDA:XAGUSD", "gümüş"],
      ["Brent", "TVC:UKOIL", "brent"], ["WTI petrol", "TVC:USOIL", "petrol"]]],
    ["doviz", "Döviz", [["USD/TL", "FX_IDC:USDTRY", "dolar"], ["EUR/TL", "FX_IDC:EURTRY", "euro"],
      ["GBP/TL", "FX_IDC:GBPTRY", "sterlin"], ["EUR/USD", "FX:EURUSD", "eurusd"]]]
  ];
  var ALIAS = { btc: "BTC", bitcoin: "BTC", eth: "ETH", ethereum: "ETH", sol: "SOL", xrp: "XRP", bnb: "BNB", doge: "DOGE",
    bist: "BIST 100", bist100: "BIST 100", xu100: "BIST 100", "bist 100": "BIST 100", altin: "Altın (ons)", "altın": "Altın (ons)",
    gold: "Altın (ons)", gumus: "Gümüş", "gümüş": "Gümüş", brent: "Brent", petrol: "WTI petrol", dolar: "USD/TL", usd: "USD/TL",
    usdtry: "USD/TL", euro: "EUR/TL", eur: "EUR/TL", eurtry: "EUR/TL", sterlin: "GBP/TL", eurusd: "EUR/USD",
    sp500: "S&P 500", "s&p": "S&P 500", spx: "S&P 500", nasdaq: "Nasdaq 100" };

  var $ = function (id) { return document.getElementById(id); };
  var chartBox = $("gpChart");
  if (!chartBox) return;
  var cur = { market: "kripto", item: MARKETS[0][2][0] };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  function find(label) {
    for (var i = 0; i < MARKETS.length; i++)
      for (var j = 0; j < MARKETS[i][2].length; j++)
        if (MARKETS[i][2][j][0] === label) return { market: MARKETS[i][0], item: MARKETS[i][2][j] };
    return null;
  }

  /* ---- sekmeler ve sembol düğmeleri ---- */
  function renderTabs() {
    $("gpTabs").innerHTML = MARKETS.map(function (m) {
      return '<button role="tab" data-m="' + m[0] + '" aria-selected="' + (m[0] === cur.market) + '">' + lab(m[1]) + "</button>";
    }).join("");
    var m = MARKETS.filter(function (x) { return x[0] === cur.market; })[0];
    $("gpChips").innerHTML = m[2].map(function (it) {
      return '<button class="' + (it === cur.item ? "on" : "") + '" data-l="' + it[0] + '">' + lab(it[0]) + "</button>";
    }).join("");
    var on = $("gpChips").querySelector(".on");
    if (on) $("gpChips").scrollLeft = on.offsetLeft - $("gpChips").clientWidth / 2 + on.offsetWidth / 2;
  }
  $("gpTabs").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var m = MARKETS.filter(function (x) { return x[0] === b.getAttribute("data-m"); })[0];
    open({ market: m[0], item: m[2][0] });
  });
  $("gpChips").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) open(find(b.getAttribute("data-l")));
  });
  $("gpSearch").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = $("gpQ").value.trim();
    if (!q) return;
    var low = q.toLocaleLowerCase("tr-TR"), up = q.toLocaleUpperCase("tr-TR").replace(/\s+/g, "");
    var hit = ALIAS[low] ? find(ALIAS[low]) : BIST30.indexOf(up) >= 0 ? find(up) : find(up);
    if (hit) { open(hit); }
    else {   // listede yoksa TradingView'de ara (BIST dışı semboller)
      open({ market: cur.market === "bist" ? "abd" : cur.market, item: [up, up, low] });
    }
    $("gpQ").blur();
  });

  function open(sel) {
    cur = sel;
    renderTabs();
    $("gpCmd").textContent = "/analiz " + sel.item[2];
    try { history.replaceState(null, "", "?s=" + encodeURIComponent(sel.item[0])); } catch (e) {}
    if (sel.item[1].indexOf("bist:") === 0) bistChart(sel.item[1].slice(5), sel.item[0]);
    else tvChart(sel.item[1]);
  }

  /* ---- TradingView aracı ---- */
  var tvLoading = null;
  function loadTV() {
    if (window.TradingView) return Promise.resolve();
    if (tvLoading) return tvLoading;
    tvLoading = new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = "https://s3.tradingview.com/tv.js";
      s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
    return tvLoading;
  }
  function tvChart(symbol) {
    destroyBist();
    $("gpBar").hidden = true;
    $("gpNote").innerHTML = T('Grafik verisi ve araçlar: <a href="https://tr.tradingview.com/" rel="noopener nofollow" target="_blank">TradingView</a>. Soldaki araç çubuğundan çizim yapabilir, üstteki “Göstergeler”den indikatör ekleyebilirsin.',
      'Chart data and tools: <a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank">TradingView</a>. Draw with the toolbar on the left and add indicators from “Indicators” at the top.');
    chartBox.innerHTML = '<div id="tvBox" style="height:100%"></div>';
    loadTV().then(function () {
      new window.TradingView.widget({
        container_id: "tvBox", autosize: true, symbol: symbol, interval: "240", timezone: "Europe/Istanbul",
        theme: "dark", style: "1", locale: EN ? "en" : "tr", hide_side_toolbar: false, allow_symbol_change: true,
        backgroundColor: "rgba(11,19,36,1)", gridColor: "rgba(28,41,69,0.6)", withdateranges: true, save_image: false
      });
    }).catch(function () {
      chartBox.innerHTML = '<div class="gp-load">' + T("Grafik aracı yüklenemedi. Sayfayı yenilemeyi dene.", "The chart tool failed to load. Please refresh the page.") + "</div>";
    });
  }

  /* ---- BIST: kendi grafiğimiz ---- */
  var bist = null;   // {chart, candle, vol, emas, data, sym, tf, lines, trends, tool, first}
  var tf = "d", emaOn = { 20: true, 50: true, 200: false };
  var EMA_COL = { 20: "#E8B04A", 50: "#5B8DEF", 200: "#C46BE0" };

  function destroyBist() {
    if (bist) { bist.ro && bist.ro.disconnect(); bist.chart.remove(); bist = null; }
  }
  function tsToTime(ts) {   // saatlik: İstanbul saatine kaydırılmış UNIX; günlük: "YYYY-MM-DD"
    var t = ts + 3 * 3600;
    if (tf === "h") return t;
    var d = new Date(t * 1000);
    return d.toISOString().slice(0, 10);
  }
  function ema(vals, n) {
    var k = 2 / (n + 1), out = [], e;
    vals.forEach(function (v, i) { e = i === 0 ? v : v * k + e * (1 - k); out.push(e); });
    return out;
  }

  function bistChart(code, label) {
    $("gpBar").hidden = false;
    $("gpNote").innerHTML = T("BIST verileri 15 dk gecikmelidir ve 15 dakikada bir güncellenir. Grafik: TradingView Lightweight Charts™. Çizimlerin yalnızca bu tarayıcıda saklanır.",
      "BIST data is delayed by 15 minutes and refreshed every 15 minutes. Chart: TradingView Lightweight Charts™. Your drawings are stored only in this browser.");
    setTool(null);
    destroyBist();
    chartBox.innerHTML = '<div class="gp-load">' + T("Grafik yükleniyor…", "Loading chart…") + "</div>";
    fetch(API + encodeURIComponent(code) + ".json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) { if (cur.item[0] === label) drawBist(code, d); })
      .catch(function () { chartBox.innerHTML = '<div class="gp-load">' + T("Bu sembolün verisi şu an alınamadı.", "Data for this symbol is unavailable right now.") + "</div>"; });
  }

  function drawBist(code, d) {
    destroyBist();
    chartBox.innerHTML = "";
    var LW = window.LightweightCharts;
    var chart = LW.createChart(chartBox, {
      autoSize: true,
      layout: { background: { type: "solid", color: "#0B1324" }, textColor: "#8C9AB8", fontSize: 12 },
      grid: { vertLines: { color: "rgba(28,41,69,.6)" }, horzLines: { color: "rgba(28,41,69,.6)" } },
      rightPriceScale: { borderColor: "#1C2945" },
      timeScale: { borderColor: "#1C2945", timeVisible: tf === "h", secondsVisible: false, rightOffset: 6 },
      crosshair: { mode: 0 },
      localization: { locale: LOC }
    });
    var candle = chart.addCandlestickSeries({ upColor: "#2FD08A", downColor: "#E5566B", borderVisible: false,
      wickUpColor: "#2FD08A", wickDownColor: "#E5566B" });
    var vol = chart.addHistogramSeries({ priceScaleId: "", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    var rows = (tf === "h" ? d.h : d.d) || [];
    candle.setData(rows.map(function (r) { return { time: tsToTime(r[0]), open: r[1], high: r[2], low: r[3], close: r[4] }; }));
    vol.setData(rows.map(function (r) {
      return { time: tsToTime(r[0]), value: r[5], color: r[4] >= r[1] ? "rgba(47,208,138,.35)" : "rgba(229,86,107,.35)" };
    }));
    var closes = rows.map(function (r) { return r[4]; }), emas = {};
    [20, 50, 200].forEach(function (n) {
      var s = chart.addLineSeries({ color: EMA_COL[n], lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false,
        crosshairMarkerVisible: false, visible: emaOn[n] });
      var e = ema(closes, n);
      s.setData(rows.map(function (r, i) { return { time: tsToTime(r[0]), value: e[i] }; }).slice(Math.min(n, rows.length - 1)));
      emas[n] = s;
    });
    if (tf === "d") chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, rows.length - 130), to: rows.length + 5 });
    else chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, rows.length - 160), to: rows.length + 5 });
    var last = rows[rows.length - 1], prev = (d.d || [])[d.d.length - 2];
    if (last) {
      var lastClose = d.d[d.d.length - 1][4], ch = prev ? (lastClose / prev[4] - 1) * 100 : 0;
      var lg = document.createElement("div");
      lg.className = "gp-legend";
      lg.innerHTML = "<b>" + d.n + "</b> · " + (tf === "h" ? T("1 Saat", "1 Hour") : T("1 Gün", "1 Day")) + ' <span class="' + (ch >= 0 ? "up" : "down") + '">' +
        lastClose.toLocaleString(LOC, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " +
        (ch >= 0 ? "+" : "−") + Math.abs(ch).toLocaleString(LOC, { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + "%</span>";
      chartBox.appendChild(lg);
    }
    bist = { chart: chart, candle: candle, vol: vol, emas: emas, sym: code, lines: [], trends: [], first: null };
    bist.ro = null;
    chart.subscribeClick(onChartClick);
    restoreDrawings();
  }

  /* çizimler */
  function key() { return "gr:cizim:" + bist.sym + ":" + tf; }
  function saveDrawings() {
    store.set(key(), { h: bist.lines.map(function (l) { return l.options().price; }),
                       t: bist.trends.map(function (t) { return t.pts; }) });
  }
  function addHLine(price) {
    bist.lines.push(bist.candle.createPriceLine({ price: price, color: "#E8B04A", lineWidth: 1, lineStyle: 0, axisLabelVisible: true, title: "" }));
  }
  function addTrend(p) {
    var a = { time: p[0], value: p[1] }, b = { time: p[2], value: p[3] };
    if (String(a.time) === String(b.time)) return;
    var s = bist.chart.addLineSeries({ color: "#E8B04A", lineWidth: 2, priceLineVisible: false, lastValueVisible: false,
      crosshairMarkerVisible: false });
    s.setData(a.time < b.time ? [a, b] : [b, a]);
    s.pts = p;
    bist.trends.push(s);
  }
  function restoreDrawings() {
    var d = store.get(key());
    if (!d) return;
    (d.h || []).forEach(addHLine);
    (d.t || []).forEach(addTrend);
  }
  function clearDrawings() {
    bist.lines.forEach(function (l) { bist.candle.removePriceLine(l); });
    bist.trends.forEach(function (s) { bist.chart.removeSeries(s); });
    bist.lines = []; bist.trends = []; bist.first = null;
    saveDrawings();
  }
  function onChartClick(param) {
    if (!bist || !bist.tool || !param.point) return;
    var price = bist.candle.coordinateToPrice(param.point.y);
    if (price == null) return;
    price = +price.toFixed(price >= 100 ? 2 : 3);
    if (bist.tool === "h") {
      addHLine(price); saveDrawings(); setTool(null);
      return;
    }
    if (!param.time) { tip(T("Mumların olduğu alana dokun.", "Tap inside the candle area.")); return; }
    if (!bist.first) { bist.first = [param.time, price]; tip(T("İkinci noktaya dokun.", "Tap the second point.")); return; }
    addTrend([bist.first[0], bist.first[1], param.time, price]);
    saveDrawings(); setTool(null);
  }
  function tip(t) { $("gpTip").textContent = t || ""; }
  function setTool(t) {
    if (bist) { bist.tool = t; bist.first = null; }
    Array.prototype.forEach.call(document.querySelectorAll("#gpTools [data-tool]"), function (b) {
      b.classList.toggle("on", b.getAttribute("data-tool") === t);
    });
    tip(t === "h" ? T("Çizginin geçeceği fiyata dokun.", "Tap the price for the line.") : t === "t" ? T("Trend çizgisinin ilk noktasına dokun.", "Tap the first point of the trend line.") : "");
  }
  $("gpTools").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || !bist) return;
    var t = b.getAttribute("data-tool");
    if (t === "x") { clearDrawings(); setTool(null); return; }
    setTool(bist.tool === t ? null : t);
  });
  $("gpTf").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || b.getAttribute("data-tf") === tf) return;
    tf = b.getAttribute("data-tf");
    Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle("on", x === b); });
    open(cur);
  });
  $("gpEma").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var n = +b.getAttribute("data-ema");
    emaOn[n] = !emaOn[n];
    b.classList.toggle("on", emaOn[n]);
    if (bist) bist.emas[n].applyOptions({ visible: emaOn[n] });
  });

  /* ---- başlangıç: ?s=THYAO ---- */
  var start = null;
  try {
    var s = new URLSearchParams(location.search).get("s");
    if (s) {
      var low = s.toLocaleLowerCase("tr-TR");
      start = find(s) || (ALIAS[low] && find(ALIAS[low])) || find(s.toUpperCase());
    }
  } catch (e) {}
  open(start || { market: "kripto", item: MARKETS[0][2][0] });
})();

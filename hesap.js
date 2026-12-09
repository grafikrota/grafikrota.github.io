/* GrafikRota hesaplama araçları (mevduat, kredi). Her şey tarayıcıda hesaplanır, hiçbir şey gönderilmez. */
(function () {
  var tl = function (x) {
    return new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(x) + " TL";
  };
  var num = function (id) { var v = parseFloat(String(document.getElementById(id).value).replace(",", ".")); return isFinite(v) ? v : 0; };
  var kutu = function (etiket, deger, vurgu) {
    return '<div class="hs-kv' + (vurgu ? " ana" : "") + '"><span>' + etiket + "</span><strong>" + deger + "</strong></div>";
  };

  // ---- Mevduat
  var mf = document.getElementById("mevduatForm");
  if (mf) {
    var kademe = JSON.parse(mf.getAttribute("data-stopaj"));
    var elle = false;
    var stopajSec = function () {
      if (elle) return;
      var g = num("mGun"), o = kademe[kademe.length - 1][1];
      for (var i = 0; i < kademe.length; i++) { if (g <= kademe[i][0]) { o = kademe[i][1]; break; } }
      document.getElementById("mStopaj").value = o;
    };
    var mHesap = function () {
      stopajSec();
      var t = num("mTutar"), r = num("mFaiz") / 100, g = num("mGun"), s = num("mStopaj") / 100;
      var brut = t * r * g / 365, kes = brut * s, net = brut - kes;
      var aylik = g > 0 ? net / g * 30 : 0;
      var netOran = t > 0 && g > 0 ? net / t * 365 / g * 100 : 0;
      document.getElementById("mevduatSonuc").innerHTML =
        kutu("Net faiz", tl(net), true) + kutu("Vade sonu toplam", tl(t + net), true) +
        kutu("Brüt faiz", tl(brut)) + kutu("Stopaj kesintisi (%" + String(s * 100).replace(".", ",") + ")", tl(kes)) +
        kutu("30 günlük ortalama net faiz", tl(aylik)) +
        kutu("Yıllık net faiz oranı", "%" + netOran.toFixed(2).replace(".", ","));
    };
    document.getElementById("mStopaj").addEventListener("input", function () { elle = true; });
    document.getElementById("mGun").addEventListener("input", function () { elle = false; });
    mf.addEventListener("input", mHesap);
    mHesap();
  }

  // ---- Kredi
  var kf = document.getElementById("krediForm");
  if (kf) {
    var turSec = function () {
      var o = document.getElementById("kTur").selectedOptions[0];
      document.getElementById("kKkdf").value = o.getAttribute("data-kkdf");
      document.getElementById("kBsmv").value = o.getAttribute("data-bsmv");
    };
    var kHesap = function () {
      var P = num("kTutar"), r = num("kFaiz") / 100, n = Math.max(1, Math.round(num("kVade")));
      var kk = num("kKkdf") / 100, bs = num("kBsmv") / 100, masraf = num("kMasraf");
      var i = r * (1 + kk + bs);
      var taksit = i > 0 ? P * i / (1 - Math.pow(1 + i, -n)) : P / n;
      var kalan = P, tf = 0, tk = 0, tb = 0;
      var satir = ["<thead><tr><th>Ay</th><th>Taksit</th><th>Anapara</th><th>Faiz</th><th>KKDF</th><th>BSMV</th><th>Kalan</th></tr></thead><tbody>"];
      for (var a = 1; a <= n; a++) {
        var f = kalan * r, k = f * kk, b = f * bs, ana = taksit - f - k - b;
        if (a === n) { ana = kalan; }
        kalan = Math.max(0, kalan - ana);
        tf += f; tk += k; tb += b;
        satir.push("<tr><td>" + a + "</td><td>" + tl(a === n ? ana + f + k + b : taksit) + "</td><td>" + tl(ana) +
          "</td><td>" + tl(f) + "</td><td>" + tl(k) + "</td><td>" + tl(b) + "</td><td>" + tl(kalan) + "</td></tr>");
      }
      satir.push("</tbody>");
      var toplam = P + tf + tk + tb;
      document.getElementById("krediSonuc").innerHTML =
        kutu("Aylık taksit", tl(taksit), true) + kutu("Toplam geri ödeme", tl(toplam + masraf), true) +
        kutu("Toplam faiz", tl(tf)) + kutu("Toplam KKDF", tl(tk)) + kutu("Toplam BSMV", tl(tb)) +
        kutu("Dosya masrafı", tl(masraf));
      document.getElementById("krediPlan").innerHTML = satir.join("");
    };
    document.getElementById("kTur").addEventListener("change", function () { turSec(); kHesap(); });
    kf.addEventListener("input", kHesap);
    turSec();
    kHesap();
  }
})();

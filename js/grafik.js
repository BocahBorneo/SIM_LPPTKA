var Grafik = {
  fmtRp: function (n) {
    n = Number(n) || 0;
    if (n >= 1e6) return 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' Jt';
    if (n >= 1e3) return 'Rp ' + (n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' Rb';
    return 'Rp ' + n.toLocaleString('id-ID');
  },

  fmtAngka: function (n) {
    return (Number(n) || 0).toLocaleString('id-ID');
  },

  spark: function (naik) {
    var d = naik
      ? 'M0,22 L12,14 L24,18 L36,8 L48,12 L60,4 L72,10'
      : 'M0,8 L12,12 L24,10 L36,16 L48,14 L60,20 L72,18';
    return '<svg class="spark" viewBox="0 0 72 24" fill="none"><path d="' + d + '" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
  },

  donut: function (el, data, warna) {
    if (!el || !data || !data.length) return;
    var colors = warna || ['#2563EB', '#16A34A', '#F59E0B', '#8B5CF6', '#EC4899'];
    var total = data.reduce(function (s, d) { return s + (Number(d.jumlah) || 0); }, 0) || 1;
    var r = 42, cx = 70, cy = 70, circ = 2 * Math.PI * r;
    var svg = '<svg class="chart-donut" viewBox="0 0 140 140">';
    var off = 0;
    data.forEach(function (d, i) {
      var frac = (Number(d.jumlah) || 0) / total;
      var dash = frac * circ;
      svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + colors[i % colors.length] + '" stroke-width="14"' +
        ' stroke-dasharray="' + dash + ' ' + (circ - dash) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
      off += dash;
    });
    svg += '<circle cx="' + cx + '" cy="' + cy + '" r="28" fill="#fff"/>';
    svg += '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" font-size="11" fill="#0F172A" font-weight="600">' + total + '</text>';
    svg += '</svg>';
    el.innerHTML = svg;
    var leg = el.parentElement && el.parentElement.querySelector('.legenda');
    if (leg) {
      leg.innerHTML = data.map(function (d, i) {
        var pct = Math.round((Number(d.jumlah) || 0) / total * 100);
        return '<li><span class="dot" style="background:' + colors[i % colors.length] + '"></span>' +
          (d.level || d.kecamatan || '') + ' <b>' + d.jumlah + ' <small>(' + pct + '%)</small></b></li>';
      }).join('');
    }
  },

  line: function (el, series, labels) {
    if (!el || !series || !series.length) return;
    var w = 400, h = 160, pad = { l: 36, r: 12, t: 12, b: 28 };
    var iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
    var max = 0;
    series.forEach(function (s) {
      (s.data || []).forEach(function (v) { max = Math.max(max, Number(v) || 0); });
    });
    max = max || 1;
    var svg = '<svg class="chart-line" viewBox="0 0 ' + w + ' ' + h + '">';
    for (var g = 0; g <= 4; g++) {
      var y = pad.t + (ih * g / 4);
      svg += '<line x1="' + pad.l + '" y1="' + y + '" x2="' + (w - pad.r) + '" y2="' + y + '" stroke="#E2E8F0" stroke-width="1"/>';
    }
    series.forEach(function (s, si) {
      var pts = (s.data || []).map(function (v, i) {
        var x = pad.l + (i / Math.max(1, (s.data.length - 1))) * iw;
        var y = pad.t + ih - ((Number(v) || 0) / max) * ih;
        return x + ',' + y;
      }).join(' ');
      svg += '<polyline fill="none" stroke="' + (s.color || '#2563EB') + '" stroke-width="2.5" points="' + pts + '"/>';
    });
    (labels || []).forEach(function (lb, i) {
      var x = pad.l + (i / Math.max(1, labels.length - 1)) * iw;
      svg += '<text x="' + x + '" y="' + (h - 6) + '" text-anchor="middle" font-size="9" fill="#64748B">' + lb + '</text>';
    });
    svg += '</svg>';
    el.innerHTML = svg;
  },

  barV: function (el, data) {
    if (!el || !data) return;
    var max = Math.max.apply(null, data.map(function (d) { return Number(d.setoran || d.jumlah || d.iuran) || 0; }).concat([1]));
    var bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var h = '<div class="bar-v">';
    data.forEach(function (d) {
      var v = Number(d.setoran !== undefined ? d.setoran : (d.jumlah || d.iuran)) || 0;
      var pct = Math.round(v / max * 100);
      var bl = bulan[(d.bulan || 1) - 1] || d.bulan;
      h += '<div><i style="height:' + Math.max(4, pct) + '%"></i><small>' + bl + '</small></div>';
    });
    h += '</div>';
    el.innerHTML = h;
  },

  barH: function (el, data) {
    if (!el || !data) return;
    var max = Math.max.apply(null, data.map(function (d) { return Number(d.jumlah) || 0; }).concat([1]));
    var h = '<div class="bar-h">';
    data.forEach(function (d) {
      var v = Number(d.jumlah) || 0;
      var pct = Math.round(v / max * 100);
      h += '<div class="bar-row"><span>' + (d.kecamatan || '') + '</span><div class="track"><i style="width:' + pct + '%"></i></div><span>' + v + '</span></div>';
    });
    h += '</div>';
    el.innerHTML = h;
  },

  /** Grafik batang vertikal — mengembalikan HTML (bukan injeksi ke elemen) */
  barVert: function (data, opt) {
    opt = opt || {};
    if (!data || !data.length) return '';
    var hPx = Number(opt.height) || 180;
    var max = Math.max.apply(null, data.map(function (d) { return Number(d.val) || 0; }).concat([1]));
    var suffix = opt.suffix != null ? String(opt.suffix) : '';
    var greens = ['#0F6B4F', '#16A34A', '#4ADE80', '#86EFAC'];
    var out = '<div class="sh-bar-vert" style="height:' + hPx + 'px">';
    data.forEach(function (d, i) {
      var v = Number(d.val) || 0;
      var pct = Math.round(v / max * 100);
      var lbl = (d.label || '').replace(/</g, '');
      var sub = (d.sub != null ? String(d.sub) : '').replace(/</g, '');
      out += '<div class="sh-bar-vert-kol"><div class="sh-bar-vert-isi" style="height:' + Math.max(6, pct) + '%;background:' + greens[i % greens.length] + '"></div>' +
        '<span class="sh-bar-vert-angka">' + (v ? v.toFixed(1) : '—') + (suffix ? suffix : '') + '</span>' +
        '<span class="sh-bar-vert-lbl">' + lbl + '</span>' +
        (sub ? '<span class="sh-bar-vert-sub">' + sub + '</span>' : '') + '</div>';
    });
    out += '</div>';
    return out;
  }
};

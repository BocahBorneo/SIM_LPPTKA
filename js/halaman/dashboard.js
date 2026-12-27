Halaman.dashboard = {
  muat: function () {
    var bln = new Date().getMonth() + 1, thn = new Date().getFullYear();
    return [["dash.data", { bulan: bln, tahun: thn, ringkasan_sh: false }]];
  },
  render: function (ctx) {
    document.body.classList.add("halaman-app");
    document.body.classList.remove("halaman-masuk");
    if (window.innerWidth < 900) document.body.classList.add("sidebar-tutup");
    var pay = { bulan: new Date().getMonth() + 1, tahun: new Date().getFullYear(), ringkasan_sh: false };
    var d0 = ctx.muat && ctx.muat.hasil && ctx.muat.hasil[0];

    function portalIkon(n) {
      var m = { "\u25ce": "\u1f464", "\u2605": "\u1f3c5", "\u25c9": "\u1f4b3", "\u25c6": "\u1f393", "\u265b": "\u1f4dd" };
      return m[n] || "\u2726";
    }

    function gambarPortal(d) {
      if (ctx.basi() || !d) return;
      var me = Sesi.me() || {};
      var boot = Sesi.boot || Sesi.bootTersimpan() || {};
      var brand = (boot.branding || {});
      var pintasan = d.pintasan && d.pintasan.length ? d.pintasan : (boot.pintasan || []);
      var judul = (boot.ui && boot.ui.judul_dashboard) ? boot.ui.judul_dashboard : "Beranda Saya";

      var html = '<div class="portal-hero">';
      html += '<div class="portal-hero-teks"><p class="portal-salam">' + esc(d.sambutan || "Assalamu'alaikum") + '</p>';
      html += '<h1 class="portal-judul">' + esc(judul) + '</h1>';
      html += '<p class="portal-sub">' + esc(d.label_role || me.label_role || "") + " \u00b7 " + esc(brand.tahun_ajaran || "") + '</p>';
      if (d.tips) html += '<p class="portal-tips">' + esc(d.tips) + '</p>';
      html += '</div><div class="portal-hero-badge" aria-hidden="true"><span>\u262a</span></div></div>';

      (d.sorotan || []).forEach(function (sor) {
        html += '<div class="portal-banner ' + esc(sor.jenis || "info") + '"><strong>' + esc(sor.judul) + '</strong><p>' + esc(sor.teks) + '</p>';
        if (sor.link) html += '<a class="btn btn-kecil" href="#/' + esc(sor.link) + '">Lihat detail</a>';
        html += '</div>';
      });

      html += '<section class="portal-grid-kartu">';
      (d.kartu || []).forEach(function (k) {
        var kelas = "portal-kartu warna-" + (k.warna || "biru");
        var isi = '<div class="portal-kartu-atas"><span class="portal-kikon">' + portalIkon(k.ikon) + '</span></div>';
        isi += '<small>' + esc(k.judul) + '</small>';
        isi += '<h3>' + esc(k.nilai != null ? String(k.nilai) : "\u2014") + '</h3>';
        if (k.sub) isi += '<p class="portal-kartu-sub">' + esc(k.sub) + '</p>';
        if (k.link) {
          html += '<a class="' + kelas + '" href="#/' + esc(k.link) + '">' + isi + '<span class="portal-kartu-link">Buka \u2192</span></a>';
        } else {
          html += '<article class="' + kelas + '">' + isi + '</article>';
        }
      });
      html += '</section>';

      if (pintasan.length) {
        html += '<section class="kartu portal-pintasan"><h3>Akses cepat</h3><div class="portal-pintasan-grid">';
        pintasan.forEach(function (pt) {
          html += '<a class="portal-pintasan-tile" href="#/' + esc(pt.id) + '"><span class="pt-ikon">\u2726</span>';
          html += '<strong>' + esc(pt.label) + '</strong><span>' + esc(pt.deskripsi || "") + '</span></a>';
        });
        html += '</div></section>';
      }

      var agenda = d.agenda_terdekat || [];
      if (agenda.length) {
        html += '<section class="kartu portal-agenda"><h3>Agenda terdekat</h3><ul class="portal-agenda-list">';
        agenda.forEach(function (a) {
          html += '<li><strong>' + esc(a.judul || "") + '</strong><span>' + esc((a.tanggal || "") + (a.waktu ? " \u00b7 " + a.waktu : "")) + '</span></li>';
        });
        html += '</ul></section>';
      }

      
      var infoP = d.informasi_beranda && d.informasi_beranda.data ? d.informasi_beranda.data : {};
      if (infoP.pengumuman && infoP.pengumuman.length) {
        html += '<section class="kartu portal-agenda"><h3>Pengumuman</h3><ul class="portal-agenda-list">';
        infoP.pengumuman.slice(0, 4).forEach(function (k) {
          html += '<li><strong>' + esc(k.judul || '') + '</strong><span>' + esc(k.tanggal_tayang || '') + '</span></li>';
        });
        html += '</ul></section>';
      }
html += '<section class="kartu portal-bantuan"><h3>Butuh bantuan?</h3><p>Asisten AI memahami peran Anda dan bisa menjawab cara cek nilai, sertifikat, atau iuran.</p>';
      html += '<a class="btn btn-ghost" href="#/asisten">Buka Asisten AI</a></section>';

      ctx.el.innerHTML = html;
    }


    function gambarEksekutif(d) {
if (ctx.basi() || !d) return;
      var k = d.kpi || {};
      var me = Sesi.me();
      var sub = (me && me.label_role) ? me.label_role : "Cakupan: Seluruh Kota Tarakan";

      function kpi(cls, label, val, tren, fmt) {
        var t = Number(tren) || 0;
        var naik = t >= 0;
        var tr = tren !== undefined && tren !== null
          ? '<span class="tren ' + (naik ? "naik" : "turun") + '">' + (naik ? "\u25b2" : "\u25bc") + Math.abs(t) + "%</span>" : "";
        var tampil = fmt ? fmt(val) : Grafik.fmtAngka(val);
        return '<article class="kpi ' + cls + '"><div class="kpi-atas"><span class="kpi-ikon">\u25c6</span>' + tr + '</div><small>' +
          label + '</small><h3>' + tampil + '</h3>' + Grafik.spark(naik) + '</article>';
      }

      var html = '<div class="hal-header"><h1>Dashboard Eksekutif</h1><div class="hal-divider"></div><p class="sub">' + esc(sub) + '</p></div>';
      html += '<div class="kpi-grid">';
      html += kpi("k1", "Total Santri Aktif", k.total_santri, k.tren_santri);
      html += kpi("k2", "Total Unit Aktif", k.total_unit, k.tren_unit);
      html += kpi("k3", "Iuran Terkumpul", k.iuran_bulan, k.tren_iuran, Grafik.fmtRp);
      html += kpi("k4", "Setoran ke Lembaga", k.setoran_bulan, k.tren_setoran, Grafik.fmtRp);
      html += kpi("k5", "Guru/Ustadz-ah Aktif", k.guru_aktif, k.tren_guru);
      html += kpi("k6", "Tunggakan", k.tunggakan_nominal, k.tren_tunggakan, Grafik.fmtRp);
      html += "</div>";

      var bootEx = Sesi.boot || Sesi.bootTersimpan() || {};
      var psEx = (bootEx.pintasan || []).filter(function (pt) { return Kom.menuAda(pt.id); });
      if (psEx.length) {
        html += '<section class="kartu portal-pintasan dash-pintasan-unit"><h3>Akses cepat</h3><div class="portal-pintasan-grid">';
        psEx.forEach(function (pt) {
          html += '<a class="portal-pintasan-tile" href="#/' + esc(pt.id) + '"><span class="pt-ikon">\u2726</span>';
          html += '<strong>' + esc(pt.label) + '</strong><span>' + esc(pt.deskripsi || "") + '</span></a>';
        });
        html += '</div></section>';
      }

      
      var info = d.informasi_beranda && d.informasi_beranda.data ? d.informasi_beranda.data : {};
      var infoTampil = d.informasi_beranda && d.informasi_beranda.tampil ? d.informasi_beranda.tampil : [];
      if (infoTampil.length) {
        html += '<section class="kartu dash-info-pilihan"><h3>Informasi</h3><div class="dash-info-grid">';
        infoTampil.forEach(function (w) {
          if (w.id === 'rekap_syahadah' && info.rekap_syahadah && info.rekap_syahadah.length) {
            html += '<div class="info-kartu"><strong>Syahadah Guru</strong><ul>';
            info.rekap_syahadah.forEach(function (a) {
              html += '<li>' + esc(a.judul || '') + ' — ' + (a.ringkasan && a.ringkasan.lulus ? a.ringkasan.lulus + ' lulus' : '') + '</li>';
            });
            html += '</ul></div>';
          }
          if (w.id === 'rekap_munaqosah' && info.rekap_munaqosah && info.rekap_munaqosah.ringkasan) {
            var rm = info.rekap_munaqosah.ringkasan;
            html += '<div class="info-kartu"><strong>Munaqosah</strong><p>' + (rm.total_pendaftar || 0) + ' pendaftar · ' + (rm.nilai_lengkap || 0) + ' nilai lengkap · ' + (rm.lulus || 0) + ' lulus</p></div>';
          }
          if (w.id === 'pengumuman' && info.pengumuman && info.pengumuman.length) {
            html += '<div class="info-kartu"><strong>Pengumuman</strong><ul>';
            info.pengumuman.slice(0, 4).forEach(function (k) {
              html += '<li>' + esc(k.judul || '') + '</li>';
            });
            html += '</ul></div>';
          }
        });
        html += '</div></section>';
      }
html += '<div class="grid-3"><section class="kartu"><h3>Tren Iuran & Setoran</h3>';
      html += '<span class="legend-pill"><i style="background:#2563EB"></i> Iuran (Rp Jt)</span>';
      html += '<span class="legend-pill"><i style="background:#16A34A"></i> Setoran (Rp Jt)</span><div id="g-line"></div></section>';
      html += '<section class="kartu"><h3>Sebaran Santri per Level</h3><div class="donut-wrap"><div id="g-donut"></div><ul class="legenda"></ul></div></section>';
      var metode = (d.metode_bayar || []).filter(function (m) { return m.metode !== "Total"; });
      var totalRow = (d.metode_bayar || []).filter(function (m) { return m.metode === "Total"; })[0];
      html += '<section class="kartu"><h3>Ringkasan Iuran Bulan Ini</h3>';
      metode.forEach(function (m) {
        html += '<div class="metode-bar"><label><span>' + esc(m.metode) + '</span><span>' + Grafik.fmtRp(m.nominal) + ' (' + m.persen + '%)</span></label>';
        html += '<div class="track"><i style="width:' + (m.persen || 0) + '%"></i></div></div>';
      });
      if (totalRow) {
        html += '<div class="total-emas"><small>Total Terkumpul</small><br><strong>' + Grafik.fmtRp(totalRow.nominal) + '</strong></div>';
      }
      html += "</section></div>";

      html += '<div class="grid-3"><section class="kartu"><h3>Top 5 Unit</h3><div class="table-wrap"><table class="tabel"><thead><tr><th>#</th><th>Unit</th><th>Kecamatan</th><th>Santri</th><th>Iuran</th></tr></thead><tbody>';
      (d.top_unit || []).forEach(function (u, i) {
        html += "<tr><td>" + (i + 1) + "</td><td>" + esc(u.nama_unit) + "</td><td>" + esc(u.kecamatan) + "</td><td>" + u.jumlah_santri + "</td><td>" + Grafik.fmtRp(u.iuran) + "</td></tr>";
      });
      html += '</tbody></table></div></section>';
      var rg = d.ringkasan || {};
      html += '<section class="kartu"><h3>Ringkasan Data Lembaga</h3><div class="ring-list">';
      html += "<div><span>Total Unit</span><b>" + (rg.total_unit || 0) + "</b></div>";
      html += "<div><span>Total Santri</span><b>" + (rg.total_santri || 0) + "</b></div>";
      html += "<div><span>Guru Aktif</span><b>" + (rg.total_guru || 0) + "</b></div>";
      html += "<div><span>Munaqosah</span><b>" + (rg.munaqosah_tahun || 0) + "</b></div>";
      html += "<div><span>Syahadah Guru</span><b>" + (rg.syahadah_guru_lulus || 0) + "</b></div></div></section>";
      html += '<section class="kartu"><h3>Tunggakan</h3><table class="tabel"><tbody>';
      (d.tunggakan || []).forEach(function (t) {
        var st = t.status === "Kritis" ? "merah" : "amber";
        html += "<tr><td>" + esc(t.nama) + "</td><td>" + esc(t.id_unit) + "</td><td>" + t.bulan_tunggak + "</td><td>" + Grafik.fmtRp(t.nominal) + '</td><td><span class="badge-pill ' + st + '">' + esc(t.status) + "</span></td></tr>";
      });
      html += '</tbody></table></section></div>';

      var pel = d.pelaksanaan_syahadah || [];
      if (pel.length) {
        html += '<section class="kartu dash-pelaksanaan" style="margin-bottom:18px"><h3>Ringkasan Pelaksanaan Kegiatan (Syahadah Guru)</h3>' +
          '<p class="meta">Per agenda aktif / tahun berjalan — jumlah direkap dari total pendaftar.</p>' +
          '<div class="table-wrap"><table class="tabel tabel-padat"><thead><tr>' +
          '<th>Kegiatan</th><th>Level</th><th>Terdaftar</th><th>Direkap</th><th>Lulus</th><th>Remedial</th><th>Rata-rata</th><th></th>' +
          '</tr></thead><tbody>';
        pel.forEach(function (x) {
          var rk = x.ringkasan || {};
          var pct = rk.total_pendaftar ? Math.round((rk.nilai_lengkap || 0) / rk.total_pendaftar * 100) : 0;
          var link = '#/sh-rekap?ag=' + encodeURIComponent(x.id_agenda_sh || '');
          html += '<tr><td><strong>' + esc(x.judul || '—') + '</strong><br><span class="meta">' + esc(x.periode || '') + ' · ' + esc(x.status || '') + '</span></td>' +
            '<td>Syahadah ' + esc(String(x.level_syahadah || '—')) + '</td>' +
            '<td>' + Grafik.fmtAngka(rk.total_pendaftar || 0) + '</td>' +
            '<td>' + Grafik.fmtAngka(rk.nilai_lengkap || 0) + ' <small class="meta">(' + pct + '%)</small></td>' +
            '<td>' + Grafik.fmtAngka(rk.lulus || 0) + '</td>' +
            '<td>' + Grafik.fmtAngka(rk.remedial || 0) + '</td>' +
            '<td><b>' + esc(rk.rata_rata ? String(rk.rata_rata) : '—') + '</b></td>' +
            '<td class="kolom-aksi"><a class="btn btn-kecil btn-ghost" href="' + esc(link) + '">Detail</a></td></tr>';
        });
        html += '</tbody></table></div></section>';
      }

      html += '<div class="grid-3"><section class="kartu"><h3>Tren Setoran</h3><div id="g-barv" class="bar-v-wrap"></div></section>';
      html += '<section class="kartu"><h3>Transaksi Terbaru</h3><ul class="trx-list">';
      (d.transaksi_terbaru || []).forEach(function (t) {
        var cls = String(t.jenis || "IN").toLowerCase();
        if (cls !== "tf" && cls !== "qr") cls = "in";
        html += '<li><div class="trx-ikon ' + cls + '">' + esc(t.jenis || "IN") + "</div><div><strong>" + esc(t.kode || t.id) + "</strong><br><span>" + Grafik.fmtRp(t.nominal) + " &middot; " + esc(t.jam || "") + "</span></div></li>";
      });
      html += '</ul></section><section class="kartu"><h3>Per Kecamatan</h3><div id="g-barh"></div></section></div>';

      ctx.el.innerHTML = html;
      /* Grafik ditunda 1 frame agar KPI & kartu tampil dulu (terasa lebih cepat di HP). */
      var tren = d.tren_iuran_setoran || [];
      var level = d.level || [];
      var kec = d.kecamatan || [];
      requestAnimationFrame(function () {
        if (typeof ctx.basi === "function" && ctx.basi()) return;
        var iuranJt = tren.map(function (x) { return (Number(x.iuran) || 0) / 1e6; });
        var setoranJt = tren.map(function (x) { return (Number(x.setoran) || 0) / 1e6; });
        var lbl = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
        var elLine = document.getElementById("g-line");
        if (elLine) Grafik.line(elLine, [{ data: iuranJt, color: "#2563EB" }, { data: setoranJt, color: "#16A34A" }], lbl);
        var elDonut = document.getElementById("g-donut");
        if (elDonut) Grafik.donut(elDonut, level);
        var elBarV = document.getElementById("g-barv");
        if (elBarV) Grafik.barV(elBarV, tren);
        var elBarH = document.getElementById("g-barh");
        if (elBarH) Grafik.barH(elBarH, kec);
      });
    }
    function gambar(d) {
      if (d && d.tampilan === "portal") gambarPortal(d);
      else gambarEksekutif(d);
    }

    if (d0) { gambar(d0); return Promise.resolve(); }
    return Q("dash.data", pay).then(gambar);
  }
};

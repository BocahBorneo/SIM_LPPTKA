/** Kalender kegiatan lintas agenda, munaqosah, syahadah, event */
(function () {
  Halaman['kalender-kegiatan'] = {
    muat: function () {
      var d = new Date();
      return [['kalender.kegiatan', { bulan: d.getMonth() + 1, tahun: d.getFullYear() }], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { bulan: new Date().getMonth() + 1, tahun: new Date().getFullYear(), id_kecamatan: '' };
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.id_kecamatan = String(me.id_kecamatan);

      function muat(paksa) {
        return Q('kalender.kegiatan', { bulan: st.bulan, tahun: st.tahun, id_kecamatan: st.id_kecamatan }, paksa ? { paksa: true } : undefined).then(function (d) {
          if (ctx.basi()) return;
          gambar(d);
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      function gambar(d) {
        var list = d.kegiatan || [];
        var byDay = {};
        list.forEach(function (k) {
          var tgl = String(k.tanggal).slice(0, 10);
          if (!byDay[tgl]) byDay[tgl] = [];
          byDay[tgl].push(k);
        });
        var namaBulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        var h = Kom.kepala('Kalender Kegiatan Lembaga', 'Pantau agenda pembinaan, munaqosah, syahadah guru, dan event per kecamatan.', '');
        h += '<div class="toolbar kalender-nav"><button type="button" class="btn btn-ghost" id="kal-prev">‹</button>' +
          '<strong>' + namaBulan[st.bulan - 1] + ' ' + st.tahun + '</strong>' +
          '<button type="button" class="btn btn-ghost" id="kal-next">›</button>';
        if (me.role !== 'supervisi_kec') {
          h += '<select id="kal-kec" class="filter-pilih">' + Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.id_kecamatan) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select>';
        }
        h += '</div>';
        h += '<p class="meta kalender-legenda"><span class="badge-pill hijau">Pembinaan</span> <span class="badge-pill biru">Munaqosah</span> <span class="badge-pill emas">Syahadah</span> <span class="badge-pill amber">Event</span></p>';
        h += '<div class="kalender-daftar">';
        var keys = Object.keys(byDay).sort();
        if (!keys.length) {
          h += '<div class="kartu"><div class="kosong"><strong>Tidak ada kegiatan pada bulan ini.</strong></div></div>';
        } else {
          keys.forEach(function (tgl) {
            h += '<section class="kartu kalender-hari"><h3>' + Kom.tgl(tgl) + '</h3><ul class="kalender-list">';
            byDay[tgl].forEach(function (k) {
              h += '<li><span class="badge-pill ' + esc(k.warna || 'abu') + '">' + esc(k.jenis) + '</span> <strong>' + esc(k.judul) + '</strong>';
              if (k.lokasi) h += '<br><small class="meta">📍 ' + esc(k.lokasi) + '</small>';
              h += '</li>';
            });
            h += '</ul></section>';
          });
        }
        h += '</div>';
        Kom.gantiIsi(ctx.el, h);

        ctx.on('#kal-prev', 'click', function () {
          st.bulan--;
          if (st.bulan < 1) { st.bulan = 12; st.tahun--; }
          muat(true);
        });
        ctx.on('#kal-next', 'click', function () {
          st.bulan++;
          if (st.bulan > 12) { st.bulan = 1; st.tahun++; }
          muat(true);
        });
        ctx.on('#kal-kec', 'change', function (e, t) { st.id_kecamatan = t.value; muat(true); });
      }

      return Q('ref.data', {}).then(function (ref) {
        Kom.ref = ref || {};
        return muat(false);
      });
    }
  };
})();
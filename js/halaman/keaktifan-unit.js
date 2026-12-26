/** Checklist keaktifan unit — indikator & bukti laporan bulanan */
(function () {
  Halaman['keaktifan-unit'] = {
    muat: function () {
      var periode = window.hariIni ? hariIni().slice(0, 7) : '';
      return [['keaktifan.rekap', { periode: periode }], ['keaktifan.indikator', {}], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = {
        periode: (window.hariIni ? hariIni().slice(0, 7) : '2026-01'),
        id_kecamatan: me.role === 'supervisi_kec' ? String(me.id_kecamatan || '') : ''
      };
      var indikator = [];
      var bolehVerifikasi = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      var bolehIsi = ['kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;

      function muat(paksa) {
        return Promise.all([
          Q('keaktifan.rekap', { periode: st.periode, id_kecamatan: st.id_kecamatan }, paksa ? { paksa: true } : undefined),
          Q('keaktifan.indikator', {}, paksa ? { paksa: true } : undefined)
        ]).then(function (r) {
          if (ctx.basi()) return;
          indikator = (r[1] && r[1].baris) || [];
          gambar(r[0]);
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      function gambar(d) {
        var baris = d.baris || [];
        var h = Kom.kepala('Keaktifan Unit', 'Skor keaktifan dari laporan bulanan, absensi, dokumentasi, dan kelengkapan administrasi.', '');
        h += '<div class="toolbar"><label class="bidang"><span>Periode</span><input type="month" id="ka-periode" value="' + esc(st.periode) + '"/></label>';
        if (me.role !== 'supervisi_kec') {
          h += '<select id="ka-kec" class="filter-pilih">' + Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.id_kecamatan) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select>';
        }
        h += '</div>';

        if (bolehIsi && indikator.length) {
          h += '<div class="kartu"><h3>Kirim bukti indikator (unit Anda)</h3><div class="form-grid">';
          indikator.filter(function (i) { return i.kode !== 'DOK'; }).forEach(function (ind) {
            h += '<button type="button" class="btn btn-kecil btn-hijau" data-kirim="' + esc(ind.id_indikator) + '" data-kode="' + esc(ind.kode) + '">📎 ' + esc(ind.nama) + '</button> ';
          });
          h += '</div><p class="meta">Indikator kelengkapan dokumen dihitung otomatis dari menu Kelengkapan Unit.</p></div>';
        }

        h += '<motion.web class="table-wrap"><table class="tabel"><thead><tr><th>Unit</th><th>Kecamatan</th><th>Skor</th><th>Indikator</th></tr></thead><tbody>';
        if (!baris.length) {
          h += '<tr><td colspan="4" class="kosong">Belum ada data</td></tr>';
        } else {
          baris.forEach(function (r) {
            var chips = (r.detail || []).map(function (d) {
              return '<span class="badge-pill ' + (d.terpenuhi ? 'hijau' : 'abu') + '" title="' + esc(d.nama) + '">' + esc(d.kode) + '</span>';
            }).join(' ');
            h += '<tr><td><strong>' + esc(r.nama_unit) + '</strong></td><td>' + esc(r.nama_kecamatan || '') + '</td>' +
              '<td><strong>' + (r.skor_persen || 0) + '%</strong></td><td>' + chips + '</td></tr>';
          });
        }
        h += '</tbody></table></div>';
        Kom.gantiIsi(ctx.el, h);

        ctx.on('#ka-periode', 'change', function (e, t) { st.periode = t.value; muat(true); });
        ctx.on('#ka-kec', 'change', function (e, t) { st.id_kecamatan = t.value; muat(true); });
        ctx.on('[data-kirim]', 'click', function (e, t) {
          var idInd = t.getAttribute('data-kirim');
          var input = document.createElement('input');
          input.type = 'file';
          input.accept = 'application/pdf,image/png,image/jpeg';
          input.onchange = function () {
            var file = input.files && input.files[0];
            if (!file) return;
            var fr = new FileReader();
            fr.onload = function () {
              T('keaktifan.simpan', {
                data: { id_indikator: idInd, periode: st.periode, nilai: 1 },
                unggah: { data_url: fr.result, nama: file.name }
              }, { lengkap: true }).then(function () {
                Kom.toast('Bukti terkirim.');
                muat(true);
              }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
            };
            fr.readAsDataURL(file);
          };
          input.click();
        });
      }

      return Q('ref.data', {}).then(function (ref) {
        Kom.ref = ref || {};
        return muat(false);
      });
    }
  };
})();
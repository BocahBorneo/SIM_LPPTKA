/** Kelengkapan administrasi dokumen per unit */
(function () {
  var NAV = [
    ['kelengkapan-ceklist', 'Ceklist Unit'],
    ['kelengkapan-unit', 'Unggah Dokumen'], ['kelengkapan-jenis', 'Jenis Dokumen']
  ];
  var ROLE_KELOLA = ['super_admin', 'pengurus_kota', 'supervisi_kec'];

  function tab(aktif) {
    var t = Kom.tabsMenu(aktif, NAV);
    return t ? '<div class="tab-pil-kartu kel-tab-wrap">' + t.replace('tab-pill', 'tab-pill tab-pill-dalam') + '</div>' : '';
  }
  function filterKecDef(me) {
    return (me && me.role === 'supervisi_kec' && me.id_kecamatan) ? String(me.id_kecamatan) : '';
  }
  function toolbarFilterKec(ref, me, id, val) {
    var kunci = me.role === 'supervisi_kec';
    return '<label class="kel-filter-kec"><span class="kel-filter-label">Kecamatan</span><select id="' + esc(id) + '" class="filter-pilih"' +
      (kunci ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
      Kom.opsiFilterKec(ref, me).map(function (o) {
        return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(val || '') ? ' selected' : '') + '>' + esc(o.t) + '</option>';
      }).join('') + '</select></label>';
  }
  function badgeStatus(st) {
    if (st === 'Lengkap') return Kom.badge(st, 'hijau');
    if (st === 'Proses') return Kom.badge(st, 'amber');
    return Kom.badge(st || 'Belum', 'merah');
  }
  function barKemajuan(persen) {
    var p = Math.max(0, Math.min(100, Number(persen) || 0));
    return '<div class="kel-bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100">' +
      '<div class="kel-bar-isi" style="width:' + p + '%"></div></div>';
  }

  function kompresGambar(file, maxW, kualitas) {
    maxW = maxW || 1600;
    kualitas = kualitas || 0.82;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return resolve(file);
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var w = img.width;
          var h = img.height;
          var scale = w > maxW ? maxW / w : 1;
          var c = document.createElement('canvas');
          c.width = Math.round(w * scale);
          c.height = Math.round(h * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (blob) {
            if (!blob) return reject(new Error('Kompresi gagal'));
            resolve(new File([blob], (file.name || 'foto').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }));
          }, 'image/jpeg', kualitas);
        };
        img.onerror = reject;
        img.src = fr.result;
      };
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }
  function fileKeDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }

  function pasangUnggahDanVerif(ctx, muatPanel) {
    var me = Sesi.me() || {};
    var bolehVerifikasi = ROLE_KELOLA.indexOf(me.role) >= 0;

    ctx.on('[data-unggah]', 'click', function (e, t) {
      var idJenis = t.getAttribute('data-unggah');
      var idUnit = t.getAttribute('data-unit');
      var idSdm = t.getAttribute('data-sdm');
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = 'application/pdf,image/png,image/jpeg';
      input.onchange = function () {
        var file = input.files && input.files[0];
        if (!file) return;
        if (file.size > 4500000) { Kom.toast('Berkas terlalu besar (maks ~4 MB).', 'galat'); return; }
        t.disabled = true;
        var proses = /^image\//.test(file.type) ? kompresGambar(file) : Promise.resolve(file);
        proses.then(fileKeDataUrl).then(function (dataUrl) {
          return T('kelengkapan.simpan', { data: { id_jenis: idJenis, id_unit: idUnit, id_sdm: idSdm }, unggah: { data_url: dataUrl, nama: file.name } }, { lengkap: true });
        }).then(function () {
          Kom.toast('Dokumen terunggah, menunggu verifikasi.');
          if (window.Data && Data.setelahTulis) Data.setelahTulis(['kelengkapan.panel', 'kelengkapan.ceklist'], []);
          muatPanel(true);
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { t.disabled = false; });
      };
      input.click();
    });
    function verif(idFile, status) {
      T('kelengkapan.verifikasi', { id_file: idFile, status: status }, { lengkap: true }).then(function () {
        Kom.toast(status === 'Valid' ? 'Dokumen divalidasi.' : 'Dokumen ditolak.');
        if (window.Data && Data.setelahTulis) Data.setelahTulis(['kelengkapan.panel', 'kelengkapan.ceklist'], []);
        muatPanel(true);
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
    }
    if (bolehVerifikasi) {
      ctx.on('[data-valid]', 'click', function (e, t) { verif(t.getAttribute('data-valid'), 'Valid'); });
      ctx.on('[data-tolak]', 'click', function (e, t) { verif(t.getAttribute('data-tolak'), 'Ditolak'); });
    }
  }

  function htmlItemGuru(p, g, it, bolehVerifikasi) {
    var stc = it.status === 'Valid' ? 'hijau' : (it.status === 'Menunggu' ? 'amber' : (it.status === 'Ditolak' ? 'merah' : 'abu'));
    var h = '<article class="kelengkapan-item"><div class="kelengkapan-item-head"><strong>' + esc(it.nama) + '</strong>' +
      (it.wajib === 'Ya' ? '<span class="badge-pill merah">Wajib</span>' : '') + '</div>' +
      '<p class="meta kel-item-meta">Status: ' + Kom.badge(it.status || 'Belum', stc) +
      (it.tanggal ? ' · ' + Kom.tgl(it.tanggal) : '') + '</p><div class="kel-item-aksi">';
    if (it.tautan) h += '<a class="btn btn-kecil btn-ghost" href="' + esc(it.tautan) + '" target="_blank" rel="noopener">Lihat</a>';
    h += '<button type="button" class="btn btn-kecil btn-hijau" data-unggah="' + esc(it.id_jenis) + '" data-unit="' + esc(p.id_unit) + '" data-sdm="' + esc(g.id_sdm) + '">Unggah / ganti</button>';
    if (bolehVerifikasi && it.id_file) {
      h += '<button type="button" class="btn btn-kecil btn-ghost" data-valid="' + esc(it.id_file) + '">Valid</button>';
      h += '<button type="button" class="btn btn-kecil btn-ghost" data-tolak="' + esc(it.id_file) + '">Tolak</button>';
    }
    h += '</div></article>';
    return h;
  }

  function htmlPanelUnggah(p, bolehVerifikasi) {
    var r = p.ringkas || {};
    var h = '<div class="kartu kelengkapan-panel"><div class="kartu-kepala kel-panel-kepala">' +
      '<div><h3>' + esc(p.nama_unit) + '</h3><p class="meta">' + esc(p.nama_kecamatan || '') + ' · ' + (r.guru || 0) + ' guru</p></div>' +
      '<div class="kel-ringkas-kanan">' +
      barKemajuan(r.persen || 0) +
      '<span class="badge-pill hijau kel-badge-wajib">Wajib ' + (r.terisi || 0) + '/' + (r.wajib || 0) + ' · ' + (r.persen || 0) + '%</span>' +
      '</div></div>';
    var guruList = p.guru || [];
    if (!guruList.length) {
      h += '<div class="kartu kosong-kartu"><div class="kosong"><strong>Belum ada guru aktif di unit ini</strong>' +
        '<p class="meta">Tambahkan Ustadz/ah di Master Data → Ustadz/ah, lalu periksa kembali.</p></div></div></div>';
      return h;
    }
    guruList.forEach(function (g) {
      h += '<div class="kel-guru-blok"><div class="kel-guru-kepala"><strong>' + esc(g.nama || '-') + '</strong>' +
        (g.nomor_induk ? '<span class="meta">' + esc(g.nomor_induk) + '</span>' : '') + '</div>' +
        '<div class="kelengkapan-grid">';
      (g.item || []).forEach(function (it) {
        h += htmlItemGuru(p, g, it, bolehVerifikasi);
      });
      h += '</div></div>';
    });
    return h + '</div>';
  }

  Halaman['kelengkapan-ceklist'] = {
    muat: function (q) {
      var pay = {};
      if (q && q.kec) pay.id_kecamatan = q.kec;
      /* pencarian unit dilakukan di browser — tidak perlu round-trip API */
      return [['kelengkapan.ceklist', pay], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { id_kecamatan: filterKecDef(me), q: String((ctx.q && ctx.q.q) || '').trim() };
      var dataCek = null;

      function muat(paksa) {
        var pay = {};
        if (st.id_kecamatan) pay.id_kecamatan = st.id_kecamatan;
        return Q('kelengkapan.ceklist', pay, paksa ? { paksa: true } : undefined).then(function (d) {
          if (ctx.basi()) return;
          dataCek = d;
          gambar();
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      function barisTampil() {
        var semua = (dataCek && dataCek.baris) || [];
        var q = String(st.q || '').trim().toLowerCase();
        if (!q) return semua;
        return semua.filter(function (r) {
          return String(r.nama_unit || '').toLowerCase().indexOf(q) >= 0 ||
            String(r.nama_kecamatan || '').toLowerCase().indexOf(q) >= 0;
        });
      }

      function ringkasDariBaris(baris) {
        var lng = 0, blm = 0, pros = 0;
        baris.forEach(function (r) {
          if (r.status === 'Lengkap') lng++;
          else if (r.status === 'Belum') blm++;
          else pros++;
        });
        return { total: baris.length, lengkap: lng, proses: pros, belum: blm };
      }

      function gambar() {
        var baris = barisTampil();
        var g = (!String(st.q || '').trim() && dataCek && dataCek.ringkas_global)
          ? dataCek.ringkas_global
          : ringkasDariBaris(baris);
        var h = Kom.kepala('Kelengkapan Administrasi Unit', 'Pantau kelengkapan KTP & rekening guru per unit. Klik unit untuk mengunggah dokumen.', tab('kelengkapan-ceklist'));
        h += '<div class="kartu kel-toolbar"><div class="filter-deret kel-filter-deret">' +
          toolbarFilterKec(Kom.ref, me, 'kel-cek-kec', st.id_kecamatan) +
          '<label class="kel-filter-cari"><span class="kel-filter-label">Cari unit</span>' +
          '<input type="search" id="kel-cek-cari" class="filter-pilih" placeholder="Nama unit atau kecamatan…" value="' + esc(st.q) + '"/></label></div></div>';
        h += '<div class="kel-stat-grid">' +
          '<div class="kel-stat"><span class="kel-stat-angka">' + g.total + '</span><span class="kel-stat-label">Unit</span></div>' +
          '<div class="kel-stat kel-stat-ok"><span class="kel-stat-angka">' + g.lengkap + '</span><span class="kel-stat-label">Lengkap</span></div>' +
          '<div class="kel-stat kel-stat-warn"><span class="kel-stat-angka">' + g.proses + '</span><span class="kel-stat-label">Proses</span></div>' +
          '<div class="kel-stat kel-stat-bad"><span class="kel-stat-angka">' + g.belum + '</span><span class="kel-stat-label">Belum mulai</span></div></div>';
        if (!baris.length) {
          h += '<div class="kartu kosong-kartu"><div class="kosong"><strong>Tidak ada unit</strong><p class="meta">Ubah filter kecamatan atau kata kunci pencarian.</p></div></div>';
        } else {
          h += '<div class="kartu kel-daftar-wrap"><div class="table-wrap kel-tabel-wrap"><table class="tabel tabel-padat kel-tabel-cek"><thead><tr>' +
            '<th>Unit</th><th>Kecamatan</th><th>KTP &amp; rekening guru</th><th>Status</th><th></th></tr></thead><tbody>';
          baris.forEach(function (r) {
            var rk = r.ringkas || {};
            h += '<tr class="kel-baris-unit" data-unit="' + esc(r.id_unit) + '" tabindex="0" role="button">' +
              '<td data-label="Unit"><strong>' + esc(r.nama_unit) + '</strong></td>' +
              '<td data-label="Kecamatan">' + esc(r.nama_kecamatan || '—') + '</td>' +
              '<td data-label="Progress"><div class="kel-bar-td">' + barKemajuan(rk.persen) +
              '<span class="meta">' + (rk.terisi || 0) + '/' + (rk.wajib || 0) + ' (' + (rk.persen || 0) + '%)</span></div></td>' +
              '<td data-label="Status">' + badgeStatus(r.status) + '</td>' +
              '<td class="kel-td-aksi"><span class="meta">Kelola →</span></td></tr>';
          });
          h += '</tbody></table></div><div class="kel-kartu-grid">';
          baris.forEach(function (r) {
            var rk = r.ringkas || {};
            h += '<button type="button" class="kel-unit-kartu" data-unit="' + esc(r.id_unit) + '">' +
              '<span class="kel-unit-nama">' + esc(r.nama_unit) + '</span>' +
              '<span class="meta">' + esc(r.nama_kecamatan || '') + '</span>' +
              barKemajuan(rk.persen) +
              '<span class="kel-unit-foot">' + badgeStatus(r.status) + ' · ' + (rk.terisi || 0) + '/' + (rk.wajib || 0) + ' wajib (' + (rk.guru || 0) + ' guru)</span></button>';
          });
          h += '</div></div>';
        }
        Kom.gantiIsi(ctx.el, h);

        ctx.on('#kel-cek-kec', 'change', function (e, t) { st.id_kecamatan = t.value; st.q = ''; muat(true); });
        ctx.on('#kel-cek-cari', 'input', function (e, t) {
          st.q = t.value.trim();
          gambar();
        });
        function bukaUnit(id) {
          if (!id) return;
          Router.navigasi('kelengkapan-unit', { unit: id });
        }
        ctx.on('.kel-baris-unit', 'click', function (e, t) { bukaUnit(t.getAttribute('data-unit')); });
        ctx.on('.kel-baris-unit', 'keydown', function (e, t) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bukaUnit(t.getAttribute('data-unit')); }
        });
        ctx.on('.kel-unit-kartu', 'click', function (e, t) { bukaUnit(t.getAttribute('data-unit')); });
      }

      var batch = ctx.muat;
      if (batch && batch.hasil && batch.hasil.length >= 1) {
        Kom.ref = batch.hasil[1] || Kom.ref || {};
        dataCek = batch.hasil[0];
        gambar();
        return Promise.resolve();
      }
      return Q('ref.data', {}).then(function (ref) {
        Kom.ref = ref || {};
        return muat(false);
      });
    }
  };

  Halaman['kelengkapan-unit'] = {
    muat: function (q) {
      var me = (window.Sesi && Sesi.me) ? Sesi.me() : {};
      var unitFix = me.id_unit && ['kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;
      var idUnit = unitFix ? String(me.id_unit) : String((q && q.unit) || '');
      if (!idUnit) return [['ref.data', {}]];
      return [['kelengkapan.panel', { id_unit: idUnit }], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var unitTetap = ['kepala_unit', 'admin_unit'].indexOf(me.role) >= 0 && me.id_unit;
      var bolehKelola = ROLE_KELOLA.indexOf(me.role) >= 0;
      var bolehVerifikasi = bolehKelola;
      var st = {
        id_kecamatan: filterKecDef(me),
        id_unit: unitTetap ? String(me.id_unit) : String((ctx.q && ctx.q.unit) || ''),
        tahap: unitTetap || (ctx.q && ctx.q.unit) ? 'form' : 'daftar',
        q: ''
      };
      var daftarUnit = [];

      function muatPanel(paksa) {
        if (st.tahap !== 'form' || !st.id_unit) return Promise.resolve();
        return Q('kelengkapan.panel', { id_unit: st.id_unit }, paksa ? { paksa: true } : undefined).then(function (d) {
          if (ctx.basi()) return;
          gambarForm(d);
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      function muatDaftar(paksa) {
        var pay = {};
        if (st.id_kecamatan) pay.id_kecamatan = st.id_kecamatan;
        if (st.q) pay.q = st.q;
        return Q('kelengkapan.ceklist', pay, paksa ? { paksa: true } : undefined).then(function (d) {
          if (ctx.basi()) return;
          daftarUnit = (d && d.baris) || [];
          gambarDaftar();
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      function gambarDaftar() {
        var h = Kom.kepala('Kelengkapan Administrasi Unit',
          'Pilih unit dulu — form unggah dokumen akan muncul setelah unit dipilih.',
          tab('kelengkapan-unit'));
        h += '<div class="kartu kel-toolbar"><div class="filter-deret kel-filter-deret">' +
          toolbarFilterKec(Kom.ref, me, 'kel-up-kec', st.id_kecamatan);
        if (bolehKelola) {
          h += '<label class="kel-filter-cari"><span class="kel-filter-label">Cari</span>' +
            '<input type="search" id="kel-up-cari" class="filter-pilih" placeholder="Nama unit…" value="' + esc(st.q) + '"/></label>';
        }
        h += '</div></div>';
        if (!daftarUnit.length) {
          h += '<div class="kartu kosong-kartu"><div class="kosong"><strong>Belum ada unit di filter ini</strong></div></div>';
        } else {
          h += '<div class="kartu"><p class="meta kel-petunjuk-pilih">Ketuk nama unit untuk mengunggah dokumen.</p><div class="kel-pilih-grid">';
          daftarUnit.forEach(function (r) {
            var rk = r.ringkas || {};
            h += '<button type="button" class="kel-pilih-kartu" data-unit="' + esc(r.id_unit) + '">' +
              '<span class="kel-pilih-nama">' + esc(r.nama_unit) + '</span>' +
              '<span class="meta">' + esc(r.nama_kecamatan || '') + '</span>' +
              barKemajuan(rk.persen) +
              '<span class="kel-pilih-foot">' + (rk.terisi || 0) + '/' + (rk.wajib || 0) + ' wajib (' + (rk.guru || 0) + ' guru) · ' + badgeStatus(r.status) + '</span></button>';
          });
          h += '</div></div>';
        }
        Kom.gantiIsi(ctx.el, h);

        ctx.on('#kel-up-kec', 'change', function (e, t) { st.id_kecamatan = t.value; muatDaftar(true); });
        var cariDebounce;
        ctx.on('#kel-up-cari', 'input', function (e, t) {
          clearTimeout(cariDebounce);
          cariDebounce = setTimeout(function () { st.q = t.value.trim(); muatDaftar(true); }, 320);
        });
        ctx.on('.kel-pilih-kartu', 'click', function (e, t) {
          st.id_unit = t.getAttribute('data-unit');
          st.tahap = 'form';
          Router.navigasi('kelengkapan-unit', { unit: st.id_unit });
          muatPanel(false);
        });
      }

      function gambarForm(d) {
        var panels = (d && d.panels) || [];
        var p = panels[0];
        var h = Kom.kepala('Kelengkapan Administrasi Unit',
          'Kelengkapan KTP & rekening setiap guru di unit (pemberkasan insentif). PDF/JPG/PNG — gambar dikompres di perangkat.',
          tab('kelengkapan-unit'));
        if (bolehKelola && !unitTetap) {
          h += '<div class="kel-nav-balik"><button type="button" class="btn btn-kecil btn-ghost" id="kel-kembali-daftar">← Pilih unit lain</button></div>';
        }
        if (!p) {
          h += '<div class="kartu kosong-kartu"><div class="kosong"><strong>Unit tidak ditemukan</strong></div></div>';
        } else {
          h += htmlPanelUnggah(p, bolehVerifikasi);
        }
        Kom.gantiIsi(ctx.el, h);
        pasangUnggahDanVerif(ctx, muatPanel);
        ctx.on('#kel-kembali-daftar', 'click', function () {
          st.tahap = 'daftar';
          st.id_unit = '';
          Router.navigasi('kelengkapan-unit', {});
          muatDaftar(true);
        });
      }

      return Q('ref.data', {}).then(function (ref) {
        Kom.ref = ref || {};
        if (st.tahap === 'form' && st.id_unit) {
          if (ctx.muat && ctx.muat.hasil && ctx.muat.hasil[0]) { gambarForm(ctx.muat.hasil[0]); return; }
          return muatPanel(false);
        }
        if (ctx.muat && ctx.muat.hasil && ctx.muat.hasil[0]) { daftarUnit = (ctx.muat.hasil[0] && ctx.muat.hasil[0].baris) || []; gambarDaftar(); return; }
        return muatDaftar(false);
      });
    }
  };
})();
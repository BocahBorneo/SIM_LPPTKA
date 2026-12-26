/** Munaqosah santri — ujian kelulusan tahunan tim munaqish tingkat kota */
(function () {
  function tab(aktif) {
    return Kom.tabsMenu(aktif, [['mq-daftar', 'Pendaftaran'], ['mq-plot', 'Plot Peserta'], ['mq-jadwal', 'Jadwal & Penguji'], ['mq-nilai', 'Input Nilai']]);
  }
  function alur(status) {
    var tahap = ['Diajukan', 'Divalidasi', 'Dijadwalkan', 'Dinilai', 'Lulus', 'Wisuda'];
    var i = tahap.indexOf(status);
    if (i < 0) i = 0;
    var h = '<div class="alur-status">';
    tahap.forEach(function (t, k) {
      h += '<div class="alur-tahap' + (k <= i ? ' selesai' : '') + (k === i ? ' aktif' : '') + '"><span class="alur-lingkaran">' + (k < i ? '✓' : (k + 1)) + '</span><small>' + t + '</small></div>';
    });
    return h + '</div>';
  }

  /* ============== PENDAFTARAN ============== */
  var FIELDS = [
    { name: 'id_santri', label: 'Santri', type: 'select', opsi: function (ref) { return (ref.santri || []).map(function (s) { return { v: s.id_santri, t: s.nama + ' — ' + (s.level || '') }; }); }, wajib: true, lebar: true },
    { name: 'level_diujikan', label: 'Level Diujikan', type: 'select', opsi: function (ref) { return Kom.opsiLevel(ref); }, wajib: true },
    { name: 'tingkat', label: 'Tingkat', type: 'select', opsi: [{ v: 'Kota', t: 'Kota (munaqish LPPTKA)' }, { v: 'Unit', t: 'Unit' }], def: 'Kota', wajib: true },
    { name: 'tanggal', label: 'Tanggal Pengajuan', type: 'date', def: window.hariIni ? hariIni() : '' },
    { name: 'status', label: 'Status', type: 'select', opsi: ['Diajukan', 'Divalidasi', 'Dijadwalkan', 'Dinilai', 'Lulus', 'Wisuda'].map(function (x) { return { v: x, t: x }; }), def: 'Diajukan' },
    { name: 'catatan', label: 'Catatan', type: 'textarea', lebar: true }
  ];

  Halaman['mq-daftar'] = {
    muat: function () {
      return [['mq.daftar', Kom.payKecAwal({ q: '', hal: 1, ukuran: 25 })], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { q: '', hal: 1, kec: '' };
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      var bolehTambah = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit', 'munaqish'].indexOf(me.role) >= 0;
      var bolehValidasi = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      function muat(paksa) {
        var pay = { q: st.q, hal: st.hal, ukuran: 25, id_kecamatan: st.kec };
        return Promise.all([Q('mq.daftar', pay, paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = Object.assign({}, r[1] || {}, { santri: (r[1] || {}).santri || [] });
          gambar(r[0], r[1]);
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }
      function opsiKec() {
        return Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
        }).join('');
      }
      function gambar(d, refData, santri) {
        var rows = d.baris || [];
        var bolehNilaiMq = Kom.menuAda('mq-nilai');
        var h = Kom.kepala('Munaqosah Santri', 'Pendaftaran, penjadwalan penguji, dan penilaian kelulusan/wisuda akhir tahun oleh tim munaqish tingkat kota.', '',
          bolehTambah ? '<button type="button" class="btn btn-hijau" id="btn-ajukan">+ Ajukan Munaqosah</button>' : '');
        h += tab('mq-daftar');
        h += '<div class="kartu"><div class="kartu-kepala"><h3>Alur Status Munaqosah</h3><span class="badge-pill hijau">Periode ' + new Date().getFullYear() + '</span></div>' + alur('Dijadwalkan') + '</div>';
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Daftar Pengajuan Munaqosah</h3><p class="meta">Data peserta munaqosah TPA/TPQ se-Kota Tarakan</p></div><span class="badge-pill biru">Total: ' + (d.total || rows.length) + ' Santri</span></div>';
        h += '<div class="toolbar"><div class="toolbar-cari"><span>⌕</span><input id="mq-cari" type="search" placeholder="Cari santri / NIS / unit / no. registrasi…" value="' + esc(st.q) + '"/></div>' +
          '<select id="mq-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' + opsiKec() + '</select></div>';
        function aksiBaris(r, i) {
          return (bolehValidasi && r.status === 'Diajukan' ? '<button type="button" class="btn btn-kecil btn-hijau" data-validasi="' + i + '">Validasi</button> <button type="button" class="btn btn-kecil btn-merah" data-tolak="' + i + '">Tolak</button> ' : '') +
            (bolehNilaiMq && (r.status === 'Dinilai' || r.status === 'Divalidasi') ? '<button type="button" class="btn btn-kecil btn-hijau" data-nilai="' + i + '">Nilai</button> ' : '') +
            (bolehNilaiMq && r.status === 'Dinilai' ? '<button type="button" class="btn btn-kecil btn-hijau" data-lulus="' + i + '">Lulus</button> ' : '') +
            (r.status === 'Lulus' ? '<button type="button" class="btn btn-kecil btn-ghost" data-wisuda="' + i + '">Wisuda</button> ' : '') +
            '<button type="button" class="btn btn-kecil btn-ghost" data-detail="' + i + '">Detail</button>';
        }
        if (!rows.length) {
          h += '<div class="kosong"><div class="kosong-ikon">⌕</div><strong>Belum ada pengajuan</strong><p>Klik «Ajukan Munaqosah» untuk mendaftarkan santri, atau ubah pencarian/filter kecamatan.</p></div>';
        } else {
          h += '<div class="mq-daftar-mobil">';
          rows.forEach(function (r, i) {
            h += '<article class="mq-kartu"><div class="mq-kartu-head"><div><strong>' + esc(r.nama_santri || '-') + '</strong><br><small class="meta">' + esc(r.no_registrasi || '-') + ' · NIS ' + esc(r.nis || '-') + '</small></div>' +
              Kom.status(r.status || 'Diajukan') + '</div><p class="meta" style="margin:0 0 6px">' + esc(r.nama_unit || '-') + ' · ' + esc(r.nama_kecamatan || '—') + '</p>' +
              '<p class="meta" style="margin:0">Level ' + esc(r.level_diujikan || '-') + ' · ' + Kom.badge(r.tingkat || 'Unit', r.tingkat === 'Kota' ? 'biru' : 'amber') + '</p>' +
              '<div class="mq-kartu-aksi">' + aksiBaris(r, i) + '</div></article>';
          });
          h += '</div>';
          h += '<div class="table-wrap mq-daftar-desktop"><table class="tabel"><thead><tr><th>No. Registrasi</th><th>Santri</th><th>Unit</th><th>Kecamatan</th><th>Level</th><th>Tingkat</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
          rows.forEach(function (r, i) {
            h += '<tr><td><strong>' + esc(r.no_registrasi || '-') + '</strong></td>' +
              '<td><strong>' + esc(r.nama_santri || '-') + '</strong><br><small>NIS. ' + esc(r.nis || '-') + '</small></td>' +
              '<td>' + esc(r.nama_unit || '-') + '</td><td>' + esc(r.nama_kecamatan || '—') + '</td><td>' + esc(r.level_diujikan || '-') + '</td>' +
              '<td>' + Kom.badge(r.tingkat || 'Unit', r.tingkat === 'Kota' ? 'biru' : 'amber') + '</td>' +
              '<td>' + Kom.status(r.status || 'Diajukan') + '</td>' +
              '<td class="kolom-aksi">' + aksiBaris(r, i) + '</td></tr>';
          });
          h += '</tbody></table></div>';
        }
        h +=
          '<div class="tabel-kaki"><span>Menampilkan ' + ((st.hal - 1) * 25 + (rows.length ? 1 : 0)) + '–' + Math.min(d.total || 0, st.hal * 25) + ' dari ' + Kom.angka(d.total || 0) + ' data</span>' +
          '<div class="pagina"><button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.max(1, st.hal - 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + '>‹</button><span class="pagina-info">Hal ' + st.hal + ' / ' + Math.max(1, Math.ceil((d.total || 0) / 25)) + '</span><button type="button" class="btn btn-kecil btn-ghost" data-hal="' + (st.hal + 1) + '"' + (st.hal * 25 >= (d.total || 0) ? ' disabled' : '') + '>›</button></div></div></div>';
        Kom.gantiIsi(ctx.el, h);

        ctx.el.querySelectorAll('[data-hal]').forEach(function (b) { b.addEventListener('click', function () { st.hal = Number(b.getAttribute('data-hal')) || 1; muat(true); }); });
        ctx.on('#btn-ajukan', 'click', function () { bukaForm({}, 'tambah'); });
        function setStatus(r, status, pesan) {
          T('mq.daftar.status', { id_pendaftaran: r.id_pendaftaran, status: status }, { lengkap: true }).then(function () {
            Kom.toast(pesan || 'Status diperbarui.');
            Kom.segar(); muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        }
        ctx.on('[data-lulus]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-lulus'))];
          if (!confirm('Tandai ' + r.nama_santri + ' lulus munaqosah?')) return;
          setStatus(r, 'Lulus', 'Santri ditandai lulus.');
        });
        ctx.on('[data-wisuda]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-wisuda'))];
          if (!confirm('Tandai ' + r.nama_santri + ' hadir wisuda?')) return;
          setStatus(r, 'Wisuda', 'Status wisuda tercatat.');
        });
        ctx.on('[data-nilai]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-nilai'))];
          bukaNilai(r);
        });
        function validasiMq(r, tolak) {
          var pesan = tolak ? 'Tolak pengajuan ' + r.nama_santri + '?' : 'Validasi pengajuan ' + r.nama_santri + ' (siap di-plot ke jadwal)?';
          if (!confirm(pesan)) return;
          T('mq.daftar.validasi', { id_pendaftaran: r.id_pendaftaran, tolak: !!tolak }, { lengkap: true }).then(function () {
            Kom.toast(tolak ? 'Pengajuan ditolak.' : 'Pengajuan divalidasi kecamatan.');
            Kom.segar(); muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        }
        ctx.on('[data-validasi]', 'click', function (e, t) { validasiMq(rows[Number(t.getAttribute('data-validasi'))], false); });
        ctx.on('[data-tolak]', 'click', function (e, t) { validasiMq(rows[Number(t.getAttribute('data-tolak'))], true); });
        ctx.on('[data-detail]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-detail'))];
          Kom.modal({ judul: 'Detail Pengajuan ' + (r.no_registrasi || ''), labelOk: 'Tutup', isi:
            '<div class="detail-grid"><div><small>Santri</small><strong>' + esc(r.nama_santri) + '</strong></div><div><small>Unit</small><strong>' + esc(r.nama_unit) + '</strong></div>' +
            '<div><small>Kecamatan</small><strong>' + esc(r.nama_kecamatan) + '</strong></div><div><small>Level Diujikan</small><strong>' + esc(r.level_diujikan) + '</strong></div>' +
            '<div><small>Tingkat</small><strong>' + esc(r.tingkat) + '</strong></div><div><small>Status</small><strong>' + esc(r.status) + '</strong></div>' +
            '<div><small>Tanggal</small><strong>' + Kom.tgl(r.tanggal) + '</strong></div></div>', onOk: function (f, mk) { mk.tutup(); } });
        });
      }
      function bukaForm(dataRow, mode) {
        Kom.modal({ judul: mode === 'ubah' ? 'Ubah Pengajuan' : 'Ajukan Munaqosah', isi: Kom.form(FIELDS, dataRow || {}), labelOk: 'Simpan Pengajuan',
          onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'mq.daftar.simpan', form: FIELDS, idField: 'id_pendaftaran', payloadSimpanLain: {}, pesanSimpan: 'Pengajuan munaqosah tersimpan.' }, mode, dataRow, mk, me, function () { Kom.segar(); muat(true); });
          } });
      }
      function bukaNilai(r) {
        var isi = '<div class="form-grid"><label class="bidang"><span>Fashohah</span><input name="fashohah" type="number" min="0" max="100" value="85"/></label>' +
          '<label class="bidang"><span>Tajwid</span><input name="tajwid" type="number" min="0" max="100" value="82"/></label>' +
          '<label class="bidang"><span>Hafalan</span><input name="hafalan" type="number" min="0" max="100" value="88"/></label>' +
          '<label class="bidang"><span>Adab</span><input name="adab" type="number" min="0" max="100" value="85"/></label>' +
          '<label class="bidang"><span>Kelancaran</span><input name="kelancaran" type="number" min="0" max="100" value="82"/></label></div>' +
          '<p class="meta">Peserta: <strong>' + esc(r.nama_santri) + '</strong> (' + esc(r.no_registrasi || '') + ')</p>';
        Kom.modal({ judul: 'Input Nilai Munaqosah', isi: isi, labelOk: 'Simpan Nilai', onOk: function (form, mk) {
          var fd = new FormData(form), data = { id_pendaftaran: r.id_pendaftaran, id_jadwal: r.id_jadwal || '' };
          ['fashohah', 'tajwid', 'hafalan', 'adab', 'kelancaran'].forEach(function (k) { data[k] = Number(fd.get(k)) || 0; });
          T('mq.nilai.simpan', { data: data }, { lengkap: true }).then(function (rr) {
            var x = rr.data || {};
            mk.tutup(); Kom.toast('Nilai tersimpan — ' + x.nilai_akhir + ' (' + x.predikat + ')'); Kom.segar(); muat(true);
          }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
        } });
      }
      ctx.on('#mq-cari', 'input', debounce(function (e, t) { st.q = t.value; st.hal = 1; muat(true); }, 320));
      ctx.on('#mq-kec', 'change', function (e, t) { st.kec = t.value; st.hal = 1; muat(true); });
      return muat(false);
    }
  };

  /* ============== PLOT PESERTA ============== */
  Halaman['mq-plot'] = {
    muat: function () {
      return [
        ['mq.plot', { hal: 1, ukuran: 30 }],
        ['mq.daftar', Kom.payKecAwal({ q: '', hal: 1, ukuran: 80, status: 'Divalidasi' })],
        ['mq.jadwal', { hal: 1, ukuran: 40 }],
        ['ref.data', {}]
      ];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      var me = Sesi.me() || {};
      var bolehPlot = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      var plotRows = [];
      var pendRows = [];
      var jadwalRows = [];
      function muat(paksa) {
        return Promise.all([
          Q('mq.plot', { hal: 1, ukuran: 40 }, paksa ? { paksa: true } : undefined),
          Q('mq.daftar', Kom.payKecAwal({ q: '', hal: 1, ukuran: 120 }), paksa ? { paksa: true } : undefined),
          Q('mq.jadwal', { hal: 1, ukuran: 50 }, paksa ? { paksa: true } : undefined),
          Q('ref.data', {})
        ]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[3];
          plotRows = r[0].baris || [];
          pendRows = (r[1].baris || []).filter(function (p) {
            return ['Divalidasi', 'Diajukan'].indexOf(p.status || '') >= 0;
          });
          jadwalRows = (r[2].baris || []).filter(function (j) { return (j.status || 'Aktif') === 'Aktif'; });
          gambar();
        });
      }
      function gambar() {
        var h = Kom.kepala('Plot Peserta Munaqosah', 'Petakan peserta yang sudah divalidasi ke jadwal, ruang, dan urutan antrean ujian.', '',
          bolehPlot ? '<button type="button" class="btn btn-hijau" id="btn-plot-baru">+ Plot Peserta</button>' : '');
        h += tab('mq-plot');
        h += '<div class="kartu"><div class="kartu-kepala"><h3>Daftar plot</h3><p class="meta">Setelah plot, status pengajuan menjadi «Dijadwalkan».</p></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Santri</th><th>Registrasi</th><th>Jadwal</th><th>Ruang</th><th>Urutan</th><th>Penguji</th><th>Status</th></tr></thead><tbody>';
        if (!plotRows.length) h += '<tr><td colspan="7" class="kosong">Belum ada peserta ter-plot.</td></tr>';
        plotRows.forEach(function (r) {
          h += '<tr><td><strong>' + esc(r.nama_santri || '-') + '</strong><br><small>' + esc(r.nama_unit || '') + '</small></td>' +
            '<td>' + esc(r.no_registrasi || '-') + '</td>' +
            '<td>' + Kom.tgl(r.tanggal_jadwal) + ' ' + esc(r.jam_jadwal || '') + '<br><small>' + esc(r.lokasi || '') + '</small></td>' +
            '<td>' + esc(r.ruang || '—') + '</td><td>' + esc(r.urutan || '—') + '</td>' +
            '<td>' + esc(r.nama_munaqish || '—') + '</td><td>' + Kom.status(r.status || 'Terjadwal') + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('#btn-plot-baru', 'click', function () { bukaPlot(); });
      }
      function bukaPlot() {
        if (!jadwalRows.length) return Kom.toast('Buat jadwal penguji terlebih dahulu di tab Jadwal & Penguji.', 'galat');
        var opsiPend = pendRows.filter(function (p) { return p.status === 'Divalidasi'; });
        if (!opsiPend.length) return Kom.toast('Tidak ada peserta berstatus Divalidasi. Validasi di tab Pendaftaran dulu.', 'galat');
        var isi = '<div class="form-grid">' +
          '<label class="bidang lebar"><span>Peserta (divalidasi)</span><select name="id_pendaftaran" required>' +
          opsiPend.map(function (p) {
            return '<option value="' + esc(p.id_pendaftaran) + '">' + esc((p.nama_santri || '-') + ' · ' + (p.no_registrasi || '')) + '</option>';
          }).join('') + '</select></label>' +
          '<label class="bidang lebar"><span>Jadwal ujian</span><select name="id_jadwal" required>' +
          jadwalRows.map(function (j) {
            return '<option value="' + esc(j.id_jadwal) + '">' + esc(Kom.tgl(j.tanggal) + ' ' + (j.jam || '') + ' · ' + (j.lokasi || j.tingkat || '')) + '</option>';
          }).join('') + '</select></label>' +
          '<label class="bidang"><span>Ruang</span><input name="ruang" placeholder="A / 1 / Hall"/></label>' +
          '<label class="bidang"><span>Urutan</span><input name="urutan" type="number" min="1" value="1"/></label>' +
          '<label class="bidang lebar"><span>Penguji (opsional)</span><select name="id_munaqish"><option value="">— Ikut jadwal —</option>' +
          Kom.opsiSdm(Kom.ref).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>'; }).join('') +
          '</select></label></div>';
        Kom.modal({
          judul: 'Plot ke jadwal', isi: isi, labelOk: 'Simpan plot',
          onOk: function (form, mk) {
            var fd = new FormData(form);
            var data = {
              id_pendaftaran: fd.get('id_pendaftaran'),
              id_jadwal: fd.get('id_jadwal'),
              ruang: fd.get('ruang') || '',
              urutan: fd.get('urutan') || '',
              id_munaqish: fd.get('id_munaqish') || ''
            };
            T('mq.plot.simpan', { data: data }, { lengkap: true }).then(function () {
              mk.tutup(); Kom.toast('Peserta ter-plot ke jadwal.'); Kom.segar(); muat(true);
            }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
          }
        });
      }
      return muat(false);
    }
  };

  /* ============== JADWAL PENGUJI ============== */
  Kom.crud({
    id: 'mq-jadwal', judul: 'Munaqosah Santri', namaItem: 'Jadwal Penguji', cari: 'Cari lokasi / penguji…', tambah: 'Tambah Jadwal',
    sub: 'Penjadwalan tim munaqish kota dan lokasi ujian.', aksi: 'mq.jadwal', simpan: 'mq.jadwal.simpan',
    filter: Kom.filterKecCrud,
    bolehTambah: function (me) { return ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0; },
    kolom: [
      { key: 'tanggal', label: 'Tanggal', render: function (r) { return Kom.tgl(r.tanggal); } },
      { key: 'jam', label: 'Jam' },
      { key: 'lokasi', label: 'Lokasi' },
      { key: 'nama_kecamatan', label: 'Kecamatan', render: function (r) { return esc(r.nama_kecamatan || '—'); } },
      { key: 'tingkat', label: 'Tingkat', render: function (r) { return Kom.badge(r.tingkat || 'Unit', 'biru'); } },
      { key: 'nama_munaqish', label: 'Penguji', render: function (r) { return esc(r.nama_munaqish || '-'); } },
      { key: 'status', label: 'Status', render: function (r) { return Kom.status(r.status || 'Aktif'); } }
    ],
    form: [
      { name: 'tanggal', label: 'Tanggal', type: 'date', wajib: true, def: window.hariIni ? hariIni() : '' },
      { name: 'jam', label: 'Jam', type: 'time', wajib: true },
      { name: 'lokasi', label: 'Lokasi' },
      { name: 'tingkat', label: 'Tingkat', type: 'select', opsi: [{ v: 'Unit', t: 'Unit' }, { v: 'Kota', t: 'Kota' }], def: 'Unit' },
      { name: 'id_munaqish', label: 'Penguji', type: 'select', opsi: function (ref) { return Kom.opsiSdm(ref); }, wajib: true },
      { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Aktif', t: 'Aktif' }, { v: 'Selesai', t: 'Selesai' }], def: 'Aktif' }
    ],
    atas: function () { return tab('mq-jadwal'); },
    idField: 'id_jadwal'
  });

  /* ============== INPUT NILAI (DAFTAR NILAI) ============== */
  Kom.crud({
    id: 'mq-nilai', judul: 'Munaqosah Santri', namaItem: 'Nilai Munaqosah', cari: 'Cari santri / unit / kecamatan…', tambah: false,
    sub: 'Rekap penilaian munaqosah tingkat kota.', aksi: 'mq.nilai', simpan: 'mq.nilai.simpan',
    filter: Kom.filterKecCrud,
    kolom: [
      { key: 'nama_santri', label: 'Santri', render: function (r) { return '<strong>' + esc(r.nama_santri || '-') + '</strong><br><small>' + esc(r.nama_unit || '') + '</small>'; } },
      { key: 'nama_kecamatan', label: 'Kecamatan', render: function (r) { return esc(r.nama_kecamatan || '—'); } },
      { key: 'level_diujikan', label: 'Level' },
      { key: 'fashohah', label: 'Fashohah' }, { key: 'tajwid', label: 'Tajwid' }, { key: 'hafalan', label: 'Hafalan' }, { key: 'adab', label: 'Adab' }, { key: 'kelancaran', label: 'Kelancaran' },
      { key: 'nilai_akhir', label: 'Nilai Akhir', render: function (r) { return '<strong>' + (r.nilai_akhir || '-') + '</strong>'; } },
      { key: 'predikat', label: 'Predikat', render: function (r) { return Kom.badge(r.predikat || '-', 'hijau'); } }
    ],
    atas: function () { return tab('mq-nilai'); }
  });

})();

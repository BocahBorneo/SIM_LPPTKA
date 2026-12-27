/** Munaqosah Santri — alur menyamai modul Syahadah Guru */
(function () {
  var NAV = [
    ['mq-agenda', 'Agenda'], ['mq-daftar', 'Pendaftaran'], ['mq-plot', 'Plot Peserta'],
    ['mq-jadwal', 'Jadwal & Penguji'], ['mq-absensi', 'Absensi'], ['mq-bank', 'Soal & Pedoman'],
    ['mq-nilai', 'Input Nilai'],
    ['mq-rekap', 'Rekap Nilai'], ['mq-sertifikat', 'SKTB'], ['mq-remedial', 'Remedial & Pembinaan'], ['mq-kelulusan', 'Kelulusan & Wisuda'], ['mq-verifikasi', 'Verifikasi']
  ];
  var ROLE_KELOLA = ['super_admin', 'pengurus_kota', 'supervisi_kec'];
  var ROLE_UNIT = ROLE_KELOLA.concat(['kepala_unit', 'admin_unit']);
  var STATUS_OPSI = ['Diajukan', 'Divalidasi', 'Dijadwalkan', 'Dinilai', 'Lulus', 'Wisuda', 'Ditolak'];
  var TAHAP_ALUR = ['Diajukan', 'Divalidasi', 'Dijadwalkan', 'Dinilai', 'Lulus', 'Wisuda'];

  function tab(aktif) { return Kom.tabsMenu(aktif, NAV); }
  function kepala(judul, sub, aktif, kanan) { return Kom.kepala(judul, sub, kanan || '') + tab(aktif); }
  function bolehKelola(me) { return ROLE_KELOLA.indexOf(me && me.role) >= 0; }
  function bolehUnit(me) { return ROLE_UNIT.indexOf(me && me.role) >= 0; }
  function tanggalHariIni() {
    if (window.hariIni) return window.hariIni();
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function mqNormMetode(m) {
    if (m === 'rata' || m === 'rata-rata' || m === 'rata_rata') return 'rata';
    return 'jumlah';
  }
  function siapkan(ctx) {
    document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
    if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
  }
  function galatKartu(ctx, judul, sub, aktif, er) {
    ctx.el.innerHTML = kepala(judul, sub, aktif) + '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
  }
  function kosongKartu(judul, pesan) {
    return '<div class="kosong-kartu"><div style="text-align:center"><div class="kosong-ikon">⌕</div><strong>' + esc(judul) + '</strong><p class="meta">' + esc(pesan) + '</p></div></div>';
  }
  function selKosong(kolom, judul, pesan) {
    return '<tr><td colspan="' + kolom + '" class="kosong"><div class="kosong-ikon">⌕</div><strong>' + esc(judul) + '</strong><p>' + esc(pesan) + '</p></td></tr>';
  }
  function metaUnitSantri(r) {
    if (!r) return '';
    var u = String(r.nama_unit || '').trim();
    var k = String(r.nama_kecamatan || '').trim();
    return u && k ? u + ' • ' + k : (u || k);
  }
  function selAgendaOpsi(res) { return res ? (res.opsi || (res.data && res.data.opsi) || []) : []; }
  function alur(status) {
    var i = TAHAP_ALUR.indexOf(status);
    if (i < 0) i = 0;
    var h = '<div class="alur-status">';
    TAHAP_ALUR.forEach(function (t, k) {
      h += '<div class="alur-tahap' + (k <= i ? ' selesai' : '') + (k === i ? ' aktif' : '') + '"><span class="alur-lingkaran">' + (k < i ? '✓' : (k + 1)) + '</span><small>' + t + '</small></div>';
    });
    return h + '</div>';
  }

  Kom.crud({
    id: 'mq-agenda', judul: 'Agenda Munaqosah', sub: 'Periode pelaksanaan ujian munaqosah santri tingkat kota.',
    aksi: 'mq.agenda', simpan: 'mq.agenda.simpan', idField: 'id_agenda_mq', cari: 'Cari judul…', tambah: 'Agenda Baru',
    bolehTambah: bolehKelola, namaItem: 'Agenda', pesanSimpan: 'Agenda munaqosah tersimpan.',
    kolom: [
      { key: 'judul', label: 'Kegiatan', render: function (r) {
        return '<strong>' + esc(r.judul) + '</strong><br><small class="meta">Periode ' + esc(r.periode || '') + ' • ' + esc(String(r.jumlah_peserta || 0)) + ' santri</small>';
      } },
      { key: 'tanggal_mulai', label: 'Jadwal', render: function (r) {
        var a = esc(Kom.tgl(r.tanggal_mulai));
        return (r.tanggal_selesai && r.tanggal_selesai !== r.tanggal_mulai) ? a + ' – ' + esc(Kom.tgl(r.tanggal_selesai)) : a;
      } },
      { key: 'status', label: 'Status', render: function (r) { return Kom.status(r.status || 'Terbuka'); } }
    ],
    form: [
      { name: 'judul', label: 'Judul', lebar: true, wajib: true },
      { name: 'periode', label: 'Periode', def: String(new Date().getFullYear()), wajib: true },
      { name: 'tanggal_mulai', label: 'Mulai', type: 'date', wajib: true, def: tanggalHariIni() },
      { name: 'tanggal_selesai', label: 'Selesai', type: 'date' },
      { name: 'lokasi', label: 'Lokasi', lebar: true },
      { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Terbuka', t: 'Terbuka' }, { v: 'Berjalan', t: 'Berjalan' }, { v: 'Selesai', t: 'Selesai' }], def: 'Terbuka' }
    ],
    atas: function () { return tab('mq-agenda'); }
  });

  /* ============== PENDAFTARAN ============== */
  var FORM_PENDAFTARAN = [
    { name: 'id_agenda_mq', label: 'Agenda Munaqosah', type: 'select', opsi: function (ref) { return (ref && ref.agendaOpsi) || []; }, wajib: true, lebar: true },
    { name: 'id_santri', label: 'Santri', type: 'select', opsi: function (ref) { return (ref.santri || []).map(function (s) { return { v: s.id_santri, t: s.nama + ' — ' + (s.level || '') }; }); }, wajib: true, lebar: true },
    { name: 'level_diujikan', label: 'Level Diujikan', type: 'select', opsi: function (ref) { return Kom.opsiLevel(ref); }, wajib: true },
    { name: 'tingkat', label: 'Tingkat', type: 'select', opsi: [{ v: 'Kota', t: 'Kota (munaqish LPPTKA)' }, { v: 'Unit', t: 'Unit' }], def: 'Kota', wajib: true },
    { name: 'tanggal', label: 'Tanggal Pengajuan', type: 'date', def: tanggalHariIni() },
    { name: 'catatan', label: 'Catatan', type: 'textarea', lebar: true }
  ];

  Halaman['mq-daftar'] = {
    muat: function () {
      return [['mq.daftar', Kom.payKecAwal({ q: '', hal: 1, ukuran: 25 })], ['mq.agenda.opsi', {}], ['ref.data', {}]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var kelola = bolehKelola(me);
      var bolehTambah = bolehUnit(me);
      var st = { q: '', hal: 1, ukuran: 25, kec: '', agenda: '' };
      var rows = [], total = 0, alurTampil = 'Diajukan';
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      function muat(paksa) {
        var opt = paksa ? { paksa: true } : undefined;
        var pay = { q: st.q, hal: st.hal, ukuran: st.ukuran, id_kecamatan: st.kec, id_agenda_mq: st.agenda };
        return Promise.all([
          Q('mq.daftar', pay, opt),
          Q('mq.agenda.opsi', {}, opt),
          Q('ref.data', {}, opt)
        ]).then(function (r) {
          if (ctx.basi()) return;
          rows = (r[0] && r[0].baris) || [];
          total = (r[0] && r[0].total != null) ? r[0].total : rows.length;
          Kom.ref = Object.assign({}, r[2] || {}, { santri: (r[2] || {}).santri || [], agendaOpsi: selAgendaOpsi(r[1]) });
          alurTampil = rows[0] ? (rows[0].status || 'Diajukan') : 'Diajukan';
          gambar();
        }).catch(function (er) {
          if (!ctx.basi()) galatKartu(ctx, 'Pendaftaran Munaqosah', 'Alur: diajukan → divalidasi → dijadwalkan → dinilai → lulus → wisuda.', 'mq-daftar', er);
        });
      }
      function opsiKec() {
        return Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
        }).join('');
      }
      function gambar() {
        var h = kepala('Pendaftaran Munaqosah', 'Alur sama seperti Syahadah: agenda → daftar → validasi → plot → nilai → lulus → wisuda.', 'mq-daftar',
          bolehTambah ? '<button type="button" class="btn btn-hijau" id="btn-ajukan">+ Ajukan Munaqosah</button>' : '');
        h += '<div class="kartu"><div class="kartu-kepala"><h3>Alur Status Munaqosah</h3><span class="badge-pill hijau">Periode ' + new Date().getFullYear() + '</span></div>' + alur(alurTampil) + '</div>';
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Daftar Pengajuan</h3><p class="meta">TPA/TPQ se-Kota Tarakan</p></div><span class="badge-pill biru">Total: ' + Kom.angka(total) + '</span></div>';
        h += '<div class="toolbar"><div class="toolbar-cari"><span>⌕</span><input id="mq-cari" type="search" placeholder="Cari santri / NIS / unit / no. registrasi…" value="' + esc(st.q) + '"/></div>' +
          '<select id="mq-agenda-f" class="filter-pilih"><option value="">Semua agenda</option>' + (Kom.ref.agendaOpsi || []).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.agenda) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select>' +
          '<select id="mq-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
          '<option value="">Semua kecamatan</option>' + opsiKec() + '</select></div>';
        function aksiBaris(r, i) {
          var bisaNilai = Kom.menuAda('mq-nilai');
          return (kelola ? '<button type="button" class="btn btn-kecil btn-ghost" data-st="' + i + '">Status</button> ' : '') +
            (kelola && r.status === 'Diajukan' ? '<button type="button" class="btn btn-kecil btn-hijau" data-validasi="' + i + '">Validasi</button> ' : '') +
            (bisaNilai && (r.status === 'Divalidasi' || r.status === 'Dijadwalkan') ? '<button type="button" class="btn btn-kecil btn-hijau" data-nilai="' + i + '">Nilai</button> ' : '') +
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
          h += '<div class="table-wrap mq-daftar-desktop"><table class="tabel"><thead><tr><th>No. Registrasi</th><th>Santri</th><th>Unit</th><th>Kecamatan</th><th>Agenda</th><th>Level</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
          rows.forEach(function (r, i) {
            h += '<tr><td><strong>' + esc(r.no_registrasi || '-') + '</strong></td>' +
              '<td><strong>' + esc(r.nama_santri || '-') + '</strong><br><small>NIS. ' + esc(r.nis || '-') + '</small></td>' +
              '<td>' + esc(r.nama_unit || '-') + '</td><td>' + esc(r.nama_kecamatan || '—') + '</td><td>' + esc(r.judul_agenda || '—') + '</td><td>' + esc(r.level_diujikan || '-') + '</td>' +
              '<td>' + Kom.status(r.status || 'Diajukan') + '</td>' +
              '<td class="kolom-aksi">' + aksiBaris(r, i) + '</td></tr>';
          });
          h += '</tbody></table></div>';
        }
        h +=
          '<div class="tabel-kaki"><span>Menampilkan ' + (total ? ((st.hal - 1) * st.ukuran + 1) : 0) + '–' + Math.min(total, st.hal * st.ukuran) + ' dari ' + Kom.angka(total) + ' data</span>' +
          '<div class="pagina"><button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.max(1, st.hal - 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + '>‹</button><span class="pagina-info">Hal ' + st.hal + ' / ' + Math.max(1, Math.ceil(total / st.ukuran)) + '</span><button type="button" class="btn btn-kecil btn-ghost" data-hal="' + (st.hal + 1) + '"' + (st.hal * st.ukuran >= total ? ' disabled' : '') + '>›</button></div></div></div>';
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
        if (!(Kom.ref && Kom.ref.agendaOpsi && Kom.ref.agendaOpsi.length)) {
          Kom.toast('Buat agenda aktif di tab Agenda terlebih dahulu.', 'galat');
          return;
        }
        Kom.modal({ judul: mode === 'ubah' ? 'Ubah Pengajuan' : 'Ajukan Munaqosah', isi: Kom.form(FORM_PENDAFTARAN, dataRow || {}), labelOk: 'Simpan Pengajuan',
          onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'mq.daftar.simpan', form: FORM_PENDAFTARAN, idField: 'id_pendaftaran', payloadSimpanLain: {}, pesanSimpan: 'Pengajuan munaqosah tersimpan.' }, mode, dataRow, mk, me, function () { Kom.segar(); muat(true); });
          } });
      }
      ctx.on('#mq-cari', 'input', debounce(function (e, t) { st.q = t.value; st.hal = 1; muat(true); }, 320));
      ctx.on('#mq-kec', 'change', function (e, t) { st.kec = t.value; st.hal = 1; muat(true); });
      ctx.on('#mq-agenda-f', 'change', function (e, t) { st.agenda = t.value; st.hal = 1; muat(true); });
      ctx.on('[data-st]', 'click', function (e, t) {
        var r = rows[Number(t.getAttribute('data-st'))];
        if (!r) return;
        var ops = STATUS_OPSI.map(function (s) {
          return '<option value="' + s + '"' + (s === r.status ? ' selected' : '') + '>' + s + '</option>';
        }).join('');
        Kom.dialog({
          judul: 'Ubah status — ' + (r.nama_santri || ''),
          isi: '<label class="bidang lebar"><span>Status</span><select name="status">' + ops + '</select></label>',
          labelOk: 'Simpan',
          onOk: function (data, mk) {
            if (!data.status) { mk.galat('Pilih status.'); return; }
            if (data.status === 'Lulus' && !confirm('Tandai LULUS?')) { mk.tutup(); return; }
            return T('mq.daftar.status', { id_pendaftaran: r.id_pendaftaran, status: data.status }, { lengkap: true }).then(function () {
              mk.tutup(); Kom.toast('Status: ' + data.status); Kom.segar(); muat(true);
            });
          }
        });
      });
      ctx.on('[data-nilai]', 'click', function (e, t) {
        var r = rows[Number(t.getAttribute('data-nilai'))];
        if (r) location.hash = '#/mq-nilai?reg=' + encodeURIComponent(r.id_pendaftaran);
      });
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
      siapkan(ctx);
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
        var h = kepala('Plot Peserta Munaqosah', 'Petakan peserta yang sudah divalidasi ke jadwal, ruang, dan urutan antrean ujian.', 'mq-plot',
          bolehPlot ? '<button type="button" class="btn btn-hijau" id="btn-plot-baru">+ Plot Peserta</button>' : '');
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

  var MQ_KOMP_NILAI = [
    { key: 'fashohah', label: 'Fashohah' }, { key: 'tajwid', label: 'Tajwid' }, { key: 'hafalan', label: 'Hafalan' },
    { key: 'adab', label: 'Adab' }, { key: 'kelancaran', label: 'Kelancaran' }
  ];
  function mqHitungAkhir(d) {
    var bobot = [0.2, 0.25, 0.25, 0.15, 0.15];
    var tot = 0;
    MQ_KOMP_NILAI.forEach(function (k, i) { tot += (Number(d[k.key]) || 0) * bobot[i]; });
    return Math.round(tot * 10) / 10;
  }
  function badgeKelMq(st) {
    if (st === 'Lulus' || st === 'Wisuda') return Kom.badge(st, 'hijau');
    if (st === 'Layak lulus') return Kom.badge(st, 'biru');
    if (st === 'Perlu perbaikan') return Kom.badge(st, 'merah');
    return Kom.badge(st || 'Belum lengkap', 'abu');
  }

/* ============== BANK SOAL & PEDOMAN ============== */
  Halaman['mq-bank'] = {
    muat: function () { return [['mq.agenda', { hal: 1, ukuran: 40 }]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {}, boleh = bolehKelola(me);
      var st = { ag: (ctx.q && ctx.q.ag) || '', kat: '' };
      var bank = null, agendas = [];

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        return Q('mq.agenda', { hal: 1, ukuran: 40 }, opt).then(function (r) {
          if (ctx.basi()) return;
          agendas = (r && r.baris) || [];
          if (!st.ag && agendas[0]) st.ag = agendas[0].id_agenda_mq;
          if (!st.ag) { bank = { kategori: [] }; gambar(); return; }
          return Q('mq.bank', { id_agenda_mq: st.ag }, opt).then(function (b) {
            if (ctx.basi()) return;
            bank = b || { kategori: [] };
            if (!st.kat && bank.kategori && bank.kategori[0]) st.kat = bank.kategori[0].id_kategori;
            gambar();
          });
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Soal & Pedoman Munaqosah', '', 'mq-bank', er); });
      }

      function katAktif() {
        return (bank && bank.kategori || []).filter(function (k) { return k.id_kategori === st.kat; })[0] || null;
      }

      function bkMaksKat() {
        var el = ctx.el.querySelector('#bk-maks');
        return Number(el && el.value) || (katAktif() && katAktif().nilai_maks) || 100;
      }

      function gambar() {
        var k = katAktif();
        var kats = (bank && bank.kategori) || [];
        var h = kepala('Soal & Pedoman', 'Atur kisi-kisi penilaian dan butir indikator per kategori materi ujian (contoh: Fashohah, Tajwid).', 'mq-bank');
        h += '<div class="sh-bank-toolbar"><label class="sh-field sh-field-inline"><span class="sh-field-label">Agenda munaqosah</span>' +
          '<select id="mq-bk-ag" class="sh-input">' + agendas.map(function (a) {
            return '<option value="' + esc(a.id_agenda_mq) + '"' + (a.id_agenda_mq === st.ag ? ' selected' : '') + '>' + esc(a.judul || a.id_agenda_mq) + '</option>';
          }).join('') + '</select></label></div>';
        h += '<div class="sh-split">';
        h += '<aside class="sh-panel sh-panel-kiri"><div class="sh-panel-head"><h3 class="sh-panel-title">Kategori Materi</h3><span class="sh-count">' + kats.length + '</span></div><ul class="sh-list-kat">';
        kats.forEach(function (x, xi) {
          var akt = x.id_kategori === st.kat;
          var noUrut = Number(x.urutan) || (xi + 1);
          h += '<li><button type="button" class="sh-kat-btn' + (akt ? ' aktif' : '') + '" data-kat="' + esc(x.id_kategori) + '">' +
            '<span class="sh-kat-baris"><span class="sh-kat-urut">' + esc(String(noUrut)) + '</span><span class="sh-kat-nama">' + esc(x.nama_kategori) + '</span></span>' +
            '<span class="sh-kat-maks">maks ' + esc(String(x.nilai_maks || 100)) + '</span></button></li>';
        });
        if (boleh) h += '<li class="sh-list-aksi"><button type="button" class="btn btn-kecil btn-outline btn-block" id="sh-bk-tambah-kat">+ Kategori</button></li>';
        h += '</ul></aside>';
        h += '<div class="sh-panel sh-panel-kanan">';
        if (!k) {
          h += '<div class="sh-kosong">' + kosongKartu('Pilih agenda', boleh ? 'Tambahkan kategori materi untuk agenda ini.' : 'Belum ada kategori.') + '</div>';
        } else {
          var met = mqNormMetode(k.metode_nilai);
          var butir = k.butir && k.butir.length ? k.butir : [{ judul_butir: '', skor_maks: k.nilai_maks, teks_soal: '', id_soal: '' }];
          h += '<header class="sh-kat-header"><h2 class="sh-kat-judul">' + esc(k.nama_kategori) + '</h2></header>';
          if (boleh) {
            h += '<div class="sh-form-grid sh-form-grid-2">';
            h += '<label class="sh-field"><span class="sh-field-label">Metode nilai</span><select id="bk-metode" class="sh-input">' +
              '<option value="jumlah"' + (met === 'jumlah' ? ' selected' : '') + '>Jumlah butir</option>' +
              '<option value="rata"' + (met === 'rata' ? ' selected' : '') + '>Rata-rata butir</option></select></label>';
            h += '<label class="sh-field"><span class="sh-field-label">Nilai maksimal</span><input id="bk-maks" type="number" min="1" step="any" class="sh-input" value="' + esc(String(k.nilai_maks || 100)) + '"/></label>';
            h += '<label class="sh-field"><span class="sh-field-label">No. urut kategori</span><input id="bk-urutan" type="number" min="1" step="1" class="sh-input" value="' + esc(String(Number(k.urutan) || (kats.map(function (z) { return z.id_kategori; }).indexOf(k.id_kategori) + 1) || 1)) + '"/>' +
              '<span class="sh-hint">Kategori ditampilkan urut dari nomor terkecil (mis. Terjemahan Lafdziyah = 2).</span></label>';
            h += '</div>';
            h += '<label class="sh-field"><span class="sh-field-label">Minimal lulus</span><input id="bk-min" type="number" min="0" step="any" class="sh-input sh-input-sm" value="' + esc(String(k.min_lulus || 0)) + '"/>' +
              '<span class="sh-hint">0 = tanpa batas minimum</span></label>';
            h += '<label class="sh-field"><span class="sh-field-label">Kisi-kisi</span><textarea id="bk-kisi" class="sh-input sh-textarea" rows="5" placeholder="Pedoman / kisi-kisi penilaian…">' + esc(k.kisi_kisi || '') + '</textarea></label>';
            h += '<section class="sh-butir-seksi"><h4 class="sh-section-title">Butir penilaian</h4><div id="bk-butir-wrap">';
            butir.forEach(function (b, i) {
              h += '<article class="sh-butir-kartu" data-i="' + i + '"><div class="sh-butir-baris-atas">' +
                '<label class="sh-field sh-field-grow"><span class="sh-field-label">Judul butir</span>' +
                '<input data-f="judul" class="sh-input" placeholder="Contoh: Fashohah, Tajwid…" value="' + esc(b.judul_butir || '') + '"/></label>' +
                '<label class="sh-field sh-field-maks"><span class="sh-field-label">Skor maks</span>' +
                '<input data-f="maks" type="number" min="1" step="any" class="sh-input sh-inp-butir-maks" value="' + esc(String(b.skor_maks || k.nilai_maks || 100)) + '"/></label>' +
                '<button type="button" class="sh-butir-hapus" title="Hapus butir" data-hapus-butir="' + i + '" aria-label="Hapus">×</button></div>' +
                '<label class="sh-field"><span class="sh-field-label">Teks soal / indikator</span>' +
                '<textarea data-f="teks" class="sh-input sh-textarea sh-textarea-sm" rows="2" placeholder="Indikator penilaian atau teks soal…">' + esc(b.teks_soal || '') + '</textarea></label></article>';
            });
            h += '</div><button type="button" class="btn btn-kecil btn-outline" id="sh-bk-tambah-butir">+ Tambah Butir</button></section>';
            h += '<footer class="sh-form-footer"><p class="sh-footnote">Mengubah butir setelah ada nilai dapat mengubah hasil peserta.</p>' +
              '<button type="button" class="btn btn-hijau" id="sh-bk-simpan">Simpan Perubahan</button></footer>';
          } else {
            h += '<p class="sh-readonly-meta"><strong>' + esc(shMetodeLabel(met)) + '</strong> · Maks <strong>' + esc(String(k.nilai_maks)) + '</strong> · Lulus ≥ <strong>' + esc(String(k.min_lulus)) + '</strong></p>';
            if (k.kisi_kisi) h += '<div class="sh-kisi-baca">' + esc(k.kisi_kisi) + '</div>';
          }
          if (k.pedoman && k.pedoman.length) {
            h += '<details class="sh-details"><summary>Pedoman predikat (' + k.pedoman.length + ')</summary><ul class="sh-pedoman-list">' +
              k.pedoman.map(function (p) { return '<li><strong>' + esc(p.kriteria) + '</strong> ' + esc(String(p.skor_min)) + ' – ' + esc(String(p.skor_maks)) + '</li>'; }).join('') + '</ul></details>';
          }
        }
        h += '</div></div>';
        Kom.gantiIsi(ctx.el, h);
        ctx.el.querySelectorAll('.sh-inp-butir-maks').forEach(function (inp) {
          inp.setAttribute('max', String(bkMaksKat()));
        });
      }

      function kumpulButir() {
        var k0 = katAktif();
        if (!k0) return [];
        var maksKat = bkMaksKat();
        var arr = [];
        ctx.el.querySelectorAll('.sh-butir-kartu').forEach(function (row, idx) {
          var judul = (row.querySelector('[data-f="judul"]') || {}).value || '';
          var teks = (row.querySelector('[data-f="teks"]') || {}).value || '';
          var m = Number((row.querySelector('[data-f="maks"]') || {}).value);
          if (isNaN(m) || m <= 0) m = maksKat;
          if (m > maksKat) m = maksKat;
          var old = (k0.butir || [])[idx] || {};
          arr.push({ id_soal: old.id_soal || '', judul_butir: judul, skor_maks: m, teks_soal: teks || judul, urutan: idx + 1 });
        });
        return arr;
      }

      function terapkanBankBaru(b) {
        if (b && b.kategori) {
          bank = b;
          if (window.Data && Data.setelahTulis) Data.setelahTulis(['mq.bank'], []);
          gambar();
          return true;
        }
        return false;
      }

      ctx.on('#mq-bk-ag', 'change', function (e, t) { st.ag = t.value; st.kat = ''; bank = null; muat(true); });
      ctx.on('.sh-kat-btn', 'click', function (e, t) { st.kat = t.getAttribute('data-kat'); gambar(); });
      ctx.on('#sh-bk-tambah-kat', 'click', function () {
        var nama = prompt('Nama kategori materi:');
        if (!nama || !st.ag) return;
        var katsAda = (bank && bank.kategori) || [];
        var urutBaru = katsAda.reduce(function (m, z) { return Math.max(m, Number(z.urutan) || 0); }, 0) + 1;
        T('mq.bank.simpan', { data: { id_agenda_mq: st.ag, kategori: { nama_kategori: nama, metode_nilai: 'jumlah', nilai_maks: 100, min_lulus: 75, urutan: urutBaru } } }, { lengkap: true })
          .then(function (res) {
            Kom.toast('Kategori ditambahkan');
            var d = (res && res.data) || res;
            if (!terapkanBankBaru(d.bank)) return muat(true);
          })
          .catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      });
      ctx.on('#sh-bk-tambah-butir', 'click', function () {
        var k0 = katAktif();
        if (!k0) return;
        k0.butir = kumpulButir().concat([{ judul_butir: '', skor_maks: bkMaksKat(), teks_soal: '' }]);
        gambar();
      });
      ctx.on('[data-hapus-butir]', 'click', function (e, t) {
        e.preventDefault();
        var k0 = katAktif();
        if (!k0) return;
        var idx = Number(t.getAttribute('data-hapus-butir'));
        var list = kumpulButir();
        if (list.length <= 1) { Kom.toast('Minimal satu butir penilaian.', 'galat'); return; }
        list.splice(idx, 1);
        k0.butir = list;
        gambar();
      });
      ctx.on('#bk-maks', 'input', function () {
        var m = bkMaksKat();
        ctx.el.querySelectorAll('.sh-inp-butir-maks').forEach(function (inp) {
          inp.setAttribute('max', String(m));
          if (Number(inp.value) > m) inp.value = String(m);
        });
      });
      ctx.on('.sh-inp-butir-maks', 'change', function (e, t) {
        var m = bkMaksKat();
        if (Number(t.value) > m) { t.value = String(m); Kom.toast('Skor maks butir tidak boleh melebihi nilai maksimal kategori (' + m + ').', 'galat'); }
      });
      ctx.on('#sh-bk-simpan', 'click', function (e, t) {
        var k0 = katAktif();
        if (!k0 || !st.ag) return;
        var maks = bkMaksKat();
        var metode = (ctx.el.querySelector('#bk-metode') || {}).value || 'jumlah';
        var butir = kumpulButir();
        if (!butir.length) { Kom.toast('Tambahkan minimal satu butir penilaian.', 'galat'); return; }
        var payload = {
          id_agenda_mq: st.ag,
          id_kategori: k0.id_kategori,
          kategori: {
            id_kategori: k0.id_kategori,
            metode_nilai: metode,
            nilai_maks: maks,
            urutan: Number((ctx.el.querySelector('#bk-urutan') || {}).value) || 1,
            min_lulus: Number((ctx.el.querySelector('#bk-min') || {}).value) || 0,
            kisi_kisi: (ctx.el.querySelector('#bk-kisi') || {}).value || ''
          },
          butir: butir
        };
        t.disabled = true;
        T('mq.bank.simpan', { data: payload }, { lengkap: true }).then(function (res) {
          Kom.toast('Pedoman tersimpan');
          var d = (res && res.data) || res;
          if (!terapkanBankBaru(d.bank)) return muat(true);
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { t.disabled = false; });
      });
      return muat(false);
    }
  };

  Halaman['mq-soal'] = Halaman['mq-bank'];
  Halaman['mq-pedoman'] = Halaman['mq-bank'];

  /* ============== ABSENSI ============== */
  Halaman['mq-absensi'] = {
    muat: function () { return [['mq.agenda', { hal: 1, ukuran: 30 }], ['ref.data', {}]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var bisaTandai = bolehUnit(me);
      var st = { id: '', q: '', kec: '' }, agendas = [], ab = null;
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        return Promise.all([Q('mq.agenda', { hal: 1, ukuran: 30 }, opt), Q('ref.data', {}, opt)]).then(function (r) {
          if (ctx.basi()) return;
          agendas = (r[0] && r[0].baris) || [];
          Kom.ref = r[1] || Kom.ref;
          var ada = agendas.some(function (a) { return a.id_agenda_mq === st.id; });
          if (!ada) st.id = agendas[0] ? agendas[0].id_agenda_mq : '';
          if (!st.id) { ab = null; gambar(); return; }
          return Q('mq.absensi', { id_agenda_mq: st.id, id_kecamatan: st.kec, q: st.q }, opt).then(function (res) {
            if (ctx.basi()) return; ab = res; gambar();
          });
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Absensi Munaqosah', '', 'mq-absensi', er); });
      }
      function gambar() {
        var h = kepala('Absensi Munaqosah', 'Kehadiran santri peserta ujian per agenda (alur sama seperti Syahadah).', 'mq-absensi');
        if (!agendas.length) {
          h += '<div class="kartu">' + kosongKartu('Belum ada agenda', 'Buat agenda terlebih dahulu di tab Agenda.') + '</div>';
          Kom.gantiIsi(ctx.el, h); return;
        }
        h += '<div class="kartu"><div class="toolbar"><label class="bidang" style="flex:1;min-width:220px"><span>Agenda</span><select id="mq-ab-ag" class="filter-pilih">' +
          agendas.map(function (a) {
            return '<option value="' + esc(a.id_agenda_mq) + '"' + (a.id_agenda_mq === st.id ? ' selected' : '') + '>' + esc((a.judul || '-') + ' — ' + (a.periode || '')) + '</option>';
          }).join('') + '</select></label>' +
          '<div class="toolbar-cari"><span>⌕</span><input id="mq-ab-cari" type="search" placeholder="Cari nama / unit…" value="' + esc(st.q) + '"/></div>' +
          '<select id="mq-ab-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
          '<option value="">Semua kecamatan</option>' + Kom.opsiFilterKec(Kom.ref || {}, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select></div>';
        if (!ab) { h += '<p class="meta">Memuat absensi…</p></div>'; Kom.gantiIsi(ctx.el, h); return; }
        h += '<div class="kartu-kepala"><div><h3>Token Absensi</h3><p class="meta">Bagikan kepada petugas/santri: <strong>' + esc((ab.agenda && ab.agenda.token_absensi) || '-') + '</strong></p></div>' +
          '<span class="badge-pill hijau">Hadir ' + esc(String(ab.hadir || 0)) + ' / ' + esc(String(ab.total || 0)) + '</span></div>';
        var brs = ab.baris || [];
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Nama</th><th>Unit</th><th>Waktu</th><th>Status</th>' +
          (bisaTandai ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
        if (!brs.length) h += selKosong(bisaTandai ? 5 : 4, 'Belum ada peserta', 'Daftarkan santri pada agenda ini.');
        brs.forEach(function (r, i) {
          h += '<tr><td><strong>' + esc(r.nama || '-') + '</strong><br><small class="meta">NIS ' + esc(r.nis || '-') + '</small></td>' +
            '<td>' + esc(r.nama_unit || '-') + '<br><small class="meta">' + esc(r.nama_kecamatan || '') + '</small></td>' +
            '<td>' + esc(r.waktu_scan || '-') + '</td><td>' + Kom.badge(r.hadir ? 'Hadir' : 'Belum', r.hadir ? 'hijau' : 'amber') + '</td>' +
            (bisaTandai ? '<td class="kolom-aksi"><button type="button" class="btn btn-kecil ' + (r.hadir ? 'btn-ghost' : 'btn-hijau') + '" data-h="' + i + '">' + (r.hadir ? 'Batalkan' : '✓ Hadir') + '</button></td>' : '') +
            '</tr>';
        });
        h += '</tbody></table></div></div>';
        Kom.gantiIsi(ctx.el, h);
      }
      ctx.on('#mq-ab-ag', 'change', function (e, t) { st.id = t.value; ab = null; muat(true); });
      ctx.on('#mq-ab-cari', 'input', debounce(function (e, t) { st.q = t.value; ab = null; muat(true); }, 350));
      ctx.on('#mq-ab-kec', 'change', function (e, t) { st.kec = t.value; ab = null; muat(true); });
      ctx.on('[data-h]', 'click', function (e, t) {
        if (!ab) return;
        var r = (ab.baris || [])[Number(t.getAttribute('data-h'))];
        if (!r) return;
        t.disabled = true;
        T('mq.absensi.simpan', {
          id_agenda_mq: st.id, id_pendaftaran: r.id_pendaftaran, id_santri: r.id_santri,
          mode: r.hadir ? 'batal' : 'hadir', sumber: 'manual'
        }, { lengkap: true }).then(function () {
          Kom.toast(r.hadir ? 'Kehadiran dibatalkan.' : 'Kehadiran ' + (r.nama || '') + ' tercatat.');
          Kom.segar(); muat(true);
        }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
      });
      return muat(false);
    }
  };

  /* ============== INPUT NILAI ============== */
  Halaman['mq-nilai'] = {
    muat: function (q) {
      var pay = { hal: 1, ukuran: 50 };
      if (q && q.ag) pay.id_agenda_mq = q.ag;
      if (q && q.reg) pay.id_pendaftaran = q.reg;
      return [['mq.nilai.bootstrap', pay]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var bolehNilai = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'munaqish'].indexOf(me.role) >= 0;
      var semuaPeserta = [], agendas = [];
      var st = { reg: (ctx.q && ctx.q.reg) || '', ag: (ctx.q && ctx.q.ag) || '', q: '', kec: '', agSiap: false };
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      var nilai = null;

      function terapkanBootstrap_(boot) {
        boot = boot || {};
        agendas = (boot.agenda && boot.agenda.baris) || [];
        var ps = boot.peserta || {};
        semuaPeserta = (ps.baris || []).slice();
        nilai = boot.nilai || null;
      }
      function pesertaById(id) {
        for (var i = 0; i < semuaPeserta.length; i++) if (String(semuaPeserta[i].id_pendaftaran) === String(id)) return semuaPeserta[i];
        return null;
      }
      function saringPeserta() {
        return semuaPeserta.filter(function (p) {
          if (st.ag && String(p.id_agenda_mq) !== String(st.ag)) return false;
          if (st.kec && String(p.id_kecamatan || '') !== String(st.kec)) return false;
          if (st.q) {
            var ql = st.q.toLowerCase();
            var s = String((p.nama_santri || '') + ' ' + (p.nis || '') + ' ' + (p.nama_unit || '') + ' ' + (p.nama_kecamatan || '')).toLowerCase();
            if (s.indexOf(ql) < 0) return false;
          }
          return ['Ditolak'].indexOf(p.status || '') < 0;
        });
      }
      function sudahDinilai(p) {
        return ['Dinilai', 'Lulus', 'Wisuda'].indexOf(p.status || '') >= 0 || (p.nilai_akhir && Number(p.nilai_akhir) > 0);
      }
      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        function lanjut(boot) {
          if (ctx.basi()) return;
          terapkanBootstrap_(boot);
          if (!st.agSiap) {
            if (!st.ag && agendas[0]) st.ag = String(agendas[0].id_agenda_mq);
            st.agSiap = true;
          }
          var daftar = saringPeserta();
          if (!daftar.some(function (x) { return String(x.id_pendaftaran) === String(st.reg); })) {
            st.reg = daftar[0] ? daftar[0].id_pendaftaran : '';
          }
          gambar();
        }
        if (!refresh && ctx.muat && ctx.muat.hasil && ctx.muat.hasil[0]) return lanjut(ctx.muat.hasil[0]);
        var pay = { hal: 1, ukuran: 80, id_agenda_mq: st.ag || '', id_kecamatan: st.kec || '', id_pendaftaran: st.reg || '', q: st.q || '' };
        return Q('mq.nilai.bootstrap', pay, opt).then(lanjut)
          .catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Input Nilai Munaqosah', '', 'mq-nilai', er); });
      }
      function gambarListPeserta(daftar) {
        var h = '<div class="sh-split-kepala"><h3 class="sh-split-judul">Daftar Santri</h3><span class="sh-count">' + Kom.angka(daftar.length) + ' peserta</span></div><ul class="sh-list-peserta">';
        daftar.forEach(function (p) {
          var aktif = String(p.id_pendaftaran) === String(st.reg);
          h += '<li><button type="button" class="sh-peserta-btn' + (aktif ? ' aktif' : '') + '" data-reg="' + esc(p.id_pendaftaran) + '">' +
            '<strong>' + esc(p.nama_santri || '-') + '</strong><span class="meta">' + esc([p.nis || '', p.nama_unit || '', p.nama_kecamatan || ''].filter(Boolean).join(' • ')) + '</span>' +
            (sudahDinilai(p) ? Kom.badge('Sudah dinilai', 'hijau') : Kom.badge('Belum', 'abu')) + '</button></li>';
        });
        h += '</ul>';
        if (!daftar.length) h += '<p class="meta sh-split-kosong">Tidak ada santri pada filter ini.</p>';
        return h;
      }
      function gambar() {
        var daftar = saringPeserta();
        var h = kepala('Input Nilai Munaqosah', 'Pilih santri di kiri, isi komponen penilaian di kanan (alur seperti Syahadah).', 'mq-nilai');
        h += '<div class="kartu toolbar"><div class="toolbar-cari"><span>⌕</span><input id="mq-nq" type="search" placeholder="Cari santri / NIS / unit…" value="' + esc(st.q) + '"/></div>' +
          '<select id="mq-n-ag" class="filter-pilih"><option value="">Semua agenda</option>' +
          agendas.map(function (a) {
            return '<option value="' + esc(a.id_agenda_mq) + '"' + (String(a.id_agenda_mq) === String(st.ag) ? ' selected' : '') + '>' + esc(a.judul || '') + '</option>';
          }).join('') + '</select>' +
          '<select id="mq-n-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled' : '') + '>' +
          '<option value="">Semua kecamatan</option>' + Kom.opsiFilterKec(Kom.ref || {}, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select></div>';
        if (!semuaPeserta.length) {
          h += '<div class="kartu">' + kosongKartu('Belum ada peserta', 'Ajukan santri di menu Pendaftaran.') + '</div>';
          Kom.gantiIsi(ctx.el, h); return;
        }
        h += '<div class="sh-split"><aside class="sh-split-kiri" id="mq-nilai-kiri">' + gambarListPeserta(daftar) + '</aside><div class="sh-split-kanan">';
        var pilih = pesertaById(st.reg);
        if (pilih) {
          h += '<div class="sh-peserta-terpilih"><h2 class="sh-peserta-nama">' + esc(pilih.nama_santri || '-') + '</h2>' +
            '<p class="meta">' + esc(metaUnitSantri(pilih)) + ' · Level ' + esc(pilih.level_diujikan || '-') + '</p></div>';
        } else h += kosongKartu('Pilih santri', 'Pilih nama dari daftar kiri.');
        var def = nilai || {};
        h += '<div class="form-grid" id="mq-form-nilai">';
        MQ_KOMP_NILAI.forEach(function (k) {
          var v = def[k.key] !== undefined && def[k.key] !== '' ? def[k.key] : '';
          h += '<label class="bidang"><span>' + esc(k.label) + '</span><input type="number" min="0" max="100" step="1" class="mq-inp-nilai" data-k="' + esc(k.key) + '" value="' + esc(v === '' ? '' : String(v)) + '"' + (bolehNilai ? '' : ' disabled') + '/></label>';
        });
        h += '</div>';
        var preview = mqHitungAkhir(def);
        h += '<p class="meta" id="mq-preview-nilai">Nilai akhir sementara: <strong>' + (preview || '—') + '</strong></p>';
        if (pilih && bolehNilai) {
          h += '<div class="form-aksi"><button type="button" class="btn btn-hijau" id="mq-n-simpan">Simpan Nilai</button>' +
            '<button type="button" class="btn" id="mq-n-lanjut">Simpan &amp; Lanjut</button></div>';
        }
        h += '</div></div>';
        Kom.gantiIsi(ctx.el, h);
      }
      function kumpulNilai() {
        var data = { id_pendaftaran: st.reg };
        var adaIsi = false;
        ctx.el.querySelectorAll('.mq-inp-nilai').forEach(function (inp) {
          var k = inp.getAttribute('data-k');
          if (inp.value !== '') { data[k] = Number(inp.value) || 0; adaIsi = true; }
        });
        return adaIsi ? data : null;
      }
      function refreshPreview() {
        var d = kumpulNilai() || {};
        var el = ctx.el.querySelector('#mq-preview-nilai');
        if (el) el.innerHTML = 'Nilai akhir sementara: <strong>' + (mqHitungAkhir(d) || '—') + '</strong>';
      }
      function simpan(lanjut) {
        var data = kumpulNilai();
        if (!data || !data.id_pendaftaran) { Kom.toast('Isi minimal satu komponen nilai.', 'galat'); return; }
        T('mq.nilai.simpan', { data: data }, { lengkap: true }).then(function (rr) {
          var x = (rr && rr.data) || rr || {};
          Kom.toast('Nilai tersimpan — ' + (x.nilai_akhir || '-') + ' (' + (x.predikat || '') + ')');
          if (window.Data && Data.setelahTulis) Data.setelahTulis(['mq.nilai', 'mq.nilai.bootstrap', 'mq.daftar', 'mq.rekap', 'mq.rekap.bootstrap'], []);
          if (lanjut) {
            var daftar = saringPeserta();
            var idx = daftar.findIndex(function (p) { return String(p.id_pendaftaran) === String(st.reg); });
            if (idx >= 0 && daftar[idx + 1]) { st.reg = daftar[idx + 1].id_pendaftaran; nilai = null; return muat(true); }
            Kom.toast('Sudah santri terakhir pada filter ini.', 'info');
          }
          return muat(true);
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      }
      ctx.on('#mq-nq', 'input', debounce(function (e, t) { st.q = t.value; muat(true); }, 300));
      ctx.on('#mq-n-ag', 'change', function (e, t) { st.ag = t.value; st.agSiap = true; st.reg = ''; nilai = null; muat(true); });
      ctx.on('#mq-n-kec', 'change', function (e, t) { st.kec = t.value; st.reg = ''; nilai = null; muat(true); });
      ctx.on('.sh-peserta-btn', 'click', function (e, t) {
        var id = t.getAttribute('data-reg');
        if (!id || id === st.reg) return;
        st.reg = id; nilai = null; muat(true);
      });
      ctx.on('.mq-inp-nilai', 'input', refreshPreview);
      ctx.on('#mq-n-simpan', 'click', function () { simpan(false); });
      ctx.on('#mq-n-lanjut', 'click', function () { simpan(true); });
      return Q('ref.data', {}).then(function (r) { Kom.ref = r || Kom.ref; return muat(false); });
    }
  };

  /* ============== REKAP NILAI ============== */
  Halaman['mq-rekap'] = {
    muat: function (q) {
      var pay = {};
      if (q && q.ag) pay.id_agenda_mq = q.ag;
      return [['mq.rekap.bootstrap', pay]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var st = { q: '', ag: (ctx.q && ctx.q.ag) || '', kec: '', kel: '' };
      var rows = [], perKec = [], ringkasan = null, agendas = [];
      function terapkan(boot) {
        boot = boot || {};
        agendas = (boot.agenda && boot.agenda.baris) || [];
        var r = boot.rekap || {};
        rows = (r.baris || []).slice();
        perKec = r.per_kecamatan || [];
        ringkasan = r.ringkasan || null;
        if (boot.id_agenda_mq && !st.ag) st.ag = boot.id_agenda_mq;
        if (st.kec) rows = rows.filter(function (x) { return String(x.nama_kecamatan || '') === st.kec; });
        if (st.kel) rows = rows.filter(function (x) { return String(x.status_kelulusan || '') === st.kel; });
        if (st.q) {
          var ql = st.q.toLowerCase();
          rows = rows.filter(function (x) {
            return String((x.nama_santri || '') + ' ' + (x.no_registrasi || '') + ' ' + (x.nama_unit || '')).toLowerCase().indexOf(ql) >= 0;
          });
        }
      }
      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        function selesai(boot) { if (ctx.basi()) return; terapkan(boot); gambar(); }
        if (!refresh && ctx.muat && ctx.muat.hasil && ctx.muat.hasil[0]) return selesai(ctx.muat.hasil[0]);
        var pay = { q: st.q };
        if (st.ag) pay.id_agenda_mq = st.ag;
        return Q('mq.rekap.bootstrap', pay, opt).then(selesai)
          .catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Rekap Nilai Munaqosah', '', 'mq-rekap', er); });
      }
      function gambar() {
        var h = kepala('Rekap Nilai Munaqosah', 'Ringkasan nilai & kelulusan per agenda dan kecamatan.', 'mq-rekap');
        h += '<div class="kartu toolbar"><div class="toolbar-cari"><span>⌕</span><input id="mq-rq" type="search" placeholder="Nama / no. registrasi…" value="' + esc(st.q) + '"/></div>' +
          '<select id="mq-r-ag" class="filter-pilih"><option value="">Semua agenda</option>' + agendas.map(function (a) {
            return '<option value="' + esc(a.id_agenda_mq) + '"' + (a.id_agenda_mq === st.ag ? ' selected' : '') + '>' + esc(a.judul || '') + '</option>';
          }).join('') + '</select>' +
          '<select id="mq-r-kec" class="filter-pilih"><option value="">Semua kecamatan</option>' +
          perKec.map(function (k) { return '<option' + (st.kec === k.kecamatan ? ' selected' : '') + '>' + esc(k.kecamatan) + '</option>'; }).join('') + '</select>' +
          '<select id="mq-r-kel" class="filter-pilih"><option value="">Semua status</option>' +
          ['Lulus', 'Wisuda', 'Layak lulus', 'Perlu perbaikan', 'Belum lengkap'].map(function (s) {
            return '<option value="' + s + '"' + (st.kel === s ? ' selected' : '') + '>' + s + '</option>';
          }).join('') + '</select></div>';
        if (ringkasan && ringkasan.total_pendaftar) {
          h += '<div class="kpi-grid">' +
            '<article class="kpi k1"><small>Terdaftar</small><h3>' + Kom.angka(ringkasan.total_pendaftar) + '</h3></article>' +
            '<article class="kpi k2"><small>Nilai lengkap</small><h3>' + Kom.angka(ringkasan.nilai_lengkap || 0) + '</h3></article>' +
            '<article class="kpi k3"><small>Rata-rata</small><h3>' + (ringkasan.rata_rata || '—') + '</h3></article>' +
            '<article class="kpi k5"><small>Lulus / Wisuda</small><h3>' + Kom.angka(ringkasan.lulus || 0) + ' / ' + Kom.angka(ringkasan.wisuda || 0) + '</h3></article></div>';
        }
        if (perKec.length) {
          h += '<div class="kartu"><h3>Ringkas per kecamatan</h3><div class="table-wrap"><table class="tabel tabel-padat"><thead><tr><th>Kecamatan</th><th>Peserta</th><th>Rata-rata</th></tr></thead><tbody>';
          perKec.forEach(function (k) {
            h += '<tr><td><strong>' + esc(k.kecamatan) + '</strong></td><td>' + esc(k.jumlah) + '</td><td><b>' + esc(k.rata_rata ? String(k.rata_rata) : '—') + '</b></td></tr>';
          });
          h += '</tbody></table></div></div>';
        }
        h += '<div class="kartu"><div class="table-wrap"><table class="tabel tabel-padat"><thead><tr><th>No</th><th>Santri</th><th>Unit</th><th>Kecamatan</th>';
        MQ_KOMP_NILAI.forEach(function (k) { h += '<th>' + esc(k.label) + '</th>'; });
        h += '<th>Akhir</th><th>Predikat</th><th>Status</th></tr></thead><tbody>';
        if (!rows.length) h += selKosong(10, 'Belum ada data', '');
        rows.forEach(function (x, i) {
          h += '<tr><td>' + (i + 1) + '</td><td><strong>' + esc(x.nama_santri || '-') + '</strong></td><td>' + esc(x.nama_unit || '-') + '</td><td>' + esc(x.nama_kecamatan || '—') + '</td>';
          MQ_KOMP_NILAI.forEach(function (k) { h += '<td>' + esc(x[k.key] !== undefined && x[k.key] !== '' ? String(x[k.key]) : '—') + '</td>'; });
          h += '<td><b>' + esc(x.nilai_akhir ? String(x.nilai_akhir) : '—') + '</b></td><td>' + esc(x.predikat || '—') + '</td><td>' + badgeKelMq(x.status_kelulusan) + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        Kom.gantiIsi(ctx.el, h);
      }
      ctx.on('#mq-rq', 'input', debounce(function (e, t) { st.q = t.value; muat(true); }, 350));
      ctx.on('#mq-r-ag', 'change', function (e, t) { st.ag = t.value; muat(true); });
      ctx.on('#mq-r-kec', 'change', function (e, t) { st.kec = t.value; gambar(); });
      ctx.on('#mq-r-kel', 'change', function (e, t) { st.kel = t.value; gambar(); });
      return muat(false);
    }
  };

  /* ============== KELULUSAN & WISUDA ============== */
  Halaman['mq-kelulusan'] = {
    muat: function () { return [['mq.agenda', { hal: 1, ukuran: 30 }], ['ref.data', {}]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var kelola = bolehKelola(me);
      var st = { ag: '', q: '', kec: '' }, agendas = [], rows = [];
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        return Promise.all([
          Q('mq.agenda', { hal: 1, ukuran: 30 }, opt),
          Q('mq.rekap', { id_agenda_mq: st.ag, id_kecamatan: st.kec, q: st.q }, opt)
        ]).then(function (r) {
          if (ctx.basi()) return;
          agendas = (r[0] && r[0].baris) || [];
          if (!st.ag && agendas[0]) st.ag = agendas[0].id_agenda_mq;
          var brs = (r[1] && r[1].baris) || [];
          rows = brs.filter(function (x) {
            return ['Dinilai', 'Lulus', 'Wisuda'].indexOf(x.status || '') >= 0 || Number(x.nilai_akhir) > 0;
          });
          gambar();
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Kelulusan & Wisuda', '', 'mq-kelulusan', er); });
      }
      function setStatus(r, status, pesan) {
        T('mq.daftar.status', { id_pendaftaran: r.id_pendaftaran, status: status }, { lengkap: true }).then(function () {
          Kom.toast(pesan); Kom.segar(); muat(true);
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      }
      function gambar() {
        var h = kepala('Kelulusan & Wisuda', 'Tandai santri lulus munaqosah dan hadir wisuda (setelah nilai lengkap).', 'mq-kelulusan');
        h += '<div class="kartu toolbar"><div class="toolbar-cari"><span>⌕</span><input id="mq-kq" type="search" placeholder="Cari santri…" value="' + esc(st.q) + '"/></div>' +
          '<select id="mq-k-ag" class="filter-pilih">' + agendas.map(function (a) {
            return '<option value="' + esc(a.id_agenda_mq) + '"' + (a.id_agenda_mq === st.ag ? ' selected' : '') + '>' + esc(a.judul || '') + '</option>';
          }).join('') + '</select></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Santri</th><th>Nilai</th><th>Predikat</th><th>Status</th>' +
          (kelola ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
        if (!rows.length) h += selKosong(kelola ? 5 : 4, 'Belum ada santri siap kelulusan', 'Lengkapi nilai di menu Input Nilai.');
        rows.forEach(function (r, i) {
          h += '<tr><td><strong>' + esc(r.nama_santri || '-') + '</strong><br><small class="meta">' + esc(r.no_registrasi || '') + ' · ' + esc(r.nama_unit || '') + '</small></td>' +
            '<td>' + esc(r.nilai_akhir ? String(r.nilai_akhir) : '—') + '</td><td>' + esc(r.predikat || '—') + '</td><td>' + Kom.status(r.status || '-') + '</td>' +
            (kelola ? '<td class="kolom-aksi">' +
              (r.status !== 'Lulus' && r.status !== 'Wisuda' ? '<button type="button" class="btn btn-kecil btn-hijau" data-lulus="' + i + '">Lulus</button> ' : '') +
              (r.status === 'Lulus' ? '<button type="button" class="btn btn-kecil btn-hijau" data-wisuda="' + i + '">Wisuda</button> ' : '') +
              '</td>' : '') + '</tr>';
        });
        h += '</tbody></table></div>';
        Kom.gantiIsi(ctx.el, h);
      }
      ctx.on('#mq-k-ag', 'change', function (e, t) { st.ag = t.value; muat(true); });
      ctx.on('#mq-kq', 'input', debounce(function (e, t) { st.q = t.value; muat(true); }, 320));
      ctx.on('[data-lulus]', 'click', function (e, t) {
        var r = rows[Number(t.getAttribute('data-lulus'))];
        if (r && confirm('Tandai ' + (r.nama_santri || 'santri') + ' LULUS munaqosah?')) setStatus(r, 'Lulus', 'Status lulus tercatat.');
      });
      ctx.on('[data-wisuda]', 'click', function (e, t) {
        var r = rows[Number(t.getAttribute('data-wisuda'))];
        if (r && confirm('Tandai ' + (r.nama_santri || 'santri') + ' hadir WISUDA?')) setStatus(r, 'Wisuda', 'Status wisuda tercatat.');
      });
      return muat(false);
    }
  };

  Halaman['mq-verifikasi'] = {
    muat: function () { return []; },
    render: function (ctx) {
      siapkan(ctx);
      if (typeof window.renderVerifikasiUmum === 'function') return window.renderVerifikasiUmum(ctx, { modul: 'munaqosah' });
      location.hash = '#/verifikasi-dok';
    }
  };


  /* ============== SKTB / SERTIFIKAT LULUS ============== */
  var MQ_STATUS_SKTB = {
    '': 'Belum ada draf',
    'Draf': 'Draf',
    'Sementara': 'SKTB Sementara',
    'Menunggu terbit': 'Menunggu terbit',
    'Terbit': 'Terbit'
  };
  function mqStatusSktbBadge(st) {
    var s = String(st || '');
    if (s === 'Terbit') return Kom.badge('Terbit', 'hijau');
    if (s === 'Sementara' || s === 'Menunggu terbit') return Kom.badge(MQ_STATUS_SKTB[s] || s, 'amber');
    if (s === 'Draf') return Kom.badge('Draf', 'biru');
    return Kom.badge('Belum ada draf', 'abu');
  }
  function mqOpsiAgenda(ag) {
    return '<option value="">— Semua agenda —</option>' + (ag || []).map(function (a) {
      return '<option value="' + esc(a.id_agenda_mq) + '">' + esc(a.judul || a.id_agenda_mq) + ' (' + esc(a.periode || '—') + ')</option>';
    }).join('');
  }
  function mqOpsiKec(me, aktif) {
    return Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
      return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(aktif) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
    }).join('');
  }
  function mqPillsKec(me, aktif) {
    var out = '<div class="tab-pill mq-sk-pills no-print" role="tablist" aria-label="Filter kecamatan">';
    Kom.opsiFilterKec(Kom.ref, me).forEach(function (o) {
      out += '<button type="button" class="tab-tombol' + (String(o.v) === String(aktif) ? ' aktif' : '') + '" data-mq-kec="' + esc(o.v) + '">' + esc(o.v ? o.t : 'Semua') + '</button>';
    });
    return out + '</div>';
  }
  /** Gambar pratinjau kecil (data URL / URL) untuk template munaqosah. */
  function mqKompresGambar_(file, maxW, ok, gagal) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, max = maxW || 1680;
        if (w > max) { h = Math.round(h * max / w); w = max; }
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        var mime = String(file.type || '').indexOf('png') >= 0 ? 'image/png' : 'image/jpeg';
        try { ok(cv.toDataURL(mime, mime === 'image/png' ? 0.92 : 0.85)); } catch (e) { gagal(e); }
      };
      img.onerror = function () { gagal(new Error('Gambar tidak valid.')); };
      img.src = fr.result;
    };
    fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
    fr.readAsDataURL(file);
  }
  function mqKembaliKe(active, q) {
    var hash = Router._hashPath(active, q || {});
    if (location.hash === hash) { Router.segarkanDiam(); return; }
    Router.navigasi(active, q || {});
  }

  Halaman['mq-sertifikat'] = {
    muat: function (q) {
      var pay = { id_agenda_mq: (q && (q.agenda || q.id_agenda_mq)) || '', mode: 'semua' };
      var me = (window.Sesi && Sesi.me && Sesi.me()) || {};
      if (q && (q.kec || q.id_kecamatan)) pay.id_kecamatan = q.kec || q.id_kecamatan;
      else if (me.role === 'supervisi_kec' && me.id_kecamatan) pay.id_kecamatan = String(me.id_kecamatan);
      return [['mq.sktb', pay], ['mq.agenda', { hal: 1, ukuran: 40 }], ['ref.data', {}]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var kosong = [];
      var st = {
        agenda: String((ctx.q && (ctx.q.agenda || ctx.q.id_agenda_mq)) || ''),
        kec: (function () {
          var u = ctx.q && (ctx.q.kec || ctx.q.id_kecamatan);
          if (u) return String(u);
          if (me.role === 'supervisi_kec' && me.id_kecamatan) return String(me.id_kecamatan);
          return '';
        })(),
        q: '',
        baris: [],
        ringkas: {},
        agendas: []
      };

      function bacaDari(d) {
        d = d || {};
        st.baris = d.baris || [];
        st.ringkas = d.ringkas || {};
      }
      function muat(paksa) {
        var pay = { id_agenda_mq: st.agenda, mode: 'semua' };
        if (st.kec) pay.id_kecamatan = st.kec;
        return Q('mq.sktb', pay, paksa ? { paksa: true } : undefined).then(function (d) {
          if (ctx.basi()) return;
          bacaDari(d);
          gambar();
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'SKTB / Sertifikat Lulus', 'Terbitkan draf dari nilai; pengurus kota konfirmasi TERBIT.', 'mq-sertifikat', er); });
      }
      function saring(rows) {
        if (!st.q) return rows;
        var ql = st.q.toLowerCase();
        return rows.filter(function (r) {
          return String((r.nama_santri || '') + ' ' + (r.nomor_induk || '') + ' ' + (r.nama_unit || '') + ' ' + (r.nomor_sktb || '')).toLowerCase().indexOf(ql) >= 0;
        });
      }
      var kelola = bolehKelola(me);
      var admin = (function () { var rs = (me.roles || [me.role]); return rs.indexOf('super_admin') >= 0 || rs.indexOf('pengurus_kota') >= 0; })();
      var bolehTpl = kelola && Kom.menuAda('doc-naskah');
      function gambar() {
        var kanan = kelola
          ? (bolehTpl ? '<button type="button" class="btn btn-hijau btn-kecil" id="mq-sk-tpl">Studio template SKTB</button> ' : '') +
            '<button type="button" class="btn btn-ghost btn-kecil" id="mq-sk-arsip">Arsip dokumen</button>'
          : '';
        var h = kepala('SKTB / Sertifikat Lulus', 'Draf SKTB dari nilai; peserta lulus bersyarat mendapat SKTB Sementara; pengurus kota mengonfirmasi TERBIT.', 'mq-sertifikat', kanan);
        h += mqPillsKec(me, st.kec);
        h += '<div class="kartu mq-sk-filter"><div class="filter-deret">' +
          '<select id="mq-sk-ag" class="filter-pilih" aria-label="Agenda">' + mqOpsiAgenda(st.agendas) + '</select>' +
          '<select id="mq-sk-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + ' aria-label="Kecamatan">' + mqOpsiKec(me, st.kec) + '</select>' +
          '<div class="toolbar-cari"><span>⌕</span><input id="mq-sk-q" type="search" placeholder="Cari nama / NIS / unit / nomor SKTB…" value="' + esc(st.q) + '"/></div>' +
          '</div></div>';
        var agel = ctx.el.querySelector('#mq-sk-ag');
        if (agel) agel.value = st.agenda;
        var r = st.ringkas || {};
        h += '<div class="kpi-grid mq-sk-kpi">' +
          '<article class="kpi k1"><div class="kpi-atas"><span></span><span class="kpi-ikon">∑</span></div><h3>' + Kom.angka(r.total || 0) + '</h3><small>Peserta siap SKTB</small></article>' +
          '<article class="kpi k2"><div class="kpi-atas"><span></span><span class="kpi-ikon">✎</span></div><h3>' + Kom.angka(r.draft || 0) + '</h3><small>Draf</small></article>' +
          '<article class="kpi k4"><div class="kpi-atas"><span></span><span class="kpi-ikon">◔</span></div><h3>' + Kom.angka(r.sementara || 0) + '</h3><small>SKTB Sementara</small></article>' +
          '<article class="kpi k3"><div class="kpi-atas"><span></span><span class="kpi-ikon">⏳</span></div><h3>' + Kom.angka(r.menunggu_terbit || 0) + '</h3><small>Menunggu terbit</small></article>' +
          '<article class="kpi k5"><div class="kpi-atas"><span></span><span class="kpi-ikon">✓</span></div><h3>' + Kom.angka(r.terbit || 0) + '</h3><small>Terbit</small></article>' +
          '</div>';
        var rows = saring(st.baris);
        if (!rows.length) {
          h += kosongKartu('Belum ada peserta siap SKTB', st.agenda ? 'Tidak ada santri yang memenuhi syarat SKTB pada filter ini.' : 'Lengkapi nilai di menu Input Nilai, lalu buka SKTB.');
        } else {
          h += '<div class="kartu"><div class="table-wrap"><table class="tabel tabel-padat"><thead><tr>' +
            '<th>Santri</th><th>Unit</th><th>Nilai</th><th>Predikat</th><th>Status SKTB</th><th>Dokumen</th>' +
            ((kelola) ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
          rows.forEach(function (b, i) {
            var dok = b.nomor_sktb || '—';
            h += '<tr><td><strong>' + esc(b.nama_santri || '-') + '</strong><br/><small class="meta">' + esc(b.nomor_induk || '-') + ' · ' + esc(b.nama_unit || '-') + ' · ' + esc(b.nama_kecamatan || '—') + '</small></td>' +
              '<td>' + esc(b.nama_unit || '-') + '</td>' +
              '<td><b>' + esc(b.nilai_akhir !== '' && b.nilai_akhir !== undefined ? b.nilai_akhir : '—') + '</b></td>' +
              '<td>' + esc(b.predikat || '—') + (b.label_sementara ? '<br/><span class="badge-pill amber">' + esc(b.label_sementara) + '</span>' : '') + '</td>' +
              '<td>' + mqStatusSktbBadge(b.status_sktb) + '</td>' +
              '<td>' + esc(dok) + '</td>';
            if (kelola) {
              h += '<td class="kolom-aksi">';
              if (b.id_dokumen_sktb) h += '<button type="button" class="btn btn-kecil btn-ghost" data-mq-sk-lihat="' + esc(b.id_dokumen_sktb) + '">Lihat</button> ';
              if (b.boleh_draft) h += '<button type="button" class="btn btn-kecil btn-ghost" data-mq-sk-draf="' + esc(b.id_pendaftaran) + '">' + (b.status_sktb === 'Sementara' ? 'Draf SKTB Sementara' : (b.id_dokumen_sktb ? 'Draf ulang' : 'Buat draf')) + '</button> ';
              if (admin && b.boleh_terbit) h += '<button type="button" class="btn btn-kecil btn-hijau" data-mq-sk-terbit="' + esc(b.id_pendaftaran) + '">Terbitkan</button>';
              h += '</td>';
            }
            h += '</tr>';
          });
          h += '</tbody></table></div><p class="meta mq-sk-catatan">SKTB Sementara otomatis untuk peserta <strong>Lulus Bersyarat</strong> (menunggu nilai remedial). Setelah remedial lulus, buka tab <strong>Remedial &amp; Pembinaan → Terbit SKTB Hasil Remedial</strong>.</p></div>';
        }
        Kom.gantiIsi(ctx.el, h);
        var ag2 = ctx.el.querySelector('#mq-sk-ag');
        if (ag2) ag2.value = st.agenda;

      }
      var terikat = false;
      function ikat() {
        if (terikat) return;
        terikat = true;
        function cari(id) { return st.baris.filter(function (x) { return String(x.id_pendaftaran) === String(id); })[0]; }
        function nav() { var q = {}; if (st.agenda) q.agenda = st.agenda; if (st.kec) q.kec = st.kec; mqKembaliKe('mq-sertifikat', q); }
        ctx.on('[data-mq-kec]', 'click', function (e, t) {
          var v = t.getAttribute('data-mq-kec') || '';
          if (String(st.kec) === v) return;
          st.kec = v; nav();
        });
        ctx.on('#mq-sk-ag', 'change', function (e, t) { st.agenda = t.value; nav(); });
        ctx.on('#mq-sk-kec', 'change', function (e, t) { st.kec = t.value; nav(); });
        ctx.on('#mq-sk-q', 'input', debounce(function (e, t) { st.q = t.value; gambar(); }, 250));
        if (bolehTpl) ctx.on('#mq-sk-tpl', 'click', function () { location.hash = '#/doc-naskah?tpl=TPL-MQ-SKTB'; });
        ctx.on('#mq-sk-arsip', 'click', function () { location.hash = '#/doc-arsip'; });
        ctx.on('[data-mq-sk-lihat]', 'click', function (e, t) {
          var id = t.getAttribute('data-mq-sk-lihat');
          if (id) location.hash = '#/doc-cetak?id=' + encodeURIComponent(id);
        });
        ctx.on('[data-mq-sk-draf]', 'click', function (e, t) {
          var b = cari(t.getAttribute('data-mq-sk-draf'));
          if (!b) return;
          var prestasi = '';
          if (b.status_kelulusan === 'Lulus') {
            var p = window.prompt('Catatan prestasi pada SKTB (opsional):', b.prestasi_sktb || b.predikat || 'Cukup');
            if (p === null) return;
            prestasi = p;
          }
          t.disabled = true;
          T('mq.sktb.draf', { id_pendaftaran: b.id_pendaftaran, prestasi: prestasi }, { lengkap: true })
            .then(function (res) {
              Kom.toast('Draf SKTB dibuat' + (res && res.nomor ? ': ' + res.nomor : '') + '.', 'sukses');
              Kom.segar();
              return muat(true);
            })
            .catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); t.disabled = false; });
        });
        ctx.on('[data-mq-sk-terbit]', 'click', function (e, t) {
          var b = cari(t.getAttribute('data-mq-sk-terbit'));
          if (!b) return;
          if (!confirm('Terbitkan SKTB untuk ' + (b.nama_santri || 'santri') + '? Status menjadi TERBIT dan tidak dapat diubah kembali.')) return;
          t.disabled = true;
          T('mq.sktb.terbit', { id_pendaftaran: b.id_pendaftaran }, { lengkap: true })
            .then(function () { Kom.toast('SKTB diterbitkan.', 'sukses'); Kom.segar(); return muat(true); })
            .catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); t.disabled = false; });
        });
      }

      var paket = ctx.muat && ctx.muat.hasil;
      if (paket && paket.length >= 1) {
        Kom.ref = paket[2] || Kom.ref || {};
        var agDari = paket[1] || {};
        st.agendas = (agDari && agDari.baris) || [];
        bacaDari(paket[0]);
        gambar();
        ikat();
        return Promise.resolve();
      }
      return Promise.all([Q('mq.sktb', {}), Q('mq.agenda', { hal: 1, ukuran: 40 }), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        Kom.ref = r[2] || {};
        st.agendas = (r[1] && r[1].baris) || [];
        bacaDari(r[0]);
        gambar();
        ikat();
      }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'SKTB / Sertifikat Lulus', '', 'mq-sertifikat', er); });
    }
  };

  /* ============== REMEDIAL & PEMBINAAN ============== */
  Halaman['mq-remedial'] = {
    muat: function (q) {
      var pay = { id_agenda_mq: (q && (q.agenda || q.id_agenda_mq)) || '', mode: 'semua' };
      var me = (window.Sesi && Sesi.me && Sesi.me()) || {};
      if (q && (q.kec || q.id_kecamatan)) pay.id_kecamatan = q.kec || q.id_kecamatan;
      else if (me.role === 'supervisi_kec' && me.id_kecamatan) pay.id_kecamatan = String(me.id_kecamatan);
      return [['mq.sktb', pay], ['mq.agenda', { hal: 1, ukuran: 40 }], ['ref.data', {}], ['mq.remedial.pan', {}]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var st = {
        agenda: String((ctx.q && (ctx.q.agenda || ctx.q.id_agenda_mq)) || ''),
        kec: (function () {
          var u = ctx.q && (ctx.q.kec || ctx.q.id_kecamatan);
          if (u) return String(u);
          if (me.role === 'supervisi_kec' && me.id_kecamatan) return String(me.id_kecamatan);
          return '';
        })(),
        baris: [],
        agendas: [],
        ringkas: {}
      };
      var pan = { peserta: [], jumlah: 0, min2: 65 };

      function bacaDari(d, p) {
        d = d || {};
        st.baris = d.baris || [];
        st.ringkas = d.ringkas || {};
        pan = p || { peserta: [], jumlah: 0, min2: 65 };
      }
      function muat(paksa) {
        var pay = { id_agenda_mq: st.agenda, mode: 'semua' };
        if (st.kec) pay.id_kecamatan = st.kec;
        var opt = paksa ? { paksa: true } : undefined;
        return Promise.all([
          Q('mq.sktb', pay, opt),
          Q('mq.remedial.pan', {}, opt)
        ]).then(function (r) {
          if (ctx.basi()) return;
          bacaDari(r[0], r[1]);
          gambar();
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Surat Remedial & Pembinaan', '', 'mq-remedial', er); });
      }
      var kelola = bolehKelola(me);
      var admin = (function () { var rs = (me.roles || [me.role]); return rs.indexOf('super_admin') >= 0 || rs.indexOf('pengurus_kota') >= 0; })();
      var bolehTpl = kelola && Kom.menuAda('doc-naskah');
      function gambar() {
        var kanan = kelola
          ? (bolehTpl ? '<button type="button" class="btn btn-ghost btn-kecil" id="mq-rm-tpl">Template surat</button> ' : '') +
            '<button type="button" class="btn btn-ghost btn-kecil" id="mq-rm-arsip">Arsip dokumen</button>'
          : '';
        var h = kepala('Surat Remedial & Pembinaan', 'Pembinaan untuk peserta yang belum lulus tahap 1 (bacaan/tajwid); remedial untuk lulus bersyarat (kategori tahap 2 di bawah minimal).', 'mq-remedial', kanan);
        h += mqPillsKec(me, st.kec);
        h += '<div class="kartu mq-sk-filter"><div class="filter-deret">' +
          '<select id="mq-rm-ag" class="filter-pilih" aria-label="Agenda">' + mqOpsiAgenda(st.agendas) + '</select>' +
          '<select id="mq-rm-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + ' aria-label="Kecamatan">' + mqOpsiKec(me, st.kec) + '</select>' +
          '</div></div>';

        var rows = st.baris;
        var rem = rows.filter(function (r) { return r.status_kelulusan === 'Lulus Bersyarat'; });
        var bem = rows.filter(function (r) { return r.status_kelulusan === 'Pembinaan'; });
        h += '<div class="kpi-grid mq-sk-kpi">' +
          '<article class="kpi k4"><div class="kpi-atas"><span></span><span class="kpi-ikon">✎</span></div><h3>' + Kom.angka(rem.length) + '</h3><small>Remedial (Lulus Bersyarat)</small></article>' +
          '<article class="kpi k3"><div class="kpi-atas"><span></span><span class="kpi-ikon">»</span></div><h3>' + Kom.angka(bem.length) + '</h3><small>Pembinaan (gagal tahap 1)</small></article>' +
          '<article class="kpi k1"><div class="kpi-atas"><span></span><span class="kpi-ikon">↻</span></div><h3>' + Kom.angka(pan.jumlah || 0) + '</h3><small>Siap terbit SKTB hasil remedial</small></article>' +
          '</div>';

        h += '<div class="kartu"><div class="kartu-kepala"><h3>1. Remedial — peserta Lulus Bersyarat</h3><span class="badge-pill biru">' + rem.length + ' peserta</span></div>';
        if (!rem.length) {
          h += '<p class="meta">Tidak ada peserta lulus bersyarat pada filter ini.</p>';
        } else {
          h += '<div class="table-wrap"><table class="tabel tabel-padat"><thead><tr><th>Santri</th><th>Unit</th><th>Kategori belum lulus</th><th>Nilai akhir</th><th>Nilai remedial</th><th>Surat remedial</th>' + (kelola ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
          rem.forEach(function (r, i) {
            var gagal = r.tahap2_gagal || r.gagal_kategori || '';
            h += '<tr><td><strong>' + esc(r.nama_santri || '-') + '</strong><br/><small class="meta">' + esc(r.nomor_induk || '-') + ' · ' + esc(r.nama_kecamatan || '—') + '</small></td>' +
              '<td>' + esc(r.nama_unit || '-') + '</td><td>' + esc(gagal || '—') + '</td>' +
              '<td>' + esc(r.nilai_akhir !== '' && r.nilai_akhir !== undefined ? r.nilai_akhir : '—') + '</td>' +
              '<td>' + (kelola ? '<input type="number" min="0" max="100" class="inp-kecil mq-rm-nilai" data-rem-nilai="' + esc(r.id_pendaftaran) + '" value="' + esc(r.nilai_remedial || '') + '" placeholder="0-100"/>' : esc(r.nilai_remedial || '—')) + '</td>' +
              '<td>' + (r.id_dokumen_remedial ? 'Terbit' : '—') + '</td>';
            if (kelola) {
              h += '<td class="kolom-aksi">' +
                (r.id_dokumen_remedial ? '<button type="button" class="btn btn-kecil btn-ghost" data-rm-lihat="' + esc(r.id_dokumen_remedial) + '">Lihat</button> ' : '') +
                '<button type="button" class="btn btn-kecil btn-hijau" data-rem="' + esc(r.id_pendaftaran) + '">' + (r.id_dokumen_remedial ? 'Buat ulang' : 'Terbit surat remedial') + '</button> ' +
                '<button type="button" class="btn btn-kecil btn-ghost" data-rm-sktb="' + esc(r.id_pendaftaran) + '">SKTB sementara</button>' +
                '</td>';
            }
            h += '</tr>';
          });
          h += '</tbody></table></div>';
        }
        h += '</div>';

        h += '<div class="kartu" style="margin-top:14px"><div class="kartu-kepala"><h3>2. Pembinaan — gagal tahap 1 (bacaan / tajwid)</h3><span class="badge-pill amber">' + bem.length + ' peserta</span></div>';
        if (!bem.length) {
          h += '<p class="meta">Tidak ada peserta yang perlu pembinaan pada filter ini.</p>';
        } else {
          h += '<div class="table-wrap"><table class="tabel tabel-padat"><thead><tr><th>Santri</th><th>Unit</th><th>Nilai tahap 1</th><th>Surat pembinaan</th>' + (kelola ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
          bem.forEach(function (r) {
            h += '<tr><td><strong>' + esc(r.nama_santri || '-') + '</strong><br/><small class="meta">' + esc(r.nomor_induk || '-') + ' · ' + esc(r.nama_kecamatan || '—') + '</small></td>' +
              '<td>' + esc(r.nama_unit || '-') + '</td>' +
              '<td>Bacaan ' + esc(r.fashohah !== undefined && r.fashohah !== '' ? r.fashohah : '—') + ' · Tajwid ' + esc(r.tajwid !== undefined && r.tajwid !== '' ? r.tajwid : '—') + '</td>' +
              '<td>' + (r.id_dokumen_pembinaan ? 'Terbit' : '—') + '</td>';
            if (kelola) {
              h += '<td class="kolom-aksi">' +
                (r.id_dokumen_pembinaan ? '<button type="button" class="btn btn-kecil btn-ghost" data-rm-lihat="' + esc(r.id_dokumen_pembinaan) + '">Lihat</button> ' : '') +
                '<button type="button" class="btn btn-kecil btn-hijau" data-pemb="' + esc(r.id_pendaftaran) + '">' + (r.id_dokumen_pembinaan ? 'Buat ulang' : 'Terbit surat pembinaan') + '</button>' +
                '</td>';
            }
            h += '</tr>';
          });
          h += '</tbody></table></div>';
        }
        h += '</div>';

        var panRows = (pan.peserta || []);
        if (panRows.length) {
          h += '<div class="kartu" style="margin-top:14px"><div class="kartu-kepala"><h3>3. Terbit SKTB hasil remedial</h3><span class="badge-pill hijau">' + panRows.length + ' peserta</span></div>' +
            '<p class="meta">Peserta remedial yang nilai remedialnya sudah mencapai minimal (≥ ' + esc(pan.min2 || 65) + ') — terbitkan SKTB final menggantikan SKTB Sementara.</p>' +
            '<div class="table-wrap"><table class="tabel tabel-padat"><thead><tr><th>Santri</th><th>Unit</th><th>Nilai remedial</th><th>SKTB Sementara</th>' + (kelola ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
          panRows.forEach(function (r) {
            h += '<tr><td><strong>' + esc(r.nama_santri || '-') + '</strong><br/><small class="meta">' + esc(r.nomor_induk || '-') + ' · ' + esc(r.nama_kecamatan || '—') + '</small></td>' +
              '<td>' + esc(r.nama_unit || '-') + '</td><td><b>' + esc(r.nilai_remedial || '—') + '</b></td>' +
              '<td>' + (r.id_dokumen_sktb ? '<button type="button" class="btn btn-kecil btn-ghost" data-rm-lihat="' + esc(r.id_dokumen_sktb) + '">Lihat</button>' : '—') + '</td>';
            if (kelola) {
              h += '<td class="kolom-aksi">' + (admin ?
                '<button type="button" class="btn btn-kecil btn-hijau" data-sk-remedial="' + esc(r.id_pendaftaran) + '">Terbit SKTB Hasil Remedial</button>' :
                '<span class="meta">Menunggu pengurus kota</span>') + '</td>';
            }
            h += '</tr>';
          });
          h += '</tbody></table></div></div>';
        }
        Kom.gantiIsi(ctx.el, h);
        var ag2 = ctx.el.querySelector('#mq-rm-ag'); if (ag2) ag2.value = st.agenda;
      }
      var terikat = false;
      function ikat() {
        if (terikat) return;
        terikat = true;
        function cari(id) { return st.baris.filter(function (x) { return String(x.id_pendaftaran) === String(id); })[0]; }
        function cariPan(id) { return (pan.peserta || []).filter(function (x) { return String(x.id_pendaftaran) === String(id); })[0]; }

        function nav() { var q = {}; if (st.agenda) q.agenda = st.agenda; if (st.kec) q.kec = st.kec; mqKembaliKe('mq-remedial', q); }
        ctx.on('[data-mq-kec]', 'click', function (e, t) {
          var v = t.getAttribute('data-mq-kec') || '';
          if (String(st.kec) === v) return;
          st.kec = v; nav();
        });
        ctx.on('#mq-rm-ag', 'change', function (e, t) { st.agenda = t.value; nav(); });
        ctx.on('#mq-rm-kec', 'change', function (e, t) { st.kec = t.value; nav(); });
        if (bolehTpl) ctx.on('#mq-rm-tpl', 'click', function () { location.hash = '#/doc-naskah?tpl=TPL-MQ-REMEDIAL'; });
        if (kelola) ctx.on('#mq-rm-arsip', 'click', function () { location.hash = '#/doc-arsip'; });
        ctx.on('[data-rm-lihat]', 'click', function (e, t) {
          var id = t.getAttribute('data-rm-lihat');
          if (id) location.hash = '#/doc-cetak?id=' + encodeURIComponent(id);
        });
        ctx.on('[data-rem]', 'click', function (e, t) {
          var id = t.getAttribute('data-rem');
          if (!cari(id) && !cariPan(id)) return;
          var inp = ctx.el.querySelector('[data-rem-nilai="' + id + '"]');
          var nilai = inp && inp.value !== '' ? Number(inp.value) : null;
          t.disabled = true;
          var mauTerbit = function () { return T('mq.remedial.terbit', { id_pendaftaran: id }, { lengkap: true }); };
          var janji = function () {
            if (nilai !== null && !isNaN(nilai)) return T('mq.remedial.nilai', { data: { id_pendaftaran: id, nilai_remedial: nilai } }, { lengkap: true }).then(mauTerbit);
            return mauTerbit();
          };
          janji().then(function (res) {
            Kom.toast('Surat remedial: ' + ((res && res.nomor) || 'terbit') + '.', 'sukses');
            Kom.segar();
            return muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); t.disabled = false; });
        });
        ctx.on('[data-pemb]', 'click', function (e, t) {
          var id = t.getAttribute('data-pemb');
          if (!cari(id)) return;
          t.disabled = true;
          T('mq.pembinaan.terbit', { id_pendaftaran: id }, { lengkap: true }).then(function (res) {
            Kom.toast('Surat pembinaan: ' + ((res && res.nomor) || 'terbit') + '.', 'sukses');
            Kom.segar();
            return muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); t.disabled = false; });
        });
        ctx.on('[data-rm-sktb]', 'click', function (e, t) {
          var id = t.getAttribute('data-rm-sktb');
          if (!cari(id)) return;
          t.disabled = true;
          T('mq.sktb.draf', { id_pendaftaran: id, sementara: true }, { lengkap: true }).then(function (res) {
            Kom.toast('SKTB Sementara: ' + ((res && res.nomor) || 'terbit') + '.', 'sukses');
            Kom.segar();
            return muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); t.disabled = false; });
        });
        ctx.on('[data-sk-remedial]', 'click', function (e, t) {
          var id = t.getAttribute('data-sk-remedial');
          if (!cariPan(id)) return;
          if (!confirm('Terbitkan SKTB hasil remedial? SKTB Sementara akan diganti SKTB final (TERBIT).')) return;
          t.disabled = true;
          T('mq.sktb.terbit.remedial', { id_pendaftaran: id }, { lengkap: true }).then(function (res) {
            Kom.toast('SKTB hasil remedial terbit: ' + ((res && res.nomor) || ''), 'sukses');
            Kom.segar();
            return muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); t.disabled = false; });
        });
        ctx.on('[data-rem-nilai]', 'change', function (e, t) {
          var id = t.getAttribute('data-rem-nilai');
          var v = Number(t.value);
          if (!id || t.value === '' || isNaN(v) || v < 0) return;
          T('mq.remedial.nilai', { data: { id_pendaftaran: id, nilai_remedial: v } }, { lengkap: true }).then(function (r) {
            Kom.toast('Nilai remedial disimpan' + (r && r.status_kelulusan === 'Lulus' ? ' — peserta LULUS.' : '.'), 'sukses');
            Kom.segar();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }

      var paket = ctx.muat && ctx.muat.hasil;
      if (paket && paket.length >= 1) {
        Kom.ref = paket[2] || Kom.ref || {};
        st.agendas = (paket[1] && paket[1].baris) || [];
        bacaDari(paket[0], paket[3]);
        gambar();
        ikat();
        return Promise.resolve();
      }
      return Promise.all([Q('mq.sktb', {}), Q('mq.agenda', { hal: 1, ukuran: 40 }), Q('ref.data', {}), Q('mq.remedial.pan', {})]).then(function (r) {
        if (ctx.basi()) return;
        Kom.ref = r[2] || {};
        st.agendas = (r[1] && r[1].baris) || [];
        bacaDari(r[0], r[3]);
        gambar();
        ikat();
      }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Surat Remedial & Pembinaan', '', 'mq-remedial', er); });
    }
  };

})();

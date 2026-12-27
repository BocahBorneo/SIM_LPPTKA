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


  Halaman['mq-sertifikat'] = {
    muat: function () { return [['mq.sktb', {}], ['mq.agenda.opsi', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      var st = { id_agenda_mq: '', id_kecamatan: '' };
      function gambar(d, agenda) {
        if (ctx.basi()) return;
        var rows = d.baris || [];
        var h = kepala('SKTB — Surat Keterangan Tamat Belajar', 'Draft / SKTB sementara (lulus bersyarat) / konfirmasi terbit.', 'mq-sertifikat');
        h += '<div class="kartu toolbar"><select id="mq-sk-ag" class="filter-pilih"><option value="">Semua agenda</option>' +
          (agenda.baris || []).map(function (a) { return '<option value="' + esc(a.id_agenda_mq) + '">' + esc(a.judul || a.id_agenda_mq) + '</option>'; }).join('') + '</select></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Santri</th><th>Unit</th><th>Kelulusan</th><th>SKTB</th><th>Aksi</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="5" class="kosong">Belum ada peserta siap SKTB</td></tr>';
        rows.forEach(function (r) {
          h += '<tr><td><strong>' + esc(r.nama_santri) + '</strong><br><small>' + esc(r.no_registrasi || '') + '</small></td>';
          h += '<td>' + esc(r.nama_unit) + '</td><td>' + Kom.badge(r.status_kelulusan || '-', r.status_kelulusan === 'Lulus Bersyarat' ? 'amber' : 'hijau') + '</td>';
          h += '<td>' + esc(r.sktb_status || '—') + '</td><td class="kolom-aksi">';
          h += '<button type="button" class="btn btn-kecil btn-hijau" data-skdraf="' + esc(r.id_pendaftaran) + '">Draft SKTB</button> ';
          if ((Sesi.me() || {}).role === 'super_admin' || (Sesi.me() || {}).role === 'pengurus_kota') {
            h += '<button type="button" class="btn btn-kecil" data-skterbit="' + esc(r.id_pendaftaran) + '">Konfirmasi terbit</button>';
          }
          h += ' <button type="button" class="btn btn-kecil btn-ghost" data-sklihat="' + esc(r.id_dokumen_sktb) + '">Lihat</button></td></tr>';
        });
        h += '</tbody></table></div>';
        ctx.el.innerHTML = h;
        ctx.on('[data-skdraf]', 'click', function (e, t) {
          var id = t.getAttribute('data-skdraf');
          T('mq.sktb.draf', { id_pendaftaran: id }, { lengkap: true }).then(function (res) {
            Kom.toast('Draft SKTB dibuat: ' + (res.nomor || ''));
            if (res.id_dokumen) location.hash = '#/verifikasi-dok?token=' + encodeURIComponent(res.token_qr || res.nomor || '');
            Q('mq.sktb', { id_agenda_mq: st.id_agenda_mq, id_kecamatan: st.id_kecamatan }, { paksa: true }).then(function (d2) { gambar(d2, agenda); });
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('[data-skterbit]', 'click', function (e, t) {
          if (!confirm('Konfirmasi penerbitan SKTB resmi untuk peserta ini?')) return;
          T('mq.sktb.terbit', { id_pendaftaran: t.getAttribute('data-skterbit') }, { lengkap: true }).then(function () {
            Kom.toast('SKTB diterbitkan.'); Q('mq.sktb', st, { paksa: true }).then(function (d2) { gambar(d2, agenda); });
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }
      Promise.all([Q('mq.sktb', {}), Q('mq.agenda.opsi', {})]).then(function (r) {
        if (ctx.basi()) return; gambar(r[0], r[1]);
      }).catch(function (er) { galatKartu(ctx, 'SKTB', '', 'mq-sertifikat', er); });
    }
  };

  Halaman['mq-remedial'] = {
    muat: function () { return [['mq.sktb', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      function gambar(d) {
        if (ctx.basi()) return;
        var rows = (d.baris || []).filter(function (r) { return r.status_kelulusan === 'Lulus Bersyarat' || r.status_kelulusan === 'Pembinaan'; });
        var h = kepala('Surat Remedial & Pembinaan', 'Remedial untuk lulus bersyarat; surat pembinaan untuk gagal tahap 1 (bacaan/tajwid).', 'mq-remedial');
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Santri</th><th>Status</th><th>Nilai remedial</th><th>Surat</th></tr></thead><tbody>';
        rows.forEach(function (r) {
          h += '<tr><td><strong>' + esc(r.nama_santri) + '</strong></td><td>' + esc(r.status_kelulusan) + '</td><td>';
          if (r.status_kelulusan === 'Lulus Bersyarat') {
            h += '<input type="number" min="0" max="100" class="inp-kecil" data-nilrem="' + esc(r.id_pendaftaran) + '" placeholder="0-100"/></td><td>';
            h += '<button type="button" class="btn btn-kecil" data-rem="' + esc(r.id_pendaftaran) + '">Terbit remedial</button>';
          } else {
            h += '—</td><td><button type="button" class="btn btn-kecil" data-pemb="' + esc(r.id_pendaftaran) + '">Terbit pembinaan</button>';
          }
          h += '</td></tr>';
        });
        if (!rows.length) h = h.replace('</tbody>', '<tr><td colspan="4" class="kosong">Tidak ada peserta remedial/pembinaan</td></tr></tbody>');
        h += '</table></div>';
        ctx.el.innerHTML = h;
        ctx.on('[data-rem]', 'click', function (e, t) {
          T('mq.remedial.terbit', { id_pendaftaran: t.getAttribute('data-rem') }, { lengkap: true }).then(function (res) {
            Kom.toast('Surat remedial: ' + (res.nomor || ''));
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('[data-pemb]', 'click', function (e, t) {
          T('mq.pembinaan.terbit', { id_pendaftaran: t.getAttribute('data-pemb') }, { lengkap: true }).then(function (res) {
            Kom.toast('Surat pembinaan: ' + (res.nomor || ''));
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('[data-nilrem]', 'change', function (e, t) {
          var id = t.getAttribute('data-nilrem');
          var v = Number(t.value);
          if (!id || isNaN(v)) return;
          T('mq.remedial.nilai', { data: { id_pendaftaran: id, nilai_remedial: v } }, { lengkap: true }).then(function () {
            Kom.toast('Nilai remedial disimpan.');
          });
        });
      }
      Q('mq.sktb', {}).then(gambar).catch(function (er) { galatKartu(ctx, 'Remedial', '', 'mq-remedial', er); });
    }
  };

})();

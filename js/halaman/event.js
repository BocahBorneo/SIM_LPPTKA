/** Event & Momentum, Pusat Laporan, Pengaturan & Manajemen Akses, Dokumen, CRM */
(function () {
  function tabEvent(aktif) {
    return '<div class="tab-pil-kanan">' + Kom.tabsMenu(aktif, [['fasi', 'FASI'], ['liga', 'Liga Santri']]).replace('tab-pill', 'tab-pill tab-pill-dalam') + '</div>';
  }

  /* ============== EVENT ============== */
  var FIELDS_EVENT = [
    { name: 'nama', label: 'Nama Event', wajib: true, lebar: true, placeholder: 'FASI 2026 — Festival Anak Soleh Indonesia' },
    { name: 'tahun', label: 'Tahun', type: 'number', wajib: true, def: new Date().getFullYear() },
    { name: 'lokasi', label: 'Lokasi', lebar: true },
    { name: 'tanggal_mulai', label: 'Tanggal Mulai', type: 'date' },
    { name: 'tanggal_selesai', label: 'Tanggal Selesai', type: 'date' }
  ];

  function headerEvent(ev, jumlah, me) {
    if (!ev) return '';
    var boleh = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
    return '<div class="banner-event"><div class="banner-kiri"><span class="banner-tag">🏆 Agenda Utama Daerah</span>' +
      '<h3>' + esc(ev.nama) + '</h3><p class="banner-sub">' + esc(ev.tahun || '') + ' · ' + esc(ev.lokasi || '') +
      (ev.tanggal_mulai ? ' · ' + Kom.tgl(ev.tanggal_mulai) + (ev.tanggal_selesai ? ' – ' + Kom.tgl(ev.tanggal_selesai) : '') : '') + '</p></div>' +
      '<div class="banner-stat"><div><small>TOTAL PESERTA</small><strong>' + Kom.angka(jumlah) + '</strong></div>' +
      '<div><small>KEGIATAN</small><strong>' + esc(ev.tahun || '-') + '</strong></div></div>' +
      (boleh ? '<button type="button" class="btn btn-hijau" data-edit-event>✎ Ubah Event</button>' : '') + '</div>';
  }

  /* —— FASI —— */
  Halaman.fasi = {
    muat: function () {
      return [['event.daftar', { q: '', hal: 1, ukuran: 20 }], ['event.peserta', { q: '', hal: 1, ukuran: 50 }], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { event: '', q: '' };
      var semua = [], peserta = [], ref = null, evTerpilih = null;

      function muat(paksa) {
        return Promise.all([Q('event.daftar', { q: '', hal: 1, ukuran: 20 }, paksa ? { paksa: true } : undefined), Q('event.peserta', { q: '', hal: 1, ukuran: 50 }, paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[2]; ref = r[2]; semua = (r[0].baris || []); peserta = (r[1].baris || []);
          gambar();
        });
      }
      function gambar() {
        evTerpilih = semua.filter(function (e) { return String(e.nama || '').toLowerCase().indexOf('fasi') >= 0; })[0] || semua[0] || null;
        var rows = peserta;
        var boleh = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;
        var h = Kom.kepala('Event & Momentum', 'Manajemen Festival, Lomba & Kompetisi Santri Kota Tarakan.', '', tabEvent('fasi'));
        if (!evTerpilih) {
          h += '<div class="kartu"><div class="kosong"><div class="kosong-ikon">🏆</div><strong>Belum ada event</strong><p>Buat event FASI terlebih dahulu.</p>' + (boleh ? '<button type="button" class="btn btn-hijau" id="btn-buat-event">+ Buat Event</button>' : '') + '</div></div>';
          ctx.el.innerHTML = h;
          ctx.on('#btn-buat-event', 'click', function () { bukaFormEvent(null); });
          return;
        }
        h += headerEvent(evTerpilih, rows.filter(function (x) { return String(x.id_event) === String(evTerpilih.id_event); }).length, me);
        var cabang = {}; rows.forEach(function (x) { if (x.cabang_lomba) cabang[x.cabang_lomba] = 1; });
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Pendaftaran Peserta</h3><p class="meta">Verifikasi otomatis usia santri berdasarkan data induk LPPTKA.</p></div>' +
          '<div class="toolbar-kanan"><div class="toolbar-cari"><span>⌕</span><input id="e-cari" placeholder="Cari santri atau unit…" value="' + esc(st.q) + '"/></div>' +
          (boleh ? '<button type="button" class="btn btn-hijau" id="btn-daftar-peserta">+ Daftar Peserta</button>' : '') + '</div></div>';
        var tampil = rows.filter(function (x) { return !st.q || JSON.stringify(x).toLowerCase().indexOf(st.q.toLowerCase()) >= 0; });
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Santri</th><th>Unit</th><th>Kecamatan</th><th>Cabang Lomba</th><th>Status Verifikasi</th><th>Juara</th></tr></thead><tbody>';
        if (!tampil.length) h += '<tr><td colspan="6" class="kosong"><div class="kosong-ikon">⌕</div><strong>Belum ada peserta</strong><p>Klik «Daftar Peserta» untuk mendaftarkan santri ke cabang lomba.</p></td></tr>';
        tampil.forEach(function (p, i) {
          h += '<tr><td><strong>' + esc(p.nama_santri || '-') + '</strong></td><td>' + esc(p.nama_unit || '-') + '</td><td>' + esc(p.nama_kecamatan || '-') + '</td>' +
            '<td>' + Kom.badge(p.cabang_lomba || '-', 'biru') + '</td><td>' + Kom.status(p.status_verifikasi || 'Usia Sesuai') + '</td>' +
            '<td>' + (p.juara ? '<strong class="juara">' + esc(p.juara) + '</strong>' : '<span class="meta">-</span>') + '</td></tr>';
        });
        h += '</tbody></table></div><p class="meta">Total ' + tampil.length + ' peserta · ' + Object.keys(cabang).length + ' cabang lomba</p></div>';
        ctx.el.innerHTML = h;

        ctx.on('#e-cari', 'input', debounce(function (e, t) { st.q = t.value; gambar(); }, 200));
        ctx.on('#btn-buat-event', 'click', function () { bukaFormEvent(evTerpilih); });
        ctx.on('[data-edit-event]', 'click', function () { bukaFormEvent(evTerpilih); });
        ctx.on('#btn-daftar-peserta', 'click', function () {
          var flds = [
            { name: 'id_santri', label: 'Santri', type: 'select', opsi: function (r) { return (r.santri || []).map(function (s) { return { v: s.id_santri, t: s.nama + ' — ' + (s.level || '') }; }); }, wajib: true, lebar: true },
            { name: 'cabang_lomba', label: 'Cabang Lomba', wajib: true, placeholder: 'Tartil Al-Qur\'an / Adzan & Iqamah' },
            { name: 'kategori_usia', label: 'Kategori Usia', placeholder: 'Usia 9-11 Tahun' },
            { name: 'status_verifikasi', label: 'Status Verifikasi', type: 'select', opsi: [{ v: 'Usia Sesuai', t: 'Usia Sesuai' }, { v: 'Perlu Verifikasi', t: 'Perlu Verifikasi' }], def: 'Usia Sesuai' },
            { name: 'juara', label: 'Juara (opsional)', placeholder: 'Juara 1 / Harapan 1', lebar: true }
          ];
          Kom.modal({ judul: 'Daftar Peserta', isi: Kom.form(flds, {}), labelOk: 'Simpan Peserta', onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'event.peserta.simpan', form: flds, idField: 'id_peserta_event', payloadSimpan: function (d) { d.id_event = evTerpilih.id_event; return { mode: 'tambah', data: d }; }, payloadSimpanLain: {}, pesanSimpan: 'Peserta terdaftar.' }, 'tambah', {}, mk, me, function () { Kom.segar(); muat(true); });
          } });
        });
      }
      function bukaFormEvent(dataRow) {
        var mode = dataRow ? 'ubah' : 'tambah';
        Kom.modal({ judul: mode === 'ubah' ? 'Ubah Event' : 'Buat Event', isi: Kom.form(FIELDS_EVENT, dataRow || {}), labelOk: 'Simpan', onOk: function (form, mk) {
          mk.form = form;
          Kom.simpanModal({ simpan: 'event.simpan', form: FIELDS_EVENT, idField: 'id_event', payloadSimpanLain: {}, pesanSimpan: 'Event tersimpan.' }, mode, dataRow, mk, me, function () { Kom.segar(); muat(true); });
        } });
      }
      return muat(false);
    }
  };

  /* —— Liga Santri —— */
  Halaman.liga = {
    muat: function () { return [['event.pertandingan', { q: '', hal: 1, ukuran: 30 }], ['event.daftar', { q: '', hal: 1, ukuran: 10 }], ['ref.data', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var boleh = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      return Promise.all([Q('event.pertandingan', { q: '', hal: 1, ukuran: 30 }), Q('event.daftar', { q: '', hal: 1, ukuran: 10 }), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        Kom.ref = r[2];
        var rows = (r[0] && r[0].baris) || [];
        var evs = (r[1] && r[1].baris) || [];
        var h = Kom.kepala('Event & Momentum', 'Manajemen Festival, Lomba & Kompetisi Santri Kota Tarakan.', '', tabEvent('liga'));
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Bagan Pertandingan Liga Santri</h3><p class="meta">Daftar pertandingan antar unit TPA/TPQ.</p></div>' +
          (boleh ? '<button type="button" class="btn btn-hijau" id="btn-pertandingan">+ Tambah Pertandingan</button>' : '') + '</div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Babak</th><th>Tim A</th><th>Skor</th><th>Tim B</th><th>Pemenang</th><th>Tanggal</th><th>Event</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="7" class="kosong"><div class="kosong-ikon">⚽</div><strong>Belum ada pertandingan</strong><p>Tambah pertandingan untuk bagan liga santri.</p></td></tr>';
        rows.forEach(function (x) {
          h += '<tr><td>' + Kom.badge(x.babak || '-', 'biru') + '</td><td><strong>' + esc(x.tim_a || '-') + '</strong></td>' +
            '<td class="skor">' + esc((x.skor_a !== undefined && x.skor_a !== '' ? x.skor_a : '-') + ' : ' + (x.skor_b !== undefined && x.skor_b !== '' ? x.skor_b : '-')) + '</td>' +
            '<td><strong>' + esc(x.tim_b || '-') + '</strong></td><td>' + (x.pemenang ? Kom.badge(x.pemenang, 'hijau') : '-') + '</td><td>' + Kom.tgl(x.tanggal) + '</td><td>' + esc(x.nama_event || '-') + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('#btn-pertandingan', 'click', function () {
          var flds = [
            { name: 'id_event', label: 'Event', type: 'select', opsi: evs.map(function (e) { return { v: e.id_event, t: e.nama }; }), wajib: true, lebar: true },
            { name: 'babak', label: 'Babak', type: 'select', opsi: [{ v: 'Penyisihan', t: 'Penyisihan' }, { v: 'Semifinal', t: 'Semifinal' }, { v: 'Final', t: 'Final' }], def: 'Penyisihan' },
            { name: 'tim_a', label: 'Tim A', wajib: true }, { name: 'tim_b', label: 'Tim B', wajib: true },
            { name: 'skor_a', label: 'Skor A', type: 'number' }, { name: 'skor_b', label: 'Skor B', type: 'number' },
            { name: 'pemenang', label: 'Pemenang', placeholder: 'Nama tim pemenang' },
            { name: 'tanggal', label: 'Tanggal', type: 'date', def: window.hariIni ? hariIni() : '' }
          ];
          Kom.modal({ judul: 'Tambah Pertandingan', isi: Kom.form(flds, {}), labelOk: 'Simpan', onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'event.pertandingan.simpan', form: flds, idField: 'id_pertandingan', payloadSimpanLain: {}, pesanSimpan: 'Pertandingan tersimpan.' }, 'tambah', {}, mk, me, function () { Kom.segar(); Router.navigasi('liga'); });
          } });
        });
      });
    }
  };
})();

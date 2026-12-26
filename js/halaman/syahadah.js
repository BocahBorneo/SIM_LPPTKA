/** Syahadah Guru — alur lengkap LPPTKA-BKPRMI Kota Tarakan */
(function () {
  var NAV = [
    ['sh-agenda', 'Agenda'], ['sh-daftar', 'Pendaftaran'], ['sh-bayar', 'Pembayaran'],
    ['sh-absensi', 'Absensi'], ['sh-bank', 'Soal & Pedoman'], ['sh-nilai', 'Input Nilai'],
    ['sh-rekap', 'Rekap Nilai'],
    ['sh-sertifikat', 'Sertifikat'], ['sh-remedial', 'Remedial'], ['sh-verifikasi', 'Verifikasi']
  ];
  var ROLE_KELOLA = ['super_admin', 'pengurus_kota', 'supervisi_kec'];
  var ROLE_UNIT = ROLE_KELOLA.concat(['kepala_unit', 'admin_unit']);
  var LEVEL_OPSI = [{ v: '1', t: 'Syahadah I' }, { v: '2', t: 'Syahadah II' }, { v: '3', t: 'Syahadah III' }];
  var AKTIF_OPSI = [{ v: 'Ya', t: 'Ya' }, { v: 'Tidak', t: 'Tidak' }];
  var STATUS_OPSI = ['Diajukan', 'Menunggu Bayar', 'Dibayar', 'Dijadwalkan', 'Hadir', 'Dinilai', 'Lulus', 'Tidak Lulus', 'Remedial'];

  function tab(aktif) { return Kom.tabsMenu(aktif, NAV); }
  function kepala(judul, sub, aktif, kanan) { return Kom.kepala(judul, sub, kanan || '') + tab(aktif); }
  function bolehKelola(me) { return ROLE_KELOLA.indexOf(me && me.role) >= 0; }
  function bolehUnit(me) { return ROLE_UNIT.indexOf(me && me.role) >= 0; }
  function romawi(l) { return ['', 'I', 'II', 'III'][Number(l)] || String(l || '-'); }
  function tanggalHariIni() {
    if (window.hariIni) return window.hariIni();
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function shNormMetode(m) {
    if (m === 'rata' || m === 'rata-rata' || m === 'rata_rata') return 'rata';
    return 'jumlah';
  }
  function shMetodeLabel(m) {
    return shNormMetode(m) === 'rata' ? 'Rata-rata butir' : 'Jumlah butir';
  }
  function hitungSkorKategori(metode, items, maksKat) {
    var vals = [];
    (items || []).forEach(function (b) {
      var raw = (b && typeof b === 'object') ? b.skor : b;
      if (raw === '' || raw === null || raw === undefined) return;
      var v = Number(raw);
      if (isNaN(v)) return;
      var cap = Number(b && b.skor_maks);
      if (!isNaN(cap) && cap > 0) v = Math.max(0, Math.min(cap, v));
      vals.push(v);
    });
    if (!vals.length) return null;
    var raw = shNormMetode(metode) === 'rata'
      ? vals.reduce(function (a, c) { return a + c; }, 0) / vals.length
      : vals.reduce(function (a, c) { return a + c; }, 0);
    maksKat = Number(maksKat) || 100;
    return Math.max(0, Math.min(maksKat, Math.round(raw * 100) / 100));
  }
  function warnaPredikat(p) {
    p = String(p || '').toLowerCase();
    if (p.indexOf('sangat') >= 0) return 'hijau';
    if (p.indexOf('baik') >= 0) return 'biru';
    if (p.indexOf('cukup') >= 0) return 'amber';
    if (p.indexOf('remedial') >= 0 || p.indexOf('tidak') >= 0) return 'merah';
    return 'biru';
  }
  function badgeKelulusan(st) {
    st = String(st || '');
    if (st === 'Lulus') return Kom.badge('Lulus', 'hijau');
    if (st === 'Remedial') return Kom.badge('Remedial', 'merah');
    if (st === 'Belum lengkap') return Kom.badge('Belum lengkap', 'amber');
    return Kom.badge(st || '—', 'abu');
  }

  function shCsvNilai(v) {
    v = String(v === null || v === undefined ? '' : v);
    return /[";\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function shUnduhCsv(nama, head, contoh) {
    var baris = [head.map(shCsvNilai).join(';')];
    if (contoh && contoh.length) baris.push(contoh.map(shCsvNilai).join(';'));
    var blob = new Blob(['\ufeff' + baris.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nama + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function shBacaBerkas(file) {
    return new Promise(function (ok, gagal) {
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'csv' || ext === 'txt' || ext === 'tsv') {
        var fr = new FileReader();
        fr.onload = function () { ok(String(fr.result || '')); };
        fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
        fr.readAsText(file, 'UTF-8');
        return;
      }
      if (ext === 'xlsx' || ext === 'xls') {
        pastikanXlsx().then(function () {
          return new Promise(function (ok2, gagal2) {
            var fr2 = new FileReader();
            fr2.onload = function () {
              try {
                var wb = XLSX.read(new Uint8Array(fr2.result), { type: 'array' });
                var sh = wb.Sheets[wb.SheetNames[0]];
                ok2(XLSX.utils.sheet_to_csv(sh, { FS: ';' }));
              } catch (e) { gagal2(new Error('Berkas Excel tidak dapat dibaca. Coba simpan sebagai CSV.')); }
            };
            fr2.onerror = function () { gagal2(new Error('Gagal membaca berkas.')); };
            fr2.readAsArrayBuffer(file);
          });
        }).then(ok, gagal);
        return;
      }
      gagal(new Error('Format harus CSV, TSV, XLSX, atau XLS.'));
    });
  }

  /** Modal impor CSV / Excel untuk Pendaftaran dan Input Nilai Syahadah */
  function shBukaImpor(opts) {
    opts = opts || {};
    var teksBerkas = '';
    var pratinjau = null;
    var agendaOpsi = opts.agendaOpsi || [];
    var jenis = opts.jenisTemplate || 'peserta';
    var modalRef = null;
    var labelProses = jenis === 'nilai' ? 'Nilai kategori siap disimpan' : 'Siap didaftarkan';

    function el(id) { return modalRef && modalRef.lay ? modalRef.lay.querySelector('#' + id) : document.getElementById(id); }
    function idAgenda() { var s = el('sh-imp-ag'); return s ? s.value : (opts.idAgendaDefault || ''); }
    function setTombolSimpan(aktif) { var b = el('sh-imp-simpan'); if (b) b.disabled = !aktif; }
    function kosongkanPratinjau() { pratinjau = null; setTombolSimpan(false); }

    function payload(simpan) {
      var ta = el('sh-imp-tempel');
      var t = (ta && ta.value.trim()) ? ta.value : (teksBerkas || '');
      return { teks: t, simpan: !!simpan, id_agenda_sh: idAgenda(), jenis: jenis };
    }

    function gambarHasil(r, box) {
      if (!box) return;
      r = r || {};
      pratinjau = r;
      var ok = (r.valid || 0) > 0 && (r.akan_tambah || 0) > 0;
      var html = '<div class="impor-hasil"><div class="impor-stat">' +
        '<div><small>Total baris</small><strong>' + (r.total_baris || 0) + '</strong></div>' +
        '<div class="hijau"><small>Valid</small><strong>' + (r.valid || 0) + '</strong></div>' +
        '<div class="biru"><small>' + esc(labelProses) + '</small><strong>' + (r.akan_tambah || 0) + '</strong></div>' +
        (r.akan_lewati != null ? '<div class="amber"><small>Sudah ada (dilewati)</small><strong>' + (r.akan_lewati || 0) + '</strong></div>' : '') +
        '<div class="merah"><small>Gagal</small><strong>' + (r.total_gagal || 0) + '</strong></div></div>';
      if (r.terpotong > 0) {
        html += '<p class="meta" style="margin:0 0 10px">' + esc(String(r.terpotong)) + ' baris belum diperiksa karena melebihi batas sekali proses. Pecah berkas lalu impor sisanya.</p>';
      }
      if ((r.contoh || []).length) {
        var kol = Object.keys(r.contoh[0]);
        html += '<details class="impor-contoh"><summary>Lihat ' + r.contoh.length + ' baris pertama yang siap diproses</summary><div class="impor-tabel-wrap"><table class="tabel"><thead><tr>' +
          kol.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          r.contoh.map(function (c) { return '<tr>' + kol.map(function (k) { return '<td>' + esc(c[k] === undefined ? '' : c[k]) + '</td>'; }).join('') + '</tr>'; }).join('') +
          '</tbody></table></div></details>';
      }
      if ((r.gagal || []).length) {
        html += '<div class="impor-galat"><h4>Baris bermasalah (maks. 25)</h4><table class="tabel"><thead><tr><th>Baris</th><th>Peserta</th><th>Masalah</th></tr></thead><tbody>' +
          r.gagal.map(function (g) { return '<tr><td>' + g.baris + '</td><td>' + esc(g.nama || '-') + '</td><td class="galat">' + esc(g.pesan) + '</td></tr>'; }).join('') +
          '</tbody></table></div>';
      }
      html += '</div>';
      box.innerHTML = html;
      setTombolSimpan(ok);
    }

    var isi = '<p class="meta" style="margin:0 0 12px">' + esc(opts.ket || '') + '</p>';
    if (agendaOpsi.length) {
      isi += '<label class="sh-field"><span class="sh-field-label">Agenda kegiatan</span><select id="sh-imp-ag" class="sh-input">' +
        agendaOpsi.map(function (a) {
          var sel = String(a.v) === String(opts.idAgendaDefault || '') ? ' selected' : '';
          return '<option value="' + esc(a.v) + '"' + sel + '>' + esc(a.t) + '</option>';
        }).join('') + '</select></label>';
    } else if (opts.wajibAgenda) {
      isi += '<p class="galat" style="margin:0 0 10px">Belum ada agenda aktif. Buat agenda di menu Agenda Kegiatan terlebih dahulu.</p>';
    }
    isi += '<div class="impor-zona" id="sh-imp-zona"><div class="impor-ikon">⬆</div><strong>Pilih berkas CSV / Excel (.xlsx, .xls)</strong>' +
      '<p class="meta">atau tarik berkas ke area ini</p><input type="file" id="sh-imp-file" accept=".csv,.txt,.tsv,.xlsx,.xls" hidden/></div>' +
      '<div class="impor-atau"><span>atau tempel data dari Excel</span></div>' +
      '<textarea id="sh-imp-tempel" rows="5" class="sh-input sh-textarea" placeholder="Baris pertama = judul kolom (Ctrl+V dari Excel / Google Sheets)"></textarea>' +
      '<div class="modal-aksi" style="justify-content:flex-start;flex-wrap:wrap;margin-top:8px">' +
      '<button type="button" class="btn btn-ghost btn-kecil" id="sh-imp-template">⬇ Unduh Template</button>' +
      '<button type="button" class="btn btn-ghost btn-kecil" id="sh-imp-pratinjau">🔍 Pratinjau</button>' +
      '<button type="button" class="btn btn-hijau btn-kecil" id="sh-imp-simpan" disabled>✔ Terapkan</button></div>' +
      '<div id="sh-imp-hasil"></div>';

    modalRef = Kom.modal({
      judul: opts.judul || 'Impor',
      isi: isi,
      labelOk: 'Tutup',
      onOk: function (x, mk) { mk.tutup(); }
    });

    var zona = el('sh-imp-zona');
    var tempel = el('sh-imp-tempel');

    function pakaiBerkas(file) {
      if (!file) return;
      shBacaBerkas(file).then(function (teks) {
        teksBerkas = teks;
        if (tempel) tempel.value = teks.length > 3000 ? '' : teks;
        if (zona) zona.innerHTML = '<div class="impor-ikon">✔</div><strong>' + esc(file.name) + '</strong>' +
          '<p class="meta">' + Math.max(1, Math.round(file.size / 1024)) + ' KB — siap dipratinjau. Klik untuk ganti berkas.</p>' +
          '<input type="file" id="sh-imp-file" accept=".csv,.txt,.tsv,.xlsx,.xls" hidden/>';
        var ta = el('sh-imp-tempel');
        if (ta && teks.length > 3000) ta.placeholder = 'Berkas panjang (' + Math.max(1, Math.round(file.size / 1024)) + ' KB) — seluruh isi berkas tetap dipakai untuk pratinjau & impor.';
        jalankanPratinjau();
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
    }

    function jalankanPratinjau() {
      var box = el('sh-imp-hasil');
      if (opts.wajibAgenda && !idAgenda()) {
        if (box) box.innerHTML = '<p class="galat">Pilih agenda kegiatan terlebih dahulu.</p>';
        return;
      }
      var p = payload(false);
      if (!p.teks.trim()) {
        if (box) box.innerHTML = '<p class="galat">Belum ada data — pilih berkas atau tempel dari Excel.</p>';
        return;
      }
      if (tempel) { pratinjau = null; setTombolSimpan(false); }
      if (box) box.innerHTML = '<p class="meta">Memeriksa data…</p>';
      /* Pratinjau = baca (simpan:false) → tandai sebagai aksi baca di api.js agar cache daftar tidak ikut dibersihkan. */
      T(opts.aksi, p, { batasMs: 120000 }).then(function (r) {
        gambarHasil(r && r.data ? r.data : r, el('sh-imp-hasil'));
      }).catch(function (er) {
        var b = el('sh-imp-hasil');
        if (b) b.innerHTML = '<p class="galat">' + esc(Kom.errMsg(er)) + '</p>';
        setTombolSimpan(false);
      });
    }

    if (zona) {
      zona.addEventListener('click', function () { var f = el('sh-imp-file'); if (f) f.click(); });
      zona.addEventListener('change', function (e) {
        if (e.target && e.target.id === 'sh-imp-file' && e.target.files && e.target.files[0]) pakaiBerkas(e.target.files[0]);
      });
      zona.addEventListener('dragover', function (e) { e.preventDefault(); zona.classList.add('tarik'); });
      zona.addEventListener('dragleave', function () { zona.classList.remove('tarik'); });
      zona.addEventListener('drop', function (e) {
        e.preventDefault(); zona.classList.remove('tarik');
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) pakaiBerkas(f);
      });
    }
    if (tempel) tempel.addEventListener('input', function () { teksBerkas = ''; kosongkanPratinjau(); });
    var ag = el('sh-imp-ag');
    if (ag) ag.addEventListener('change', function () { kosongkanPratinjau(); var b = el('sh-imp-hasil'); if (b) b.innerHTML = '<p class="meta">Agenda diganti — jalankan pratinjau lagi.</p>'; });
    var tplBtn = el('sh-imp-template');
    if (tplBtn) tplBtn.addEventListener('click', function () {
      if (opts.wajibAgenda && !idAgenda()) { Kom.toast('Pilih agenda dulu.', 'galat'); return; }
      if (jenis === 'nilai' && !idAgenda()) { Kom.toast('Pilih agenda dulu agar kolom kategori mengikuti bank soal agenda.', 'galat'); return; }
      tplBtn.disabled = true;
      /* Template = baca per agenda; Data.ambil meng-cache per payload & digabung ke batcher (1 panggilan per tik). */
      Q('sh.impor.template', { jenis: jenis, id_agenda_sh: idAgenda() }).then(function (t) {
        var d = t && t.data ? t.data : t;
        var head = (d.header || []).map(function (h) { return String(h).replace(/ \*$/, ''); });
        shUnduhCsv(opts.namaTemplate || ('template-impor-' + jenis), head, d.contoh || []);
        Kom.toast('Template CSV terunduh — isi lalu unggah kembali di sini.');
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { tplBtn.disabled = false; });
    });
    var prevBtn = el('sh-imp-pratinjau');
    if (prevBtn) prevBtn.addEventListener('click', jalankanPratinjau);
    var simpBtn = el('sh-imp-simpan');
    if (simpBtn) simpBtn.addEventListener('click', function () {
      if (!pratinjau || !(pratinjau.valid > 0)) { Kom.toast('Jalankan pratinjau dulu.', 'galat'); return; }
      if (!confirm(opts.konfirmasi || 'Terapkan impor ini ke data Syahadah?')) return;
      var p = payload(true);
      var agDipakai = p.id_agenda_sh;
      simpBtn.disabled = true;
      simpBtn.textContent = 'Memproses…';
      T(opts.aksi, p, { diam: false, batasMs: 120000 }).then(function (r) {
        var d = r && r.data ? r.data : r;
        Kom.toast(opts.pesanSelesai(d));
        if (window.Data && Data.setelahTulis) Data.setelahTulis([], []);
        if (opts.onSelesai) opts.onSelesai(d, agDipakai);
        var box = el('sh-imp-hasil');
        if (box) {
          box.innerHTML = '<div class="kartu-verif"><h3>✔ Impor selesai</h3><div class="detail-grid">' +
            '<div><small>Ditambahkan</small><strong>' + (d.tambah != null ? d.tambah : 0) + '</strong></div>' +
            '<div><small>Dilewati</small><strong>' + (d.lewati || 0) + '</strong></div>' +
            '<div><small>Gagal</small><strong>' + (d.gagal || 0) + '</strong></div></div>' +
            ((d.gagal_detail || []).length ? '<div class="impor-galat"><table class="tabel"><thead><tr><th>Baris</th><th>Peserta</th><th>Masalah</th></tr></thead><tbody>' +
              d.gagal_detail.map(function (g) { return '<tr><td>' + g.baris + '</td><td>' + esc(g.nama || '-') + '</td><td class="galat">' + esc(g.pesan) + '</td></tr>'; }).join('') +
              '</tbody></table></div>' : '') + '</div>';
        }
        pratinjau = null;
        simpBtn.disabled = true;
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); simpBtn.disabled = false; })
        .finally(function () { simpBtn.textContent = '✔ Terapkan'; });
    });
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
  /** Satu baris meta: [nomor] unit • kecamatan */
  function metaUnitAsal(r) {
    if (!r) return '';
    var u = String(r.nama_unit || '').trim();
    var no = String(r.nomor_unit || '').trim();
    var k = String(r.nama_kecamatan || '').trim();
    var unit = (no ? '[' + no + '] ' : '') + u;
    if (unit.trim() && k) return unit.trim() + ' • ' + k;
    return unit.trim() || k;
  }
  function labelPesertaOpsi(x) {
    var asal = metaUnitAsal(x);
    return (x.nama_sdm || '-') + (asal ? ' — ' + asal : '') + ' • Syahadah ' + romawi(x.level_syahadah) + ' (' + (x.status || '-') + ')';
  }
  function selAgendaOpsi(res) {
    if (!res) return [];
    return res.opsi || (res.data && res.data.opsi) || [];
  }
  /**
   * Ambil SEMUA peserta Syahadah sesuai filter (melampaui batas 100 baris/panggilan
   * server pada daftarModul_). Dipanggil Pembayaran & Input Nilai agar peserta di
   * kecamatan selain halaman pertama (mis. Tarakan Timur) tidak terpotong.
   */
  function ambilSemuaPeserta_(pay, opt) {
    var dasar = Object.assign({ q: '', hal: 1, ukuran: 100 }, pay || {});
    return Q('sh.peserta', dasar, opt).then(function (r0) {
      r0 = r0 || {};
      var baris = (r0.baris || []).slice();
      var total = Number(r0.total) || baris.length;
      var ukuran = Number(r0.ukuran) || 100;
      var halMax = Math.max(1, Math.ceil(total / ukuran));
      if (halMax <= 1) return { baris: baris, total: total };
      var janji = [];
      for (var h = 2; h <= halMax; h++) {
        janji.push(Q('sh.peserta', Object.assign({}, dasar, { hal: h }), opt).then(function (r) { return (r && r.baris) || []; }));
      }
      return Promise.all(janji).then(function (arr) {
        arr.forEach(function (b) { baris = baris.concat(b); });
        return { baris: baris, total: total };
      });
    });
  }

  /* ============== AGENDA KEGIATAN ============== */
  Kom.crud({
    id: 'sh-agenda', judul: 'Agenda Kegiatan Syahadah', sub: 'Pelaksanaan ujian kompetensi guru per periode.',
    aksi: 'sh.agenda', simpan: 'sh.agenda.simpan', idField: 'id_agenda_sh', cari: 'Cari judul…', tambah: 'Agenda Baru',
    bolehTambah: bolehKelola, namaItem: 'Agenda', pesanSimpan: 'Agenda syahadah tersimpan.',
    kolom: [
      { key: 'judul', label: 'Kegiatan', render: function (r) {
        return '<strong>' + esc(r.judul) + '</strong><br><small class="meta">Syahadah ' + esc(romawi(r.level_syahadah)) + ' • ' + esc(r.periode || '') + ' • ' + esc(String(r.jumlah_peserta || 0)) + ' peserta</small>';
      } },
      { key: 'tanggal_mulai', label: 'Jadwal', render: function (r) {
        var a = esc(Kom.tgl(r.tanggal_mulai));
        return (r.tanggal_selesai && r.tanggal_selesai !== r.tanggal_mulai) ? a + ' – ' + esc(Kom.tgl(r.tanggal_selesai)) : a;
      } },
      { key: 'biaya_peserta', label: 'Biaya', render: function (r) { return 'Rp ' + Kom.angka(r.biaya_peserta || 0); } },
      { key: 'status', label: 'Status', render: function (r) { return Kom.status(r.status || 'Terbuka'); } }
    ],
    form: [
      { name: 'judul', label: 'Judul', lebar: true, wajib: true, placeholder: 'mis. Syahadah Guru Angkatan V 2026' },
      { name: 'level_syahadah', label: 'Tingkat', type: 'select', opsi: LEVEL_OPSI, def: '1', wajib: true },
      { name: 'periode', label: 'Periode', def: String(new Date().getFullYear()), wajib: true },
      { name: 'tanggal_mulai', label: 'Mulai', type: 'date', wajib: true, def: tanggalHariIni() },
      { name: 'tanggal_selesai', label: 'Selesai', type: 'date' },
      { name: 'lokasi', label: 'Lokasi', lebar: true },
      { name: 'biaya_peserta', label: 'Biaya (Rp)', type: 'number', def: 0 },
      { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Terbuka', t: 'Terbuka' }, { v: 'Berjalan', t: 'Berjalan' }, { v: 'Selesai', t: 'Selesai' }], def: 'Terbuka' }
    ],
    atas: function () { return tab('sh-agenda'); }
  });

  /* ============== PENDAFTARAN PESERTA ============== */
  var FORM_PESERTA = [
    { name: 'id_agenda_sh', label: 'Agenda Kegiatan', type: 'select', opsi: function (ref) { return (ref && ref.agendaOpsi) || []; }, wajib: true, lebar: true },
    { name: 'id_sdm', label: 'Ustadz/ah', type: 'select', opsi: function (ref) { return Kom.opsiSdm(ref); }, wajib: true, lebar: true },
    { name: 'level_syahadah', label: 'Tingkat Syahadah (kosongkan = ikut agenda)', type: 'select', opsi: LEVEL_OPSI },
    { name: 'periode', label: 'Periode (kosongkan = ikut agenda)', placeholder: 'mis. ' + new Date().getFullYear() },
    { name: 'catatan', label: 'Catatan', type: 'textarea', lebar: true }
  ];

  Halaman['sh-daftar'] = {
    muat: function () {
      return [['sh.peserta', Kom.payKecAwal({ q: '', hal: 1, ukuran: 25 })], ['sh.agenda.opsi', {}], ['ref.data', {}]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var kelola = bolehKelola(me), bisaTambah = bolehUnit(me);
      var st = { q: '', hal: 1, ukuran: 25, kec: '' };
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      var rows = [], total = 0;

      function opsiKecSelect(ref) {
        return '<option value="">Semua kecamatan</option>' + Kom.opsiFilterKec(ref || Kom.ref, me).map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
        }).join('');
      }

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        return Promise.all([
          Q('sh.peserta', { q: st.q, hal: st.hal, ukuran: st.ukuran, id_kecamatan: st.kec }, opt),
          Q('sh.agenda.opsi', {}, opt),
          Q('ref.data', {}, opt)
        ]).then(function (r) {
          if (ctx.basi()) return;
          rows = (r[0] && r[0].baris) || [];
          total = (r[0] && r[0].total != null) ? r[0].total : rows.length;
          Kom.ref = Object.assign({}, r[2], { agendaOpsi: selAgendaOpsi(r[1]) });
          gambar();
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Pendaftaran Syahadah', '', 'sh-daftar', er); });
      }

      function gambar() {
        var h = kepala('Pendaftaran Syahadah', 'Alur: daftar → bayar → hadir → dinilai → lulus / remedial.', 'sh-daftar',
          bisaTambah ? '<button type="button" class="btn btn-ghost" id="btn-sh-impor">⬆ Impor CSV</button><button type="button" class="btn btn-hijau" id="btn-sh-tambah">+ Peserta</button>' : '');
        h += '<div class="kartu"><div class="toolbar"><div class="toolbar-cari"><span>⌕</span><input id="sh-cari" type="search" placeholder="Cari nama / unit…" value="' + esc(st.q) + '"/></div>' +
          '<select id="sh-daftar-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' + opsiKecSelect(Kom.ref) + '</select></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Peserta</th><th>Kecamatan</th><th>Unit (No)</th><th>Level</th><th>Label</th><th>Bayar</th><th>Status</th>' +
          (kelola ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
        if (!rows.length) h += selKosong(kelola ? 8 : 7, 'Belum ada peserta', 'Klik «+ Peserta» untuk mendaftarkan ustadz/ah.');
        rows.forEach(function (r, i) {
          h += '<tr><td><strong>' + esc(r.nama_sdm || '-') + '</strong></td>' +
            '<td>' + esc(r.nama_kecamatan || '—') + '</td>' +
            '<td>' + esc(r.nomor_unit ? '[' + r.nomor_unit + '] ' + (r.nama_unit || '') : (r.nama_unit || '—')) + '</td>' +
            '<td>Syahadah ' + esc(romawi(r.level_syahadah)) + ' / ' + esc(r.periode || '') + '</td>' +
            '<td>' + (r.label_syahadah ? Kom.badge(r.label_syahadah, 'hijau') : '—') + '</td>' +
            '<td>' + Kom.badge(r.status_bayar || 'Belum', r.status_bayar === 'Lunas' ? 'hijau' : 'amber') + '</td>' +
            '<td>' + Kom.status(r.status) + '</td>' +
            (kelola ? '<td class="kolom-aksi"><button type="button" class="btn btn-kecil btn-ghost" data-st="' + i + '">Status</button></td>' : '') +
            '</tr>';
        });
        h += '</tbody></table></div>';
        var dari = total ? ((st.hal - 1) * st.ukuran + 1) : 0, sampai = Math.min(total, st.hal * st.ukuran);
        var halMax = Math.max(1, Math.ceil(total / st.ukuran));
        h += '<div class="tabel-kaki"><span>Menampilkan ' + dari + '–' + sampai + ' dari ' + Kom.angka(total) + ' data</span>' +
          '<div class="pagina">' +
          '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + (st.hal > 1 ? st.hal - 1 : 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + '>‹</button>' +
          '<span class="pagina-info">Hal ' + st.hal + ' / ' + halMax + '</span>' +
          '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + (st.hal < halMax ? st.hal + 1 : halMax) + '"' + (st.hal >= halMax ? ' disabled' : '') + '>›</button>' +
          '</div></div></div>';
        Kom.gantiIsi(ctx.el, h);
      }

      function bukaForm() {
        if (!(Kom.ref && Kom.ref.agendaOpsi && Kom.ref.agendaOpsi.length)) {
          Kom.toast('Dropdown agenda kosong. Buat agenda di menu Agenda (status Terbuka/Berjalan, bukan Selesai), lalu deploy ulang GAS bila perlu.', 'galat');
          return;
        }
        Kom.modal({ judul: 'Tambah Peserta Syahadah', isi: Kom.form(FORM_PESERTA, {}), labelOk: 'Simpan',
          onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'sh.peserta.simpan', form: FORM_PESERTA, idField: 'id_registrasi', pesanSimpan: 'Peserta syahadah terdaftar.' }, 'tambah', {}, mk, me, function () { Kom.segar(); muat(true); });
          } });
      }

      ctx.on('#btn-sh-tambah', 'click', bukaForm);
      ctx.on('#btn-sh-impor', 'click', function () {
        var opsi = (Kom.ref && Kom.ref.agendaOpsi) || [];
        if (!opsi.length) { Kom.toast('Belum ada agenda aktif. Buat agenda di menu Agenda Kegiatan terlebih dahulu.', 'galat'); return; }
        shBukaImpor({
          judul: 'Impor Pendaftaran Peserta Syahadah',
          aksi: 'sh.peserta.impor',
          jenisTemplate: 'peserta',
          wajibAgenda: true,
          agendaOpsi: opsi,
          idAgendaDefault: opsi[0].v,
          ket: 'Unggah CSV/Excel atau tempel dari Excel. Baris pertama = judul kolom: Nomor Induk, Nama, Nomor Unit, Catatan (agenda dipilih di bawah). Peserta dicocokkan dengan data Ustadz/ah di Master; yang sudah terdaftar pada agenda yang sama dilewati agar tidak dobel.',
          namaTemplate: 'template-peserta-syahadah',
          konfirmasi: 'Daftarkan peserta valid dari berkas ini ke agenda yang dipilih?',
          pesanSelesai: function (d) {
            return 'Impor selesai: ' + (d.tambah || 0) + ' peserta baru, ' + (d.lewati || 0) + ' dilewati' + (d.gagal ? ', ' + d.gagal + ' gagal' : '') + '.';
          },
          onSelesai: function () { muat(true); }
        });
      });
      ctx.on('#sh-cari', 'input', debounce(function (e, t) { st.q = t.value; st.hal = 1; muat(true); }, 350));
      ctx.on('#sh-daftar-kec', 'change', function (e, t) { st.kec = t.value; st.hal = 1; muat(true); });
      ctx.on('[data-hal]', 'click', function (e, t) { if (t.disabled) return; st.hal = Number(t.getAttribute('data-hal')) || 1; muat(true); });
      ctx.on('[data-st]', 'click', function (e, t) {
        var r = rows[Number(t.getAttribute('data-st'))];
        if (!r) return;
        var ops = STATUS_OPSI.map(function (s) { return '<option value="' + s + '"' + (s === r.status ? ' selected' : '') + '>' + s + '</option>'; }).join('');
        Kom.dialog({
          judul: 'Ubah status — ' + (r.nama_sdm || ''),
          isi: '<label class="bidang lebar"><span>Status peserta</span><select id="sh-status-pilih" name="status">' + ops + '</select></label>' +
            '<p class="meta" style="margin-top:8px">Status «Lulus» menerbitkan sertifikat dan menandai label syahadah pada data ustadz/ah.</p>',
          labelOk: 'Simpan',
          onOk: function (data, mk) {
            var baru = data.status;
            if (!baru) { mk.galat('Pilih status.'); return; }
            if (baru === 'Lulus' && !confirm('Tandai ' + (r.nama_sdm || 'peserta') + ' LULUS Syahadah ' + romawi(r.level_syahadah) + '? Sertifikat akan diterbitkan.')) { mk.tutup(); return; }
            return T('sh.peserta.status', { id_registrasi: r.id_registrasi, status: baru }, { lengkap: true }).then(function (res) {
              mk.tutup();
              Kom.toast('Status: ' + baru + (res.data && res.data.nomor_sertifikat ? ' • Sertifikat ' + res.data.nomor_sertifikat : ''));
              Kom.segar(); muat(true);
            });
          }
        });
      });
      return muat(false);
    }
  };

  /* ============== PEMBAYARAN ============== */
  /** Pilihan kecamatan untuk filter (wilayah dalam cakupan + kecamatan yang ada di data). */
  function opsiKecamatanBayar(ref, baris) {
    var map = {};
    ((ref && ref.wilayah) || []).forEach(function (w) { map[w.id_kecamatan] = w.nama; });
    (baris || []).forEach(function (r) { if (r.id_kecamatan && !map[r.id_kecamatan]) map[r.id_kecamatan] = r.nama_kecamatan || r.id_kecamatan; });
    return Object.keys(map).map(function (k) { return { v: k, t: map[k] }; }).sort(function (a, b) { return String(a.t).localeCompare(String(b.t), 'id'); });
  }

  Halaman['sh-bayar'] = {
    muat: function () {
      return [['sh.bayar', Kom.payKecAwal({ q: '', hal: 1, ukuran: 25, id_agenda_sh: '' })], ['sh.agenda', { hal: 1, ukuran: 40 }], ['ref.data', {}]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var bisaCatat = bolehUnit(me);
      var st = { q: '', hal: 1, ukuran: 25, agenda: '', kec: '', mode: 'terdaftar' };
      var dataBayar = null, agendas = [], ref = null;
      var semuaKeg = [], tampilKeg = [], cacheKeg = { ag: null, baris: null };

      /** Semua peserta terdaftar pada agenda terpilih (semua halaman server), di-cache per agenda. */
      function ambilKegAgenda(opt) {
        if (cacheKeg.baris && cacheKeg.ag === st.agenda) return Promise.resolve(cacheKeg.baris);
        return ambilSemuaPeserta_({ q: '', id_agenda_sh: st.agenda }, opt).then(function (ps) {
          var baris = (ps && ps.baris) || [];
          cacheKeg = { ag: st.agenda, baris: baris };
          return baris;
        });
      }

      /** Saring peserta terdaftar di klien: kecamatan & pencarian (nama / nomor unit / unit / kecamatan). */
      function saringKeg() {
        var ql = String(st.q || '').trim().toLowerCase();
        return (semuaKeg || []).filter(function (p) {
          if (st.kec && String(p.id_kecamatan || '') !== String(st.kec)) return false;
          if (ql) {
            var s = String((p.nama_sdm || '') + ' ' + (p.nomor_unit || '') + ' ' + (p.nama_unit || '') + ' ' + (p.nama_kecamatan || '')).toLowerCase();
            if (s.indexOf(ql) < 0) return false;
          }
          return true;
        });
      }

      function muat(paksa) {
        var opt = paksa ? { paksa: true } : undefined;
        var pay = { q: st.q, hal: st.hal, ukuran: st.ukuran, id_agenda_sh: st.agenda, id_kecamatan: st.kec };
        var daftar = [
          Q('sh.bayar', pay, opt),
          Q('sh.agenda', { hal: 1, ukuran: 40 }, opt),
          Q('ref.data', {}, opt)
        ];
        /* Peserta terdaftar dimuat SEMUA halaman (bukan hanya 100 baris pertama) agar
           kecamatan lain seperti Tarakan Timur ikut tampil & ringkasannya akurat. */
        if (st.mode === 'terdaftar') {
          if (paksa) cacheKeg = { ag: null, baris: null };
          daftar.push(st.agenda ? ambilKegAgenda(opt) : Promise.resolve([]));
        }
        return Promise.all(daftar).then(function (r) {
          if (ctx.basi()) return;
          dataBayar = r[0] || { baris: [], total: 0 };
          agendas = (r[1] && r[1].baris) || [];
          ref = r[2] || {};
          Kom.ref = ref;
          semuaKeg = (st.mode === 'terdaftar' && r[3]) ? (r[3] || []) : [];
          gambar();
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Pembayaran Syahadah', 'Catat dan verifikasi pembayaran peserta.', 'sh-bayar', er); });
      }

      function pilihanAgenda() {
        var h = '<option value="">Semua agenda</option>';
        agendas.forEach(function (a) {
          h += '<option value="' + esc(a.id_agenda_sh) + '"' + (String(a.id_agenda_sh) === String(st.agenda) ? ' selected' : '') + '>' +
            esc((a.judul || '-') + ' — Syahadah ' + romawi(a.level_syahadah) + ' (' + (a.periode || '') + ')') + '</option>';
        });
        return h;
      }

      function pilihanKec(baris) {
        var opsi = opsiKecamatanBayar(ref, baris);
        if (st.kec && !opsi.some(function (o) { return o.v === st.kec; })) opsi.unshift({ v: st.kec, t: st.kec });
        return '<option value="">Semua kecamatan</option>' + opsi.map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
        }).join('');
      }

      function gambar() {
        var h = kepala('Pembayaran Syahadah', 'Saring per agenda lalu per kecamatan untuk memproses pembayaran peserta yang terdaftar.', 'sh-bayar',
          bisaCatat ? '<button type="button" class="btn btn-hijau" id="bayar-tambah">+ Catat Pembayaran</button>' : '');
        h += '<div class="kartu">';
        h += '<div class="toolbar">' +
          '<div class="toolbar-cari"><span>⌕</span><input id="bayar-cari" type="search" placeholder="Cari nama / unit / metode…" value="' + esc(st.q) + '"/></div>' +
          '<label class="bidang" style="min-width:220px;flex:1"><span>Filter agenda</span><select id="bayar-agenda" class="filter-pilih">' + pilihanAgenda() + '</select></label>' +
          '<label class="bidang" style="min-width:170px"><span>Filter kecamatan</span><select id="bayar-kec" class="filter-pilih">' + pilihanKec(st.mode === 'terdaftar' ? semuaKeg : ((dataBayar && dataBayar.baris) || [])) + '</select></label>' +
          '<button type="button" class="btn btn-ghost" id="btn-segar">↻ Segarkan</button>' +
          '</div>';
        /* Ringkasan per kecamatan pada agenda terpilih (dari semua peserta terdaftar, semua kecamatan). */
        if (st.mode === 'terdaftar') {
          var perKec = {};
          semuaKeg.forEach(function (p) {
            var k = p.id_kecamatan || '';
            if (!perKec[k]) perKec[k] = { id: k, nama: p.nama_kecamatan || k || 'Belum ditentukan', n: 0 };
            perKec[k].n++;
          });
          var kunci = Object.keys(perKec).sort(function (a, b) { return String(perKec[a].nama).localeCompare(String(perKec[b].nama), 'id'); });
          if (kunci.length) {
            h += '<div class="pr-ringkas">' + kunci.map(function (k) {
              var x = perKec[k];
              var aktif = String(st.kec) === String(x.id);
              return '<button type="button" class="pil-status' + (aktif ? ' aktif' : '') + '" data-kec="' + esc(x.id) + '"' + (x.id ? '' : ' title="Kecamatan belum diketahui"' ) + '>' + esc(x.nama) + ' · ' + x.n + ' peserta</button>';
            }).join('') + '</div>';
          }
        }
        h += '</div>';

        /* Tab: Peserta terdaftar (per agenda) vs Pembayaran tercatat. */
        h += '<div class="tab-pill" style="margin-top:0"><button type="button" class="tab-tombol' + (st.mode === 'terdaftar' ? ' aktif' : '') + '" data-mode="terdaftar">Peserta terdaftar' + (st.agenda ? '' : ' (pilih agenda)') + '</button>' +
          '<button type="button" class="tab-tombol' + (st.mode === 'catat' ? ' aktif' : '') + '" data-mode="catat">Pembayaran tercatat</button></div>';

        if (st.mode === 'terdaftar') {
          if (!st.agenda) {
            h += kosongKartu('Pilih agenda terlebih dahulu', 'Daerah «Filter agenda» di atas memuat nama/judul agenda. Setelah dipilih, daftar peserta yang terdaftar pada agenda tersebut tampil di sini (bisa disaring lagi per kecamatan).');
            Kom.gantiIsi(ctx.el, h);
          } else {
            var rows = tampilKeg = saringKeg();
            h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Peserta</th><th>Kecamatan</th><th>Unit (No)</th><th>Level</th><th>Status Bayar</th><th>Status Peserta</th>' + (bisaCatat ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
            if (!rows.length) h += selKosong(bisaCatat ? 7 : 6, 'Belum ada peserta terdaftar', semuaKeg.length ? 'Tidak ada peserta yang cocok dengan pencarian/kecamatan ini.' : 'Belum ada peserta pada agenda ini. Daftarkan lewat menu Pendaftaran.');
            rows.forEach(function (r, i) {
              h += '<tr><td><strong>' + esc(r.nama_sdm || '-') + '</strong></td>' +
                '<td>' + esc(r.nama_kecamatan || '—') + '</td>' +
                '<td>' + esc(r.nomor_unit ? '[' + r.nomor_unit + '] ' + (r.nama_unit || '') : (r.nama_unit || '—')) + '</td>' +
                '<td>Syahadah ' + esc(romawi(r.level_syahadah)) + '</td>' +
                '<td>' + Kom.badge(r.status_bayar || 'Belum', r.status_bayar === 'Lunas' ? 'hijau' : 'amber') + '</td>' +
                '<td>' + Kom.status(r.status) + '</td>' +
                (bisaCatat ? '<td class="kolom-aksi"><button type="button" class="btn btn-kecil btn-hijau" data-bayar="' + i + '">Rp Catat</button></td>' : '') +
                '</tr>';
            });
            h += '</tbody></table></div><p class="meta">' + Kom.angka(rows.length) + ' peserta terdaftar ditampilkan' + (st.kec ? ' untuk kecamatan terpilih' : ' (semua kecamatan)') + '.</p>';
            Kom.gantiIsi(ctx.el, h);
          }
        } else {
          var rowsB = (dataBayar && dataBayar.baris) || [], totalB = (dataBayar && dataBayar.total) || rowsB.length;
          h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Peserta</th><th>Agenda</th><th>Kecamatan</th><th>Unit (No)</th><th>Nominal</th><th>Tanggal</th><th>Metode</th><th>Status</th>' + (bisaCatat ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
          if (!rowsB.length) h += selKosong(bisaCatat ? 9 : 8, 'Belum ada pembayaran', 'Catat pembayaran lewat tombol «+ Catat Pembayaran» atau dari tab «Peserta terdaftar».');
          rowsB.forEach(function (r, i) {
            h += '<tr><td><strong>' + esc(r.nama_sdm || '-') + '</strong><br><small class="meta">' + esc(metaUnitAsal(r)) + '</small></td>' +
              '<td>' + esc(r.judul_agenda || '—') + '</td>' +
              '<td>' + esc(r.nama_kecamatan || '—') + '</td>' +
              '<td>' + esc(r.nomor_unit ? '[' + r.nomor_unit + '] ' + (r.nama_unit || '') : (r.nama_unit || '—')) + '</td>' +
              '<td>Rp ' + Kom.angka(r.nominal || 0) + '</td><td>' + esc(Kom.tgl(r.tanggal_bayar)) + '</td><td>' + esc(r.metode || '-') + '</td>' +
              '<td>' + Kom.status(r.status || 'Menunggu') + '</td>' +
              (bisaCatat ? '<td class="kolom-aksi"><button type="button" class="btn btn-kecil btn-ghost" data-edit-bayar="' + i + '">✎ Ubah</button></td>' : '') +
              '</tr>';
          });
          h += '</tbody></table></div>';
          var hal = (dataBayar && dataBayar.hal) || 1, uk = (dataBayar && dataBayar.ukuran) || 25;
          var halMax = Math.max(1, Math.ceil(totalB / uk));
          h += '<div class="tabel-kaki"><span>Menampilkan ' + (totalB ? ((hal - 1) * uk + 1) : 0) + '–' + Math.min(totalB, hal * uk) + ' dari ' + Kom.angka(totalB) + ' data</span><div class="pagina">' +
            '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.max(1, hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + '>‹</button>' +
            '<span class="pagina-info">Hal ' + hal + ' / ' + halMax + '</span>' +
            '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.min(halMax, hal + 1) + '"' + (hal >= halMax ? ' disabled' : '') + '>›</button></div></div>';
          Kom.gantiIsi(ctx.el, h);
        }
      }

      function bukaFormBayar(dataRow, mode) {
        /* Muat peserta (terdaftar) untuk pilihan dropdown — semua halaman, ikut filter agenda/kecamatan. */
        ambilSemuaPeserta_({ q: '', id_agenda_sh: st.agenda, id_kecamatan: st.kec }).then(function (res) {
          if (ctx.basi()) return;
          var peserta = (res && res.baris) || [];
          var fields = [
            { name: 'id_registrasi', label: 'Peserta', type: 'select', wajib: true, lebar: true,
              opsi: peserta.map(function (x) { return { v: x.id_registrasi, t: labelPesertaOpsi(x) }; }) },
            { name: 'nominal', label: 'Nominal (Rp)', type: 'number', wajib: true },
            { name: 'tanggal_bayar', label: 'Tanggal Bayar', type: 'date', def: tanggalHariIni() },
            { name: 'metode', label: 'Metode', type: 'select', opsi: [{ v: 'Transfer', t: 'Transfer' }, { v: 'Tunai', t: 'Tunai' }], def: 'Transfer' },
            { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Menunggu', t: 'Menunggu' }, { v: 'Lunas', t: 'Lunas' }], def: mode === 'ubah' ? undefined : 'Menunggu' }
          ];
          if (mode === 'ubah' && dataRow) { dataRow = Object.assign({}, dataRow, { tanggal_bayar: String(dataRow.tanggal_bayar || '').slice(0, 10) }); }
          Kom.modal({ judul: (mode === 'ubah' ? 'Ubah ' : 'Tambah ') + 'Pembayaran Syahadah', isi: Kom.form(fields, dataRow || {}), labelOk: 'Simpan',
            onOk: function (form, mk) {
              mk.form = form;
              Kom.simpanModal({ simpan: 'sh.bayar.simpan', form: fields, idField: 'id_bayar', pesanSimpan: 'Pembayaran tersimpan.' }, mode, dataRow || {}, mk, me, function () { Kom.segar(); muat(true); });
            } });
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      /* Pencarian di tab «Peserta terdaftar» menyaring daftar yang sudah dimuat penuh di klien
         (tanpa panggilan jaringan per ketikan, fokus kotak cari tetap terjaga). */
      ctx.on('#bayar-cari', 'input', debounce(function (e, t) {
        st.q = t.value; st.hal = 1;
        if (st.mode === 'terdaftar') { gambar(); return; }
        muat(true);
      }, 250));
      ctx.on('#bayar-agenda', 'change', function (e, t) { st.agenda = t.value; st.hal = 1; cacheKeg = { ag: null, baris: null }; muat(true); });
      ctx.on('#bayar-kec', 'change', function (e, t) { st.kec = t.value; st.hal = 1; if (st.mode === 'terdaftar') { gambar(); return; } muat(true); });
      ctx.on('#btn-segar', 'click', function () { muat(true); });
      ctx.on('[data-mode]', 'click', function (e, t) { st.mode = t.getAttribute('data-mode'); st.hal = 1; muat(true); });
      ctx.on('[data-kec]', 'click', function (e, t) {
        var v = t.getAttribute('data-kec') || '';
        st.kec = (String(st.kec) === String(v)) ? '' : v;
        st.hal = 1;
        if (st.mode === 'terdaftar') { gambar(); return; }
        muat(true);
      });
      ctx.on('#bayar-tambah', 'click', function () { bukaFormBayar(null, 'tambah'); });
      ctx.on('[data-bayar]', 'click', function (e, t) {
        var r = tampilKeg[Number(t.getAttribute('data-bayar'))];
        if (!r) return;
        /* Buka form langsung lewat pengisian awal: nama peserta dipilih otomatis. */
        ambilSemuaPeserta_({ q: '', id_agenda_sh: st.agenda, id_kecamatan: st.kec }).then(function (res) {
          if (ctx.basi()) return;
          var peserta = (res && res.baris) || [];
          var fields = [
            { name: 'id_registrasi', label: 'Peserta', type: 'select', wajib: true, lebar: true,
              opsi: peserta.map(function (x) { return { v: x.id_registrasi, t: labelPesertaOpsi(x) }; }) },
            { name: 'nominal', label: 'Nominal (Rp)', type: 'number', wajib: true },
            { name: 'tanggal_bayar', label: 'Tanggal Bayar', type: 'date', def: tanggalHariIni() },
            { name: 'metode', label: 'Metode', type: 'select', opsi: [{ v: 'Transfer', t: 'Transfer' }, { v: 'Tunai', t: 'Tunai' }], def: 'Transfer' },
            { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Menunggu', t: 'Menunggu' }, { v: 'Lunas', t: 'Lunas' }], def: 'Menunggu' }
          ];
          Kom.modal({ judul: 'Catat Pembayaran — ' + (r.nama_sdm || ''), isi: Kom.form(fields, { id_registrasi: r.id_registrasi }), labelOk: 'Simpan',
            onOk: function (form, mk) {
              mk.form = form;
              Kom.simpanModal({ simpan: 'sh.bayar.simpan', form: fields, idField: 'id_bayar', pesanSimpan: 'Pembayaran tersimpan.' }, 'tambah', {}, mk, me, function () { Kom.segar(); muat(true); });
            } });
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      });
      ctx.on('[data-edit-bayar]', 'click', function (e, t) {
        var r = ((dataBayar && dataBayar.baris) || [])[Number(t.getAttribute('data-edit-bayar'))];
        if (r) bukaFormBayar(r, 'ubah');
      });
      ctx.on('[data-hal]', 'click', function (e, t) { if (t.disabled) return; st.hal = Number(t.getAttribute('data-hal')) || 1; muat(true); });
      return muat(false);
    }
  };
  Halaman['sh-absensi'] = {
    muat: function () { return [['sh.agenda', { hal: 1, ukuran: 30 }], ['ref.data', {}]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var bisaTandai = bolehUnit(me);
      var st = { id: '', q: '', kec: '' }, agendas = [], ab = null, refAbs = null;
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        return Promise.all([Q('sh.agenda', { hal: 1, ukuran: 30 }, opt), Q('ref.data', {}, opt)]).then(function (r) {
          if (ctx.basi()) return;
          agendas = (r[0] && r[0].baris) || [];
          refAbs = r[1] || {};
          Kom.ref = refAbs;
          var ada = agendas.some(function (a) { return a.id_agenda_sh === st.id; });
          if (!ada) st.id = agendas[0] ? agendas[0].id_agenda_sh : '';
          if (!st.id) { ab = null; gambar(); return; }
          return Q('sh.absensi', { id_agenda_sh: st.id, id_kecamatan: st.kec, q: st.q }, opt).then(function (res) { if (ctx.basi()) return; ab = res; gambar(); });
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Absensi Syahadah', '', 'sh-absensi', er); });
      }

      function gambar() {
        var h = kepala('Absensi Syahadah', 'Kehadiran peserta & panitia pada agenda syahadah.', 'sh-absensi');
        if (!agendas.length) {
          h += '<div class="kartu">' + kosongKartu('Belum ada agenda', 'Buat agenda terlebih dahulu di menu Agenda Kegiatan.') + '</div>';
          Kom.gantiIsi(ctx.el, h); return;
        }
        h += '<div class="kartu"><div class="toolbar"><label class="bidang" style="flex:1;min-width:220px"><span>Agenda</span><select id="sh-ab-ag" class="filter-pilih">' +
          agendas.map(function (a) { return '<option value="' + esc(a.id_agenda_sh) + '"' + (a.id_agenda_sh === st.id ? ' selected' : '') + '>' + esc((a.judul || '-') + ' — Syahadah ' + romawi(a.level_syahadah)) + '</option>'; }).join('') +
          '</select></label>' +
          '<div class="toolbar-cari"><span>⌕</span><input id="sh-ab-cari" type="search" placeholder="Cari nama / unit…" value="' + esc(st.q) + '"/></div>' +
          '<select id="sh-ab-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
          '<option value="">Semua kecamatan</option>' + Kom.opsiFilterKec(refAbs || Kom.ref, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select></div>';
        if (!ab) { h += '<p class="meta">Memuat absensi…</p></div>'; Kom.gantiIsi(ctx.el, h); return; }
        var ag = ab.agenda || {};
        h += '<div class="kartu-kepala"><div><h3>Token Absensi</h3><p class="meta">Bagikan token ini kepada peserta/panitia: <strong>' + esc(ag.token_absensi || '-') + '</strong></p></div>' +
          '<span class="badge-pill hijau">Hadir ' + esc(String(ab.hadir || 0)) + ' / ' + esc(String(ab.total || 0)) + '</span></div>';
        var brs = ab.baris || [];
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Nama</th><th>Peran</th><th>Waktu</th><th>Status</th>' + (bisaTandai ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
        if (!brs.length) h += selKosong(bisaTandai ? 5 : 4, 'Belum ada peserta', 'Daftarkan peserta pada agenda ini terlebih dahulu.');
        brs.forEach(function (r, i) {
          h += '<tr><td><strong>' + esc(r.nama || '-') + '</strong>' + (r.peran === 'Peserta' && metaUnitAsal(r) ? '<br><small class="meta">' + esc(metaUnitAsal(r)) + '</small>' : '') + '</td><td>' + esc(r.peran || 'Peserta') + '</td><td>' + esc(r.waktu_scan || '-') + '</td>' +
            '<td>' + Kom.badge(r.hadir ? 'Hadir' : 'Belum', r.hadir ? 'hijau' : 'amber') + '</td>' +
            (bisaTandai ? '<td class="kolom-aksi"><button type="button" class="btn btn-kecil ' + (r.hadir ? 'btn-ghost' : 'btn-hijau') + '" data-h="' + i + '">' + (r.hadir ? 'Batalkan' : '✓ Hadir') + '</button></td>' : '') +
            '</tr>';
        });
        h += '</tbody></table></div></div>';
        Kom.gantiIsi(ctx.el, h);
      }

      ctx.on('#sh-ab-ag', 'change', function (e, t) { st.id = t.value; ab = null; muat(true); });
      ctx.on('#sh-ab-cari', 'input', debounce(function (e, t) { st.q = t.value; ab = null; muat(true); }, 350));
      ctx.on('#sh-ab-kec', 'change', function (e, t) { st.kec = t.value; ab = null; muat(true); });
      ctx.on('[data-h]', 'click', function (e, t) {
        if (!ab) return;
        var r = (ab.baris || [])[Number(t.getAttribute('data-h'))];
        if (!r) return;
        t.disabled = true;
        T('sh.absensi.simpan', { id_agenda_sh: st.id, id_registrasi: r.id_registrasi || '', id_sdm: r.id_sdm, peran: r.peran || 'Peserta', mode: r.hadir ? 'batal' : 'hadir' }, { lengkap: true })
          .then(function () { Kom.toast(r.hadir ? 'Kehadiran dibatalkan.' : 'Kehadiran ' + (r.nama || '') + ' tercatat.'); Kom.segar(); muat(true); })
          .catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
      });
      return muat(false);
    }
  };

  /* ============== KATEGORI / SOAL / PEDOMAN ============== */
  function halamanFilter(cfg) {
    Halaman[cfg.id] = {
      muat: function () { return [['sh.agenda', { hal: 1, ukuran: 40 }]]; },
      render: function (ctx) {
        siapkan(ctx);
        var me = Sesi.me() || {};
        var boleh = bolehKelola(me);
        var st = { ag: '', kat: '' };
        var agendas = [], kats = [], rows = [];

        function muat(refresh) {
          var opt = refresh ? { paksa: true } : undefined;
          return Q('sh.agenda', { hal: 1, ukuran: 40 }, opt).then(function (r) {
            if (ctx.basi()) return;
            agendas = (r && r.baris) || [];
            var ada = agendas.some(function (a) { return a.id_agenda_sh === st.ag; });
            if (!ada) st.ag = agendas[0] ? agendas[0].id_agenda_sh : '';
            if (!st.ag) { kats = []; rows = []; gambar(); return; }
            return Q('sh.kategori', { id_agenda_sh: st.ag, hal: 1, ukuran: 50 }, opt).then(function (k) {
              if (ctx.basi()) return;
              kats = (k && k.baris) || [];
              if (!cfg.needKat) { rows = kats; gambar(); return; }
              var adaKat = kats.some(function (x) { return x.id_kategori === st.kat; });
              if (!adaKat) st.kat = kats[0] ? kats[0].id_kategori : '';
              if (!st.kat) { rows = []; gambar(); return; }
              return Q(cfg.aksi, { id_kategori: st.kat, hal: 1, ukuran: 100 }, opt).then(function (d) {
                if (ctx.basi()) return;
                rows = (d && d.baris) || [];
                gambar();
              });
            });
          }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, cfg.judul, cfg.sub, cfg.id, er); });
        }

        function gambar() {
          var bisaTambah = boleh && (!cfg.needKat || kats.length > 0);
          var h = kepala(cfg.judul, cfg.sub, cfg.id, boleh ? '<button type="button" class="btn btn-hijau" id="sh-tmb"' + (bisaTambah ? '' : ' disabled') + '>+ ' + esc(cfg.tombol) + '</button>' : '');
          h += '<div class="kartu">';
          if (!agendas.length) {
            h += kosongKartu('Belum ada agenda', 'Buat agenda kegiatan terlebih dahulu di menu Agenda.');
            h += '</div>'; Kom.gantiIsi(ctx.el, h); return;
          }
          h += '<div class="toolbar"><label class="bidang" style="flex:1;min-width:200px"><span>Agenda</span><select id="sh-ag" class="filter-pilih">' +
            agendas.map(function (a) { return '<option value="' + esc(a.id_agenda_sh) + '"' + (a.id_agenda_sh === st.ag ? ' selected' : '') + '>' + esc((a.judul || '-') + ' — Syahadah ' + romawi(a.level_syahadah) + ' • ' + (a.periode || '')) + '</option>'; }).join('') +
            '</select></label>';
          if (cfg.needKat) {
            h += '<label class="bidang" style="flex:1;min-width:200px"><span>Kategori</span><select id="sh-kat" class="filter-pilih">' +
              (kats.length ? kats.map(function (k) { return '<option value="' + esc(k.id_kategori) + '"' + (k.id_kategori === st.kat ? ' selected' : '') + '>' + esc((k.nama_kategori || '') + ' (' + String(k.bobot || 0) + '%)') + '</option>'; }).join('') : '<option value="">Belum ada kategori</option>') +
              '</select></label>';
          }
          h += '</div>';
          if (cfg.needKat && !kats.length && boleh) h += '<p class="meta" style="margin-bottom:10px">Tambahkan kategori pada menu <a href="#/sh-bank">Soal & Pedoman</a> untuk agenda ini terlebih dahulu.</p>';
          h += '<div class="table-wrap"><table class="tabel"><thead><tr>' + cfg.kolom.map(function (k) { return '<th>' + esc(k.label) + '</th>'; }).join('') + (boleh ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
          if (!rows.length) h += selKosong(cfg.kolom.length + (boleh ? 1 : 0), cfg.kosong || 'Belum ada data', cfg.needKat && !kats.length ? 'Kategori belum tersedia untuk agenda ini.' : 'Klik tombol tambah untuk menambahkan data.');
          rows.forEach(function (r, i) {
            h += '<tr>' + cfg.kolom.map(function (k) {
              var isi = k.render ? k.render(r) : esc((r[k.key] !== undefined && r[k.key] !== null && r[k.key] !== '') ? r[k.key] : '-');
              return '<td>' + isi + '</td>';
            }).join('') +
              (boleh ? '<td class="kolom-aksi"><button type="button" class="btn btn-kecil btn-ghost" data-edit="' + i + '">✎ Ubah</button></td>' : '') + '</tr>';
          });
          h += '</tbody></table></div></div>';
          Kom.gantiIsi(ctx.el, h);
        }

        function bukaForm(dataRow, mode) {
          var fields = cfg.form(kats);
          var ag = agendas.filter(function (a) { return a.id_agenda_sh === st.ag; })[0] || {};
          var def = Object.assign({}, dataRow || {});
          if (cfg.needKat) def.id_kategori = (dataRow && dataRow.id_kategori) || st.kat;
          var isi = (mode === 'ubah' ? '' : '<p class="meta" style="margin:0 0 10px">Agenda: <strong>' + esc(ag.judul || '-') + '</strong></p>') + Kom.form(fields, def);
          Kom.modal({ judul: (mode === 'ubah' ? 'Ubah ' : 'Tambah ') + cfg.nama, isi: isi, labelOk: 'Simpan',
            onOk: function (fm, mk) {
              mk.form = fm;
              Kom.simpanModal({
                simpan: cfg.simpan, form: fields, idField: cfg.idField, pesanSimpan: cfg.nama + ' tersimpan.',
                payloadSimpan: function (data, m) {
                  if (!cfg.needKat) data.id_agenda_sh = st.ag;
                  else if (!data.id_kategori) data.id_kategori = st.kat;
                  return { mode: m, data: data };
                }
              }, mode, dataRow || {}, mk, me, function () { Kom.segar(); muat(true); });
            } });
        }

        ctx.on('#sh-ag', 'change', function (e, t) { st.ag = t.value; st.kat = ''; muat(true); });
        ctx.on('#sh-kat', 'change', function (e, t) { st.kat = t.value; muat(true); });
        ctx.on('#sh-tmb', 'click', function (e, t) { if (t.disabled) return; bukaForm(null, 'tambah'); });
        ctx.on('[data-edit]', 'click', function (e, t) { bukaForm(rows[Number(t.getAttribute('data-edit'))], 'ubah'); });
        return muat(false);
      }
    };
  }


  /* ============== BANK SOAL & PEDOMAN (gabungan) ============== */
  Halaman['sh-bank'] = {
    muat: function () { return [['sh.agenda', { hal: 1, ukuran: 40 }]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {}, boleh = bolehKelola(me);
      var st = { ag: (ctx.q && ctx.q.ag) || '', kat: '' };
      var bank = null, agendas = [];

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        return Q('sh.agenda', { hal: 1, ukuran: 40 }, opt).then(function (r) {
          if (ctx.basi()) return;
          agendas = (r && r.baris) || [];
          if (!st.ag && agendas[0]) st.ag = agendas[0].id_agenda_sh;
          if (!st.ag) { bank = { kategori: [] }; gambar(); return; }
          return Q('sh.bank', { id_agenda_sh: st.ag }, opt).then(function (b) {
            if (ctx.basi()) return;
            bank = b || { kategori: [] };
            if (!st.kat && bank.kategori && bank.kategori[0]) st.kat = bank.kategori[0].id_kategori;
            gambar();
          });
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Bank Soal & Pedoman', '', 'sh-bank', er); });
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
        var h = kepala('Soal & Pedoman', 'Atur metode penilaian, kisi-kisi, dan butir per kategori materi.', 'sh-bank');
        h += '<div class="sh-bank-toolbar"><label class="sh-field sh-field-inline"><span class="sh-field-label">Agenda kegiatan</span>' +
          '<select id="sh-bk-ag" class="sh-input">' + agendas.map(function (a) {
            return '<option value="' + esc(a.id_agenda_sh) + '"' + (a.id_agenda_sh === st.ag ? ' selected' : '') + '>' + esc(a.judul || a.id_agenda_sh) + '</option>';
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
          var met = shNormMetode(k.metode_nilai);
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
          if (window.Data && Data.setelahTulis) Data.setelahTulis(['sh.bank'], []);
          gambar();
          return true;
        }
        return false;
      }

      ctx.on('#sh-bk-ag', 'change', function (e, t) { st.ag = t.value; st.kat = ''; bank = null; muat(true); });
      ctx.on('.sh-kat-btn', 'click', function (e, t) { st.kat = t.getAttribute('data-kat'); gambar(); });
      ctx.on('#sh-bk-tambah-kat', 'click', function () {
        var nama = prompt('Nama kategori materi:');
        if (!nama || !st.ag) return;
        var katsAda = (bank && bank.kategori) || [];
        var urutBaru = katsAda.reduce(function (m, z) { return Math.max(m, Number(z.urutan) || 0); }, 0) + 1;
        T('sh.bank.simpan', { data: { id_agenda_sh: st.ag, kategori: { nama_kategori: nama, metode_nilai: 'jumlah', nilai_maks: 100, min_lulus: 75, urutan: urutBaru } } }, { lengkap: true })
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
          id_agenda_sh: st.ag,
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
        T('sh.bank.simpan', { data: payload }, { lengkap: true }).then(function (res) {
          Kom.toast('Pedoman tersimpan');
          var d = (res && res.data) || res;
          if (!terapkanBankBaru(d.bank)) return muat(true);
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { t.disabled = false; });
      });
      return muat(false);
    }
  };
  Halaman['sh-kategori'] = Halaman['sh-bank'];
  Halaman['sh-soal'] = Halaman['sh-bank'];
  Halaman['sh-pedoman'] = Halaman['sh-bank'];

  /* ============== INPUT NILAI ============== */
  Halaman['sh-nilai'] = {
    muat: function (q) {
      var pay = { hal: 1, ukuran: 50 };
      if (q && q.ag) { pay.id_agenda_sh = q.ag; }
      if (q && q.reg) { pay.id_registrasi = q.reg; }
      return [['sh.nilai.bootstrap', pay]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var bisaImpor = bolehUnit(me);
      var semuaPeserta = [], agendas = [], pesertaTotal = 0, pesertaHal = 1;
      var st = { reg: (ctx.q && ctx.q.reg) || '', ag: (ctx.q && ctx.q.ag) || '', q: '', kec: '', agSiap: false };
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      var data = null, seqNilai = 0, muatSemuaJanji = null;

      function terapkanBootstrap_(boot) {
        boot = boot || {};
        agendas = (boot.agenda && boot.agenda.baris) || [];
        var ps = boot.peserta || {};
        semuaPeserta = (ps.baris || []).slice();
        pesertaTotal = Number(ps.total) || semuaPeserta.length;
        pesertaHal = Number(ps.hal) || 1;
        if (boot.nilai) data = boot.nilai;
      }

      function pesertaById(id) {
        for (var i = 0; i < semuaPeserta.length; i++) if (String(semuaPeserta[i].id_registrasi) === String(id)) return semuaPeserta[i];
        return null;
      }
      function nomorIndukPeserta(p) {
        if (!p) return '';
        var sdm = (Kom.ref && Kom.ref.sdm) || [];
        for (var i = 0; i < sdm.length; i++) if (String(sdm[i].id_sdm) === String(p.id_sdm)) return sdm[i].nomor_induk || '';
        return p.nomor_induk || '';
      }

      function saringPeserta() {
        return semuaPeserta.filter(function (p) {
          if (st.ag && String(p.id_agenda_sh) !== String(st.ag)) return false;
          if (st.kec && String(p.id_kecamatan || '') !== String(st.kec)) return false;
          if (st.q) {
            var ql = st.q.toLowerCase();
            var s = String((p.nama_sdm || '') + ' ' + nomorIndukPeserta(p) + ' ' + (p.nomor_unit || '') + ' ' + (p.nama_kecamatan || '')).toLowerCase();
            if (s.indexOf(ql) < 0) return false;
          }
          return true;
        });
      }

      /** Muat ulang data nilai peserta terpilih saja (dengan penjaga urutan agar ketikan cepat tidak tumpang tindih). */
      function muatNilai(opt, dariCari) {
        var reg = st.reg;
        if (!reg) { data = null; gambar(); return Promise.resolve(); }
        var seq = ++seqNilai;
        return Q('sh.nilai', { id_registrasi: reg }, opt).then(function (n) {
          if (ctx.basi() || seq !== seqNilai || reg !== st.reg) return;
          data = n;
          gambar(dariCari ? 'cari' : null);
        }).catch(function (er) { if (!ctx.basi() && seq === seqNilai) Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      function muatPesertaServer_(opt, pakaiCari) {
        if (!st.ag) return Promise.resolve();
        var pay = { hal: 1, ukuran: pakaiCari && st.q ? 100 : 50, id_agenda_sh: st.ag, id_kecamatan: st.kec || '', q: pakaiCari ? (st.q || '') : '' };
        return Q('sh.peserta', pay, opt).then(function (ps) {
          if (ctx.basi()) return;
          semuaPeserta = (ps && ps.baris) || [];
          pesertaTotal = Number(ps && ps.total) || semuaPeserta.length;
          pesertaHal = Number(ps && ps.hal) || 1;
        });
      }

      function pastikanSemuaPeserta_(opt) {
        if (muatSemuaJanji) return muatSemuaJanji;
        if (pesertaTotal <= semuaPeserta.length) return Promise.resolve();
        muatSemuaJanji = ambilSemuaPeserta_({ q: '', id_agenda_sh: st.ag, id_kecamatan: st.kec }, opt).then(function (ps) {
          if (ctx.basi()) return;
          semuaPeserta = (ps && ps.baris) || [];
          pesertaTotal = Number(ps && ps.total) || semuaPeserta.length;
        }).finally(function () { muatSemuaJanji = null; });
        return muatSemuaJanji;
      }

      function pastikanRef_(opt) {
        if (Kom.ref && Kom.ref.wilayah && Kom.ref.wilayah.length) return Promise.resolve(Kom.ref);
        return Q('ref.data', {}, opt).then(function (r) { Kom.ref = r || Kom.ref; return Kom.ref; });
      }

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        function lanjutSetelahBoot(boot) {
          if (ctx.basi()) return;
          terapkanBootstrap_(boot);
          if (!st.agSiap) {
            if (!st.ag && agendas[0]) st.ag = String(agendas[0].id_agenda_sh);
            st.agSiap = true;
          } else if (st.ag && !agendas.some(function (a) { return String(a.id_agenda_sh) === String(st.ag); })) {
            st.ag = '';
          }
          var daftar = saringPeserta();
          if (!daftar.some(function (x) { return String(x.id_registrasi) === String(st.reg); })) st.reg = daftar[0] ? daftar[0].id_registrasi : '';
          if (!st.reg) { if (!boot.nilai) data = null; gambar(); return; }
          if (boot.nilai && String(boot.nilai.id_registrasi || '') === String(st.reg)) { gambar(true); return; }
          return muatNilai(opt, true);
        }
        if (!refresh && ctx.muat && ctx.muat.spes && ctx.muat.spes[0] && ctx.muat.spes[0][0] === 'sh.nilai.bootstrap' && ctx.muat.hasil && ctx.muat.hasil[0]) {
          return pastikanRef_(opt).then(function () { return lanjutSetelahBoot(ctx.muat.hasil[0]); });
        }
        var pay = { hal: 1, ukuran: 50, id_agenda_sh: st.ag || (ctx.q && ctx.q.ag) || '', id_kecamatan: st.kec || '', id_registrasi: st.reg || '' };
        return pastikanRef_(opt).then(function () {
          return Q('sh.nilai.bootstrap', pay, opt);
        }).then(lanjutSetelahBoot)
          .catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Input Nilai', '', 'sh-nilai', er); });
      }

      function sudahDinilai(p) {
        return ['Dinilai', 'Lulus', 'Tidak Lulus'].indexOf(p.status || '') >= 0 || (p.nilai_akhir && Number(p.nilai_akhir) > 0);
      }

      function gambarListPeserta(daftar) {
        var tampil = daftar.length;
        var labelCnt = st.q ? (Kom.angka(tampil) + ' cocok') : (Kom.angka(tampil) + (pesertaTotal > tampil ? ' / ' + Kom.angka(pesertaTotal) : '') + ' peserta');
        var h = '<div class="sh-split-kepala"><h3 class="sh-split-judul">Daftar Peserta</h3><span class="sh-count">' + labelCnt + '</span></div><ul class="sh-list-peserta">';
        daftar.forEach(function (p) {
          var aktif = String(p.id_registrasi) === String(st.reg);
          var ni = nomorIndukPeserta(p);
          h += '<li><button type="button" class="sh-peserta-btn' + (aktif ? ' aktif' : '') + '" data-reg="' + esc(p.id_registrasi) + '">' +
            '<strong>' + esc(p.nama_sdm || '-') + '</strong><span class="meta">' + esc([ni || p.nomor_unit || '', p.nama_kecamatan || ''].filter(Boolean).join(' • ')) + '</span>' +
            (sudahDinilai(p) ? Kom.badge('Sudah dinilai', 'hijau') : Kom.badge('Belum dinilai', 'abu')) + '</button></li>';
        });
        h += '</ul>';
        if (!daftar.length) h += '<p class="meta sh-split-kosong">Tidak ada peserta yang cocok. Ubah kata pencarian atau filter kecamatan.</p>';
        return h;
      }

      function gambarDaftarSaja() {
        var el = ctx.el.querySelector('#sh-nilai-kiri');
        if (!el) return;
        el.innerHTML = gambarListPeserta(saringPeserta());
      }

      function isiRingkas() {
        var box = ctx.el.querySelector('#sh-n-ringkas');
        if (!box) return;
        var baris = (data && data.baris) || [];
        if (!baris.length) { box.innerHTML = ''; return; }
        var total = 0, terisi = 0, gagal = 0;
        baris.forEach(function (kat, ki) {
          var blk = ctx.el.querySelector('.sh-blok-nilai[data-ki="' + ki + '"]');
          var met = shNormMetode(kat.metode_nilai);
          var maks = Number(kat.nilai_maks) || 100;
          var items = [];
          if (blk) blk.querySelectorAll('.sh-inp-butir').forEach(function (inp) {
            items.push({ skor: inp.value === '' ? '' : Number(inp.value), skor_maks: Number(inp.getAttribute('data-maks')) || maks });
          });
          var ag = hitungSkorKategori(met, items, maks);
          if (ag === null && kat.skor !== '' && kat.skor !== null && kat.skor !== undefined) ag = Number(kat.skor);
          if (ag === null) return;
          terisi++; total += ag;
          var min = Number(kat.min_lulus) || 0;
          if (min > 0 && ag < min) gagal++;
        });
        var rata = terisi ? Math.round(total / terisi * 100) / 100 : null;
        var lengkap = terisi === baris.length && baris.length > 0;
        var status, warna;
        if (!terisi) { status = 'BELUM DIISI'; warna = 'abu'; }
        else if (lengkap && gagal === 0) { status = 'LULUS'; warna = 'hijau'; }
        else if (lengkap) { status = 'REMEDIAL'; warna = 'merah'; }
        else { status = 'BELUM LENGKAP'; warna = 'amber'; }
        box.innerHTML = '<div class="sh-nilai-total"><small>Total Nilai</small><strong>' + (terisi ? total.toFixed(2) : '—') + '</strong></div>' +
          '<div class="sh-nilai-total"><small>Rata-rata</small><strong>' + (rata !== null ? rata.toFixed(2) : '—') + '</strong></div>' +
          '<div class="sh-nilai-total"><small>Status</small><strong>' + Kom.badge(status, warna) + '</strong></div>' +
          '<div class="sh-nilai-total"><small>Kategori terisi</small><strong>' + terisi + ' / ' + baris.length + '</strong></div>';
      }

      function gambar() {
        var daftar = saringPeserta();
        var h = kepala('Input Nilai', 'Pilih peserta di kiri, isi komponen penilaian di kanan.', 'sh-nilai');
        h += '<div class="kartu toolbar"><div class="toolbar-cari"><span>⌕</span><input id="sh-nq" type="search" autocomplete="off" placeholder="Cari nama / nomor induk / unit…" value="' + esc(st.q) + '"/></div>' +
          '<select id="sh-n-ag" class="filter-pilih"><option value="">Semua agenda</option>' +
          agendas.map(function (a) { return '<option value="' + esc(a.id_agenda_sh) + '"' + (String(a.id_agenda_sh) === String(st.ag) ? ' selected' : '') + '>' + esc(a.judul || '') + '</option>'; }).join('') +
          '</select>' +
          '<select id="sh-n-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
          '<option value="">Semua kecamatan</option>' + Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select>' +
          (bisaImpor ? '<button type="button" class="btn btn-ghost" id="btn-sh-n-impor">⬆ Impor Nilai CSV</button>' : '') +
          '</div>';
        if (!semuaPeserta.length) {
          h += '<div class="kartu">' + kosongKartu('Belum ada peserta', 'Daftarkan peserta di menu Pendaftaran untuk agenda ini.') + '</div>';
          Kom.gantiIsi(ctx.el, h); return;
        }
        h += '<div class="sh-split">';
        h += '<aside class="sh-split-kiri" id="sh-nilai-kiri">' + gambarListPeserta(daftar) + '</aside><div class="sh-split-kanan">';
        var pilih = pesertaById(st.reg);
        if (pilih) {
          var asalPilih = [nomorIndukPeserta(pilih) || pilih.nomor_unit || '', pilih.nama_kecamatan || '', 'Syahadah ' + romawi(pilih.level_syahadah)].filter(Boolean).join(' • ');
          var agPilih = (agendas.filter(function (a) { return String(a.id_agenda_sh) === String(pilih.id_agenda_sh); })[0] || {}).judul || '';
          h += '<div class="sh-peserta-terpilih" id="sh-n-terpilih">' +
            '<div class="sh-peserta-terpilih-isi"><small class="sh-peserta-label">Peserta terpilih</small>' +
            '<h2 class="sh-peserta-nama">' + esc(pilih.nama_sdm || '-') + '</h2>' +
            '<p class="sh-peserta-meta">' + esc(asalPilih || '—') + '</p>' +
            (agPilih ? '<p class="sh-peserta-agenda">' + esc(agPilih) + '</p>' : '') + '</div>' +
            (sudahDinilai(pilih) ? Kom.badge('Sudah dinilai', 'hijau') : Kom.badge('Belum dinilai', 'abu')) + '</div>';
        } else {
          h += kosongKartu('Pilih peserta', 'Ketik nama peserta di kotak pencarian lalu pilih salah satu dari daftar kiri.');
        }
        var baris = (data && data.baris) || [];
        if (pilih && data === null) h += '<p class="meta">Memuat data nilai peserta…</p>';
        else if (pilih && !baris.length) h += kosongKartu('Belum ada kategori', 'Atur bank soal & pedoman untuk agenda peserta ini.');
        baris.forEach(function (kat, ki) {
          var met = shNormMetode(kat.metode_nilai);
          var butir = kat.butir && kat.butir.length ? kat.butir : [{ id_soal: '', judul_butir: 'Nilai', skor_maks: kat.nilai_maks, skor: kat.skor, teks_soal: '' }];
          var agreg = hitungSkorKategori(met, butir, kat.nilai_maks);
          var tersimpan = (kat.skor !== '' && kat.skor !== null && kat.skor !== undefined);
          if (agreg === null && tersimpan) agreg = Number(kat.skor);   // nilai kategori hasil impor (belum diisi per butir)
          var min = Number(kat.min_lulus) || 0;
          var lolos = agreg !== null && (min <= 0 || agreg >= min);
          h += '<article class="sh-nilai-kat sh-blok-nilai" data-ki="' + ki + '" data-metode="' + met + '" data-maks="' + esc(String(kat.nilai_maks || 100)) + '">';
          h += '<header class="sh-nilai-kat-head"><h4>' + esc(kat.nama_kategori) + '</h4>';
          h += '<span class="sh-nilai-kat-meta">' + esc(shMetodeLabel(met)) + ' · maks ' + esc(String(kat.nilai_maks || 100));
          if (min > 0) h += ' · min ' + esc(String(min));
          h += '</span></header>';
          butir.forEach(function (b, bi) {
            var lbl = b.judul_butir || ('Butir ' + (bi + 1));
            h += '<label class="sh-field sh-field-inline-nilai"><span class="sh-field-label">' + esc(lbl) + ' <span class="sh-hint">maks ' + esc(String(b.skor_maks || kat.nilai_maks)) + '</span></span>';
            h += '<input type="number" min="0" step="any" class="sh-input sh-inp-butir" data-ki="' + ki + '" data-id="' + esc(String(b.id_soal || '')) + '" data-maks="' + esc(String(b.skor_maks || kat.nilai_maks)) + '" value="' + esc(b.skor === '' || b.skor === undefined ? '' : String(b.skor)) + '"/></label>';
            if (b.teks_soal) h += '<p class="sh-indikator">' + esc(b.teks_soal) + '</p>';
          });
          var labelAg = met === 'rata' ? 'Rata-rata' : 'Jumlah';
          h += '<p class="sh-nilai-ringkas">' + labelAg + ': <b class="sh-agregat-' + ki + '">' + (agreg !== null ? agreg.toFixed(2) : '—') + '</b>';
          if (tersimpan && hitungSkorKategori(met, butir, kat.nilai_maks) === null) h += ' · nilai kategori (impor), belum per butir';
          else if (tersimpan) h += ' · tersimpan <b>' + esc(String(kat.skor)) + '</b>';
          if (agreg !== null && min > 0) h += ' · ' + (lolos ? Kom.badge('Lulus', 'hijau') : Kom.badge('Belum min', 'merah'));
          if (kat.predikat) h += ' ' + Kom.badge(kat.predikat, warnaPredikat(kat.predikat));
          h += '</p></article>';
        });
        if (pilih && baris.length) {
          h += '<div class="sh-nilai-ringkas-kartu" id="sh-n-ringkas"></div>';
          h += '<div class="form-aksi"><button type="button" class="btn" id="sh-n-simpan">Simpan Nilai</button>' +
            '<button type="button" class="btn btn-hijau" id="sh-n-lanjut">Simpan &amp; Lanjut</button></div>';
        }
        h += '</div></div>';
        Kom.gantiIsi(ctx.el, h);
        isiRingkas();
      }

      function kumpulNilai() {
        var baris = (data && data.baris) || [];
        return baris.map(function (kat, ki) {
          var blk = ctx.el.querySelector('.sh-blok-nilai[data-ki="' + ki + '"]');
          if (!blk) return null;
          var butir = [];
          blk.querySelectorAll('.sh-inp-butir').forEach(function (inp) {
            butir.push({
              id: inp.getAttribute('data-id'),
              id_soal: inp.getAttribute('data-id'),
              skor: inp.value === '' ? '' : Number(inp.value)
            });
          });
          /* Kategori yang semua butirnya kosong tidak dikirim — agar nilai kategori hasil impor tidak tertimpa 0. */
          if (!butir.some(function (b) { return b.skor !== ''; })) return null;
          return { id_registrasi: st.reg, id_kategori: kat.id_kategori, butir: butir };
        }).filter(Boolean);
      }

      function refreshAgregatKat(ki) {
        var blk = ctx.el.querySelector('.sh-blok-nilai[data-ki="' + ki + '"]');
        if (!blk) return;
        var met = blk.getAttribute('data-metode') || 'jumlah';
        var maks = Number(blk.getAttribute('data-maks')) || 100;
        var items = [];
        blk.querySelectorAll('.sh-inp-butir').forEach(function (inp) {
          items.push({ skor: inp.value === '' ? '' : Number(inp.value), skor_maks: Number(inp.getAttribute('data-maks')) || maks });
        });
        var ag = hitungSkorKategori(met, items, maks);
        var el = blk.querySelector('.sh-agregat-' + ki);
        if (el) el.textContent = ag !== null ? ag.toFixed(2) : '—';
        isiRingkas();
      }

      function simpan(lanjut) {
        var items = kumpulNilai();
        if (!items.length) { Kom.toast('Belum ada skor yang diisi. Isi butir nilai atau gunakan Impor CSV.', 'galat'); return; }
        T('sh.nilai.simpan.batch', { data: { id_registrasi: st.reg, nilai: items } }, { lengkap: true }).then(function (rr) {
          var d = (rr && rr.data) || rr;
          var rk = d.rekap || {};
          var msg = 'Nilai tersimpan — rata-rata ' + (rk.nilai_akhir != null ? rk.nilai_akhir : '-');
          if (rk.lengkap) msg += rk.lulus ? ' · Lulus' : ' · Remedial';
          else if (rk.predikat) msg += ' (' + rk.predikat + ')';
          Kom.toast(msg);
          if (window.Data && Data.setelahTulis) Data.setelahTulis(['sh.nilai', 'sh.nilai.bootstrap', 'sh.peserta', 'sh.rekap', 'sh.rekap.bootstrap', 'sh.agenda'], []);
          if (lanjut) {
            return pastikanSemuaPeserta_({ paksa: true }).then(function () {
              if (ctx.basi()) return;
              var daftar = saringPeserta();
              var idx = daftar.findIndex(function (p) { return String(p.id_registrasi) === String(st.reg); });
              if (idx >= 0 && daftar[idx + 1]) { st.reg = daftar[idx + 1].id_registrasi; return muat(true); }
              Kom.toast('Sudah peserta terakhir pada filter ini.', 'info');
            });
          }
          return muat(true);
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      /* Pencarian menyaring daftar peserta di sisi klien saja — kotak cari tidak dirender ulang
         sehingga fokus & ketikan tidak terputus, dan semua peserta (semua kecamatan) ikut dicari. */
      ctx.on('#sh-nq', 'input', debounce(function (e, t) {
        st.q = t.value;
        muatPesertaServer_(undefined, true).then(function () { if (!ctx.basi()) gambarDaftarSaja(); });
      }, 280));
      ctx.on('#sh-n-ag', 'change', function (e, t) { st.ag = t.value; st.agSiap = true; st.reg = ''; data = null; muat(true); });
      ctx.on('#sh-n-kec', 'change', function (e, t) { st.kec = t.value; st.reg = ''; data = null; muat(true); });
      ctx.on('.sh-peserta-btn', 'click', function (e, t) {
        var id = t.getAttribute('data-reg');
        if (!id || id === st.reg) return;
        st.reg = id; data = null; gambar();
        muatNilai(undefined, false);
      });
      ctx.on('#btn-sh-n-impor', 'click', function () {
        if (!agendas.length) { Kom.toast('Belum ada agenda kegiatan. Buat agenda di menu Agenda Kegiatan terlebih dahulu.', 'galat'); return; }
        var opsi = agendas.map(function (a) { return { v: a.id_agenda_sh, t: (a.judul || a.id_agenda_sh) + (a.periode ? ' — ' + a.periode : '') }; });
        var def = st.ag ? st.ag : (agendas[0] ? agendas[0].id_agenda_sh : '');
        shBukaImpor({
          judul: 'Impor Nilai Syahadah',
          aksi: 'sh.nilai.impor',
          jenisTemplate: 'nilai',
          wajibAgenda: true,
          agendaOpsi: opsi,
          idAgendaDefault: def,
          ket: 'Satu kolom per kategori = nilai akhir kategori (0–nilai maksimal). Kolom «Nomor Induk» atau «Nama» wajib ada. Unduh template sesuai agenda agar nama kolom kategori persis sama; peserta harus sudah terdaftar di agenda tersebut. Nilai yang diisi akan menimpa nilai kategori sebelumnya.',
          namaTemplate: 'template-nilai-syahadah',
          konfirmasi: 'Simpan nilai dari berkas ini ke data Syahadah? Nilai kategori yang sudah ada akan ditimpa.',
          pesanSelesai: function (d) {
            return 'Impor nilai selesai: ' + (d.peserta || 0) + ' peserta, ' + (d.nilai_kategori || 0) + ' nilai kategori' + (d.gagal ? ', ' + d.gagal + ' gagal' : '') + '.';
          },
          onSelesai: function (d, agDipakai) {
            if (agDipakai) { st.ag = String(agDipakai); st.agSiap = true; st.reg = ''; }
            muat(true);
          }
        });
      });
      ctx.on('.sh-inp-butir', 'input', function (e, t) {
        var maks = Number(t.getAttribute('data-maks')) || 0;
        if (maks && Number(t.value) > maks) t.value = String(maks);
        refreshAgregatKat(t.getAttribute('data-ki'));
      });
      ctx.on('#sh-n-simpan', 'click', function () { simpan(false); });
      ctx.on('#sh-n-lanjut', 'click', function () { simpan(true); });
      return muat(false);
    }
  };

  /* ============== REKAP NILAI ============== */
  Halaman['sh-rekap'] = {
    muat: function (q) {
      var pay = { q: '' };
      if (q && q.ag) pay.id_agenda_sh = q.ag;
      return [['sh.rekap.bootstrap', pay]];
    },
    render: function (ctx) {
      siapkan(ctx);
      var st = { q: '', ag: (ctx.q && ctx.q.ag) || '', kec: '', kelulusan: '' };
      var rows = [], perKec = [], kolom = [], ringkasan = null;

      function terapkanRekapBoot_(boot) {
        boot = boot || {};
        var r = boot.rekap || {};
        rows = r.baris || [];
        perKec = r.per_kecamatan || [];
        kolom = r.kolom_kategori || [];
        ringkasan = r.ringkasan || null;
        if (boot.id_agenda_sh && !st.ag) st.ag = boot.id_agenda_sh;
        if (st.kec) rows = rows.filter(function (x) { return String(x.nama_kecamatan || '') === st.kec; });
        if (st.kelulusan) rows = rows.filter(function (x) { return String(x.status_kelulusan || '') === st.kelulusan; });
        return (boot.agenda && boot.agenda.baris) || [];
      }

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        function selesai(boot) {
          if (ctx.basi()) return;
          gambar(terapkanRekapBoot_(boot));
        }
        if (!refresh && ctx.muat && ctx.muat.spes && ctx.muat.spes[0] && ctx.muat.spes[0][0] === 'sh.rekap.bootstrap' && ctx.muat.hasil && ctx.muat.hasil[0]) {
          return selesai(ctx.muat.hasil[0]);
        }
        var pay = { q: st.q };
        if (st.ag) pay.id_agenda_sh = st.ag;
        return Q('sh.rekap.bootstrap', pay, opt).then(selesai)
          .catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Rekap Hasil Ujian', '', 'sh-rekap', er); });
      }

      function gambar(agendas) {
        agendas = agendas || [];
        var h = kepala('Rekap Hasil Ujian', 'Nilai per kategori · rata-rata keseluruhan · kelulusan per minimum tiap kategori.', 'sh-rekap');
        h += '<div class="kartu toolbar"><div class="toolbar-cari"><span>⌕</span><input id="sh-rq" type="search" placeholder="Nama / nomor peserta…" value="' + esc(st.q) + '"/></div>' +
          '<select id="sh-r-ag" class="filter-pilih">' + agendas.map(function (a) {
            return '<option value="' + esc(a.id_agenda_sh) + '"' + (a.id_agenda_sh === st.ag ? ' selected' : '') + '>' + esc(a.judul || '') + '</option>';
          }).join('') + '</select>' +
          '<select id="sh-r-kec" class="filter-pilih"><option value="">Semua kecamatan</option>' +
          perKec.map(function (k) { return '<option' + (st.kec === k.kecamatan ? ' selected' : '') + '>' + esc(k.kecamatan) + '</option>'; }).join('') +
          '</select>' +
          '<select id="sh-r-kel" class="filter-pilih"><option value="">Semua kelulusan</option>' +
          '<option value="Lulus"' + (st.kelulusan === 'Lulus' ? ' selected' : '') + '>Lulus</option>' +
          '<option value="Remedial"' + (st.kelulusan === 'Remedial' ? ' selected' : '') + '>Remedial</option>' +
          '<option value="Belum lengkap"' + (st.kelulusan === 'Belum lengkap' ? ' selected' : '') + '>Belum lengkap</option></select></div>';
        if (ringkasan && ringkasan.total_pendaftar) {
          var rg = ringkasan;
          var pctRekap = rg.total_pendaftar ? Math.round((rg.nilai_lengkap || 0) / rg.total_pendaftar * 100) : 0;
          h += '<div class="kpi-grid sh-rekap-kpi">';
          h += '<article class="kpi k1"><small>Terdaftar</small><h3>' + Grafik.fmtAngka(rg.total_pendaftar) + '</h3><span class="meta">Peserta pada kegiatan ini</span></article>';
          h += '<article class="kpi k2"><small>Direkap (lengkap)</small><h3>' + Grafik.fmtAngka(rg.nilai_lengkap || 0) + '</h3><span class="meta">' + pctRekap + '% dari terdaftar · nilai semua kategori</span></article>';
          h += '<article class="kpi k3"><small>Rata-rata kota</small><h3>' + (rg.rata_rata ? String(rg.rata_rata) : '—') + '</h3><span class="meta">Hanya peserta nilai lengkap</span></article>';
          h += '<article class="kpi k5"><small>Lulus / Remedial</small><h3>' + Grafik.fmtAngka(rg.lulus || 0) + ' / ' + Grafik.fmtAngka(rg.remedial || 0) + '</h3><span class="meta">Belum lengkap: ' + Grafik.fmtAngka(rg.belum_lengkap || 0) + '</span></article>';
          h += '</div>';
          h += '<p class="meta sh-rekap-naratif"><strong>Pelaksanaan:</strong> ' + Grafik.fmtAngka(rg.nilai_lengkap || 0) + ' peserta telah direkap dari ' +
            Grafik.fmtAngka(rg.total_pendaftar) + ' yang terdaftar' +
            (rg.nilai_sebagian ? ' · ' + Grafik.fmtAngka(rg.nilai_sebagian) + ' masih sebagian' : '') + '.</p>';
        }
        var chartData = [];
        if (ringkasan && Number(ringkasan.rata_rata) > 0 && (ringkasan.nilai_lengkap || 0) > 0) {
          chartData.push({
            label: 'Keseluruhan',
            val: ringkasan.rata_rata,
            sub: (ringkasan.nilai_lengkap || 0) + ' direkap / ' + (ringkasan.total_pendaftar || 0) + ' daftar'
          });
        }
        perKec.filter(function (k) { return k.rata_rata > 0 || k.jumlah > 0; }).forEach(function (k) {
          chartData.push({
            label: k.kecamatan,
            val: k.rata_rata || 0,
            sub: (k.jumlah_lengkap != null ? k.jumlah_lengkap : 0) + ' direkap / ' + k.jumlah + ' daftar'
          });
        });
        if (chartData.length) {
          h += '<div class="kartu"><h3>Rata-rata &amp; jumlah per wilayah</h3>' +
            '<p class="meta">Angka pada batang = rata-rata (nilai lengkap). Baris bawah = jumlah direkap / terdaftar per kecamatan.</p>' +
            Grafik.barVert(chartData, { suffix: '', height: 220 }) + '</div>';
        }
        if (perKec.length) {
          h += '<div class="kartu"><h3>Tabel ringkas per kecamatan</h3><div class="table-wrap"><table class="tabel tabel-padat"><thead><tr>' +
            '<th>Kecamatan</th><th>Terdaftar</th><th>Direkap</th><th>Lulus</th><th>Remedial</th><th>Rata-rata</th></tr></thead><tbody>';
          perKec.forEach(function (k) {
            h += '<tr><td><strong>' + esc(k.kecamatan) + '</strong></td><td>' + esc(k.jumlah) + '</td><td>' + esc(k.jumlah_lengkap != null ? k.jumlah_lengkap : '—') + '</td>' +
              '<td>' + esc(k.jumlah_lulus != null ? k.jumlah_lulus : '—') + '</td><td>' + esc(k.jumlah_remedial != null ? k.jumlah_remedial : '—') + '</td>' +
              '<td><b>' + esc(k.rata_rata ? String(k.rata_rata) : '—') + '</b></td></tr>';
          });
          if (ringkasan) {
            h += '<tr class="sh-rekap-total"><td><strong>Keseluruhan kota</strong></td><td><strong>' + esc(ringkasan.total_pendaftar) + '</strong></td>' +
              '<td><strong>' + esc(ringkasan.nilai_lengkap || 0) + '</strong></td><td><strong>' + esc(ringkasan.lulus || 0) + '</strong></td>' +
              '<td><strong>' + esc(ringkasan.remedial || 0) + '</strong></td><td><strong>' + esc(ringkasan.rata_rata ? String(ringkasan.rata_rata) : '—') + '</strong></td></tr>';
          }
          h += '</tbody></table></div></div>';
        }
        h += '<div class="kartu"><div class="table-wrap"><table class="tabel tabel-padat"><thead><tr><th>No</th><th>Nama</th><th>Kecamatan</th>';
        kolom.forEach(function (c) { h += '<th>' + esc(c.label) + '</th>'; });
        h += '<th>Jumlah</th><th>Rata-rata</th><th>Kelulusan</th><th>Kategori gagal</th></tr></thead><tbody>';
        if (!rows.length) h += selKosong(7 + kolom.length, 'Belum ada data', '');
        rows.forEach(function (x, i) {
          var nk = x.nilai_kategori || {};
          var gagal = (x.kategori_gagal || []).map(function (g) {
            if (typeof g !== 'object') return String(g);
            return g.nama_kategori || g.nama || '';
          }).filter(Boolean);
          h += '<tr><td>' + (i + 1) + '</td><td><strong>' + esc(x.nama_sdm || '-') + '</strong></td><td>' + esc(x.nama_kecamatan || '—') + '</td>';
          kolom.forEach(function (c) {
            var v = nk[c.label];
            h += '<td>' + esc(v === '' || v === undefined ? '—' : String(v)) + '</td>';
          });
          var jml = x.total_nilai !== '' && x.total_nilai !== undefined ? x.total_nilai : '';
          var rata = x.rata_rata !== '' && x.rata_rata !== undefined ? x.rata_rata : (x.nilai_akhir !== '' && x.nilai_akhir !== undefined ? x.nilai_akhir : '');
          h += '<td>' + esc(jml !== '' ? String(jml) : '—') + '</td>' +
            '<td><b>' + esc(rata !== '' ? String(rata) : '—') + '</b></td>' +
            '<td>' + badgeKelulusan(x.status_kelulusan) + '</td>' +
            '<td class="sh-rekap-gagal">' + (gagal.length ? esc(gagal.join(', ')) : '—') + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        Kom.gantiIsi(ctx.el, h);
      }

      ctx.on('#sh-rq', 'input', debounce(function (e, t) { st.q = t.value; muat(true); }, 350));
      ctx.on('#sh-r-ag', 'change', function (e, t) { st.ag = t.value; muat(true); });
      ctx.on('#sh-r-kec', 'change', function (e, t) { st.kec = t.value; gambar(); });
      ctx.on('#sh-r-kel', 'change', function (e, t) { st.kelulusan = t.value; gambar(); });
      return muat(false);
    }
  };

    /* ============== SERTIFIKAT ============== */

  function shFilterTtd_(arr) {
    return (arr || []).filter(function (t) { return t && (t.nama || t.jabatan); });
  }

  function shNormalisasiUrlMediaSertifikat_(url) {
    url = String(url || '').trim();
    if (!url) return '';
    if (/^data:image\//i.test(url)) return url;
    var m = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i) ||
      url.match(/drive\.google\.com\/open\?id=([^&]+)/i) ||
      url.match(/drive\.google\.com\/uc\?[^#]*[?&]id=([^&]+)/i);
    if (m && m[1]) return 'https://drive.google.com/uc?export=view&id=' + m[1];
    return url;
  }

  function shIdDriveDariUrl_(url) {
    url = String(url || '');
    var m = url.match(/[?&]id=([^&]+)/i) || url.match(/\/file\/d\/([^/?#]+)/i);
    return m && m[1] ? m[1] : '';
  }

  function shHtmlLatarSertifikat_(url) {
    url = shNormalisasiUrlMediaSertifikat_(url);
    if (!url) return '';
    var fid = shIdDriveDariUrl_(url);
    var onerr = fid
      ? ' onerror="if(!this.dataset.fbk){this.dataset.fbk=1;this.src=\'https://drive.google.com/thumbnail?id=' + fid + '&amp;sz=w2000\';}else if(!this.dataset.fbk2){this.dataset.fbk2=1;this.src=\'https://lh3.googleusercontent.com/d/' + fid + '\';}"'
      : '';
    return '<img class="sert-bg" src="' + esc(url) + '" alt="" decoding="async" referrerpolicy="no-referrer"' + onerr + '/>';
  }

  function shBacaPosBlokSertifikat_(gaya) {
    gaya = gaya || {};
    var pos = gaya.pos;
    return pos && typeof pos === 'object' ? pos : {};
  }

  function shStylePosBlokSertifikat_(blokId, gaya) {
    var pos = shBacaPosBlokSertifikat_(gaya);
    var p = pos[blokId];
    if (!p) return '';
    var x = Number(p.x), y = Number(p.y);
    if (isNaN(x) || isNaN(y)) return '';
    var st = 'position:absolute;left:' + x + '%;top:' + y + '%;transform:translate(-50%,-50%);margin:0 !important;z-index:2;box-sizing:border-box;';
    if (p.w != null && !isNaN(Number(p.w))) st += 'width:' + Number(p.w) + '%;max-width:' + Number(p.w) + '%;';
    return st;
  }

  function shGabungStyleSertifikat_() {
    var a = arguments, p = [];
    for (var i = 0; i < a.length; i++) { if (a[i]) p.push(String(a[i]).replace(/;+$/g, '')); }
    return p.length ? p.join(';') + ';' : '';
  }

  function shKelasIsiSertifikat_(gaya) {
    return Object.keys(shBacaPosBlokSertifikat_(gaya)).length ? ' sert-isi-bebas' : '';
  }

  function shTanggalContohSertifikat_(cfg) {
    cfg = cfg || {};
    var mode = cfg.mode_tanggal || 'lulus';
    if (mode === 'tetap' && cfg.tanggal_tetap) return String(cfg.tanggal_tetap).slice(0, 10);
    return tanggalHariIni();
  }

  function shPerbaruiPratinjauFormSertifikat_(root) {
    if (!root) return;
    var fd = new FormData(root);
    var cfg = {
      format_nomor: fd.get('format_nomor'),
      prefix_nomor: fd.get('prefix_nomor'),
      urut_nomor: fd.get('urut_nomor'),
      mode_tanggal: fd.get('mode_tanggal') || 'lulus',
      tanggal_tetap: fd.get('tanggal_tetap'),
      label_tanggal: fd.get('label_tanggal'),
      format_tanggal: fd.get('format_tanggal') || 'id_panjang'
    };
    var elNom = root.querySelector('[data-sh-prev-nomor]');
    if (elNom) elNom.textContent = shPreviewFormatNomor(cfg);
    var elTgl = root.querySelector('[data-sh-prev-tgl]');
    if (elTgl) elTgl.textContent = shFormatTanggalSertifikat(shTanggalContohSertifikat_(cfg), cfg);
  }

  function shLogoUrlSertifikat(cfg) {
    cfg = cfg || {};
    var mode = String(cfg.logo_mode || 'app').toLowerCase();
    if (mode === 'sembunyikan' || mode === 'tanpa' || mode === 'none') return '';
    if (mode === 'url' || mode === 'kustom' || mode === 'custom' || mode === 'lembaga') {
      return shNormalisasiUrlMediaSertifikat_(cfg.logo_url);
    }
    return (window.CONFIG && CONFIG.APP_LOGO_URL) || '';
  }

  function shGayaInline_(g, bagian) {
    g = g || {};
    var st = [];
    var f = g[bagian + '_font'];
    var w = g[bagian + '_warna'];
    var mm = g[bagian + '_mm'];
    if (f) st.push('font-family:' + f + ',Georgia,serif');
    if (w) st.push('color:' + w);
    if (mm && !isNaN(Number(mm))) st.push('font-size:calc(var(--mm)*' + Number(mm) + ')');
    return st.join(';');
  }

  function shFormatTanggalSertifikat(iso, cfg) {
    cfg = cfg || {};
    iso = String(iso || tanggalHariIni()).slice(0, 10);
    if (typeof Kom.tgl === 'function' && (!cfg.format_tanggal || cfg.format_tanggal === 'id_panjang')) {
      var label = String(cfg.label_tanggal || 'Tarakan,').trim();
      return (label ? label + ' ' : '') + Kom.tgl(iso);
    }
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d.getTime())) return Kom.tgl(iso);
    var txt = iso;
    var fmt = cfg.format_tanggal || 'id_panjang';
    if (fmt === 'iso') txt = iso;
    else if (fmt === 'id_pendek') txt = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    else txt = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    var lbl = String(cfg.label_tanggal || 'Tarakan,').trim();
    return lbl ? (lbl + ' ' + txt) : txt;
  }

  function shPreviewFormatNomor(cfg) {
    cfg = cfg || {};
    var tpl = String(cfg.format_nomor || '').trim() || '{{prefix}}/GURU-TRK/{{tahun}}/SH{{level}}/{{urut4}}';
    var urut = (Number(cfg.urut_nomor) || 0) + 1;
    var ctx = {
      prefix: cfg.prefix_nomor || 'SHD',
      tahun: new Date().getFullYear(),
      level: '1',
      level_romawi: 'I',
      urut: urut,
      urut3: ('000' + urut).slice(-3),
      urut4: ('0000' + urut).slice(-4),
      kode_kec: 'TMR',
      nomor_induk: 'UST-DEMO',
      acak4: 'DEMO',
      token: '····'
    };
    return tpl.replace(/\{\{(\w+)\}\}/g, function (_, k) {
      return ctx[k] === undefined || ctx[k] === null ? '' : String(ctx[k]);
    });
  }

  function shHtmlTtdGrid_(ttd) {
    ttd = shFilterTtd_(ttd);
    if (!ttd.length) return '';
    return ttd.map(function (t) {
      var spImg = t.spesimen ? '<img class="sert-ttd-spesimen" src="' + esc(t.spesimen) + '" alt=""/>' : '';
      return '<div class="sert-ttd-slot">' + spImg + '<div class="sert-ttd-garis"></div><p class="sert-ttd-nama">' + esc(t.nama || '') + '</p><p class="sert-ttd-jab">' + esc(t.jabatan || '') + '</p>' +
        (t.nip ? '<p class="sert-ttd-nip">NIP. ' + esc(t.nip) + '</p>' : '') + '</div>';
    }).join('');
  }

  function shKumpulTtdInput_(fd, pref) {
    var pen = [];
    for (var i = 0; i < 4; i++) {
      var nm = String(fd.get(pref + '_nama_' + i) || '').trim();
      var jb = String(fd.get(pref + '_jab_' + i) || '').trim();
      var nip = String(fd.get(pref + '_nip_' + i) || '').trim();
      var sp = String(fd.get(pref + '_spesimen_' + i) || '').trim();
      if (!nm && !jb && !sp) continue;
      var o = { nama: nm, jabatan: jb, nip: nip };
      if (sp && sp.length < 120000) o.spesimen = sp;
      pen.push(o);
    }
    return pen;
  }

  function shGayaDariForm_(fd) {
    var gaya = {
      judul_font: String(fd.get('gaya_judul_font') || '').trim(),
      judul_warna: String(fd.get('gaya_judul_warna') || '').trim(),
      judul_mm: String(fd.get('gaya_judul_mm') || '').trim(),
      nama_font: String(fd.get('gaya_nama_font') || '').trim(),
      nama_warna: String(fd.get('gaya_nama_warna') || '').trim(),
      nama_mm: String(fd.get('gaya_nama_mm') || '').trim(),
      sub_warna: String(fd.get('gaya_sub_warna') || '').trim(),
      sub_mm: String(fd.get('gaya_sub_mm') || '').trim(),
      lembaga_warna: String(fd.get('gaya_lembaga_warna') || '').trim(),
      tanpa_basmalah: fd.get('gaya_tanpa_basmalah') === '1'
    };
    var posRaw = String(fd.get('gaya_pos_json') || '').trim();
    if (posRaw) {
      try {
        var pos = JSON.parse(posRaw);
        if (pos && typeof pos === 'object' && Object.keys(pos).length) gaya.pos = pos;
      } catch (ePos) {}
    }
    Object.keys(gaya).forEach(function (k) {
      if (gaya[k] === '' || gaya[k] === false) delete gaya[k];
    });
    return gaya;
  }

  function shBacaPosDariForm_(form) {
    if (!form) return {};
    var h = form.querySelector('input[name="gaya_pos_json"]');
    if (!h || !h.value) return {};
    try { return JSON.parse(h.value) || {}; } catch (e) { return {}; }
  }

  function shTulisPosKeForm_(form, pos) {
    if (!form) return;
    var h = form.querySelector('input[name="gaya_pos_json"]');
    if (h) h.value = JSON.stringify(pos || {});
  }

  function shKontainerPosSertifikat_(hal) {
    if (!hal) return null;
    return hal.querySelector('.sert-isi') || hal;
  }

  function shDefaultPosBlokSertifikat_(el, hal) {
    if (!el || !hal) return { x: 50, y: 8 };
    var kotak = shKontainerPosSertifikat_(hal);
    var er = el.getBoundingClientRect(), hr = kotak.getBoundingClientRect();
    if (!hr.width || !hr.height) return { x: 50, y: 8 };
    return {
      x: Math.round(((er.left + er.width / 2 - hr.left) / hr.width) * 1000) / 10,
      y: Math.round(((er.top + er.height / 2 - hr.top) / hr.height) * 1000) / 10,
      w: Math.round((er.width / hr.width) * 1000) / 10
    };
  }

  function shPosBawaanStudioSertifikat_() {
    return {
      logo: { x: 50, y: 14, w: 12 }, lembaga: { x: 50, y: 20, w: 88 }, tagline: { x: 50, y: 24, w: 70 },
      judul: { x: 50, y: 32, w: 92 }, sub: { x: 50, y: 40, w: 88 }, kalimat: { x: 50, y: 48, w: 78 },
      nama: { x: 50, y: 56, w: 86 }, meta: { x: 50, y: 63, w: 88 }, level: { x: 50, y: 68, w: 80 },
      nomor: { x: 50, y: 73, w: 70 }, tgl: { x: 50, y: 77, w: 60 }, qr: { x: 9, y: 10, w: 11 },
      ttd_depan: { x: 50, y: 88, w: 85 }
    };
  }

  function shSetelahLayoutSertifikat_(hal, fn, coba) {
    coba = coba || 0;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var kotak = shKontainerPosSertifikat_(hal);
        var tinggi = kotak ? kotak.getBoundingClientRect().height : 0;
        var fontOk = !document.fonts || document.fonts.status === 'loaded';
        if (tinggi > 72 && fontOk) fn();
        else if (coba < 10) setTimeout(function () { shSetelahLayoutSertifikat_(hal, fn, coba + 1); }, 48);
        else fn();
      });
    });
  }

  function shPosUkuranValid_(pos) {
    pos = pos || {};
    if (shPosTerlihatRusak_(pos)) return false;
    var ys = [];
    Object.keys(pos).forEach(function (k) {
      var p = pos[k];
      if (p && !isNaN(Number(p.y))) ys.push(Number(p.y));
    });
    if (ys.length < 4) return false;
    ys.sort(function (a, b) { return a - b; });
    return (ys[ys.length - 1] - ys[0]) >= 14;
  }

  function shSnapPosManualDariOtomatis_(hal) {
    var isi = hal && hal.querySelector('.sert-isi');
    if (!isi) return shPosBawaanStudioSertifikat_();
    isi.classList.remove('sert-isi-bebas', 'sh-sert-isi-manual');
    hal.querySelectorAll('[data-sh-blok]').forEach(function (el) { el.style.cssText = ''; });
    hal.querySelectorAll('[data-sh-blok="qr"]').forEach(function (el) { el.classList.add('sh-sert-ukur-qr'); });
    void isi.offsetHeight;
    var measured = shUkurSemuaBlokFlex_(hal);
    hal.querySelectorAll('.sh-sert-ukur-qr').forEach(function (el) { el.classList.remove('sh-sert-ukur-qr'); });
    var bawaan = shPosBawaanStudioSertifikat_();
    Object.keys(bawaan).forEach(function (id) {
      if (!measured[id]) measured[id] = bawaan[id];
      else if (measured[id].w == null || isNaN(measured[id].w)) measured[id].w = bawaan[id].w;
    });
    if (!shPosUkuranValid_(measured)) return bawaan;
    return measured;
  }

  function shLabelBlokSertifikat_(id) {
    var m = {
      logo: 'Logo', lembaga: 'Nama lembaga', tagline: 'Tagline', judul: 'Judul utama',
      sub: 'Subjudul', kalimat: 'Kalimat isi', nama: 'Nama peserta', meta: 'Nomor induk / unit',
      level: 'Level & predikat', nomor: 'Nomor sertifikat', tgl: 'Tanggal', qr: 'QR verifikasi',
      ttd_depan: 'Tanda tangan depan'
    };
    return m[id] || id;
  }

  function shUkurSemuaBlokFlex_(hal) {
    var out = {};
    hal.querySelectorAll('[data-sh-blok]').forEach(function (el) {
      var id = el.getAttribute('data-sh-blok');
      if (id) out[id] = shDefaultPosBlokSertifikat_(el, hal);
    });
    return out;
  }

  function shNormPosBlok_(p, bawaanId) {
    var b = (bawaanId && shPosBawaanStudioSertifikat_()[bawaanId]) || {};
    if (!p || isNaN(Number(p.x)) || isNaN(Number(p.y))) return null;
    var o = {
      x: Math.round(Number(p.x) * 10) / 10,
      y: Math.round(Number(p.y) * 10) / 10
    };
    var w = p.w != null && !isNaN(Number(p.w)) ? Number(p.w) : b.w;
    if (w && !isNaN(w)) o.w = Math.round(w * 10) / 10;
    return o;
  }

  function shLengkapiPosBlok_(pos, hal, opsi) {
    var pakaiUkur = false;
    var gantiSemua = false;
    if (typeof opsi === 'boolean') pakaiUkur = opsi;
    else if (opsi && typeof opsi === 'object') {
      pakaiUkur = !!opsi.ukur;
      gantiSemua = !!opsi.gantiSemua;
    }
    var bawaan = shPosBawaanStudioSertifikat_();
    var ids = [];
    hal.querySelectorAll('[data-sh-blok]').forEach(function (el) {
      var id = el.getAttribute('data-sh-blok');
      if (id) ids.push(id);
    });
    pos = pos || {};
    var out = {};
    if (!gantiSemua) {
      ids.forEach(function (id) {
        var n = shNormPosBlok_(pos[id], id);
        if (n) out[id] = n;
      });
      if (Object.keys(out).length >= ids.length && !shPosTerlihatRusak_(out)) return out;
    }
    var measured = pakaiUkur ? shUkurSemuaBlokFlex_(hal) : {};
    ids.forEach(function (id) {
      if (!gantiSemua && out[id]) return;
      out[id] = shNormPosBlok_(measured[id], id) || shNormPosBlok_(pos[id], id) || shNormPosBlok_(bawaan[id], id) || { x: 50, y: 50, w: 80 };
    });
    return out;
  }

  function shPosTerlihatRusak_(pos) {
    pos = pos || {};
    var keys = Object.keys(pos);
    if (keys.length < 4) return true;
    var titik = {};
    keys.forEach(function (k) {
      var p = pos[k];
      if (!p) return;
      var t = Math.round(Number(p.x) * 2) / 2 + ',' + Math.round(Number(p.y) * 2) / 2;
      titik[t] = (titik[t] || 0) + 1;
    });
    return Object.keys(titik).length <= 2;
  }

  function shLengkapiPosDariDom_(pos, hal) {
    pos = shLengkapiPosBlok_(pos, hal, false);
    var bawaan = shPosBawaanStudioSertifikat_();
    hal.querySelectorAll('[data-sh-blok]').forEach(function (el) {
      var id = el.getAttribute('data-sh-blok');
      if (!id || pos[id]) return;
      pos[id] = shNormPosBlok_(bawaan[id], id) || { x: 50, y: 50, w: 80 };
    });
    return pos;
  }

  function shTerapkanPosKeHalaman_(hal, pos, studio) {
    pos = shLengkapiPosDariDom_(pos || {}, hal);
    var isi = hal.querySelector('.sert-isi');
    if (isi) {
      if (studio) {
        isi.classList.remove('sert-isi-bebas');
        isi.classList.add('sh-sert-isi-manual');
      } else {
        isi.classList.remove('sh-sert-isi-manual');
        isi.classList.add('sert-isi-bebas');
      }
    }
    hal.querySelectorAll('[data-sh-blok]').forEach(function (el) {
      var id = el.getAttribute('data-sh-blok');
      var p = pos[id];
      if (!p) return;
      el.style.position = 'absolute';
      el.style.left = p.x + '%';
      el.style.top = p.y + '%';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.transform = 'translate(-50%,-50%)';
      el.style.margin = '0';
      el.style.boxSizing = 'border-box';
      if (p.w && !isNaN(Number(p.w))) {
        el.style.width = Number(p.w) + '%';
        el.style.maxWidth = Number(p.w) + '%';
      } else {
        el.style.width = '';
        el.style.maxWidth = '';
      }
      el.style.zIndex = '2';
    });
  }

  function shPasangEditorPratinjauSertifikat_(wrap, form) {
    if (!wrap || !form) return;
    if (wrap._shEditorSertifikatOff) { wrap._shEditorSertifikatOff(); wrap._shEditorSertifikatOff = null; }
    wrap.classList.add('sh-sert-studio-pratinjau');
    var hal = wrap.querySelector('.sert-halaman-depan');
    if (!hal) return;
    var kartu = wrap.closest('.kartu');
    var panel = kartu && kartu.querySelector('#sh-pos-panel');
    var tombolAktifkan = kartu && kartu.querySelector('#sh-pos-aktifkan');
    var posAwal = shBacaPosDariForm_(form);
    if (shPosTerlihatRusak_(posAwal)) {
      posAwal = {};
      shTulisPosKeForm_(form, {});
      wrap._shModePosManual = false;
    }
    var modeManual = wrap._shModePosManual === true || (Object.keys(posAwal).length > 0 && shPosUkuranValid_(posAwal));
    wrap._shModePosManual = modeManual;
    var pos = modeManual ? shLengkapiPosBlok_(posAwal, hal, false) : {};
    var pilihId = wrap._shBlokPilih || 'judul';
    var drag = null;
    var mapTeks = { judul: 'judul', sub: 'subjudul', kalimat: 'kalimat' };

    function sinkronPanel() {
      if (!panel) return;
      panel.hidden = !modeManual;
      var sel = panel.querySelector('#sh-pos-blok');
      if (sel) {
        var ids = [];
        hal.querySelectorAll('[data-sh-blok]').forEach(function (el) { ids.push(el.getAttribute('data-sh-blok')); });
        sel.innerHTML = ids.filter(Boolean).map(function (id) {
          return '<option value="' + esc(id) + '"' + (id === pilihId ? ' selected' : '') + '>' + esc(shLabelBlokSertifikat_(id)) + '</option>';
        }).join('');
      }
      var p = pos[pilihId] || { x: 50, y: 50 };
      var ix = panel.querySelector('#sh-pos-x');
      var iy = panel.querySelector('#sh-pos-y');
      if (ix) ix.value = String(p.x);
      if (iy) iy.value = String(p.y);
    }

    function setModeManual(on, sumber) {
      modeManual = !!on;
      wrap._shModePosManual = modeManual;
      if (modeManual) {
        if (sumber === 'snap' && wrap._shPosSnap) {
          pos = wrap._shPosSnap;
          wrap._shPosSnap = null;
        } else if (sumber === 'bawaan') {
          pos = shLengkapiPosBlok_({}, hal, { gantiSemua: true });
        } else if (sumber === 'ukur') {
          pos = shSnapPosManualDariOtomatis_(hal);
        } else {
          var dariForm = shBacaPosDariForm_(form);
          if (shPosUkuranValid_(dariForm)) pos = shLengkapiPosBlok_(dariForm, hal, false);
          else pos = shSnapPosManualDariOtomatis_(hal);
        }
        shTerapkanPosKeHalaman_(hal, pos, true);
        shTulisPosKeForm_(form, pos);
      } else {
        pos = {};
        shTulisPosKeForm_(form, {});
        var isi = hal.querySelector('.sert-isi');
        if (isi) isi.classList.remove('sert-isi-bebas', 'sh-sert-isi-manual');
        hal.querySelectorAll('[data-sh-blok]').forEach(function (el) { el.style.cssText = ''; });
      }
      wrap.classList.toggle('sh-sert-mode-pos', modeManual);
      if (tombolAktifkan) tombolAktifkan.hidden = modeManual;
      sinkronPanel();
      sorotBlok(pilihId);
    }

    function sorotBlok(id) {
      pilihId = id || pilihId;
      wrap._shBlokPilih = pilihId;
      hal.querySelectorAll('.sh-sert-blok').forEach(function (x) {
        x.classList.toggle('sh-sert-blok-pilih', x.getAttribute('data-sh-blok') === pilihId);
      });
      sinkronPanel();
    }

    function geserBlok(dx, dy) {
      if (!modeManual) return;
      if (!pos[pilihId]) pos[pilihId] = (shPosBawaanStudioSertifikat_()[pilihId] || { x: 50, y: 50 });
      var p = pos[pilihId];
      p.x = Math.max(4, Math.min(96, Math.round((p.x + dx) * 10) / 10));
      p.y = Math.max(4, Math.min(96, Math.round((p.y + dy) * 10) / 10));
      if (p.w == null) { var bw = shPosBawaanStudioSertifikat_()[pilihId]; if (bw && bw.w) p.w = bw.w; }
      shTerapkanPosKeHalaman_(hal, pos, true);
      shTulisPosKeForm_(form, pos);
      sinkronPanel();
    }

    function onMove(ev) {
      if (!drag || !modeManual) return;
      if (!drag.gerak && (Math.abs(ev.clientX - drag.x0) + Math.abs(ev.clientY - drag.y0)) < 4) return;
      drag.gerak = true;
      ev.preventDefault();
      var dx = (ev.clientX - drag.x0) / drag.rect.width * 100;
      var dy = (ev.clientY - drag.y0) / drag.rect.height * 100;
      var nx = Math.max(4, Math.min(96, drag.p0.x + dx));
      var ny = Math.max(4, Math.min(96, drag.p0.y + dy));
      var prev = pos[drag.id] || drag.p0 || {};
      pos[drag.id] = { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 };
      if (prev.w != null && !isNaN(prev.w)) pos[drag.id].w = prev.w;
      shTerapkanPosKeHalaman_(hal, pos, true);
    }
    function onUp() {
      if (!drag) return;
      if (drag.gerak) {
        shTulisPosKeForm_(form, pos);
        sinkronPanel();
      }
      drag = null;
    }

    if (modeManual) {
      wrap.classList.add('sh-sert-mode-pos');
      shSetelahLayoutSertifikat_(hal, function () {
        var dariForm = shBacaPosDariForm_(form);
        if (!shPosUkuranValid_(dariForm)) {
          pos = shSnapPosManualDariOtomatis_(hal);
          if (!shPosUkuranValid_(pos)) pos = shPosBawaanStudioSertifikat_();
        } else {
          pos = shLengkapiPosBlok_(dariForm, hal, false);
        }
        shTerapkanPosKeHalaman_(hal, pos, true);
        shTulisPosKeForm_(form, pos);
        sinkronPanel();
        sorotBlok(pilihId);
      });
    } else {
      wrap.classList.remove('sh-sert-mode-pos');
    }

    hal.querySelectorAll('[data-sh-blok]').forEach(function (el) {
      el.classList.add('sh-sert-blok');
      el.addEventListener('mousedown', function (ev) {
        if (ev.button !== 0) return;
        var id = el.getAttribute('data-sh-blok');
        sorotBlok(id);
        if (!modeManual) return;
        ev.preventDefault();
        var p0 = pos[id] || shDefaultPosBlokSertifikat_(el, hal);
        if (!pos[id]) { pos[id] = p0; shTerapkanPosKeHalaman_(hal, pos, true); }
        var kotak = shKontainerPosSertifikat_(hal);
        drag = { el: el, id: id, gerak: false, rect: kotak.getBoundingClientRect(), x0: ev.clientX, y0: ev.clientY, p0: Object.assign({}, p0) };
      });
      el.addEventListener('dblclick', function (ev) {
        ev.preventDefault();
        var id = el.getAttribute('data-sh-blok');
        var nm = mapTeks[id];
        if (!nm) return;
        var inp = form.querySelector('[name="' + nm + '"]');
        if (inp) { inp.focus(); inp.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      });
    });
    sorotBlok(pilihId);

    wrap._shStudioPosApi = {
      aktifkan: function () {
        if (modeManual) return;
        shSetelahLayoutSertifikat_(hal, function () {
          var snap = shSnapPosManualDariOtomatis_(hal);
          if (!shPosUkuranValid_(snap)) snap = shSnapPosManualDariOtomatis_(hal);
          if (!shPosUkuranValid_(snap)) snap = shPosBawaanStudioSertifikat_();
          wrap._shPosSnap = snap;
          setModeManual(true, 'snap');
          Kom.toast('Posisi disalin dari tata letak otomatis. Seret kotak teks atau ubah X/Y lalu Simpan.', 'sukses');
        });
      },
      otomatis: function () {
        if (!confirm('Kembali ke tata letak otomatis? Posisi manual akan dihapus.')) return;
        setModeManual(false);
        form.dispatchEvent(new Event('input', { bubbles: true }));
      },
      bawaan: function () {
        if (!modeManual) setModeManual(true, 'bawaan');
        else {
          pos = shLengkapiPosBlok_({}, hal, { gantiSemua: true });
          shTerapkanPosKeHalaman_(hal, pos, true);
          shTulisPosKeForm_(form, pos);
          sinkronPanel();
        }
      },
      pilihBlok: function (id) { sorotBlok(id); },
      dariInput: function () {
        if (!modeManual || !panel) return;
        var x = parseFloat(panel.querySelector('#sh-pos-x').value);
        var y = parseFloat(panel.querySelector('#sh-pos-y').value);
        if (isNaN(x) || isNaN(y)) return;
        var keep = pos[pilihId] || {};
        pos[pilihId] = { x: Math.max(4, Math.min(96, x)), y: Math.max(4, Math.min(96, y)) };
        if (keep.w != null && !isNaN(keep.w)) pos[pilihId].w = keep.w;
        shTerapkanPosKeHalaman_(hal, pos, true);
        shTulisPosKeForm_(form, pos);
        sinkronPanel();
      },
      nudge: function (dx, dy) { geserBlok(dx, dy); }
    };
    if (tombolAktifkan) tombolAktifkan.hidden = modeManual;
    sinkronPanel();

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    wrap._shEditorSertifikatOff = function () {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
  }

  function shDataPengaturanFromForm(form) {
    var fd = new FormData(form);
    var ttdBlk = shKumpulTtdInput_(fd, 'ttd_b');
    return {
      judul: fd.get('judul'), subjudul: fd.get('subjudul'), kalimat: fd.get('kalimat'),
      mode_latar: fd.get('mode_latar'),
      url_depan: shNormalisasiUrlMediaSertifikat_(fd.get('url_depan')),
      url_belakang: shNormalisasiUrlMediaSertifikat_(fd.get('url_belakang')),
      penandatangan_depan: shKumpulTtdInput_(fd, 'ttd_d'),
      penandatangan_belakang: ttdBlk,
      penandatangan: ttdBlk,
      ttd_halaman: fd.get('ttd_halaman') || 'belakang',
      format_nomor: fd.get('format_nomor'), prefix_nomor: fd.get('prefix_nomor'), urut_nomor: fd.get('urut_nomor'),
      mode_tanggal: fd.get('mode_tanggal') || 'lulus',
      tanggal_tetap: fd.get('tanggal_tetap'), label_tanggal: fd.get('label_tanggal'),
      format_tanggal: fd.get('format_tanggal') || 'id_panjang',
      logo_mode: fd.get('logo_mode') || 'app', logo_url: shNormalisasiUrlMediaSertifikat_(fd.get('logo_url')),
      gaya: shGayaDariForm_(fd)
    };
  }

  function shPanduanCanvaHtml_() {
    return '<details class="sh-studio-panduan" open><summary><strong>Panduan template dari Canva</strong></summary><ol>' +
      '<li>Buka Canva → buat desain <strong>ukuran khusus</strong>: lebar <strong>29,7 cm</strong> × tinggi <strong>21 cm</strong> (landscape A4). Satu file untuk depan, satu untuk belakang bila berbeda.</li>' +
      '<li>Biarkan area kosong untuk teks otomatis (nama, judul, nomor).</li>' +
      '<li><strong>Unduh</strong> PNG atau JPG berkualitas tinggi, atau <strong>unggah file langsung</strong> di form (tanpa URL).</li>' +
      '<li>Alternatif Drive: bagikan <strong>Siapa saja dengan tautan</strong>, tempel tautan <code>/file/d/…/view</code> — diubah otomatis.</li>' +
      '<li>Set <strong>Mode latar → Gambar eksternal</strong>, lalu unggah atau tempel URL, cek pratinjau.</li>' +
      '<li>Sesuaikan <strong>Tipografi</strong> dengan desain Canva.</li>' +
      '</ol><p class="meta">Cetak PDF: aktifkan <em>Background graphics</em> di dialog browser.</p></details>';
  }

  function shBarisTtdForm_(pref, ttd) {
    ttd = ttd || [];
    while (ttd.length < 4) ttd.push({ nama: '', jabatan: '', nip: '' });
    var judul = pref === 'ttd_d' ? 'Penandatangan halaman depan' : 'Penandatangan halaman belakang';
    var h = '<h4 class="sh-form-sub">' + esc(judul) + '</h4><p class="meta">Maks. 4 orang. Kosongkan nama untuk menyembunyikan slot.</p>';
    for (var i = 0; i < 4; i++) {
      var t = ttd[i] || {};
      h += '<div class="form-grid" style="margin-bottom:8px"><label class="bidang"><span>Nama</span><input name="' + pref + '_nama_' + i + '" value="' + esc(t.nama || '') + '"/></label>' +
        '<label class="bidang"><span>Jabatan</span><input name="' + pref + '_jab_' + i + '" value="' + esc(t.jabatan || '') + '"/></label>' +
        '<label class="bidang"><span>NIP (opsional)</span><input name="' + pref + '_nip_' + i + '" value="' + esc(t.nip || '') + '"/></label>' +
        '<label class="bidang lebar"><span>Spesimen TTD (opsional)</span><input type="hidden" name="' + pref + '_spesimen_' + i + '" class="sh-ttd-spesimen-val" value="' + esc(t.spesimen || '') + '"/>' +
        '<input type="file" accept="image/png,image/jpeg,image/webp" class="sh-ttd-spesimen-file" data-pref="' + pref + '" data-i="' + i + '"/>' +
        (t.spesimen ? '<img class="sh-ttd-spesimen-prev" src="' + esc(t.spesimen) + '" alt="" style="max-height:48px;margin-top:6px"/>' : '<span class="meta sh-ttd-spesimen-hint">PNG/JPG transparan, disarankan lebar ±400 px</span>') +
        '</label></div>';
    }
    return h;
  }

  function shKompresGambarTtd_(file, ok, gagal) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, max = 420;
        if (w > max) { h = Math.round(h * max / w); w = max; }
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        try { ok(cv.toDataURL('image/png', 0.92)); } catch (e) { gagal(e); }
      };
      img.onerror = function () { gagal(new Error('Gambar tidak valid.')); };
      img.src = fr.result;
    };
    fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
    fr.readAsDataURL(file);
  }

  function shKompresGambarLatar_(file, ok, gagal) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, max = 1680;
        if (w > max) { h = Math.round(h * max / w); w = max; }
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        var mime = String(file.type || '').indexOf('png') >= 0 ? 'image/png' : 'image/jpeg';
        var qual = mime === 'image/png' ? 0.92 : 0.85;
        try { ok(cv.toDataURL(mime, qual)); } catch (e) { gagal(e); }
      };
      img.onerror = function () { gagal(new Error('Gambar tidak valid.')); };
      img.src = fr.result;
    };
    fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
    fr.readAsDataURL(file);
  }

  function shBarisUnggahLatar_(namaInput, url, judul) {
    url = url || '';
    var prev = '';
    if (url && /^data:image\//i.test(url)) prev = '<img class="sh-latar-prev" src="' + esc(url) + '" alt="" style="max-width:100%;max-height:120px;margin-top:8px;border-radius:8px;border:1px solid var(--border)"/>';
    else if (url) prev = '<img class="sh-latar-prev" src="' + esc(shNormalisasiUrlMediaSertifikat_(url)) + '" alt="" style="max-width:100%;max-height:120px;margin-top:8px;border-radius:8px;border:1px solid var(--border)" onerror="this.style.display=\'none\'"/>';
    return '<label class="bidang lebar sh-latar-unggah" data-latar="' + esc(namaInput) + '"><span>' + esc(judul) + '</span>' +
      '<input type="file" accept="image/png,image/jpeg,image/webp" class="sh-latar-file" data-target="' + esc(namaInput) + '"/>' +
      '<span class="meta">Atau tempel URL di bawah. Unggah PNG/JPG A4 landscape; disimpan ke Drive lembaga.</span>' +
      prev + '</label>';
  }

  function shPasangUnggahLatar_(root) {
    if (!root) return;
    root.querySelectorAll('.sh-latar-file').forEach(function (inp) {
      if (inp._shLatar) return;
      inp._shLatar = true;
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0];
        if (!f) return;
        var target = inp.getAttribute('data-target');
        var urlInp = root.querySelector('input[name="' + target + '"]');
        var wrap = inp.closest('.sh-latar-unggah');
        Kom.toast('Mengompres & mengunggah latar…', 'info');
        shKompresGambarLatar_(f, function (dataUrl) {
          if (urlInp) {
            urlInp.value = dataUrl;
            var mode0 = root.querySelector('select[name="mode_latar"]');
            if (mode0) mode0.value = 'url';
            var formEl0 = root.id === 'sh-studio-form' ? root : root.querySelector('#sh-studio-form');
            if (formEl0) formEl0.dispatchEvent(new Event('input', { bubbles: true }));
          }
          T('sh.sertifikat.latar.unggah', { sisi: target === 'url_belakang' ? 'belakang' : 'depan', data_url: dataUrl }, { lengkap: true }).then(function (r) {
            var url = (r && r.data && r.data.url) || (r && r.url) || '';
            if (!url) throw new Error('URL latar tidak diterima dari server.');
            if (urlInp) {
              urlInp.value = url;
              var mode = root.querySelector('select[name="mode_latar"]');
              if (mode) mode.value = 'url';
            }
            var old = wrap && wrap.querySelector('.sh-latar-prev');
            if (old) old.parentNode.removeChild(old);
            if (wrap) {
              var im = document.createElement('img');
              im.className = 'sh-latar-prev';
              im.style.cssText = 'max-width:100%;max-height:120px;margin-top:8px;border-radius:8px;border:1px solid var(--border)';
              im.src = shNormalisasiUrlMediaSertifikat_(url);
              wrap.appendChild(im);
            }
            Kom.toast('Latar diunggah — cek pratinjau, lalu klik Simpan.', 'sukses');
            inp.value = '';
            var formEl = root.id === 'sh-studio-form' ? root : root.querySelector('#sh-studio-form');
            if (formEl) {
              formEl.dispatchEvent(new Event('input', { bubbles: true }));
              formEl.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        }, function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      });
    });
  }

  function shPasangUnggahSpesimenTtd_(root) {
    if (!root) return;
    root.querySelectorAll('.sh-ttd-spesimen-file').forEach(function (inp) {
      if (inp._shSpesimen) return;
      inp._shSpesimen = true;
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0];
        if (!f) return;
        shKompresGambarTtd_(f, function (dataUrl) {
          var pref = inp.getAttribute('data-pref');
          var i = inp.getAttribute('data-i');
          var hid = root.querySelector('input[name="' + pref + '_spesimen_' + i + '"]');
          if (hid) hid.value = dataUrl;
          var lbl = inp.closest('.bidang');
          var prev = lbl && lbl.querySelector('.sh-ttd-spesimen-prev');
          if (!prev && lbl) {
            prev = document.createElement('img');
            prev.className = 'sh-ttd-spesimen-prev';
            prev.style.cssText = 'max-height:48px;margin-top:6px;display:block';
            lbl.appendChild(prev);
          }
          if (prev) { prev.src = dataUrl; prev.style.display = 'block'; }
          var hint = lbl && lbl.querySelector('.sh-ttd-spesimen-hint');
          if (hint) hint.style.display = 'none';
        }, function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      });
    });
  }

  function shHtmlPanelPublikasiSertifikat_(pub) {
    pub = pub || {};
    var st = pub.status === 'terbit' ? 'terbit' : 'draf';
    var badge = st === 'terbit' ? Kom.badge('Terbit / terkunci', 'hijau') : Kom.badge('Draf — masih bisa diubah', 'amber');
    var h = '<section class="kartu sh-pub-sert" id="sh-pub-sert"><h3>Publikasi sertifikat (per agenda)</h3>' +
      '<p class="meta">Selama <strong>draf</strong>, template dan nomor bisa disesuaikan. Buat nomor draf untuk cek semua peserta, lalu <strong>Publikasikan</strong> bila sudah cocok. Setelah terbit, format nomor terkunci (bisa dibuka kembali ke draf jika belum dibagikan ke peserta).</p>' +
      '<label class="bidang lebar"><span>Agenda kegiatan</span><select id="sh-pub-agenda" class="filter-pilih"></select></label>' +
      '<p style="margin:8px 0">' + badge + (pub.terbit_pada ? ' <span class="meta">· ' + esc(pub.terbit_pada) + '</span>' : '') + '</p>' +
      '<div class="sh-pub-stat" style="display:flex;flex-wrap:wrap;gap:12px;margin:10px 0">' +
      '<span>Peserta lulus: <strong>' + esc(String(pub.jumlah_lulus || 0)) + '</strong></span>' +
      '<span>Sudah ada nomor: <strong>' + esc(String(pub.sudah_nomor || 0)) + '</strong></span>' +
      '<span>Belum nomor: <strong>' + esc(String(pub.belum_nomor || 0)) + '</strong></span></div>' +
      '<div class="toolbar" style="margin:10px 0;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-ghost" id="sh-pub-refresh">↻ Perbarui daftar</button>' +
      '<button type="button" class="btn btn-ghost" id="sh-pub-regen"' + (st === 'terbit' ? ' disabled' : '') + '>Buat ulang nomor (draf)</button>' +
      '<button type="button" class="btn btn-hijau" id="sh-pub-terbit"' + (st === 'terbit' ? ' disabled' : '') + '>Publikasikan sertifikat</button>' +
      '<button type="button" class="btn btn-ghost" id="sh-pub-draf"' + (st === 'draf' ? ' disabled' : '') + '>Buka kembali ke draf</button></div>';
    h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Nama</th><th>Kecamatan</th><th>Nomor sertifikat</th><th>Tanggal</th><th>Predikat</th></tr></thead><tbody>';
    (pub.peserta || []).forEach(function (x) {
      h += '<tr><td>' + esc(x.nama_sdm || '-') + '</td><td>' + esc(x.nama_kecamatan || '—') + '</td><td class="mono">' + esc(x.nomor_sertifikat || '—') + '</td>' +
        '<td>' + esc(x.tanggal_lulus ? Kom.tgl(x.tanggal_lulus) : '—') + '</td><td>' + esc(x.predikat || '—') + '</td></tr>';
    });
    if (!(pub.peserta || []).length) h += '<tr><td colspan="5" class="meta tengah">Belum ada peserta lulus pada agenda ini.</td></tr>';
    h += '</tbody></table></div></section>';
    return h;
  }

  function shMuatQr(el, teks, px) {
    if (!el || !teks) return;
    px = px || 120;
    if (typeof pastikanQr === 'function') {
      pastikanQr().then(function (QR) {
        try {
          el.innerHTML = '';
          var qr = QR(0, 'M');
          qr.addData(String(teks));
          qr.make();
          el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
        } catch (e) { el.textContent = 'QR'; }
      }).catch(function () { el.textContent = 'QR'; });
    } else { el.textContent = 'QR'; }
  }

  function shHtmlSertifikat(d) {
    d = d || {};
    var p = d.peserta || {};
    var cfg = d.pengaturan || {};
    var lem = d.lembaga || {};
    var rekap = d.rekap || {};
    var gaya = cfg.gaya || {};
    var logo = shLogoUrlSertifikat(cfg);
    var verif = (p.nomor_sertifikat || '') + '.' + (p.token_qr || '');
    var linkVerif = (location.origin + location.pathname) + '#/verifikasi?token=' + encodeURIComponent(verif);
    var urlDepan = shNormalisasiUrlMediaSertifikat_(cfg.url_depan);
    var urlBlk = shNormalisasiUrlMediaSertifikat_(cfg.url_belakang);
    var modeUrl = cfg.mode_latar === 'url' || !!urlDepan || !!urlBlk;
    var latarDepan = modeUrl && urlDepan ? shHtmlLatarSertifikat_(urlDepan) : '';
    var latarBlk = modeUrl && urlBlk ? shHtmlLatarSertifikat_(urlBlk) : '';
    var clsTanpaPanel = modeUrl && (urlDepan || urlBlk) ? ' sert-tanpa-panel' : '';
    var clsIsiDepan = 'sert-isi' + shKelasIsiSertifikat_(gaya);
    var ttdHal = cfg.ttd_halaman || 'belakang';
    if (['depan', 'belakang', 'keduanya'].indexOf(ttdHal) < 0) ttdHal = 'belakang';
    var ttdDepan = shFilterTtd_(cfg.penandatangan_depan);
    var ttdBlk = shFilterTtd_(cfg.penandatangan_belakang || cfg.penandatangan);
    if (!ttdBlk.length) ttdBlk = [{ nama: '', jabatan: 'Ketua LPPTKA Kota Tarakan', nip: '' }];
    var showDepan = (ttdHal === 'depan' || ttdHal === 'keduanya') && ttdDepan.length;
    var showBlk = (ttdHal === 'belakang' || ttdHal === 'keduanya');
    var detail = rekap.detail || [];
    var barisNilai = '';
    detail.forEach(function (it, i) {
      barisNilai += '<tr><td>' + (i + 1) + '</td><td>' + esc(it.nama_kategori || it.kategori || '-') + '</td><td class="tengah">' + esc(it.skor === '' || it.skor == null ? '—' : String(it.skor)) + '</td>' +
        '<td class="tengah">' + esc(it.min_lulus != null ? String(it.min_lulus) : '—') + '</td><td class="tengah">' + esc(it.lolos ? 'Lulus' : 'Belum') + '</td></tr>';
    });
    if (!barisNilai) barisNilai = '<tr><td colspan="5" class="tengah meta">Belum ada rincian nilai per kategori.</td></tr>';
    var stJudul = shGabungStyleSertifikat_(shGayaInline_(gaya, 'judul'), shStylePosBlokSertifikat_('judul', gaya));
    var stSub = shGabungStyleSertifikat_(shGayaInline_(gaya, 'sub'), shStylePosBlokSertifikat_('sub', gaya));
    var stNama = shGabungStyleSertifikat_(shGayaInline_(gaya, 'nama'), shStylePosBlokSertifikat_('nama', gaya));
    var stLem = shGabungStyleSertifikat_(gaya.lembaga_warna ? 'color:' + gaya.lembaga_warna : '', shStylePosBlokSertifikat_('lembaga', gaya));
    var stLogo = shStylePosBlokSertifikat_('logo', gaya);
    var stTag = shStylePosBlokSertifikat_('tagline', gaya);
    var stKal = shStylePosBlokSertifikat_('kalimat', gaya);
    var stMeta = shStylePosBlokSertifikat_('meta', gaya);
    var stLvl = shStylePosBlokSertifikat_('level', gaya);
    var stNom = shStylePosBlokSertifikat_('nomor', gaya);
    var stTgl = shStylePosBlokSertifikat_('tgl', gaya);
    var stQr = shStylePosBlokSertifikat_('qr', gaya);
    var clsDepan = 'sert-halaman sert-halaman-depan' + (latarDepan ? ' sert-halaman-url' : '') + clsTanpaPanel + (gaya.tanpa_basmalah ? ' sert-tanpa-basmalah' : '') + (showDepan ? ' sert-ada-ttd-depan' : '');
    var gridDepan = showDepan ? '<div class="sert-ttd-grid sert-ttd-depan-wrap sert-ttd-' + Math.min(4, ttdDepan.length) + '" data-sh-blok="ttd_depan"' + (shStylePosBlokSertifikat_('ttd_depan', gaya) ? ' style="' + shStylePosBlokSertifikat_('ttd_depan', gaya) + '"' : '') + '>' + shHtmlTtdGrid_(ttdDepan) + '</div>' : '';
    var gridBlk = showBlk ? '<div class="sert-ttd-grid sert-ttd-' + Math.min(4, ttdBlk.length) + '">' + shHtmlTtdGrid_(ttdBlk) + '</div>' : '';
    function stAt(st) { return st ? ' style="' + st + '"' : ''; }
    return '<div id="sert-cetak-zona" class="sert-zona">' +
      '<section class="' + clsDepan + '">' + latarDepan +
      '<div class="sert-ornamen"></div><div class="' + clsIsiDepan + '">' +
      (logo ? '<img class="sert-logo" data-sh-blok="logo"' + stAt(stLogo) + ' src="' + esc(shNormalisasiUrlMediaSertifikat_(logo)) + '" alt=""/>' : '') +
      '<p class="sert-lembaga" data-sh-blok="lembaga"' + stAt(stLem) + '>' + esc(lem.nama || 'LPPTKA-BKPRMI Kota Tarakan') + '</p>' +
      '<p class="sert-tagline" data-sh-blok="tagline"' + stAt(stTag) + '>' + esc(lem.tagline || 'Bumi Paguntaka') + '</p>' +
      '<h1 class="sert-judul" data-sh-blok="judul"' + stAt(stJudul) + '>' + esc(cfg.judul || 'Sertifikat Kompetensi') + '</h1>' +
      '<p class="sert-sub" data-sh-blok="sub"' + stAt(stSub) + '>' + esc(cfg.subjudul || 'Syahadah Guru') + '</p>' +
      '<p class="sert-kalimat" data-sh-blok="kalimat"' + stAt(stKal) + '>' + esc(cfg.kalimat || '') + '</p>' +
      '<p class="sert-nama" data-sh-blok="nama"' + stAt(stNama) + '>' + esc(p.nama_sdm || '-') + '</p>' +
      '<p class="sert-meta" data-sh-blok="meta"' + stAt(stMeta) + '>Nomor Induk: <strong>' + esc(p.nomor_induk || '—') + '</strong> • Unit ' + esc(p.nomor_unit ? '[' + p.nomor_unit + '] ' + (p.nama_unit || '') : (p.nama_unit || '—')) + '</p>' +
      '<p class="sert-level" data-sh-blok="level"' + stAt(stLvl) + '>Lulus <strong>Syahadah ' + esc(romawi(p.level_syahadah)) + '</strong> — predikat <strong>' + esc(p.predikat || rekap.predikat || '—') + '</strong></p>' +
      '<p class="sert-nomor" data-sh-blok="nomor"' + stAt(stNom) + '>No. ' + esc(p.nomor_sertifikat || '') + '</p>' +
      '<p class="sert-tgl" data-sh-blok="tgl"' + stAt(stTgl) + '>' + esc(shFormatTanggalSertifikat(p.tanggal_lulus, cfg)) + '</p>' +
      gridDepan +
      '<div class="sert-qr-wrap" data-sh-blok="qr"' + stAt(stQr) + '><div class="sert-qr" data-sh-qr="' + esc(linkVerif) + '"></div><p class="sert-qr-cap">Scan untuk verifikasi</p></div>' +
      '</div></section>' +
      '<section class="sert-halaman sert-halaman-belakang halaman-baru' + (latarBlk ? ' sert-halaman-url' : '') + clsTanpaPanel + '">' + latarBlk +
      '<div class="sert-ornamen sert-ornamen-tipis"></div><div class="sert-isi">' +
      '<h2 class="sert-judul-belakang">Rincian Penilaian Syahadah ' + esc(romawi(p.level_syahadah)) + '</h2>' +
      '<p class="sert-meta-belakang">' + esc(p.nama_sdm || '') + ' • Kec. ' + esc(p.nama_kecamatan || '—') + '</p>' +
      '<table class="sert-tabel-nilai"><thead><tr><th>No</th><th>Kategori Materi</th><th>Nilai</th><th>Min</th><th>Status</th></tr></thead><tbody>' + barisNilai + '</tbody></table>' +
      '<div class="sert-ringkas-akhir"><span>Nilai akhir: <strong>' + esc(String(rekap.nilai_akhir != null ? rekap.nilai_akhir : (p.nilai_akhir || '—'))) + '</strong></span>' +
      '<span>Predikat: <strong>' + esc(rekap.predikat || p.predikat || '—') + '</strong></span></div>' +
      gridBlk + '</div></section></div>';
  }


  function shBukaCetakSertifikat(idReg) {
    return Q('sh.sertifikat.detail', { id_registrasi: idReg }, { paksa: true }).then(function (d) {
      var html = '<div class="sert-toolbar no-print"><p class="meta">Pratinjau 2 halaman (depan + nilai). Gunakan <strong>Cetak / Simpan PDF</strong>; aktifkan latar belakang di dialog cetak bila perlu.</p>' +
        '<button type="button" class="btn btn-hijau" id="sert-btn-cetak">Cetak / PDF</button><button type="button" class="btn btn-ghost" id="sert-btn-tutup">Tutup</button></div>' + shHtmlSertifikat(d);
      document.body.classList.add('cetak-sertifikat');
      var latar = document.createElement('div');
      latar.id = 'sert-overlay';
      latar.className = 'sert-overlay';
      latar.innerHTML = html;
      document.body.appendChild(latar);
      latar.querySelectorAll('[data-sh-qr]').forEach(function (el) {
        shMuatQr(el, el.getAttribute('data-sh-qr'), 110);
      });
      function tutup() {
        document.body.classList.remove('cetak-sertifikat');
        if (latar.parentNode) latar.parentNode.removeChild(latar);
      }
      if (window.Router && Router._pembersih) Router._pembersih.push(tutup);
      latar.querySelector('#sert-btn-tutup').addEventListener('click', tutup);
      latar.querySelector('#sert-btn-cetak').addEventListener('click', function () { window.print(); });
      latar.addEventListener('click', function (e) { if (e.target === latar) tutup(); });
    });
  }

  function shSimpanPengaturanSertifikatDariForm(form) {
    return T('sh.sertifikat.pengaturan.simpan', { data: shDataPengaturanFromForm(form) }, { lengkap: true });
  }

  function shIsiFormPengaturanSertifikat(cfg) {
    cfg = cfg || {};
    var g = cfg.gaya || {};
    var ttdD = cfg.penandatangan_depan || [];
    var ttdB = cfg.penandatangan_belakang || cfg.penandatangan || [];
    var th = cfg.ttd_halaman || 'belakang';
    var prevNomor = shPreviewFormatNomor(cfg);
    var placeholders = '{{prefix}}, {{tahun}}, {{level}}, {{level_romawi}}, {{urut3}}, {{urut4}}, {{kode_kec}}, {{nomor_induk}}, {{acak4}}, {{token}}';
    return shPanduanCanvaHtml_() +
      '<label class="bidang lebar"><span>Judul sertifikat (halaman depan)</span><input name="judul" value="' + esc(cfg.judul || '') + '"/></label>' +
      '<label class="bidang lebar"><span>Subjudul</span><input name="subjudul" value="' + esc(cfg.subjudul || '') + '"/></label>' +
      '<label class="bidang lebar"><span>Kalimat pembuka</span><textarea name="kalimat" rows="2">' + esc(cfg.kalimat || '') + '</textarea></label>' +
      '<h4 class="sh-form-sub">Latar belakang</h4>' +
      '<label class="bidang"><span>Mode latar</span><select name="mode_latar"><option value="bawaan"' + (cfg.mode_latar !== 'url' ? ' selected' : '') + '>Bawaan (motif islami)</option><option value="url"' + (cfg.mode_latar === 'url' ? ' selected' : '') + '>Gambar eksternal (unggah / URL)</option></select></label>' +
      shBarisUnggahLatar_('url_depan', cfg.url_depan, 'Unggah latar halaman depan') +
      '<label class="bidang lebar"><span>URL latar halaman depan</span><input name="url_depan" placeholder="https://… atau kosongkan setelah unggah" value="' + esc(cfg.url_depan || '') + '"/><span class="meta">Tautan Drive <code>/file/d/ID/view</code> diubah otomatis.</span></label>' +
      shBarisUnggahLatar_('url_belakang', cfg.url_belakang, 'Unggah latar halaman belakang (opsional)') +
      '<label class="bidang lebar"><span>URL latar halaman belakang</span><input name="url_belakang" placeholder="https://…" value="' + esc(cfg.url_belakang || '') + '"/><span class="meta">Opsional — kosongkan bila hanya satu desain.</span></label>' +
      '<h4 class="sh-form-sub">Logo</h4>' +
      '<label class="bidang"><span>Tampilan logo</span><select name="logo_mode">' +
      '<option value="app"' + (cfg.logo_mode === 'app' || !cfg.logo_mode ? ' selected' : '') + '>Logo aplikasi (bawaan)</option>' +
      '<option value="lembaga"' + (cfg.logo_mode === 'lembaga' ? ' selected' : '') + '>Logo lembaga (URL di bawah)</option>' +
      '<option value="url"' + (cfg.logo_mode === 'url' ? ' selected' : '') + '>URL logo kustom</option>' +
      '<option value="sembunyikan"' + (cfg.logo_mode === 'sembunyikan' ? ' selected' : '') + '>Tanpa logo</option></select></label>' +
      '<label class="bidang lebar"><span>URL logo lembaga / kustom</span><input name="logo_url" placeholder="https://…" value="' + esc(cfg.logo_url || '') + '"/></label>' +
      '<h4 class="sh-form-sub">Nomor sertifikat</h4>' +
      '<label class="bidang lebar"><span>Format nomor</span><input name="format_nomor" value="' + esc(cfg.format_nomor || '{{prefix}}/GURU-TRK/{{tahun}}/SH{{level}}/{{urut4}}') + '"/><span class="meta">Placeholder: ' + esc(placeholders) + '. Pratinjau: <strong data-sh-prev-nomor>' + esc(prevNomor) + '</strong></span></label>' +
      '<label class="bidang"><span>Prefix</span><input name="prefix_nomor" value="' + esc(cfg.prefix_nomor || 'SHD') + '"/></label>' +
      '<label class="bidang"><span>Urut terakhir (counter server)</span><input name="urut_nomor" type="number" min="0" step="1" value="' + esc(String(cfg.urut_nomor != null ? cfg.urut_nomor : 0)) + '"/></label>' +
      '<h4 class="sh-form-sub">Tanggal pada sertifikat</h4>' +
      '<label class="bidang"><span>Sumber tanggal</span><select name="mode_tanggal">' +
      '<option value="lulus"' + ((cfg.mode_tanggal || 'lulus') === 'lulus' ? ' selected' : '') + '>Ikut tanggal lulus peserta</option>' +
      '<option value="hari_ini"' + (cfg.mode_tanggal === 'hari_ini' ? ' selected' : '') + '>Tanggal hari sertifikat diterbitkan</option>' +
      '<option value="tetap"' + (cfg.mode_tanggal === 'tetap' ? ' selected' : '') + '>Tanggal tetap (isi di bawah)</option></select></label>' +
      '<label class="bidang"><span>Tanggal tetap</span><input name="tanggal_tetap" type="date" value="' + esc(String(cfg.tanggal_tetap || '').slice(0, 10)) + '"/></label>' +
      '<label class="bidang"><span>Label lokasi</span><input name="label_tanggal" placeholder="Tarakan," value="' + esc(cfg.label_tanggal || 'Tarakan,') + '"/></label>' +
      '<label class="bidang"><span>Format tampilan</span><select name="format_tanggal">' +
      '<option value="id_panjang"' + ((cfg.format_tanggal || 'id_panjang') === 'id_panjang' ? ' selected' : '') + '>Indonesia panjang</option>' +
      '<option value="id_pendek"' + (cfg.format_tanggal === 'id_pendek' ? ' selected' : '') + '>Indonesia pendek</option>' +
      '<option value="iso"' + (cfg.format_tanggal === 'iso' ? ' selected' : '') + '>YYYY-MM-DD</option></select></label>' +
      '<p class="meta">Pratinjau tanggal contoh: <strong data-sh-prev-tgl>' + esc(shFormatTanggalSertifikat(shTanggalContohSertifikat_(cfg), cfg)) + '</strong></p>' +
      '<h4 class="sh-form-sub">Tanda tangan</h4>' +
      '<label class="bidang lebar"><span>Tampilkan di halaman</span><select name="ttd_halaman">' +
      '<option value="belakang"' + (th === 'belakang' ? ' selected' : '') + '>Halaman belakang saja</option>' +
      '<option value="depan"' + (th === 'depan' ? ' selected' : '') + '>Halaman depan saja</option>' +
      '<option value="keduanya"' + (th === 'keduanya' ? ' selected' : '') + '>Depan dan belakang (daftar berbeda)</option></select></label>' +
      shBarisTtdForm_('ttd_d', ttdD) + shBarisTtdForm_('ttd_b', ttdB) +
      '<h4 class="sh-form-sub">Tipografi (sesuaikan dengan template Canva)</h4>' +
      '<div class="form-grid"><label class="bidang"><span>Font judul</span><input name="gaya_judul_font" placeholder="Playfair Display" value="' + esc(g.judul_font || '') + '"/></label>' +
      '<label class="bidang"><span>Warna judul</span><input name="gaya_judul_warna" placeholder="#0F3D2E" value="' + esc(g.judul_warna || '') + '"/></label>' +
      '<label class="bidang"><span>Ukuran judul (×mm)</span><input name="gaya_judul_mm" type="number" step="0.1" placeholder="11" value="' + esc(g.judul_mm || '') + '"/></label></div>' +
      '<div class="form-grid"><label class="bidang"><span>Font nama</span><input name="gaya_nama_font" value="' + esc(g.nama_font || '') + '"/></label>' +
      '<label class="bidang"><span>Warna nama</span><input name="gaya_nama_warna" value="' + esc(g.nama_warna || '') + '"/></label>' +
      '<label class="bidang"><span>Ukuran nama (×mm)</span><input name="gaya_nama_mm" type="number" step="0.1" value="' + esc(g.nama_mm || '') + '"/></label></div>' +
      '<div class="form-grid"><label class="bidang"><span>Warna subjudul</span><input name="gaya_sub_warna" value="' + esc(g.sub_warna || '') + '"/></label>' +
      '<label class="bidang"><span>Ukuran sub (×mm)</span><input name="gaya_sub_mm" type="number" step="0.1" value="' + esc(g.sub_mm || '') + '"/></label>' +
      '<label class="bidang"><span>Warna nama lembaga</span><input name="gaya_lembaga_warna" value="' + esc(g.lembaga_warna || '') + '"/></label></div>' +
      '<label class="bidang"><span><input type="checkbox" name="gaya_tanpa_basmalah" value="1"' + (g.tanpa_basmalah ? ' checked' : '') + '/> Sembunyikan basmalah di halaman depan</span></label>' +
      '<input type="hidden" name="gaya_pos_json" value="' + esc(JSON.stringify(g.pos || {})) + '"/>' +
      '<p class="meta">Tata letak teks: pakai panel di pratinjau kanan → <strong>Atur posisi manual</strong>. Tanpa itu, sertifikat memakai susunan otomatis (aman). Klik ganda judul/sub/kalimat membuka kolom teks di sini. Jangan lupa <strong>Simpan</strong>.</p>';
  }


  function shContohDataSertifikat(cfg) {
    return {
      peserta: {
        nama_sdm: 'Ahmad Contoh, S.Pd.',
        nomor_induk: 'UST-2026-001',
        nomor_unit: '12',
        nama_unit: 'LPQ Al-Ikhlas',
        level_syahadah: 1,
        predikat: 'Sangat Baik',
        nomor_sertifikat: shPreviewFormatNomor(cfg),
        token_qr: 'DEMOQR',
        tanggal_lulus: shTanggalContohSertifikat_(cfg)
      },
      pengaturan: cfg || {},
      lembaga: { nama: (window.CONFIG && CONFIG.APP_NAMA) || 'LPPTKA-BKPRMI Kota Tarakan', tagline: 'Pratinjau studio' },
      rekap: {
        predikat: 'Sangat Baik',
        detail: [
          { nama_kategori: 'Tajwid', skor: 90, min_lulus: 70, lolos: true },
          { nama_kategori: 'Qiroah', skor: 88, min_lulus: 70, lolos: true }
        ]
      }
    };
  }

  function shCfgDariFormStudio(root) {
    return shDataPengaturanFromForm(root);
  }

  function shModalPengaturanSertifikat() {
    return Q('sh.sertifikat.pengaturan', {}, { paksa: true }).then(function (cfg) {
      cfg = cfg || {};
      var isi = shIsiFormPengaturanSertifikat(cfg);
      Kom.modal({
        judul: 'Pengaturan Sertifikat Syahadah', labelOk: 'Simpan', isi: isi,
        onOk: function (form, mk) {
          return shSimpanPengaturanSertifikatDariForm(form).then(function () {
            Kom.toast('Pengaturan sertifikat disimpan.', 'sukses');
            Kom.segar();
            mk.tutup();
          }).catch(function (er) {
            mk.galat(Kom.errMsg(er));
            return false;
          });
        }
      });
    });
  }

  Halaman['sh-sertifikat'] = {
    muat: function () { return [['sh.sertifikat', Kom.payKecAwal({ q: '' })], ['ref.data', {}]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var kelola = bolehKelola(me);
      var st = { q: '', kec: '' }, rows = [];
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);

      function paySert() {
        var p = { q: st.q };
        if (st.kec) p.id_kecamatan = st.kec;
        return Kom.payKecAwal(p);
      }

      function terapkanData(r0, r1) {
        rows = (r0 && r0.baris) || [];
        if (r1 !== undefined) Kom.ref = r1 || Kom.ref;
        gambar();
      }

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        if (!refresh) {
          var dariMuat0 = Data.cocokMuat(ctx, 'sh.sertifikat', paySert());
          var dariMuatRef = Data.cocokMuat(ctx, 'ref.data', {});
          if (dariMuat0 !== undefined) {
            if (dariMuatRef !== undefined) { terapkanData(dariMuat0, dariMuatRef); return Promise.resolve(); }
            terapkanData(dariMuat0, undefined);
            return Q('ref.data', {}, opt).then(function (ref) {
              if (ctx.basi()) return;
              terapkanData(dariMuat0, ref);
            });
          }
        }
        return Promise.all([
          Q('sh.sertifikat', paySert(), opt),
          Q('ref.data', {}, opt)
        ]).then(function (r) {
          if (ctx.basi()) return;
          terapkanData(r[0], r[1]);
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Sertifikat Syahadah', '', 'sh-sertifikat', er); });
      }

      function gambar() {
        var aksiKepala = (kelola ? '<button type="button" class="btn btn-ghost" id="sh-s-studio">✎ Atur Template</button>' : '');
        var h = kepala('Sertifikat Syahadah Guru', 'Desain 2 halaman (depan + rincian nilai). Terbit otomatis saat peserta lulus lengkap.', 'sh-sertifikat', aksiKepala);
        h += '<div class="kartu"><div class="toolbar"><div class="toolbar-cari"><span>⌕</span><input id="sh-sq" type="search" placeholder="Cari nama / nomor…" value="' + esc(st.q) + '" autocomplete="off"/></div>' +
          '<select id="sh-s-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
          Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select></div>' +
          '<p class="meta">Total ' + rows.length + ' peserta lulus.</p></div>';
        if (!rows.length) h += '<div class="kartu">' + kosongKartu('Belum ada sertifikat', 'Pastikan nilai lengkap dan status Lulus (Input Nilai atau Pendaftaran).') + '</div>';
        rows.forEach(function (x, i) {
          var link = '#/verifikasi?token=' + encodeURIComponent((x.nomor_sertifikat || '') + '.' + (x.token_qr || ''));
          h += '<div class="kartu sh-sert-kartu"><div class="kartu-kepala"><div><strong>' + esc(x.nama_sdm || '-') + '</strong><br>' +
            '<small class="meta">' + esc(metaUnitAsal(x) || '—') + '</small><br>' +
            '<small class="meta">Syahadah ' + esc(romawi(x.level_syahadah)) + ' • Lulus ' + esc(Kom.tgl(x.tanggal_lulus)) + '</small><br>' +
            '<small class="meta">' + esc(x.nomor_sertifikat || 'Belum ada nomor (draf)') + '</small>' +
            (x.sertifikat_publikasi === 'terbit' ? '<br>' + Kom.badge('Terbit', 'hijau') : '<br>' + Kom.badge('Draf', 'amber')) + '</div>' +
            '<div class="kartu-aksi kolom-aksi"><button type="button" class="btn btn-kecil btn-hijau" data-sert-cetak="' + i + '">Pratinjau / Cetak</button>' +
            '<a class="btn btn-kecil btn-ghost" href="' + esc(link) + '">Verifikasi ↗</a></div></div></div>';
        });
        Kom.gantiIsi(ctx.el, h);
      }

      if (!ctx._shSertHook) {
        ctx._shSertHook = true;
        ctx.on('#sh-s-studio', 'click', function () { location.hash = '#/sh-studio-sertifikat'; });
        ctx.on('[data-sert-cetak]', 'click', function (e, t) {
          var x = rows[Number(t.getAttribute('data-sert-cetak'))];
          if (!x || !x.id_registrasi) return;
          t.disabled = true;
          if (!x.nomor_sertifikat) {
            Kom.toast('Belum ada nomor. Buka Studio → buat nomor draf atau publikasikan agenda.', 'galat');
            t.disabled = false;
            return;
          }
          shBukaCetakSertifikat(x.id_registrasi).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { t.disabled = false; });
        });
      }
      ctx.on('#sh-sq', 'input', debounce(function (e, t) { st.q = t.value; muat(true); }, 350));
      ctx.on('#sh-s-kec', 'change', function (e, t) { st.kec = t.value; muat(true); });
      return muat(false);
    }
  };

  /* ============== SURAT REMEDIAL ============== */

  Halaman['sh-studio-sertifikat'] = {
    muat: function () { return [['sh.sertifikat.pengaturan', {}], ['sh.agenda.opsi', {}]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      if (!bolehKelola(me)) {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Hanya pengurus kota / supervisi kecamatan.</p></div>';
        return;
      }
      document.body.classList.add('halaman-app');
      return Promise.all([
          Q('sh.sertifikat.pengaturan', {}),
          Q('sh.agenda.opsi', {})
        ]).then(function (arr) {
        if (ctx.basi()) return;
        var cfg = (arr && arr[0]) || {};
        var agendaRes = (arr && arr[1]) || {};
        cfg = cfg || {};
        var agendaOpsi = selAgendaOpsi(agendaRes);
        var idAgendaPub = (ctx.q && ctx.q.ag) || (agendaOpsi[0] && agendaOpsi[0].v) || '';
        var dataPub = null;
        function muatPublikasi() {
          if (!idAgendaPub) { dataPub = { status: 'draf', peserta: [], jumlah_lulus: 0, sudah_nomor: 0, belum_nomor: 0 }; return Promise.resolve(); }
          return Q('sh.sertifikat.publikasi', { id_agenda_sh: idAgendaPub }, { paksa: true }).then(function (r) { dataPub = r || {}; });
        }
        function isiAgendaSelect() {
          var sel = ctx.el.querySelector('#sh-pub-agenda');
          if (!sel) return;
          sel.innerHTML = (agendaOpsi.length ? agendaOpsi : []).map(function (a) {
            return '<option value="' + esc(a.v) + '"' + (String(a.v) === String(idAgendaPub) ? ' selected' : '') + '>' + esc(a.t) + '</option>';
          }).join('') || '<option value="">Belum ada agenda</option>';
        }
        function gambarPanelPub() {
          var wrap = ctx.el.querySelector('#sh-pub-wrap');
          if (!wrap) return;
          wrap.innerHTML = shHtmlPanelPublikasiSertifikat_(dataPub || {});
          isiAgendaSelect();
        }
        function pratinjau() {
          var formEl = ctx.el.querySelector('#sh-studio-form');
          var zona = ctx.el.querySelector('#sh-studio-preview');
          if (!formEl || !zona) return;
          var modeSimpan = zona._shModePosManual;
          var blokSimpan = zona._shBlokPilih;
          var posForm = shBacaPosDariForm_(formEl);
          if (Object.keys(posForm).length && !shPosUkuranValid_(posForm)) {
            shTulisPosKeForm_(formEl, {});
            modeSimpan = false;
            Kom.toast('Posisi manual tidak lengkap atau bertumpuk — dipulihkan ke tata letak otomatis.', 'info');
          }
          var cfgL = shCfgDariFormStudio(formEl);
          if (cfgL.gaya) delete cfgL.gaya.pos;
          shPerbaruiPratinjauFormSertifikat_(formEl);
          if (zona._shEditorSertifikatOff) { zona._shEditorSertifikatOff(); zona._shEditorSertifikatOff = null; }
          zona.innerHTML = shHtmlSertifikat(shContohDataSertifikat(cfgL));
          zona._shModePosManual = modeSimpan;
          zona._shBlokPilih = blokSimpan;
          zona.querySelectorAll('[data-sh-qr]').forEach(function (el) {
            shMuatQr(el, el.getAttribute("data-sh-qr"), 110);
          });
          shPasangEditorPratinjauSertifikat_(zona, formEl);
        }
        var html = kepala('Studio Template Sertifikat', 'Atur teks, latar Canva, logo lembaga, nomor, tanggal, TTD per halaman, dan tipografi — pratinjau langsung.', 'sh-sertifikat',
          '<button type="button" class="btn btn-ghost" id="sh-studio-kembali">← Daftar sertifikat</button>') +
          '<div id="sh-pub-wrap"></div>' +
          '<div class="grid-dua" style="gap:16px;align-items:start">' +
          '<div class="kartu"><h3>Properti template</h3><form id="sh-studio-form" class="form-vertical">' + shIsiFormPengaturanSertifikat(cfg) +
          '<div class="toolbar" style="margin-top:12px"><button type="button" class="btn btn-hijau" id="sh-studio-simpan">Simpan</button></div></form></div>' +
          '<div class="kartu"><h3>Pratinjau cetak</h3>' +
          '<p class="sh-sert-studio-baris">Latar: <strong>Gambar eksternal</strong>. Tata letak teks: biarkan otomatis, atau klik <strong>Atur posisi manual</strong> — posisi disalin dulu dari pratinjau (seperti Studio Dokumen), lalu seret kotak teks.</p>' +
          '<div id="sh-pos-panel" class="sh-pos-panel" hidden>' +
          '<p class="meta" data-sh-pos-hint>Blok terpilih — geser di sertifikat atau isi X/Y (% dari kiri & atas halaman).</p>' +
          '<div class="sh-pos-form">' +
          '<label class="bidang"><span>Blok teks</span><select id="sh-pos-blok"></select></label>' +
          '<div class="form-grid sh-pos-xy"><label class="bidang"><span>X (%)</span><input id="sh-pos-x" type="number" step="0.5" min="4" max="96"/></label>' +
          '<label class="bidang"><span>Y (%)</span><input id="sh-pos-y" type="number" step="0.5" min="4" max="96"/></label></div>' +
          '<div class="toolbar sh-pos-nudge"><span class="meta">Geser halus:</span>' +
          '<button type="button" class="btn btn-kecil btn-ghost" data-sh-pos-nudge data-dx="0" data-dy="-1">↑</button>' +
          '<button type="button" class="btn btn-kecil btn-ghost" data-sh-pos-nudge data-dx="0" data-dy="1">↓</button>' +
          '<button type="button" class="btn btn-kecil btn-ghost" data-sh-pos-nudge data-dx="-1" data-dy="0">←</button>' +
          '<button type="button" class="btn btn-kecil btn-ghost" data-sh-pos-nudge data-dx="1" data-dy="0">→</button></div>' +
          '<div class="toolbar" style="margin-top:8px;flex-wrap:wrap"><button type="button" class="btn btn-kecil btn-ghost" id="sh-pos-bawaan">↺ Tata letak standar</button>' +
          '<button type="button" class="btn btn-kecil btn-ghost" id="sh-pos-otomatis">Otomatis (batalkan manual)</button></div></div></div>' +
          '<div class="toolbar" style="margin:10px 0"><button type="button" class="btn btn-hijau btn-kecil" id="sh-pos-aktifkan">▸ Atur posisi manual</button></div>' +
          '<div id="sh-studio-preview" class="sert-zona-wrap"></div></div></div>';
        ctx.el.innerHTML = html;
        shPasangUnggahSpesimenTtd_(ctx.el);
        shPasangUnggahLatar_(ctx.el);
        muatPublikasi().then(function () { if (!ctx.basi()) gambarPanelPub(); });
        pratinjau();
        ctx.on('#sh-studio-form', 'input', debounce(pratinjau, 350));
        ctx.on('#sh-studio-form', 'change', pratinjau);
        ctx.on('#sh-studio-kembali', 'click', function () { location.hash = '#/sh-sertifikat'; });
        function shStudioPosApi_() {
          var z = ctx.el.querySelector('#sh-studio-preview');
          return z && z._shStudioPosApi;
        }
        ctx.on('#sh-pos-aktifkan', 'click', function () {
          var api = shStudioPosApi_();
          if (api) api.aktifkan();
          else Kom.toast('Pratinjau belum siap — tunggu sebentar lalu coba lagi.', 'info');
        });
        ctx.on('#sh-pos-otomatis', 'click', function () {
          var api = shStudioPosApi_();
          if (api) api.otomatis();
        });
        ctx.on('#sh-pos-bawaan', 'click', function () {
          var api = shStudioPosApi_();
          if (api) api.bawaan();
        });
        ctx.on('#sh-pos-blok', 'change', function (e, t) {
          var api = shStudioPosApi_();
          if (api) api.pilihBlok(t.value);
        });
        ctx.on('#sh-pos-x', 'change', function () { var api = shStudioPosApi_(); if (api) api.dariInput(); });
        ctx.on('#sh-pos-y', 'change', function () { var api = shStudioPosApi_(); if (api) api.dariInput(); });
        ctx.on('[data-sh-pos-nudge]', 'click', function (e, t) {
          var api = shStudioPosApi_();
          if (api) api.nudge(Number(t.getAttribute('data-dx')) || 0, Number(t.getAttribute('data-dy')) || 0);
        });
        ctx.on('#sh-pub-agenda', 'change', function (e, t) {
          idAgendaPub = t.value;
          muatPublikasi().then(function () { if (!ctx.basi()) gambarPanelPub(); });
        });
        ctx.on('#sh-pub-refresh', 'click', function () {
          muatPublikasi().then(function () { gambarPanelPub(); Kom.toast('Daftar diperbarui.'); });
        });
        ctx.on('#sh-pub-regen', 'click', function (e, btn) {
          if (!idAgendaPub) { Kom.toast('Pilih agenda.', 'galat'); return; }
          if (!confirm('Hapus nomor draf semua peserta lulus pada agenda ini lalu buat ulang dari counter/format sekarang?')) return;
          btn.disabled = true;
          T('sh.sertifikat.publikasi.regenerasi', { id_agenda_sh: idAgendaPub }, { lengkap: true }).then(function (r) {
            dataPub = r && r.data ? r.data : r;
            gambarPanelPub(); Kom.toast('Nomor draf dibuat ulang.', 'sukses'); Kom.segar();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { btn.disabled = false; });
        });
        ctx.on('#sh-pub-terbit', 'click', function (e, btn) {
          if (!idAgendaPub) return;
          if (!confirm('Publikasikan sertifikat agenda ini? Format nomor akan terkunci sampai dibuka kembali ke draf.')) return;
          btn.disabled = true;
          T('sh.sertifikat.publikasi.terbit', { id_agenda_sh: idAgendaPub }, { lengkap: true }).then(function (r) {
            dataPub = r && r.data ? r.data : r;
            gambarPanelPub(); Kom.toast('Sertifikat dipublikasikan.', 'sukses'); Kom.segar();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { btn.disabled = false; });
        });
        ctx.on('#sh-pub-draf', 'click', function (e, btn) {
          if (!idAgendaPub) return;
          if (!confirm('Kembalikan ke mode draf? Nomor yang ada tetap, tetapi bisa dibuat ulang.')) return;
          btn.disabled = true;
          T('sh.sertifikat.publikasi.draf', { id_agenda_sh: idAgendaPub }, { lengkap: true }).then(function (r) {
            dataPub = r && r.data ? r.data : r;
            gambarPanelPub(); Kom.toast('Kembali ke draf.', 'sukses');
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); }).finally(function () { btn.disabled = false; });
        });
                ctx.on('#sh-studio-simpan', 'click', function (e, btn) {
          var formEl = ctx.el.querySelector('#sh-studio-form');
          btn.disabled = true;
          shSimpanPengaturanSertifikatDariForm(formEl).then(function () {
            Kom.toast('Template sertifikat disimpan.', 'sukses');
            Kom.segar();
            btn.disabled = false;
          }).catch(function (er) {
            btn.disabled = false;
            Kom.toast(Kom.errMsg(er), 'galat');
          });
        });
      }).catch(function (er) {
        if (!ctx.basi()) galatKartu(ctx, 'Studio Sertifikat', '', 'sh-sertifikat', er);
      });
    }
  };

  Halaman['sh-remedial'] = {
    muat: function () { return [['sh.rekap', { mode: 'remedial' }], ['ref.data', {}]]; },
    render: function (ctx) {
      siapkan(ctx);
      var me = Sesi.me() || {};
      var kelola = bolehKelola(me);
      var st = { q: '', kec: '' };
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      var rows = [];
      var PAY_REMEDIAL = { mode: 'remedial' };

      function saring() {
        return rows.filter(function (x) {
          if (st.kec && String(x.id_kecamatan || '') !== String(st.kec)) return false;
          if (st.q) {
            var ql = st.q.toLowerCase();
            var s = String((x.nama_sdm || '') + ' ' + (x.nama_unit || '') + ' ' + (x.nomor_unit || '') + ' ' + (x.nama_kecamatan || '')).toLowerCase();
            if (s.indexOf(ql) < 0) return false;
          }
          return true;
        });
      }

      function terapkanRemedial(r0, r1) {
        rows = (r0 && r0.baris) || [];
        if (r1 !== undefined) Kom.ref = r1 || Kom.ref;
        gambar();
      }

      function muat(refresh) {
        var opt = refresh ? { paksa: true } : undefined;
        if (!refresh) {
          var dariMuat0 = Data.cocokMuat(ctx, 'sh.rekap', PAY_REMEDIAL);
          var dariMuatRef = Data.cocokMuat(ctx, 'ref.data', {});
          if (dariMuat0 !== undefined) {
            if (dariMuatRef !== undefined) { terapkanRemedial(dariMuat0, dariMuatRef); return Promise.resolve(); }
            terapkanRemedial(dariMuat0, undefined);
            return Q('ref.data', {}, opt).then(function (ref) {
              if (ctx.basi()) return;
              terapkanRemedial(dariMuat0, ref);
            });
          }
        }
        return Promise.all([Q('sh.rekap', PAY_REMEDIAL, opt), Q('ref.data', {}, opt)]).then(function (r) {
          if (ctx.basi()) return;
          terapkanRemedial(r[0], r[1]);
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, 'Surat Remedial', '', 'sh-remedial', er); });
      }

      function gambar() {
        var tampil = saring();
        var aksiRm = (kelola ? '<button type="button" class="btn btn-ghost" id="sh-rm-naskah">✎ Atur Naskah Surat</button>' : '');
        var h = kepala('Surat Remedial Syahadah', 'Terbitkan surat pemanggilan remedial (template dokumen TPL-SH-REMEDIAL).', 'sh-remedial', aksiRm);
        h += '<div class="kartu toolbar"><div class="toolbar-cari"><span>⌕</span><input id="sh-rm-cari" type="search" placeholder="Cari nama / unit / kecamatan…" value="' + esc(st.q) + '"/></div>' +
          '<select id="sh-rm-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
          Kom.opsiFilterKec(Kom.ref, me).map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.kec) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
          }).join('') + '</select></div>';
        if (!rows.length) {
          h += '<div class="kartu">' + kosongKartu('Tidak ada peserta remedial', 'Peserta yang ada kategori di bawah nilai minimum (status Remedial) akan tampil di sini.') + '</div>';
          Kom.gantiIsi(ctx.el, h); return;
        }
        if (!tampil.length) {
          h += '<div class="kartu">' + kosongKartu('Tidak ada yang cocok', 'Ubah pencarian atau filter kecamatan untuk melihat peserta remedial lainnya.') + '</div>';
          Kom.gantiIsi(ctx.el, h); return;
        }
        h += '<div class="kartu"><div class="table-wrap"><table class="tabel"><thead><tr><th>Peserta</th><th>Kecamatan</th><th>Unit (No)</th><th>Level</th><th>Nilai</th><th>Predikat</th><th>Surat</th>' + (kelola ? '<th class="kolom-aksi">AKSI</th>' : '') + '</tr></thead><tbody>';
        tampil.forEach(function (x) {
          var i = rows.indexOf(x);
          var na = (x.nilai_akhir === '' || x.nilai_akhir === null || x.nilai_akhir === undefined) ? '—' : String(x.nilai_akhir);
          h += '<tr><td><strong>' + esc(x.nama_sdm || '-') + '</strong></td>' +
            '<td>' + esc(x.nama_kecamatan || '—') + '</td>' +
            '<td>' + esc(x.nomor_unit ? '[' + x.nomor_unit + '] ' + (x.nama_unit || '') : (x.nama_unit || '—')) + '</td>' +
            '<td>Syahadah ' + esc(romawi(x.level_syahadah)) + '</td>' +
            '<td><b>' + esc(na) + '</b></td>' +
            '<td>' + Kom.badge(x.predikat || '-', warnaPredikat(x.predikat)) + '</td>' +
            '<td>' + Kom.badge(x.id_dokumen_remedial ? 'Terbit' : 'Belum', x.id_dokumen_remedial ? 'hijau' : 'amber') + '</td>' +
            (kelola ? '<td class="kolom-aksi">' +
              (x.id_dokumen_remedial
                ? '<button type="button" class="btn btn-kecil btn-hijau" data-cetak-rm="' + i + '">Cetak</button> ' +
                  '<button type="button" class="btn btn-kecil btn-ghost" data-batal-rm="' + i + '">Batalkan</button>'
                : '<button type="button" class="btn btn-kecil btn-hijau" data-d="' + i + '">Terbitkan</button>') +
              '</td>' : '') + '</tr>';
        });
        h += '</tbody></table></div></div>';
        Kom.gantiIsi(ctx.el, h);
      }

      ctx.on('#sh-rm-naskah', 'click', function () { location.hash = '#/doc-naskah?tpl=TPL-SH-REMEDIAL'; });
      ctx.on('#sh-rm-cari', 'input', debounce(function (e, t) { st.q = t.value; gambar(); }, 300));
      ctx.on('#sh-rm-kec', 'change', function (e, t) { st.kec = t.value; gambar(); });

      ctx.on('[data-d]', 'click', function (e, t) {
        var x = rows[Number(t.getAttribute('data-d'))];
        if (!x) return;
        if (!confirm('Terbitkan surat remedial untuk ' + (x.nama_sdm || 'peserta') + '?')) return;
        t.disabled = true;
        T('sh.remedial.terbit', { id_registrasi: x.id_registrasi }, { lengkap: true }).then(function (d) {
          var id = (d.data && d.data.id_dokumen) || '';
          var nomor = (d.data && d.data.nomor) || '';
          Kom.toast('Dokumen terbit: ' + nomor, 'sukses');
          Kom.segar(); muat(true);
          if (id) location.hash = '#/doc-cetak?id=' + encodeURIComponent(id);
        }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
      });
      ctx.on('[data-cetak-rm]', 'click', function (e, t) {
        var x = rows[Number(t.getAttribute('data-cetak-rm'))];
        if (x && x.id_dokumen_remedial) location.hash = '#/doc-cetak?id=' + encodeURIComponent(x.id_dokumen_remedial);
      });
      ctx.on('[data-batal-rm]', 'click', function (e, t) {
        var x = rows[Number(t.getAttribute('data-batal-rm'))];
        if (!x || !x.id_dokumen_remedial) return;
        if (!confirm('Batalkan surat remedial ' + (x.nama_sdm || '') + '? Surat tidak berlaku untuk verifikasi; peserta tetap remedial.')) return;
        t.disabled = true;
        T('doc.batal', { id_dokumen: x.id_dokumen_remedial, alasan: 'Pembatalan dari menu Surat Remedial' }, { lengkap: true }).then(function () {
          Kom.toast('Surat remedial dibatalkan.', 'sukses'); Kom.segar(); muat(true);
        }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
      });
      return muat(false);
    }
  };

  /* ============== VERIFIKASI ============== */
  Halaman['sh-verifikasi'] = {
    muat: function () { return []; },
    render: function (ctx) {
      siapkan(ctx);
      if (typeof window.renderVerifikasiUmum === 'function') return window.renderVerifikasiUmum(ctx, {});
      location.hash = '#/verifikasi-dok';
    }
  };

  Halaman.syahadah = Halaman['sh-daftar'];
  Halaman['syahadah'] = Halaman['sh-daftar'];
})();

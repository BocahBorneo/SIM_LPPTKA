/** Pusat Laporan & Ekspor (Excel/CSV + PDF cetak), Pengaturan & Manajemen Akses, Dokumen, CRM */
(function () {
  /* ============== PUSAT LAPORAN ============== */
  function csvEscape(v) { v = String(v === null || v === undefined ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function unduhCsv(nama, kolom, baris) {
    var isi = '\ufeff' + [kolom.map(csvEscape).join(';')].concat((baris || []).map(function (r) { return r.map(csvEscape).join(';'); })).join('\r\n');
    var blob = new Blob([isi], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nama + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function cetakPdf(judul, kolom, baris) {
    var w = window.open('', '_blank');
    if (!w) { Kom.toast('Popup diblokir browser — izinkan popup untuk cetak PDF.', 'galat'); return; }
    var h = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(judul) + '</title><style>' +
      'body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:18px;margin:0 0 4px}h2{font-size:13px;font-weight:400;color:#555;margin:0 0 16px}' +
      'table{border-collapse:collapse;width:100%;font-size:11px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left}th{background:#f1f5f9}' +
      'footer{margin-top:14px;font-size:10px;color:#64748b}' +
      '@media print{@page{margin:12mm}}' +
      '</style></head><body><h1>' + esc(judul) + '</h1><h2>SIM-LPPTKA Tarakan — Bumi Paguntaka · Dicetak ' + new Date().toLocaleString('id-ID') + '</h2>' +
      '<table><thead><tr>' + kolom.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (baris || []).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table><footer>LPPTKA-BKPRMI Kota Tarakan · SIM-LPPTKA Tarakan</footer></body></html>';
    w.document.open(); w.document.write(h); w.document.close();
    setTimeout(function () { w.focus(); w.print(); }, 300);
  }
  window.UnDuh = { csv: unduhCsv, pdf: cetakPdf };

  Halaman['lap-tunggakan'] = Halaman['lap-bku'] = Halaman['lap-mq'] = Halaman['lap-event'] = Halaman.laporan = {    muat: function () { var n = new Date(); return [['laporan.data', { bulan: n.getMonth() + 1, tahun: n.getFullYear() }]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var n = new Date();
      return Q('laporan.data', { bulan: n.getMonth() + 1, tahun: n.getFullYear() }).then(function (d) {
        if (ctx.basi()) return;
        var kartu = [
          { jenis: 'santri', ikon: '👥', kelas: 'hijau', kategori: 'Akademik', judul: 'Rekap Santri per Wilayah', desc: 'Sebaran jumlah santri aktif TKA, TPA, dan TQA di 4 kecamatan.', nilai: 'Total: ' + Kom.angka(d.total_santri) + ' Santri', sub: d.per_kecamatan || [] },
          { jenis: 'tunggakan', ikon: '🧾', kelas: 'merah', kategori: 'Keuangan', judul: 'Laporan Tunggakan Iuran', desc: 'Daftar unit dan santri dengan kewajiban iuran bulanan tertunggak.', nilai: 'Tunggakan: ' + Kom.angka(d.iuran_total ? (d.total_santri - d.iuran_lunas) : 0) + ' Santri', sub: [] },
          { jenis: 'bku', ikon: '🏛', kelas: 'amber', kategori: 'Keuangan', judul: 'Rekap BKU Bulanan', desc: 'Buku Kas Umum penerimaan, pengeluaran, dan saldo akhir LPPTKA.', nilai: 'Saldo: ' + Kom.rp(d.bku_saldo), sub: [] },
          { jenis: 'setoran', ikon: '✓', kelas: 'biru', kategori: 'Keuangan', judul: 'Kepatuhan Setoran Unit', desc: 'Persentase ketepatan waktu setoran unit TPA/TPQ per bulan.', nilai: 'Kepatuhan: ' + d.kepatuhan + '%', sub: [] },
          { jenis: 'munaqosah', ikon: '★', kelas: 'hijau', kategori: 'Munaqosah', judul: 'Rekap Munaqosah Santri', desc: 'Hasil ujian munaqosah santri tingkat kota (kelulusan/wisuda).', nilai: 'Lulus: ' + d.mq_lulus + ' / ' + d.mq_total, sub: [] },
          { jenis: 'event', ikon: '🏆', kelas: 'amber', kategori: 'Event', judul: 'Peserta & Juara FASI', desc: 'Rekapitulasi kontingen, cabang lomba, dan perolehan juara FASI.', nilai: Kom.angka(d.event_peserta) + ' Peserta', sub: [] },
          { jenis: 'setoran', ikon: '📊', kelas: 'biru', kategori: 'Event', judul: 'Klasemen Liga Santri', desc: 'Peringkat poin unit TPA/TPQ pada kompetisi Liga Santri Tarakan.', nilai: 'Kepatuhan: ' + d.kepatuhan + '%', sub: [] },
          { jenis: 'guru', ikon: '🎓', kelas: 'hijau', kategori: 'SDM & Diklat', judul: 'Status & Sertifikasi Guru', desc: 'Data ustadz/ustadzah tersertifikasi LMD, Diklat Dasar, dan aktif mengajar.', nilai: 'Tersertifikasi: ' + (d.total_guru ? Math.round(d.guru_sertifikasi / d.total_guru * 100) : 0) + '% · ' + Kom.angka(d.total_guru) + ' Guru', sub: [] }
        ];
        var h = Kom.kepala('Pusat Laporan & Ekspor', 'Unduh rekapitulasi data akademik, keuangan, kepesertaan FASI, dan sertifikasi guru dalam format Excel atau PDF.',
          '<div class="filter-laporan"><label><span>Periode Laporan</span><select id="lap-bulan">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<option value="' + (i + 1) + '"' + (i === n.getMonth() ? ' selected' : '') + '>' + NAMA_BULAN[i] + ' ' + n.getFullYear() + '</option>'; }).join('') + '</select></label>' +
          '<label><span>Filter Wilayah</span><select id="lap-wilayah"><option value="">Semua Wilayah (Kota Tarakan)</option></select></label></div>');
        h += '<div class="grid-laporan">';
        kartu.forEach(function (k, i) {
          var bar = (k.sub || []).map(function (x) {
            var max = Math.max.apply(null, (k.sub || []).map(function (y) { return y.jumlah || 0; }).concat([1]));
            return '<div class="bar-mini"><span>' + esc(x.kecamatan) + '</span><div class="track"><i style="width:' + Math.round((x.jumlah || 0) / max * 100) + '%"></i></div><b>' + x.jumlah + '</b></div>';
          }).join('');
          h += '<article class="kartu-laporan"><div class="lap-atas"><span class="lap-ikon ' + k.kelas + '">' + k.ikon + '</span><span class="badge-pill biru">' + esc(k.kategori) + '</span></div>' +
            '<h4>' + esc(k.judul) + '</h4><p class="lap-desc">' + esc(k.desc) + '</p>' +
            '<div class="lap-stat"><strong>' + esc(k.nilai) + '</strong><div class="lap-bars">' + (bar || '<span class="meta">Ringkasan tersedia setelah data terisi.</span>') + '</div></div>' +
            '<div class="lap-aksi"><button type="button" class="btn btn-kecil btn-ghost" data-unduh="csv" data-i="' + i + '">⬇ Unduh Excel</button>' +
            '<button type="button" class="btn btn-kecil btn-ghost" data-unduh="pdf" data-i="' + i + '">⬇ Unduh PDF</button></div></article>';
        });
        h += '</div>';
        ctx.el.innerHTML = h;

        ctx.el.querySelectorAll('[data-unduh]').forEach(function (b) {
          b.addEventListener('click', function () {
            var k = kartu[Number(b.getAttribute('data-i'))];
            var mode = b.getAttribute('data-unduh');
            b.disabled = true;
            Q('laporan.rekap', { jenis: k.jenis }, { paksa: true }).then(function (rk) {
              b.disabled = false;
              if (mode === 'csv') { unduhCsv(k.jenis + '-' + d.periode, rk.kolom || [], rk.baris || []); Kom.toast('File Excel (CSV) terunduh.'); }
              else cetakPdf(k.judul + ' — ' + d.periode, rk.kolom || [], rk.baris || []);
            }).catch(function (er) { b.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
          });
        });
      });
    }
  };

  /* ============== PENGATURAN & MANAJEMEN AKSES ============== */
  function tabPengaturan(aktif) {
    var me = Sesi.me() || {};
    var role = me.role || '';
    var tab;
    if (role === 'super_admin') tab = [['pengguna', 'Pengguna & Role'], ['pendaftaran', 'Verifikasi Pendaftaran'], ['lembaga', 'Pengaturan Lembaga'], ['supabase', 'Database Supabase'], ['log', 'Log Aktivitas'], ['rahasia', 'Kredensial (Super Admin)']];
    else if (role === 'pengurus_kota') tab = [['pengguna', 'Pengguna & Role'], ['pendaftaran', 'Verifikasi Pendaftaran'], ['lembaga', 'Pengaturan Lembaga'], ['log', 'Log Aktivitas']];
    else tab = [['pendaftaran', 'Verifikasi Pendaftaran']];
    return Kom.tabs(aktif, tab);
  }

  var ROLE_OPTS = [
    { v: 'super_admin', t: 'Super Admin' },
    { v: 'pengurus_kota', t: 'Pengurus Kota' },
    { v: 'supervisi_kec', t: 'Supervisi Kecamatan' },
    { v: 'kepala_unit', t: 'Kepala Unit' },
    { v: 'admin_unit', t: 'Admin Unit' },
    { v: 'munaqish', t: 'Tim Munaqish' },
    { v: 'wali', t: 'Wali Santri' }
  ];
  var SUMBER_OPTS = [
    { v: 'ustadz', t: 'Ustadz/ah (data Master › Ustadz/ah)' },
    { v: 'santri', t: 'Santri (data Master › Santri)' },
    { v: 'pendaftaran', t: 'Pendaftaran mandiri (diterima via verifikasi)' },
    { v: 'langsung', t: 'Langsung / akun luar' }
  ];

  Halaman.pengguna = {
    muat: function () { return [['pengaturan.pengguna', { q: '', hal: 1, ukuran: 25 }], ['ref.data', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var boleh = me.role === 'super_admin';
      if (['super_admin', 'pengurus_kota'].indexOf(me.role) < 0) {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Halaman Pengguna &amp; Role hanya untuk Super Admin dan Pengurus Kota.</p></div>';
        return;
      }
      var st = { q: '', hal: 1, role: '' };
      var sumberData = { sdm: [], santri: [] };
      function muat(paksa) {
        var pay = { q: st.q, hal: st.hal, ukuran: 25 };
        return Promise.all([
          Q('pengaturan.pengguna', pay, paksa ? { paksa: true } : undefined),
          Q('ref.data', {}),
          boleh ? Q('pengaturan.pengguna.sumber', {}, paksa ? { paksa: true } : undefined).catch(function () { return { sdm: [], santri: [] }; }) : Promise.resolve({ sdm: [], santri: [] })
        ]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[1]; sumberData = r[2] || { sdm: [], santri: [] }; gambar(r[0], r[1]);
        });
      }
      function gambar(d, ref) {
        var rows = (d.baris || []).filter(function (r) { return !st.role || r.role === st.role; });
        var h = Kom.kepala('Pengaturan & Manajemen Akses', 'Angkat Ustadz/ah atau Santri menjadi Pengurus, Supervisi, Kepala Unit, Admin Unit, Munaqish, atau Wali — kelola akun Google, peran sistem, dan cakupan wilayah.',
          boleh ? '<button type="button" class="btn btn-hijau" id="btn-user">+ Tambah Pengguna</button>' : '');
        h += tabPengaturan('pengguna');
        h += '<div class="kartu-kpi" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px">' +
          ROLE_OPTS.map(function (o) {
            var n = (d.baris || []).filter(function (r) { return r.role === o.v; }).length;
            return '<div class="kpi-kartu" style="cursor:pointer" data-role-kartu="' + o.v + '"><div class="kpi-kartu-atas"><small>' + esc(o.t) + '</small><span class="kpi-kartu-ikon">◈</span></div><strong>' + n + '</strong></div>';
          }).join('') + '</div>';
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Daftar Pengguna & Hak Akses (RBAC)</h3><p class="meta">Setiap akun punya satu role utama; cakupan datanya mengikuti unit/kecamatan yang ditetapkan.</p></div>' +
          '<div class="toolbar-kanan"><div class="toolbar-cari"><span>⌕</span><input id="u-cari" placeholder="Cari nama / email / unit…" value="' + esc(st.q) + '"/></div>' +
          '<select id="u-role" class="filter-pilih"><option value="">Semua Role (' + rows.length + ')</option>' + ROLE_OPTS.map(function (o) { return '<option value="' + o.v + '"' + (o.v === st.role ? ' selected' : '') + '>' + o.t + '</option>'; }).join('') + '</select></div></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Pengguna</th><th>Email Google</th><th>Role RBAC</th><th>Sumber / Asal</th><th>Cakupan Unit / Kecamatan</th><th>Status Aktif</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="7" class="kosong"><div class="kosong-ikon">⌕</div><strong>Belum ada pengguna</strong><p>Tambahkan akun Google atau angkat Ustadz/ah / Santri menjadi pengguna.</p></td></tr>';
        rows.forEach(function (u, i) {
          var cakupan = u.id_unit ? (u.nama_unit || u.id_unit) : (u.id_kecamatan ? ('Kec. ' + (u.nama_kecamatan || u.id_kecamatan)) : 'Kota Tarakan (Semua Unit)');
          var aktif = String(u.status || 'Aktif').toLowerCase() === 'aktif';
          var sumber = u.label_sumber || (u.id_sdm ? 'Ustadz/ah' : (u.id_santri ? 'Santri' : 'Langsung'));
          var warnaSumber = sumber === 'Ustadz/ah' ? 'biru' : (sumber === 'Santri' ? 'amber' : (sumber === 'Pendaftaran Mandiri' ? 'hijau' : 'biru'));
          h += '<tr><td><strong>' + esc(u.nama || '-') + '</strong>' + (u.nama_asal && u.nama_asal !== u.nama ? '<br><small>' + esc(u.nama_asal) + '</small>' : '') + '</td><td>' + esc(u.email || '-') + '</td><td>' + Kom.badge(u.label_role || u.role || '-', Kom.warnaRole(u.role)) + '</td>' +
            '<td>' + Kom.badge(sumber, warnaSumber) + '</td>' +
            '<td>' + esc(cakupan) + '</td>' +
            '<td><span class="toggle' + (aktif ? ' aktif' : '') + '" data-toggle-status="' + i + '" role="button" title="' + (aktif ? 'Nonaktifkan' : 'Aktifkan') + '"><i></i></span></td>' +
            '<td class="kolom-aksi">' + (boleh ? '<button type="button" class="btn btn-kecil btn-ghost" data-edit-user="' + i + '">✎ Ubah</button> ' +
              '<button type="button" class="btn btn-kecil btn-merah" data-hapus-user="' + i + '">Hapus Akses</button>' : '') + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;

        ctx.on('#u-cari', 'input', debounce(function (e, t) { st.q = t.value; st.hal = 1; muat(true); }, 250));
        ctx.on('#u-role', 'change', function (e, t) { st.role = t.value; gambar(d, ref); });
        ctx.on('[data-role-kartu]', 'click', function (e, t) { st.role = t.getAttribute('data-role-kartu') || ''; gambar(d, ref); });
        ctx.on('#btn-user', 'click', function () { bukaFormUser({}, 'tambah'); });
        ctx.on('[data-edit-user]', 'click', function (e, t) { bukaFormUser(rows[Number(t.getAttribute('data-edit-user'))], 'ubah'); });
        ctx.on('[data-hapus-user]', 'click', function (e, t) {
          var u = rows[Number(t.getAttribute('data-hapus-user'))];
          if (!u) return;
          var pesan = 'Hapus AKSES akun ' + (u.nama || '') + ' (' + (u.email || '') + ')?\n\n' +
            'Akun tidak bisa lagi masuk ke aplikasi dan sesi aktifnya langsung dicabut. ' +
            'Data Ustadz/ah atau Santri di Master tidak ikut terhapus.';
          if (!confirm(pesan)) return;
          t.disabled = true;
          T('pengaturan.pengguna.hapus', { id_pengguna: u.id_pengguna }, { lengkap: true })
            .then(function () {
              Kom.toast('Akses ' + (u.nama || u.email || '') + ' dihapus.');
              Kom.segar(); muat(true);
            })
            .catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('[data-toggle-status]', 'click', function (e, t) {
          var u = rows[Number(t.getAttribute('data-toggle-status'))];
          var baru = String(u.status || 'Aktif').toLowerCase() === 'aktif' ? 'Nonaktif' : 'Aktif';
          T('pengaturan.pengguna.simpan', { mode: 'ubah', data: { id_pengguna: u.id_pengguna, nama: u.nama, email: u.email, role: u.role, id_unit: u.id_unit || '', id_kecamatan: u.id_kecamatan || '', id_santri: u.id_santri || '', id_sdm: u.id_sdm || '', sumber: u.sumber || 'langsung', status: baru } }, { lengkap: true }).then(function () {
            Kom.toast('Status ' + u.nama + ' → ' + baru); Kom.segar(); muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }
      function opsiSumber(kd) {
        if (kd === 'santri') return (sumberData.santri || []).map(function (s) { return { v: s.id_santri, t: s.nama + ' — ' + (s.nama_unit || '') + (s.nis ? ' (NIS ' + s.nis + ')' : '') }; });
        return (sumberData.sdm || []).map(function (s) { return { v: s.id_sdm, t: s.nama + ' — ' + (s.nama_unit || '') + (s.jabatan ? ' · ' + s.jabatan : '') }; });
      }
      function bukaFormUser(dataRow, mode) {
        dataRow = dataRow || {};
        var awal = mode === 'ubah' ? dataRow : { role: 'admin_unit', sumber: 'ustadz', status: 'Aktif' };
        var flds = [
          { name: 'sumber', label: 'Sumber Data Pengguna', type: 'select', opsi: SUMBER_OPTS, wajib: true, def: 'ustadz', lebar: true },
          { name: 'id_sdm', label: 'Pilih Ustadz/ah (dipakai jika sumber = Ustadz/ah)', type: 'select', opsi: function () { return opsiSumber('ustadz'); } },
          { name: 'id_santri', label: 'Pilih Santri (dipakai jika sumber = Santri / Wali)', type: 'select', opsi: function () { return opsiSumber('santri'); } },
          { name: 'nama', label: 'Nama Lengkap', wajib: true, lebar: true },
          { name: 'email', label: 'Email Google', type: 'email', wajib: true, lebar: true },
          { name: 'role', label: 'Role RBAC (Pengangkatan)', type: 'select', opsi: ROLE_OPTS, wajib: true, def: 'admin_unit' },
          { name: 'id_unit', label: 'Cakupan Unit (Kepala Unit / Admin Unit / Wali)', type: 'select', opsi: function (ref) { return Kom.opsiUnit(ref); } },
          { name: 'id_kecamatan', label: 'Cakupan Kecamatan (Supervisi Kecamatan)', type: 'select', opsi: function (ref) { return Kom.opsiKec(ref); } },
          { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Aktif', t: 'Aktif' }, { v: 'Nonaktif', t: 'Nonaktif' }], def: 'Aktif' }
        ];
        var isi = '<p class="meta">Pilih sumber data (Ustadz/ah atau Santri), lalu tetapkan role — pengangkatan ini memakai email Google yang sama dengan akun login.</p>' + Kom.form(flds, awal);
        Kom.modal({ judul: (mode === 'ubah' ? 'Ubah ' : 'Tambah ') + 'Pengguna', isi: isi, labelOk: 'Simpan Pengguna', onOk: function (form, mk) {
          mk.form = form;
          // Saat ganti sumber di form, lengkapi nama/email/unit otomatis dari data sumber
          form.querySelectorAll('select').forEach(function (sel) {
            sel.addEventListener('change', function () {
              var sumber = form.querySelector('[name="sumber"]').value;
              var pilih = sumber === 'santri' ? form.querySelector('[name="id_santri"]') : form.querySelector('[name="id_sdm"]');
              if (!pilih || !pilih.value) return;
              var arr = sumber === 'santri' ? (sumberData.santri || []) : (sumberData.sdm || []);
              var it = arr.filter(function (x) { return (x.id_santri || x.id_sdm) === pilih.value; })[0];
              if (!it) return;
              var nEl = form.querySelector('[name="nama"]'), eEl = form.querySelector('[name="email"]'), uEl = form.querySelector('[name="id_unit"]'), kEl = form.querySelector('[name="id_kecamatan"]');
              if (nEl) nEl.value = it.nama || '';
              if (eEl) eEl.value = it.email || '';
              if (uEl && it.id_unit) uEl.value = it.id_unit;
              if (kEl && it.id_kecamatan) kEl.value = it.id_kecamatan;
              // Jika sumber = santri, isi otomatis id_santri (untuk role Wali Santri)
              var sEl = form.querySelector('[name="id_santri"]');
              if (sumber === 'santri' && sEl && pilih.value) sEl.value = pilih.value;
            });
          });
          Kom.simpanModal({ simpan: 'pengaturan.pengguna.simpan', form: flds, idField: 'id_pengguna', payloadSimpanLain: {}, pesanSimpan: 'Pengguna tersimpan.' }, mode, dataRow, mk, me, function () { Kom.segar(); muat(true); });
        } });
      }
      return muat(false);
    }
  };
  Kom.warnaRole = function (r) {
    return { super_admin: 'hijau', pengurus_kota: 'biru', supervisi_kec: 'amber', kepala_unit: 'hijau', admin_unit: 'hijau', munaqish: 'amber', wali: 'biru' }[r] || 'biru';
  };

  /* —— Lembaga —— */
  Halaman.lembaga = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      return Q('pengaturan.lembaga.info', {}, { paksa: true }).then(function (info) {
        if (ctx.basi()) return;
        var h = Kom.kepala('Pengaturan & Manajemen Akses', 'Konfigurasi identitas resmi, penomoran syahadah, dan toggle notifikasi.');
        h += tabPengaturan('lembaga');
        h += '<div class="kartu kartu-form"><form id="form-lembaga"><div class="form-grid">' +
          '<label class="bidang lebar"><span>Nama Lembaga</span><input name="nama_lembaga" value="' + esc(info.nama_lembaga || '') + '"/></label>' +
          '<label class="bidang lebar"><span>Tagline</span><input name="tagline" value="' + esc(info.tagline || '') + '"/></label>' +
          '<label class="bidang"><span>Prefix No. Syahadah</span><input name="prefix_syahadah" value="' + esc(info.prefix_syahadah || '') + '" placeholder="SHD"/></label>' +
          '<label class="bidang"><span>Tahun Ajaran Aktif</span><input name="tahun_ajaran_aktif" value="' + esc(info.tahun_ajaran_aktif || '') + '" placeholder="2026/2027"/></label>' +
          '<label class="bidang"><span>Notifikasi WhatsApp (Fonnte)</span><select name="notif_wa_aktif"><option value="off"' + (info.notif_wa_aktif !== 'on' ? ' selected' : '') + '>Nonaktif</option><option value="on"' + (info.notif_wa_aktif === 'on' ? ' selected' : '') + '>Aktif</option></select></label>' +
          '<label class="bidang"><span>Notifikasi Email</span><select name="notif_email_aktif"><option value="on"' + (info.notif_email_aktif !== 'off' ? ' selected' : '') + '>Aktif</option><option value="off"' + (info.notif_email_aktif === 'off' ? ' selected' : '') + '>Nonaktif</option></select></label>' +
          '</div><div class="modal-aksi"><button type="submit" class="btn btn-hijau">💾 Simpan Pengaturan</button></div></form></div>';
        ctx.el.innerHTML = h;
        ctx.on('#form-lembaga', 'submit', function (e, f) {
          e.preventDefault();
          var fd = new FormData(f), data = {};
          ['nama_lembaga', 'tagline', 'prefix_syahadah', 'tahun_ajaran_aktif', 'notif_wa_aktif', 'notif_email_aktif'].forEach(function (k) { data[k] = fd.get(k) || ''; });
          T('pengaturan.lembaga.simpan', { data: data }, { lengkap: true }).then(function () {
            Kom.toast('Pengaturan lembaga tersimpan.'); Kom.segar();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      });
    }
  };

  /* —— Verifikasi Pendaftaran Mandiri —— */
  Halaman.pendaftaran = {
    muat: function () { return [['daftar.list', { q: '', hal: 1, ukuran: 50 }]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var role = me.role || '';
      var sa = role === 'super_admin';
      var pay = { q: '', hal: 1, ukuran: 50 };

      function muat(paksa) {
        return Q('daftar.list', pay, paksa ? { paksa: true } : undefined).then(function (d) {
          if (ctx.basi()) return;
          gambar(d);
        });
      }

      function badgeStatus(s) {
        var m = { Diajukan: 'amber', Diverifikasi: 'biru', Diterima: 'hijau', Ditolak: 'merah' };
        return Kom.badge(s || '-', m[s] || 'biru');
      }

      /** Aksi apa yang boleh dilakukan role ini terhadap satu baris. */
      function aksiUntuk(r) {
        var a = { setuju: false, tolak: false, terima: false };
        var aktif = r.status === 'Diajukan' || r.status === 'Diverifikasi';
        if (!aktif) return a;
        if (role === 'super_admin') {
          a.setuju = a.tolak = true;
          a.terima = true; // SA boleh menerima langsung meski belum diverifikasi jenjang
        } else if (role === 'pengurus_kota' || role === 'supervisi_kec' || role === 'kepala_unit' || role === 'admin_unit') {
          a.setuju = a.tolak = true;
        }
        return a;
      }

      function alurRingkas() {
        var w = role === 'super_admin' ? 'Seluruh kota' : role === 'pengurus_kota' ? 'Seluruh kota' : role === 'supervisi_kec' ? 'Kecamatan Anda' : 'Unit Anda';
        return '<div class="alur-verif">' +
          '<div class="alur-kotak"><b>1. Diajukan</b><span>Pendaftar mengisi form di layar masuk.</span></div>' +
          '<div class="alur-kotak"><b>2. Verifikasi jenjang</b><span>Pengurus Kota / Supervisi Kec. / Kepala-Admin Unit memilih <strong>✓ Setujui</strong> atau <strong>Tolak</strong> (wajib alasan).</span></div>' +
          '<div class="alur-kotak"><b>3. Diterima</b><span>Super Admin klik <strong>Terima Akun</strong> → akun Pengguna aktif, bisa masuk dengan Google. Bila email sudah ada di <strong>Master › Ustadz/ah</strong>, akun langsung ditautkan; bila belum, data Ustadz/ah dibuat otomatis (nomor induk mengikuti kecamatan).</span></div>' +
          '<p class="meta">Cakupan Anda: <strong>' + esc(w) + '</strong>. ' +
          (sa ? 'Sebagai Super Admin Anda boleh <strong>Setujui</strong> lalu <strong>Terima Akun</strong>, atau langsung <strong>Terima Akun</strong> tanpa verifikasi jenjang.' :
            'Anda dapat menyetujui/menolak pendaftaran dalam cakupan. Setelah disetujui, Super Admin yang menerbitkan akun aktif.') + '</p></div>';
      }

      function gambar(d) {
        var rows = (d && d.baris) || [];
        var h = Kom.kepala('Verifikasi Pendaftaran', 'Kelola pendaftaran mandiri: verifikasi per jenjang wilayah, lalu Super Admin menerima sebagai akun aktif.', '');
        h += tabPengaturan('pendaftaran');
        h += alurRingkas();
        h += '<div class="kartu"><div class="table-wrap"><table class="tabel"><thead><tr><th>Tanggal</th><th>Nama</th><th>Email</th><th>Jabatan</th><th>Role usulan</th><th>Unit</th><th>Status</th><th class="kolom-aksi">Aksi</th></tr></thead><tbody>';
        if (!rows.length) {
          h += '<tr><td colspan="8" class="kosong"><div class="kosong-ikon">◈</div><strong>Belum ada pendaftaran</strong><p>Pendaftar baru akan muncul di sini setelah mengisi formulir di layar masuk.</p></td></tr>';
        }
        rows.forEach(function (r, i) {
          var boleh = aksiUntuk(r);
          var diMaster = r.sudah_di_master
            ? Kom.badge('Tertaut Master' + (r.nomor_induk_terkait ? ' ' + r.nomor_induk_terkait : ''), 'hijau')
            : (r.jabatan === 'Wali Santri' ? Kom.badge('Akun Wali', 'biru') : Kom.badge('Akan dibuat di Master', 'amber'));
          h += '<tr data-row="' + i + '"><td>' + Kom.tgl(r.tanggal) + '</td><td><strong>' + esc(r.nama || '-') + '</strong><br/><span class="meta">' + esc(r.telepon || '') + '</span><br>' + diMaster + '</td>' +
            '<td>' + esc(r.email || '-') + '</td><td>' + esc(r.jabatan || '-') + '</td><td>' + Kom.badge(r.label_role_usulan || r.role_usulan || '-', Kom.warnaRole(r.role_usulan)) + '</td>' +
            '<td><span class="meta">' + esc(r.nama_unit || r.id_unit || '-') + '</span></td><td>' + badgeStatus(r.status) + '</td><td class="kolom-aksi">';
          if (boleh.setuju) h += '<button type="button" class="btn btn-kecil btn-hijau" data-setuju="' + i + '">✓ Setujui</button> ';
          if (boleh.tolak) h += '<button type="button" class="btn btn-kecil btn-ghost" data-tolak="' + i + '">✕ Tolak</button> ';
          if (boleh.terima) h += '<button type="button" class="btn btn-kecil btn-biru" data-terima="' + i + '">Terima Akun</button> ';
          if (!boleh.setuju && !boleh.tolak && !boleh.terima) h += '<span class="meta">—</span> ';
          h += '<button type="button" class="btn btn-kecil btn-ghost" data-detail="' + i + '">Detail</button></td></tr>';
        });
        h += '</tbody></table></div><p class="meta">Total ' + ((d && d.total) || rows.length) + ' pendaftaran dalam cakupan Anda.</p></div>';
        ctx.el.innerHTML = h;

        ctx.on('[data-detail]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-detail'))];
          Kom.modal({ judul: 'Detail Pendaftaran', labelOk: 'Tutup', isi:
            '<div class="detail-grid"><div><small>Nama</small><strong>' + esc(r.nama) + '</strong></div><div><small>Email</small><strong>' + esc(r.email) + '</strong></div>' +
            '<div><small>Telepon</small><strong>' + esc(r.telepon) + '</strong></div><div><small>Jabatan</small><strong>' + esc(r.jabatan) + '</strong></div>' +
            '<div><small>Unit</small><strong>' + esc(r.nama_unit || r.id_unit) + '</strong></div><div><small>Kecamatan</small><strong>' + esc(r.nama_kecamatan || '-') + '</strong></div>' +
            '<div><small>Status</small>' + badgeStatus(r.status) + '</div><div><small>Catatan</small><strong>' + esc(r.catatan || '-') + '</strong></div>' +
            (r.alasan ? '<div class="lebar"><small>Alasan</small><strong class="galat">' + esc(r.alasan) + '</strong></div>' : '') + '</div>',
            onOk: function (f, mk) { mk.tutup(); } });
        });

        ctx.on('[data-setuju]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-setuju'))];
          if (!confirm('Setujui pendaftaran ' + r.nama + ' sebagai ' + (r.jabatan || '') + '?')) return;
          t.disabled = true;
          T('daftar.verifikasi', { id_daftar: r.id_daftar, setuju: true }, { lengkap: true }).then(function () {
            Kom.toast('Pendaftaran diverifikasi — menunggu penerimaan Super Admin.'); Kom.segar(); muat(true);
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });

        ctx.on('[data-tolak]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-tolak'))];
          Kom.modal({ judul: 'Tolak Pendaftaran', isi: '<p class="sub">Tolak pendaftaran <strong>' + esc(r.nama) + '</strong> (' + esc(r.email) + ')? Pendaftar akan menerima alasan penolakan.</p><label class="bidang lebar"><span>Alasan penolakan *</span><textarea name="alasan" rows="3" required placeholder="Jelaskan alasan…"></textarea></label>', labelOk: 'Tolak', onOk: function (form, mk) {
            var alasan = (new FormData(form)).get('alasan');
            if (!String(alasan || '').trim()) { Kom.toast('Alasan wajib diisi.', 'galat'); return; }
            T('daftar.verifikasi', { id_daftar: r.id_daftar, setuju: false, status: 'Ditolak', alasan: alasan }, { lengkap: true }).then(function () {
              mk.tutup(); Kom.toast('Pendaftaran ditolak.'); Kom.segar(); muat(true);
            }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
          } });
        });

        ctx.on('[data-terima]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-terima'))];
          var opsi = ROLE_OPTS.filter(function (o) { return o.v !== 'wali'; });
          var sel = '<label class="bidang lebar"><span>Role akun final</span><select name="role">' +
            opsi.map(function (o) { return '<option value="' + o.v + '"' + (o.v === r.role_usulan ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') + '</select></label>';
          Kom.modal({ judul: 'Terima sebagai Pengguna', isi: '<p class="sub">Akun Google <strong>' + esc(r.email) + '</strong> akan diaktifkan dengan role yang dipilih.' +
            (r.sudah_di_master
              ? ' Email ini <strong>sudah ada di Master › Ustadz/ah</strong> (' + esc(r.nama_sdm_terkait || r.nama) + (r.nomor_induk_terkait ? ' · ' + esc(r.nomor_induk_terkait) : '') + ') dan akan ditautkan otomatis.'
              : (r.jabatan === 'Wali Santri'
                ? ' Pendaftar sebagai Wali Santri — akun dibuat tanpa data Ustadz/ah.'
                : ' Belum ada di Master › Ustadz/ah — data Ustadz/ah akan <strong>dibuat otomatis</strong> dengan nomor induk sesuai kecamatan.')) + '</p>' + sel, labelOk: 'Terima & Aktifkan', onOk: function (form, mk) {
            var rolePilih = (new FormData(form)).get('role');
            T('daftar.terima', { id_daftar: r.id_daftar, role: rolePilih }, { lengkap: true }).then(function (res) {
              mk.tutup();
              var d = res.data || {};
              var infoMaster = d.id_sdm
                ? (d.nomor_induk ? ' · Master Ustadz/ah: ' + d.nomor_induk : ' · tertaut ke Master Ustadz/ah')
                : '';
              Kom.toast('Akun diterima — ' + (r.nama || 'pengguna') + ' kini berperan ' + (d.label_role || res.label_role || 'Pengguna') + infoMaster + '.');
              Kom.segar(); muat(true);
            }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
          } });
        });
      }

      return muat(false);
    }
  };

  /* —— Log Aktivitas —— */
  Kom.crud({
    id: 'log', judul: 'Pengaturan & Manajemen Akses', namaItem: 'Log Aktivitas', cari: 'Cari email / modul / aksi…', tambah: false,
    sub: 'Rekam jejak audit sistem secara real-time.', aksi: 'pengaturan.log', simpan: 'pengaturan.log',
    kolom: [
      { key: 'waktu', label: 'Waktu', render: function (r) { return Kom.tgl(r.waktu); } },
      { key: 'email', label: 'Pengguna', render: function (r) { return esc(r.email || '-'); } },
      { key: 'aksi', label: 'Aksi', render: function (r) { return Kom.badge(r.aksi || '-', Kom.warnaStatus(r.aksi)); } },
      { key: 'modul', label: 'Modul', render: function (r) { return esc(r.modul || '-'); } },
      { key: 'detail', label: 'Detail', render: function (r) { return '<span class="meta">' + esc(String(r.detail || '-').slice(0, 80)) + '</span>'; } }
    ],
    atas: function () { return tabPengaturan('log'); }
  });

  /* ============== DOKUMEN ============== */
  function tabDokumen(aktif) { return Kom.tabs(aktif, [['doc-buat', 'Buat Dokumen'], ['doc-arsip', 'Arsip Dokumen']]); }

  Halaman['doc-arsip'] = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      return Q('doc.arsip.list', {}).then(function (res) {
        if (ctx.basi()) return;
        var rows = (res && res.baris) || [];
        var h = Kom.kepala('Dokumen Lembaga', 'Terbitkan dan arsipkan dokumen resmi: laporan triwulan, absensi santri/guru, dan surat keluar.', '',
          '<button type="button" class="btn btn-hijau" id="btn-buat-doc">+ Buat Dokumen</button>');
        h += tabDokumen('doc-arsip');
        h += '<div class="kartu"><h3>Arsip Dokumen Terbit</h3><div class="table-wrap"><table class="tabel"><thead><tr><th>Nomor</th><th>Judul</th><th>Dibuat</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="5" class="kosong"><div class="kosong-ikon">▣</div><strong>Belum ada dokumen</strong><p>Terbitkan dokumen pertama dari tab «Buat Dokumen».</p></td></tr>';
        rows.forEach(function (r, i) {
          h += '<tr><td><strong>' + esc(r.nomor || '-') + '</strong></td><td>' + esc(r.judul || '-') + '</td><td>' + esc(r.dibuat || '-') + '</td><td>' + Kom.badge('Terbit', 'hijau') + '</td>' +
            '<td class="kolom-aksi"><button type="button" class="btn btn-kecil btn-hijau" data-cetak="' + i + '">Cetak</button> <button type="button" class="btn btn-kecil btn-ghost" data-lihat="' + i + '">Detail</button></td></tr>';
        });
        h += '</tbody></table></div><p class="meta">Total ' + ((res && res.total) || rows.length) + ' dokumen</p></div>';
        ctx.el.innerHTML = h;
        ctx.on('#btn-buat-doc', 'click', function () { location.hash = '#/doc-buat'; });
        ctx.on('[data-cetak]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-cetak'))];
          if (!r || !r.id_dokumen) return;
          location.hash = '#/doc-cetak?id=' + encodeURIComponent(r.id_dokumen);
        });
        ctx.on('[data-lihat]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-lihat'))];
          Kom.modal({ judul: 'Detail Dokumen ' + (r.nomor || ''), labelOk: 'Tutup', isi:
            '<div class="detail-grid"><div><small>Nomor</small><strong>' + esc(r.nomor) + '</strong></div><div><small>Judul</small><strong>' + esc(r.judul) + '</strong></div>' +
            '<div><small>Template</small><strong>' + esc(r.id_template || '-') + '</strong></div><div><small>Dibuat</small><strong>' + esc(r.dibuat || '-') + '</strong></div></div>',
            onOk: function (f, mk) { mk.tutup(); } });
        });
      });
    }
  };

  Halaman['doc-buat'] = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      return Promise.all([Q('doc.template.list', {}), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        var tpl = r[0] || [], ref = r[1] || {};
        Kom.ref = ref;
        var h = Kom.kepala('Dokumen Lembaga', 'Pilih template dan isi judul dokumen untuk diterbitkan dengan nomor resmi & QR verifikasi.');
        h += tabDokumen('doc-buat');
        h += '<div class="kartu kartu-form"><form id="form-doc"><div class="form-grid">' +
          '<label class="bidang lebar"><span>Template</span><select name="id_template" required><option value="">— Pilih Template —</option>' + tpl.map(function (t) { return '<option value="' + esc(t.id_template) + '">' + esc(t.nama) + ' (' + esc(t.jenis || '') + ')</option>'; }).join('') + '</select></label>' +
          '<label class="bidang lebar"><span>Judul Dokumen</span><input name="judul" required placeholder="Mis. Laporan Triwulan Unit TPA Al-Falah — Triwulan IV 2026"/></label>' +
          '<label class="bidang"><span>Unit (opsional)</span><select name="id_unit"><option value="">— Semua / Lembaga —</option>' + Kom.opsiUnit(ref).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
          '<label class="bidang"><span>Periode (opsional)</span><input name="periode" placeholder="2026-T4 / 2026-12"/></label>' +
          '<label class="bidang"><span>Penandatangan (opsional)</span><input name="nama_ttd" placeholder="Mis. Ketua LPPTKA Kota Tarakan"/></label>' +
          '<label class="bidang"><span>Nama penandatangan (opsional)</span><input name="penandatangan" placeholder="Nama lengkap"/></label>' +
          '<label class="bidang lebar"><span>Isi surat (opsional — untuk Surat Keluar)</span><textarea name="isi" rows="4" placeholder="Tulis isi surat; pisahkan paragraf dengan baris kosong."></textarea></label>' +
          '</div><div class="modal-aksi"><button type="button" class="btn btn-ghost" id="btn-kembali-doc">← Arsip</button><button type="submit" class="btn btn-hijau">Terbitkan Dokumen</button></div></form></div>';
        ctx.el.innerHTML = h;
        ctx.on('#btn-kembali-doc', 'click', function () { location.hash = '#/doc-arsip'; });
        ctx.on('#form-doc', 'submit', function (e, f) {
          e.preventDefault();
          var fd = new FormData(f);
          T('doc.terbit', { id_template: fd.get('id_template'), judul: fd.get('judul'), data: { id_unit: fd.get('id_unit') || '', periode: fd.get('periode') || '', isi: fd.get('isi') || '', nama_ttd: fd.get('nama_ttd') || '', penandatangan: fd.get('penandatangan') || '' } }, { lengkap: true }).then(function (res) {
            var nomor = (res.data && res.data.nomor) || '';
            var idDok = (res.data && res.data.id_dokumen) || '';
            var bisaCetak = !!idDok;
            Kom.modal({
              judul: 'Dokumen Diterbitkan', labelOk: bisaCetak ? 'Buka & Cetak' : 'Lihat Arsip',
              isi: '<div class="kartu-verif"><h3>✓ Berhasil diterbitkan</h3><p>Nomor dokumen:</p><p><strong style="font-size:1.1rem">' + esc(nomor) + '</strong></p>' +
                '<p class="meta">Dokumen tercatat di arsip. Klik <strong>Buka &amp; Cetak</strong> untuk pratinjau surat dan simpan sebagai PDF.</p></div>',
              onOk: function (x, mk) {
                mk.tutup();
                Kom.segar();
                location.hash = bisaCetak ? ('#/doc-cetak?id=' + encodeURIComponent(idDok)) : '#/doc-arsip';
              }
            });
            Kom.segar();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      });
    }
  };


  /* ============== CETAK DOKUMEN ============== */
  function docTanggalPanjang(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) return String(s || '');
    var bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return parseInt(m[3], 10) + ' ' + bln[parseInt(m[2], 10) - 1] + ' ' + m[1];
  }
  function docParagraf(teks) {
    var t = String(teks || '').replace(/\r/g, '').trim();
    if (!t) return '';
    if (t.indexOf('<') >= 0) return t;
    return t.split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br/>') + '</p>'; }).join('');
  }
  function docGantiVariabel(teks, data, doc) {
    if (!teks) return '';
    var levelRomawi = ['', 'I', 'II', 'III'][Number(data.level_syahadah)] || String(data.level_syahadah || '');
    var unit = data.nomor_unit ? '[' + (data.nomor_unit || '') + '] ' + (data.nama_unit || '') : (data.nama_unit || '');
    return String(teks)
      .replace(/\{\{nama\}\}/g, data.nama || '-')
      .replace(/\{\{nomor_induk\}\}/g, data.nomor_induk || '—')
      .replace(/\{\{nama_unit\}\}/g, data.nama_unit || '—')
      .replace(/\{\{nomor_unit\}\}/g, data.nomor_unit || '')
      .replace(/\{\{unit_lengkap\}\}/g, unit || '—')
      .replace(/\{\{nama_kecamatan\}\}/g, data.nama_kecamatan || '—')
      .replace(/\{\{level_romawi\}\}/g, levelRomawi)
      .replace(/\{\{level_syahadah\}\}/g, levelRomawi)
      .replace(/\{\{nilai_akhir\}\}/g, data.nilai_akhir != null && data.nilai_akhir !== '' ? String(data.nilai_akhir) : '—')
      .replace(/\{\{predikat\}\}/g, data.predikat || '—')
      .replace(/\{\{kategori_gagal\}\}/g, data.kategori_gagal || '—')
      .replace(/\{\{nomor_surat\}\}/g, (doc && doc.nomor) || '');
  }

  function docParagrafNaskah(teks, data, doc) {
    return docParagraf(docGantiVariabel(teks, data, doc));
  }

  function docHtmlSurat(d) {
    d = d || {};
    var doc = d.dokumen || {};
    var data = d.data || {};
    var lem = d.lembaga || {};
    var tpl = (d.template && d.template.id_template) || doc.id_template || '';
    var naskah = (d.template && d.template.naskah) || {};
    var logo = (window.CONFIG && CONFIG.APP_LOGO_URL) || '';
    var verif = doc.token_qr || '';
    var kop = '<header class="doc-kop">' + (logo ? '<img class="doc-logo" src="' + esc(logo) + '" alt=""/>' : '') +
      '<div><h1 class="doc-lembaga">' + esc(lem.nama || 'LPPTKA-BKPRMI Kota Tarakan') + '</h1><p class="doc-tag">' + esc(lem.tagline || '') + '</p></div></header>';
    var qr = '<div class="doc-qr"><div class="doc-qr-box" data-doc-qr="' + esc(verif) + '"></div><p class="meta">Verifikasi: ' + esc(verif) + '</p></div>';
    var tanggal = docTanggalPanjang(doc.dibuat ? String(doc.dibuat).slice(0, 10) : '');
    var penutup = 'Tarakan, ' + esc(tanggal) + '<br/>' +
      (data.nama_ttd ? '<span>' + esc(data.nama_ttd) + '</span><br/>' : '') +
      '<strong>' + esc(data.penandatangan || lem.nama || '') + '</strong>';
    if (tpl === 'TPL-SH-REMEDIAL') {
      var judulRm = naskah.judul || 'Surat Pemanggilan Remedial Syahadah';
      var labelTujuan = naskah.label_tujuan || 'Kepada Yth.';
      var unitLine = data.nama_unit ? esc('[' + (data.nomor_unit || '') + '] ' + data.nama_unit) : '';
      var tabel = (naskah.tampil_tabel !== false && naskah.tampil_tabel !== 'Tidak') ?
        ('<table class="doc-tabel"><tr><th>Nilai akhir</th><th>Predikat</th><th>Kategori belum lulus</th></tr>' +
          '<tr><td>' + esc(String(data.nilai_akhir != null && data.nilai_akhir !== '' ? data.nilai_akhir : '—')) + '</td><td>' + esc(data.predikat || '—') + '</td><td>' + esc(data.kategori_gagal || '—') + '</td></tr></table>') : '';
      return '<article class="doc-lembar">' + kop +
        '<p class="doc-nomor">Nomor: <strong>' + esc(doc.nomor || '') + '</strong></p>' +
        '<h2 class="doc-judul">' + esc(judulRm) + '</h2>' +
        '<p>' + esc(labelTujuan) + '<br/><strong>' + esc(data.nama || '-') + '</strong><br/>Nomor Induk: ' + esc(data.nomor_induk || '—') + '<br/>' +
        unitLine + (unitLine ? ' • Kec. ' : 'Kec. ') + esc(data.nama_kecamatan || '—') + '</p>' +
        docParagrafNaskah(naskah.salam || 'Assalamu\'alaikum warahmatullahi wabarakatuh.', data, doc) +
        docParagrafNaskah(naskah.isi_utama || ('Berdasarkan hasil penilaian Syahadah Guru tingkat {{level_romawi}}, dinyatakan perlu mengikuti kegiatan remedial untuk materi/kategori yang belum mencapai nilai minimum.'), data, doc) +
        tabel +
        docParagrafNaskah(naskah.isi_penutup || 'Mohon hadir pada jadwal remedial yang akan diinformasikan oleh pengurus kecamatan/unit masing-masing. Demikian surat ini kami sampaikan, atas perhatian dan kerjasamanya kami ucapkan terima kasih.', data, doc) +
        '<p class="doc-penutup">' + penutup + '</p>' + qr + '</article>';
    }
    var isi = docParagraf(data.isi) || docParagraf(data.perihal) || '<p>' + esc(doc.judul || '') + '</p>';
    return '<article class="doc-lembar">' + kop +
      '<p class="doc-nomor">Nomor: <strong>' + esc(doc.nomor || '') + '</strong></p>' +
      '<h2 class="doc-judul">' + esc(doc.judul || 'Surat Keluar') + '</h2>' +
      (data.periode ? '<p class="doc-nomor">Periode: ' + esc(data.periode) + '</p>' : '') +
      '<div class="doc-isi">' + isi + '</div>' +
      '<p class="doc-penutup">' + penutup + '</p>' + qr + '</article>';
  }

  /** Editor naskah template surat (gas-doc-engine ringkas) */
  Halaman['doc-naskah'] = {
    muat: function (q) {
      var tpl = (q && q.tpl) || (q && q.id_template) || 'TPL-SH-REMEDIAL';
      return [['doc.template.baca', { id_template: tpl }]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      var tpl = (ctx.q && ctx.q.tpl) || (ctx.q && ctx.q.id_template) || 'TPL-SH-REMEDIAL';
      var me = Sesi.me() || {};
      var boleh = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      if (!boleh) {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Hanya pengurus kota / supervisi kecamatan yang boleh mengubah naskah template.</p></div>';
        return;
      }
      return Q('doc.template.baca', { id_template: tpl }, { paksa: true }).then(function (paket) {
        if (ctx.basi()) return;
        paket = paket || {};
        var n = paket.naskah || {};
        var meta = paket.meta || {};
        var kembali = tpl === 'TPL-SH-REMEDIAL' ? '#/sh-remedial' : '#/doc-arsip';
        var contohData = {
          nama: 'Ahmad Contoh, S.Pd.',
          nomor_induk: 'UST-2026-001',
          nama_unit: 'LPQ Al-Ikhlas',
          nomor_unit: '12',
          nama_kecamatan: 'Tarakan Barat',
          level_syahadah: 1,
          nilai_akhir: 68,
          predikat: 'Remedial',
          kategori_gagal: 'Tajwid, Qiroah'
        };
        var contohDoc = { nomor: 'DOC/202612/ABCD', dibuat: new Date().toISOString().slice(0, 10) };
        function pratinjau() {
          var zona = ctx.el.querySelector('#doc-naskah-preview');
          if (!zona) return;
          var nLokal = {
            judul: (ctx.el.querySelector('[name="judul"]') || {}).value || n.judul,
            label_tujuan: (ctx.el.querySelector('[name="label_tujuan"]') || {}).value,
            salam: (ctx.el.querySelector('[name="salam"]') || {}).value,
            isi_utama: (ctx.el.querySelector('[name="isi_utama"]') || {}).value,
            isi_penutup: (ctx.el.querySelector('[name="isi_penutup"]') || {}).value,
            tampil_tabel: !(ctx.el.querySelector('#doc-naskah-no-tabel') && ctx.el.querySelector('#doc-naskah-no-tabel').checked)
          };
          zona.innerHTML = docHtmlSurat({
            dokumen: contohDoc,
            data: contohData,
            lembaga: { nama: (window.CONFIG && CONFIG.APP_NAMA) || 'LPPTKA-BKPRMI Kota Tarakan', tagline: 'Pratinjau naskah' },
            template: { id_template: tpl, naskah: nLokal }
          });
          zona.querySelectorAll('[data-doc-qr]').forEach(function (el) { docMuatQr(el, el.getAttribute('data-doc-qr')); });
        }
        var hint = '<p class="meta">Variabel: {{nama}}, {{nomor_induk}}, {{unit_lengkap}}, {{nama_kecamatan}}, {{level_romawi}}, {{nilai_akhir}}, {{predikat}}, {{kategori_gagal}}. Paragraf baru = baris kosong.</p>';
        var form = '<div class="grid-dua" style="gap:16px;align-items:start">' +
          '<div class="kartu"><h3>Naskah · ' + esc(meta.nama || tpl) + '</h3>' + hint +
          '<label>Judul surat<input name="judul" class="input-penuh" value="' + esc(n.judul || '') + '"/></label>' +
          '<label>Label penerima<input name="label_tujuan" class="input-penuh" value="' + esc(n.label_tujuan || 'Kepada Yth.') + '"/></label>' +
          '<label>Salam pembuka<textarea name="salam" rows="2" class="input-penuh">' + esc(n.salam || '') + '</textarea></label>' +
          '<label>Isi utama<textarea name="isi_utama" rows="4" class="input-penuh">' + esc(n.isi_utama || '') + '</textarea></label>' +
          '<label>Isi penutup<textarea name="isi_penutup" rows="4" class="input-penuh">' + esc(n.isi_penutup || '') + '</textarea></label>' +
          '<label class="baris-check"><input type="checkbox" id="doc-naskah-no-tabel"' + (n.tampil_tabel === false || n.tampil_tabel === 'Tidak' ? ' checked' : '') + '/> Sembunyikan tabel nilai</label>' +
          '<div class="toolbar" style="margin-top:12px"><button type="button" class="btn btn-hijau" id="doc-naskah-simpan">Simpan naskah</button>' +
          '<button type="button" class="btn btn-ghost" id="doc-naskah-pratinjau">Perbarui pratinjau</button>' +
          '<button type="button" class="btn btn-ghost" id="doc-naskah-kembali">← Kembali</button></div></div>' +
          '<div class="kartu"><h3>Pratinjau (data contoh)</h3><div id="doc-naskah-preview" class="doc-zona"></div></div></div>';
        ctx.el.innerHTML = Kom.kepala('Atur Naskah Template', 'Susun kata-kata surat sebelum diterbitkan ke arsip dokumen.', '') + form;
        pratinjau();
        ctx.on('#doc-naskah-pratinjau', 'click', pratinjau);
        ctx.on('textarea,input', 'input', debounce(pratinjau, 400));
        ctx.on('#doc-naskah-kembali', 'click', function () { location.hash = kembali; });
        ctx.on('#doc-naskah-simpan', 'click', function (e, btn) {
          btn.disabled = true;
          var tampil = !(ctx.el.querySelector('#doc-naskah-no-tabel') && ctx.el.querySelector('#doc-naskah-no-tabel').checked);
          T('doc.template.simpan', {
            id_template: tpl,
            naskah: {
              judul: (ctx.el.querySelector('[name="judul"]') || {}).value,
              label_tujuan: (ctx.el.querySelector('[name="label_tujuan"]') || {}).value,
              salam: (ctx.el.querySelector('[name="salam"]') || {}).value,
              isi_utama: (ctx.el.querySelector('[name="isi_utama"]') || {}).value,
              isi_penutup: (ctx.el.querySelector('[name="isi_penutup"]') || {}).value,
              tampil_tabel: tampil
            }
          }, { lengkap: true }).then(function () {
            Kom.toast('Naskah template disimpan.', 'sukses');
            Kom.segar();
            btn.disabled = false;
          }).catch(function (er) {
            btn.disabled = false;
            Kom.toast(Kom.errMsg(er), 'galat');
          });
        });
      }).catch(function (er) {
        if (!ctx.basi()) ctx.el.innerHTML = '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
      });
    }
  };

  function docMuatQr(el, teks) {
    if (!el || !teks) return;
    if (typeof pastikanQr !== 'function') { el.textContent = 'QR'; return; }
    pastikanQr().then(function (QR) {
      try {
        el.innerHTML = '';
        var qr = QR(0, 'M');
        qr.addData(String(teks));
        qr.make();
        el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
      } catch (e) { el.textContent = 'QR'; }
    }).catch(function () { el.textContent = 'QR'; });
  }

  Halaman['doc-cetak'] = {
    muat: function (q) {
      var id = (q && q.id) || '';
      if (!id) return [];
      return [['doc.detail', { id_dokumen: id }]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app', 'cetak-dokumen');
      document.body.classList.remove('halaman-masuk');
      var id = (ctx.q && ctx.q.id) || '';
      if (!id) {
        ctx.el.innerHTML = Kom.kepala('Cetak Dokumen', 'ID dokumen tidak ada.', '') + '<div class="kartu"><p class="galat">Buka dari Arsip Dokumen atau setelah menerbitkan surat.</p></div>';
        return;
      }
      Router._pembersih.push(function () { document.body.classList.remove('cetak-dokumen'); });
      return Q('doc.detail', { id_dokumen: id }, { paksa: true }).then(function (d) {
        if (ctx.basi()) return;
        var html = '<div class="doc-toolbar no-print"><button type="button" class="btn btn-hijau" id="doc-btn-cetak">Cetak / PDF</button>' +
          '<button type="button" class="btn btn-ghost" id="doc-btn-arsip">← Arsip</button></div>' +
          '<div id="doc-zona" class="doc-zona">' + docHtmlSurat(d) + '</div>';
        ctx.el.innerHTML = Kom.kepala('Cetak Dokumen', 'Pratinjau dokumen resmi — simpan sebagai PDF lewat dialog cetak browser.', '') + html;
        ctx.el.querySelectorAll('[data-doc-qr]').forEach(function (el) { docMuatQr(el, el.getAttribute('data-doc-qr')); });
        ctx.on('#doc-btn-cetak', 'click', function () { window.print(); });
        ctx.on('#doc-btn-arsip', 'click', function () { location.hash = '#/doc-arsip'; });
      }).catch(function (er) {
        if (!ctx.basi()) ctx.el.innerHTML = '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
      });
    }
  };
  /* ============== CRM: KONTAK & BROADCAST ============== */
  function tabCrm(aktif) { return Kom.tabs(aktif, [['kontak', 'Kontak'], ['broadcast', 'Broadcast']]); }

  Halaman.kontak = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      return Q('crm.kontak.list', { q: '', hal: 1, ukuran: 50 }).then(function (res) {
        if (ctx.basi()) return;
        var rows = (res && res.baris) || [];
        var boleh = ['super_admin', 'pengurus_kota'].indexOf(me.role) >= 0;
        var h = Kom.kepala('Notifikasi & CRM', 'Kelola kontak penerima notifikasi WhatsApp/Email dan kirim broadcast.', boleh ? '<button type="button" class="btn btn-hijau" id="btn-kontak">+ Tambah Kontak</button>' : '');
        h += tabCrm('kontak');
        h += '<div class="kartu"><h3>Daftar Kontak CRM</h3><div class="table-wrap"><table class="tabel"><thead><tr><th>Nama</th><th>HP</th><th>Email</th><th>Peran</th><th>Opt-out WA</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="6" class="kosong"><div class="kosong-ikon">◐</div><strong>Belum ada kontak</strong><p>Tambahkan kontak untuk broadcast WhatsApp.</p></td></tr>';
        rows.forEach(function (r, i) {
          h += '<tr><td><strong>' + esc(r.nama || '-') + '</strong></td><td>' + esc(r.telepon || '-') + '</td><td>' + esc(r.email || '-') + '</td><td>' + Kom.badge(r.peran || 'Umum', 'biru') + '</td><td>' + Kom.badge(r.opt_out_wa === 'Ya' ? 'Ya' : 'Tidak', r.opt_out_wa === 'Ya' ? 'merah' : 'hijau') + '</td>' +
            '<td class="kolom-aksi">' + (boleh ? '<button type="button" class="btn btn-kecil btn-ghost" data-edit-kontak="' + i + '">✎ Ubah</button>' : '') + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        var flds = [
          { name: 'nama', label: 'Nama', wajib: true },
          { name: 'telepon', label: 'Nomor WhatsApp/HP', wajib: true, placeholder: '08xx / 62xx' },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'peran', label: 'Peran', type: 'select', opsi: [{ v: 'Wali Santri', t: 'Wali Santri' }, { v: 'Kepala Unit', t: 'Kepala Unit' }, { v: 'Ustadz-ah', t: 'Ustadz-ah' }, { v: 'Pengurus', t: 'Pengurus' }, { v: 'Umum', t: 'Umum' }], def: 'Umum' },
          { name: 'opt_out_wa', label: 'Opt-out WA', type: 'select', opsi: [{ v: 'Tidak', t: 'Tidak' }, { v: 'Ya', t: 'Ya' }], def: 'Tidak' }
        ];
        ctx.on('#btn-kontak', 'click', function () { bukaKontak({}, 'tambah'); });
        ctx.on('[data-edit-kontak]', 'click', function (e, t) { bukaKontak(rows[Number(t.getAttribute('data-edit-kontak'))], 'ubah'); });
        function bukaKontak(row, mode) {
          Kom.modal({ judul: (mode === 'ubah' ? 'Ubah ' : 'Tambah ') + 'Kontak', isi: Kom.form(flds, row || {}), labelOk: 'Simpan Kontak', onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'crm.kontak.simpan', form: flds, idField: 'id_kontak', payloadSimpanLain: {}, pesanSimpan: 'Kontak tersimpan.' }, mode, row, mk, me, function () { Kom.segar(); Router.navigasi('kontak'); });
          } });
        }
      });
    }
  };

  Halaman.broadcast = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var h = Kom.kepala('Notifikasi & CRM', 'Kirim pesan WhatsApp/Email ke kontak terdaftar melalui antrean (non-blocking).');
      h += tabCrm('broadcast');
      h += '<div class="kartu kartu-form"><form id="form-bc"><div class="form-grid">' +
        '<label class="bidang"><span>Kanal</span><select name="kanal"><option value="WA">WhatsApp</option><option value="Email">Email</option></select></label>' +
        '<label class="bidang lebar"><span>Pesan Broadcast</span><textarea name="pesan" rows="5" required placeholder="Assalamu\'alaikum, informasi munaqosah tahap II akan dilaksanakan..."></textarea></label>' +
        '</div><div class="modal-aksi"><button type="submit" class="btn btn-hijau">Kirim ke Antrean</button></div></form></div>';
      ctx.el.innerHTML = h;
      ctx.on('#form-bc', 'submit', function (e, f) {
        e.preventDefault();
        var fd = new FormData(f);
        T('crm.broadcast', { pesan: fd.get('pesan'), kanal: fd.get('kanal') }, { lengkap: true }).then(function (r) {
          Kom.toast('Broadcast masuk antrean untuk ' + ((r.data && r.data.antrian) || 0) + ' kontak.');
          f.reset();
        }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
      });
    }
  };

  /* ============== DATABASE SUPABASE (Super Admin) ============== */
  Halaman.supabase = {
    muat: function () { return [['supabase.status', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      if (me.role !== 'super_admin') {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Halaman Database Supabase hanya untuk Super Admin.</p></div>';
        return;
      }
      return Q('supabase.status', {}, { paksa: true }).then(function (st) {
        if (ctx.basi()) return;
        st = st || {};
        var backendAktif = st.backend === 'supabase';
        var h = Kom.kepala('Database Supabase', 'Migrasi database Google Sheets ke Supabase (PostgreSQL) — kapan pun bisa dikembalikan ke spreadsheet. Pengingat mingguan menjaga proyek free tier agar tidak di-pause.',
          '<button type="button" class="btn btn-ghost" id="sb-refresh">↻ Segarkan Status</button>');
        h += tabPengaturan('supabase');

        h += Kom.kartuKpi([
          { label: 'Backend Aktif', ikon: '⛁', nilai: backendAktif ? 'Supabase' : 'Sheets', catatan: 'Tersimpan: ' + esc(st.backend_disimpan || 'sheets') },
          { label: 'Kredensial Supabase', ikon: '⌘', nilai: st.supabase_siap ? 'Siap' : 'Belum', catatan: st.supabase_siap ? 'URL & service key terisi' : 'Isi di tab Kredensial' },
          { label: 'Terakhir CRUD', ikon: '⟳', nilai: st.last_crud ? Kom.tgl(st.last_crud) : '—', catatan: st.last_crud ? (st.hari_tanpa_crud + ' hari lalu') : 'Belum ada catatan' },
          { label: 'Aktivitas Terakhir', ikon: '◷', nilai: st.last_activity ? Kom.tgl(st.last_activity) : '—', catatan: 'Baca maupun tulis Supabase' }
        ]);

        h += '<div class="kartu"><h3>1 · Pilih Backend Database</h3>' +
          '<p class="sub">«Sheets» memakai spreadsheet lama apa adanya. «Supabase» memakai PostgreSQL lewat GAS; spreadsheet tetap utuh sebagai cadangan dan seluruh alur tulis tetap lewat server (service_role).</p>' +
          '<div class="toolbar">' +
          '<button type="button" class="btn ' + (backendAktif ? 'btn-ghost' : 'btn-hijau') + '" id="sb-ke-sheets"' + (backendAktif ? '' : ' disabled') + '>↩ Pakai Google Sheets</button>' +
          '<button type="button" class="btn ' + (backendAktif ? 'btn-hijau' : 'btn-ghost') + '" id="sb-ke-supa"' + (backendAktif || !st.supabase_siap ? ' disabled' : '') + '>⇄ Pakai Supabase</button>' +
          '</div>' +
          (!st.supabase_siap ? '<p class="meta">⚠️ Isi <strong>SUPABASE_URL</strong> dan <strong>SUPABASE_SERVICE_KEY</strong> di tab <a href="#/rahasia">Kredensial</a> sebelum memakai Supabase.</p>' : '') +
          '<p class="meta">Tidak ada data yang dihapus saat berpindah backend. Pastikan persetujuan kedua sisi sudah sama (jalankan migrasi yang sesuai).</p></div>';

        h += '<div class="kartu"><h3>2 · Migrasi Data</h3>' +
          '<p class="sub">Salin seluruh isi spreadsheet ke tabel Supabase (aman diulang — pakai UPSERT). Bila proses melebihi ±4 menit, lanjutkan dari tabel terakhir.</p>' +
          '<div class="toolbar">' +
          '<button type="button" class="btn btn-ghost" id="sb-ke-pindai">⌕ Pindai (dry-run)</button>' +
          '<button type="button" class="btn btn-hijau" id="sb-ke-migrasi"' + (st.supabase_siap ? '' : ' disabled') + '>▶ Migrasi Sheets → Supabase</button>' +
          '<button type="button" class="btn btn-ghost" id="sb-balik-pindai">⌕ Pindai balik</button>' +
          '<button type="button" class="btn btn-biru" id="sb-balik-migrasi"' + (st.supabase_siap ? '' : ' disabled') + '>◀ Salin Supabase → Sheets</button>' +
          '</div>' +
          '<p class="meta">«Salin Supabase → Sheets» menulis ulang data Supabase ke tab spreadsheet (baris yang belum ada ditambah, yang ada ditimpa). Jalankan sebelum kembali ke backend Sheets bila ada data baru di Supabase.</p>' +
          '<div id="sb-laporan"></div></div>';

        h += '<div class="kartu"><h3>3 · Pengingat Freeze Mingguan</h3>' +
          '<p class="sub">Supabase paket gratis bisa di-pause bila ±7 hari tanpa aktivitas. Sistem mengirim pengingat ke email dan/atau WhatsApp (Fonnte) agar Anda melakukan CRUD di aplikasi. Maksimal 1× per pekan, diperiksa oleh pemicu menit & pemicu mingguan GAS.</p>' +
          '<form id="sb-form-pengingat"><div class="form-grid">' +
          '<label class="bidang"><span>Pengingat Aktif</span><select name="freeze_aktif"><option value="on"' + (st.freeze_aktif ? ' selected' : '') + '>Aktif</option><option value="off"' + (st.freeze_aktif ? '' : ' selected') + '>Nonaktif</option></select></label>' +
          '<label class="bidang"><span>Ambang Hari Tanpa Aktivitas</span><select name="freeze_hari">' +
          [3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (Number(st.freeze_hari) === n ? ' selected' : '') + '>' + n + ' hari</option>'; }).join('') + '</select></label>' +
          '<label class="bidang lebar"><span>Email Tujuan (MailApp GAS)</span><input name="freeze_email" type="email" value="' + esc(st.freeze_email || '') + '" placeholder="nama@contoh.com"/></label>' +
          '<label class="bidang lebar"><span>Nomor WhatsApp Tujuan (Fonnte)</span><input name="freeze_wa" value="' + esc(st.freeze_wa || '') + '" placeholder="08xx / 62xx"/></label>' +
          '</div><div class="modal-aksi"><button type="submit" class="btn btn-hijau">💾 Simpan Pengaturan Pengingat</button>' +
          '<button type="button" class="btn btn-biru" id="sb-cek-pengingat">✉ Cek &amp; Kirim Pengingat Sekarang</button></div></form>' +
          '<div class="detail-grid" style="margin-top:12px">' +
          '<div><small>Minggu berjalan</small><strong>' + esc(st.pengingat_minggu_ini || '-') + '</strong></div>' +
          '<div><small>Pengingat terakhir dikirim</small><strong>' + esc(st.pengingat_minggu_terakhir || 'belum pernah') + '</strong></div>' +
          '<div><small>Kanal WhatsApp</small>' + Kom.badge(st.kanal_wa_siap ? 'Siap' : (st.fonnte_ada ? 'Token ada, toggle WA off' : 'Fonnte belum diatur'), st.kanal_wa_siap ? 'hijau' : 'amber') + '</div>' +
          '<div><small>Kanal Email</small>' + Kom.badge(st.kanal_email_siap ? 'Siap' : 'Nonaktif di Lembaga', st.kanal_email_siap ? 'hijau' : 'amber') + '</div>' +
          '</div><p class="meta">Teks WhatsApp memerlukan <strong>FONNTE_TOKEN</strong> di tab Kredensial dan toggle «Notifikasi WhatsApp» = Aktif di tab Lembaga. Email memakai persetujuan MailApp akun GAS.</p></div>';

        h += '<div class="kartu"><h3>Catatan Pemasangan (sekali saja)</h3>' +
          '<ol class="meta">' +
          '<li>Di Supabase Dashboard → <strong>SQL Editor</strong>, jalankan berkas <code>SETUP_SUPABASE.sql</code> dari paket aplikasi (membuat semua tabel, RLS, fungsi <code>gas_bulk_update</code>, <code>reserve_ids</code>, <code>sync_sequences</code>). </li>' +
          '<li>Isi <strong>SUPABASE_URL</strong> dan <strong>SUPABASE_SERVICE_KEY</strong> (service_role, jangan anon key) di tab <a href="#/rahasia">Kredensial</a>.</li>' +
          '<li>Klik «Pindai (dry-run)» lalu «Migrasi Sheets → Supabase». Setelah laporan hijau, klik «Pakai Supabase».</li>' +
          '<li>Di editor Apps Script, pastikan pemicu <strong>pemicuMenit</strong> (Time-driven, setiap 1 menit) terpasang agar antrean notifikasi & pengingat freeze berjalan.</li>' +
          '<li>Untuk kembali ke spreadsheet kapan pun: klik «Pakai Google Sheets» (atau «Salin Supabase → Sheets» dulu bila ada data baru).</li></ol></div>';

        ctx.el.innerHTML = h;

        function lapor(d, judul, aksi) {
          var z = ctx.el.querySelector('#sb-laporan');
          if (!z) return;
          var rows = (d && d.laporan) || [];
          var html = '<p class="meta"><strong>' + esc(judul) + '</strong>' + (d && d.selesai ? ' — selesai' : (d && d.lanjut_tabel ? ' — berhenti karena batas waktu, lanjutkan dari tabel <strong>' + esc(d.lanjut_tabel) + '</strong>' : '')) + '</p>';
          if (rows.length) {
            html += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Tabel</th><th>Baris</th><th>Hasil</th></tr></thead><tbody>' +
              rows.map(function (r) {
                var hasil = r.galat ? '<span class="galat">' + esc(r.galat) + '</span>' : (r.aksi === 'pindai' ? 'pindai' : (r.terkirim != null ? 'terkirim ' + r.terkirim : ('+' + (r.insert || 0) + ' / ~' + (r.update || 0))));
                return '<tr><td>' + esc(r.tabel) + '</td><td>' + Kom.angka(r.baris || 0) + '</td><td>' + hasil + '</td></tr>';
              }).join('') + '</tbody></table></div>';
          }
          if (d && d.lanjut_tabel) {
            html += '<div class="toolbar" style="margin-top:8px"><button type="button" class="btn btn-hijau" id="sb-lanjut" data-tabel="' + esc(d.lanjut_tabel) + '">▶ Lanjutkan dari ' + esc(d.lanjut_tabel) + '</button></div>';
          }
          z.innerHTML = html;
          var lanjut = z.querySelector('#sb-lanjut');
          if (lanjut) lanjut.addEventListener('click', function () { jalankanMigrasi(aksi, { lanjut_tabel: lanjut.getAttribute('data-tabel') }, 'Lanjutan'); lanjut.disabled = true; });
        }

        function jalankanMigrasi(aksi, payload, judul) {
          var z = ctx.el.querySelector('#sb-laporan');
          if (z) z.innerHTML = '<p class="meta">⏳ ' + esc(judul) + ' sedang berjalan — jangan tutup halaman…</p>';
          payload = payload || {};
          if (payload.batas_ms === undefined) payload.batas_ms = 38000;
          T(aksi, payload, { lengkap: true, batasMs: 55000 }).then(function (res) {
            var d = (res && res.data) || {};
            lapor(d, judul, aksi);
            Kom.segar();
          }).catch(function (er) {
            if (z) z.innerHTML = '<p class="galat">' + esc(Kom.errMsg(er)) + '</p>';
          });
        }

        ctx.on('#sb-refresh', 'click', function () { Kom.segar(); muatUlang(); });
        function muatUlang() { Router.segarkanDiam(); }

        ctx.on('#sb-ke-sheets', 'click', function (e, t) {
          if (!confirm('Pakai Google Sheets sebagai database aktif?\n\nSemua baca/tulis langsung ke spreadsheet. Data di Supabase tidak dihapus.')) return;
          t.disabled = true;
          T('supabase.backend', { backend: 'sheets' }, { lengkap: true }).then(function () {
            Kom.toast('Backend aktif: Google Sheets.'); Kom.segar(); muatUlang();
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('#sb-ke-supa', 'click', function (e, t) {
          if (!confirm('Pakai Supabase sebagai database aktif?\n\nPastikan migrasi Sheets → Supabase sudah selesai dan kedua sisi sama. Spreadsheet tetap utuh sebagai cadangan.')) return;
          t.disabled = true;
          T('supabase.backend', { backend: 'supabase' }, { lengkap: true }).then(function () {
            Kom.toast('Backend aktif: Supabase.'); Kom.segar(); muatUlang();
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });

        ctx.on('#sb-ke-pindai', 'click', function (e, t) { t.disabled = true; jalankanMigrasi('supabase.migrasi.ke', { dry_run: true }, 'Pindai Sheets → Supabase'); });
        ctx.on('#sb-ke-migrasi', 'click', function (e, t) {
          if (!confirm('Migrasi SEMUA tabel dari Google Sheets ke Supabase sekarang?\nData Supabase dengan kunci sama akan ditimpa (UPSERT); data lain tidak dihapus.')) return;
          t.disabled = true; jalankanMigrasi('supabase.migrasi.ke', {}, 'Migrasi Sheets → Supabase');
        });
        ctx.on('#sb-balik-pindai', 'click', function (e, t) { t.disabled = true; jalankanMigrasi('supabase.migrasi.balik', { dry_run: true }, 'Pindai Supabase → Sheets'); });
        ctx.on('#sb-balik-migrasi', 'click', function (e, t) {
          if (!confirm('Salin SEMUA data Supabase ke spreadsheet Google Sheets sekarang?\nBaris dengan kunci sama akan ditimpa.')) return;
          t.disabled = true; jalankanMigrasi('supabase.migrasi.balik', {}, 'Salin Supabase → Sheets');
        });

        ctx.on('#sb-form-pengingat', 'submit', function (e, f) {
          e.preventDefault();
          var fd = new FormData(f);
          T('supabase.pengingat', {
            freeze_aktif: fd.get('freeze_aktif') === 'on',
            freeze_hari: Number(fd.get('freeze_hari')) || 6,
            freeze_email: String(fd.get('freeze_email') || ''),
            freeze_wa: String(fd.get('freeze_wa') || '')
          }, { lengkap: true }).then(function () {
            Kom.toast('Pengaturan pengingat tersimpan.'); Kom.segar(); muatUlang();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('#sb-cek-pengingat', 'click', function (e, t) {
          t.disabled = true;
          T('supabase.freeze.cek', {}, { lengkap: true }).then(function (res) {
            t.disabled = false;
            var d = (res && res.data) || {};
            if (d.kirim) Kom.toast('Pengingat dikirim. Email: ' + ((d.email && (d.email.terkirim ? '✓' : (d.email.galat || '✕'))) || '-') + ' · WA: ' + ((d.wa && (d.wa.terkirim ? '✓' : (d.wa.galat || '✕'))) || '-') + '.');
            else if (d.lewati === 'tanpa_kontak') Kom.toast('Isi email / nomor WA dulu lalu simpan.', 'galat');
            else if (d.lewati === 'nonaktif') Kom.toast('Pengingat sedang nonaktif — aktifkan dulu.', 'galat');
            else if (d.lewati === 'belum_diatur') Kom.toast('Kredensial Supabase belum diatur.', 'galat');
            else Kom.toast('Tidak ada pengingat dikirim (status: ' + (d.lewati || '-') + ').');
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }).catch(function (er) {
        if (!ctx.basi()) ctx.el.innerHTML = '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
      });
    }
  };

  /* ============== KREDENSIAL (Super Admin) ============== */
  Halaman.rahasia = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      return Q('pengaturan.rahasia.info', {}, { paksa: true }).then(function (info) {
        if (ctx.basi()) return;
        var h = Kom.kepala('Pengaturan & Manajemen Akses', 'Kredensial rahasia disimpan di Script Properties — nilainya tidak pernah dikirim mentah ke browser.');
        h += tabPengaturan('rahasia');
        h += '<div class="kartu kartu-form"><h3>Kredensial Layanan</h3><form id="form-rah"><div class="form-grid">' +
          '<label class="bidang"><span>FONNTE_TOKEN (tersamar: ' + esc((info.fonnte && info.fonnte.tampil) || 'belum diatur') + ')</span><input name="FONNTE_TOKEN" type="password" placeholder="Kosongkan bila tidak diubah" autocomplete="off"/></label>' +
          '<label class="bidang"><span>GOOGLE_CLIENT_ID</span><input name="GOOGLE_CLIENT_ID" value="' + esc(info.google_client_id || '') + '"/></label>' +
          '<label class="bidang"><span>ANTHROPIC_API_KEY — Asisten AI (tersamar: ' + esc((info.anthropic && info.anthropic.tampil) || 'belum diatur') + ')</span><input name="ANTHROPIC_API_KEY" type="password" placeholder="Kosongkan bila tidak diubah" autocomplete="off"/></label>' +
          '<label class="bidang"><span>AI_MODEL (opsional)</span><input name="AI_MODEL" value="' + esc(info.ai_model || 'claude-sonnet-4-20250514') + '" placeholder="claude-sonnet-4-20250514"/></label>' +
          '<label class="bidang lebar"><span>SUPABASE_URL</span><input name="SUPABASE_URL" value="' + esc(info.supabase_url || '') + '" placeholder="https://xxxx.supabase.co"/></label>' +
          '<label class="bidang"><span>SUPABASE_SERVICE_KEY (tersamar: ' + esc((info.supabase_key && info.supabase_key.tampil) || 'belum diatur') + ')</span><input name="SUPABASE_SERVICE_KEY" type="password" placeholder="service_role — jangan anon key" autocomplete="off"/></label>' +
          '<label class="bidang"><span>SUPABASE_ACCESS_TOKEN (opsional, tersamar: ' + esc((info.supabase_token && info.supabase_token.tampil) || 'belum diatur') + ')</span><input name="SUPABASE_ACCESS_TOKEN" type="password" placeholder="Personal Access Token — untuk menjalankan SETUP_SUPABASE.sql otomatis" autocomplete="off"/></label>' +
          '</div><div class="modal-aksi"><button type="submit" class="btn btn-hijau">Simpan Kredensial</button></div></form>' +
          '<p class="meta">Gunakan nilai <code>__HAPUS__</code> untuk menghapus sebuah kredensial. Rahasia hanya disimpan di Script Properties.</p></div>';
        ctx.el.innerHTML = h;
        ctx.on('#form-rah', 'submit', function (e, f) {
          e.preventDefault();
          var fd = new FormData(f), data = {};
          ['FONNTE_TOKEN', 'GOOGLE_CLIENT_ID', 'ANTHROPIC_API_KEY', 'AI_MODEL', 'SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'SUPABASE_ACCESS_TOKEN'].forEach(function (k) {
            var v = fd.get(k);
            if (v !== null && v !== undefined && String(v) !== '') data[k] = v;
          });
          T('pengaturan.rahasia.simpan', { data: data }, { lengkap: true }).then(function () { Kom.toast('Kredensial tersimpan.'); Kom.segar(); }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      });
    }
  };
})();

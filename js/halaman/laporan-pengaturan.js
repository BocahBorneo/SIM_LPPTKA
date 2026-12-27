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
    if (role === 'super_admin') tab = [['pengguna', 'Pengguna & Role'], ['pendaftaran', 'Verifikasi Pendaftaran'], ['lembaga', 'Pengaturan Lembaga'], ['informasi-dashboard', 'Informasi Beranda'], ['pintasan', 'Akses Cepat Beranda'], ['supabase', 'Database Supabase'], ['log', 'Log Aktivitas'], ['rahasia', 'Kredensial (Super Admin)']];
    else if (role === 'pengurus_kota') tab = [['pengguna', 'Pengguna & Role'], ['pendaftaran', 'Verifikasi Pendaftaran'], ['lembaga', 'Pengaturan Lembaga'], ['informasi-dashboard', 'Informasi Beranda'], ['pintasan', 'Akses Cepat Beranda'], ['log', 'Log Aktivitas']];
    else tab = [['pendaftaran', 'Verifikasi Pendaftaran']];
    return Kom.tabsMenu(aktif, tab);
  }

  /** Rute shortcut `#/pengaturan` (tombol gear header & tautan asisten). */
  Halaman.pengaturan = {
    muat: function () { return []; },
    render: function (ctx) {
      var role = (Sesi.me() || {}).role || '';
      var target = (role === 'super_admin' || role === 'pengurus_kota') ? 'pengguna' : 'pendaftaran';
      location.hash = '#/' + target;
      ctx.el.innerHTML = '<div class="skeleton"></div>';
    }
  };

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
          var roleHtml = Kom.badge(u.label_role || u.role || '-', Kom.warnaRole(u.role));
          if (u.roles && u.roles.length > 1) {
            u.roles.filter(function (r) { return r !== u.role; }).forEach(function (r) {
              roleHtml += ' ' + Kom.badge(String(r).replace(/_/g, ' '), Kom.warnaRole(r));
            });
          }
          h += '<tr><td><strong>' + esc(u.nama || '-') + '</strong>' + (u.nama_asal && u.nama_asal !== u.nama ? '<br><small>' + esc(u.nama_asal) + '</small>' : '') + '</td><td>' + esc(u.email || '-') + '</td><td>' + roleHtml + '</td>' +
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
          T('pengaturan.pengguna.simpan', { mode: 'ubah', data: { id_pengguna: u.id_pengguna, nama: u.nama, email: u.email, role: u.role, role_tambahan: u.role_tambahan || '', id_unit: u.id_unit || '', id_kecamatan: u.id_kecamatan || '', id_santri: u.id_santri || '', id_sdm: u.id_sdm || '', sumber: u.sumber || 'langsung', status: baru } }, { lengkap: true }).then(function () {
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
          { name: 'role_tambahan', label: 'Peran tambahan (rangkap jabatan)', type: 'text', placeholder: 'munaqish,supervisi_kec (pisahkan koma)' },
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


  Halaman['informasi-dashboard'] = {
    muat: function () { return [['informasi.dashboard', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      return Q('informasi.dashboard', {}, { paksa: true }).then(function (info) {
        if (ctx.basi()) return;
        var widget = info.widget || [];
        var h = Kom.kepala('Informasi Beranda', 'Pilih widget yang ditampilkan ke semua pengguna di dashboard.', tabPengaturan('informasi-dashboard'));
        h += '<div class="kartu"><p class="meta">Centang item yang ingin ditampilkan di beranda eksekutif & portal.</p><form id="form-info-dash">';
        widget.forEach(function (w, i) {
          var on = w.aktif !== false && w.aktif !== 'Tidak';
          h += '<label class="bidang" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="w_' + i + '"' + (on ? ' checked' : '') + '/><span>' + esc(w.label || w.id) + '</span></label>';
        });
        h += '<div class="modal-aksi"><button type="submit" class="btn btn-hijau">Simpan</button></div></form></div>';
        ctx.el.innerHTML = h;
        ctx.on('#form-info-dash', 'submit', function (e, f) {
          e.preventDefault();
          var baru = widget.map(function (w, i) {
            var c = f.querySelector('[name="w_' + i + '"]');
            return { id: w.id, label: w.label, urutan: w.urutan || i + 1, aktif: c && c.checked };
          });
          T('informasi.dashboard.simpan', { data: { widget: baru } }, { lengkap: true }).then(function () {
            Kom.toast('Pengaturan informasi beranda disimpan.'); Kom.segar();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      });
    }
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
          '<label class="bidang"><span>Nama singkat (header HP)</span><input name="nama_singkat" value="' + esc(info.nama_singkat || '') + '" placeholder="LPPTKA Tarakan" maxlength="28"/><small class="sub">Kosongkan untuk logo saja di HP. Maks. 28 karakter.</small></label>' +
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
          ['nama_lembaga', 'nama_singkat', 'tagline', 'prefix_syahadah', 'tahun_ajaran_aktif', 'notif_wa_aktif', 'notif_email_aktif'].forEach(function (k) { data[k] = fd.get(k) || ''; });
          T('pengaturan.lembaga.simpan', { data: data }, { lengkap: true }).then(function () {
            Kom.toast('Pengaturan lembaga tersimpan.'); Kom.segar();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      });
    }
  };

  Halaman.pintasan = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      return Q('pengaturan.pintasan.info', {}, { paksa: true }).then(function (info) {
        if (ctx.basi()) return;
        var state = { role: (info.peran[0] && info.peran[0].id) || 'wali', draft: {}, cari: '' };
        info.peran.forEach(function (p) {
          var ids = [];
          if (info.simpan && info.simpan[p.id] && info.simpan[p.id].length) {
            info.simpan[p.id].forEach(function (x) { ids.push(x.id); });
          } else if (info.default && info.default[p.id]) {
            info.default[p.id].forEach(function (x) { ids.push(x.id); });
          }
          state.draft[p.id] = ids;
        });

        var IKON_MENU = {
          presensi: '\uD83D\uDCD6', santri: '\uD83D\uDC65', 'mq-daftar': '\uD83C\uDFC6', 'mq-jadwal': '\uD83D\uDCC5', 'mq-nilai': '\u270D\uFE0F',
          pendaftaran: '\u2705', 'verifikasi-dok': '\uD83D\uDCC4', iuran: '\uD83D\uDCB3', jurnal: '\uD83D\uDCDD', 'sh-daftar': '\uD83C\uDF93',
          'sh-sertifikat': '\uD83D\uDCDC', 'absensi-qr': '\uD83D\uDCF7', asisten: '\uD83E\uDD16', beranda: '\uD83C\uDFE0', dashboard: '\uD83C\uDFE0'
        };

        function katalogMap(role) {
          var m = {};
          (info.katalog[role] || []).forEach(function (k) { m[k.id] = k; });
          return m;
        }

        function metaTile(role, id) {
          var km = katalogMap(role);
          var extra = null;
          var pool = (info.simpan[role] || []).concat(info.default[role] || []);
          for (var i = 0; i < pool.length; i++) {
            if (pool[i].id === id) { extra = pool[i]; break; }
          }
          return {
            id: id,
            label: (km[id] && km[id].label) || (extra && extra.label) || id,
            deskripsi: (extra && extra.deskripsi) || '',
            grup: (km[id] && km[id].grup) || ''
          };
        }

        function ikonChar(id) { return IKON_MENU[id] || '\u2726'; }

        function gambarPeranAktif() {
          document.querySelectorAll('[data-pintasan-role]').forEach(function (btn) {
            var on = btn.getAttribute('data-pintasan-role') === state.role;
            btn.classList.toggle('aktif', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          var label = '';
          info.peran.forEach(function (p) { if (p.id === state.role) label = p.label; });
          var sub = document.getElementById('pintasan-role-judul');
          if (sub) sub.textContent = label;
        }

        function refreshRole(role) {
          gambarPeranAktif();
          gambarPreview(role);
          gambarUrut(role);
          gambarKatalog(role);
        }

        function gambarPreview(role) {
          var el = document.getElementById('pintasan-preview');
          var badge = document.getElementById('pintasan-hitung');
          if (!el) return;
          var ord = state.draft[role] || [];
          if (badge) badge.textContent = ord.length + ' / 8';
          if (!ord.length) {
            el.innerHTML = '<p class="pintasan-preview-kosong">Belum ada tile. Ketuk menu di bawah untuk menambah (maks. 8).</p>';
            return;
          }
          var html = '<div class="portal-pintasan-grid pintasan-preview-grid">';
          ord.forEach(function (id) {
            var t = metaTile(role, id);
            html += '<div class="portal-pintasan-tile pintasan-preview-tile" role="presentation">';
            html += '<span class="pt-ikon">' + ikonChar(id) + '</span><strong>' + esc(t.label) + '</strong>';
            if (t.deskripsi) html += '<span>' + esc(t.deskripsi) + '</span>';
            html += '</div>';
          });
          html += '</div>';
          el.innerHTML = html;
        }

        function gambarUrut(role) {
          var el = document.getElementById('pintasan-urut');
          if (!el) return;
          var ord = state.draft[role] || [];
          var html = '';
          if (!ord.length) {
            html = '<p class="pintasan-urut-kosong sub">Urutan muncul otomatis setelah Anda memilih menu.</p>';
          } else {
            html = '<ul class="pintasan-sort-list">';
            ord.forEach(function (id, i) {
              var t = metaTile(role, id);
              html += '<li class="pintasan-sort-item">';
              html += '<span class="pintasan-sort-nomor" aria-hidden="true">' + (i + 1) + '</span>';
              html += '<div class="pintasan-sort-teks"><strong>' + esc(t.label) + '</strong>';
              if (t.grup) html += '<span class="pintasan-sort-grup">' + esc(t.grup) + '</span>';
              html += '</div>';
              html += '<span class="pintasan-sort-aksi">';
              html += '<button type="button" class="pintasan-btn-urut" title="Naikkan" aria-label="Naikkan" data-up="' + i + '"' + (i === 0 ? ' disabled' : '') + '>\u25B2</button>';
              html += '<button type="button" class="pintasan-btn-urut" title="Turunkan" aria-label="Turunkan" data-down="' + i + '"' + (i >= ord.length - 1 ? ' disabled' : '') + '>\u25BC</button>';
              html += '<button type="button" class="pintasan-btn-hapus" title="Hapus dari akses cepat" aria-label="Hapus" data-hapus="' + esc(id) + '">\u2715</button>';
              html += '</span></li>';
            });
            html += '</ul>';
          }
          el.innerHTML = html;
          el.querySelectorAll('button[data-up]').forEach(function (btn) {
            btn.onclick = function () {
              var i = Number(btn.getAttribute('data-up'));
              var list = state.draft[role];
              if (i <= 0 || !list) return;
              var t = list[i - 1]; list[i - 1] = list[i]; list[i] = t;
              refreshRole(role);
            };
          });
          el.querySelectorAll('button[data-down]').forEach(function (btn) {
            btn.onclick = function () {
              var i = Number(btn.getAttribute('data-down'));
              var list = state.draft[role];
              if (!list || i >= list.length - 1) return;
              var t = list[i + 1]; list[i + 1] = list[i]; list[i] = t;
              refreshRole(role);
            };
          });
          el.querySelectorAll('button[data-hapus]').forEach(function (btn) {
            btn.onclick = function () {
              var id = btn.getAttribute('data-hapus');
              state.draft[role] = (state.draft[role] || []).filter(function (x) { return x !== id; });
              refreshRole(role);
            };
          });
        }

        function gambarKatalog(role) {
          var el = document.getElementById('pintasan-katalog');
          if (!el) return;
          var ord = state.draft[role] || [];
          var kat = info.katalog[role] || [];
          var q = String(state.cari || '').toLowerCase();
          var html = '<div class="pintasan-katalog-head">';
          html += '<div><h4 class="pintasan-kat-judul">Pilih menu</h4>';
          html += '<p class="sub pintasan-kat-sub">Hanya menu yang diizinkan RBAC untuk peran ini. Ketuk untuk tambah/hapus.</p></div>';
          html += '<label class="pintasan-cari"><span class="sr-only">Cari menu</span>';
          html += '<input type="search" id="pintasan-cari" placeholder="Cari menu\u2026" value="' + esc(state.cari) + '" autocomplete="off"/></label></div>';
          html += '<div class="pintasan-menu-grid">';
          var kosong = true;
          kat.forEach(function (m) {
            var teks = (m.label + ' ' + (m.grup || '') + ' ' + m.id).toLowerCase();
            if (q && teks.indexOf(q) < 0) return;
            kosong = false;
            var on = ord.indexOf(m.id) >= 0;
            html += '<button type="button" class="pintasan-menu-card' + (on ? ' aktif' : '') + '" data-pick="' + esc(m.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">';
            html += '<span class="pintasan-menu-ikon">' + ikonChar(m.id) + '</span>';
            html += '<span class="pintasan-menu-label">' + esc(m.label) + '</span>';
            if (m.grup) html += '<span class="pintasan-menu-grup">' + esc(m.grup) + '</span>';
            html += '<span class="pintasan-menu-tanda" aria-hidden="true">' + (on ? '\u2713' : '+') + '</span></button>';
          });
          if (kosong) html += '<p class="pintasan-menu-kosong sub">Tidak ada menu cocok dengan pencarian.</p>';
          html += '</div>';
          el.innerHTML = html;
          var inp = document.getElementById('pintasan-cari');
          if (inp) {
            inp.oninput = function () {
              state.cari = inp.value;
              gambarKatalog(role);
            };
          }
          el.querySelectorAll('button[data-pick]').forEach(function (btn) {
            btn.onclick = function () {
              var id = btn.getAttribute('data-pick');
              var list = state.draft[role] ? state.draft[role].slice() : [];
              var idx = list.indexOf(id);
              if (idx >= 0) list.splice(idx, 1);
              else {
                if (list.length >= 8) { Kom.toast('Maksimal 8 tile akses cepat.', 'galat'); return; }
                list.push(id);
              }
              state.draft[role] = list;
              refreshRole(role);
            };
          });
        }

        function gambar() {
          var role = state.role;
          var h = Kom.kepala('Pengaturan & Manajemen Akses', 'Atur tile Akses cepat di beranda HP/desktop untuk tiap peran.');
          h += tabPengaturan('pintasan');
          h += '<div class="kartu kartu-form pintasan-studio">';
          h += '<div class="pintasan-studio-intro"><p class="sub">Pilih peran, lalu susun tile seperti tampilan beranda pengguna.</p>';
          h += '<span class="pintasan-badge-hitung" id="pintasan-hitung">0 / 8</span></div>';
          h += '<div class="pintasan-role-scroll" role="tablist" aria-label="Peran pengguna">';
          info.peran.forEach(function (p) {
            h += '<button type="button" class="pintasan-role-pill' + (p.id === role ? ' aktif' : '') + '" role="tab" data-pintasan-role="' + esc(p.id) + '" aria-pressed="' + (p.id === role ? 'true' : 'false') + '">' + esc(p.label) + '</button>';
          });
          h += '</div>';
          h += '<div class="pintasan-layout">';
          h += '<section class="pintasan-panel pintasan-panel-pratinjau" aria-labelledby="pintasan-pratinjau-judul">';
          h += '<div class="pintasan-panel-head"><h3 id="pintasan-pratinjau-judul">Pratinjau beranda</h3>';
          h += '<span class="pintasan-role-tag" id="pintasan-role-judul"></span></div>';
          h += '<div class="pintasan-phone-bezel"><div id="pintasan-preview" class="pintasan-preview-inner"></div></div></section>';
          h += '<section class="pintasan-panel pintasan-panel-atur" aria-labelledby="pintasan-urut-judul">';
          h += '<div class="pintasan-panel-head"><h3 id="pintasan-urut-judul">Urutan tile</h3>';
          h += '<p class="sub pintasan-panel-sub">Geser posisi dengan panah atau hapus tile.</p></div>';
          h += '<div id="pintasan-urut"></div>';
          h += '<div id="pintasan-katalog" class="pintasan-katalog-wrap"></div></section>';
          h += '</div>';
          h += '<div class="modal-aksi pintasan-footer-aksi"><button type="button" class="btn btn-abu" id="pintasan-reset">\u21BB Kembalikan default</button>';
          h += '<button type="button" class="btn btn-hijau" id="pintasan-simpan">\uD83D\uDCBE Simpan semua peran</button></div></div>';
          ctx.el.innerHTML = h;
          info.peran.forEach(function (p) {
            if (p.id === role) {
              var tag = document.getElementById('pintasan-role-judul');
              if (tag) tag.textContent = p.label;
            }
          });
          document.querySelectorAll('[data-pintasan-role]').forEach(function (btn) {
            btn.onclick = function () {
              state.role = btn.getAttribute('data-pintasan-role');
              state.cari = '';
              refreshRole(state.role);
            };
          });
          refreshRole(role);
        }

        gambar();

        ctx.on('#pintasan-reset', 'click', function () {
          var role = state.role;
          state.draft[role] = (info.default[role] || []).map(function (x) { return x.id; });
          refreshRole(role);
          Kom.toast('Default peran dipulihkan (belum tersimpan).', 'info');
        });
        ctx.on('#pintasan-simpan', 'click', function () {
          var per = {};
          info.peran.forEach(function (p) {
            var ids = state.draft[p.id] || [];
            if (ids.length) per[p.id] = ids.map(function (id) { return { id: id }; });
          });
          T('pengaturan.pintasan.simpan', { data: { per_role: per } }, { lengkap: true }).then(function () {
            Kom.toast('Akses cepat tersimpan.');
            Kom.segar();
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

      /** Muat ulang daftar + perbarui badge header tanpa kosongkan layar (hindari race segarkanDiam). */
      function segarAntre() {
        return muat(true).then(function () {
          return Q('auth.boot', {}, { paksa: true, diam: true }).then(function (b) {
            if (b && window.Sesi) {
              Sesi.boot = b;
              if (window.Shell && Shell.gambar) Shell.gambar(b);
            }
          });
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
          var kandidat = r.kandidat_master || [];
          var barisMirip = '';
          if (kandidat.length) {
            barisMirip = '<div class="meta" style="color:#B45309;margin-top:4px"><strong>⚠ Nama mirip Master:</strong> ' +
              kandidat.slice(0, 3).map(function (k) {
                return esc(k.nama) + (k.nomor_induk ? ' (' + esc(k.nomor_induk) + ')' : '') + (k.alasan ? ' — ' + esc(k.alasan) : '');
              }).join('; ') + (kandidat.length > 3 ? '; …' : '') +
              '<br><button type="button" class="btn btn-kecil btn-ghost" data-detail="' + i + '">Cek sebelum setujui</button></div>';
          }
          h += '<tr data-row="' + i + '"><td>' + Kom.tgl(r.tanggal) + '</td><td><strong>' + esc(r.nama || '-') + '</strong><br/><span class="meta">' + esc(r.telepon || '') + '</span><br>' + diMaster + barisMirip + '</td>' +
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
          T('daftar.verifikasi', { id_daftar: r.id_daftar, setuju: true }, { lengkap: true }).then(function (res) {
            var d = (res && res.data) || {};
            if (d.email_terkirim === false && d.email_galat) Kom.toast('Diverifikasi tersimpan, tetapi email gagal: ' + d.email_galat, 'galat');
            else Kom.toast('Pendaftaran diverifikasi — menunggu penerimaan Super Admin.');
            segarAntre();
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });

        ctx.on('[data-tolak]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-tolak'))];
          Kom.modal({ judul: 'Tolak Pendaftaran', isi: '<p class="sub">Tolak pendaftaran <strong>' + esc(r.nama) + '</strong> (' + esc(r.email) + ')? Pendaftar akan menerima alasan penolakan.</p><label class="bidang lebar"><span>Alasan penolakan *</span><textarea name="alasan" rows="3" required placeholder="Jelaskan alasan…"></textarea></label>', labelOk: 'Tolak', onOk: function (form, mk) {
            var alasan = (new FormData(form)).get('alasan');
            if (!String(alasan || '').trim()) { Kom.toast('Alasan wajib diisi.', 'galat'); return; }
            T('daftar.verifikasi', { id_daftar: r.id_daftar, setuju: false, status: 'Ditolak', alasan: alasan }, { lengkap: true }).then(function (res) {
              mk.tutup();
              var d = (res && res.data) || {};
              if (d.email_terkirim === false) {
                Kom.toast('Ditolak di sistem, tetapi email pendaftar gagal: ' + (d.email_galat || 'cek Pengaturan → Lembaga → Notifikasi Email aktif & kuota MailApp GAS.'), 'galat');
              } else Kom.toast('Pendaftaran ditolak — pemberitahuan email terkirim.');
              segarAntre();
            }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
          } });
        });

        ctx.on('[data-terima]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-terima'))];
          var opsi = ROLE_OPTS.filter(function (o) { return o.v !== 'wali'; });
          var sel = '<label class="bidang lebar"><span>Role akun final</span><select name="role">' +
            opsi.map(function (o) { return '<option value="' + o.v + '"' + (o.v === r.role_usulan ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') + '</select></label>';
          var kandidat = r.kandidat_master || [];
          var pilMaster = '';
          if (kandidat.length && r.jabatan !== 'Wali Santri') {
            pilMaster = '<label class="bidang lebar"><span>Data di Master › Ustadz/ah</span><select name="pilih_master">' +
              (r.sudah_di_master ? '<option value="">Tautkan ke yang sudah tertaut' : '<option value="__baru">Buat data Ustadz/ah BARU</option>') +
              kandidat.map(function (k, ki) {
                return '<option value="' + esc(k.id_sdm) + '"' + (!r.sudah_di_master && ki === 0 ? ' selected' : '') + '>Tautkan ke: ' + esc(k.nama) + (k.nomor_induk ? ' (' + esc(k.nomor_induk) + ')' : '') + ' — ' + esc(k.alasan || 'nama mirip') + '</option>';
              }).join('') + '</select></label>' +
              '<p class="sub" style="color:#B45309"><strong>⚠ Nama pendaftar mirip data Master.</strong> Bila orangnya sama → tautkan (pilih salah satu di atas). Bila orangnya berbeda → pilih «Buat data Ustadz/ah BARU» agar tidak tertukar.</p>';
          }
          Kom.modal({ judul: 'Terima sebagai Pengguna', isi: '<p class="sub">Akun Google <strong>' + esc(r.email) + '</strong> akan diaktifkan dengan role yang dipilih.' +
            (r.sudah_di_master
              ? ' Email ini <strong>sudah ada di Master › Ustadz/ah</strong> (' + esc(r.nama_sdm_terkait || r.nama) + (r.nomor_induk_terkait ? ' · ' + esc(r.nomor_induk_terkait) : '') + ') dan akan ditautkan otomatis.'
              : (r.jabatan === 'Wali Santri'
                ? ' Pendaftar sebagai Wali Santri — akun dibuat tanpa data Ustadz/ah.'
                : (kandidat.length
                  ? ' Ada <strong>' + kandidat.length + ' nama mirip</strong> di Master › Ustadz/ah — <strong>pilih</strong> di bawah: tautkan atau buat baru.'
                  : ' Belum ada di Master › Ustadz/ah — data Ustadz/ah akan <strong>dibuat otomatis</strong> dengan nomor induk sesuai kecamatan.'))) + '</p>' + pilMaster + sel, labelOk: 'Terima & Aktifkan', onOk: function (form, mk) {
            var fd = new FormData(form);
            var rolePilih = fd.get('role');
            var pilihM = String(fd.get('pilih_master') || '');
            var payTerima = { id_daftar: r.id_daftar, role: rolePilih };
            if (pilihM === '__baru') payTerima.buat_baru = true;
            else if (pilihM) payTerima.id_sdm = pilihM;
            T('daftar.terima', payTerima, { lengkap: true }).then(function (res) {
              mk.tutup();
              var d = res.data || {};
              var infoMaster = d.id_sdm
                ? (d.nomor_induk ? ' · Master Ustadz/ah: ' + d.nomor_induk : ' · tertaut ke Master Ustadz/ah')
                : '';
              Kom.toast('Akun diterima — ' + (r.nama || 'pengguna') + ' kini berperan ' + (d.label_role || res.label_role || 'Pengguna') + infoMaster + '.');
              segarAntre();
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
  function tabDokumen(aktif) { return Kom.tabsMenu(aktif, [['doc-buat', 'Buat Dokumen'], ['doc-arsip', 'Arsip Dokumen']]); }

  Halaman['doc-arsip'] = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      function muat(paksa) {
        return Q('doc.arsip.list', {}, paksa ? { paksa: true } : undefined).then(function (res) {
          if (ctx.basi()) return;
          gambar(res);
        });
      }
      function gambar(res) {
        var rows = (res && res.baris) || [];
        var h = Kom.kepala('Dokumen Lembaga', 'Terbitkan dan arsipkan dokumen resmi: laporan triwulan, absensi santri/guru, dan surat keluar.', '',
          '<button type="button" class="btn btn-hijau" id="btn-buat-doc">+ Buat Dokumen</button>');
        h += tabDokumen('doc-arsip');
        h += '<div class="kartu"><h3>Arsip Dokumen Terbit</h3><div class="table-wrap"><table class="tabel"><thead><tr><th>Nomor</th><th>Judul</th><th>Dibuat</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="5" class="kosong"><div class="kosong-ikon">▣</div><strong>Belum ada dokumen</strong><p>Terbitkan dokumen pertama dari tab «Buat Dokumen».</p></td></tr>';
        var me = (window.Sesi && Sesi.me && Sesi.me()) || {};
        var bolehBatal = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;
        var bolehHapus = ['super_admin', 'pengurus_kota'].indexOf(me.role) >= 0;
        rows.forEach(function (r, i) {
          var st = String(r.status || 'Terbit');
          var badgeSt = st === 'Dibatalkan' ? Kom.badge('Dibatalkan', 'merah') : Kom.badge('Terbit', 'hijau');
          var aksi = '<button type="button" class="btn btn-kecil btn-hijau" data-cetak="' + i + '">Cetak</button> <button type="button" class="btn btn-kecil btn-ghost" data-lihat="' + i + '">Detail</button>';
          if (bolehBatal && st !== 'Dibatalkan') aksi += ' <button type="button" class="btn btn-kecil btn-ghost" data-batal="' + i + '">Batalkan</button>';
          if (bolehHapus) aksi += ' <button type="button" class="btn btn-kecil btn-merah" data-hapus="' + i + '">Hapus</button>';
          h += '<tr><td><strong>' + esc(r.nomor || '-') + '</strong></td><td>' + esc(r.judul || '-') + '</td><td>' + esc(r.dibuat || '-') + '</td><td>' + badgeSt + '</td>' +
            '<td class="kolom-aksi">' + aksi + '</td></tr>';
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
          var stD = String(r.status || 'Terbit');
          Kom.modal({ judul: 'Detail Dokumen ' + (r.nomor || ''), labelOk: 'Tutup', isi:
            '<div class="detail-grid"><div><small>Nomor</small><strong>' + esc(r.nomor) + '</strong></div><div><small>Judul</small><strong>' + esc(r.judul) + '</strong></div>' +
            '<div><small>Template</small><strong>' + esc(r.id_template || '-') + '</strong></div><div><small>Status</small><strong>' + esc(stD) + '</strong></div>' +
            '<div><small>Dibuat</small><strong>' + esc(r.dibuat || '-') + '</strong></div>' +
            (stD === 'Dibatalkan' ? '<div><small>Dibatalkan</small><strong>' + esc(r.tanggal_batal || '-') + ' — ' + esc(r.dibatalkan_oleh || '') + '</strong></div><div class="lebar"><small>Alasan</small><strong>' + esc(r.alasan_batal || '—') + '</strong></div>' : '') +
            '</div>',
            onOk: function (f, mk) { mk.tutup(); } });
        });
        ctx.on('[data-batal]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-batal'))];
          if (!r || !r.id_dokumen) return;
          Kom.modal({ judul: 'Batalkan dokumen?', labelOk: 'Ya, batalkan', labelBatal: 'Tutup', isi:
            '<p>Batalkan <strong>' + esc(r.nomor) + '</strong>? Dokumen tidak dihapus; status menjadi <em>Dibatalkan</em> dan verifikasi QR akan ditolak.</p>' +
            '<label class="bidang lebar"><span>Alasan (opsional)</span><input name="alasan" class="input-penuh" placeholder="Mis. kesalahan data, diganti surat baru"/></label>',
            onOk: function (f, mk) {
              var alasan = (f.querySelector('[name="alasan"]') || {}).value || '';
              T('doc.batal', { id_dokumen: r.id_dokumen, alasan: alasan }, { lengkap: true }).then(function () {
                Kom.toast('Dokumen dibatalkan.', 'sukses'); mk.tutup(); muat(true);
              }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
            } });
        });
        ctx.on('[data-hapus]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-hapus'))];
          if (!r || !r.id_dokumen) return;
          if (!confirm('Hapus permanen arsip ' + (r.nomor || r.id_dokumen) + '? Tindakan ini tidak dapat dibatalkan.')) return;
          T('doc.hapus', { id_dokumen: r.id_dokumen }, { lengkap: true }).then(function () {
            Kom.toast('Dokumen dihapus dari arsip.', 'sukses'); muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }
      return muat(false);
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
          '<label class="bidang lebar"><span>Template</span><select name="id_template" required id="doc-pilih-tpl"><option value="">— Pilih Template —</option>' + tpl.map(function (t) { return '<option value="' + esc(t.id_template) + '">' + esc(t.nama) + ' (' + esc(t.jenis || '') + ')</option>'; }).join('') + '</select></label>' +
          '<div class="bidang lebar"><button type="button" class="btn btn-kecil btn-ghost" id="btn-atur-tpl">⚙ Atur kop, penandatangan, nomor &amp; naskah template ini</button> <span class="meta">Pratinjau dulu sebelum terbit.</span></div>' +
          '<label class="bidang lebar"><span>Judul Dokumen</span><input name="judul" required placeholder="Mis. Laporan Triwulan Unit TPA Al-Falah — Triwulan IV 2026"/></label>' +
          '<label class="bidang"><span>Unit (opsional)</span><select name="id_unit"><option value="">— Semua / Lembaga —</option>' + Kom.opsiUnit(ref).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
          '<label class="bidang"><span>Periode (opsional)</span><input name="periode" placeholder="2026-T4 / 2026-12"/></label>' +
          '<label class="bidang"><span>Penandatangan (opsional)</span><input name="nama_ttd" placeholder="Mis. Ketua LPPTKA Kota Tarakan"/></label>' +
          '<label class="bidang"><span>Nama penandatangan (opsional)</span><input name="penandatangan" placeholder="Nama lengkap"/></label>' +
          '<label class="bidang lebar"><span>Isi surat (opsional — untuk Surat Keluar)</span><textarea name="isi" rows="4" placeholder="Tulis isi surat; pisahkan paragraf dengan baris kosong."></textarea></label>' +
          '</div><div class="modal-aksi"><button type="button" class="btn btn-ghost" id="btn-kembali-doc">← Arsip</button>' +
          '<button type="button" class="btn btn-ghost" id="btn-pratinjau-doc">👁 Pratinjau sebelum terbit</button><button type="submit" class="btn btn-hijau">Terbitkan Dokumen</button></div></form>' +
          '<div id="doc-pratinjau-zona" class="doc-zona" hidden></div></div>';
        ctx.el.innerHTML = h;
        /* Pratinjau surat sebelum terbit: pakai naskah + pengaturan template terpilih (data isian form). */
        ctx.on('#btn-pratinjau-doc', 'click', function () {
          var sel = ctx.el.querySelector('#doc-pilih-tpl');
          var formEl = ctx.el.querySelector('#form-doc');
          if (!sel || !sel.value) { Kom.toast('Pilih template terlebih dahulu.', 'info'); if (sel) sel.focus(); return; }
          var fd = formEl ? new FormData(formEl) : new FormData();
          var judul = String(fd.get('judul') || '');
          if (!judul.trim()) { Kom.toast('Isi judul dokumen terlebih dahulu.', 'info'); return; }
          var zona = ctx.el.querySelector('#doc-pratinjau-zona');
          T('doc.template.baca', { id_template: sel.value }, { lengkap: true }).then(function (r) {
            var paket = (r && r.data) || r || {};
            var d = {
              dokumen: { nomor: '(nomor dibuat otomatis saat terbit)', judul: judul, dibuat: new Date().toISOString().slice(0, 10), token_qr: 'PRATINJAU-SEBELUM-TERBIT' },
              template: { id_template: sel.value, naskah: paket.naskah || {} },
              pengaturan: paket.pengaturan || {},
              data: { nama: 'Nama Peserta (contoh)', nomor_induk: 'NIU (contoh)', nama_unit: 'Nama Unit (contoh)', nomor_unit: '00', nama_kecamatan: 'Kecamatan (contoh)', level_syahadah: 1, nilai_akhir: '', predikat: '', kategori_gagal: '', periode: fd.get('periode') || '', isi: fd.get('isi') || '', nama_ttd: fd.get('nama_ttd') || '', penandatangan: fd.get('penandatangan') || '' },
              lembaga: { nama: (window.CONFIG && CONFIG.APP_NAMA) || 'LPPTKA-BKPRMI Kota Tarakan', tagline: 'Pratinjau sebelum terbit' }
            };
            zona.innerHTML = '<div class="kartu-verif" style="margin-bottom:12px"><strong>Pratinjau</strong> — belum diterbitkan. Nomor &amp; QR asli baru dibuat saat klik «Terbitkan Dokumen».</div>' + docHtmlSurat(d);
            zona.hidden = false;
            zona.scrollIntoView({ behavior: 'smooth', block: 'start' });
            zona.querySelectorAll('[data-doc-qr]').forEach(function (el) { docMuatQr(el, el.getAttribute('data-doc-qr')); });
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('#btn-kembali-doc', 'click', function () { location.hash = '#/doc-arsip'; });
        ctx.on('#btn-atur-tpl', 'click', function () {
          var sel = ctx.el.querySelector('#doc-pilih-tpl');
          var tplId = sel ? sel.value : '';
          if (!tplId) { Kom.toast('Pilih template dulu untuk mengatur kop, penandatangan, dan naskahnya.', 'info'); if (sel) sel.focus(); return; }
          location.hash = '#/doc-naskah?tpl=' + encodeURIComponent(tplId);
        });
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
    var levelRomawi = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'][Number(data.level_syahadah)] || String(data.level_syahadah || data.level || '');
    var unit = data.nomor_unit ? '[' + (data.nomor_unit || '') + '] ' + (data.nama_unit || '') : (data.nama_unit || '');
    return String(teks)
      .replace(/\{\{nama\}\}/g, data.nama || data.nama_lengkap || '-')
      .replace(/\{\{nama_lengkap\}\}/g, data.nama_lengkap || data.nama || '-')
      .replace(/\{\{nomor_induk\}\}/g, data.nomor_induk || '—')
      .replace(/\{\{nama_unit\}\}/g, data.nama_unit || '—')
      .replace(/\{\{nomor_unit\}\}/g, data.nomor_unit || '')
      .replace(/\{\{unit_lengkap\}\}/g, unit || '—')
      .replace(/\{\{nama_kecamatan\}\}/g, data.nama_kecamatan || '—')
      .replace(/\{\{level\}\}/g, data.level || data.level_diujikan || '—')
      .replace(/\{\{level_diujikan\}\}/g, data.level_diujikan || data.level || '—')
      .replace(/\{\{level_romawi\}\}/g, levelRomawi)
      .replace(/\{\{level_syahadah\}\}/g, levelRomawi)
      .replace(/\{\{nilai_akhir\}\}/g, data.nilai_akhir != null && data.nilai_akhir !== '' ? String(data.nilai_akhir) : '—')
      .replace(/\{\{predikat\}\}/g, data.predikat || '—')
      .replace(/\{\{kategori_gagal\}\}/g, data.kategori_gagal || '—')
      .replace(/\{\{judul_jenis\}\}/g, data.judul_jenis || 'SURAT KETERANGAN')
      .replace(/\{\{tempat_lahir\}\}/g, data.tempat_lahir || '—')
      .replace(/\{\{tanggal_lahir\}\}/g, data.tanggal_lahir || '—')
      .replace(/\{\{ttl\}\}/g, data.ttl || ((data.tempat_lahir || '') + (data.tanggal_lahir ? ', ' + data.tanggal_lahir : '')).replace(/^, /, '') || '—')
      .replace(/\{\{nama_orangtua\}\}/g, data.nama_orangtua || '—')
      .replace(/\{\{prestasi\}\}/g, data.prestasi || '—')
      .replace(/\{\{status_sktb\}\}/g, data.status_sktb || '—')
      .replace(/\{\{label_sementara\}\}/g, data.label_sementara || '')
      .replace(/\{\{nomor_sktb\}\}/g, data.nomor_sktb || '')
      .replace(/\{\{sisa_remedial\}\}/g, data.sisa_remedial || '')
      .replace(/\{\{nilai_tahap1\}\}/g, data.nilai_tahap1 || '—')
      .replace(/\{\{fashohah\}\}/g, data.fashohah != null && data.fashohah !== '' ? String(data.fashohah) : '—')
      .replace(/\{\{tajwid\}\}/g, data.tajwid != null && data.tajwid !== '' ? String(data.tajwid) : '—')
      .replace(/\{\{nama_ttd\}\}/g, data.nama_ttd || '—')
      .replace(/\{\{penandatangan\}\}/g, data.penandatangan || '')
      .replace(/\{\{periode\}\}/g, data.periode || '')
      .replace(/\{\{nomor_surat\}\}/g, (doc && doc.nomor) || data.nomor_surat || '');
  }

  function docParagrafNaskah(teks, data, doc) {
    return docParagraf(docGantiVariabel(teks, data, doc));
  }

  function docTanggalSurat(iso, format) {
    var s = String(iso || '');
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (!m) return s;
    if (format === 'pendek' || format === 'dd/mm/yyyy') return m[3] + '/' + m[2] + '/' + m[1];
    if (format === 'iso' || format === 'yyyy-mm-dd') return m[1] + '-' + m[2] + '-' + m[3];
    return docTanggalPanjang(s);
  }

  /** Ambil pengaturan surat (kop/penandatangan/verifikasi/nomor/tanggal) yang berlaku untuk dokumen ini. */
  function docPengaturanDari(d) {
    var p = (d && d.pengaturan) || (d && d.data && d.data.__pengaturan) || {};
    var k = p.kop || {}, t = p.penandatangan || {}, v = p.verifikasi || {}, n = p.nomor || {}, g = p.tanggal || {};
    return { kop: k, ttd: t, verif: v, nomor: n, tanggal: g };
  }

  function docHtmlSurat(d) {
    d = d || {};
    var doc = d.dokumen || {};
    var data = d.data || {};
    var lem = d.lembaga || {};
    var tpl = (d.template && d.template.id_template) || doc.id_template || '';
    var naskah = (d.template && d.template.naskah) || {};
    var peng = docPengaturanDari(d);
    var media = (d && d.media) || {};
    var logo = media.logo_lembaga_url || peng.kop.logo_url || (window.CONFIG && CONFIG.APP_LOGO_URL) || '';
    var latar = (tpl.indexOf('TPL-MQ-') === 0 && media.latar_url) ? media.latar_url : '';
    var verif = doc.token_qr || '';
    var verifTampil = peng.verif.tampil !== false && peng.verif.tampil !== 'Tidak';
    var kop = '<header class="doc-kop">' + (logo ? '<img class="doc-logo" src="' + esc(logo) + '" alt=""/>' : '') +
      '<div><h1 class="doc-lembaga">' + esc(peng.kop.nama || lem.nama || 'LPPTKA-BKPRMI Kota Tarakan') + '</h1>' +
      (peng.kop.alamat ? '<p class="doc-tag">' + esc(peng.kop.alamat) + '</p>' : (lem.tagline ? '<p class="doc-tag">' + esc(lem.tagline) + '</p>' : '')) +
      (peng.kop.kontak ? '<p class="doc-tag">' + esc(peng.kop.kontak) + '</p>' : '') + '</div></header>';
    var qr = verifTampil
      ? '<div class="doc-qr"><div class="doc-qr-box" data-doc-qr="' + esc(verif) + '"></div><p class="meta">' + esc(peng.verif.teks || 'Verifikasi keaslian dokumen ini melalui QR / tautan resmi.') +
        '<br/>' + esc(verif) + '</p></div>' : '';
    var tanggal = docTanggalSurat(data.tanggal_surat || (doc.dibuat ? String(doc.dibuat).slice(0, 10) : ''), peng.tanggal.format || 'panjang');
    var tempat = peng.ttd.label_tempat || 'Tarakan';
    var jabatan = data.nama_ttd ? '' : (peng.ttd.jabatan || '');
    var namaTtd = data.penandatangan || peng.ttd.nama || '';
    var nip = peng.ttd.nip ? ('NIP. ' + peng.ttd.nip) : '';
    var penutup = esc(tempat) + ', ' + esc(tanggal) +
      (jabatan ? '<br/><span>' + esc(jabatan) + '</span>' : '') +
      '<br/><br/><strong>' + esc(namaTtd || lem.nama || '') + '</strong>' +
      (nip ? '<br/><span>' + esc(nip) + '</span>' : '');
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
    if (tpl === 'TPL-MQ-SKTB' || tpl === 'TPL-MQ-REMEDIAL' || tpl === 'TPL-MQ-PEMBINAAN') {
      var judulMq = naskah.judul || (tpl === 'TPL-MQ-SKTB' ? 'Surat Keterangan Tamat Belajar' : (tpl === 'TPL-MQ-REMEDIAL' ? 'Surat Remedial Munaqosah' : 'Surat Keterangan Pembinaan'));
      var labelMq = naskah.label_tujuan || (tpl === 'TPL-MQ-SKTB' ? 'Yang bertanda tangan di bawah ini menerangkan bahwa:' : 'Kepada Yth. Kepala Unit');
      var isiMq = (naskah.isi_utama || '').trim();
      var isiBaku = tpl === 'TPL-MQ-SKTB'
        ? 'Santri Nomor {{nomor_induk}} atas nama {{nama_lengkap}}, lahir di {{tempat_lahir}} tanggal {{tanggal_lahir}}, anak dari {{nama_orangtua}}, telah menyelesaikan pendidikan di unit kami dengan prestasi {{prestasi}}.'
        : (tpl === 'TPL-MQ-REMEDIAL' ? 'Peserta {{nama}} ({{nomor_induk}}) dinyatakan lulus bersyarat dan perlu remedial pada materi: {{kategori_gagal}}.' : 'Peserta {{nama}} belum memenuhi nilai minimal tahap 1 (bacaan {{fashohah}}, tajwid {{tajwid}}). Perlu pembinaan lanjutan di unit.');
      var tblMq = '';
      if (naskah.tampil_tabel !== false && naskah.tampil_tabel !== 'Tidak') {
        if (tpl === 'TPL-MQ-SKTB') tblMq = '<table class="doc-tabel"><tr><th>Nomor Santri</th><th>Nama Lengkap</th><th>Tempat, Tanggal Lahir</th><th>Nama Orangtua</th></tr><tr><td>' + esc(data.nomor_induk || '—') + '</td><td>' + esc(data.nama_lengkap || data.nama || '—') + '</td><td>' + esc(data.ttl || ((data.tempat_lahir || '') + (data.tanggal_lahir ? ', ' + data.tanggal_lahir : '')).replace(/^, /, '') || '—') + '</td><td>' + esc(data.nama_orangtua || '—') + '</td></tr></table>';
        else tblMq = '<table class="doc-tabel"><tr><th>Nilai akhir</th><th>Predikat</th><th>Kategori belum lulus</th></tr><tr><td>' + esc(String(data.nilai_akhir != null && data.nilai_akhir !== '' ? data.nilai_akhir : '—')) + '</td><td>' + esc(data.predikat || '—') + '</td><td>' + esc(data.kategori_gagal || '—') + '</td></tr></table>';
      }
      var sementaraMq = tpl === 'TPL-MQ-SKTB' && data.label_sementara ? '<p class="doc-sementara">' + esc(data.label_sementara) + (data.sisa_remedial ? ' · Sisa remedial: ' + esc(data.sisa_remedial) : '') + '</p>' : '';
      var unitMq = data.nama_unit ? esc('[' + (data.nomor_unit || '') + '] ' + data.nama_unit) : '';
      return '<article class="doc-lembar' + (latar ? ' doc-berlatar' : '') + '"' + (latar ? ' style="background-image:url(\'' + esc(latar) + '\')"' : '') + '>' + kop +
        '<p class="doc-nomor">Nomor: <strong>' + esc(doc.nomor || '') + '</strong></p>' +
        '<h2 class="doc-judul">' + esc(judulMq) + '</h2>' + sementaraMq +
        '<p>' + esc(labelMq) + '<br/><strong>' + esc(data.nama_lengkap || data.nama || '-') + '</strong><br/>Nomor Induk: ' + esc(data.nomor_induk || '—') + '<br/>' +
        unitMq + (unitMq ? ' • Kec. ' : 'Kec. ') + esc(data.nama_kecamatan || '—') + '</p>' +
        docParagrafNaskah(naskah.salam !== undefined ? naskah.salam : 'Assalamu\'alaikum warahmatullahi wabarakatuh.', data, doc) +
        (isiMq ? docParagrafNaskah(isiMq, data, doc) : docParagrafNaskah(isiBaku, data, doc)) +
        tblMq +
        docParagrafNaskah(naskah.isi_penutup || 'Demikian surat ini kami sampaikan untuk digunakan sebagaimana mestinya.', data, doc) +
        (tpl === 'TPL-MQ-SKTB' && data.nama_ttd ? '<p class="doc-penutup">' + penutup + '<br/><span>' + esc(data.nama_ttd) + '</span></p>' : '<p class="doc-penutup">' + penutup + '</p>') + qr + '</article>';
    }
    var isi = docParagraf(data.isi) || docParagraf(data.perihal) || '<p>' + esc(doc.judul || '') + '</p>';
    return '<article class="doc-lembar">' + kop +
      '<p class="doc-nomor">Nomor: <strong>' + esc(doc.nomor || '') + '</strong></p>' +
      '<h2 class="doc-judul">' + esc(doc.judul || 'Surat Keluar') + '</h2>' +
      (data.periode ? '<p class="doc-nomor">Periode: ' + esc(data.periode) + '</p>' : '') +
      '<div class="doc-isi">' + isi + '</div>' +
      '<p class="doc-penutup">' + penutup + '</p>' + qr + '</article>';
  }

  /** Kompres gambar unggahan (logo/latar) sebelum dikirim ke server. */
  function mqKompresGambar(file, maxW, ok, gagal) {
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

  /** Editor template surat — gas-doc-engine ringkas: naskah + kop + penandatangan + verifikasi + nomor/tanggal. */
  Halaman['doc-naskah'] = {
    muat: function (q) {
      var tpl = (q && q.tpl) || (q && q.id_template) || 'TPL-SH-REMEDIAL';
      return [['doc.template.baca', { id_template: tpl }]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var tpl = (ctx.q && ctx.q.tpl) || (ctx.q && ctx.q.id_template) || 'TPL-SH-REMEDIAL';
      var me = Sesi.me() || {};
      var boleh = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      if (!boleh) {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Hanya pengurus kota / supervisi kecamatan yang boleh mengubah template surat.</p></div>';
        return;
      }
      return Q('doc.template.baca', { id_template: tpl }, { paksa: true }).then(function (paket) {
        if (ctx.basi()) return;
        paket = paket || {};
        var n = paket.naskah || {};
        var peng = paket.pengaturan || {};
        var kop0 = peng.kop || {}, ttd0 = peng.penandatangan || {}, ver0 = peng.verifikasi || {}, nom0 = peng.nomor || {}, tgl0 = peng.tanggal || {};
        var g0 = paket.sumber_google || { engine: 'docs', file_id: '', url: '' };
        var meta = paket.meta || {};
        var vars = paket.var_tersedia || ['nama', 'nomor_induk', 'unit_lengkap', 'nama_kecamatan', 'level_romawi', 'nilai_akhir', 'predikat', 'kategori_gagal'];
        var kembali = tpl === 'TPL-SH-REMEDIAL' ? '#/sh-remedial' : (tpl === 'TPL-MQ-SKTB' ? '#/mq-sertifikat' : (tpl.indexOf('TPL-MQ-') === 0 ? '#/mq-remedial' : '#/doc-arsip'));
        var contohData = {
          nama: 'Ahmad Contoh, S.Pd.', nomor_induk: 'UST-2026-001', nama_unit: 'LPQ Al-Ikhlas', nomor_unit: '12',
          nama_kecamatan: 'Tarakan Barat', level_syahadah: 1, nilai_akhir: 68, predikat: 'Remedial',
          kategori_gagal: 'Tajwid, Qiroah', isi: 'Contoh isi surat resmi. Paragraf baru dipisahkan baris kosong.',
          tanggal_surat: new Date().toISOString().slice(0, 10)
        };
        if (tpl === 'TPL-MQ-SKTB') {
          contohData = {
            nama: 'Sulthan Zhafran Dzikri Al Jamal', nama_lengkap: 'Sulthan Zhafran Dzikri Al Jamal', nomor_induk: '26.093',
            nama_unit: 'Unit 122 Baiturrahman', nomor_unit: '122', nama_kecamatan: 'Tarakan Barat',
            tempat_lahir: 'Tarakan', tanggal_lahir: '10 Februari 2015', ttl: 'Tarakan, 10 Februari 2015',
            nama_orangtua: 'Jamaluddin, S.T., M.H', level: 'C', prestasi: 'Cukup', status_sktb: 'Draf',
            label_sementara: '', nomor_sktb: 'A-0001/34.02.09.122/XI/2026', nilai_akhir: 86, predikat: 'Jayyid',
            sisa_remedial: '', nilai_tahap1: '88 / 85', judul_jenis: 'SURAT KETERANGAN TAMAT BELAJAR',
            tanggal_surat: new Date().toISOString().slice(0, 10)
          };
        } else if (tpl === 'TPL-MQ-REMEDIAL') {
          contohData.nama = 'Aisyah Contoh'; contohData.nama_lengkap = 'Aisyah Contoh';
          contohData.level = 'C'; contohData.kategori_gagal = 'hafalan, kelancaran'; contohData.nilai_akhir = 72; contohData.predikat = 'Maqbul';
        } else if (tpl === 'TPL-MQ-PEMBINAAN') {
          contohData.nama = 'Bilal Contoh'; contohData.nama_lengkap = 'Bilal Contoh';
          contohData.fashohah = 54; contohData.tajwid = 58;
        }
        var contohDoc = { nomor: 'DOC/2026/12/0001', dibuat: new Date().toISOString().slice(0, 10), judul: 'Contoh Judul Surat', token_qr: 'CONTOH-PRATINJAU-TOKEN' };

        function nilai(sel, dflt) { var el = ctx.el.querySelector(sel); return el ? (el.type === 'checkbox' ? el.checked : el.value) : (dflt === undefined ? '' : dflt); }
        function pengLokal() {
          return {
            kop: { logo_url: nilai('[name="kop_logo_url"]'), nama: nilai('[name="kop_nama"]'), alamat: nilai('[name="kop_alamat"]'), kontak: nilai('[name="kop_kontak"]') },
            penandatangan: { label_tempat: nilai('[name="ttd_tempat"]'), jabatan: nilai('[name="ttd_jabatan"]'), nama: nilai('[name="ttd_nama"]'), nip: nilai('[name="ttd_nip"]') },
            verifikasi: { tampil: !!nilai('#doc-ver-tampil', true), teks: nilai('[name="ver_teks"]') },
            nomor: { format: nilai('[name="nom_format"]'), prefix: nilai('[name="nom_prefix"]') },
            tanggal: { format: nilai('[name="tgl_format"]') }
          };
        }
        var med0 = paket.media || {};
        function mediaLokal() {
          if (tpl.indexOf('TPL-MQ-') !== 0) return {};
          return {
            logo_lembaga_url: nilai('[name="mq_media_logo"]', med0.logo_lembaga_url || ''),
            latar_url: nilai('[name="mq_media_latar"]', med0.latar_url || '')
          };
        }
        function naskahLokal() {
          return {
            judul: nilai('[name="judul"]', n.judul), label_tujuan: nilai('[name="label_tujuan"]'),
            salam: nilai('[name="salam"]'), isi_utama: nilai('[name="isi_utama"]'), isi_penutup: nilai('[name="isi_penutup"]'),
            tampil_tabel: !nilai('#doc-naskah-no-tabel', false)
          };
        }
        function sumberGoogleLokal() {
          return {
            engine: nilai('[name="g_engine"]', g0.engine || 'docs'),
            file_id: nilai('[name="g_file_id"]', g0.file_id || ''),
            url: nilai('[name="g_url"]', g0.url || '')
          };
        }
        function pratinjau() {
          var zona = ctx.el.querySelector('#doc-naskah-preview');
          if (!zona) return;
          var pL = pengLokal();
          zona.innerHTML = docHtmlSurat({
            dokumen: contohDoc, data: contohData,
            lembaga: { nama: (window.CONFIG && CONFIG.APP_NAMA) || 'LPPTKA-BKPRMI Kota Tarakan', tagline: 'Pratinjau naskah' },
            template: { id_template: tpl, naskah: naskahLokal() },
            pengaturan: pL,
            media: mediaLokal()
          });
          zona.querySelectorAll('[data-doc-qr]').forEach(function (el) { docMuatQr(el, el.getAttribute('data-doc-qr')); });
        }
        var chipsVar = vars.map(function (v) {
          return '<button type="button" class="btn btn-kecil btn-ghost" data-sisip="' + esc(v) + '" title="Sisipkan ke kolom yang sedang diketik">{{' + esc(v) + '}}</button>';
        }).join(' ');
        var form = '<div class="grid-dua">' +
          '<div class="kartu"><h3>Naskah · ' + esc(meta.nama || tpl) + '</h3>' +
          '<p class="meta">Variabel: ' + chipsVar + '</p>' +
          '<div class="doc-naskah-form">' +
          '<label>Judul surat<input name="judul" class="input-penuh" value="' + esc(n.judul || '') + '"/></label>' +
          '<label>Label penerima<input name="label_tujuan" class="input-penuh" value="' + esc(n.label_tujuan || 'Kepada Yth.') + '"/></label>' +
          '<label>Salam pembuka<textarea name="salam" rows="2" class="input-penuh">' + esc(n.salam || '') + '</textarea></label>' +
          '<label>Isi utama<textarea name="isi_utama" rows="4" class="input-penuh">' + esc(n.isi_utama || '') + '</textarea></label>' +
          '<label>Isi penutup<textarea name="isi_penutup" rows="4" class="input-penuh">' + esc(n.isi_penutup || '') + '</textarea></label>' +
          '<label class="baris-check"><input type="checkbox" id="doc-naskah-no-tabel"' + (n.tampil_tabel === false || n.tampil_tabel === 'Tidak' ? ' checked' : '') + '/> Sembunyikan tabel nilai</label>' +
          (tpl.indexOf('TPL-MQ-') === 0 ? (function () {
            var m0 = paket.media || {};
            return '<h3>Latar &amp; Logo (khusus Munaqosah)</h3>' +
              '<div class="mq-media-grid">' +
              '<label class="bidang lebar"><span>Logo lembaga (opsional)</span>' +
              '<input type="file" accept="image/png,image/jpeg,image/webp" class="mq-media-file" data-jenis="logo"/>' +
              '<input name="mq_media_logo" class="input-penuh" value="' + esc(m0.logo_lembaga_url || '') + '" placeholder="URL logo lembaga (kosongkan = logo aplikasi)"/>' +
              '<img class="mq-media-prev" src="' + esc(m0.logo_lembaga_url || '') + '" alt=""' + (m0.logo_lembaga_url ? '' : ' hidden') + ' style="max-height:60px;margin-top:6px"/></label>' +
              '<label class="bidang lebar"><span>Latar surat / SKTB (opsional)</span>' +
              '<input type="file" accept="image/png,image/jpeg,image/webp" class="mq-media-file" data-jenis="latar"/>' +
              '<input name="mq_media_latar" class="input-penuh" value="' + esc(m0.latar_url || '') + '" placeholder="URL gambar latar A4 (kosongkan = tanpa latar)"/>' +
              '<img class="mq-media-prev" src="' + esc(m0.latar_url || '') + '" alt=""' + (m0.latar_url ? '' : ' hidden') + ' style="max-height:90px;margin-top:6px;border:1px solid var(--border);border-radius:6px"/></label>' +
              '<p class="meta lebar">Unggah PNG/JPG (diunggah ke Drive lembaga). Latar menutupi seluruh lembar A4 — sisakan area kosong untuk teks. Kosongkan URL lalu klik <strong>Simpan</strong> untuk menghapus.</p>' +
              '</div>';
          })() : '') +
          '<h3>Template Google (opsional)</h3>' +
          '<p class="meta">Desain di Google Docs / Sheets / Slides dengan placeholder <code>{{nama}}</code>. Tempel tautan atau ID file (akun GAS punya akses baca). Hasil cetak tetap lewat pratinjau HTML aplikasi.</p>' +
          '<label>Jenis file<select name="g_engine" class="input-penuh">' +
          [['docs', 'Google Docs'], ['sheets', 'Google Sheets'], ['slides', 'Google Slides']].map(function (o) {
            return '<option value="' + o[0] + '"' + ((g0.engine || 'docs') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
          }).join('') + '</select></label>' +
          '<label>ID file Google<input name="g_file_id" class="input-penuh" value="' + esc(g0.file_id || '') + '" placeholder="1abc…"/></label>' +
          '<label>atau tautan lengkap<input name="g_url" class="input-penuh" value="' + esc(g0.url || '') + '" placeholder="https://docs.google.com/document/d/…/edit"/></label>' +
          '<div class="toolbar"><button type="button" class="btn btn-ghost btn-kecil" id="doc-naskah-pindai-g">↻ Pindai placeholder dari Google</button></div>' +
          '<div id="doc-g-hasil" class="meta"></div>' +
          '<h3>Kop Surat</h3>' +
          '<div class="form-grid">' +
          '<label class="bidang lebar">URL logo (opsional)<input name="kop_logo_url" value="' + esc(kop0.logo_url || '') + '" placeholder="https://…"/></label>' +
          '<label class="bidang lebar">Nama lembaga pada kop<input name="kop_nama" value="' + esc(kop0.nama || '') + '"/></label>' +
          '<label class="bidang lebar">Alamat<input name="kop_alamat" value="' + esc(kop0.alamat || '') + '"/></label>' +
          '<label class="bidang lebar">Kontak / telepon / email<input name="kop_kontak" value="' + esc(kop0.kontak || '') + '"/></label>' +
          '</div>' +
          '<h3>Penandatangan</h3>' +
          '<div class="form-grid">' +
          '<label class="bidang">Tempat (kota)<input name="ttd_tempat" value="' + esc(ttd0.label_tempat || 'Tarakan') + '"/></label>' +
          '<label class="bidang">Jabatan<input name="ttd_jabatan" value="' + esc(ttd0.jabatan || '') + '"/></label>' +
          '<label class="bidang">Nama penandatangan<input name="ttd_nama" value="' + esc(ttd0.nama || '') + '"/></label>' +
          '<label class="bidang">NIP (opsional)<input name="ttd_nip" value="' + esc(ttd0.nip || '') + '"/></label>' +
          '</div>' +
          '<h3>Verifikasi QR</h3>' +
          '<label class="baris-check"><input type="checkbox" id="doc-ver-tampil"' + (ver0.tampil === false || ver0.tampil === 'Tidak' ? '' : ' checked') + '/> Tampilkan QR verifikasi pada surat</label>' +
          '<label>Teks verifikasi<input name="ver_teks" class="input-penuh" value="' + esc(ver0.teks || 'Verifikasi keaslian dokumen ini melalui QR / tautan resmi.') + '"/></label>' +
          '<h3>Nomor &amp; Tanggal</h3>' +
          '<div class="form-grid">' +
          '<label class="bidang lebar">Format nomor<input name="nom_format" value="' + esc(nom0.format || 'DOC/{tahun}/{bulan}/{urut}') + '"/></label>' +
          '<p class="meta lebar" style="grid-column:1/-1">Pilihan: {prefix}, {tahun}, {bulan}, {romawi}, {urut}. Nomor selalu dibuat server saat terbit.</p>' +
          '<label class="bidang">Prefix<input name="nom_prefix" value="' + esc(nom0.prefix || 'DOC') + '"/></label>' +
          '<label class="bidang">Format tanggal<select name="tgl_format">' +
            [['panjang', '24 Desember 2026'], ['pendek', '24/12/2026'], ['iso', '2026-12-24']].map(function (o) { return '<option value="' + o[0] + '"' + ((tgl0.format || 'panjang') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
          '</select></label>' +
          '</div>' +
          '<div class="toolbar"><button type="button" class="btn btn-hijau" id="doc-naskah-simpan">Simpan template</button>' +
          '<button type="button" class="btn btn-ghost" id="doc-naskah-pratinjau">Perbarui pratinjau</button>' +
          '<button type="button" class="btn btn-ghost" id="doc-naskah-kembali">← Kembali</button></div></div></div>' +
          '<div class="kartu"><h3>Pratinjau sebelum terbit (data contoh)</h3><div id="doc-naskah-preview" class="doc-zona"></div></div></div>';
        ctx.el.innerHTML = Kom.kepala('Atur Template Surat', 'Naskah, kop, penandatangan, verifikasi QR, nomor, dan tanggal surat. Periksa pratinjau lalu simpan — perubahan berlaku untuk surat yang diterbitkan berikutnya.', '') + form;
        pratinjau();
        ctx.on('#doc-naskah-pratinjau', 'click', pratinjau);
        ctx.on('textarea,input,select', 'input', debounce(pratinjau, 400));
        ctx.on('[data-sisip]', 'click', function (e, t) {
          var el = document.activeElement;
          if (el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) {
            var ins = '{{' + t.getAttribute('data-sisip') + '}}';
            var a = el.selectionStart || 0, b = el.selectionEnd || 0;
            el.value = el.value.slice(0, a) + ins + el.value.slice(b);
            el.focus(); el.selectionStart = el.selectionEnd = a + ins.length;
            pratinjau();
          } else {
            Kom.toast('Klik dulu kolom naskah yang ingin diisi variabel.', 'info');
          }
        });
        ctx.on('#doc-naskah-kembali', 'click', function () { location.hash = kembali; });
        ctx.on('#doc-naskah-pindai-g', 'click', function (e, btn) {
          btn.disabled = true;
          var box = ctx.el.querySelector('#doc-g-hasil');
          if (box) box.textContent = 'Memindai…';
          T('doc.template.pindai_google', { id_template: tpl, sumber_google: sumberGoogleLokal() }, { lengkap: true, batasMs: 90000 }).then(function (res) {
            btn.disabled = false;
            var d = (res && res.data) || {};
            var ph = (d.placeholder || []).join(', ') || '(belum ada {{…}})';
            if (box) box.innerHTML = 'File <strong>' + esc(d.file_id || '-') + '</strong> · ' + (d.panjang_teks || 0) + ' karakter.<br/>Placeholder: ' + esc(ph);
            Kom.toast('Pindai Google selesai.', 'sukses');
          }).catch(function (er) {
            btn.disabled = false;
            if (box) box.textContent = '';
            Kom.toast(Kom.errMsg(er), 'galat');
          });
        });
        if (tpl.indexOf('TPL-MQ-') === 0) {
          ctx.on('.mq-media-file', 'change', function (e, inp) {
            var f = inp.files && inp.files[0];
            if (!f) return;
            var jenis = inp.getAttribute('data-jenis') || 'latar';
            var target = jenis === 'logo' ? '[name="mq_media_logo"]' : '[name="mq_media_latar"]';
            var lbl = inp.closest('.bidang');
            var prev = lbl && lbl.querySelector('.mq-media-prev');
            Kom.toast('Mengompres & mengunggah ' + jenis + '…', 'info');
            mqKompresGambar(f, 1680, function (dataUrl) {
              T('mq.template.unggah', { jenis: jenis, data_url: dataUrl }, { lengkap: true }).then(function (r) {
                var url = (r && r.data && r.data.url) || (r && r.url) || '';
                if (!url) throw new Error('URL gambar tidak diterima dari server.');
                var fld = ctx.el.querySelector(target);
                if (fld) fld.value = url;
                if (prev) { prev.src = url; prev.hidden = false; }
                inp.value = '';
                Kom.toast(jenis === 'logo' ? 'Logo diunggah — cek pratinjau, lalu Simpan.' : 'Latar diunggah — cek pratinjau, lalu Simpan.', 'sukses');
                pratinjau();
              }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
            }, function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
          });
        }
        ctx.on('#doc-naskah-simpan', 'click', function (e, btn) {
          btn.disabled = true;
          T('doc.template.simpan', { id_template: tpl, naskah: naskahLokal(), pengaturan: pengLokal(), sumber_google: sumberGoogleLokal() }, { lengkap: true }).then(function () {
            if (tpl.indexOf('TPL-MQ-') === 0) {
              return T('mq.template.media.simpan', { media: { logo_lembaga_url: nilai('[name="mq_media_logo"]', (paket.media || {}).logo_lembaga_url || ''), latar_url: nilai('[name="mq_media_latar"]', (paket.media || {}).latar_url || '') } }, { lengkap: true });
            }
          }).then(function () {
            Kom.toast('Template surat disimpan.', 'sukses');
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
        var tplId = String((d && d.dokumen && d.dokumen.id_template) || (d && d.template && d.template.id_template) || '');
        var kembaliKe = tplId === 'TPL-MQ-SKTB' ? '#/mq-sertifikat' : (tplId === 'TPL-MQ-REMEDIAL' || tplId === 'TPL-MQ-PEMBINAAN' ? '#/mq-remedial' : '#/doc-arsip');
        var kembaliLabel = tplId.indexOf('TPL-MQ-') === 0 ? (tplId === 'TPL-MQ-SKTB' ? '← SKTB' : '← Remedial & Pembinaan') : '← Arsip';
        var html = '<div class="doc-toolbar no-print"><button type="button" class="btn btn-hijau" id="doc-btn-cetak">Cetak / PDF</button>' +
          '<button type="button" class="btn btn-ghost" id="doc-btn-arsip">' + kembaliLabel + '</button></div>' +
          '<div id="doc-zona" class="doc-zona">' + docHtmlSurat(d) + '</div>';
        ctx.el.innerHTML = Kom.kepala('Cetak Dokumen', 'Pratinjau dokumen resmi — simpan sebagai PDF lewat dialog cetak browser.', '') + html;
        ctx.el.querySelectorAll('[data-doc-qr]').forEach(function (el) { docMuatQr(el, el.getAttribute('data-doc-qr')); });
        ctx.on('#doc-btn-cetak', 'click', function () { window.print(); });
        ctx.on('#doc-btn-arsip', 'click', function () { location.hash = kembaliKe; });
      }).catch(function (er) {
        if (!ctx.basi()) ctx.el.innerHTML = '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
      });
    }
  };
  /* ============== CRM: KONTAK & BROADCAST ============== */
  function tabCrm(aktif) { return Kom.tabsMenu(aktif, [['kontak', 'Kontak'], ['broadcast', 'Broadcast']]); }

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

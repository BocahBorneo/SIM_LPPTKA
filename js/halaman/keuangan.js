/** Keuangan — Iuran Santri, Setoran Lembaga, Buku Kas Umum */
(function () {
  var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  window.NAMA_BULAN = NAMA_BULAN;

  function tab(aktif) {
    var tabs = Kom.tabsMenu(aktif, [['iuran', 'Iuran Santri'], ['setoran', 'Setoran Lembaga'], ['bku', 'Buku Kas Umum']]);
    return tabs ? '<div class="tab-pil-kartu">' + tabs.replace('tab-pill', 'tab-pill tab-pill-dalam') + '</div>' : '';
  }
  function sekarang() { var d = new Date(); return { bulan: d.getMonth() + 1, tahun: d.getFullYear() }; }
  function opsiBulan(sel) {
    return NAMA_BULAN.map(function (b, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === Number(sel) ? ' selected' : '') + '>' + b + '</option>'; }).join('');
  }
  function opsiTahun(sel) {
    var t = new Date().getFullYear(), out = '';
    for (var y = t; y >= t - 4; y--) out += '<option value="' + y + '"' + (y === Number(sel) ? ' selected' : '') + '>' + y + '</option>';
    return out;
  }
  function formIuran(fieldsBase, me) {
    return ['bulan', 'tahun', 'id_santri', 'nominal', 'tanggal_bayar', 'metode', 'status', 'catatan'].map(function (k) {
      var f = fieldsBase.filter(function (x) { return x.name === k; })[0];
      return f ? Kom.bidang(f, '') : '';
    }).join('');
  }

  /* ============== IURAN SANTRI ============== */
  var FIELDS_IURAN = [
    { name: 'id_santri', label: 'Santri', type: 'select', opsi: function (ref) { return (ref.santri || []).map(function (s) { return { v: s.id_santri, t: s.nama + ' — ' + (s.level || '') }; }); }, wajib: true, lebar: true },
    { name: 'bulan', label: 'Bulan', type: 'select', opsi: NAMA_BULAN.map(function (b, i) { return { v: i + 1, t: b }; }), def: new Date().getMonth() + 1, wajib: true },
    { name: 'tahun', label: 'Tahun', type: 'number', def: new Date().getFullYear(), wajib: true },
    { name: 'nominal', label: 'Nominal (Rp)', type: 'number', wajib: true, placeholder: '50000' },
    { name: 'tanggal_bayar', label: 'Tanggal Bayar', type: 'date', def: window.hariIni ? hariIni() : '' },
    { name: 'metode', label: 'Metode', type: 'select', opsi: [{ v: 'Tunai', t: 'Tunai' }, { v: 'Transfer Bank', t: 'Transfer Bank' }, { v: 'QRIS', t: 'QRIS' }, { v: 'Tabungan Unit', t: 'Tabungan Unit' }], def: 'Tunai' },
    { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Lunas', t: 'Lunas' }, { v: 'Menunggu', t: 'Menunggu' }, { v: 'Kritis', t: 'Kritis' }], def: 'Lunas' },
    { name: 'catatan', label: 'Catatan', lebar: true }
  ];

  function iuranSantriDitutup() {
    var b = (Sesi.bootTersimpan && Sesi.bootTersimpan()) || Sesi.boot;
    var f = b && b.fitur && b.fitur.iuran_santri;
    return f && f.boleh_akses === false;
  }
  function kartuIuranPending(ctx) {
    ctx.el.innerHTML = '<div class="hal-header"><h1>Iuran Santri</h1><div class="hal-divider"></div></div>' +
      '<div class="kartu portal-bantuan"><h3>Sedang disiapkan</h3>' +
      '<p>Modul iuran santri per unit akan dirilis bertahap. Saat ini fokus pada akademik, kegiatan, dan dokumen. Setoran lembaga & BKU tetap dapat diakses dari menu Keuangan jika peran Anda mengizinkan.</p></div>';
  }

  Halaman.iuran = {
    muat: function () { var s = sekarang(); return [['keuangan.iuran', { q: '', hal: 1, ukuran: 25 }], ['keuangan.iuran.ringkasan', { bulan: s.bulan, tahun: s.tahun }], ['ref.data', {}]]; },
    render: function (ctx) {
      if (iuranSantriDitutup()) return kartuIuranPending(ctx);
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var s = sekarang();
      var st = { q: '', hal: 1, filter: { bulan: s.bulan, tahun: s.tahun, id_unit: '' } };
      var ref = { wilayah: [], unit: [], sdm: [], santri: [] };
      var bolehCatat = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;

      function muat(paksa) {
        return Promise.all([
          Q('keuangan.iuran', { q: st.q, hal: st.hal, ukuran: 25, bulan: st.filter.bulan, tahun: st.filter.tahun }, paksa ? { paksa: true } : undefined),
          Q('keuangan.iuran.ringkasan', { bulan: st.filter.bulan, tahun: st.filter.tahun }),
          Q('ref.data', {})
        ]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[2]; ref = r[2];
          gambar(r[0], r[1]);
        });
      }

      function gambar(d, ring) {
        var pm = Kom.peta(ref);
        var rows = d.baris || [];
        var h = Kom.kepala('Keuangan (Infak, Iuran & BKU)', 'Catat pembayaran iuran santri, setoran lembaga, dan buku kas umum.', '',
          bolehCatat ? '<button type="button" class="btn btn-hijau" id="btn-catat">+ Catat Pembayaran</button>' : '');
        h += tab('iuran');
        h += '<div class="grid-kpi">' +
          '<div class="kpi-kartu kpi-lunas"><div class="kpi-kartu-atas"><small>LUNAS</small><span class="kpi-kartu-ikon">✓</span></div><strong>' + Kom.rp(ring.total) + '</strong><span class="kpi-kartu-catatan">' + ring.lunas + ' transaksi lunas</span></div>' +
          '<div class="kpi-kartu kpi-tunggak"><div class="kpi-kartu-atas"><small>BELUM LUNAS</small><span class="kpi-kartu-ikon">⚠</span></div><strong>' + Kom.angka(ring.tunggakan) + '</strong><span class="kpi-kartu-catatan">santri aktif belum tercatat lunas</span></div>' +
          '<div class="kpi-kartu kpi-ketercapaian"><div class="kpi-kartu-atas"><small>KETERCAPAIAN</small><span class="kpi-kartu-ikon">↗</span></div><strong>' + (ring.ketercapaian || 0) + '%</strong><div class="track"><i style="width:' + Math.min(100, ring.ketercapaian || 0) + '%"></i></div></div>' +
          '</div>';
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Iuran Santri & Setoran Lembaga</h3><p class="meta">Pantau status pembayaran infaq santri dan setoran rutin unit TPA/TPQ.</p></div>' +
          '<div class="filter-deret"><select id="f-bulan">' + opsiBulan(st.filter.bulan) + '</select><select id="f-tahun">' + opsiTahun(st.filter.tahun) + '</select>' +
          '<select id="f-unit"><option value="">Semua Unit</option>' + Kom.opsiUnit(ref).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>'; }).join('') + '</select></div></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Santri / Unit</th><th>Periode</th><th>Nominal</th><th>Metode</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) {
          h += '<tr><td colspan="6" class="kosong"><div class="kosong-ikon">⌕</div><strong>Belum ada pembayaran</strong><p>Catat pembayaran iuran santri atau setoran unit untuk periode ini.</p></td></tr>';
        }
        rows.forEach(function (r, i) {
          h += '<tr><td><strong>' + esc(r.nama_santri || '-') + '</strong><br><small>' + esc((r.nama_unit || pm.unit[r.id_unit] || '') + ' • ' + (r.nama_kecamatan || pm.kec[r.id_kecamatan] || '')) + '</small></td>' +
            '<td>' + esc(NAMA_BULAN[(Number(r.bulan) || 1) - 1] + ' ' + (r.tahun || '')) + '</td>' +
            '<td><strong>' + Kom.rp(r.nominal) + '</strong></td>' +
            '<td>' + Kom.badge(r.metode || 'Tunai', 'biru') + '</td>' +
            '<td>' + Kom.status(r.status || 'Lunas') + '</td>' +
            '<td class="kolom-aksi">' +
              (bolehCatat ? '<button type="button" class="btn btn-kecil btn-ghost" data-edit-iuran="' + i + '">✎ Ubah</button>' : '') +
            '</td></tr>';
        });
        h += '</tbody></table></div>';
        var total = d.total || rows.length, halMax = Math.max(1, Math.ceil(total / 25));
        h += '<div class="tabel-kaki"><span>Menampilkan ' + ((st.hal - 1) * 25 + (rows.length ? 1 : 0)) + '–' + Math.min(total, st.hal * 25) + ' dari ' + Kom.angka(total) + ' data</span>' +
          '<div class="pagina"><button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.max(1, st.hal - 1) + '"' + (st.hal <= 1 ? ' disabled' : '') + '>‹</button><span class="pagina-info">Hal ' + st.hal + ' / ' + halMax + '</span><button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.min(halMax, st.hal + 1) + '"' + (st.hal >= halMax ? ' disabled' : '') + '>›</button></div></div></div>';
        ctx.el.innerHTML = h;

        ctx.on('#f-bulan', 'change', function (e, t) { st.filter.bulan = Number(t.value); st.hal = 1; muat(true); });
        ctx.on('#f-tahun', 'change', function (e, t) { st.filter.tahun = Number(t.value); st.hal = 1; muat(true); });
        ctx.on('#f-unit', 'change', function (e, t) { st.filter.id_unit = t.value; st.hal = 1; muat(true); });
        ctx.el.querySelectorAll('[data-hal]').forEach(function (b) { b.addEventListener('click', function () { st.hal = Number(b.getAttribute('data-hal')) || 1; muat(true); }); });
        ctx.on('#btn-catat', 'click', function () { bukaIuran({}, 'tambah'); });
        ctx.on('[data-edit-iuran]', 'click', function (e, t) { bukaIuran(rows[Number(t.getAttribute('data-edit-iuran'))], 'ubah'); });
      }

      function bukaIuran(dataRow, mode) {
        var isi = '<div class="form-grid">' + FIELDS_IURAN.map(function (f) {
          var val = dataRow && dataRow[f.name] !== undefined ? dataRow[f.name] : (f.def !== undefined ? f.def : '');
          return Kom.bidang(f, val);
        }).join('') + '</div>';
        Kom.modal({
          judul: mode === 'ubah' ? 'Ubah Pembayaran Iuran' : 'Catat Pembayaran Iuran', isi: isi, labelOk: mode === 'ubah' ? 'Simpan Perubahan' : 'Simpan Pembayaran',
          onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'keuangan.iuran.simpan', form: FIELDS_IURAN, idField: 'id_iuran', payloadSimpanLain: {}, pesanSimpan: 'Pembayaran iuran tersimpan.' }, mode, dataRow, mk, me, function () { Kom.segar(); muat(true); });
          }
        });
      }

      return muat(false);
    }
  };

  /* ============== SETORAN LEMBAGA ============== */
  Kom.crud({
    id: 'setoran', judul: 'Keuangan (Infak, Iuran & BKU)', namaItem: 'Setoran Lembaga', cari: 'Cari unit / periode…', tambah: 'Tambah Setoran',
    sub: 'Catat setoran rutin unit TPA/TPQ ke LPPTKA dan verifikasi oleh pengurus kota.',
    aksi: 'keuangan.setoran', simpan: 'keuangan.setoran.simpan',
    bolehTambah: function (me) { return ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0; },
    kolom: [
      { key: 'nama_unit', label: 'Unit', render: function (r) { return '<strong>' + esc(r.nama_unit || '-') + '</strong><br><small>' + esc(r.nama_kecamatan || '') + '</small>'; } },
      { key: 'periode', label: 'Periode' },
      { key: 'jenis', label: 'Jenis', render: function (r) { return Kom.badge(r.jenis || 'Rutin', 'biru'); } },
      { key: 'nominal', label: 'Nominal', render: function (r) { return '<strong>' + Kom.rp(r.nominal) + '</strong>'; } },
      { key: 'status', label: 'Status', render: function (r) { return Kom.status(r.status || 'Menunggu'); } }
    ],
    form: [
      { name: 'id_unit', label: 'Unit', type: 'select', opsi: function (ref) { return Kom.opsiUnit(ref); }, wajib: true },
      { name: 'periode', label: 'Periode (YYYY-MM)', placeholder: '2026-12', wajib: true },
      { name: 'jenis', label: 'Jenis', type: 'select', opsi: [{ v: 'Rutin', t: 'Rutin' }, { v: 'Iuran Wajib', t: 'Iuran Wajib' }, { v: 'Infaq', t: 'Infaq' }], def: 'Rutin' },
      { name: 'nominal', label: 'Nominal (Rp)', type: 'number', wajib: true },
      { name: 'tanggal', label: 'Tanggal', type: 'date', def: window.hariIni ? hariIni() : '' },
      { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Menunggu', t: 'Menunggu' }, { v: 'Valid', t: 'Valid' }, { v: 'Ditolak', t: 'Ditolak' }], def: 'Menunggu' }
    ],
    aksiBaris: [{
      label: '✓ Verifikasi', kelas: 'btn-hijau',
      tampil: function (r, me) { return (me.role === 'super_admin' || me.role === 'pengurus_kota') && (r.status || 'Menunggu') !== 'Valid'; },
      payload: function (r) { return { id_setoran: r.id_setoran, status: 'Valid' }; },
      aksi: 'keuangan.setoran.verifikasi', pesan: function () { return 'Setoran diverifikasi sebagai Valid.'; }
    }],
    atas: function () { return tab('setoran'); },
    idField: 'id_setoran'
  });

  /* ============== BUKU KAS UMUM ============== */
  Kom.crud({
    id: 'bku', judul: 'Keuangan (Infak, Iuran & BKU)', namaItem: 'Transaksi BKU', cari: 'Cari uraian / kategori…', tambah: 'Tambah Transaksi',
    sub: 'Rekapitulasi arus kas operasional LPPTKA-BKPRMI Kota Tarakan.',
    aksi: 'keuangan.bku', simpan: 'keuangan.bku.simpan',
    bolehTambah: function (me) { return ['super_admin', 'pengurus_kota'].indexOf(me.role) >= 0; },
    kolom: [
      { key: 'tanggal', label: 'Tanggal', render: function (r) { return Kom.tgl(r.tanggal); } },
      { key: 'jenis', label: 'Jenis', render: function (r) { return Kom.badge(r.jenis || 'Pemasukan', String(r.jenis || '').toLowerCase() === 'pengeluaran' ? 'merah' : 'hijau'); } },
      { key: 'kategori', label: 'Kategori' },
      { key: 'uraian', label: 'Uraian', render: function (r) { return esc(r.uraian || '-'); } },
      { key: 'nominal', label: 'Nominal', render: function (r) { return '<strong>' + Kom.rp(r.nominal) + '</strong>'; } }
    ],
    form: [
      { name: 'tanggal', label: 'Tanggal', type: 'date', wajib: true, def: window.hariIni ? hariIni() : '' },
      { name: 'jenis', label: 'Jenis', type: 'select', opsi: [{ v: 'Pemasukan', t: 'Pemasukan' }, { v: 'Pengeluaran', t: 'Pengeluaran' }], wajib: true, def: 'Pemasukan' },
      { name: 'kategori', label: 'Kategori', placeholder: 'Operasional / Diklat / Sekretariat' },
      { name: 'uraian', label: 'Uraian', wajib: true, lebar: true },
      { name: 'nominal', label: 'Nominal (Rp)', type: 'number', wajib: true }
    ],
    atas: function () { return tab('bku'); },
    bawah: function (res, me, ref, pm) {
      return '<div class="kartu"><div class="kartu-kepala"><div><h3>Buku Kas Umum (BKU)</h3><p class="meta">Rekapitulasi arus kas operasional LPPTKA-BKPRMI Kota Tarakan periode berjalan.</p></div></div><div id="bku-ringkas" class="grid-kpi"></div></div>';
    },
    idField: 'id_transaksi'
  });

  // isi ringkasan BKU setelah render (async)
  var renderAsliBku = Halaman.bku && Halaman.bku.render;
  if (renderAsliBku) {
    Halaman.bku.render = function (ctx) {
      return renderAsliBku.call(this, ctx).then(function () {
        setTimeout(function () {
          var el = document.getElementById('bku-ringkas');
          if (!el) return;
          Q('keuangan.bku.ringkasan', {}, { paksa: true }).then(function (r) {
            var e2 = document.getElementById('bku-ringkas');
            if (!e2 || ctx.basi()) return;
            e2.innerHTML =
              '<div class="kpi-kartu kpi-pemasukan"><div class="kpi-kartu-atas"><small>PEMASUKAN</small><span class="kpi-kartu-ikon">↓</span></div><strong>' + Kom.rp(r.pemasukan) + '</strong><span class="kpi-kartu-catatan">Infak, iuran santri & setoran unit</span></div>' +
              '<div class="kpi-kartu kpi-pengeluaran"><div class="kpi-kartu-atas"><small>PENGELUARAN</small><span class="kpi-kartu-ikon">↑</span></div><strong>' + Kom.rp(r.pengeluaran) + '</strong><span class="kpi-kartu-catatan">Operasional sekretariat & diklat</span></div>' +
              '<div class="kpi-kartu kpi-saldo"><div class="kpi-kartu-atas"><small>SALDO BERJALAN</small><span class="kpi-kartu-ikon">▣</span></div><strong>' + Kom.rp(r.saldo) + '</strong><span class="kpi-kartu-catatan">Posisi kas teraudit per hari ini · ' + r.tahun + '</span></div>';
          }).catch(function () { });
        }, 50);
      });
    };
  }
})();

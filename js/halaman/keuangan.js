/** Keuangan — Iuran Santri, Setoran Lembaga, Buku Kas Umum */
(function () {
  var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  window.NAMA_BULAN = NAMA_BULAN;

  function tab(aktif) {
    var daftar = [['iuran', 'Iuran Santri'], ['keu-ibu', 'IBU (Kartu Kontrol)'], ['keu-spu', 'Infaq konsumsi SPU'], ['keu-bkprmi', 'Infaq BKPRMI'], ['setoran', 'Setoran Lembaga'], ['bku', 'Buku Kas Umum']];
    var tabs = Kom.tabsMenu(aktif, daftar);
    return tabs ? '<div class="tab-pil-kartu">' + tabs.replace('tab-pill', 'tab-pill tab-pill-dalam') + '</div>' : '';
  }
  function filterKecDef(me) {
    return (me && me.role === 'supervisi_kec' && me.id_kecamatan) ? String(me.id_kecamatan) : '';
  }
  function labelSaluranBkprmi(s) {
    return s === 'Langsung_BKPRMI' ? 'Langsung ke BKPRMI' : 'Via kecamatan';
  }
  function toolbarFilterKec(ref, me, id, val) {
    var kunciKec = me.role === 'supervisi_kec';
    return '<select id="' + esc(id) + '" class="filter-pilih"' + (kunciKec ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' +
      Kom.opsiFilterKec(ref, me).map(function (o) {
        return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(val || '') ? ' selected' : '') + '>' + esc(o.t) + '</option>';
      }).join('') + '</select>';
  }
  function kompresGambar(file, maxW, kualitas) {
    maxW = maxW || 1600;
    kualitas = kualitas || 0.82;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return resolve(file);
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var w = img.width; var h = img.height; var s = Math.min(1, maxW / w);
        var c = document.createElement('canvas');
        c.width = Math.round(w * s); c.height = Math.round(h * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          if (!b) return reject(new Error('Kompresi gagal'));
          resolve(new File([b], (file.name || 'bukti').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }));
        }, 'image/jpeg', kualitas);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Baca gambar gagal')); };
      img.src = url;
    });
  }
  function bacaDataUrl(file) {
    return kompresGambar(file).then(function (f) {
      return new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () { resolve(fr.result); };
        fr.onerror = reject;
        fr.readAsDataURL(f);
      });
    });
  }
  function formSetoranProgram(opts) {
    opts = opts || {};
    var jenis = opts.jenis || 'IBU';
    var saluranBk = String(jenis).toUpperCase() === 'BKPRMI'
      ? '<label class="bidang lebar"><span>Saluran infaq</span><select name="saluran_setoran">' +
        '<option value="Via_Kecamatan">Setor / transfer via koordinator kecamatan LPPTKA</option>' +
        '<option value="Langsung_BKPRMI">Transfer langsung ke rekening BKPRMI</option>' +
        '</select><small class="meta">Langsung ke BKPRMI diverifikasi pengurus kota; via kecamatan dapat diverifikasi supervisi kecamatan.</small></label>'
      : '';
    return '<div class="form-grid">' + saluranBk +
      '<label class="bidang lebar"><span>Unit</span><select name="id_unit" required>' + Kom.opsiUnit(Kom.ref).map(function (o) {
        return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>';
      }).join('') + '</select></label>' +
      '<label class="bidang"><span>Periode</span><input name="periode" placeholder="2026-01" required value="' + esc(opts.periode || '') + '"/></label>' +
      '<label class="bidang"><span>Nominal (Rp)</span><input name="nominal" type="number" min="0" required value="' + esc(opts.nominal || '') + '"/></label>' +
      '<label class="bidang"><span>Metode</span><select name="metode"><option value="Transfer">Transfer</option><option value="Tunai">Tunai</option><option value="QRIS">QRIS</option></select></label>' +
      '<label class="bidang"><span>No. referensi</span><input name="no_referensi" placeholder="Opsional"/></label>' +
      '<label class="bidang lebar"><span>Bukti (PDF/JPG/PNG)</span><input name="bukti" type="file" accept="application/pdf,image/png,image/jpeg" required/></label>' +
      '<input type="hidden" name="jenis" value="' + esc(jenis) + '"/>' +
      (opts.id_agenda ? '<input type="hidden" name="id_agenda" value="' + esc(opts.id_agenda) + '"/>' : '') +
      '</div>';
  }
  function bolehVerifProgram(me, jenis, row) {
    if (!row || (row.status || 'Menunggu') === 'Valid') return false;
    var j = String(jenis || row.jenis || '').toUpperCase();
    if (me.role === 'super_admin' || me.role === 'pengurus_kota') return true;
    if (me.role === 'supervisi_kec' && ['IBU', 'SPU'].indexOf(j) >= 0) return true;
    if (me.role === 'supervisi_kec' && j === 'BKPRMI') {
      return String(row.saluran_setoran || 'Via_Kecamatan') !== 'Langsung_BKPRMI';
    }
    return false;
  }
  function verifikasiProgram(idSetoran, status, cb) {
    T('keuangan.program.verifikasi', { id_setoran: idSetoran, status: status }, { lengkap: true }).then(function () {
      Kom.toast(status === 'Valid' ? 'Setoran diverifikasi.' : 'Status setoran diperbarui.');
      if (cb) cb();
    }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
  }
  function simpanSetoranProgram(form, me, cb) {
    var fd = new FormData(form);
    var file = form.querySelector('[name="bukti"]').files[0];
    if (!file) return Kom.toast('Bukti wajib diunggah.', 'galat');
    bacaDataUrl(file).then(function (dataUrl) {
      return T('keuangan.program.simpan', {
        data: {
          id_unit: fd.get('id_unit'),
          periode: fd.get('periode'),
          nominal: Number(fd.get('nominal')) || 0,
          jenis: fd.get('jenis'),
          metode: fd.get('metode') || 'Transfer',
          no_referensi: fd.get('no_referensi') || '',
          id_agenda: fd.get('id_agenda') || '',
          saluran_setoran: fd.get('saluran_setoran') || '',
          id_setoran: fd.get('id_setoran') || ''
        },
        unggah: { data_url: dataUrl, nama: file.name }
      }, { lengkap: true });
    }).then(function () {
      Kom.toast('Setoran tercatat, menunggu verifikasi.');
      if (cb) cb();
    }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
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
    sub: 'Setoran rutin unit (bukan IBU/SPU/BKPRMI). Koordinasi per kecamatan; verifikasi oleh supervisi kecamatan atau pengurus kota.',
    aksi: 'keuangan.setoran', simpan: 'keuangan.setoran.simpan',
    filter: { kunci: 'id_kecamatan', def: filterKecDef, opsi: function (ref, me) { return Kom.opsiFilterKec(ref, me); } },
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
      tampil: function (r, me) {
        if (!r || (r.status || 'Menunggu') === 'Valid') return false;
        if (me.role === 'super_admin' || me.role === 'pengurus_kota') return true;
        return me.role === 'supervisi_kec';
      },
      payload: function (r) { return { id_setoran: r.id_setoran, status: 'Valid' }; },
      aksi: 'keuangan.setoran.verifikasi', pesan: function () { return 'Setoran diverifikasi sebagai Valid.'; }
    }],
    atas: function () { return tab('setoran'); },
    idField: 'id_setoran'
  });

  /* ============== BUKU KAS UMUM ============== */
  Kom.crud({
    id: 'bku', judul: 'Keuangan (Infak, Iuran & BKU)', namaItem: 'Transaksi BKU', cari: 'Cari uraian / kategori…', tambah: 'Tambah Transaksi',
    sub: 'Arus kas tingkat kota (agregasi LPPTKA-BKPRMI). Untuk rincian per kecamatan gunakan Setoran Lembaga atau program IBU/SPU/BKPRMI.',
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

  /* ============== IBU — KARTU KONTROL ============== */
  Halaman['keu-ibu'] = {
    muat: function () {
      var me = Sesi.me() || {};
      var tahun = new Date().getFullYear();
      var kec = filterKecDef(me);
      return [
        ['keuangan.ibu.kartu', { tahun: tahun, id_kecamatan: kec }],
        ['keuangan.program', { jenis: 'IBU', hal: 1, ukuran: 15, id_kecamatan: kec }],
        ['ref.data', {}]
      ];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { tahun: new Date().getFullYear(), id_kecamatan: filterKecDef(me) };
      var bolehSetor = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;
      function muat(paksa) {
        return Promise.all([
          Q('keuangan.ibu.kartu', { tahun: st.tahun, id_kecamatan: st.id_kecamatan }, paksa ? { paksa: true } : undefined),
          Q('keuangan.program', { jenis: 'IBU', hal: 1, ukuran: 20, id_kecamatan: st.id_kecamatan }, paksa ? { paksa: true } : undefined),
          Q('ref.data', {})
        ]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[2];
          gambar(r[0], r[1]);
        });
      }
      function gambar(kartu, daftar) {
        var baris = kartu.baris || [];
        var rows = (daftar && daftar.baris) || [];
        var h = Kom.kepala('IBU — Infaq Bulanan Unit', 'Kartu kontrol setoran 12 bulan: koordinasi kecamatan → verifikasi → pencatatan lembaga.', '',
          bolehSetor ? '<button type="button" class="btn btn-hijau" id="btn-setor-ibu">+ Catat Setoran IBU</button>' : '');
        h += tab('keu-ibu');
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Kartu kontrol ' + st.tahun + '</h3><p class="meta">Hijau = terverifikasi · Kuning = menunggu · Abu = belum setor</p></div>' +
          '<div class="filter-deret">' + toolbarFilterKec(Kom.ref, me, 'ibu-kec', st.id_kecamatan) +
          '<select id="ibu-tahun">' + opsiTahun(st.tahun) + '</select></div></div>';
        if (!baris.length) {
          h += '<div class="kosong"><strong>Belum ada unit</strong><p>Data unit akan muncul sesuai cakupan akun Anda.</p></div>';
        } else {
          h += '<div class="table-wrap"><table class="tabel tabel-padat"><thead><tr><th>Unit</th><th>Kec.</th><th>Progres</th>';
          (baris[0].bulan || []).forEach(function (b) { h += '<th class="kolom-tengah">' + esc(b.label) + '</th>'; });
          h += '<th></th></tr></thead><tbody>';
          baris.forEach(function (u) {
            h += '<tr><td><strong>' + esc(u.nama_unit) + '</strong></td><td><small>' + esc(u.nama_kecamatan) + '</small></td><td><strong>' + esc(u.progres) + '</strong></td>';
            (u.bulan || []).forEach(function (b) {
              var kelas = b.status === 'Valid' ? 'hijau' : (b.status === 'Menunggu' ? 'amber' : 'abu');
              h += '<td class="kolom-tengah"><span class="badge-dot ' + kelas + '" title="' + esc(b.status) + '">' + (b.status === 'Belum' ? '·' : '●') + '</span></td>';
            });
            h += '<td class="kolom-aksi">' + (bolehSetor ? '<button type="button" class="btn btn-kecil btn-ghost" data-unit-ibu="' + esc(u.id_unit) + '">Setor</button>' : '') + '</td></tr>';
          });
          h += '</tbody></table></div>';
        }
        h += '</div><div class="kartu"><div class="kartu-kepala"><h3>Riwayat setoran IBU</h3></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Unit</th><th>Periode</th><th>Nominal</th><th>Metode</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="6" class="kosong">Belum ada setoran.</td></tr>';
        rows.forEach(function (r, i) {
          h += '<tr><td>' + esc(r.nama_unit) + '</td><td>' + esc(r.periode) + '</td><td>' + Kom.rp(r.nominal) + '</td><td>' + esc(r.metode || '-') + '</td>' +
            '<td>' + Kom.status(r.status) + '</td><td class="kolom-aksi">' +
            (r.tautan_bukti ? '<a class="btn btn-kecil btn-ghost" href="' + esc(r.tautan_bukti) + '" target="_blank" rel="noopener">Bukti</a> ' : '') +
            (bolehVerifProgram(me, 'IBU', r) ? '<button type="button" class="btn btn-kecil btn-hijau" data-verif-ibu="' + i + '">✓</button>' : '') +
            '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('#ibu-tahun', 'change', function (e, t) { st.tahun = Number(t.value); muat(true); });
        ctx.on('#ibu-kec', 'change', function (e, t) { st.id_kecamatan = t.value; muat(true); });
        ctx.on('#btn-setor-ibu', 'click', function () { bukaSetorIbu(''); });
        ctx.on('[data-unit-ibu]', 'click', function (e, t) { bukaSetorIbu(t.getAttribute('data-unit-ibu')); });
        ctx.on('[data-verif-ibu]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-verif-ibu'))];
          if (!r || !confirm('Verifikasi setoran ' + r.periode + ' unit ' + r.nama_unit + '?')) return;
          verifikasiProgram(r.id_setoran, 'Valid', function () { muat(true); });
        });
      }
      function bukaSetorIbu(idUnit) {
        Kom.modal({
          judul: 'Setoran IBU', isi: formSetoranProgram({ jenis: 'IBU' }), labelOk: 'Kirim & unggah bukti',
          onOk: function (form, mk) {
            if (idUnit) { var sel = form.querySelector('[name="id_unit"]'); if (sel) sel.value = idUnit; }
            simpanSetoranProgram(form, me, function () { mk.tutup(); Kom.segar(); muat(true); });
          }
        });
      }
      return muat(false);
    }
  };

  /* ============== SPU ============== */
  Halaman['keu-spu'] = {
    muat: function () {
      var me = Sesi.me() || {};
      var kec = filterKecDef(me);
      return [
        ['pembinaan.agenda', { q: '', hal: 1, ukuran: 30, id_kecamatan: kec }],
        ['keuangan.program', { jenis: 'SPU', hal: 1, ukuran: 15, id_kecamatan: kec }],
        ['keuangan.program.tarif', {}],
        ['ref.data', {}]
      ];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      var me = Sesi.me() || {};
      var st = { id_kecamatan: filterKecDef(me) };
      var tarif = { spu_per_guru: 15000 };
      var agenda = [];
      var bolehSetor = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;
      function muat(paksa) {
        return Promise.all([
          Q('pembinaan.agenda', { q: '', hal: 1, ukuran: 40, id_kecamatan: st.id_kecamatan }, paksa ? { paksa: true } : undefined),
          Q('keuangan.program', { jenis: 'SPU', hal: 1, ukuran: 20, id_kecamatan: st.id_kecamatan }, paksa ? { paksa: true } : undefined),
          Q('keuangan.program.tarif', {}, paksa ? { paksa: true } : undefined),
          Q('ref.data', {})
        ]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[3];
          agenda = (r[0].baris || []).filter(function (a) {
            var j = String(a.jenis || '').toLowerCase();
            return j.indexOf('spu') >= 0 || j.indexOf('silaturahim') >= 0 || j.indexOf('pembinaan') >= 0;
          });
          tarif = r[2] || tarif;
          gambar(r[1]);
        });
      }
      function gambar(daftar) {
        var rows = (daftar && daftar.baris) || [];
        var h = Kom.kepala('Infaq konsumsi SPU', 'Silaturahim pembinaan unit: hadir × Rp ' + Kom.rp(tarif.spu_per_guru) + ' per guru.', '', '');
        h += tab('keu-spu');
        h += '<div class="kartu"><div class="kartu-kepala"><h3>Hitung dari agenda pembinaan</h3>' +
          toolbarFilterKec(Kom.ref, me, 'spu-kec', st.id_kecamatan) + '</div>';
        h += '<label class="bidang lebar"><span>Pilih agenda</span><select id="spu-agenda"><option value="">— Pilih —</option>' +
          agenda.map(function (a) {
            return '<option value="' + esc(a.id_agenda) + '">' + esc(Kom.tgl(a.tanggal) + ' · ' + (a.judul || a.jenis || '')) + '</option>';
          }).join('') + '</select></label>';
        h += '<div id="spu-hasil" class="meta"></div>';
        h += '<button type="button" class="btn btn-hijau" id="spu-simpan" disabled>Catat setoran SPU</button></div>';
        h += '<div class="kartu"><div class="kartu-kepala"><h3>Riwayat setoran SPU</h3></div><div class="table-wrap"><table class="tabel"><thead><tr><th>Unit</th><th>Periode</th><th>Nominal</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="5" class="kosong">Belum ada setoran.</td></tr>';
        rows.forEach(function (r, i) {
          h += '<tr><td>' + esc(r.nama_unit) + '</td><td>' + esc(r.periode) + '</td><td>' + Kom.rp(r.nominal) + '</td><td>' + Kom.status(r.status) + '</td><td class="kolom-aksi">' +
            (bolehVerifProgram(me, 'SPU', r) ? '<button type="button" class="btn btn-kecil btn-hijau" data-verif-spu="' + i + '">✓</button>' : '') + '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        var hitung = null;
        ctx.on('#spu-kec', 'change', function (e, t) { st.id_kecamatan = t.value; muat(true); });
        ctx.on('#spu-agenda', 'change', function (e, t) {
          var id = t.value;
          var btn = ctx.el.querySelector('#spu-simpan');
          var out = ctx.el.querySelector('#spu-hasil');
          if (!id) { out.textContent = ''; btn.disabled = true; hitung = null; return; }
          Q('keuangan.spu.hitung', { id_agenda: id }, { paksa: true }).then(function (x) {
            hitung = x;
            out.innerHTML = '<strong>' + esc(x.judul) + '</strong>: ' + x.jumlah_hadir + ' guru hadir × ' + Kom.rp(x.tarif_per_guru) + ' = <strong>' + Kom.rp(x.nominal) + '</strong>';
            btn.disabled = !bolehSetor;
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('#spu-simpan', 'click', function () {
          if (!hitung) return;
          var periode = 'SPU-' + (hitung.tanggal || '').slice(0, 7) + '-' + hitung.id_agenda;
          Kom.modal({
            judul: 'Setoran SPU', isi: formSetoranProgram({ jenis: 'SPU', periode: periode, nominal: hitung.nominal, id_agenda: hitung.id_agenda }),
            labelOk: 'Kirim bukti', onOk: function (form, mk) {
              simpanSetoranProgram(form, me, function () { mk.tutup(); muat(true); });
            }
          });
        });
        ctx.on('[data-verif-spu]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-verif-spu'))];
          if (r && confirm('Verifikasi setoran SPU unit ' + r.nama_unit + '?')) verifikasiProgram(r.id_setoran, 'Valid', function () { muat(true); });
        });
      }
      return muat(false);
    }
  };

  /* ============== BKPRMI ============== */
  Halaman['keu-bkprmi'] = {
    muat: function () {
      var me = Sesi.me() || {};
      var kec = filterKecDef(me);
      return [
        ['keuangan.program', { jenis: 'BKPRMI', hal: 1, ukuran: 20, id_kecamatan: kec }],
        ['keuangan.program.tarif', {}],
        ['ref.data', {}]
      ];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      var me = Sesi.me() || {};
      var st = { id_kecamatan: filterKecDef(me) };
      var tarif = { bkprmi_triwulan: 50000 };
      var bolehSetor = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;
      function muat(paksa) {
        return Promise.all([
          Q('keuangan.program', { jenis: 'BKPRMI', hal: 1, ukuran: 25, id_kecamatan: st.id_kecamatan }, paksa ? { paksa: true } : undefined),
          Q('keuangan.program.tarif', {}, paksa ? { paksa: true } : undefined),
          Q('ref.data', {})
        ]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[2]; tarif = r[1] || tarif; gambar(r[0]);
        });
      }
      function gambar(daftar) {
        var rows = (daftar && daftar.baris) || [];
        var h = Kom.kepala('Infaq BKPRMI', 'Kontribusi LPPTKA ke BKPRMI: via koordinator kecamatan atau transfer langsung. Tarif acuan triwulan: ' + Kom.rp(tarif.bkprmi_triwulan) + '.', '',
          bolehSetor ? '<button type="button" class="btn btn-hijau" id="btn-setor-bk">+ Catat infaq</button>' : '');
        h += tab('keu-bkprmi');
        h += '<div class="kartu"><div class="kartu-kepala"><h3>Riwayat infaq BKPRMI</h3>' +
          toolbarFilterKec(Kom.ref, me, 'bk-kec', st.id_kecamatan) + '</div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Unit</th><th>Periode</th><th>Saluran</th><th>Nominal</th><th>Metode</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="7" class="kosong">Belum ada setoran BKPRMI.</td></tr>';
        rows.forEach(function (r, i) {
          h += '<tr><td>' + esc(r.nama_unit) + '<br><small>' + esc(r.nama_kecamatan) + '</small></td><td>' + esc(r.periode) + '</td>' +
            '<td>' + Kom.badge(labelSaluranBkprmi(r.saluran_setoran), r.saluran_setoran === 'Langsung_BKPRMI' ? 'hijau' : 'biru') + '</td>' +
            '<td>' + Kom.rp(r.nominal) + '</td><td>' + esc(r.metode || '-') + '</td>' +
            '<td>' + Kom.status(r.status) + '</td><td class="kolom-aksi">' +
            (r.tautan_bukti ? '<a class="btn btn-kecil btn-ghost" href="' + esc(r.tautan_bukti) + '" target="_blank" rel="noopener">Bukti</a> ' : '') +
            (bolehVerifProgram(me, 'BKPRMI', r) ? '<button type="button" class="btn btn-kecil btn-hijau" data-verif-bk="' + i + '">✓</button>' : '') +
            '</td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('#bk-kec', 'change', function (e, t) { st.id_kecamatan = t.value; muat(true); });
        ctx.on('#btn-setor-bk', 'click', function () {
          var d = new Date();
          var tri = Math.ceil((d.getMonth() + 1) / 3);
          Kom.modal({
            judul: 'Catat infaq BKPRMI', isi: formSetoranProgram({ jenis: 'BKPRMI', periode: d.getFullYear() + '-T' + tri, nominal: tarif.bkprmi_triwulan }),
            labelOk: 'Kirim bukti', onOk: function (form, mk) {
              simpanSetoranProgram(form, me, function () { mk.tutup(); muat(true); });
            }
          });
        });
        ctx.on('[data-verif-bk]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-verif-bk'))];
          if (r && confirm('Verifikasi infaq BKPRMI unit ' + r.nama_unit + '?')) verifikasiProgram(r.id_setoran, 'Valid', function () { muat(true); });
        });
      }
      return muat(false);
    }
  };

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

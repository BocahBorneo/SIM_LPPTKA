/** Akademik & KBM — Presensi Harian, Jurnal KBM, Kenaikan Level */
(function () {
  function tab(aktif) {
    return Kom.tabsMenu(aktif, [['presensi', 'Presensi Harian'], ['jurnal', 'Jurnal KBM'], ['kenaikan', 'Kenaikan Level Massal']]);
  }
  function hariIni() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  window.hariIni = hariIni;

  /* ========== PRESENSI HARIAN ========== */
  Halaman.presensi = {
    muat: function () { return [['akademik.presensi', { tanggal: hariIni(), id_unit: '', level: '' }], ['ref.data', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var st = { tanggal: hariIni(), id_unit: '', level: '' };
      var ref = null, baris = [], deb = null;

      function muat() {
        var pay = { tanggal: st.tanggal, id_unit: st.id_unit, level: st.level };
        return Promise.all([Q('akademik.presensi', pay, { paksa: true }), Q('ref.data', {})]).then(function (r) {
          if (ctx.basi()) return;
          ref = r[1]; Kom.ref = ref; gambar(r[0]);
        });
      }

      function gambar(d) {
        baris = (d.baris || []).map(function (x) { return Object.assign({}, x); });
        var ht = d.hitung || {};
        var h = Kom.kepala('Akademik & KBM', 'Pantau presensi harian santri, jurnal KBM, dan kenaikan level massal.');
        h += tab('presensi');
        h += '<div class="kartu"><div class="form-grid form-penyaring">' +
          '<label class="bidang"><span>Tanggal Pertemuan</span><input type="date" id="pr-tgl" value="' + esc(st.tanggal) + '"/></label>' +
          '<label class="bidang"><span>Unit TPA / TPQ</span><select id="pr-unit"><option value="">Semua Unit</option>' +
            Kom.opsiUnit(ref).map(function (o) { return '<option value="' + esc(o.v) + '"' + (o.v === st.id_unit ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') +
          '</select></label>' +
          '<label class="bidang"><span>Pilih Level</span><select id="pr-level"><option value="">Semua Level</option>' +
            Kom.opsiLevel(ref).map(function (o) { return '<option value="' + esc(o.v) + '"' + (o.v === st.level ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') +
          '</select></label></div>' +
          '<div class="pr-ringkas">' +
            '<span class="chip hijau">● Hadir <b>' + (ht.Hadir || 0) + '</b></span>' +
            '<span class="chip amber">● Sakit <b>' + (ht.Sakit || 0) + '</b></span>' +
            '<span class="chip biru">● Izin <b>' + (ht.Izin || 0) + '</b></span>' +
            '<span class="chip merah">● Alpa <b>' + (ht.Alpa || 0) + '</b></span>' +
            '<button type="button" class="btn btn-hijau" id="pr-semua">✓ Tandai Semua Hadir</button>' +
          '</div></div>';

        h += '<div class="kartu"><div class="kartu-kepala"><h3>Daftar Santri — ' + esc(st.level || 'Semua Level') + '</h3><span class="meta">Total ' + baris.length + ' Santri Ditampilkan</span></div>';
        if (!baris.length) {
          h += '<div class="kosong"><div class="kosong-ikon">◌</div><strong>Belum ada santri</strong><p>Pilih unit/level atau tambahkan santri di menu Master Data.</p></div>';
        } else {
          h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>No</th><th>Nama Santri</th><th>NIS / Level</th><th>Status Kehadiran</th><th>Catatan</th></tr></thead><tbody>';
          baris.forEach(function (r, i) {
            h += '<tr><td>' + (i + 1) + '</td><td><strong>' + esc(r.nama) + '</strong><br><small>Wali: ' + esc(r.nama_wali || '-') + '</small></td>' +
              '<td>' + esc(r.nis || '-') + ' · ' + esc(r.level || '-') + '</td>' +
              '<td><div class="pilih-status" data-i="' + i + '">' +
              ['Hadir', 'Sakit', 'Izin', 'Alpa'].map(function (s) {
                var cls = { Hadir: 'hijau', Sakit: 'amber', Izin: 'biru', Alpa: 'merah' }[s];
                return '<button type="button" class="pil-status ' + cls + (r.status === s ? ' aktif' : '') + '" data-s="' + s + '">' + s + '</button>';
              }).join('') + '</div></td>' +
              '<td><input class="input-catatan" data-i="' + i + '" value="' + esc(r.catatan || '') + '" placeholder="-"/></td></tr>';
          });
          h += '</tbody></table></div>';
        }
        h += '<div class="kartu-kaki"><span class="meta">Klik status untuk menandai — klik «Simpan Presensi» untuk menyimpan semua.</span>' +
          '<button type="button" class="btn btn-hijau" id="pr-simpan">💾 Simpan Presensi</button></div></div>';

        ctx.el.innerHTML = h;

        function hitungChip() {
          var c = { Hadir: 0, Sakit: 0, Izin: 0, Alpa: 0 };
          baris.forEach(function (r) { if (c[r.status] !== undefined) c[r.status]++; });
          var chips = ctx.el.querySelectorAll('.pr-ringkas .chip b');
          if (chips.length === 4) { chips[0].textContent = c.Hadir; chips[1].textContent = c.Sakit; chips[2].textContent = c.Izin; chips[3].textContent = c.Alpa; }
        }
        function jadwalSimpan() { clearTimeout(deb); deb = setTimeout(function () { simpan(true); }, 1500); }
        function simpan(diam) {
          var items = baris.filter(function (r) { return r.status; }).map(function (r) { return { id_santri: r.id_santri, status: r.status, catatan: r.catatan || '' }; });
          if (!items.length) { if (!diam) Kom.toast('Belum ada status yang ditandai.', 'info'); return Promise.resolve(); }
          return T('akademik.presensi.simpan', { tanggal: st.tanggal, items: items }, { lengkap: true }).then(function () {
            Data.setelahTulis([], []);
            if (!diam) Kom.toast('Presensi ' + items.length + ' santri tersimpan.');
          }).catch(function (er) {
            if (er && er.code === 'AUTH_REQUIRED') return;
            if (!diam) Kom.toast(Kom.errMsg(er), 'galat');
          });
        }

        ctx.on('#pr-tgl', 'change', function (e, t) { st.tanggal = t.value || hariIni(); muat(); });
        ctx.on('#pr-unit', 'change', function (e, t) { st.id_unit = t.value; muat(); });
        ctx.on('#pr-level', 'change', function (e, t) { st.level = t.value; muat(); });
        ctx.on('.pil-status', 'click', function (e, t) {
          var i = Number(t.closest('.pilih-status').getAttribute('data-i'));
          var s = t.getAttribute('data-s');
          baris[i].status = s;
          t.closest('.pilih-status').querySelectorAll('.pil-status').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-s') === s); });
          hitungChip(); jadwalSimpan();
        });
        ctx.on('.input-catatan', 'input', function (e, t) { baris[Number(t.getAttribute('data-i'))].catatan = t.value; jadwalSimpan(); });
        ctx.on('#pr-semua', 'click', function () {
          baris.forEach(function (r) { r.status = 'Hadir'; });
          gambar(d);
          simpan(false);
        });
        ctx.on('#pr-simpan', 'click', function () { clearTimeout(deb); simpan(false); });
      }

      return muat();
    }
  };

  /* ========== JURNAL KBM ========== */
  Kom.crud({
    id: 'jurnal', judul: 'Akademik & KBM', namaItem: 'Jurnal KBM', cari: 'Cari materi / ustadz / unit…', tambah: 'Tambah Jurnal',
    sub: 'Pantau presensi harian santri, jurnal KBM, dan kenaikan level massal.',
    aksi: 'akademik.jurnal', simpan: 'akademik.jurnal.simpan',
    kolom: [
      { key: 'tanggal', label: 'Tanggal', render: function (r) { return Kom.tgl(r.tanggal); } },
      { key: 'nama_unit', label: 'Unit', render: function (r) { return esc(r.nama_unit || '-'); } },
      { key: 'nama_sdm', label: 'Pengampu', render: function (r) { return esc(r.nama_sdm || '-'); } },
      { key: 'level', label: 'Level', render: function (r) { return Kom.badge(r.level || '-', 'biru'); } },
      { key: 'materi', label: 'Materi' },
      { key: 'capaian', label: 'Capaian', render: function (r) { return esc(r.capaian || '-'); } }
    ],
    form: [
      { name: 'tanggal', label: 'Tanggal', type: 'date', wajib: true, def: hariIni() },
      { name: 'id_unit', label: 'Unit', type: 'select', opsi: function (ref) { return Kom.opsiUnit(ref); }, wajib: true },
      { name: 'id_sdm', label: 'Pengampu', type: 'select', opsi: function (ref) { return Kom.opsiSdm(ref); } },
      { name: 'level', label: 'Level', type: 'select', opsi: function (ref) { return Kom.opsiLevel(ref); } },
      { name: 'materi', label: 'Materi', wajib: true, lebar: true, placeholder: "Mis. Al-Qur'an Juz 30 (QS. An-Naba' 1–20)" },
      { name: 'capaian', label: 'Capaian Pertemuan', lebar: true },
      { name: 'catatan', label: 'Catatan', type: 'textarea', lebar: true }
    ],
    atas: function () { return tab('jurnal'); },
    idField: 'id_jurnal'
  });

  /* ========== KENAIKAN LEVEL ========== */
  Halaman.kenaikan = {
    muat: function () { return [['akademik.kenaikan', { q: '', hal: 1, ukuran: 25 }], ['ref.data', {}], ['ref.santri', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var boleh = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      var level = [];

      return Promise.all([Q('akademik.kenaikan', { q: '', hal: 1, ukuran: 25 }), Q('ref.data', {}), Q('ref.santri', {})]).then(function (r) {
        if (ctx.basi()) return;
        Kom.ref = r[1]; level = (r[1].level || []).slice();
        gambar(r[2], r[0]);
      });

      function opsiLevels(val) {
        return '<option value="">— Pilih —</option>' + level.map(function (l) { return '<option value="' + esc(l) + '"' + (l === val ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('');
      }

      function gambar(santri, riwayat) {
        var byLevel = {};
        (santri.baris || []).forEach(function (s) { byLevel[s.level] = (byLevel[s.level] || 0) + 1; });
        var h = Kom.kepala('Akademik & KBM', 'Pantau presensi harian santri, jurnal KBM, dan kenaikan level massal.');
        h += tab('kenaikan');
        h += '<div class="kartu kartu-kepala-kartu"><h3>Kenaikan Level Massal</h3>';
        h += '<div class="pilih-level">' +
          '<div class="kotak-level"><small>Level Asal</small><select id="kn-asal">' + opsiLevels('') + '</select><span id="kn-count-asal" class="meta">0 Santri</span></div>' +
          '<div class="panah-level">→</div>' +
          '<div class="kotak-level"><small>Level Tujuan</small><select id="kn-tujuan">' + opsiLevels('') + '</select><span class="meta">Semester Genap</span></div>' +
          '</div><div class="kartu-kaki"><span class="meta">Hanya santri berstatus Aktif pada level asal yang diproses.</span>' +
          (boleh ? '<button type="button" class="btn btn-hijau" id="kn-proses">Proses Kenaikan</button>' : '<span class="meta">Hanya pengurus/supervisi</span>') + '</div></div>';
        h += '<div class="kartu"><h3>Distribusi Santri per Level</h3><div class="bar-h" id="kn-dist">' +
          (Object.keys(byLevel).length ? Object.keys(byLevel).sort().map(function (k) {
            var max = Math.max.apply(null, Object.keys(byLevel).map(function (x) { return byLevel[x]; }).concat([1]));
            return '<div class="bar-row"><span>' + esc(k) + '</span><div class="track"><i style="width:' + Math.round(byLevel[k] / max * 100) + '%"></i></div><span>' + byLevel[k] + '</span></div>';
          }).join('') : '<span class="meta">Belum ada data santri.</span>') + '</div></div>';
        h += '<div class="kartu" style="margin-top:16px"><h3>Riwayat Kenaikan Level</h3>' + tabelRiwayat(riwayat.baris || []) + '</div>';
        ctx.el.innerHTML = h;

        var selAsal = ctx.el.querySelector('#kn-asal');
        var selTujuan = ctx.el.querySelector('#kn-tujuan');
        function updateCount() {
          var el = ctx.el.querySelector('#kn-count-asal');
          if (el) el.textContent = (byLevel[selAsal.value] || 0) + ' Santri';
        }
        selAsal.addEventListener('change', updateCount);
        updateCount();
        ctx.on('#kn-proses', 'click', function () {
          var asal = selAsal.value, tujuan = selTujuan.value;
          if (!asal || !tujuan) { Kom.toast('Pilih level asal dan tujuan.', 'info'); return; }
          if (asal === tujuan) { Kom.toast('Level asal dan tujuan tidak boleh sama.', 'info'); return; }
          if (!confirm('Proses kenaikan semua santri level ' + asal + ' → ' + tujuan + '?')) return;
          T('akademik.kenaikan.proses', { level_asal: asal, level_tujuan: tujuan }, { lengkap: true }).then(function (res) {
            Kom.toast('Kenaikan diproses untuk ' + ((res.data && res.data.diproses) || 0) + ' santri.');
            Kom.segar(); muat();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }

      function tabelRiwayat(rows) {
        if (!rows.length) return '<div class="kosong"><div class="kosong-ikon">◌</div><strong>Belum ada riwayat kenaikan</strong><p>Proses kenaikan level akan tercatat di sini.</p></div>';
        return '<div class="table-wrap"><table class="tabel"><thead><tr><th>Tanggal</th><th>Santri</th><th>Unit</th><th>Level Asal</th><th>Level Tujuan</th><th>Oleh</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td>' + Kom.tgl(r.tanggal) + '</td><td><strong>' + esc(r.nama_santri || '-') + '</strong></td><td>' + esc(r.nama_unit || '-') + '</td><td>' + Kom.badge(r.level_asal || '-', 'biru') + '</td><td>' + Kom.badge(r.level_tujuan || '-', 'hijau') + '</td><td>' + esc(r.oleh || '-') + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
    }
  };
})();

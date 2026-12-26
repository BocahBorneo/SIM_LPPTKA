/** Pembinaan & Diklat SDM — Agenda, Absensi QR, Pelatihan Paket A/B, Status Guru */
(function () {
  function tab(aktif) {
    return Kom.tabsMenu(aktif, [['agenda', 'Agenda Pertemuan'], ['absensi-qr', 'Absensi QR'], ['pelatihan', 'Pelatihan Paket A/B'], ['status-guru', 'Status Guru']]);
  }

  /* ============== AGENDA ============== */
  function qrKegiatanPembinaan_(idAgenda, token) {
    return 'LPPTKA:KEG:pembinaan:' + String(idAgenda || '') + ':' + String(token || '');
  }
  function muatQrKotak_(el, teks) {
    if (!el || !teks) return;
    if (typeof pastikanQr !== 'function') { el.textContent = teks; return; }
    pastikanQr().then(function (QR) {
      try {
        el.innerHTML = '';
        var qr = QR(0, 'M');
        qr.addData(String(teks));
        qr.make();
        el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
      } catch (e) { el.textContent = teks; }
    }).catch(function () { el.textContent = teks; });
  }

  var FIELDS_AGENDA = [
    { name: 'jenis', label: 'Jenis Agenda', type: 'select', opsi: [{ v: 'Rapat', t: 'Rapat' }, { v: 'SPU', t: 'SPU' }, { v: 'SKU', t: 'SKU' }, { v: 'Diklat', t: 'Diklat' }, { v: 'Munaqosah', t: 'Munaqosah' }, { v: 'Event', t: 'Event' }], wajib: true, def: 'Rapat' },
    { name: 'tingkat_kegiatan', label: 'Tingkat', type: 'select', opsi: [{ v: 'kecamatan', t: 'Kecamatan (Supervisi Kec. ke atas)' }, { v: 'unit', t: 'Unit TPA/TPQ' }], wajib: true, def: 'kecamatan' },
    { name: 'id_kecamatan', label: 'Kecamatan', type: 'select', opsi: function (ref) { return Kom.opsiKec(ref); } },
    { name: 'id_unit', label: 'Unit', type: 'select', opsi: function (ref) { return Kom.opsiUnit(ref); } },
    { name: 'judul', label: 'Judul Agenda', wajib: true, lebar: true },
    { name: 'tanggal', label: 'Tanggal', type: 'date', wajib: true, def: window.hariIni ? hariIni() : '' },
    { name: 'waktu', label: 'Waktu', type: 'time', placeholder: '08:00' },
    { name: 'lokasi', label: 'Lokasi', lebar: true },
    { name: 'sasaran', label: 'Sasaran', lebar: true, placeholder: 'Kepala Unit / Ustadz-ah / Munaqish' },
    { name: 'lat', label: 'Latitude titik kegiatan', type: 'number', placeholder: 'Contoh: 3.30012', step: 'any' },
    { name: 'lng', label: 'Longitude titik kegiatan', type: 'number', placeholder: 'Contoh: 117.59123', step: 'any' },
    { name: 'radius_m', label: 'Radius absen GPS (meter)', type: 'number', def: '150', min: 20 },
    { name: 'izin_qr_mandiri', label: 'Absen mandiri lewat QR kegiatan', type: 'select', opsi: [{ v: 'Ya', t: 'Ya' }, { v: 'Tidak', t: 'Tidak' }], def: 'Ya' },
    { name: 'izin_lokasi_mandiri', label: 'Absen mandiri lewat GPS', type: 'select', opsi: [{ v: 'Ya', t: 'Ya' }, { v: 'Tidak', t: 'Tidak' }], def: 'Ya' },
    { name: 'catatan', label: 'Keterangan', type: 'textarea', lebar: true }
  ];

  Halaman.agenda = {
    muat: function () { return [['pembinaan.agenda', { q: '', hal: 1, ukuran: 12 }], ['ref.data', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { q: '', hal: 1 };
      var bolehKec = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      var bolehUnit = ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0;
      var boleh = bolehKec || bolehUnit;

      function muat(paksa) {
        var pay = { q: st.q, hal: st.hal, ukuran: 12 };
        return Promise.all([Q('pembinaan.agenda', pay, paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[1]; gambar(r[0], r[1]);
        });
      }

      function gambar(d, ref) {
        var rows = d.baris || [];
        var h = Kom.kepala('Pembinaan & Diklat SDM', 'Koordinasi agenda pembinaan, absensi QR terintegrasi, pelatihan Paket A/B, dan pemetaan sertifikasi guru TPA/TPQ.',
          boleh ? '<button type="button" class="btn btn-hijau" id="btn-agenda">+ Buat Agenda</button>' : '');
        h += tab('agenda');
        h += '<div class="grid-agenda">';
        if (!rows.length) {
          h += '<div class="kartu kosong-kartu"><div class="kosong"><div class="kosong-ikon">▦</div><strong>Belum ada agenda</strong><p>Klik «Buat Agenda» untuk menjadwalkan rapat, SPU, SKU, atau diklat.</p></div></div>';
        }
        rows.forEach(function (a, i) {
          var bln = NAMA_BULAN[(Number(String(a.tanggal).slice(5, 7)) || 1) - 1] || '';
          h += '<article class="kartu-agenda"><span class="agenda-jenis">' + esc(a.jenis || 'Agenda') + '</span><span class="agenda-tgl">📅 ' + esc(Kom.tgl(a.tanggal)) + '</span>' +
            '<h4>' + esc(a.judul || '-') + '</h4>' +
            '<p class="agenda-lokasi">📍 ' + esc(a.lokasi || '-') + '</p>' +
            '<div class="agenda-kaki"><span>👥 ' + (a.hadir || 0) + ' hadir</span>' +
            '<span class="agenda-aksi">' +
              (a.boleh_kelola ? '<a class="btn btn-kecil btn-hijau" href="#/presensi-kegiatan?jk=pembinaan&id=' + encodeURIComponent(a.id_agenda) + '">Kelola Presensi</a> ' : '') +
              (a.boleh_mandiri ? '<a class="btn btn-kecil btn-ghost" href="#/presensi-kegiatan?jk=pembinaan&id=' + encodeURIComponent(a.id_agenda) + '&mode=mandiri">Absen Mandiri</a> ' : '') +
              ((bolehKec || (bolehUnit && String(a.tingkat_kegiatan || '').toLowerCase() === 'unit' && String(a.id_unit) === String(me.id_unit || ''))) ? '<button type="button" class="btn btn-kecil btn-ghost" data-edit-agenda="' + i + '">✎</button>' : '') +
            '</span></div></article>';
        });
        h += '</div>';
        ctx.el.innerHTML = h;
        ctx.on('#btn-agenda', 'click', function () { bukaFormAgenda({}, 'tambah'); });
        ctx.on('[data-edit-agenda]', 'click', function (e, t) { bukaFormAgenda(rows[Number(t.getAttribute('data-edit-agenda'))], 'ubah'); });
      }

      function bukaFormAgenda(dataRow, mode) {
        dataRow = Object.assign({}, dataRow || {});
        if (!dataRow.tingkat_kegiatan) dataRow.tingkat_kegiatan = bolehUnit && !bolehKec ? 'unit' : 'kecamatan';
        if (dataRow.tingkat_kegiatan === 'unit' && !dataRow.id_unit && me.id_unit) dataRow.id_unit = me.id_unit;
        if (dataRow.tingkat_kegiatan !== 'unit' && !dataRow.id_kecamatan && me.id_kecamatan) dataRow.id_kecamatan = me.id_kecamatan;
        if (!dataRow.radius_m) dataRow.radius_m = 150;
        if (!dataRow.izin_qr_mandiri) dataRow.izin_qr_mandiri = 'Ya';
        if (!dataRow.izin_lokasi_mandiri) dataRow.izin_lokasi_mandiri = 'Ya';
        Kom.modal({ judul: mode === 'ubah' ? 'Ubah Agenda' : 'Buat Agenda', isi: Kom.form(FIELDS_AGENDA, dataRow), labelOk: 'Simpan Agenda',
          onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'pembinaan.agenda.simpan', form: FIELDS_AGENDA, idField: 'id_agenda', payloadSimpanLain: {}, pesanSimpan: 'Agenda tersimpan.' }, mode, dataRow, mk, me, function () { Kom.segar(); muat(true); });
          } });
      }
      return muat(false);
    }
  };

  /* ============== ABSENSI QR ============== */
  Halaman['absensi-qr'] = {
    muat: function (q) { return [['pembinaan.agenda', { q: '', hal: 1, ukuran: 20 }], ['ref.data', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var qId = (location.hash.split('?')[1] || '').replace(/^id=/, '');
      var st = { id: qId || '' };
      function muat(paksa) {
        return Promise.all([Q('pembinaan.agenda', { q: '', hal: 1, ukuran: 20 }, paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
          if (ctx.basi()) return;
          Kom.ref = r[1];
          var agendas = r[0].baris || [];
          if (!st.id && agendas.length) st.id = agendas[0].id_agenda;
          if (st.id) {
            Q('pembinaan.absensi', { id_agenda: st.id }, paksa ? { paksa: true } : undefined).then(function (ab) { if (!ctx.basi()) gambar(agendas, ab); });
          } else { gambar(agendas, null); }
        });
      }
      function gambar(agendas, ab) {
        var h = Kom.kepala('Pembinaan & Diklat SDM', 'Absensi QR kehadiran ustadz/ustadzah pada agenda pembinaan.');
        h += tab('absensi-qr');
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Pilih Agenda</h3></div><select id="ab-agenda" class="filter-pilih">' +
          agendas.map(function (a) { return '<option value="' + esc(a.id_agenda) + '"' + (a.id_agenda === st.id ? ' selected' : '') + '>' + esc(a.judul + ' — ' + Kom.tgl(a.tanggal)) + '</option>'; }).join('') +
          '</select></div>';
        if (!ab) { h += '<div class="kosong"><div class="kosong-ikon">▦</div><strong>Belum ada agenda</strong><p>Buat agenda dulu di tab Agenda Pertemuan.</p></div></div>'; ctx.el.innerHTML = h; return; }
        var a = ab.agenda || {};
        var qrKeg = qrKegiatanPembinaan_(a.id_agenda, a.token_absensi);
        h += '<div class="grid-3">' +
          '<section class="kartu"><h3>QR Kegiatan (absen mandiri)</h3><div class="qr-kotak" id="ab-qr-slot"></div>' +
          '<p class="meta"><strong>Kode:</strong> <code id="ab-qr-kode">' + esc(qrKeg) + '</code></p>' +
          '<p class="meta">Peserta pindai QR ini di menu Presensi Kegiatan → Absen mandiri, atau pakai GPS jika diaktifkan.</p>' +
          '<button type="button" class="btn btn-kecil btn-ghost" id="ab-salin-qr">Salin kode</button></section>' +
          '<div class="grid-2-kecil"><div class="mini-stat"><small>Total Hadir</small><strong>' + (ab.hadir || 0) + '</strong></div><div class="mini-stat"><small>Belum Hadir</small><strong>' + Math.max(0, (ab.total || 0) - (ab.hadir || 0)) + '</strong></div></div></section>' +
          '<section class="kartu" style="grid-column:span 2"><h3>Daftar Kehadiran Peserta</h3><div class="table-wrap"><table class="tabel"><thead><tr><th>Nama</th><th>Unit</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>' +
          (ab.baris || []).map(function (r, i) {
            return '<tr><td><strong>' + esc(r.nama) + '</strong><br><small>' + esc(r.nama_unit || '') + '</small></td><td>' + esc(r.nama_unit || '-') + '</td>' +
              '<td>' + Kom.badge(r.hadir ? 'Hadir' : 'Belum', r.hadir ? 'hijau' : 'amber') + '</td>' +
              '<td class="kolom-aksi"><button type="button" class="btn btn-kecil ' + (r.hadir ? 'btn-ghost' : 'btn-hijau') + '" data-hadir="' + i + '">' + (r.hadir ? 'Batalkan' : '✓ Tandai Hadir') + '</button></td></tr>';
          }).join('') + '</tbody></table></div></section></div></div>';
        ctx.el.innerHTML = h;
        var slotQr = ctx.el.querySelector('#ab-qr-slot');
        if (slotQr && typeof qrKegiatanPembinaan_ === 'function') muatQrKotak_(slotQr, qrKegiatanPembinaan_(a.id_agenda, a.token_absensi));
        ctx.on('#ab-salin-qr', 'click', function () {
          var k = qrKegiatanPembinaan_(a.id_agenda, a.token_absensi);
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(k).then(function () { Kom.toast('Kode QR kegiatan disalin.', 'sukses'); }).catch(function () { Kom.toast(k, 'info'); });
          else Kom.toast(k, 'info');
        });
        ctx.on('#ab-agenda', 'change', function (e, t) { st.id = t.value; muat(true); });
        ctx.on('[data-hadir]', 'click', function (e, t) {
          var r = ab.baris[Number(t.getAttribute('data-hadir'))];
          T('pembinaan.absensi.simpan', { id_agenda: st.id, id_sdm: r.id_sdm, hadir: !r.hadir }, { lengkap: true }).then(function () {
            Kom.toast(r.hadir ? 'Kehadiran dibatalkan.' : 'Kehadiran tercatat.'); Kom.segar(); muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }
      return muat(false);
    }
  };

  /* ============== PELATIHAN PAKET A/B ============== */
  var FIELDS_PEL = [
    { name: 'paket', label: 'Paket', type: 'select', opsi: [{ v: 'Paket A (Dasar)', t: 'Paket A (Dasar)' }, { v: 'Paket B (Lanjutan)', t: 'Paket B (Lanjutan)' }], wajib: true },
    { name: 'jadwal', label: 'Jadwal', type: 'date', wajib: true, def: window.hariIni ? hariIni() : '' },
    { name: 'lokasi', label: 'Lokasi', lebar: true },
    { name: 'id_pengajar', label: 'Pengajar', type: 'select', opsi: function (ref) { return Kom.opsiSdm(ref); } }
  ];
  Halaman.pelatihan = {
    muat: function () {
      return [
        ['pembinaan.pelatihan', { q: '', hal: 1, ukuran: 20 }],
        ['pembinaan.peserta', { q: '', hal: 1, ukuran: 25 }],
        ['pembinaan.statusguru', {}],
        ['ref.data', {}]
      ];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var boleh = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;
      return Promise.all([Q('pembinaan.pelatihan', { q: '', hal: 1, ukuran: 20 }), Q('pembinaan.peserta', { q: '', hal: 1, ukuran: 25 }), Q('pembinaan.statusguru', {}), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        Kom.ref = r[3]; gambar(r[0], r[1], r[2]);
      });
      function gambar(d, ps, sg) {
        var pel = d.baris || [];
        var h = Kom.kepala('Pembinaan & Diklat SDM', 'Progres kurikulum diklat berjenjang Ustadz/Ustadzah Kota Tarakan.', boleh ? '<button type="button" class="btn btn-hijau" id="btn-pel">+ Tambah Pelatihan</button>' : '');
        h += tab('pelatihan');
        h += '<div class="grid-2"><section class="kartu kartu-emas"><h3>Pelatihan Paket A & B</h3>';
        var paket = { 'Paket A': { lulus: 0, total: 0 }, 'Paket B': { lulus: 0, total: 0 } };
        (ps.baris || []).forEach(function (p) {
          var k = String(p.paket || '').indexOf('Paket B') >= 0 ? 'Paket B' : 'Paket A';
          paket[k].total++; if (String(p.status || '').toLowerCase() === 'lulus') paket[k].lulus++;
        });
        ['Paket A', 'Paket B'].forEach(function (k) {
          var v = paket[k], pct = v.total ? Math.round(v.lulus / v.total * 100) : 0;
          h += '<div class="progres-paket"><div><strong>Diklat ' + k + (k === 'Paket A' ? ' (Dasar)' : ' (Lanjutan)') + '</strong><span>' + pct + '%</span></div><div class="track"><i style="width:' + pct + '%"></i></div><small>' + v.lulus + ' dari ' + v.total + ' peserta lulus evaluasi</small></div>';
        });
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Nama Peserta</th><th>Unit TPA/TPQ</th><th>Program</th><th>Status</th></tr></thead><tbody>' +
          (ps.baris || []).slice(0, 8).map(function (p) {
            return '<tr><td><strong>' + esc(p.nama_sdm || '-') + '</strong></td><td>' + esc(p.nama_unit || '-') + '</td><td>' + esc(p.paket || '-') + '</td><td>' + Kom.status(p.status || 'Berjalan') + '</td></tr>';
          }).join('') + ((ps.baris || []).length ? '' : '<tr><td colspan="4" class="kosong">Belum ada peserta diklat.</td></tr>') + '</tbody></table></div></section>';
        h += '<section class="kartu"><h3>Status Guru</h3><div class="daftar-guru">' +
          (sg.baris || []).slice(0, 6).map(function (g) {
            return '<div class="guru-baris"><div><strong>' + esc(g.nama) + '</strong><small>' + esc(g.nama_unit || '-') + '</small></div><div class="chip-sert">' +
              (g.sertifikasi && g.sertifikasi.length ? g.sertifikasi.map(function (s) { return '<span class="badge-pill ' + (String(s.status).toLowerCase() === 'lulus' ? 'hijau' : 'amber') + '">' + esc(s.paket) + ' ' + (String(s.status).toLowerCase() === 'lulus' ? '✓' : '…') + '</span>'; }).join('') : '<span class="badge-pill">Belum ada</span>') +
              '</div></div>';
          }).join('') + '</div></section></div>';
        h += '<div class="kartu" style="margin-top:16px"><h3>Jadwal Pelatihan</h3><div class="table-wrap"><table class="tabel"><thead><tr><th>Paket</th><th>Jadwal</th><th>Lokasi</th><th>Pengajar</th></tr></thead><tbody>' +
          pel.map(function (x) { return '<tr><td><strong>' + esc(x.paket) + '</strong></td><td>' + Kom.tgl(x.jadwal) + '</td><td>' + esc(x.lokasi || '-') + '</td><td>' + esc(x.nama_pengajar || '-') + '</td></tr>'; }).join('') +
          (pel.length ? '' : '<tr><td colspan="4" class="kosong">Belum ada jadwal pelatihan.</td></tr>') + '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('#btn-pel', 'click', function () {
          Kom.modal({ judul: 'Tambah Pelatihan', isi: Kom.form(FIELDS_PEL, {}), labelOk: 'Simpan', onOk: function (form, mk) {
            mk.form = form;
            Kom.simpanModal({ simpan: 'pembinaan.pelatihan.simpan', form: FIELDS_PEL, idField: 'id_pelatihan', payloadSimpanLain: {}, pesanSimpan: 'Pelatihan tersimpan.' }, 'tambah', {}, mk, me, function () { Kom.segar(); Router.navigasi('pelatihan'); });
          } });
        });
      }
    }
  };

  /* ============== STATUS GURU ============== */
  Halaman['status-guru'] = {
    muat: function () { return [['pembinaan.statusguru', {}], ['ref.data', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      return Promise.all([Q('pembinaan.statusguru', {}), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        Kom.ref = r[1];
        var rows = (r[0] && r[0].baris) || [];
        var h = Kom.kepala('Pembinaan & Diklat SDM', 'Rekapitulasi sertifikasi SPU, SKU, Paket A & B.');
        h += tab('status-guru');
        h += '<div class="kartu"><h3>Status Guru — Sertifikasi</h3><div class="daftar-guru">' +
          rows.map(function (g) {
            return '<div class="guru-baris"><div><strong>' + esc(g.nama) + '</strong><small>' + esc(g.nama_unit || '-') + '</small></div><div class="chip-sert">' +
              (g.sertifikasi && g.sertifikasi.length ? g.sertifikasi.map(function (s) { return Kom.badge(s.paket, String(s.status).toLowerCase() === 'lulus' ? 'hijau' : 'amber'); }).join('') : '<span class="badge-pill">Belum ada</span>') +
              '</div></div>';
          }).join('') + (rows.length ? '' : '<div class="kosong">Belum ada data guru.</div>') + '</div></div>';
        ctx.el.innerHTML = h;
      });
    }
  };
})();

/** Master Data & Wilayah — tab Wilayah / Unit / Ustadz-ah / Santri */
function tabMaster_(aktif) {
  var tab = [['wilayah', 'Wilayah'], ['unit', 'Unit TKA/TPA'], ['ustadz', 'Ustadz/ah'], ['santri', 'Data Santri']];
  return '<div class="tab-pill">' + tab.map(function (t) {
    return '<a class="tab-tombol' + (t[0] === aktif ? ' aktif' : '') + '" href="#/' + t[0] + '">' + t[1] + '</a>';
  }).join('') + '</div>';
}

Halaman.master = { render: function () { location.hash = '#/wilayah'; } };
Halaman.sdm = { render: function () { location.hash = '#/ustadz'; } };

/**
 * Aksi baris "Hapus" — hanya Super Admin.
 * Backend menolak bila data masih dipakai (mis. unit masih punya ustadz/santri).
 */
/** Guru keluar — nonaktifkan saja (tanpa hapus baris SDM). */
function nonaktifkanUstadz_() {
  return {
    label: 'Nonaktifkan', kelas: 'btn-ghost',
    tampil: function (r, me) {
      if (!me || ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) < 0) return false;
      return String((r && r.status_aktif) || 'Aktif').toLowerCase() === 'aktif';
    },
    konfirmasi: function (r) {
      return 'Tandai "' + (r.nama || '') + '" sebagai sudah tidak aktif?\n\nData tidak dihapus dari sistem. Untuk merapikan nomor induk yang terlewat, gunakan tombol Reset nomor induk.';
    },
    aksi: 'master.sdm.nonaktifkan',
    payload: function (r) { return { id_sdm: r.id_sdm }; },
    pesan: function () { return 'Ustadz/ah ditandai sudah tidak aktif.'; }
  };
}

function hapusMaster_(tab, idField, label) {
  return {
    label: 'Hapus', kelas: 'btn-ghost',
    tampil: function (r, me) { return !!(me && me.role === 'super_admin'); },
    konfirmasi: function (r) {
      return 'Hapus permanen ' + label + ' "' + (r.nama || r.nama_unit || r.nama_kecamatan || r.nomor_unit || '') + '"?\n\n' +
        'Tindakan ini tidak dapat dibatalkan. Jika data masih dipakai di modul lain, sistem akan menolak dan menyarankan menonaktifkan saja.';
    },
    aksi: 'master.hapus',
    payload: function (r) { return { tab: tab, idField: idField, id: r[idField] }; },
    pesan: function () { return label + ' dihapus.'; }
  };
}

/* —— Wilayah —— */
Kom.crud({
  id: 'wilayah', judul: 'Master Data & Wilayah', namaItem: 'Wilayah', cari: 'Cari kecamatan / koordinator…',
  sub: 'Pengelolaan data wilayah kecamatan, unit TKA/TPA/TPQ, SDM pengajar, dan santri se-Kota Tarakan.',
  aksi: 'master.wilayah.list', simpan: 'master.wilayah.simpan',
  bolehTambah: function (me) { return me.role === 'super_admin' || me.role === 'pengurus_kota'; },
  aksiBaris: [hapusMaster_('Wilayah', 'id_kecamatan', 'Kecamatan')],
  kolom: [
    { key: 'kode', label: 'Kode', lebar: '90px', render: function (r) { return Kom.badge(r.kode || '-', 'biru'); } },
    { key: 'nama_kecamatan', label: 'Kecamatan', render: function (r) { return '<strong>' + esc(r.nama_kecamatan) + '</strong>'; } },
    { key: 'koordinator', label: 'Koordinator', render: function (r) { return esc(r.koordinator || '-'); } },
    { key: 'status', label: 'Status', render: function (r) { return Kom.status(r.status || 'Aktif'); } }
  ],
  form: [
    { name: 'nama_kecamatan', label: 'Nama Kecamatan', wajib: true },
    { name: 'kode', label: 'Kode (mis. TMR)', placeholder: 'TMR' },
    { name: 'koordinator', label: 'Koordinator' },
    { name: 'kontak', label: 'Kontak' },
    { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Aktif', t: 'Aktif' }, { v: 'Nonaktif', t: 'Nonaktif' }], def: 'Aktif' }
  ],
  atas: function () { return tabMaster_('wilayah'); },
  idField: 'id_kecamatan'
});

/* —— Unit TKA/TPA —— */
Kom.crud({
  id: 'unit', judul: 'Master Data & Wilayah', namaItem: 'Unit', cari: 'Cari nama unit / kepala / no. SK…', tambah: 'Tambah Unit',
  sub: 'Data unit TKA/TPA/TPQ se-Kota Tarakan beserta kepala unit dan nomor SK.',
  aksi: 'master.unit.list', simpan: 'master.unit.simpan',
  bolehTambah: function (me) { return ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0; },
  payloadList: function (me) { return {}; },
  filter: Kom.filterKecCrud,
  aksiBaris: [hapusMaster_('Unit', 'id_unit', 'Unit')],
  kolom: [
    { key: 'nomor_unit', label: 'No. Unit', lebar: '110px', render: function (r) { return r.nomor_unit ? '<strong>' + esc(r.nomor_unit) + '</strong>' : '<span class="meta">—</span>'; } },
    { key: 'nama_unit', label: 'Nama Unit', render: function (r) { return '<strong>' + esc(r.nama_unit) + '</strong><br><small>' + esc(r.alamat || '') + '</small>'; } },
    { key: 'id_kecamatan', label: 'Kecamatan', render: function (r, pm) { return Kom.badge(pm.kec[r.id_kecamatan] || r.id_kecamatan || '-', 'biru'); } },
    { key: 'jenis', label: 'Jenis', render: function (r) { return Kom.badge(r.jenis || '-', 'amber'); } },
    { key: 'nomor_sk', label: 'No. SK', render: function (r) { return esc(r.nomor_sk || '-'); } },
    { key: 'kepala_unit', label: 'Kepala Unit', render: function (r) { return esc(r.kepala_unit || '-'); } },
    { key: 'status', label: 'Status', render: function (r) { return Kom.status(r.status || 'Aktif'); } }
  ],
  form: [
    { name: 'nomor_unit', label: 'Nomor Unit', wajib: true, placeholder: 'mis. 001/TKA-TPA/2026 atau U-001' },
    { name: 'nama_unit', label: 'Nama Unit', wajib: true, placeholder: 'mis. TPA Al-Falah' },
    { name: 'id_kecamatan', label: 'Kecamatan', type: 'select', opsi: function (ref) { return Kom.opsiKec(ref); }, wajib: true },
    { name: 'jenis', label: 'Jenis', type: 'select', opsi: [{ v: 'TKA', t: 'TKA' }, { v: 'TPA', t: 'TPA' }, { v: 'TPQ', t: 'TPQ' }, { v: 'TQA', t: 'TQA' }], wajib: true, def: 'TPA' },
    { name: 'nomor_sk', label: 'Nomor SK' },
    { name: 'nomor_statistik', label: 'Nomor Statistik' },
    { name: 'kepala_unit', label: 'Kepala Unit' },
    { name: 'kontak', label: 'Kontak' },
    { name: 'alamat', label: 'Alamat', lebar: true },
    { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Aktif', t: 'Aktif' }, { v: 'Nonaktif', t: 'Nonaktif' }, { v: 'Cabang', t: 'Cabang' }], def: 'Aktif' }
  ],
  atas: function (res, me, ref, pm, st) {
    return tabMaster_('unit') + Kom.gridKec(ref, { metrik: 'unit', aktif: st && st.filter });
  },
  idField: 'id_unit'
});

/* —— Ustadz/ah (data SDM / Guru) —— */
Kom.crud({
  id: 'ustadz', judul: 'Master Data & Wilayah', namaItem: 'Ustadz/ah', cari: 'Cari nama / nomor induk / jabatan / unit…', tambah: 'Tambah Ustadz/ah',
  sub: 'Data Ustadz/ah pengajar unit TKA/TPA/TPQ. Guru yang keluar cukup dinonaktifkan (bukan dihapus). Reset nomor induk per kecamatan bila ada nomor yang terlewat.',
  aksi: 'master.sdm.list', simpan: 'master.sdm.simpan',
  bolehTambah: function (me) { return ['super_admin', 'pengurus_kota', 'supervisi_kec', 'kepala_unit', 'admin_unit'].indexOf(me.role) >= 0; },
  filter: Kom.filterKecCrud,
  aksiBaris: [nonaktifkanUstadz_()],
  ocr: true,
  tombolAtas: function (me) {
    if (!me || ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) < 0) return '';
    return '<button type="button" class="btn btn-ghost" id="btn-reset-niu" title="Penomoran ulang NIU per kecamatan">↻ Reset nomor induk</button>';
  },
  pasang: function (ctx, api) {
    ctx.on('#btn-reset-niu', 'click', function () {
      var st = api.st;
      var me = api.me;
      var idKec = st.filter || (me.id_kecamatan || '');
      if (!idKec) {
        Kom.toast('Pilih kecamatan dulu (klik kartu kecamatan di atas tabel).', 'info');
        return;
      }
      T('master.sdm.reset_nomor.preview', { id_kecamatan: idKec }, { lengkap: true }).then(function (pv) {
        var d = pv.data || {};
        var baris = d.baris || [];
        if (!baris.length) {
          Kom.toast('Tidak ada data ustadz/ah di kecamatan ini.', 'info');
          return;
        }
        var tabel = '<p><strong>' + esc(d.nama_kecamatan || idKec) + '</strong> — ' + baris.length + ' orang, ' +
          (d.akan_diubah || 0) + ' nomor akan berubah.</p>' +
          '<p class="meta">Urutan: aktif dulu, lalu sudah tidak aktif; di dalamnya diurut nama. Riwayat presensi lama tetap menyimpan nomor lama.</p>' +
          '<div class="table-wrap impor-galat" style="max-height:220px"><table class="tabel"><thead><tr><th>Nama</th><th>Status</th><th>Lama</th><th>Baru</th></tr></thead><tbody>' +
          baris.slice(0, 80).map(function (b) {
            return '<tr><td>' + esc(b.nama) + '</td><td>' + esc(b.status_aktif) + '</td><td><code>' + esc(b.nomor_lama || '—') + '</code></td><td><code>' + esc(b.nomor_baru) + '</code></td></tr>';
          }).join('') +
          (baris.length > 80 ? '<tr><td colspan="4" class="meta">…dan ' + (baris.length - 80) + ' baris lainnya</td></tr>' : '') +
          '</tbody></table></div>' +
          '<label class="impor-cek" style="margin-top:12px"><input type="checkbox" id="reset-niu-ok"/> Saya mengerti nomor induk akan diubah sesuai pratinjau.</label>';
        Kom.modal({
          judul: 'Reset nomor induk ustadz/ah',
          isi: tabel,
          labelOk: 'Jalankan reset',
          onOk: function (form, mk) {
            var ok = form.querySelector('#reset-niu-ok');
            if (!ok || !ok.checked) {
              mk.galat('Centang konfirmasi terlebih dahulu.');
              return false;
            }
            mk.tutup();
            T('master.sdm.reset_nomor.jalankan', { id_kecamatan: idKec, konfirmasi: true }, { lengkap: true }).then(function (r) {
              var x = r.data || {};
              Kom.toast('Reset selesai: ' + (x.diubah || 0) + ' nomor diperbarui (' + (x.kode_kecamatan || '') + ').');
              Kom.segar();
              api.muat();
            }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
          }
        });
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
    });
  },
  kolom: [
    { key: 'nomor_induk', label: 'No. Induk', lebar: '110px', render: function (r) { return r.nomor_induk ? '<strong>' + esc(r.nomor_induk) + '</strong>' : '<span class="meta">—</span>'; } },
    { key: 'nama', label: 'Nama Ustadz/ah', render: function (r) { return '<strong>' + esc(r.nama) + '</strong>' + (r.telepon ? '<br><small>' + esc(r.telepon) + '</small>' : ''); } },
    { key: 'jenis', label: 'Jenis', render: function (r) { return Kom.badge(r.jenis || 'Ustadz-ah', 'biru'); } },
    { key: 'jabatan', label: 'Jabatan', render: function (r) { return r.jabatan ? Kom.badge(r.jabatan, 'amber') : '<span class="meta">—</span>'; } },
    { key: 'label_syahadah', label: 'Label Syahadah', render: function (r) { return r.label_syahadah ? Kom.badge(r.label_syahadah, 'hijau') : '<span class="meta">—</span>'; } },
    { key: 'id_kecamatan', label: 'Kecamatan', render: function (r, pm) { return Kom.badge(r.nama_kecamatan || pm.kec[r.id_kecamatan] || '-', 'biru'); } },
    { key: 'id_unit', label: 'Unit', render: function (r, pm) { return esc(r.nama_unit || pm.unit[r.id_unit] || '-'); } },
    { key: 'email', label: 'Email', render: function (r) { return esc(r.email || '-'); } },
    { key: 'status_aktif', label: 'Status', render: function (r) {
      var s = String(r.status_aktif || 'Aktif');
      var label = s.toLowerCase() === 'nonaktif' ? 'Sudah tidak aktif' : s;
      return Kom.status(label);
    } }
  ],
  form: [
    { name: 'nama', label: 'Nama Lengkap Ustadz/ah', wajib: true, lebar: true, placeholder: 'mis. Ust. H. Ahmad Fauzi' },
    { name: 'nomor_induk', label: 'Nomor Induk Ustadz/ah', placeholder: 'Kosongkan = otomatis (NIU-TMR-0001)' },
    { name: 'jenis', label: 'Jenis', type: 'select', opsi: [{ v: 'Ustadz-ah', t: 'Ustadz-ah' }, { v: 'Pengurus', t: 'Pengurus' }, { v: 'Munaqish', t: 'Munaqish' }, { v: 'Kepala Unit', t: 'Kepala Unit' }], wajib: true, def: 'Ustadz-ah' },
    { name: 'jabatan', label: 'Jabatan / Label Tambahan', type: 'select', opsi: [{ v: '', t: '— Tidak ada —' }, { v: 'Kepala Unit', t: 'Kepala Unit' }, { v: 'Admin Unit', t: 'Admin Unit' }, { v: 'Supervisi Kecamatan', t: 'Supervisi Kecamatan' }, { v: 'Pengurus Kota', t: 'Pengurus Kota' }, { v: 'Munaqish', t: 'Munaqish' }, { v: 'Pengajar', t: 'Pengajar' }] },
    { name: 'id_unit', label: 'Unit', type: 'select', opsi: function (ref) { return Kom.opsiUnit(ref); } },
    { name: 'telepon', label: 'Telepon / HP / WA' },
    { name: 'email', label: 'Email (untuk akun login Google)', type: 'email', lebar: true, placeholder: 'nama@gmail.com' },
    { name: 'status_aktif', label: 'Status', type: 'select', opsi: [{ v: 'Aktif', t: 'Aktif' }, { v: 'Nonaktif', t: 'Sudah tidak aktif' }], def: 'Aktif' }
  ],
  atas: function (res, me, ref, pm, st) {
    return tabMaster_('ustadz') + Kom.gridKec(ref, { metrik: 'sdm', aktif: st && st.filter });
  },
  idField: 'id_sdm'
});

/* —— Santri —— */
Kom.crud({
  id: 'santri', judul: 'Master Data & Wilayah', namaItem: 'Santri', cari: 'Cari nama / NIS / wali…', tambah: 'Tambah Santri',
  sub: 'Data santri aktif unit TKA/TPA/TPQ se-Kota Tarakan.',
  aksi: 'master.santri.list', simpan: 'master.santri.simpan',
  filter: Kom.filterKecCrud,
  aksiBaris: [hapusMaster_('Santri', 'id_santri', 'Santri')],
  ocr: true,
  kolom: [
    { key: 'nis', label: 'NIS' },
    { key: 'nama', label: 'Nama', render: function (r) { return '<strong>' + esc(r.nama) + '</strong><br><small>' + esc(r.nama_wali || '') + '</small>'; } },
    { key: 'level', label: 'Level', render: function (r) { return Kom.badge(r.level || '-', 'biru'); } },
    { key: 'id_kecamatan', label: 'Kecamatan', render: function (r, pm) { return Kom.badge(r.nama_kecamatan || pm.kec[r.id_kecamatan] || '-', 'biru'); } },
    { key: 'id_unit', label: 'Unit', render: function (r, pm) { return esc(pm.unit[r.id_unit] || '-'); } },
    { key: 'status', label: 'Status', render: function (r) { return Kom.status(r.status || 'Aktif'); } }
  ],
  form: [
    { name: 'nama', label: 'Nama Santri', wajib: true, lebar: true },
    { name: 'nis', label: 'NIS (kosongkan = otomatis per kecamatan, mis. NIS-TMR-0001)' },
    { name: 'jenis_kelamin', label: 'Jenis Kelamin', type: 'select', opsi: [{ v: 'L', t: 'Laki-laki' }, { v: 'P', t: 'Perempuan' }] },
    { name: 'tanggal_lahir', label: 'Tanggal Lahir', type: 'date' },
    { name: 'id_unit', label: 'Unit', type: 'select', opsi: function (ref) { return Kom.opsiUnit(ref); }, wajib: true },
    { name: 'level', label: 'Level', type: 'select', opsi: function (ref) { return Kom.opsiLevel(ref); } },
    { name: 'nama_wali', label: 'Nama Wali' },
    { name: 'kontak_wali', label: 'Kontak Wali' },
    { name: 'status', label: 'Status', type: 'select', opsi: [{ v: 'Aktif', t: 'Aktif' }, { v: 'Lulus', t: 'Lulus' }, { v: 'Keluar', t: 'Keluar' }], def: 'Aktif' }
  ],
  atas: function (res, me, ref, pm, st) {
    return tabMaster_('santri') + Kom.gridKec(ref, { metrik: 'santri', aktif: st && st.filter });
  },
  idField: 'id_santri'
});

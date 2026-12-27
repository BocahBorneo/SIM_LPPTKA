/** Komponen UI bersama: modal, form, tabel, toast, halaman CRUD generik */
var Kom = {
  ref: null,
  /** Payload awal + filter kecamatan supervisi (selaras router muat & render). */
  payKecAwal: function (pay) {
    pay = pay || {};
    var me = (typeof Sesi !== 'undefined' && Sesi.me && Sesi.me()) || {};
    if (!pay.id_kecamatan && me.role === 'supervisi_kec' && me.id_kecamatan) {
      pay.id_kecamatan = String(me.id_kecamatan);
    }
    return pay;
  },

  rp: function (n) { return Grafik.fmtRp(n); },
  angka: function (n) { return (Number(n) || 0).toLocaleString('id-ID'); },

  tgl: function (s) {
    if (!s) return '-';
    var str = String(s);
    var bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}:\d{2}))?/.exec(str);
    if (!m) return str;
    var out = parseInt(m[3], 10) + ' ' + bln[parseInt(m[2], 10) - 1] + ' ' + m[1];
    return m[4] ? out + ' · ' + m[4] : out;
  },

  badge: function (teks, warna) {
    return '<span class="badge-pill ' + (warna || 'biru') + '">' + esc(teks || '-') + '</span>';
  },

  warnaStatus: function (t) {
    t = String(t || '').toLowerCase();
    if (/(aktif|lunas|valid|lulus|hadir|terbit|sesuai|selesai|disetujui)^/.test(t) || /^(ya|aktif|lunas|valid|lulus|hadir|terbit|selesai|disetujui)$/.test(t)) return 'hijau';
    if (/(menunggu|diajukan|dijadwalkan|dinilai|berjalan|divalidasi|ringan|sakit|proses|review|perlu)/.test(t)) return 'amber';
    if (/(kritis|ditolak|gagal|nonaktif|alpa|tidak|batal|merah)/.test(t)) return 'merah';
    return 'biru';
  },

  status: function (teks) { return Kom.badge(teks, Kom.warnaStatus(teks)); },

  tabs: function (aktif, daftar) {
    return '<div class="tab-pill">' + daftar.map(function (t) {
      return '<a class="tab-tombol' + (t[0] === aktif ? ' aktif' : '') + '" href="#/' + t[0] + '">' + esc(t[1]) + '</a>';
    }).join('') + '</div>';
  },

  menuDariBoot: function () {
    var b = {};
    if (typeof Sesi !== 'undefined') {
      b = (Sesi.bootTersimpan && Sesi.bootTersimpan()) || Sesi.boot || {};
    }
    return b.menu || [];
  },

  menuAda: function (id) {
    /* Halaman turunan (cetak / editor template / studio) ikut izin menu induknya. */
    var INDUK = { 'doc-cetak': 'doc-arsip', 'doc-naskah': 'doc-arsip', 'sh-studio-sertifikat': 'sh-sertifikat' };
    if (INDUK[id]) id = INDUK[id];
    var found = false;
    Kom.menuDariBoot().forEach(function (m) {
      if (m.id === id) found = true;
      if (m.anak) m.anak.forEach(function (a) { if (a.id === id) found = true; });
    });
    return found;
  },

  /** Tab sub-menu: hanya tautan yang ada di menu boot (sesuai RBAC). */
  tabsMenu: function (aktif, daftar) {
    var saring = daftar.filter(function (t) { return Kom.menuAda(t[0]); });
    if (!saring.length) return '';
    return Kom.tabs(aktif, saring);
  },

  kepala: function (judul, sub, kanan, kanan2) {
    var isiKanan = [kanan, kanan2].filter(function (x) { return x; }).join('');
    return '<div class="hal-header"><div class="hal-kiri"><h1>' + esc(judul) + '</h1><div class="hal-divider"></div>' +
      (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div><div class="hal-kanan">' + isiKanan + '</div></div>';
  },

  kartuKpi: function (items) {
    return '<div class="grid-kpi">' + items.map(function (k) {
      return '<div class="kpi-kartu ' + (k.kelas || '') + '"><div class="kpi-kartu-atas"><small>' + esc(k.label) + '</small>' +
        '<span class="kpi-kartu-ikon">' + (k.ikon || '◆') + '</span></div>' +
        '<strong>' + (k.nilai || '-') + '</strong>' +
        (k.catatan ? '<span class="kpi-kartu-catatan">' + k.catatan + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  },

  peta: function (ref) {
    ref = ref || Kom.ref || { wilayah: [], unit: [], sdm: [], level: [] };
    var p = { unit: {}, unitKec: {}, unitJenis: {}, kec: {}, sdm: {}, sdmUnit: {}, level: ref.level || [] };
    (ref.wilayah || []).forEach(function (r) { p.kec[r.id_kecamatan] = r.nama; });
    (ref.unit || []).forEach(function (r) {
      p.unit[r.id_unit] = r.nama;
      p.unitKec[r.id_unit] = r.id_kecamatan;
      p.unitJenis[r.id_unit] = r.jenis;
    });
    (ref.sdm || []).forEach(function (r) { p.sdm[r.id_sdm] = r.nama; p.sdmUnit[r.id_sdm] = r.id_unit; });
    return p;
  },

  opsiKec: function (ref) { return ((ref && ref.wilayah) || []).map(function (r) { return { v: r.id_kecamatan, t: r.nama }; }); },

  opsiFilterKec: function (ref, me) {
    var o = [{ v: '', t: 'Semua kecamatan' }].concat(Kom.opsiKec(ref));
    if (!me) return o;
    if (me.role === 'supervisi_kec' && me.id_kecamatan) {
      return o.filter(function (x) { return !x.v || String(x.v) === String(me.id_kecamatan); });
    }
    if (['kepala_unit', 'admin_unit', 'ustadz', 'wali', 'munaqish'].indexOf(me.role) >= 0 && me.id_kecamatan) {
      return o.filter(function (x) { return !x.v || String(x.v) === String(me.id_kecamatan); });
    }
    return o;
  },

  logo: function (kelas) {
    var url = (window.CONFIG && CONFIG.APP_LOGO_URL) || '';
    if (!url) return '<span aria-hidden="true">☪</span>';
    return '<img class="logo-img' + (kelas ? ' ' + kelas : '') + '" src="' + esc(url) + '" alt="Logo LPPTKA-BKPRMI" loading="lazy" referrerpolicy="no-referrer"/>';
  },

  /** Kartu ringkas per kecamatan — klik = filter daftar (butuh cfg.filter di crud). */
  gridKec: function (ref, opts) {
    opts = opts || {};
    var metrik = opts.metrik || 'unit';
    var aktif = opts.aktif || '';
    var rk = (ref && ref.rekap_kec) || {};
    var list = (ref && ref.wilayah) || [];
    var label = metrik === 'sdm' ? 'Ustadz/ah' : (metrik === 'santri' ? 'Santri' : 'Unit');
    if (!list.length) return '';
    return '<div class="grid-kec no-print">' + list.map(function (w) {
      var id = w.id_kecamatan;
      var n = (rk[id] && rk[id][metrik]) || 0;
      var sel = String(aktif) === String(id) ? ' aktif' : '';
      return '<button type="button" class="kartu-kec' + sel + '" data-kec="' + esc(id) + '" title="Tampilkan ' + esc(label) + ' ' + esc(w.nama) + '">' +
        '<dt>Kecamatan</dt><dd>' + esc(w.nama) + '</dd>' +
        '<div class="kartu-kec-garis"></div>' +
        '<small>' + esc(w.kode || '') + '</small>' +
        '<p class="kartu-kec-jumlah"><strong>' + Kom.angka(n) + '</strong> <span>' + label + '</span></p></button>';
    }).join('') + '</div>';
  },

  filterKecCrud: {
    kunci: 'id_kecamatan',
    def: function (me) { return (me && me.role === 'supervisi_kec' && me.id_kecamatan) ? String(me.id_kecamatan) : ''; },
    opsi: function (ref, me) { return Kom.opsiFilterKec(ref, me); }
  },
  opsiUnit: function (ref) {
    var w = (ref && ref.wilayah) || [];
    return ((ref && ref.unit) || []).map(function (r) {
      var k = w.filter(function (x) { return x.id_kecamatan === r.id_kecamatan; })[0];
      return { v: r.id_unit, t: (r.nomor_unit ? '[' + r.nomor_unit + '] ' : '') + r.nama + (k ? ' — ' + k.nama : '') };
    });
  },
  opsiSdm: function (ref) {
    var pm = Kom.peta(ref);
    return ((ref && ref.sdm) || []).map(function (r) { return { v: r.id_sdm, t: r.nama + (r.jabatan ? ' (' + r.jabatan + ')' : '') + (pm.unit[r.id_unit] ? ' — ' + pm.unit[r.id_unit] : '') }; });
  },
  opsiLevel: function (ref) { return ((ref && ref.level) || []).map(function (l) { return { v: l, t: l }; }); },

  bidang: function (f, val) {
    val = (val === undefined || val === null) ? '' : val;
    var inp, opsi;
    if (f.type === 'select') {
      opsi = (typeof f.opsi === 'function' ? f.opsi(Kom.ref) : f.opsi) || [];
      inp = '<select name="' + f.name + '"' + (f.wajib ? ' required' : '') + '><option value="">— Pilih —</option>' +
        opsi.map(function (o) {
          return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(val) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
        }).join('') + '</select>';
    } else if (f.type === 'textarea') {
      inp = '<textarea name="' + f.name + '" rows="' + (f.rows || 3) + '"' + (f.wajib ? ' required' : '') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + '>' + esc(val) + '</textarea>';
    } else {
      inp = '<input name="' + f.name + '" type="' + (f.type || 'text') + '" value="' + esc(val) + '"' +
        (f.wajib ? ' required' : '') + (f.min !== undefined ? ' min="' + f.min + '"' : '') +
        (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') +
        (f.type === 'number' ? ' step="any"' : '') + (f.readonly ? ' readonly' : '') + '/>';
    }
    return '<label class="bidang' + (f.lebar ? ' lebar' : '') + '"><span>' + esc(f.label || f.name) + (f.wajib ? ' *' : '') + '</span>' + inp + '</label>';
  },

  form: function (fields, data) {
    data = data || {};
    return '<div class="form-grid">' + fields.map(function (f) {
      if (f.tampil && !f.tampil(data)) return '';
      return Kom.bidang(f, data[f.name] !== undefined ? data[f.name] : (f.def !== undefined ? f.def : ''));
    }).join('') + '</div>';
  },

  modal: function (o) {
    /* Tutup modal lama bila ada (cegah tumpukan dari handler ganda). */
    document.querySelectorAll('.modal-latar').forEach(function (m) { if (m.parentNode) m.parentNode.removeChild(m); });
    var lay = document.createElement('div');
    lay.className = 'modal-latar';
    lay.innerHTML = '<div class="modal-kotak" role="dialog" aria-modal="true">' +
      '<div class="modal-kepala"><h3>' + esc(o.judul || 'Form') + '</h3><button type="button" class="modal-x" data-tutup aria-label="Tutup">×</button></div>' +
      '<form class="modal-isi" novalidate>' + (o.isi || '') +
      '<div class="modal-galat"></div>' +
      '<div class="modal-aksi"><button type="button" class="btn btn-ghost" data-tutup>Batal</button>' +
      '<button type="submit" class="btn btn-hijau">' + esc(o.labelOk || 'Simpan') + '</button></div></form></div>';
    document.body.appendChild(lay);
    var form = lay.querySelector('form');
    var tutupDipanggil = false;
    function tutup() {
      if (tutupDipanggil) return;
      tutupDipanggil = true;
      document.removeEventListener('keydown', onKey);
      if (lay.parentNode) lay.parentNode.removeChild(lay);
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); tutup(); }
    }
    document.addEventListener('keydown', onKey);
    lay.querySelectorAll('[data-tutup]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        tutup();
      });
    });
    lay.addEventListener('click', function (e) {
      if (e.target === lay) tutup();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (o.onOk) {
        var hasil = o.onOk(form, { tutup: tutup, galat: function (m) { var g = lay.querySelector('.modal-galat'); if (g) g.textContent = m || ''; } });
        if (hasil === false) tutupDipanggil = false;
      }
    });
    return { lay: lay, form: form, tutup: tutup };
  },

  toast: function (pesan, jenis) {
    var t = document.createElement('div');
    t.className = 'toast ' + (jenis || 'sukses');
    t.textContent = pesan;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('hilang'); }, 2600);
    setTimeout(function () { t.remove(); }, 3000);
  },

  /** Ganti isi halaman tanpa melepas fokus/kursor kotak cari dan posisi gulir (mencegah input "lompat"). */
  gantiIsi: function (el, html) {
    if (!el) return;
    var aktif = document.activeElement;
    var dalam = !!(aktif && aktif !== el && el.contains && el.contains(aktif));
    var fokus = dalam && aktif.id ? aktif.id : '';
    var nilai = null, selA = null, selB = null;
    if (fokus) {
      try {
        if ('value' in aktif) nilai = aktif.value;
        selA = aktif.selectionStart; selB = aktif.selectionEnd;
      } catch (x) {}
    }
    var gulir = window.pageYOffset || document.documentElement.scrollTop || 0;
    el.innerHTML = html;
    if (fokus) {
      var baru = null;
      try { baru = el.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(fokus) : fokus)); } catch (x) {}
      if (baru && baru.focus) {
        try {
          /* Bawa nilai ketikan terbaru (bukan st.q yang mungkin tertinggal satu ketikan) agar huruf yang sedang diketik tidak hilang. */
          if (nilai !== null && ('value' in baru) && baru.value !== nilai) baru.value = nilai;
          baru.focus({ preventScroll: true });
          if (selA != null && selB != null && baru.setSelectionRange) {
            var panjang = String(baru.value || '').length;
            baru.setSelectionRange(Math.min(selA, panjang), Math.min(selB, panjang));
          }
        } catch (x) {}
      }
    }
    if (gulir) { try { window.scrollTo(0, gulir); } catch (x) {} }
  },

  errMsg: function (er) {
    if (!er) return 'Terjadi kesalahan.';
    if (er.message) return er.message;
    if (er.error && er.error.message) return er.error.message;
    return 'Terjadi kesalahan.';
  },

  /** Invalidasi cache setelah tulis (versi data naik → semua cache basi) */
  segar: function () {
    if (window.Data) Data.setelahTulis([], []);
    if (window.Router && Router.segarkanDiam) Router.segarkanDiam();
  },

  /** Bangun callback simpan modal: kumpulkan field → T(aksi) → tutup & muat ulang */
  simpanModal: function (cfg, mode, dataRow, mk, me, selesai) {
    var form = mk.form;
    var fd = new FormData(form);
    var data = {};
    cfg.form.forEach(function (f) {
      if (f.tampil && !f.tampil(dataRow || {})) return;
      var v = fd.get(f.name);
      if (f.type === 'number') { if (v !== null && v !== '') data[f.name] = Number(v); }
      else data[f.name] = (v === null ? '' : v);
    });
    if (mode === 'ubah') {
      var idf = cfg.idField || 'id';
      Object.keys(dataRow || {}).forEach(function (k) {
        if (k.indexOf('__') === 0) return;
        if (data[k] === undefined || data[k] === '') { if (k.indexOf('id_') === 0 || k === 'nomor_syahadah' || k === 'role') { if (!data[k]) data[k] = dataRow[k]; } }
      });
      data[idf] = dataRow[idf] || dataRow.id;
    }
    var pay = cfg.payloadSimpan ? cfg.payloadSimpan(data, mode, me, dataRow) : Object.assign({ mode: mode, data: data }, (typeof cfg.payloadSimpanLain === 'function' ? cfg.payloadSimpanLain(me) : cfg.payloadSimpanLain) || {});
    T(cfg.simpan, pay, { lengkap: true }).then(function () {
      mk.tutup();
      Kom.toast(cfg.pesanSimpan || 'Data berhasil disimpan.');
      Kom.segar();
      if (selesai) selesai();
    }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
  },

  /**
   * Halaman CRUD generik (daftar + cari + paginasi + modal form).
   * cfg: id, judul, sub, aksi, simpan, payloadList(me,st) | objek, payloadSimpan(data,mode,me,row),
   *      kolom[], form[], filter{kunci, opsi(ref,me)[], label}, aksiBaris[], atas(res,me,ref,pm), bawah(...),
   *      tombolAtas(me), tambah (bool|string), bolehTambah(me), cari, idField, edit(bool), firm(true|false)
   */
  crud: function (cfg) {
    Halaman[cfg.id] = {
      muat: function (me) {
        me = me || Sesi.me() || {};
        var pay = Kom.payList(cfg, me, { q: '', hal: 1, ukuran: 25, filter: (cfg.filter && cfg.filter.def && cfg.filter.def(me)) || '' });
        return [[cfg.aksi, pay], ['ref.data', {}]];
      },
      render: function (ctx) {
        document.body.classList.add('halaman-app');
        document.body.classList.remove('halaman-masuk');
        if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
        var me = Sesi.me() || {};
        var st = { q: '', hal: 1, ukuran: 25, filter: (cfg.filter && cfg.filter.def && cfg.filter.def(me)) || '' };
        /** Baris & aksi terbaru — handler klik `#isi` hanya didaftarkan sekali per kunjungan halaman. */
        var live = { rows: [], aksiBaris: [] };

        function pay() { return Kom.payList(cfg, me, st); }
        function muat(paksa) {
          var p = pay();
          return Promise.all([Q(cfg.aksi, p, paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
            if (ctx.basi()) return;
            Kom.ref = r[1];
            gambar(r[0]);
          });
        }

        function gambar(res) {
          var rows = (res && res.baris) || [];
          live.rows = rows;
          var total = (res && res.total) || rows.length;
          var ref = Kom.ref;
          var pm = Kom.peta(ref);
          var h = '<div class="hal-header"><div class="hal-kiri"><h1>' + esc(cfg.judul) + '</h1><div class="hal-divider"></div>' + (cfg.sub ? '<p class="sub">' + esc(cfg.sub) + '</p>' : '') + '</div><div class="hal-kanan">';
          if (cfg.tombolAtas) h += cfg.tombolAtas(me, ref) || '';
          h += '</div></div>';
          if (cfg.atas) h += cfg.atas(res, me, ref, pm, st);
          h += '<div class="kartu">';
          h += '<div class="toolbar">';
          h += '<div class="toolbar-cari"><span>⌕</span><input id="cari" type="search" placeholder="' + esc(cfg.cari || 'Cari…') + '" value="' + esc(st.q) + '"/></div>';
          if (cfg.filter) {
            var kunciKec = cfg.filter.kunci === 'id_kecamatan' && me.role === 'supervisi_kec';
            h += '<select id="filter-pilih" class="filter-pilih"' + (kunciKec ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' + (cfg.filter.opsi(ref, me) || []).map(function (o) {
              return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(st.filter) ? ' selected' : '') + '>' + esc(o.t) + '</option>';
            }).join('') + '</select>';
          }
          h += '<button type="button" class="btn btn-ghost" id="btn-segar">↻ Segarkan</button>';
          var bolehTambah = cfg.tambah !== false && cfg.form && (!cfg.bolehTambah || cfg.bolehTambah(me));
          if (bolehTambah) h += '<button type="button" class="btn btn-hijau" id="btn-tambah">+ ' + esc(typeof cfg.tambah === 'string' ? cfg.tambah : 'Tambah') + '</button>';
          h += '</div>';
          h += '<div class="table-wrap"><table class="tabel"><thead><tr>';
          (cfg.kolom || []).forEach(function (k) { h += '<th' + (k.lebar ? ' style="width:' + k.lebar + '"' : '') + '>' + esc(k.label) + '</th>'; });
          var aksiBaris = (cfg.aksiBaris || []).filter(function (a) {
            if (!a.tampil) return true;
            return !!a.tampil({ status: 'Menunggu' }, me);
          });
          live.aksiBaris = aksiBaris;
          var adaEdit = bolehTambah && cfg.edit !== false && (!cfg.editRole || cfg.editRole(me));
          if (aksiBaris.length || adaEdit) h += '<th class="kolom-aksi">AKSI</th>';
          h += '</tr></thead><tbody>';
          if (!rows.length) {
            h += '<tr><td colspan="' + ((cfg.kolom || []).length + 1) + '" class="kosong"><div class="kosong-ikon">⌕</div><strong>Belum ada data</strong><p>' + esc(cfg.kosong || 'Data belum tersedia atau penyaring tidak menemukan hasil.') + '</p></td></tr>';
          }
          rows.forEach(function (r, i) {
            h += '<tr data-idx="' + i + '">';
            (cfg.kolom || []).forEach(function (k) {
              var isi = k.render ? k.render(r, pm, ref) : esc((r[k.key] !== undefined && r[k.key] !== '') ? (k.tgl !== false ? Kom.tgl(r[k.key]) : r[k.key]) : '-');
              h += '<td' + (k.kelas ? ' class="' + k.kelas + '"' : '') + '>' + isi + '</td>';
            });
            if (aksiBaris.length || adaEdit) {
              h += '<td class="kolom-aksi">';
              aksiBaris.forEach(function (a, ai) {
                if (a.tampil && !a.tampil(r, me)) return;
                h += '<button type="button" class="btn btn-kecil ' + (a.kelas || 'btn-ghost') + '" data-aksi="' + ai + '" data-idx="' + i + '">' + esc(a.label) + '</button>';
              });
              if (adaEdit) h += '<button type="button" class="btn btn-kecil btn-ghost" data-edit="' + i + '">✎ Ubah</button>';
              h += '</td>';
            }
            h += '</tr>';
          });
          h += '</tbody></table></div>';
          var hal = (res && res.hal) || 1;
          var uk = (res && res.ukuran) || 25;
          var dari = total ? ((hal - 1) * uk + 1) : 0;
          var sampai = Math.min(total, hal * uk);
          var halMax = Math.max(1, Math.ceil(total / uk));
          h += '<div class="tabel-kaki"><span>Menampilkan ' + dari + '–' + sampai + ' dari ' + Kom.angka(total) + ' data</span><div class="pagina">' +
            '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + (hal > 1 ? hal - 1 : 1) + '"' + (hal <= 1 ? ' disabled' : '') + '>‹</button>' +
            '<span class="pagina-info">Hal ' + hal + ' / ' + halMax + '</span>' +
            '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + (hal < halMax ? hal + 1 : halMax) + '"' + (hal >= halMax ? ' disabled' : '') + '>›</button>' +
            '</div></div></div>';
          if (cfg.bawah) h += cfg.bawah(res, me, ref, pm, st);
          Kom.gantiIsi(ctx.el, h);

          ctx.el.querySelectorAll('.kartu-kec[data-kec]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              if (!cfg.filter) return;
              var id = btn.getAttribute('data-kec') || '';
              st.filter = (String(st.filter) === id) ? '' : id;
              st.hal = 1;
              muat(true);
            });
          });

          var cari = ctx.el.querySelector('#cari');
          if (cari) cari.addEventListener('input', debounce(function () { st.q = cari.value; st.hal = 1; muat(true); }, 280));

          var fp = ctx.el.querySelector('#filter-pilih');
          if (fp) fp.addEventListener('change', function () { st.filter = fp.value; st.hal = 1; muat(true); });

          ctx.el.querySelectorAll('[data-hal]').forEach(function (b) {
            b.addEventListener('click', function () { if (b.disabled) return; st.hal = Number(b.getAttribute('data-hal')) || 1; muat(true); });
          });
        }

        function bukaForm(dataRow, mode) {
          if (cfg.bukaForm) { cfg.bukaForm(dataRow, mode, ctx, function () { Kom.segar(); muat(true); }); return; }
          var isi = Kom.form(cfg.form, dataRow || {});
          /* OCR (KTP/SIM/ijazah/akta) — opsional, hanya saat Tambah. Hasil AI mengisi form sebagai saran. */
          if (cfg.ocr && mode === 'tambah' && window.Ocr) {
            isi = '<div class="toolbar" style="margin-bottom:10px"><button type="button" class="btn btn-kecil btn-ghost" id="btn-ocr-form">🔎 Scan dokumen (KTP / SIM / ijazah / akta) — isi otomatis</button></div>' + isi;
          }
          Kom.modal({
            judul: (mode === 'ubah' ? 'Ubah ' : 'Tambah ') + (cfg.namaItem || cfg.judul),
            isi: isi,
            labelOk: mode === 'ubah' ? 'Simpan Perubahan' : 'Simpan',
            onOk: function (form, mk) {
              mk.form = form;
              Kom.simpanModal(cfg, mode, dataRow, mk, me, function () { Kom.segar(); muat(true); });
            }
          });
          if (cfg.ocr && mode === 'tambah' && window.Ocr) {
            var tombolOcr = document.getElementById('btn-ocr-form');
            if (tombolOcr) tombolOcr.addEventListener('click', function () {
              Ocr.buka({ onHasil: function (h) { terapkanOcr(h); } });
            });
          }
          /** Isi form modal dengan hasil OCR (hanya field yang belum terisi kosong, tidak menimpa isian admin). */
          function terapkanOcr(h) {
            var form = document.querySelector('.modal-latar form.modal-isi');
            if (!form || !h) return;
            var peta = {
              nama: h.nama, tanggal_lahir: h.tanggal_lahir, jenis_kelamin: h.jenis_kelamin,
              nik: h.nik, telepon: h.telepon || '', alamat: h.alamat || '',
              nama_wali: h.nama_wali || h.nama_ibu || ''
            };
            var terisi = 0;
            Object.keys(peta).forEach(function (k) {
              var el = form.querySelector('[name="' + k + '"]');
              if (el && !String(el.value || '').trim() && peta[k]) { el.value = peta[k]; terisi++; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
            });
            Kom.toast(terisi ? ('Form diisi dari OCR (' + terisi + ' kolom). Periksa lalu sesuaikan sebelum menyimpan.') : 'OCR tidak menemukan kolom yang cocok untuk form ini — isi manual.', terisi ? 'sukses' : 'info');
          }
        }

        /* Delegasi klik pada #isi — daftar SEKALI saja (setiap muat ulang tabel tidak menambah listener lagi). */
        if (!ctx._crudKomHook) {
          ctx._crudKomHook = true;
          ctx.on('#btn-segar', 'click', function () { muat(true); });
          ctx.on('#btn-tambah', 'click', function () { bukaForm({}, 'tambah'); });
          ctx.on('[data-edit]', 'click', function (e, t) {
            var r = live.rows[Number(t.getAttribute('data-edit'))];
            if (r) bukaForm(r, 'ubah');
          });
          ctx.on('[data-aksi]', 'click', function (e, t) {
            var ai = Number(t.getAttribute('data-aksi'));
            var r = live.rows[Number(t.getAttribute('data-idx'))];
            var a = live.aksiBaris[ai];
            if (!a || !r) return;
            if (a.konfirmasi && !confirm(typeof a.konfirmasi === 'function' ? a.konfirmasi(r) : a.konfirmasi)) return;
            if (a.buka) { a.buka(r, ctx, function () { Kom.segar(); muat(true); }); return; }
            t.disabled = true;
            T(a.aksi, a.payload(r), { lengkap: true }).then(function (rr) {
              Kom.toast(a.pesan ? a.pesan(rr.data || {}, r) : (a.label + ' berhasil.'));
              Kom.segar();
              muat(true);
              if (a.setelah) a.setelah(rr.data || {}, r);
            }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
          });
          if (cfg.pasang) {
            cfg.pasang(ctx, {
              st: st, me: me,
              get ref() { return Kom.ref; },
              get pm() { return Kom.peta(Kom.ref); },
              muat: function () { muat(true); }
            });
          }
        }

        return muat(false);
      }
    };
  },

  payList: function (cfg, me, st) {
    st = st || { q: '', hal: 1, ukuran: 25, filter: '' };
    var dasar = typeof cfg.payloadList === 'function' ? cfg.payloadList(me, st) : (cfg.payloadList || {});
    var out = Object.assign({ q: st.q, hal: st.hal, ukuran: st.ukuran }, dasar || {});
    if (cfg.filter && cfg.filter.kunci && st.filter) out[cfg.filter.kunci] = st.filter;
    return out;
  },

  /** Dialog konfirmasi sederhana dengan form (mis. ubah status) */
  dialog: function (o) {
    return Kom.modal({
      judul: o.judul, isi: o.isi, labelOk: o.labelOk || 'Konfirmasi',
      onOk: function (form, mk) {
        mk.form = form;
        var fd = new FormData(form), data = {};
        Array.from(fd.keys()).forEach(function (k) { data[k] = fd.get(k); });
        Promise.resolve(o.onOk(data, mk)).catch(function (er) { mk.galat(Kom.errMsg(er)); });
      }
    });
  }
};

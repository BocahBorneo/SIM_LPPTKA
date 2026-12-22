/** Kartu Identitas LPPTKA-BKPRMI Kota Tarakan — semua nama master (Ustadz/ah & Santri) + QR absensi */
(function () {
  function inisial(nama) {
    return String(nama || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase() || '?';
  }

  Halaman.kartu = {
    muat: function () {
      return [['master.kartu.list', { jenis: 'sdm', q: '', hal: 1, ukuran: 120, id_kecamatan: '', id_unit: '' }], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { jenis: 'sdm', q: '', kec: '', unit: '', hal: 1, ukuran: 120, pilih: {} };
      if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
      var res = null, ref = { wilayah: [], unit: [] }, fokusCari = false;

      function jumlahPilih() {
        return Object.keys(st.pilih).filter(function (k) { return st.pilih[k]; }).length;
      }

      function muat(paksa) {
        var pay = { jenis: st.jenis, q: st.q, hal: st.hal, ukuran: st.ukuran, id_kecamatan: st.kec, id_unit: st.unit };
        return Promise.all([Q('master.kartu.list', pay, paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
          if (ctx.basi()) return;
          res = r[0] || { baris: [], total: 0 };
          ref = r[1] || ref;
          Kom.ref = ref;
          gambar();
        }).catch(function (er) { if (!ctx.basi()) galatKartu(ctx, er); });
      }

      function galatKartu(c, er) {
        c.el.innerHTML = Kom.kepala('Kartu Identitas', 'Kartu identitas ber-QR untuk absensi kegiatan.', '') +
          '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
      }

      function opsiKec() {
        var list = Kom.opsiFilterKec(ref, me).map(function (o) {
          return { id_kecamatan: o.v, nama: o.t };
        }).filter(function (w) { return w.id_kecamatan; });
        return '<option value="">Semua kecamatan</option>' + list.map(function (w) {
          return '<option value="' + esc(w.id_kecamatan) + '"' + (String(w.id_kecamatan) === String(st.kec) ? ' selected' : '') + '>' + esc(w.nama) + '</option>';
        }).join('');
      }
      function opsiUnit() {
        var list = (ref.unit || []).filter(function (u) { return !st.kec || String(u.id_kecamatan) === String(st.kec); });
        return '<option value="">Semua unit</option>' + list.map(function (u) {
          return '<option value="' + esc(u.id_unit) + '"' + (String(u.id_unit) === String(st.unit) ? ' selected' : '') + '>' + esc((u.nomor_unit ? '[' + u.nomor_unit + '] ' : '') + u.nama) + '</option>';
        }).join('');
      }

      function kartuHtml(r) {
        var jenis = st.jenis;
        var id = String(r.id_orang);
        var terpilih = !!st.pilih[id];
        var baris = [
          ['No. Induk', r.nomor_induk || '—'],
          ['Unit', r.nomor_unit ? r.nama_unit + ' (' + r.nomor_unit + ')' : (r.nama_unit || '—')],
          ['Kecamatan', r.nama_kecamatan || '—']
        ];
        if (jenis === 'santri') baris.push(['Level', r.level || '—']);
        else baris.push(['Jabatan', r.jabatan || (r.jenis_sdm || '—')]);
        var jenisLbl = jenis === 'santri' ? 'KARTU SANTRI' : 'KARTU USTADZ/AH';
        return '<article class="idcard' + (terpilih ? ' terpilih-cetak' : '') + '" data-id="' + esc(id) + '">' +
          '<label class="idcard-pilih no-print" title="Pilih untuk cetak"><input type="checkbox" class="idcard-cek" data-id="' + esc(id) + '"' + (terpilih ? ' checked' : '') + '/></label>' +
          '<div class="idcard-motif" aria-hidden="true"></div><div class="idcard-bilah-emas" aria-hidden="true"></div>' +
          '<header class="idcard-kepala"><div class="idcard-logo">' + Kom.logo('idcard-logo-img') + '</div>' +
          '<div class="idcard-inst"><strong>LPPTKA-BKPRMI</strong><small>KOTA TARAKAN</small></div>' +
          '<span class="idcard-jenis">' + jenisLbl + '</span></header>' +
          '<div class="idcard-isi">' +
            '<div class="idcard-foto">' + esc(inisial(r.nama)) + '</div>' +
            '<div class="idcard-data"><h4>' + esc(r.nama || '-') + '</h4><dl>' +
              baris.map(function (b) { return '<div><dt>' + esc(b[0]) + '</dt><dd>' + esc(b[1]) + '</dd></div>'; }).join('') +
            '</dl></div>' +
            '<div class="idcard-qr" data-qr="' + esc(r.token) + '" data-nama="' + esc(r.nama) + '"><span class="idcard-qr-muat">QR…</span></div>' +
          '</div>' +
          '<footer class="idcard-kaki">Pindai QR untuk absensi kegiatan • ' + esc(r.nama || '-') + '</footer>' +
        '</article>';
      }

      function gambar() {
        var rows = (res && res.baris) || [];
        var total = (res && res.total) || rows.length;
        var hal = st.hal, uk = st.ukuran, halMax = Math.max(1, Math.ceil(total / uk));
        var jp = jumlahPilih();
        var metrik = st.jenis === 'santri' ? 'santri' : 'sdm';
        var h = Kom.kepala('Kartu Identitas', 'Kartu identitas LPPTKA-BKPRMI Kota Tarakan untuk semua nama di master — ber-QR absensi kegiatan.', '',
          '<button type="button" class="btn btn-ghost no-print" id="kartu-cetak-hal" title="Buka dialog cetak — pilih &quot;Simpan sebagai PDF&quot; untuk unduh">🖨 Cetak / PDF halaman</button>' +
          '<button type="button" class="btn btn-hijau no-print" id="kartu-cetak-pilih"' + (jp ? '' : ' disabled') + ' title="Hanya kartu yang dicentang">🖨 Cetak / PDF terpilih (' + jp + ')</button>');
        h += '<div class="tab-pill no-print">' +
          '<button type="button" class="tab-tombol' + (st.jenis === 'sdm' ? ' aktif' : '') + '" data-jenis="sdm">Ustadz/ah</button>' +
          '<button type="button" class="tab-tombol' + (st.jenis === 'santri' ? ' aktif' : '') + '" data-jenis="santri">Santri</button></div>';
        h += Kom.gridKec(ref, { metrik: metrik, aktif: st.kec });
        h += '<div class="kartu no-print"><div class="toolbar">' +
          '<div class="toolbar-cari"><span>⌕</span><input id="kartu-cari" type="search" placeholder="Cari nama / nomor induk / unit…" value="' + esc(st.q) + '"/></div>' +
          '<select id="kartu-kec" class="filter-pilih"' + (me.role === 'supervisi_kec' ? ' disabled title="Cakupan kecamatan Anda"' : '') + '>' + opsiKec() + '</select>' +
          '<select id="kartu-unit" class="filter-pilih">' + opsiUnit() + '</select>' +
          '<button type="button" class="btn btn-ghost" id="kartu-pilih-semua">Pilih semua halaman</button>' +
          '<button type="button" class="btn btn-ghost" id="kartu-bersih-pilih">Bersihkan pilihan</button>' +
          '<button type="button" class="btn btn-ghost" id="kartu-segar">↻ Segarkan</button></div>' +
          '<p class="meta">Menampilkan ' + Kom.angka(rows.length) + ' dari ' + Kom.angka(total) + ' kartu. Centang kartu lalu klik <strong>Cetak / PDF terpilih</strong>, atau cetak seluruh halaman. Di dialog cetak browser, pilih tujuan <strong>Simpan sebagai PDF</strong> untuk mengunduh. QR ditandatangani server (HMAC).</p></div>';
        h += '<div class="idcard-grid" id="kartu-grid">';
        if (!rows.length) {
          h += '<div class="kartu kosong-kartu"><div class="kosong"><div class="kosong-ikon">▦</div><strong>Belum ada data</strong><p>Coba ubah filter atau pastikan data master sudah diisi.</p></div></div>';
        }
        rows.forEach(function (r) { h += kartuHtml(r); });
        h += '</div>';
        if (total > uk) {
          h += '<div class="tabel-kaki no-print"><span>Menampilkan ' + ((hal - 1) * uk + 1) + '–' + Math.min(total, hal * uk) + ' dari ' + Kom.angka(total) + ' kartu</span><div class="pagina">' +
            '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.max(1, hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + '>‹</button>' +
            '<span class="pagina-info">Hal ' + hal + ' / ' + halMax + '</span>' +
            '<button type="button" class="btn btn-kecil btn-ghost" data-hal="' + Math.min(halMax, hal + 1) + '"' + (hal >= halMax ? ' disabled' : '') + '>›</button></div></div>';
        }
        ctx.el.innerHTML = h;
        ctx.el.querySelectorAll('.kartu-kec[data-kec]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-kec') || '';
            if (me.role === 'supervisi_kec' && me.id_kecamatan && String(id) !== String(me.id_kecamatan)) return;
            st.kec = (String(st.kec) === id) ? '' : id;
            if (me.role === 'supervisi_kec' && me.id_kecamatan) st.kec = String(me.id_kecamatan);
            st.unit = '';
            st.hal = 1;
            muat(true);
          });
        });
        isiQr();
        if (fokusCari) {
          var inp = ctx.el.querySelector('#kartu-cari');
          if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {} }
          fokusCari = false;
        }
      }

      function isiQr() {
        var kotak = ctx.el.querySelectorAll('.idcard-qr[data-qr]');
        if (!kotak.length) return;
        pastikanQr().then(function (QR) {
          if (ctx.basi()) return;
          Array.prototype.forEach.call(kotak, function (el) {
            var token = el.getAttribute('data-qr') || '';
            if (!token) { el.innerHTML = '<span class="idcard-qr-muat">QR belum tersedia</span>'; return; }
            try {
              var qr = QR(0, 'M');
              qr.addData(token);
              qr.make();
              el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true, alt: el.getAttribute('data-nama') || '' });
              el.classList.add('siap');
            } catch (e) {
              el.innerHTML = '<span class="idcard-qr-muat">QR gagal dibuat</span>';
            }
          });
        }).catch(function (er) {
          Array.prototype.forEach.call(kotak, function (el) { el.innerHTML = '<span class="idcard-qr-muat">' + esc(Kom.errMsg(er)) + '</span>'; });
        });
      }

      function siapCetak(cb) {
        var q = ctx.el.querySelectorAll('.idcard-qr[data-qr]');
        var scope = cb === 'pilih' ? ctx.el.querySelectorAll('.idcard.terpilih-cetak .idcard-qr[data-qr]') : q;
        var belum = Array.prototype.some.call(scope, function (el) { return !el.classList.contains('siap'); });
        if (belum) { Kom.toast('Tunggu sebentar — QR masih dibuat…', 'info'); return false; }
        if (cb === 'pilih' && !jumlahPilih()) { Kom.toast('Centang minimal satu kartu.', 'info'); return false; }
        return true;
      }

      function jalankanCetak(mode) {
        document.body.classList.remove('cetak-kartu', 'cetak-kartu-pilih');
        document.body.classList.add(mode === 'pilih' ? 'cetak-kartu-pilih' : 'cetak-kartu');
        window.print();
      }

      function togglePilih(id, on) {
        if (on) st.pilih[id] = true;
        else delete st.pilih[id];
        var art = ctx.el.querySelector('.idcard[data-id="' + id + '"]');
        if (art) art.classList.toggle('terpilih-cetak', !!on);
        var btn = ctx.el.querySelector('#kartu-cetak-pilih');
        var jp = jumlahPilih();
        if (btn) { btn.disabled = !jp; btn.textContent = '🖨 Cetak terpilih (' + jp + ')'; }
      }

      ctx.on('#kartu-cari', 'input', debounce(function (e, t) { st.q = t.value; st.hal = 1; fokusCari = true; muat(true); }, 300));
      ctx.on('#kartu-kec', 'change', function (e, t) { st.kec = t.value; st.unit = ''; st.hal = 1; muat(true); });
      ctx.on('#kartu-unit', 'change', function (e, t) { st.unit = t.value; st.hal = 1; muat(true); });
      ctx.on('#kartu-segar', 'click', function () { muat(true); });
      ctx.on('[data-jenis]', 'click', function (e, t) { st.jenis = t.getAttribute('data-jenis'); st.hal = 1; st.pilih = {}; muat(true); });
      ctx.on('[data-hal]', 'click', function (e, t) { if (t.disabled) return; st.hal = Number(t.getAttribute('data-hal')) || 1; muat(true); });
      ctx.on('#kartu-pilih-semua', 'click', function () {
        ctx.el.querySelectorAll('.idcard-cek').forEach(function (c) {
          var id = c.getAttribute('data-id');
          c.checked = true;
          togglePilih(id, true);
        });
      });
      ctx.on('#kartu-bersih-pilih', 'click', function () {
        st.pilih = {};
        ctx.el.querySelectorAll('.idcard-cek').forEach(function (c) { c.checked = false; });
        ctx.el.querySelectorAll('.idcard').forEach(function (a) { a.classList.remove('terpilih-cetak'); });
        var btn = ctx.el.querySelector('#kartu-cetak-pilih');
        if (btn) { btn.disabled = true; btn.textContent = '🖨 Cetak terpilih (0)'; }
      });
      ctx.on('.idcard-cek', 'change', function (e, t) { togglePilih(t.getAttribute('data-id'), t.checked); });
      ctx.on('#kartu-cetak-hal', 'click', function () { if (siapCetak('hal')) jalankanCetak('hal'); });
      ctx.on('#kartu-cetak-pilih', 'click', function () { if (siapCetak('pilih')) jalankanCetak('pilih'); });

      var akhirCetak = function () { document.body.classList.remove('cetak-kartu', 'cetak-kartu-pilih'); };
      document.body.classList.remove('cetak-kartu', 'cetak-kartu-pilih');
      window.addEventListener('afterprint', akhirCetak);
      if (window.Router && Router._pembersih) Router._pembersih.push(function () { window.removeEventListener('afterprint', akhirCetak); });

      return muat(false);
    }
  };
})();

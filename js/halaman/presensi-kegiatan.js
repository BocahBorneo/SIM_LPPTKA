/** Presensi Kegiatan Terpadu — semua kegiatan (Syahadah, Pembinaan, Pelatihan, Event, Munaqosah)
 *  Pemindaian QR kartu identitas ATAU pencarian manual (kecamatan / unit / nama) → Hadir / Izin / Sakit. */
(function () {
  var WARNA = { Hadir: 'hijau', Izin: 'biru', Sakit: 'amber' };
  var JENIS_SHA = ['syahadah', 'pembinaan', 'pelatihan', 'event', 'munaqosah'];

  function namaJenis(j) {
    var m = { syahadah: 'Syahadah Guru', pembinaan: 'Pembinaan & Diklat', pelatihan: 'Pelatihan Paket A/B', event: 'Event', munaqosah: 'Munaqosah' };
    return m[j] || j || '-';
  }
  function metaAsal(r) {
    var u = (r.nomor_unit ? '[' + r.nomor_unit + '] ' : '') + (r.nama_unit || '');
    return (u.trim() + (r.nama_kecamatan ? ' • ' + r.nama_kecamatan : '')).trim();
  }
  function galatHalaman(c, er) {
    c.el.innerHTML = Kom.kepala('Presensi Kegiatan', 'Kehadiran peserta seluruh kegiatan LPPTKA Kota Tarakan.', '') +
      '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
  }

  /* ====== Notifikasi besar setelah pindai QR + suara AI (Web Speech API) ====== */
  var _okTimer = null, _okLatar = null;
  function suaraAi_(teks) {
    try {
      if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return;
      var synth = window.speechSynthesis;
      synth.cancel();
      var u = new SpeechSynthesisUtterance(teks);
      u.lang = 'id-ID';
      u.rate = 0.95; u.pitch = 1.02; u.volume = 1;
      var daftar = synth.getVoices ? synth.getVoices() : [];
      var id = daftar.filter(function (v) { return /^id[-_]/i.test(v.lang || ''); })[0];
      if (id) u.voice = id;
      synth.speak(u);
    } catch (e) {}
  }
  function tutupNotifQr() {
    if (_okTimer) { clearTimeout(_okTimer); _okTimer = null; }
    if (_okLatar) { var x = _okLatar; _okLatar = null; x.classList.remove('tampil'); setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 180); }
  }
  /** Tampilkan pemberitahuan raksasa: siapa yang absen, status, waktu. jenis: sukses | info | galat */
  function notifQr_(o) {
    o = o || {};
    tutupNotifQr();
    var jenis = o.jenis || 'sukses';
    var ikon = jenis === 'galat' ? '✕' : (jenis === 'info' ? '✓' : '✓');
    var latar = document.createElement('div');
    latar.className = 'pk-ok-latar';
    latar.setAttribute('role', 'alertdialog');
    latar.setAttribute('aria-live', 'assertive');
    latar.innerHTML = '<div class="pk-ok-kartu' + (jenis === 'info' ? ' pk-ok-info' : (jenis === 'galat' ? ' pk-ok-galat' : '')) + '">' +
      '<div class="pk-ok-ikon">' + ikon + '</div>' +
      '<p class="pk-ok-label">' + esc(o.label || (jenis === 'galat' ? 'QR tidak terbaca' : 'Kehadiran tercatat')) + '</p>' +
      (o.nama ? '<h2 class="pk-ok-nama">' + esc(o.nama) + '</h2>' : '') +
      (o.meta ? '<p class="pk-ok-meta">' + esc(o.meta) + '</p>' : '') +
      (o.status ? '<div class="pk-ok-status">' + esc(o.status) + '</div>' : '') +
      (o.pesan ? '<p class="pk-ok-waktu">' + esc(o.pesan) + '</p>' : '') +
      (o.waktu ? '<p class="pk-ok-waktu">' + esc(o.waktu) + '</p>' : '') +
      '<button type="button" class="pk-ok-tutup">Tutup</button></div>';
    document.body.appendChild(latar);
    _okLatar = latar;
    requestAnimationFrame(function () { requestAnimationFrame(function () { latar.classList.add('tampil'); }); });
    latar.addEventListener('click', function (e) { if (e.target === latar || (e.target.closest && e.target.closest('.pk-ok-tutup'))) tutupNotifQr(); });
    _okTimer = setTimeout(tutupNotifQr, jenis === 'galat' ? 6000 : 4500);
  }

  /* ====== Pemindai QR (kamera HP/laptop) memakai jsQR — dimuat malas ====== */
  function BuatPemindai(video, canvas, padaHasil, padaStatus) {
    var stream = null, aktif = false, raf = null, ctx2d = canvas.getContext('2d', { willReadFrequently: true });
    function hentikan() {
      aktif = false;
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      if (stream) { stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); stream = null; }
      try { if (video) { video.pause(); video.srcObject = null; video.classList.remove('pk-video-on'); } } catch (e) {}
    }
    function bingkai() {
      if (!aktif) return;
      if (video.readyState >= 2 && video.videoWidth) {
        var skala = Math.min(1, 640 / video.videoWidth);
        var w = Math.max(1, Math.round(video.videoWidth * skala));
        var hgt = Math.max(1, Math.round(video.videoHeight * skala));
        if (canvas.width !== w || canvas.height !== hgt) { canvas.width = w; canvas.height = hgt; }
        try {
          ctx2d.drawImage(video, 0, 0, w, hgt);
          var img = ctx2d.getImageData(0, 0, w, hgt);
          var kode = window.jsQR(img.data, w, hgt, { inversionAttempts: 'dontInvert' });
          if (kode && kode.data && padaHasil) padaHasil(String(kode.data));
        } catch (e) { /* bingkai belum siap — coba lagi */ }
      }
      raf = requestAnimationFrame(bingkai);
    }
    return {
      mulai: function () {
        if (aktif) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (padaStatus) padaStatus('Kamera tidak didukung browser ini. Gunakan kolom «tempel / ketik kode kartu» di bawah.', true);
          return;
        }
        if (padaStatus) padaStatus('Meminta izin kamera…', false);
        navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false })
          .then(function (s) {
            stream = s;
            video.srcObject = s;
            video.classList.add('pk-video-on');
            video.setAttribute('playsinline', '');
            video.play().then(function () {
              aktif = true;
              if (padaStatus) padaStatus('Arahkan kamera ke QR pada kartu identitas…', false);
              raf = requestAnimationFrame(bingkai);
            }).catch(function () { hentikan(); if (padaStatus) padaStatus('Kamera gagal diputar. Coba lagi atau gunakan kolom manual.', true); });
          })
          .catch(function (er) {
            var pesan = 'Kamera tidak tersedia / izin ditolak.';
            if (er && er.name === 'NotAllowedError') pesan = 'Izin kamera ditolak. Izinkan kamera di pengaturan browser atau pakai kolom manual.';
            else if (er && er.name === 'NotFoundError') pesan = 'Kamera tidak ditemukan di perangkat ini. Gunakan kolom manual.';
            if (padaStatus) padaStatus(pesan, true);
          });
      },
      hentikan: hentikan
    };
  }

  Halaman['presensi-kegiatan'] = {
    muat: function (q) {
      q = q || {};
      if (q.jk && q.id) {
        return [['presensi.kegiatan', {}], ['presensi.daftar', { jenis_kegiatan: q.jk, id_kegiatan: q.id, mode: 'peserta', id_kecamatan: '', id_unit: '', q: '' }], ['ref.data', {}]];
      }
      return [['presensi.kegiatan', {}], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var q = ctx.q || {};
      var jk = String(q.jk || ''), idKeg = String(q.id || '');
      if (jk && idKeg && JENIS_SHA.indexOf(jk) < 0) { jk = ''; idKeg = ''; }
      if (jk && idKeg) return renderPresensi(ctx, jk, idKeg);
      return renderDaftar(ctx);
    }
  };

  /* ================= DAFTAR SEMUA KEGIATAN ================= */
  function renderDaftar(ctx) {
    var st = { jenis: '', q: '' };
    var semua = [];

    function muat(paksa) {
      return Promise.all([Q('presensi.kegiatan', {}, paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        semua = (r[0] && r[0].baris) || [];
        gambar();
      }).catch(function (er) { if (!ctx.basi()) galatHalaman(ctx, er); });
    }
    function filter() {
      var rows = semua;
      if (st.jenis) rows = rows.filter(function (k) { return k.jenis_kegiatan === st.jenis; });
      var s = st.q.trim().toLowerCase();
      if (s) rows = rows.filter(function (k) { return [k.judul, k.lokasi, k.keterangan, k.label_jenis, k.tanggal].join(' ').toLowerCase().indexOf(s) >= 0; });
      return rows;
    }
    function gambar() {
      var rows = filter();
      var h = Kom.kepala('Presensi Kegiatan', 'Pilih kegiatan lalu catat kehadiran lewat pindai QR kartu identitas atau manual (Hadir / Izin / Sakit).', '');
      h += '<div class="kartu"><div class="toolbar">' +
        '<div class="toolbar-cari"><span>⌕</span><input id="pk-cari" type="search" placeholder="Cari nama agenda / lokasi…" value="' + esc(st.q) + '"/></div>' +
        '<select id="pk-jenis" class="filter-pilih"><option value="">Semua jenis kegiatan</option>' +
        JENIS_SHA.map(function (j) { return '<option value="' + j + '"' + (st.jenis === j ? ' selected' : '') + '>' + esc(namaJenis(j)) + '</option>'; }).join('') +
        '</select><button type="button" class="btn btn-ghost" id="pk-segar">↻ Segarkan</button></div>';
      h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Kegiatan</th><th>Jenis</th><th>Jadwal</th><th>Lokasi</th><th>Kehadiran</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
      if (!rows.length) {
        h += '<tr><td colspan="6" class="kosong"><div class="kosong-ikon">▦</div><strong>Belum ada kegiatan</strong><p>Belum ada agenda/kegiatan yang cocok. Buat agenda di modul Syahadah, Pembinaan, Pelatihan, Event, atau Munaqosah.</p></td></tr>';
      }
      rows.forEach(function (k) {
        var tgl = Kom.tgl(k.tanggal || '') + (k.tanggal_selesai && k.tanggal_selesai !== k.tanggal ? ' – ' + Kom.tgl(k.tanggal_selesai) : '') + (k.waktu ? ' · ' + k.waktu : '');
        h += '<tr><td><strong>' + esc(k.judul || '-') + '</strong>' + (k.keterangan ? '<br><small class="meta">' + esc(k.keterangan) + '</small>' : '') + '</td>' +
          '<td>' + Kom.badge(k.label_jenis || namaJenis(k.jenis_kegiatan), 'biru') + '</td>' +
          '<td>' + esc(tgl || '-') + '</td><td>' + esc(k.lokasi || '-') + '</td>' +
          '<td><span class="badge-pill hijau">Hadir ' + (k.hadir || 0) + '</span> <span class="badge-pill biru">Izin ' + (k.izin || 0) + '</span> <span class="badge-pill amber">Sakit ' + (k.sakit || 0) + '</span></td>' +
          '<td class="kolom-aksi"><a class="btn btn-kecil btn-hijau" href="#/presensi-kegiatan?jk=' + encodeURIComponent(k.jenis_kegiatan) + '&id=' + encodeURIComponent(k.id_kegiatan) + '">Buka Presensi</a></td></tr>';
      });
      h += '</tbody></table></div></div>';
      ctx.el.innerHTML = h;
    }
    ctx.on('#pk-cari', 'input', debounce(function (e, t) { st.q = t.value; gambar(); }, 250));
    ctx.on('#pk-jenis', 'change', function (e, t) { st.jenis = t.value; gambar(); });
    ctx.on('#pk-segar', 'click', function () { muat(true); });
    return muat(false);
  }

  /* ================= PRESENSI SATU KEGIATAN ================= */
  function renderPresensi(ctx, jk, idKeg) {
    var st = { mode: 'peserta', q: '', kec: '', unit: '' };
    var data = null, tampil = [], pemindai = null, sibuk = {}, kunciScan = { teks: '', t: 0 };

    function payDaftar() {
      return { jenis_kegiatan: jk, id_kegiatan: idKeg, mode: st.mode, id_kecamatan: '', id_unit: '', q: '' };
    }

    /* Kerangka statis: kamera & kartu pindai TIDAK ikut dibangun ulang saat status berubah. */
    function bangunKerangka() {
      ctx.el.innerHTML =
        '<div id="pk-slot-atas"></div>' +
        '<div class="kartu pk-scan no-print" id="pk-scan">' +
          '<div class="kartu-kepala"><div><h3>Pindai QR Kartu Identitas</h3>' +
          '<p class="meta">Arahkan kamera ke QR pada kartu identitas. Kehadiran langsung tercatat sebagai <strong>Hadir</strong>. Jika kartu tidak dibawa, gunakan daftar di bawah: saring kecamatan / unit, cari nama, lalu pilih Hadir / Izin / Sakit.</p></div>' +
          '<div class="toolbar-kanan"><button type="button" class="btn btn-hijau" id="pk-scan-mulai">▣ Mulai Pindai</button>' +
          '<button type="button" class="btn btn-ghost" id="pk-scan-stop" hidden>■ Hentikan</button></div></div>' +
          '<div class="pk-kamera"><video id="pk-video" class="pk-video" muted playsinline></video><canvas id="pk-canvas" hidden></canvas>' +
          '<div id="pk-scan-status" class="pk-scan-status meta">Kamera belum aktif.</div></div>' +
          '<div class="pk-manual"><label class="bidang" style="flex:1;min-width:0"><span>Atau tempel / ketik kode kartu (LPPTKA:…)</span>' +
          '<input id="pk-token" type="text" autocomplete="off" placeholder="LPPTKA:sdm:SDM-XXXXXX:…"/></label>' +
          '<button type="button" class="btn btn-hijau" id="pk-token-simpan">Catat Hadir</button></div>' +
        '</div>' +
        '<div id="pk-daftar-slot"></div>';

      var video = ctx.el.querySelector('#pk-video');
      var canvas = ctx.el.querySelector('#pk-canvas');
      pemindai = BuatPemindai(video, canvas, function (teks) { scanTeks(teks); }, function (pesan, galat) {
        var el = ctx.el.querySelector('#pk-scan-status');
        if (el) { el.textContent = pesan; el.className = 'pk-scan-status ' + (galat ? 'galat' : 'pk-scan-aktif'); }
      });
      if (window.Router && Router._pembersih) Router._pembersih.push(function () { if (pemindai) pemindai.hentikan(); tutupNotifQr(); try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {} });
    }

    function muat(paksa) {
      return Promise.all([Q('presensi.daftar', payDaftar(), paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        data = r[0] || { baris: [], ringkas: {} };
        Kom.ref = r[1];
        gambarAtas();
        gambarDaftar();
      }).catch(function (er) { if (!ctx.basi()) { if (!data) galatHalaman(ctx, er); else Kom.toast(Kom.errMsg(er), 'galat'); } });
    }

    /* Kepala + ringkasan (diperbarui setiap status berubah; tidak menyentuh kamera). */
    function gambarAtas() {
      var keg = (data && data.kegiatan) || {};
      var rg = (data && data.ringkas) || {};
      var h = Kom.kepala('Presensi Kegiatan', (keg.jenis_kegiatan ? namaJenis(keg.jenis_kegiatan) + ' — ' : '') + (keg.judul || ''), '',
        '<a class="btn btn-ghost" href="#/presensi-kegiatan">‹ Daftar Kegiatan</a>') +
        '<div class="kartu"><div class="kartu-kepala"><div><h3>' + esc(keg.judul || '-') + '</h3>' +
        '<p class="meta">' + esc([Kom.tgl(keg.tanggal || ''), keg.waktu || '', keg.lokasi || '', keg.keterangan || ''].filter(Boolean).join(' • ')) + '</p></div>' +
        '<span class="badge-pill ' + (data.jenis_orang === 'santri' ? 'biru' : 'hijau') + '">' + (data.jenis_orang === 'santri' ? 'Untuk Santri' : 'Untuk Ustadz/ah') + '</span></div>' +
        '<div class="pk-ringkas">' +
          '<div class="mini-stat pk-hadir"><small>Hadir</small><strong>' + (rg.Hadir || 0) + '</strong></div>' +
          '<div class="mini-stat pk-izin"><small>Izin</small><strong>' + (rg.Izin || 0) + '</strong></div>' +
          '<div class="mini-stat pk-sakit"><small>Sakit</small><strong>' + (rg.Sakit || 0) + '</strong></div>' +
          '<div class="mini-stat"><small>Belum tercatat</small><strong>' + (rg.Belum || 0) + '</strong></div>' +
        '</div></div>';
      var slot = ctx.el.querySelector('#pk-slot-atas');
      if (slot) slot.innerHTML = h;
    }

    /* Daftar dengan filter kecamatan/unit + pencarian nama (di klien, instan). */
    function gambarDaftar() {
      var slot = ctx.el.querySelector('#pk-daftar-slot');
      if (!slot) return;
      var rows = (data && data.baris) || [];
      var kMap = {}, uMap = {};
      rows.forEach(function (r) {
        if (r.id_kecamatan) kMap[r.id_kecamatan] = r.nama_kecamatan || r.id_kecamatan;
        if (r.id_unit) uMap[r.id_unit] = (r.nomor_unit ? '[' + r.nomor_unit + '] ' : '') + (r.nama_unit || r.id_unit);
      });
      var qq = st.q.trim().toLowerCase();
      tampil = rows.filter(function (r) {
        if (st.kec && r.id_kecamatan !== st.kec) return false;
        if (st.unit && r.id_unit !== st.unit) return false;
        if (qq) {
          var teks = [r.nama, r.nomor_induk, r.nama_unit, r.nomor_unit, r.nama_kecamatan, r.kelas, r.cabang].join(' ').toLowerCase();
          if (teks.indexOf(qq) < 0) return false;
        }
        return true;
      });

      function opsi(map, jenis) {
        var keys = Object.keys(map);
        var pilihan = jenis === 'kec' ? st.kec : st.unit;
        if (pilihan && keys.indexOf(pilihan) < 0) keys.push(pilihan);
        keys.sort(function (a, b) { return String(map[a]).localeCompare(String(map[b]), 'id'); });
        return '<option value="">' + (jenis === 'kec' ? 'Semua kecamatan' : 'Semua unit') + '</option>' + keys.map(function (k) {
          return '<option value="' + esc(k) + '"' + (k === pilihan ? ' selected' : '') + '>' + esc(map[k] || k) + '</option>';
        }).join('');
      }

      var labelOrang = data.jenis_orang === 'santri' ? 'santri' : 'ustadz/ah';
      var h = '<div class="kartu"><div class="kartu-kepala"><div><h3>Daftar Presensi</h3>' +
        '<p class="meta">' + Kom.angka(tampil.length) + ' dari ' + Kom.angka(rows.length) + ' orang ditampilkan' +
        (data.terpotong ? ' • ' + data.terpotong + ' lainnya tidak dimuat (pilih kecamatan/unit lebih spesifik)' : '') +
        ' • Ketuk status yang sama sekali lagi untuk membatalkan.</p></div>' +
        '<div class="toolbar-kanan"><button type="button" class="btn btn-kecil ' + (st.mode === 'peserta' ? 'btn-hijau' : 'btn-ghost') + '" data-pk-mode="peserta">Peserta terdaftar</button>' +
        '<button type="button" class="btn btn-kecil ' + (st.mode === 'semua' ? 'btn-hijau' : 'btn-ghost') + '" data-pk-mode="semua">Semua ' + labelOrang + '</button></div></div>';
      if (data.catatan) h += '<p class="meta">' + esc(data.catatan) + '</p>';
      h += '<div class="pk-filter"><div class="toolbar-cari"><span>⌕</span><input id="pk-daftar-cari" type="search" placeholder="Cari nama / nomor induk / unit…" value="' + esc(st.q) + '"/></div>' +
        '<select id="pk-kec" class="filter-pilih">' + opsi(kMap, 'kec') + '</select>' +
        '<select id="pk-unit" class="filter-pilih">' + opsi(uMap, 'unit') + '</select></div>';

      h += '<div class="pk-daftar">';
      if (!tampil.length) {
        h += '<div class="kosong-kartu"><div class="kosong"><div class="kosong-ikon">⌕</div><strong>Tidak ada orang yang cocok</strong><p>Ubah filter kecamatan / unit / nama, atau pilih «Semua ' + labelOrang + '».</p></div></div>';
      }
      tampil.forEach(function (r, i) {
        var stt = r.status || '';
        var badge = stt ? Kom.badge(stt, WARNA[stt] || 'biru') : Kom.badge('Belum', 'abu');
        var sedang = !!sibuk[r.jenis_orang + '|' + r.id_orang];
        var tombol = ['Hadir', 'Izin', 'Sakit'].map(function (s) {
          return '<button type="button" class="pil-status pk-pil' + (stt === s ? ' aktif' : '') + '" data-s="' + s + '" data-pk-i="' + i + '" data-pk-set="' + s + '"' + (sedang ? ' disabled' : '') + '>' + s + '</button>';
        }).join('');
        h += '<div class="pk-baris' + (stt ? ' pk-warna-' + String(stt).toLowerCase() : '') + '" data-pk-row="' + i + '">' +
          '<div class="pk-orang"><strong>' + esc(r.nama || '-') + '</strong>' +
          '<small class="meta">' + esc([r.nomor_induk, r.kelas, r.peran && r.peran !== 'Peserta' ? r.peran : '', r.cabang || ''].filter(Boolean).join(' • ') || '—') + '</small>' +
          '<small class="meta">' + esc(metaAsal(r) || '—') + '</small>' +
          (r.di_luar_daftar ? '<small class="pk-tanda">Di luar daftar peserta</small>' : '') + '</div>' +
          '<div class="pk-status"><span class="pk-badge">' + badge + (r.waktu ? ' <small class="meta">' + esc(String(r.waktu).slice(-5)) + (r.sumber === 'scan' ? ' • QR' : '') + '</small>' : '') + '</span>' +
          '<div class="pilih-status">' + tombol + '</div></div></div>';
      });
      h += '</div></div>';
      var aktif = document.activeElement;
      var idFokus = aktif && aktif.id && slot.contains(aktif) ? aktif.id : '';
      var awalSel = idFokus ? aktif.selectionStart : 0, akhirSel = idFokus ? aktif.selectionEnd : 0;
      slot.innerHTML = h;
      if (idFokus) {
        var baru = slot.querySelector('#' + idFokus);
        if (baru) { try { baru.focus(); baru.setSelectionRange(awalSel, akhirSel); } catch (e) {} }
      }
    }

    /* Muat ulang data (hit cache hasil _sesudah → 0 panggilan tambahan) lalu gambar ulang. */
    function bacaUlang() {
      return Q('presensi.daftar', payDaftar()).then(function (r) {
        if (ctx.basi() || !r) return;
        data = r;
        gambarAtas();
        gambarDaftar();
      }).catch(function () { return muat(true); });
    }

    function gantiStatus(row, statusBaru) {
      var key = row.jenis_orang + '|' + row.id_orang;
      if (sibuk[key]) return;
      sibuk[key] = 1;
      var idx = tampil.indexOf(row);
      var el = ctx.el.querySelector('[data-pk-row="' + idx + '"]');
      if (el) el.classList.add('pk-sibuk');
      var status = row.status === statusBaru ? '' : statusBaru;
      var sesudah = [['presensi.daftar', payDaftar()], ['presensi.kegiatan', {}]];
      T('presensi.simpan', { jenis_kegiatan: jk, id_kegiatan: idKeg, jenis_orang: row.jenis_orang, id_orang: row.id_orang, status: status, sumber: 'manual', peran: row.peran || 'Peserta' }, { lengkap: true, sesudah: sesudah })
        .then(function () {
          delete sibuk[key];
          Kom.toast(!status ? (row.nama + ': status dikosongkan.' + '') : (row.nama + ': ' + status + ' tercatat.'));
          return bacaUlang();
        })
        .catch(function (er) {
          delete sibuk[key];
          var e2 = ctx.el.querySelector('.pk-sibuk'); if (e2) e2.classList.remove('pk-sibuk');
          Kom.toast(Kom.errMsg(er), 'galat');
        });
    }

    function scanTeks(teks) {
      teks = String(teks || '').trim();
      if (!teks) return;
      var now = Date.now();
      if (teks === kunciScan.teks && (now - kunciScan.t < 3500 || _okLatar)) return;   // QR sama belum lewat 3,5 dtk (atau notifikasi masih tampil) → abaikan ganda
      kunciScan.teks = teks; kunciScan.t = now;
      var sesudah = [['presensi.daftar', payDaftar()], ['presensi.kegiatan', {}]];
      T('presensi.scan', { jenis_kegiatan: jk, id_kegiatan: idKeg, qr: teks, status: 'Hadir' }, { lengkap: true, sesudah: sesudah })
        .then(function (r) {
          r = (r && r.data) ? r.data : (r || {});
          var nama = r.nama || 'Peserta';
          var ganda = !!r.ganda;
          var asal = [r.nomor_induk, r.jenis_orang === 'santri' ? 'Santri' : 'Ustadz/ah'].filter(Boolean).join(' • ');
          var waktu = r.waktu ? 'Waktu: ' + r.waktu : '';
          notifQr_({
            jenis: ganda ? 'info' : 'sukses',
            label: ganda ? 'Sudah tercatat sebelumnya' : 'Alhamdulillah, kehadiran tercatat',
            nama: nama, meta: asal,
            status: (r.status || 'Hadir') + (ganda ? ' (sudah tercatat)' : ''),
            waktu: waktu
          });
          suaraAi_(ganda
            ? (nama + ' sudah tercatat hadir sebelumnya.')
            : ('Alhamdulillah, ' + nama + ' telah hadir. Terima kasih.'));
          Kom.toast(nama + (ganda ? ' sudah tercatat Hadir.' : ' — Hadir tercatat lewat QR.'), ganda ? 'info' : 'sukses');
          return bacaUlang();
        })
        .catch(function (er) {
          var pesan = Kom.errMsg(er);
          notifQr_({ jenis: 'galat', label: 'QR tidak terbaca', nama: pesan, pesan: 'Coba arahkan kamera lagi atau gunakan kolom manual.', waktu: '' });
          suaraAi_('Maaf, kartu tidak dikenali. Silakan coba lagi.');
          Kom.toast('QR: ' + pesan, 'galat');
        });
    }

    function gantiMode(m) {
      if (m === st.mode) return;
      st.mode = m; st.q = ''; st.kec = ''; st.unit = '';
      Q('presensi.daftar', payDaftar()).then(function (r) {
        if (ctx.basi() || !r) return;
        data = r;
        gambarAtas();
        gambarDaftar();
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
    }

    bangunKerangka();

    ctx.on('#pk-scan-mulai', 'click', function (e, t) {
      pastikanJsQR().then(function () {
        if (ctx.basi() || !pemindai) return;
        pemindai.mulai();
        t.hidden = true;
        var stop = ctx.el.querySelector('#pk-scan-stop'); if (stop) stop.hidden = false;
      }).catch(function (er) {
        var el = ctx.el.querySelector('#pk-scan-status');
        if (el) { el.textContent = Kom.errMsg(er); el.className = 'pk-scan-status galat'; }
      });
    });
    ctx.on('#pk-scan-stop', 'click', function (e, t) {
      if (pemindai) pemindai.hentikan();
      t.hidden = true;
      var mulai = ctx.el.querySelector('#pk-scan-mulai'); if (mulai) mulai.hidden = false;
      var el = ctx.el.querySelector('#pk-scan-status');
      if (el) { el.textContent = 'Kamera dihentikan.'; el.className = 'pk-scan-status meta'; }
    });
    ctx.on('#pk-token-simpan', 'click', function () {
      var inp = ctx.el.querySelector('#pk-token');
      var v = inp ? String(inp.value || '').trim() : '';
      if (!v) { Kom.toast('Tempel atau ketik kode kartu terlebih dahulu.', 'galat'); return; }
      scanTeks(v);
      if (inp) inp.value = '';
    });
    ctx.on('#pk-token', 'keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var b = ctx.el.querySelector('#pk-token-simpan'); if (b) b.click(); }
    });
    ctx.on('[data-pk-set]', 'click', function (e, t) {
      var row = tampil[Number(t.getAttribute('data-pk-i'))];
      if (row) gantiStatus(row, t.getAttribute('data-pk-set'));
    });
    ctx.on('[data-pk-mode]', 'click', function (e, t) { gantiMode(t.getAttribute('data-pk-mode')); });
    ctx.on('#pk-daftar-cari', 'input', debounce(function (e, t) { st.q = t.value; gambarDaftar(); }, 200));
    ctx.on('#pk-kec', 'change', function (e, t) { st.kec = t.value; gambarDaftar(); });
    ctx.on('#pk-unit', 'change', function (e, t) { st.unit = t.value; gambarDaftar(); });

    return muat(false);
  }
})();

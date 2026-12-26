/** Presensi Kegiatan Terpadu — semua kegiatan (Syahadah, Pembinaan, Pelatihan, Event, Munaqosah)
 *  Pemindaian QR kartu identitas ATAU pencarian manual (kecamatan / unit / nama) → Hadir / Izin / Sakit. */
(function () {
  var WARNA = { Hadir: 'hijau', Izin: 'biru', Sakit: 'amber' };
  var JENIS_SHA = ['syahadah', 'pembinaan', 'pelatihan', 'event', 'munaqosah'];

  /* Bunyi beep tiap QR terbaca (bisa dimatikan dari kotak centang di kartu pindai). */
  var bunyiAktif = (function () { try { return localStorage.getItem('pk_bunyi') !== '0'; } catch (e) { return true; } })();
  function simpanBunyi(v) { bunyiAktif = !!v; try { localStorage.setItem('pk_bunyi', v ? '1' : '0'); } catch (e) {} }
  function acakId_() { return 'pk-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function waktuLokal_() {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function namaJenis(j) {
    var m = { syahadah: 'Syahadah Guru', pembinaan: 'Pembinaan & Diklat', pelatihan: 'Pelatihan Paket A/B', event: 'Event', munaqosah: 'Munaqosah' };
    return m[j] || j || '-';
  }
  function muatQrKegiatan_(el, teks) {
    if (!el || !teks) return;
    if (typeof pastikanQr !== 'function') { el.textContent = String(teks); return; }
    pastikanQr().then(function (QR) {
      try {
        el.innerHTML = '';
        var qr = QR(0, 'M');
        qr.addData(String(teks));
        qr.make();
        el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
      } catch (e) { el.textContent = String(teks); }
    }).catch(function () { el.textContent = String(teks); });
  }

  function metaAsal(r) {
    var u = (r.nomor_unit ? '[' + r.nomor_unit + '] ' : '') + (r.nama_unit || '');
    return (u.trim() + (r.nama_kecamatan ? ' • ' + r.nama_kecamatan : '')).trim();
  }
  function galatHalaman(c, er) {
    c.el.innerHTML = Kom.kepala('Presensi Kegiatan', 'Kehadiran peserta seluruh kegiatan LPPTKA Kota Tarakan.', '') +
      '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
  }

  /* ====== Bunyi beep + getar setiap QR terbaca (sukses / sudah tercatat / gagal) ====== */
  var _ac = null;
  function audioScan_() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!_ac) _ac = new AC();
      if (_ac.state === 'suspended' && _ac.resume) _ac.resume();
      return _ac;
    } catch (e) { return null; }
  }
  function bunyiScan_(jenis) {
    var ac = audioScan_();
    if (ac) {
      try {
        var pola = jenis === 'galat' ? [[220, 0, .32]]
          : jenis === 'ulang' ? [[660, 0, .1], [660, .17, .1]]
          : jenis === 'info' ? [[660, 0, .12]]
          : jenis === 'pindai' ? [[1040, 0, .055]]
          : [[880, 0, .12]];
        pola.forEach(function (p) {
          var o = ac.createOscillator(), g = ac.createGain();
          o.type = 'sine'; o.frequency.value = p[0];
          var t0 = ac.currentTime + p[1];
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + p[2]);
          o.connect(g); g.connect(ac.destination);
          o.start(t0); o.stop(t0 + p[2] + 0.03);
        });
      } catch (e) {}
    }
    try {
      if (navigator.vibrate) navigator.vibrate(jenis === 'galat' ? [80, 60, 80] : ((jenis === 'ulang' || jenis === 'info') ? [40, 70, 40] : (jenis === 'pindai' ? 30 : 60)));
    } catch (e) {}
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
  function BuatPemindai(video, canvas, padaHasil, padaStatus, padaDeteksi) {
    var stream = null, aktif = false, raf = null, ctx2d = canvas.getContext('2d', { willReadFrequently: true });
    var kodeTerakhir = '', tDeteksi = 0;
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
          if (kode && kode.data) {
            var dataQr = String(kode.data);
            var sekarang = Date.now();
            if (dataQr !== kodeTerakhir || (sekarang - tDeteksi) >= 3500) {
              kodeTerakhir = dataQr;
              tDeteksi = sekarang;
              if (padaDeteksi) padaDeteksi(dataQr);
              if (padaHasil) padaHasil(dataQr);
            }
          }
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

  /* ====== Antrean offline scan (localStorage) — pola gas-scan-qr-petugas ====== */
  var _sinkronJalan = false;
  function kunciAntreAll_() {
    var d = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('pkq:') === 0) d.push(k);
      }
    } catch (e) {}
    return d;
  }
  function bacaAntre_(kunci) { try { return JSON.parse(localStorage.getItem(kunci) || '[]'); } catch (e) { return []; } }
  function simpanAntre_(kunci, q) {
    try { if (q && q.length) localStorage.setItem(kunci, JSON.stringify(q)); else localStorage.removeItem(kunci); } catch (e) {}
  }
  function antreOffline_(item) {
    var k = 'pkq:' + item.jenis_kegiatan + ':' + item.id_kegiatan;
    var q = bacaAntre_(k);
    if (!q.some(function (x) { return x.clientId === item.clientId; })) q.push(item);
    simpanAntre_(k, q);
    return q.length;
  }
  /** Kirim semua antrean offline ke server (idempoten via clientId); lalu beri tahu halaman lewat event. */
  function sinkronAntre_() {
    if (_sinkronJalan || !navigator.onLine) return Promise.resolve(null);
    try { if (!window.Sesi || !Sesi.muatToken()) return Promise.resolve(null); } catch (e) { return Promise.resolve(null); }
    var items = [], kunciAsal = [];
    kunciAntreAll_().forEach(function (k) {
      var q = bacaAntre_(k);
      if (q.length) { kunciAsal.push(k); items = items.concat(q); }
    });
    if (!items.length) return Promise.resolve(null);
    _sinkronJalan = true;
    return T('presensi.sync', { items: items.slice(0, 200) }, { lengkap: true, diam: true })
      .then(function (r) {
        var d = (r && r.data) ? r.data : (r || {});
        var selesai = {};
        (d.hasil || []).forEach(function (h) { if (h && h.clientId) selesai[h.clientId] = 1; });
        kunciAsal.forEach(function (k) {
          var q = bacaAntre_(k).filter(function (x) { return !selesai[x.clientId]; });
          simpanAntre_(k, q);
        });
        var sah = Number(d.sah) || 0;
        if (sah) Kom.toast(sah + ' scan offline tersinkron.', 'sukses');
        try { window.dispatchEvent(new CustomEvent('pk-sinkron', { detail: d })); } catch (e) {}
        return d;
      })
      .catch(function () { return null; })
      .then(function (d) { _sinkronJalan = false; return d; });
  }
  setInterval(function () { sinkronAntre_(); }, 20000);
  window.addEventListener('online', function () { sinkronAntre_(); });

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
      var modeMandiri = String(q.mode || '') === 'mandiri';
      if (jk && idKeg) return renderPresensi(ctx, jk, idKeg, modeMandiri);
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
          '<td><span class="badge-pill hijau">Hadir ' + (k.hadir || 0) + '</span> <span class="badge-pill biru">Izin ' + (k.izin || 0) + '</span> <span class="badge-pill amber">Sakit ' + (k.sakit || 0) + '</span></td>';
        var aksi = '';
        if (k.boleh_kelola) aksi += '<a class="btn btn-kecil btn-hijau" href="#/presensi-kegiatan?jk=' + encodeURIComponent(k.jenis_kegiatan) + '&id=' + encodeURIComponent(k.id_kegiatan) + '">Kelola</a> ';
        if (k.boleh_mandiri) aksi += '<a class="btn btn-kecil btn-ghost" href="#/presensi-kegiatan?jk=' + encodeURIComponent(k.jenis_kegiatan) + '&id=' + encodeURIComponent(k.id_kegiatan) + '&mode=mandiri">Absen mandiri</a>';
        if (!aksi) aksi = '<span class="meta">—</span>';
        h += '<td class="kolom-aksi">' + aksi + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
      ctx.el.innerHTML = h;
    }
    ctx.on('#pk-cari', 'input', debounce(function (e, t) { st.q = t.value; gambar(); }, 250));
    ctx.on('#pk-jenis', 'change', function (e, t) { st.jenis = t.value; gambar(); });
    ctx.on('#pk-segar', 'click', function () { muat(true); });
    return muat(false);
  }


  function renderMandiri(ctx, jk, idKeg, data) {
    var m = (data && data.mandiri) || {};
    var me = Sesi.me() || {};
    var pemindaiKeg = null;
    function absenPayload(extra) {
      var pay = Object.assign({ jenis_kegiatan: jk, id_kegiatan: idKeg }, extra || {});
      return pay;
    }
    function setelahMandiri(r) {
      r = r || {};
      Kom.toast((r.nama || 'Anda') + (r.ganda ? ' sudah tercatat hadir.' : ' — kehadiran tercatat.'), r.ganda ? 'info' : 'sukses');
      notifQr_({ jenis: r.ganda ? 'info' : 'sukses', label: r.ganda ? 'Sudah hadir' : 'Kehadiran tercatat', nama: r.nama || me.nama || 'Peserta', status: 'Hadir' });
    }
    function kirimMandiri(pay) {
      return T('presensi.mandiri', pay, { lengkap: true }).then(function (res) {
        var d = (res && res.data) ? res.data : (res || {});
        return setelahMandiri(d);
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); notifQr_({ jenis: 'galat', label: 'Gagal absen', nama: Kom.errMsg(er) }); });
    }
    function bangunMandiri() {
      var keg = (data && data.kegiatan) || {};
      var h = Kom.kepala('Absen Mandiri', (keg.judul || 'Kegiatan'), '',
        '<a class="btn btn-ghost" href="#/presensi-kegiatan">‹ Daftar</a>');
      h += '<div class="kartu pk-mandiri"><div class="kartu-kepala"><div><h3>' + esc(keg.judul || '-') + '</h3>' +
        '<p class="meta">' + esc([Kom.tgl(keg.tanggal || ''), keg.waktu || '', keg.lokasi || ''].filter(Boolean).join(' • ')) + '</p></div></div>';
      h += '<p class="meta">Peserta <strong>tidak</strong> membuka mode petugas. Pindai <strong>QR kegiatan</strong> yang dibagikan panitia atau gunakan GPS di lokasi kegiatan.</p>';
      if (m.izin_qr) {
        h += '<div class="kartu pk-scan no-print"><h4>Pindai QR Kegiatan</h4><p class="meta">Arahkan kamera ke QR yang ditampilkan panitia (bukan QR kartu identitas).</p>' +
          '<div class="pk-kamera"><video id="pk-keg-video" class="pk-video" muted playsinline></video><canvas id="pk-keg-canvas" hidden></canvas>' +
          '<div class="pk-kamera-bawah"><div id="pk-keg-status" class="pk-scan-status meta">Kamera belum aktif.</div></div></div>' +
          '<div class="toolbar-kanan"><button type="button" class="btn btn-hijau" id="pk-keg-mulai">▣ Mulai Pindai QR Kegiatan</button>' +
          '<button type="button" class="btn btn-ghost" id="pk-keg-stop" hidden>■ Hentikan</button></div></div>' +
          '<div class="pk-manual"><label class="bidang" style="flex:1"><span>Atau tempel kode QR kegiatan</span>' +
          '<input id="pk-keg-kode" type="text" placeholder="LPPTKA:KEG:pembinaan:…"/></label>' +
          '<button type="button" class="btn btn-hijau" id="pk-keg-kirim">Kirim</button></div></div>';
      }
      if (m.izin_lokasi) {
        h += '<div class="kartu"><h4>Absen dengan Lokasi</h4><p class="meta">Radius diizinkan: <strong>' + (m.radius_m || 150) + ' m</strong> dari titik kegiatan.</p>' +
          '<button type="button" class="btn btn-hijau" id="pk-lokasi">📍 Catat Hadir (GPS)</button><p id="pk-lokasi-info" class="meta"></p></div>';
      }
      if (!m.izin_qr && !m.izin_lokasi) {
        h += '<div class="kosong-kartu"><p class="galat">Admin belum mengaktifkan absen mandiri untuk kegiatan ini.</p></div>';
      }
      h += '</div>';
      ctx.el.innerHTML = h;
      if (m.izin_qr) {
        var video = ctx.el.querySelector('#pk-keg-video'), canvas = ctx.el.querySelector('#pk-keg-canvas');
        pemindaiKeg = BuatPemindai(video, canvas, function (teks) { kirimMandiri(absenPayload({ qr: teks })); }, function (msg, gal) {
          var el = ctx.el.querySelector('#pk-keg-status'); if (el) { el.textContent = msg; el.className = 'pk-scan-status ' + (gal ? 'galat' : 'pk-scan-aktif'); }
        });
        ctx.on('#pk-keg-mulai', 'click', function () {
          pastikanJsQR().then(function () { if (pemindaiKeg) pemindaiKeg.mulai(); }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('#pk-keg-stop', 'click', function () { if (pemindaiKeg) pemindaiKeg.hentikan(); });
        ctx.on('#pk-keg-kirim', 'click', function () {
          var v = ctx.el.querySelector('#pk-keg-kode'); var s = v ? String(v.value || '').trim() : '';
          if (!s) return Kom.toast('Isi kode QR kegiatan.', 'galat');
          kirimMandiri(absenPayload({ qr: s }));
        });
      }
      if (m.izin_lokasi) {
        ctx.on('#pk-lokasi', 'click', function () {
          var info = ctx.el.querySelector('#pk-lokasi-info');
          if (!navigator.geolocation) { Kom.toast('GPS tidak didukung di perangkat ini.', 'galat'); return; }
          if (info) info.textContent = 'Mengambil lokasi…';
          navigator.geolocation.getCurrentPosition(function (pos) {
            kirimMandiri(absenPayload({ lat: pos.coords.latitude, lng: pos.coords.longitude }));
            if (info) info.textContent = 'Koordinat dikirim (' + pos.coords.latitude.toFixed(5) + ', ' + pos.coords.longitude.toFixed(5) + ').';
          }, function (er) {
            Kom.toast('Gagal membaca GPS: ' + (er.message || er.code), 'galat');
            if (info) info.textContent = 'Izinkan lokasi di browser / HP.';
          }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
        });
      }
    }
    return bangunMandiri();
  }

  /* ================= PRESENSI SATU KEGIATAN ================= */
  function renderPresensi(ctx, jk, idKeg, paksaMandiri) {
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
          '<div class="pk-kamera-bawah"><div id="pk-scan-status" class="pk-scan-status meta">Kamera belum aktif.</div><span id="pk-net" class="pk-net">Memeriksa jaringan…</span>' +
          '<label class="pk-bunyi" title="Bunyi beep tiap QR terbaca"><input type="checkbox" id="pk-bunyi-aktif"' + (bunyiAktif ? ' checked' : '') + '/> 🔔 Bunyi</label></div></div>' +
          '<div class="pk-manual"><label class="bidang" style="flex:1;min-width:0"><span>Atau tempel / ketik kode kartu (LPPTKA:…)</span>' +
          '<input id="pk-token" type="text" autocomplete="off" placeholder="LPPTKA:sdm:SDM-XXXXXX:…"/></label>' +
          '<button type="button" class="btn btn-hijau" id="pk-token-simpan">Catat Hadir</button></div>' +
          '<div id="pk-antre-info" class="pk-antre" hidden></div>' +
          '<div class="pk-log"><strong>Scan terakhir (termasuk offline)</strong><div id="pk-log-offline" class="pk-log-list"></div></div>' +
        '</div>' +
        '<div id="pk-daftar-slot"></div>';

      var video = ctx.el.querySelector('#pk-video');
      var canvas = ctx.el.querySelector('#pk-canvas');
      pemindai = BuatPemindai(video, canvas, function (teks) { scanTeks(teks, true); }, function (pesan, galat) {
        var el = ctx.el.querySelector('#pk-scan-status');
        if (el) { el.textContent = pesan; el.className = 'pk-scan-status ' + (galat ? 'galat' : 'pk-scan-aktif'); }
      }, function (teksDeteksi) {
        /* Beep + getar SEKETIKA saat QR pertama terbaca — sebelum loading/cek data (selalu, bukan hanya opsi bunyi). */
        var sama = String(teksDeteksi) === kunciScan.teks;
        if (sama && (Date.now() - kunciScan.t < 3500 || _okLatar)) return;
        bunyiScan_('pindai');
      });
      if (window.Router && Router._pembersih) Router._pembersih.push(function () {
        if (pemindai) pemindai.hentikan(); tutupNotifQr();
        try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
        window.removeEventListener('online', _saatOnline); window.removeEventListener('offline', _saatOffline);
        window.removeEventListener('pk-sinkron', _saatSinkron);
        if (_antreTimer) { clearInterval(_antreTimer); _antreTimer = null; }
      });
      window.addEventListener('online', _saatOnline);
      window.addEventListener('offline', _saatOffline);
      window.addEventListener('pk-sinkron', _saatSinkron);
      perbaruiJaringan_();
    }
    var _antreTimer = null;
    function _saatOnline() { perbaruiJaringan_(); sinkronAntre_(); }
    function _saatOffline() { perbaruiJaringan_(); }
    function _saatSinkron(e) {
      if (ctx.basi()) return;
      perbaruiJaringan_();
      var d = (e && e.detail) || {};
      if (d.hasil && d.hasil.length) {
        if (d.hasil.some(function (h) { return h && h.ok && h.status; })) bacaUlang();
      }
    }

    function muat(paksa) {
      return Promise.all([Q('presensi.daftar', payDaftar(), paksa ? { paksa: true } : undefined), Q('ref.data', {})]).then(function (r) {
        if (ctx.basi()) return;
        data = r[0] || { baris: [], ringkas: {} };
        Kom.ref = r[1];
        if (paksaMandiri || data.boleh_kelola === false) {
          if (data.boleh_mandiri !== false) return renderMandiri(ctx, jk, idKeg, data);
          galatHalaman(ctx, { message: 'Anda tidak berhak mengelola maupun absen mandiri pada kegiatan ini.' });
          return;
        }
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
      var m = (data && data.mandiri) || {};
      if (data && data.boleh_kelola && m.izin_qr && m.qr_kegiatan) {
        h += '<div class="kartu pk-qr-panitia no-print"><div class="kartu-kepala"><div><h3>QR Kegiatan untuk Peserta</h3>' +
          '<p class="meta">Bagikan QR ini agar peserta absen mandiri (bukan QR kartu identitas).</p></div></div>' +
          '<div class="qr-kotak" id="pk-qr-keg"></div>' +
          '<p class="meta"><code id="pk-qr-keg-teks">' + esc(m.qr_kegiatan) + '</code> ' +
          '<button type="button" class="btn btn-kecil btn-ghost" id="pk-salin-qr-keg">Salin</button></p></div>';
      }
      var slot = ctx.el.querySelector('#pk-slot-atas');
      if (slot) slot.innerHTML = h;
      if (m.qr_kegiatan) {
        var elQr = ctx.el.querySelector('#pk-qr-keg');
        if (elQr) muatQrKegiatan_(elQr, m.qr_kegiatan);
        ctx.on('#pk-salin-qr-keg', 'click', function () {
          var k = m.qr_kegiatan;
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(k).then(function () { Kom.toast('Kode QR kegiatan disalin.', 'sukses'); }).catch(function () { Kom.toast(k, 'info'); });
          else Kom.toast(k, 'info');
        });
      }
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

    function tokenQr_(teks) {
      teks = String(teks || '').trim();
      var rows = (data && data.baris) || [];
      var m = /LPPTKA:(sdm|santri):([^:\s]+):/i.exec(teks);
      if (m) {
        var jns = m[1].toLowerCase(), id = String(m[2]);
        for (var i = 0; i < rows.length; i++) {
          if (rows[i].jenis_orang === jns && String(rows[i].id_orang) === id) return rows[i];
        }
      }
      for (var j = 0; j < rows.length; j++) if (rows[j].token && rows[j].token === teks) return rows[j];
      return null;
    }

    /* Status inline (tidak menutupi kamera): nama tampil seketika dari daftar di HP. */
    function kartuMenunggu(nama, ket) {
      var el = ctx.el.querySelector('#pk-scan-status');
      if (el) { el.textContent = (nama ? nama + ' — ' : '') + (ket || 'Mencatat kehadiran…'); el.className = 'pk-scan-status pk-scan-aktif'; }
    }
    function tampilkanHasil_(o) {
      notifQr_({
        jenis: o.ganda ? 'info' : 'sukses',
        label: o.label || (o.ganda ? 'Sudah tercatat sebelumnya' : 'Alhamdulillah, kehadiran tercatat'),
        nama: o.nama || 'Peserta', meta: o.meta || '',
        status: o.status || 'Hadir',
        waktu: o.waktu ? ('Waktu: ' + o.waktu) : ''
      });
      if (bunyiAktif) bunyiScan_(o.ganda ? 'info' : 'sukses');
      suaraAi_(o.ganda ? ((o.nama || 'Peserta') + ' sudah tercatat hadir sebelumnya.')
        : ('Alhamdulillah, ' + (o.nama || 'Peserta') + ' telah hadir. Terima kasih.'));
    }
    function tampilkanGalat_(pesan) {
      notifQr_({ jenis: 'galat', label: 'QR tidak terbaca', nama: pesan, pesan: 'Coba arahkan kamera lagi atau gunakan kolom manual.', waktu: '' });
      if (bunyiAktif) bunyiScan_('galat');
      suaraAi_('Maaf, kartu tidak dikenali. Silakan coba lagi.');
    }

    /* Tandai baris di daftar HP (tampilan sementara; server tetap penentu). */
    function tandaiLokal_(row, waktu) {
      if (!row) return;
      row.status = 'Hadir'; row.waktu = waktu; row.sumber = 'scan';
      gambarAtas(); gambarDaftar();
    }

    function perbaruiJaringan_() {
      var elNet = ctx.el.querySelector('#pk-net');
      var elAntre = ctx.el.querySelector('#pk-antre-info');
      var n = bacaAntre_('pkq:' + jk + ':' + idKeg).length;
      if (elNet) {
        if (navigator.onLine) {
          elNet.innerHTML = n ? '<span class="pk-net-amber">☁ ' + n + ' scan menunggu sinkron</span>' : '<span class="pk-net-ok">✓ Tersambung</span>';
        } else {
          elNet.innerHTML = '<span class="pk-net-red">✕ Offline · ' + n + ' antrean</span>';
        }
      }
      if (elAntre) {
        elAntre.hidden = !n;
        elAntre.textContent = n ? (n + ' scan offline tersimpan di perangkat ini. Akan terkirim otomatis saat jaringan kembali.') : '';
      }
    }

    function scanTeks(teks, dariKamera) {
      teks = String(teks || '').trim();
      if (!teks) return;
      var now = Date.now();
      if (teks === kunciScan.teks && (now - kunciScan.t < 3500 || _okLatar)) return;   // QR sama belum lewat 3,5 dtk (atau notifikasi masih tampil) → abaikan ganda
      kunciScan.teks = teks; kunciScan.t = now;

      var row = tokenQr_(teks);
      var nama = row ? row.nama : '';
      var asal = row ? [row.nomor_induk, row.jenis_orang === 'santri' ? 'Santri' : 'Ustadz/ah'].filter(Boolean).join(' • ') : '';
      var kunciAntre = 'pkq:' + jk + ':' + idKeg;
      var item = {
        clientId: acakId_(), jenis_kegiatan: jk, id_kegiatan: idKeg, qr: teks, status: 'Hadir',
        waktu: waktuLokal_(), perangkat: String(navigator.userAgent || '').slice(0, 50)
      };
      var sesudah = [['presensi.daftar', payDaftar()], ['presensi.kegiatan', {}]];

      function masukAntre_(label) {
        /* Duplikat lokal: QR yang sama sudah ada di antrean offline kegiatan ini → jangan dobel. */
        var sudahDiAntre = bacaAntre_(kunciAntre).some(function (x) { return String(x.qr || '').trim() === teks; });
        if (sudahDiAntre) {
          notifQr_({ jenis: 'info', label: 'Sudah tercatat (offline)', nama: nama || 'Peserta', meta: asal, status: 'Sudah tercatat', pesan: 'QR ini sudah ada di antrean offline.', waktu: 'Waktu: ' + item.waktu });
          if (bunyiAktif) bunyiScan_('ulang');
          Kom.toast(nama ? (nama + ' sudah ada di antrean offline.') : 'QR ini sudah ada di antrean offline.', 'info');
          return;
        }
        var n = antreOffline_(item);
        tambahLogOffline_(nama || 'Kartu tidak dikenal', item.waktu);
        var sudah = !!(row && row.status === 'Hadir');
        if (row) tandaiLokal_(row, item.waktu);
        notifQr_({
          jenis: row ? (sudah ? 'info' : 'sukses') : 'galat',
          label: label || (row ? (sudah ? 'Sudah tercatat (offline)' : 'Tersimpan offline') : 'QR tidak ada di daftar (offline)'),
          nama: nama || 'Peserta tidak dikenal', meta: asal,
          status: row ? (sudah ? 'Sudah tercatat' : 'Hadir') : '',
          pesan: n + ' scan menunggu sinkron · akan terkirim otomatis', waktu: 'Waktu: ' + item.waktu
        });
        if (bunyiAktif) bunyiScan_(row ? (sudah ? 'ulang' : 'sukses') : 'galat');
        Kom.toast(nama ? (nama + ' — tersimpan offline.') : 'QR tersimpan offline (akan diverifikasi saat online).', row ? 'sukses' : 'info');
        perbaruiJaringan_();
      }

      if (!navigator.onLine) { masukAntre_(); return; }

      if (row) kartuMenunggu(nama, 'Mencatat kehadiran…');
      T('presensi.scan', { jenis_kegiatan: jk, id_kegiatan: idKeg, qr: teks, status: 'Hadir', clientId: item.clientId, waktu: item.waktu, perangkat: item.perangkat }, { lengkap: true, sesudah: sesudah, batasMs: 15000 })
        .then(function (r) {
          r = (r && r.data) ? r.data : (r || {});
          var namaR = r.nama || nama || 'Peserta';
          tampilkanHasil_({
            ganda: !!r.ganda, nama: namaR,
            meta: [r.nomor_induk || (row ? row.nomor_induk : ''), r.jenis_orang === 'santri' ? 'Santri' : (r.jenis_orang === 'sdm' ? 'Ustadz/ah' : (row ? (row.jenis_orang === 'santri' ? 'Santri' : 'Ustadz/ah') : ''))].filter(Boolean).join(' • '),
            status: (r.status || 'Hadir') + (r.ganda ? ' (sudah tercatat)' : ''),
            waktu: r.waktu || item.waktu
          });
          Kom.toast(namaR + (r.ganda ? ' sudah tercatat Hadir.' : ' — Hadir tercatat lewat QR.'), r.ganda ? 'info' : 'sukses');
          bacaUlang();
          return null;
        })
        .catch(function (er) {
          /* Jaringan putus / timeout → simpan ke antrean offline (tidak hilang), bukan gagal. */
          if (er && er.code === 'JARINGAN') { masukAntre_('Tersimpan offline — jaringan terputus'); return; }
          var pesan = Kom.errMsg(er);
          tampilkanGalat_(pesan);
          Kom.toast('QR: ' + pesan, 'galat');
        });
    }

    /* Log kecil 8 scan terakhir (termasuk yang masih offline). */
    function tambahLogOffline_(nama, waktu) {
      var el = ctx.el.querySelector('#pk-log-offline');
      if (!el) return;
      var d = document.createElement('div');
      d.className = 'pk-log-baris';
      d.innerHTML = '<span>' + esc(nama) + '</span><small>Offline · ' + esc(String(waktu).slice(-5)) + '</small>';
      el.prepend(d);
      while (el.children.length > 8) el.lastChild.remove();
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

    function siapkanPetugas() {
      bangunKerangka();
      pasangEventPetugas_();
    }
    function pasangEventPetugas_() {
    ctx.on('#pk-scan-mulai', 'click', function (e, t) {
      audioScan_();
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
    ctx.on('#pk-bunyi-aktif', 'change', function (e, t) {
      simpanBunyi(!!t.checked);
      if (t.checked && bunyiAktif) bunyiScan_('sukses');
      Kom.toast(t.checked ? 'Bunyi beep aktif.' : 'Bunyi beep dimatikan.', 'info');
    });

    _antreTimer = setInterval(function () { perbaruiJaringan_(); sinkronAntre_(); }, 20000);
    } // pasangEventPetugas_

    ctx.el.innerHTML = '<div class="skeleton"></div>';
    return muat(false).then(function () {
      if (ctx.basi() || !data) return;
      if (paksaMandiri || data.boleh_kelola === false) return;
      siapkanPetugas();
    });
  }
})();

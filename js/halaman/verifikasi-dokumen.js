/** Verifikasi terpadu: sertifikat Syahadah, surat/dokumen lembaga — nomor atau QR */
(function () {
  function esc(s) {
    s = String(s == null ? '' : s);
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function parseKodeDariQr(teks) {
    var s = String(teks || '').trim();
    if (!s) return '';
    var m = /[?&#](?:token|t)=([^&\s#]+)/i.exec(s);
    if (m) { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
    if (s.indexOf('#') >= 0) {
      var bag = s.split('#')[1] || '';
      m = /[?&](?:token|t)=([^&]+)/.exec(bag);
      if (m) { try { return decodeURIComponent(m[1]); } catch (e2) { return m[1]; } }
    }
    return s;
  }

  function gambarHasil(out, r) {
    if (!out) return;
    if (!r || !r.valid) {
      out.innerHTML = '<div class="kartu-verif galat"><strong>Tidak sah / tidak ditemukan</strong><p>' + esc((r && r.pesan) || 'Data tidak valid.') + '</p></div>';
      return;
    }
    var judulOk = r.mode === 'token' ? '✓ Terverifikasi (token QR sah)' : '✓ Nomor ditemukan';
    var jenisLbl = r.jenis === 'guru' ? 'Sertifikat Syahadah Guru' : (r.jenis === 'munaqosah' ? 'Syahadah Munaqosah' : (r.jenis || 'Dokumen resmi'));
    var baris = '';
    if (r.nomor_syahadah || r.nomor) baris += '<tr><th>Nomor</th><td>' + esc(r.nomor_syahadah || r.nomor) + '</td></tr>';
    if (r.judul) baris += '<tr><th>Judul</th><td>' + esc(r.judul) + '</td></tr>';
    if (r.nama) baris += '<tr><th>Nama</th><td>' + esc(r.nama) + '</td></tr>';
    if (r.level) baris += '<tr><th>Tingkat</th><td>' + esc(r.level) + '</td></tr>';
    if (r.tanggal_terbit) baris += '<tr><th>Tanggal terbit</th><td>' + esc(r.tanggal_terbit) + '</td></tr>';
    if (r.instansi) baris += '<tr><th>Instansi</th><td>' + esc(r.instansi) + '</td></tr>';
  if (r.lembaga) baris += '<tr><th>Lembaga</th><td>' + esc(r.lembaga) + '</td></tr>';
    var peringatan = r.peringatan ? '<p class="meta" style="margin-top:10px">' + esc(r.peringatan) + '</p>' : '';
    out.innerHTML = '<div class="kartu-verif" style="border-color:#059669"><strong style="color:#059669">' + esc(judulOk) + '</strong> ' +
      Kom.badge(jenisLbl, 'hijau') + '</div>' +
      '<table class="tabel"><tbody>' + baris + '</tbody></table>' + peringatan;
  }

  function jalankanCek(ctx, inp, out) {
    var v = inp ? String(inp.value || '').trim() : '';
    if (!v) { if (out) out.innerHTML = '<p class="galat">Isian kosong. Tempel token QR atau ketik nomor dokumen/sertifikat.</p>'; return; }
    v = parseKodeDariQr(v);
    if (inp) inp.value = v;
    if (out) out.innerHTML = '<p class="meta">Memeriksa…</p>';
    return Q('verifikasi.cek', { kode: v }).then(function (r) {
      if (ctx.basi()) return;
      gambarHasil(out, r);
    }).catch(function (er) {
      if (!ctx.basi() && out) out.innerHTML = '<p class="galat">' + esc(Kom.errMsg(er)) + '</p>';
    });
  }

  function buatPemindai(video, canvas, padaKode) {
    var stream = null, aktif = false, raf = null, ctx2d = canvas.getContext('2d', { willReadFrequently: true });
    var terakhir = '', t0 = 0;
    function hentikan() {
      aktif = false;
      if (raf) cancelAnimationFrame(raf);
      if (stream) stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      stream = null;
      try {
        video.pause();
        video.srcObject = null;
        video.classList.remove('pk-video-on');
      } catch (e2) {}
    }
    function loop() {
      if (!aktif) return;
      if (video.readyState >= 2 && video.videoWidth) {
        var sk = Math.min(1, 640 / video.videoWidth);
        var w = Math.max(1, Math.round(video.videoWidth * sk));
        var h = Math.max(1, Math.round(video.videoHeight * sk));
        canvas.width = w; canvas.height = h;
        try {
          ctx2d.drawImage(video, 0, 0, w, h);
          var img = ctx2d.getImageData(0, 0, w, h);
          var hit = window.jsQR && window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
          if (hit && hit.data) {
            var kode = String(hit.data);
            var now = Date.now();
            if (kode !== terakhir || now - t0 > 3000) {
              terakhir = kode; t0 = now;
              if (padaKode) padaKode(parseKodeDariQr(kode));
            }
          }
        } catch (e3) {}
      }
      raf = requestAnimationFrame(loop);
    }
    return {
      mulai: function (statusEl) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (statusEl) statusEl.textContent = 'Kamera tidak didukung — gunakan kolom manual.';
          return;
        }
        function mulaiStream(konfigVideo) {
          return navigator.mediaDevices.getUserMedia({ video: konfigVideo, audio: false }).then(function (s) {
            stream = s;
            video.srcObject = s;
            video.setAttribute('playsinline', '');
            video.classList.add('pk-video-on');
            return video.play().then(function () {
              aktif = true;
              if (statusEl) statusEl.textContent = 'Arahkan ke QR pada dokumen atau sertifikat…';
              loop();
            });
          });
        }
        mulaiStream({ facingMode: { ideal: 'environment' }, width: { ideal: 1280 } })
          .catch(function () {
            return mulaiStream({ facingMode: 'user', width: { ideal: 1280 } });
          })
          .catch(function () {
            if (statusEl) statusEl.textContent = 'Izin kamera ditolak atau tidak tersedia — tempel kode secara manual.';
            video.classList.remove('pk-video-on');
          });
      },
      hentikan: hentikan
    };
  }

  window.renderVerifikasiUmum = function (ctx, opts) {
    opts = opts || {};
    var token0 = (ctx.q && (ctx.q.token || ctx.q.kode || ctx.q.t)) || '';
    if (!token0) {
      var m = /[?&](?:token|t|kode)=([^&]+)/.exec(location.hash || '');
      if (m) { try { token0 = decodeURIComponent(m[1]); } catch (x) { token0 = m[1]; } }
    }
    var publik = !!opts.publik;
    var h = publik
      ? '<div class="login-wrap"><div class="login-kartu verif-umum">'
      : '';
    if (!publik) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      h = Kom.kepala('Verifikasi Dokumen & Sertifikat',
        'Periksa keaslian surat remedial, dokumen lembaga, dan sertifikat Syahadah — pindai QR atau ketik nomor/token.', '') + h;
    } else {
      h += '<h1>Verifikasi Dokumen</h1><p class="tips">LPPTKA-BKPRMI Kota Tarakan</p>';
    }
    h += '<div class="kartu"><p class="meta">Format token: <code>nomor-dokumen.tanda</code> (dari QR). Nomor saja mencari arsip; verifikasi penuh membutuhkan token.</p>' +
      '<div class="toolbar" style="flex-wrap:wrap;gap:8px;margin-bottom:12px">' +
      '<input id="verif-kode" class="filter-pilih" style="flex:1;min-width:200px" placeholder="Nomor DOC/… atau SHD/… / tempel token QR" value="' + esc(token0) + '"/>' +
      '<button type="button" class="btn btn-hijau" id="verif-cek">Periksa</button>' +
      '<button type="button" class="btn btn-ghost" id="verif-scan-toggle">📷 Pindai QR</button></div>' +
      '<div id="verif-scan-wrap" class="pk-kamera-wrap" style="display:none;margin-bottom:12px">' +
      '<video id="verif-video" class="pk-video" playsinline muted></video><canvas id="verif-canvas" hidden></canvas>' +
      '<p class="meta" id="verif-scan-status"></p></div>' +
      '<div id="verif-out"></div></div>';
    if (publik) h += '</div></div>';
    Kom.gantiIsi(ctx.el, h);

    var pemindai = null;
    var inp = ctx.el.querySelector('#verif-kode');
    var out = ctx.el.querySelector('#verif-out');
    var wrapScan = ctx.el.querySelector('#verif-scan-wrap');

    function cek() { return jalankanCek(ctx, inp, out); }

    ctx.on('#verif-cek', 'click', function () { cek(); });
    ctx.on('#verif-kode', 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); cek(); } });

    ctx.on('#verif-scan-toggle', 'click', function () {
      if (!wrapScan) return;
      var tampil = wrapScan.style.display !== 'none';
      if (tampil) {
        wrapScan.style.display = 'none';
        if (pemindai) pemindai.hentikan();
        return;
      }
      pastikanJsQR().then(function () {
        if (ctx.basi()) return;
        wrapScan.style.display = 'block';
        var video = ctx.el.querySelector('#verif-video');
        var canvas = ctx.el.querySelector('#verif-canvas');
        var st = ctx.el.querySelector('#verif-scan-status');
        if (pemindai) pemindai.hentikan();
        pemindai = buatPemindai(video, canvas, function (kode) {
          if (inp) inp.value = kode;
          cek();
        });
        pemindai.mulai(st);
      }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
    });

    if (token0) cek();
    ctx.onCleanup = function () { if (pemindai) pemindai.hentikan(); };
  };

  Halaman['verifikasi-dok'] = {
    render: function (ctx) { window.renderVerifikasiUmum(ctx, {}); }
  };
})();
/** Halaman publik verifikasi syahadah — tanpa login */
Halaman.verifikasi = {
  render: function (ctx) {
    document.body.classList.add('halaman-masuk');
    document.body.classList.remove('halaman-app');
    var q = location.hash.split('?')[1] || '';
    var token = new URLSearchParams(q).get('token') || '';
    ctx.el.innerHTML =
      '<div class="login-wrap"><div class="login-kartu"><h1>Verifikasi Syahadah</h1>' +
      '<p class="tips">LPPTKA-BKPRMI Kota Tarakan</p><div id="hasil-verifikasi">Memeriksa…</div></div></div>';
  }
};

(function () {
  var asli = Halaman.verifikasi.render;
  Halaman.verifikasi.render = function (ctx) {
    asli(ctx);
    var q = location.hash.split('?')[1] || '';
    var token = new URLSearchParams(q).get('token') || '';
    var box = document.getElementById('hasil-verifikasi');
    if (!token) {
      box.innerHTML = '<p class="galat">Token tidak ditemukan. Gunakan tautan QR resmi.</p>';
      return;
    }
    return Q('verifikasi.syahadah', { token: token }).then(function (r) {
      if (ctx.basi() || !box) return;
      if (!r.valid) {
        box.innerHTML = '<p class="galat">' + (r.pesan || 'Dokumen tidak valid atau tidak ditemukan.') + '</p>';
        return;
      }
      box.innerHTML =
        '<p style="color:#059669;font-weight:600">✓ Dokumen sah</p>' +
        '<table class="tabel"><tr><th>Nomor</th><td>' + (r.nomor_syahadah || '') + '</td></tr>' +
        '<tr><th>Nama</th><td>' + (r.nama || '') + '</td></tr>' +
        '<tr><th>Level</th><td>' + (r.level || '') + '</td></tr>' +
        '<tr><th>Tanggal Terbit</th><td>' + (r.tanggal_terbit || '') + '</td></tr></table>';
    }).catch(function (er) {
      if (box) box.innerHTML = '<p class="galat">' + (er.message || er) + '</p>';
    });
  };
})();
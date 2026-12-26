/** Halaman publik verifikasi — tanpa login (token dari tautan QR) */
Halaman.verifikasi = {
  render: function (ctx) {
    document.body.classList.add('halaman-masuk');
    document.body.classList.remove('halaman-app');
    ctx.el.innerHTML =
      '<div class="login-wrap"><div class="login-kartu"><h1>Verifikasi Dokumen</h1>' +
      '<p class="tips">LPPTKA-BKPRMI Kota Tarakan</p><div id="hasil-verifikasi">Memuat…</div></div></div>';
    if (typeof window.renderVerifikasiUmum === 'function') {
      return window.renderVerifikasiUmum(ctx, { publik: true });
    }
    var box = document.getElementById('hasil-verifikasi');
    if (box) box.innerHTML = '<p class="galat">Modul verifikasi belum termuat. Muat ulang halaman.</p>';
  }
};
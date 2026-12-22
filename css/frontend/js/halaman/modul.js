/**
 * Fallback halaman generik — dipakai hanya untuk id menu yang tidak punya halaman khusus.
 * Halaman khusus: master.js, akademik.js, keuangan.js, munaqosah.js, pembinaan.js,
 * event.js, laporan-pengaturan.js, dashboard.js, login.js, verifikasi.js.
 */
window.AdaHalaman = function (id) { return !!(Halaman[id] && Halaman[id].render); };

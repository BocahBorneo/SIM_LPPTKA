/**
 * Bilah muat progres — hanya tampil bila permintaan benar-benar menunggu jaringan.
 * tundaSkeleton: jangan tampilkan bilah untuk panggilan berbasis cache (SWR).
 */
var Muat = {
  _t: null,
  mulai: function (tunda) {
    var b = document.getElementById('bilah-muat');
    if (!b) return;
    clearTimeout(Muat._t);
    if (tunda) return;
    Muat._t = setTimeout(function () { b.classList.add('aktif'); }, 120);
  },
  selesai: function () {
    clearTimeout(Muat._t);
    var b = document.getElementById('bilah-muat');
    if (b) b.classList.remove('aktif');
  }
};

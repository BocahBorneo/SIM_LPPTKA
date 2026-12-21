/** PWA — registrasi service worker (app.js) + tombol Pasang Aplikasi */
var Pwa = {
  _deferred: null,

  pasang: function () {
    var self = this;
    if (self._deferred) {
      self._deferred.prompt();
      return self._deferred.userChoice.then(function (ch) {
        if (ch.outcome === 'accepted') self._sembunyiTombol();
        self._deferred = null;
      });
    }
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
      Kom.toast('Di iOS: tombol Share → Add to Home Screen untuk memasang aplikasi.', 'info');
    } else {
      Kom.toast('Pasang dari menu browser (Install app / Tambahkan ke layar utama).', 'info');
    }
    return Promise.resolve();
  },

  _sembunyiTombol: function () {
    ['btn-pasang-app', 'btn-pasang-login'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.hidden = true;
    });
  },

  _tampilTombol: function () {
    ['btn-pasang-app', 'btn-pasang-login'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.hidden = false;
    });
  },

  daftar: function () {
    var self = this;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      self._deferred = e;
      self._tampilTombol();
    });
    window.addEventListener('appinstalled', function () {
      self._deferred = null;
      self._sembunyiTombol();
      if (window.Kom) Kom.toast('Aplikasi terpasang di perangkat Anda.');
    });
    if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
      self._sembunyiTombol();
    }
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && (t.id === 'btn-pasang-app' || t.id === 'btn-pasang-login')) {
        e.preventDefault();
        self.pasang();
      }
    });
  }
};
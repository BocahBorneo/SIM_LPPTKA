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
      Kom.toast('Di iPhone/iPad: tombol Share (□↑) → «Add to Home Screen» / «Tambahkan ke Layar Utama».', 'info');
    } else if (/Android/i.test(navigator.userAgent)) {
      Kom.toast('Di Android: menu browser (⋮) → «Install app» / «Instal aplikasi» / «Tambahkan ke Layar utama».', 'info');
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
    } else {
      /* HP: tombol selalu terlihat (prompt native atau panduan manual). Desktop: tampil bila ada beforeinstallprompt. */
      setTimeout(function () {
        var mobile = window.matchMedia && window.matchMedia('(max-width: 900px)').matches;
        if (mobile) self._tampilTombol();
        else if (!self._deferred) {
          var loginBtn = document.getElementById('btn-pasang-login');
          if (loginBtn) loginBtn.hidden = false;
        }
      }, 600);
    }
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && (t.id === 'btn-pasang-app' || t.id === 'btn-pasang-login')) {
        e.preventDefault();
        self.pasang();
      }
    });
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(function () {
        if (self._deferred) self._tampilTombol();
      }).catch(function () {});
    }
  }
};
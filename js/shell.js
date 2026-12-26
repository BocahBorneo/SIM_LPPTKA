var Shell = {
  IKON: {
    grid: '▦', chat: '💬', database: '◫', book: '◈', award: '★', medal: '◆', users: '◎', wallet: '◉',
    trophy: '♛', file: '▤', doc: '▣', bell: '◐', settings: '⚙'
  },

  gambar: function (boot) {
    var sb = document.getElementById('sidebar');
    var hdr = document.getElementById('header-app');
    if (!sb || !boot) return;
    var me = boot.me || {};
    var menu = boot.menu || [];
    var brand = boot.branding || {};
    var agenda = boot.agenda_terdekat || [];
    document.title = (brand.nama || 'SIM-LPPTKA') + ' — ' + (me.label_role || 'Dashboard');

    var html = '<div class="sb-brand"><div class="sb-logo-wrap">' +
      '<div class="sb-logo">' + Kom.logo() + '</div><div><strong>' + esc(brand.nama || 'SIM-LPPTKA Tarakan') + '</strong>' +
      '<small>' + esc(brand.tagline || 'Sistem Informasi Terpadu • Bumi Paguntaka') + '</small></div></div></div>';
    html += '<nav class="sb-nav">';
    menu.forEach(function (m) {
      if (m.anak && m.anak.length) {
        html += '<div class="sb-grup" data-grup="' + m.id + '">';
        html += '<button type="button" class="sb-induk" data-toggle="' + m.id + '">' +
          '<span class="sb-ikon" aria-hidden="true">' + (Shell.IKON[m.ikon] || '•') + '</span><span>' + esc(m.label) + '</span></button>';
        html += '<div class="sb-sub">';
        m.anak.forEach(function (a) {
          html += '<a href="#/' + a.id + '" data-menu-id="' + a.id + '">' + esc(a.label) + '</a>';
        });
        html += '</div></div>';
      } else {
        html += '<a href="#/' + m.id + '" data-menu-id="' + m.id + '"><span class="sb-ikon">' +
          (Shell.IKON[m.ikon] || '•') + '</span><span>' + esc(m.label) + '</span></a>';
      }
    });
    html += '</nav>';

    if (agenda.length) {
      html += '<div class="sb-agenda"><h4>Agenda Terdekat</h4><ul>';
      agenda.forEach(function (a) {
        html += '<li>' + esc(a.judul || '') + ' <span>' + esc((a.tanggal || '') + (a.waktu ? ' ' + a.waktu : '')) + '</span></li>';
      });
      html += '</ul></div>';
    }

    var jam = new Date();
    var jamStr = ('0' + jam.getHours()).slice(-2) + ':' + ('0' + jam.getMinutes()).slice(-2);
    html += '<div class="sb-foot">LPPTKA Tarakan | Diperbarui ' + jamStr +
      '<button type="button" class="btn-keluar" id="btn-keluar">↪ Keluar</button></div>';
    sb.innerHTML = html;

    var inisial = (me.nama || 'AD').split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    var bdg = boot.badge || {};
    var notif = (bdg.notif || 0) + (bdg.verifikasi_mq || 0) + (bdg.pendaftaran || 0);
    if (hdr) {
      hdr.innerHTML =
        '<button type="button" id="btn-menu" onclick="Shell.toggle()" aria-label="Menu">☰</button>' +
        '<div class="topbar-brand"><span class="tb-logo">☪</span><strong>SIM-LPPTKA</strong></div>' +
        '<div class="topbar-search"><span aria-hidden="true">⌕</span>' +
        '<input type="search" id="cari-global" placeholder="Cari santri, unit, guru…" autocomplete="off"/></div>' +
        '<span class="pill-ta">' + esc(brand.tahun_ajaran || '2026/2027') + '</span>' +
        '<div class="topbar-tools">' +
        '<button type="button" class="btn-icon" id="btn-pasang-app" title="Pasang aplikasi" hidden>📲</button>' +
        '<button type="button" class="btn-icon" title="Notifikasi">🔔' +
        (notif ? '<span class="badge-notif">' + notif + '</span>' : '') + '</button>' +
        '<button type="button" class="btn-icon" title="Pengaturan" onclick="location.hash=\'#/pengaturan\'">⚙</button>' +
        '<div class="topbar-user"><div class="topbar-avatar">' + inisial + '</div><div><strong>' + esc(me.nama || '') + '</strong>' +
        '<small>' + esc(me.label_role || '') + '</small></div></div></div>' +
        '<h1 id="judul-hal">Dashboard</h1>';
    }

    sb.querySelectorAll('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var g = btn.closest('.sb-grup');
        if (g) g.classList.toggle('terbuka');
      });
    });
    sb.querySelectorAll('.sb-nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      });
    });
    var btnKeluar = document.getElementById('btn-keluar');
    if (btnKeluar) btnKeluar.onclick = function () { Sesi.berakhir(); };

    window.removeEventListener('hashchange', Shell._aktif);
    window.addEventListener('hashchange', Shell._aktif);
    Shell._menu = menu;
    Shell._navBawah(boot);
    Shell._aktif();

    if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');

    var prefetch = [];
    var sudah = {};
    function antreMuat(halId) {
      if (!halId || sudah[halId]) return;
      sudah[halId] = 1;
      var H = Halaman[halId];
      if (H && H.muat) prefetch = prefetch.concat(H.muat({}));
    }
    antreMuat('dashboard');
    ['akademik', 'munaqosah', 'keuangan'].forEach(function (gid) {
      var gm = menu.filter(function (x) { return x.id === gid; })[0];
      if (gm) antreMuat(gm.anak && gm.anak[0] ? gm.anak[0].id : gm.id);
    });
    var punyaRef = prefetch.some(function (x) { return x[0] === 'ref.data'; });
    if (!punyaRef) prefetch.push(['ref.data', {}]);
    /* Gelombang 1 — hanya menu populer; prioritas antrean (bukan prefetch massal semua tab). */
    /* Tunda gelombang 1 — klik menu tidak menunggu antrean prefetch dashboard/modul. */
    if (prefetch.length && window.Data) {
      setTimeout(function () { Data.prefetch(prefetch, false); }, 1800);
    }

    /* Gelombang 2 — ringan: hanya submenu pertama tiap grup (sisanya: hover/touch di router). */
    (function () {
      var kunci = {}, unik = [];
      menu.forEach(function (m) {
        var hid = (m.anak && m.anak[0]) ? m.anak[0].id : m.id;
        var H = Halaman[hid];
        if (!H || !H.muat) return;
        try {
          H.muat({}).forEach(function (x) {
            if (x[0] === 'ref.data') return;
            var kk = x[0] + '|' + JSON.stringify(x[1] || {});
            if (kunci[kk]) return;
            kunci[kk] = 1;
            unik.push(x);
          });
        } catch (e) {}
      });
      var i = 0;
      function potong() {
        if (i >= unik.length || !window.Data) return;
        Data.prefetch(unik.slice(i, i + 3), false);
        i += 3;
        if (i < unik.length) { if (window.requestIdleCallback) requestIdleCallback(potong, { timeout: 6000 }); else setTimeout(potong, 1400); }
      }
      var mulai = function () {
        if (window.requestIdleCallback) requestIdleCallback(potong, { timeout: 5000 });
        else setTimeout(potong, 900);
      };
      setTimeout(mulai, 3200);
    })();
  },

  /** Bottom navigation (mobile, pola Stitch): 4 menu utama + Lainnya (buka drawer). */
  _navBawah: function (boot) {
    var el = document.getElementById('nav-bawah');
    if (!el) {
      el = document.createElement('nav');
      el.id = 'nav-bawah';
      el.className = 'nav-bawah';
      el.setAttribute('aria-label', 'Navigasi utama');
      document.body.appendChild(el);
    }
    var menu = (boot && boot.menu) || [];
    function cari(id) { return menu.filter(function (m) { return m.id === id; })[0]; }
    var items = [];
    function tambah(menuId, label, ikon) {
      var m = cari(menuId);
      if (!m) return;
      var anak0 = m.anak && m.anak[0];
      items.push({ id: anak0 ? anak0.id : m.id, grup: m.id, href: '#/' + (anak0 ? anak0.id : m.id), label: label, ikon: ikon });
    }
    tambah('dashboard', 'Dashboard', '▦');
    tambah('akademik', 'Akademik', '◈');
    tambah('munaqosah', 'Munaqosah', '★');
    tambah('keuangan', 'Keuangan', '◉');
    items.push({ id: '__lain', href: '#', label: 'Lainnya', ikon: '⋯', lain: true });
    el.innerHTML = items.map(function (it) {
      return '<a href="' + it.href + '" data-id="' + it.id + '"' + (it.grup ? ' data-grup="' + it.grup + '"' : '') +
        (it.lain ? ' data-lain="1"' : '') + '><span class="nb-ikon">' + it.ikon + '</span><span>' + esc(it.label) + '</span></a>';
    }).join('');
    el.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (a.getAttribute('data-lain')) { e.preventDefault(); Shell.toggle(); }
        else if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      });
    });
  },

  _labelMenu: function (id) {
    var menu = Shell._menu || [];
    var label = id;
    menu.forEach(function (m) {
      if (m.id === id) label = m.label || id;
      if (m.anak) {
        m.anak.forEach(function (a) {
          if (a.id === id) label = a.label || id;
        });
      }
    });
    return label;
  },

  _aktif: function () {
    var id = (location.hash.replace('#/', '').split('?')[0]) || 'dashboard';
    var jh = document.getElementById('judul-hal');
    if (jh) jh.textContent = Shell._labelMenu(id);
    var menu = Shell._menu || [];
    var grup = null;
    menu.forEach(function (m) {
      if (m.id === id || (m.anak && m.anak.some(function (a) { return a.id === id; }))) grup = m.id;
    });
    document.querySelectorAll('#nav-bawah a').forEach(function (a) {
      if (a.getAttribute('data-lain')) return;
      var cocok = a.getAttribute('data-id') === id || (a.getAttribute('data-grup') && a.getAttribute('data-grup') === grup);
      a.classList.toggle('aktif', !!cocok);
    });
    document.querySelectorAll('#sidebar a[data-menu-id]').forEach(function (a) {
      a.classList.toggle('aktif', a.getAttribute('data-menu-id') === id);
    });
    document.querySelectorAll('.sb-grup').forEach(function (g) {
      var has = g.querySelector('a[data-menu-id="' + id + '"]');
      if (has) {
        g.classList.add('terbuka');
        var induk = g.querySelector('.sb-induk');
        if (induk) induk.classList.add('aktif');
      } else {
        var induk2 = g.querySelector('.sb-induk');
        if (induk2) induk2.classList.remove('aktif');
      }
    });
    document.querySelectorAll('.sb-nav > a').forEach(function (a) {
      a.classList.toggle('aktif', a.getAttribute('data-menu-id') === id);
    });
  },

  toggle: function () {
    document.body.classList.toggle('sidebar-tutup');
  },

  judul: function (teks) {
    /* judul halaman ada di #isi .hal-header */
  }
};

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

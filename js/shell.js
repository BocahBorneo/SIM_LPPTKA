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

    document.body.classList.toggle('mode-portal', !!(boot.ui && boot.ui.portal));

    var inisial = (me.nama || 'AD').split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
    var bdg = boot.badge || {};
    var notif = (bdg.notif || 0) + (bdg.verifikasi_mq || 0) + (bdg.pendaftaran || 0);
    var mobil = window.innerWidth < 900;
    var namaTopbar = String(brand.nama_singkat || '').trim();
    if (!namaTopbar && !mobil) namaTopbar = String(brand.nama || 'SIM-LPPTKA').trim();
    var teksTopbar = namaTopbar
      ? '<strong class="tb-brand-nama" title="' + esc(brand.nama || '') + '">' + esc(namaTopbar) + '</strong>'
      : '';
    if (hdr) {
      hdr.innerHTML =
        '<button type="button" id="btn-menu" onclick="Shell.toggle()" aria-label="Menu">☰</button>' +
        '<div class="topbar-brand">' + Kom.logo('tb-logo-img') + teksTopbar + '</div>' +
        '<div class="topbar-search"><span aria-hidden="true">⌕</span>' +
        '<input type="search" id="cari-global" placeholder="' + esc((boot.ui && boot.ui.cari_placeholder) || 'Cari santri, unit, guru…') + '" autocomplete="off"/></div>' +
        '<span class="pill-ta">' + esc(brand.tahun_ajaran || '2026/2027') + '</span>' +
        '<div class="topbar-tools">' +
        '<button type="button" class="btn-icon btn-pasang-app" id="btn-pasang-app" title="Pasang aplikasi di layar utama" hidden aria-label="Pasang aplikasi">📲</button>' +
        '<button type="button" class="btn-icon" id="btn-notif" title="Notifikasi" aria-haspopup="true" aria-expanded="false">🔔' +
        (notif ? '<span class="badge-notif">' + notif + '</span>' : '') + '</button>' +
        '<button type="button" class="btn-icon" id="btn-pengaturan-top" title="Pengaturan aplikasi">⚙</button>' +
        '<div class="topbar-user"><div class="topbar-avatar">' + inisial + '</div><div><strong>' + esc(me.nama || '') + '</strong>' +
        '<small>' + esc(me.label_role || '') + '</small>' +
        ((me.roles && me.roles.length > 1) ? ('<div class="topbar-roles">' + me.roles.filter(function (r) { return r !== me.role; }).map(function (r) {
          return '<span class="badge-pill kecil">' + esc(String(r).replace(/_/g, ' ')) + '</span>';
        }).join('') + '</div>') : '') +
        '</div></div></div>' +
        '<h1 id="judul-hal">' + esc((boot.ui && boot.ui.judul_dashboard) || 'Dashboard') + '</h1>';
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

    Shell._ikatTopbar(boot);

    /* ref.data & dash: prefetchInti di app/sesi — submenu hanya hover router / saat dibuka. */
  },

  /** Tombol lonceng (antrean) & gear pengaturan di header. */
  _ikatTopbar: function (boot) {
    var bdg = (boot && boot.badge) || {};
    var btnS = document.getElementById('btn-pengaturan-top');
    if (btnS) {
      btnS.onclick = function () {
        location.hash = '#/pengaturan';
      };
    }
    var btnN = document.getElementById('btn-notif');
    if (!btnN) return;
    btnN.onclick = function (e) {
      e.stopPropagation();
      Shell._toggleNotif(btnN, bdg);
    };
  },

  _tutupNotif: function () {
    var panel = document.getElementById('topbar-notif-panel');
    var btn = document.getElementById('btn-notif');
    if (panel) panel.remove();
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (Shell._notifDocTutup) {
      document.removeEventListener('click', Shell._notifDocTutup);
      Shell._notifDocTutup = null;
    }
  },

  _toggleNotif: function (btn, bdg) {
    var ada = document.getElementById('topbar-notif-panel');
    if (ada) {
      Shell._tutupNotif();
      return;
    }
    var items = [];
    var p = bdg.pendaftaran || 0;
    var mq = bdg.verifikasi_mq || 0;
    if (p) items.push({ teks: p + ' pendaftaran menunggu verifikasi', href: '#/pendaftaran' });
    if (mq) items.push({ teks: mq + ' pengajuan munaqosah baru', href: '#/mq-daftar' });
    if (!items.length) items.push({ teks: 'Tidak ada antrean baru untuk peran Anda.', kosong: true });

    var wrap = btn.parentElement;
    if (!wrap) return;
    var panel = document.createElement('div');
    panel.id = 'topbar-notif-panel';
    panel.className = 'topbar-notif-panel';
    panel.setAttribute('role', 'menu');
    panel.innerHTML = '<div class="topbar-notif-kepala">Notifikasi</div><ul class="topbar-notif-list">' +
      items.map(function (it) {
        if (it.kosong) return '<li class="topbar-notif-kosong"><span>' + esc(it.teks) + '</span></li>';
        return '<li><a href="' + it.href + '" role="menuitem">' + esc(it.teks) + '</a></li>';
      }).join('') + '</ul>';
    wrap.appendChild(panel);
    btn.setAttribute('aria-expanded', 'true');
    panel.querySelectorAll('a[href^="#/"]').forEach(function (a) {
      a.addEventListener('click', function () { Shell._tutupNotif(); });
    });
    Shell._notifDocTutup = function (ev) {
      if (!panel.contains(ev.target) && ev.target !== btn && !btn.contains(ev.target)) Shell._tutupNotif();
    };
    setTimeout(function () { document.addEventListener('click', Shell._notifDocTutup); }, 0);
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
    var IKON_NB = { dashboard: '▦', akademik: '◈', munaqosah: '★', master: '◫', keuangan: '◉', dokumen: '▣', syahadah: '◆', pembinaan: '◎', laporan: '▤', pengaturan: '⚙' };
    var LABEL_NB = { dashboard: 'Beranda', akademik: 'Akademik', munaqosah: 'Munaqosah', master: 'Data', keuangan: 'Keuangan', dokumen: 'Dokumen', syahadah: 'Syahadah' };
    var items = [];
    ['dashboard', 'akademik', 'munaqosah', 'master', 'keuangan', 'dokumen', 'syahadah'].forEach(function (mid) {
      if (items.length >= 4) return;
      var m = cari(mid);
      if (!m) return;
      var targetId = (m.anak && m.anak.length) ? m.anak[0].id : m.id;
      items.push({ id: targetId, grup: m.id, href: '#/' + targetId, label: LABEL_NB[mid] || m.label, ikon: IKON_NB[mid] || '•' });
    });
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

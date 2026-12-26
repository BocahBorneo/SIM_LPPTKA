Halaman.masuk = {
  render: function (ctx) {
    document.body.classList.add('halaman-masuk');
    document.body.classList.remove('halaman-app');
    API.hangatkan('admin');
    return Q('auth.config', {}).then(function (cfg) {
      var app = (cfg && cfg.app) || 'SIM-LPPTKA Tarakan';
      ctx.el.innerHTML =
        '<div class="login-split">' +
        '<aside class="login-panel">' +
        '<div class="login-logo-ring">' + Kom.logo() + '</div>' +
        '<span class="login-salam">Assalamu\'alaikum, selamat datang</span>' +
        '<h1>' + esc(app) + '</h1>' +
        '<p class="tagline">Sistem Informasi Manajemen Terpadu • Bumi Paguntaka</p>' +
        '<dl class="login-info">' +
        '<div><dt>Terintegrasi</dt><dd>Data Santri, Ustadz & Unit TPA/TPQ</dd></div>' +
        '<div><dt>Tahun ajaran</dt><dd>2026 / 2027 Aktif</dd></div></dl>' +
        '<p class="login-foot">© 2026 LPPTKA-BKPRMI Kota Tarakan · Versi ' + (cfg.versi || '1.0.1') + '</p>' +
        '</aside>' +
        '<div class="login-area"><div class="login-wrap">' +
        '<div class="login-kartu">' +
        '<span class="login-badge">✓ Gerbang Akses Terverifikasi</span>' +
        '<h2>Masuk ke Sistem</h2>' +
        '<p class="sub">Gunakan akun Google resmi yang terdaftar pada lembaga untuk mengakses dashboard.</p>' +
        '<div id="google-btn"></div>' +
        '<p id="login-status" class="tips"></p>' +
        '<div class="login-info-box">Hanya akun Google yang ada pada <strong>whitelist</strong> administrator LPPTKA-BKPRMI Kota Tarakan yang dapat masuk.</div>' +
        '<p class="login-origin tips">Origin: <strong id="login-origin"></strong> — wajib terdaftar di Google Cloud → OAuth Client → <em>Authorized JavaScript origins</em>.</p>' +
        '<button type="button" class="btn btn-ghost btn-pasang" id="btn-pasang-login" hidden>📲 Pasang Aplikasi</button>' +
        '<p class="login-toggle"><button type="button" class="tautan-btn" id="btn-tampil-daftar">Belum punya akun? Daftar mandiri</button></p>' +
        '<div id="panel-daftar" class="login-daftar" hidden>' +
        '<h3>Daftar Mandiri</h3>' +
        '<p class="sub">Isi data Anda. Jabatan yang dipilih menentukan role usulan. Verifikasi diproses admin sesuai jenjang wilayah.</p>' +
        '<form id="form-daftar"><div class="form-grid-daftar">' +
        '<label><span>Nama lengkap *</span><input name="nama" required autocomplete="name"/></label>' +
        '<label><span>Email Google *</span><input name="email" type="email" required autocomplete="email" placeholder="sama dengan akun Google saat masuk"/></label>' +
        '<label><span>WhatsApp / HP *</span><input name="telepon" required placeholder="08xx / 62xx"/></label>' +
        '<label><span>Jabatan *</span><select name="jabatan" id="fld-jabatan" required><option value="">Memuat…</option></select></label>' +
        '<label class="lebar"><span>Kecamatan *</span><select name="id_kecamatan" id="fld-kecamatan" required><option value="">Memuat…</option></select></label>' +
        '<label class="lebar"><span>Unit TPA/TPQ *</span><select name="id_unit" id="fld-unit" required disabled><option value="">Pilih kecamatan terlebih dahulu</option></select></label>' +
        '<label class="lebar"><span>Catatan (opsional)</span><textarea name="catatan" rows="2" placeholder="Informasi tambahan untuk admin verifikator"></textarea></label>' +
        '</div><button type="submit" class="btn btn-hijau lebar">Kirim Pendaftaran</button></form>' +
        '<p id="daftar-status" class="tips"></p></div>' +
        '<details class="login-darurat"><summary>Akses darurat</summary>' +
        '<form id="form-darurat"><input name="username" placeholder="Username" autocomplete="username"/>' +
        '<input name="password" type="password" placeholder="Password" autocomplete="current-password"/>' +
        '<input name="email_asli" placeholder="Email pengguna (opsional)"/>' +
        '<button type="submit">Masuk darurat</button></form></details>' +
        '</div>' +
        '<div id="akses-ditolak" class="kartu-akses-ditolak" hidden>' +
        '<h3>🛡 Akses Ditolak</h3>' +
        '<p id="pesan-ditolak">Akun belum terdaftar atau nonaktif.</p>' +
        '<button type="button" class="btn btn-ghost" id="btn-tutup-ditolak">Keluar</button></div>' +
        '</div></div></div>';

      var elOrigin = document.getElementById('login-origin');
      if (elOrigin) elOrigin.textContent = location.origin || window.location.href.split('/').slice(0, 3).join('/');

      var elStatus = document.getElementById('login-status');
      if (typeof apiSiap === 'function' && !apiSiap()) {
        elStatus.innerHTML = '<span class="galat">GAS_API_URL belum diatur di frontend (js/config.js).</span>';
      } else if (!cfg.google_client_id) {
        elStatus.innerHTML =
          '<span class="galat">GOOGLE_CLIENT_ID belum diatur di backend (Script Properties).</span>';
      } else {
        muatGis(cfg.google_client_id, function () {
          if (window.google && google.accounts) {
            google.accounts.id.initialize({
              client_id: cfg.google_client_id,
              callback: function (res) { prosesLoginGoogle(res.credential); },
              auto_select: false,
              cancel_on_tap_outside: true
            });
            google.accounts.id.renderButton(document.getElementById('google-btn'), {
              theme: 'filled_blue', size: 'large', width: 360, text: 'signin_with', locale: 'id'
            });
          } else {
            elStatus.innerHTML = '<span class="galat">Gagal memuat Google Sign-In. Periksa pemblokiran skrip atau origin OAuth.</span>';
          }
        });
      }
      ctx.on('#form-darurat', 'submit', function (e, f) {
        e.preventDefault();
        var fd = new FormData(f);
        prosesLoginDarurat({
          jenis: 'darurat',
          username: fd.get('username'),
          password: fd.get('password'),
          email_asli: fd.get('email_asli')
        });
      });
      ctx.on('#btn-tutup-ditolak', 'click', function () {
        document.getElementById('akses-ditolak').hidden = true;
      });

      var panelDaftar = document.getElementById('panel-daftar');
      var formDaftar = document.getElementById('form-daftar');
      ctx.on('#btn-tampil-daftar', 'click', function () {
        if (!panelDaftar) return;
        var buka = panelDaftar.hidden;
        panelDaftar.hidden = !buka;
        if (buka && apiSiap()) isiOpsiDaftar();
      });

      var dataDaftar = { kecamatan: [], unit: [] };

      function isiUnitKec(kecId) {
        var fu = document.getElementById('fld-unit');
        if (!fu) return;
        if (!kecId) {
          fu.innerHTML = '<option value="">Pilih kecamatan terlebih dahulu</option>';
          fu.disabled = true;
          return;
        }
        var daftar = (dataDaftar.unit || []).filter(function (u) {
          return String(u.id_kecamatan || '') === String(kecId);
        });
        if (!daftar.length) {
          fu.innerHTML = '<option value="">Belum ada unit di kecamatan ini</option>';
          fu.disabled = true;
          return;
        }
        fu.disabled = false;
        fu.innerHTML = '<option value="">— Pilih unit —</option>' + daftar.map(function (u) {
          var lbl = (u.nomor_unit ? '[' + u.nomor_unit + '] ' : '') + (u.nama || u.nama_unit || '') + (u.jenis ? ' · ' + u.jenis : '');
          return '<option value="' + esc(u.id_unit) + '">' + esc(lbl) + '</option>';
        }).join('');
      }

      function isiOpsiDaftar() {
        var fj = document.getElementById('fld-jabatan');
        var fk = document.getElementById('fld-kecamatan');
        Q('daftar.form', {}, { diam: true }).then(function (d) {
          dataDaftar.kecamatan = d.kecamatan || [];
          dataDaftar.unit = d.unit || [];
          if (fj) fj.innerHTML = '<option value="">— Pilih jabatan —</option>' + (d.jabatan || []).map(function (j) {
            return '<option value="' + esc(j) + '">' + esc(j) + '</option>';
          }).join('');
          if (fk) fk.innerHTML = '<option value="">— Pilih kecamatan —</option>' + dataDaftar.kecamatan.map(function (k) {
            return '<option value="' + esc(k.id_kecamatan) + '">' + esc(k.nama) + '</option>';
          }).join('');
          // Bila API lama belum mengirim daftar kecamatan, susun dari data unit.
          if (fk && !dataDaftar.kecamatan.length) {
            var seen = {};
            var dariUnit = [];
            dataDaftar.unit.forEach(function (u) {
              if (u.id_kecamatan && !seen[u.id_kecamatan]) { seen[u.id_kecamatan] = 1; dariUnit.push({ id_kecamatan: u.id_kecamatan, nama: u.kecamatan || u.id_kecamatan }); }
            });
            dataDaftar.kecamatan = dariUnit;
            fk.innerHTML = '<option value="">— Pilih kecamatan —</option>' + dariUnit.map(function (k) {
              return '<option value="' + esc(k.id_kecamatan) + '">' + esc(k.nama) + '</option>';
            }).join('');
          }
          isiUnitKec('');
        }).catch(function () {
          if (fj) fj.innerHTML = '<option value="">Gagal memuat — coba lagi</option>';
          if (fk) fk.innerHTML = '<option value="">Gagal memuat — coba lagi</option>';
        });
      }

      ctx.on('#fld-kecamatan', 'change', function (e, t) { isiUnitKec(t.value); });

      if (formDaftar) {
        ctx.on('#form-daftar', 'submit', function (e, f) {
          e.preventDefault();
          var st = document.getElementById('daftar-status');
          var fd = new FormData(f);
          var payload = {
            nama: fd.get('nama'), email: fd.get('email'), telepon: fd.get('telepon'),
            jabatan: fd.get('jabatan'), id_kecamatan: fd.get('id_kecamatan'), id_unit: fd.get('id_unit'), catatan: fd.get('catatan') || ''
          };
          if (st) st.textContent = 'Mengirim pendaftaran…';
          T('daftar.kirim', payload, { diam: true }).then(function (d) {
            if (st) st.innerHTML = '<span class="hijau">✓ Pendaftaran diterima (ID: ' + esc((d && d.id_daftar) || '-') + '). ' +
              (d && d.sudah_di_master
                ? 'Email Anda sudah tercatat di Master › Ustadz/ah — saat akun diterima, data akan ditautkan otomatis.'
                : 'Saat akun diterima Super Admin, data Ustadz/ah Anda akan dibuat otomatis di Master.') +
              ' Tunggu verifikasi admin sesuai jenjang wilayah.</span>';
            f.reset();
            isiUnitKec('');
            Kom.toast('Pendaftaran berhasil dikirim.');
          }).catch(function (er) {
            var msg = Kom.errMsg(er);
            if (st) st.innerHTML = '<span class="galat">' + esc(msg) + '</span>';
          });
        });
      }
    });
  }
};

function muatGis(clientId, cb) {
  if (window.google && google.accounts) { cb(); return; }
  var s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client';
  s.async = true;
  s.onload = cb;
  s.onerror = function () {
    var st = document.getElementById('login-status');
    if (st) st.innerHTML = '<span class="galat">Tidak bisa memuat accounts.google.com — periksa jaringan atau pemblokir iklan.</span>';
  };
  document.head.appendChild(s);
}

function batasLogin(ms) {
  return new Promise(function (_, gagal) {
    setTimeout(function () {
      gagal(new ApiError('TIMEOUT', 'Verifikasi terlalu lama. Periksa koneksi, URL deployment GAS, dan coba lagi.'));
    }, ms || 55000);
  });
}

function tampilGagalLogin(pesan) {
  var st = document.getElementById('login-status');
  if (st) st.textContent = '';
  var pesanEl = document.getElementById('pesan-ditolak');
  if (pesanEl) pesanEl.textContent = pesan || 'Login gagal.';
  var panel = document.getElementById('akses-ditolak');
  if (panel) panel.hidden = false;
}

function suksesLogin() {
  var st = document.getElementById('login-status');
  if (st) st.textContent = '';
  var panel = document.getElementById('akses-ditolak');
  if (panel) panel.hidden = true;
  if (window.Sesi && Sesi.boot && window.Shell) Shell.gambar(Sesi.boot);
  location.hash = '#/dashboard';
  if (window.Router && Router._route) Router._route();
}

function prosesLoginGoogle(credential) {
  var st = document.getElementById('login-status');
  if (st) st.textContent = 'Memverifikasi…';
  Promise.race([Sesi.masukGoogle(credential), batasLogin()])
    .then(suksesLogin)
    .catch(function (er) {
      var pesan = (er && er.message) ? er.message : String(er);
      if (pesan.indexOf('JSON') >= 0 || pesan.indexOf('terhubung') >= 0) {
        pesan += ' Pastikan GAS_API_URL mengarah ke Web App deployment yang benar (Anyone).';
      }
      if (/Supabase|permission denied|TO anon|service_role|SETUP_SUPABASE|PGRST/i.test(pesan)) {
        pesan += ' — Supabase: ganti SUPABASE_SERVICE_KEY dengan kunci service_role (bukan anon), jalankan SETUP_SUPABASE.sql, atau set DB_BACKEND=sheets di Script Properties. Deploy ulang GAS versi terbaru agar login tetap jalan dari Sheets saat kunci salah. Setelah masuk: Pengaturan → Database Supabase → Uji Koneksi.';
      }
      tampilGagalLogin(pesan);
    });
}

function prosesLoginDarurat(payload) {
  var st = document.getElementById('login-status');
  if (st) st.textContent = 'Memverifikasi…';
  Promise.race([Sesi.masukDarurat(payload), batasLogin()])
    .then(suksesLogin)
    .catch(function (er) { tampilGagalLogin((er && er.message) || String(er)); });
}

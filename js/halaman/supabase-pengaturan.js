/** Halaman Database Supabase — file terpisah agar tidak tertahan cache SW pada laporan-pengaturan.js */
(function () {
  function tabPengaturanSupa(aktif) {
    var me = Sesi.me() || {};
    var role = me.role || '';
    var tab;
    if (role === 'super_admin') {
      tab = [['pengguna', 'Pengguna & Role'], ['pendaftaran', 'Verifikasi Pendaftaran'], ['lembaga', 'Pengaturan Lembaga'], ['supabase', 'Database Supabase'], ['log', 'Log Aktivitas'], ['rahasia', 'Kredensial (Super Admin)']];
    } else if (role === 'pengurus_kota') {
      tab = [['pengguna', 'Pengguna & Role'], ['pendaftaran', 'Verifikasi Pendaftaran'], ['lembaga', 'Pengaturan Lembaga'], ['log', 'Log Aktivitas']];
    } else {
      tab = [['pendaftaran', 'Verifikasi Pendaftaran']];
    }
    return Kom.tabsMenu(aktif, tab);
  }

  Halaman.supabase = {
    muat: function () { return [['supabase.status', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      if (me.role !== 'super_admin') {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Halaman Database Supabase hanya untuk Super Admin.</p></div>';
        return;
      }
      return Q('supabase.status', {}, { paksa: true }).then(function (st) {
        if (ctx.basi()) return;
        st = st || {};
        var backendAktif = st.backend === 'supabase';
        var h = Kom.kepala('Database Supabase', 'Migrasi database Google Sheets ke Supabase (PostgreSQL) — kapan pun bisa dikembalikan ke spreadsheet. Pengingat mingguan menjaga proyek free tier agar tidak di-pause.',
          '<button type="button" class="btn btn-ghost" id="sb-refresh">↻ Segarkan Status</button>');
        h += tabPengaturanSupa('supabase');

        h += Kom.kartuKpi([
          { label: 'Backend Aktif', ikon: '⛁', nilai: backendAktif ? 'Supabase' : 'Sheets', catatan: 'Tersimpan: ' + esc(st.backend_disimpan || 'sheets') },
          { label: 'Kredensial Supabase', ikon: '⌘', nilai: st.supabase_siap ? 'Siap' : 'Belum', catatan: st.supabase_siap ? ('Kunci: ' + (st.kunci_role || 'service_role')) : 'Isi di tab Kredensial' },
          { label: 'Terakhir CRUD', ikon: '⟳', nilai: st.last_crud ? Kom.tgl(st.last_crud) : '—', catatan: st.last_crud ? (st.hari_tanpa_crud + ' hari lalu') : 'Belum ada catatan' },
          { label: 'Aktivitas Terakhir', ikon: '◷', nilai: st.last_activity ? Kom.tgl(st.last_activity) : '—', catatan: 'Baca maupun tulis Supabase' }
        ]);

        if (st.fallback_alasan) {
          h += '<div class="kartu" style="border-left:4px solid #D97706"><p><strong>↩ Fallback aktif:</strong> ' + esc(st.fallback_alasan) + ' Aplikasi tetap jalan dari <strong>Google Sheets</strong> meskipun DB_BACKEND=supabase di Script Properties.</p></div>';
        }
        if (st.supabase_siap && st.kunci_role && st.kunci_role !== 'service_role') {
          h += '<div class="kartu" style="border-left:4px solid #DC2626"><p class="galat"><strong>⚠️ Kunci Supabase yang tersimpan berperan «' + esc(st.kunci_role) + '», bukan service_role.</strong> Itu sebabnya migrasi mendapat galat 401 permission denied. Buka <a href="#/rahasia">Kredensial</a>, ganti <strong>SUPABASE_SERVICE_KEY</strong> dengan <em>service_role</em> key (Project Settings → API → service_role), lalu uji koneksi lagi.</p></div>';
        }

        h += '<div class="kartu"><h3>0 · Uji Koneksi &amp; Setup Tabel (lakukan dulu)</h3>' +
          '<p class="sub">Uji koneksi memeriksa URL, jenis kunci (harus <strong>service_role</strong>, bukan anon), ketersediaan 39 tabel, dan 3 fungsi RPC. Bila tabel belum ada, jalankan <strong>SETUP_SUPABASE.sql</strong> di Supabase SQL Editor.</p>' +
          '<div class="toolbar">' +
          '<button type="button" class="btn btn-biru" id="sb-uji">🔌 Uji Koneksi Supabase</button>' +
          '<button type="button" class="btn btn-hijau" id="sb-setup-sql"' + (st.supabase_siap ? '' : ' disabled') + '>⚙ Jalankan SETUP_SUPABASE.sql</button>' +
          '<button type="button" class="btn btn-ghost" id="sb-sql">📄 Lihat / Salin SQL</button>' +
          '</div>' +
          '<div id="sb-uji-hasil"></div></div>';

        h += '<div class="kartu"><h3>1 · Pilih Backend Database</h3>' +
          '<p class="sub">«Sheets» memakai spreadsheet lama apa adanya. «Supabase» memakai PostgreSQL lewat GAS; spreadsheet tetap utuh sebagai cadangan dan seluruh alur tulis tetap lewat server (service_role).</p>' +
          '<div class="toolbar">' +
          '<button type="button" class="btn ' + (backendAktif ? 'btn-ghost' : 'btn-hijau') + '" id="sb-ke-sheets"' + (backendAktif ? '' : ' disabled') + '>↩ Pakai Google Sheets</button>' +
          '<button type="button" class="btn ' + (backendAktif ? 'btn-hijau' : 'btn-ghost') + '" id="sb-ke-supa"' + (backendAktif || !st.supabase_siap ? ' disabled' : '') + '>⇄ Pakai Supabase</button>' +
          '</div>' +
          (!st.supabase_siap ? '<p class="meta">⚠️ Isi <strong>SUPABASE_URL</strong> dan <strong>SUPABASE_SERVICE_KEY</strong> di tab <a href="#/rahasia">Kredensial</a> sebelum memakai Supabase.</p>' : '') +
          '<p class="meta">Tidak ada data yang dihapus saat berpindah backend. Pastikan persetujuan kedua sisi sudah sama (jalankan migrasi yang sesuai).</p></div>';

        h += '<div class="kartu"><h3>2 · Migrasi Data</h3>' +
          '<p class="sub">Salin seluruh isi spreadsheet ke tabel Supabase (aman diulang — pakai UPSERT). Bila proses melebihi ±4 menit, lanjutkan dari tabel terakhir.</p>' +
          '<div class="toolbar">' +
          '<button type="button" class="btn btn-ghost" id="sb-ke-pindai">⌕ Pindai (dry-run)</button>' +
          '<button type="button" class="btn btn-hijau" id="sb-ke-migrasi"' + (st.supabase_siap ? '' : ' disabled') + '>▶ Migrasi Sheets → Supabase</button>' +
          '<button type="button" class="btn btn-ghost" id="sb-balik-pindai">⌕ Pindai balik</button>' +
          '<button type="button" class="btn btn-biru" id="sb-balik-migrasi"' + (st.supabase_siap ? '' : ' disabled') + '>◀ Salin Supabase → Sheets</button>' +
          '</div>' +
          '<p class="meta">«Salin Supabase → Sheets» menulis ulang data Supabase ke tab spreadsheet (baris yang belum ada ditambah, yang ada ditimpa). Jalankan sebelum kembali ke backend Sheets bila ada data baru di Supabase.</p>' +
          '<div id="sb-laporan"></div></div>';

        h += '<div class="kartu"><h3>3 · Pengingat Freeze Mingguan</h3>' +
          '<p class="sub">Supabase paket gratis bisa di-pause bila ±7 hari tanpa aktivitas. Sistem mengirim pengingat ke email dan/atau WhatsApp (Fonnte) agar Anda melakukan CRUD di aplikasi. Maksimal 1× per pekan, diperiksa oleh pemicu menit & pemicu mingguan GAS.</p>' +
          '<form id="sb-form-pengingat"><div class="form-grid">' +
          '<label class="bidang"><span>Pengingat Aktif</span><select name="freeze_aktif"><option value="on"' + (st.freeze_aktif ? ' selected' : '') + '>Aktif</option><option value="off"' + (st.freeze_aktif ? '' : ' selected') + '>Nonaktif</option></select></label>' +
          '<label class="bidang"><span>Ambang Hari Tanpa Aktivitas</span><select name="freeze_hari">' +
          [3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (Number(st.freeze_hari) === n ? ' selected' : '') + '>' + n + ' hari</option>'; }).join('') + '</select></label>' +
          '<label class="bidang lebar"><span>Email Tujuan (MailApp GAS)</span><input name="freeze_email" type="email" value="' + esc(st.freeze_email || '') + '" placeholder="nama@contoh.com"/></label>' +
          '<label class="bidang lebar"><span>Nomor WhatsApp Tujuan (Fonnte)</span><input name="freeze_wa" value="' + esc(st.freeze_wa || '') + '" placeholder="08xx / 62xx"/></label>' +
          '</div><div class="modal-aksi"><button type="submit" class="btn btn-hijau">💾 Simpan Pengaturan Pengingat</button>' +
          '<button type="button" class="btn btn-biru" id="sb-cek-pengingat">✉ Cek &amp; Kirim Pengingat Sekarang</button></div></form>' +
          '<div class="detail-grid" style="margin-top:12px">' +
          '<div><small>Minggu berjalan</small><strong>' + esc(st.pengingat_minggu_ini || '-') + '</strong></div>' +
          '<div><small>Pengingat terakhir dikirim</small><strong>' + esc(st.pengingat_minggu_terakhir || 'belum pernah') + '</strong></div>' +
          '<div><small>Kanal WhatsApp</small>' + Kom.badge(st.kanal_wa_siap ? 'Siap' : (st.fonnte_ada ? 'Token ada, toggle WA off' : 'Fonnte belum diatur'), st.kanal_wa_siap ? 'hijau' : 'amber') + '</div>' +
          '<div><small>Kanal Email</small>' + Kom.badge(st.kanal_email_siap ? 'Siap' : 'Nonaktif di Lembaga', st.kanal_email_siap ? 'hijau' : 'amber') + '</div>' +
          '</div><p class="meta">Teks WhatsApp memerlukan <strong>FONNTE_TOKEN</strong> di tab Kredensial dan toggle «Notifikasi WhatsApp» = Aktif di tab Lembaga. Email memakai persetujuan MailApp akun GAS.</p></div>';

        h += '<div class="kartu"><h3>Catatan Pemasangan (sekali saja)</h3>' +
          '<ol class="meta">' +
          '<li>Di Supabase Dashboard → <strong>SQL Editor</strong>, jalankan berkas <code>SETUP_SUPABASE.sql</code> dari paket aplikasi (membuat semua tabel, RLS, fungsi <code>gas_bulk_update</code>, <code>reserve_ids</code>, <code>sync_sequences</code>). </li>' +
          '<li>Isi <strong>SUPABASE_URL</strong> dan <strong>SUPABASE_SERVICE_KEY</strong> (service_role, jangan anon key) di tab <a href="#/rahasia">Kredensial</a>.</li>' +
          '<li>Klik «Pindai (dry-run)» lalu «Migrasi Sheets → Supabase». Setelah laporan hijau, klik «Pakai Supabase».</li>' +
          '<li>Di editor Apps Script, pastikan pemicu <strong>pemicuMenit</strong> (Time-driven, setiap 1 menit) terpasang agar antrean notifikasi & pengingat freeze berjalan.</li>' +
          '<li>Untuk kembali ke spreadsheet kapan pun: klik «Pakai Google Sheets» (atau «Salin Supabase → Sheets» dulu bila ada data baru).</li></ol></div>';

        ctx.el.innerHTML = h;

        function lapor(d, judul, aksi) {
          var z = ctx.el.querySelector('#sb-laporan');
          if (!z) return;
          var rows = (d && d.laporan) || [];
          var html = '<p class="meta"><strong>' + esc(judul) + '</strong>' + (d && d.selesai ? ' — selesai' : (d && d.galat ? ' — <span class="galat">berhenti: ' + esc(d.galat) + '</span>' : (d && d.lanjut_tabel ? ' — berhenti karena batas waktu, lanjutkan dari tabel <strong>' + esc(d.lanjut_tabel) + '</strong>' : ''))) + '</p>';
          if (rows.length) {
            html += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Tabel</th><th>Baris</th><th>Hasil</th></tr></thead><tbody>' +
              rows.map(function (r) {
                var hasil = r.galat ? '<span class="galat">' + esc(r.galat) + '</span>' : (r.aksi === 'pindai' ? 'pindai' : (r.terkirim != null ? 'terkirim ' + r.terkirim : ('+' + (r.insert || 0) + ' / ~' + (r.update || 0))));
                return '<tr><td>' + esc(r.tabel) + '</td><td>' + Kom.angka(r.baris || 0) + '</td><td>' + hasil + '</td></tr>';
              }).join('') + '</tbody></table></div>';
          }
          if (d && d.lanjut_tabel) {
            html += '<div class="toolbar" style="margin-top:8px"><button type="button" class="btn btn-hijau" id="sb-lanjut" data-tabel="' + esc(d.lanjut_tabel) + '">▶ Lanjutkan dari ' + esc(d.lanjut_tabel) + '</button></div>';
          }
          z.innerHTML = html;
          var lanjut = z.querySelector('#sb-lanjut');
          if (lanjut) lanjut.addEventListener('click', function () { jalankanMigrasi(aksi, { lanjut_tabel: lanjut.getAttribute('data-tabel') }, 'Lanjutan'); lanjut.disabled = true; });
        }

        function jalankanMigrasi(aksi, payload, judul) {
          var z = ctx.el.querySelector('#sb-laporan');
          if (z) z.innerHTML = '<p class="meta">⏳ ' + esc(judul) + ' sedang berjalan — jangan tutup halaman…</p>';
          payload = payload || {};
          if (payload.batas_ms === undefined) payload.batas_ms = 38000;
          T(aksi, payload, { lengkap: true, batasMs: 55000 }).then(function (res) {
            var d = (res && res.data) || {};
            lapor(d, judul, aksi);
            Kom.segar();
          }).catch(function (er) {
            if (z) z.innerHTML = '<p class="galat">' + esc(Kom.errMsg(er)) + '</p>';
          });
        }

        ctx.on('#sb-refresh', 'click', function () { Kom.segar(); muatUlang(); });
        function muatUlang() { Router.segarkanDiam(); }

        ctx.on('#sb-ke-sheets', 'click', function (e, t) {
          if (!confirm('Pakai Google Sheets sebagai database aktif?\n\nSemua baca/tulis langsung ke spreadsheet. Data di Supabase tidak dihapus.')) return;
          t.disabled = true;
          T('supabase.backend', { backend: 'sheets' }, { lengkap: true }).then(function () {
            Kom.toast('Backend aktif: Google Sheets.'); Kom.segar(); muatUlang();
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('#sb-ke-supa', 'click', function (e, t) {
          if (!confirm('Pakai Supabase sebagai database aktif?\n\nPastikan migrasi Sheets → Supabase sudah selesai dan kedua sisi sama. Spreadsheet tetap utuh sebagai cadangan.')) return;
          t.disabled = true;
          T('supabase.backend', { backend: 'supabase' }, { lengkap: true }).then(function () {
            Kom.toast('Backend aktif: Supabase.'); Kom.segar(); muatUlang();
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });

        ctx.on('#sb-uji', 'click', function (e, t) {
          var z = ctx.el.querySelector('#sb-uji-hasil');
          if (z) z.innerHTML = '<p class="meta">⏳ Menguji koneksi ke Supabase…</p>';
          t.disabled = true;
          T('supabase.uji', {}, { lengkap: true }).then(function (res) {
            t.disabled = false;
            var d = (res && res.data) || {};
            var ok = !!d.ok;
            var html = '<p class="meta"><strong>' + (ok ? '✅ ' : '⚠️ ') + esc(d.pesan || '') + '</strong></p>';
            html += '<div class="detail-grid">' +
              '<div><small>URL</small><strong>' + esc(d.url || '-') + '</strong></div>' +
              '<div><small>Jenis kunci (dari JWT)</small>' + Kom.badge(d.service_role ? 'service_role' : (d.kunci_role || 'tidak terbaca'), d.service_role ? 'hijau' : 'merah') + '</div>' +
              '<div><small>Tabel terbaca</small><strong>' + (d.tabel || []).length + ' / 39</strong></div>' +
              '<div><small>Fungsi RPC</small><strong>' + ['gas_bulk_update', 'reserve_ids', 'sync_sequences'].map(function (f) { return f + ': ' + ((d.rpc || {})[f] ? '✓' : '✕'); }).join(' · ') + '</strong></div></div>';
            if ((d.tabel_kurang || []).length) {
              html += '<div class="table-wrap" style="margin-top:8px"><table class="tabel"><thead><tr><th>Tabel belum ada/terbaca</th><th>Galat</th></tr></thead><tbody>' +
                d.tabel_kurang.slice(0, 15).map(function (x) { return '<tr><td>' + esc(x.tabel) + '</td><td><span class="galat">' + esc(String(x.galat || '').slice(0, 180)) + '</span></td></tr>'; }).join('') +
                '</tbody></table></div>';
            }
            html += '<p class="meta" style="margin-top:8px">Bila tabel belum ada → klik <strong>Buka / Salin SETUP_SUPABASE.sql</strong>, jalankan di Supabase Dashboard → <strong>SQL Editor → New query → Run</strong>, lalu uji lagi.</p>';
            if (z) z.innerHTML = html;
          }).catch(function (er) { t.disabled = false; if (z) z.innerHTML = '<p class="galat">' + esc(Kom.errMsg(er)) + '</p>'; });
        });
        ctx.on('#sb-setup-sql', 'click', function (e, t) {
          var z = ctx.el.querySelector('#sb-uji-hasil');
          if (!confirm('Jalankan SETUP_SUPABASE.sql di Supabase sekarang?\n\nMembuat 39 tabel + RLS + 3 fungsi RPC. Aman diulang (tidak menghapus data). Memerlukan SUPABASE_ACCESS_TOKEN di tab Kredensial.')) return;
          t.disabled = true;
          if (z) z.innerHTML = '<p class="meta">⏳ Menjalankan SETUP_SUPABASE.sql…</p>';
          T('supabase.setup.sql', {}, { lengkap: true, batasMs: 55000 }).then(function (res) {
            t.disabled = false;
            var d = (res && res.data) || {};
            if (z) z.innerHTML = '<p class="meta"><strong>' + (d.ok ? '✅ ' : '⚠️ ') + esc(d.pesan || '') + '</strong></p>' +
              (d.ok ? '' : '<p class="meta">Klik <strong>Lihat / Salin SQL</strong>, tempel di Supabase Dashboard → SQL Editor → Run.</p>');
          }).catch(function (er) { t.disabled = false; if (z) z.innerHTML = '<p class="galat">' + esc(Kom.errMsg(er)) + '</p>'; });
        });
        ctx.on('#sb-sql', 'click', function (e, t) {
          t.disabled = true;
          Q('supabase.sql', {}, { paksa: true }).then(function (d) {
            t.disabled = false;
            d = d || {};
            if (!d.sql) { Kom.toast('Teks SQL belum tersedia di backend (22_SetupSQL.gs belum terdeploy).', 'galat'); return; }
            var isi = '<p class="sub">' + esc(d.langkah || 'Jalankan di Supabase SQL Editor.') + '</p>' +
              '<div class="toolbar"><button type="button" class="btn btn-hijau" id="sb-sql-salin">Salin seluruh SQL (' + Kom.angka(d.panjang || d.sql.length) + ' karakter)</button></div>' +
              '<textarea id="sb-sql-teks" rows="14" readonly style="width:100%;font-family:monospace;font-size:.78rem" spellcheck="false">' + esc(d.sql) + '</textarea>';
            Kom.modal({ judul: d.nama_berkas || 'SETUP_SUPABASE.sql', labelOk: 'Tutup', isi: isi, onOk: function (f, mk) { mk.tutup(); } });
            var btn = document.getElementById('sb-sql-salin');
            if (btn) btn.addEventListener('click', function () {
              var ta = document.getElementById('sb-sql-teks');
              ta.focus(); ta.select();
              var ok = false;
              try { ok = document.execCommand('copy'); } catch (x) {}
              if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(d.sql).then(function () { Kom.toast('SQL disalin.'); }).catch(function () { Kom.toast('Tekan Ctrl+C setelah teks tersorot.', 'galat'); });
              } else Kom.toast(ok ? 'SQL disalin — tempel di Supabase SQL Editor lalu Run.' : 'Tekan Ctrl+C setelah teks tersorot.', 'galat');
            });
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });

        ctx.on('#sb-ke-pindai', 'click', function (e, t) { t.disabled = true; jalankanMigrasi('supabase.migrasi.ke', { dry_run: true }, 'Pindai Sheets → Supabase'); });
        ctx.on('#sb-ke-migrasi', 'click', function (e, t) {
          if (!confirm('Migrasi SEMUA tabel dari Google Sheets ke Supabase sekarang?\nData Supabase dengan kunci sama akan ditimpa (UPSERT); data lain tidak dihapus.')) return;
          t.disabled = true; jalankanMigrasi('supabase.migrasi.ke', {}, 'Migrasi Sheets → Supabase');
        });
        ctx.on('#sb-balik-pindai', 'click', function (e, t) { t.disabled = true; jalankanMigrasi('supabase.migrasi.balik', { dry_run: true }, 'Pindai Supabase → Sheets'); });
        ctx.on('#sb-balik-migrasi', 'click', function (e, t) {
          if (!confirm('Salin SEMUA data Supabase ke spreadsheet Google Sheets sekarang?\nBaris dengan kunci sama akan ditimpa.')) return;
          t.disabled = true; jalankanMigrasi('supabase.migrasi.balik', {}, 'Salin Supabase → Sheets');
        });

        ctx.on('#sb-form-pengingat', 'submit', function (e, f) {
          e.preventDefault();
          var fd = new FormData(f);
          T('supabase.pengingat', {
            freeze_aktif: fd.get('freeze_aktif') === 'on',
            freeze_hari: Number(fd.get('freeze_hari')) || 6,
            freeze_email: String(fd.get('freeze_email') || ''),
            freeze_wa: String(fd.get('freeze_wa') || '')
          }, { lengkap: true }).then(function () {
            Kom.toast('Pengaturan pengingat tersimpan.'); Kom.segar(); muatUlang();
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });
        ctx.on('#sb-cek-pengingat', 'click', function (e, t) {
          t.disabled = true;
          T('supabase.freeze.cek', {}, { lengkap: true }).then(function (res) {
            t.disabled = false;
            var d = (res && res.data) || {};
            if (d.kirim) Kom.toast('Pengingat dikirim. Email: ' + ((d.email && (d.email.terkirim ? '✓' : (d.email.galat || '✕'))) || '-') + ' · WA: ' + ((d.wa && (d.wa.terkirim ? '✓' : (d.wa.galat || '✕'))) || '-') + '.');
            else if (d.lewati === 'tanpa_kontak') Kom.toast('Isi email / nomor WA dulu lalu simpan.', 'galat');
            else if (d.lewati === 'nonaktif') Kom.toast('Pengingat sedang nonaktif — aktifkan dulu.', 'galat');
            else if (d.lewati === 'belum_diatur') Kom.toast('Kredensial Supabase belum diatur.', 'galat');
            else Kom.toast('Tidak ada pengingat dikirim (status: ' + (d.lewati || '-') + ').');
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }).catch(function (er) {
        if (!ctx.basi()) ctx.el.innerHTML = '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
      });
    }
  };
})();

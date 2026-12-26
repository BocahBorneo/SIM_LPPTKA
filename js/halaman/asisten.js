/** Halaman Asisten AI — panduan menu & alur kerja SIM-LPPTKA */
(function () {
  var TOPIK = [
    { ikon: '📥', label: 'Impor ustadz/ah', q: 'Bagaimana cara impor data ustadz/ah?' },
    { ikon: '🧭', label: 'Menu saya', q: 'Menu apa saja yang bisa saya akses?' },
    { ikon: '📱', label: 'Presensi QR', q: 'Bagaimana alur presensi kegiatan dengan QR?' },
    { ikon: '📜', label: 'Nilai munaqosah', q: 'Di mana input nilai munaqosah?' },
    { ikon: '💰', label: 'Keuangan', q: 'Bagaimana cara cek tagihan dan pembayaran peserta?' },
    { ikon: '📄', label: 'Surat remedial', q: 'Bagaimana menerbitkan surat remedial dan atur templatenya?' }
  ];

  var AVATAR_BOT = '<span class="asisten-avatar asisten-avatar-bot" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l2.2 6.8H21l-5.5 4 2.1 6.7L12 16.5 6.4 20.5l2.1-6.7L3 9.8h6.8L12 3z"/></svg></span>';
  var AVATAR_USER = '<span class="asisten-avatar asisten-avatar-user" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg></span>';

  function renderBubble(role, teks, opts) {
    opts = opts || {};
    var kelas = role === 'assistant' ? 'asisten-bot' : 'asisten-user';
    var label = role === 'assistant' ? 'Asisten LPPTKA' : 'Anda';
    var av = role === 'assistant' ? AVATAR_BOT : AVATAR_USER;
    var anim = opts.tanpaAnim ? '' : ' asisten-baris-masuk';
    return '<div class="asisten-baris ' + kelas + anim + '">' + av +
      '<div class="asisten-isi"><small>' + esc(label) + '</small>' +
      '<div class="asisten-bubble">' + formatTeks(teks) + '</div></div></div>';
  }

  function renderMengetik() {
    return '<div id="asisten-mengetik" class="asisten-baris asisten-bot asisten-baris-masuk">' + AVATAR_BOT +
      '<div class="asisten-isi"><small>Asisten LPPTKA</small>' +
      '<div class="asisten-bubble asisten-mengetik" aria-live="polite" aria-label="Asisten sedang menulis">' +
      '<span></span><span></span><span></span></div></div></div>';
  }

  function formatTeks(s) {
    var t = esc(String(s || ''));
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\n/g, '<br/>');
    return t;
  }

  function topikHtml() {
    return '<div class="asisten-topik" id="asisten-topik">' +
      '<p class="asisten-topik-judul">Mulai dari topik ini</p>' +
      '<div class="asisten-topik-grid">' + TOPIK.map(function (t) {
        return '<button type="button" class="asisten-kartu-topik asisten-tanya" data-q="' + esc(t.q) + '">' +
          '<span class="asisten-topik-ikon" aria-hidden="true">' + t.ikon + '</span>' +
          '<span class="asisten-topik-teks">' + esc(t.label) + '</span></button>';
      }).join('') + '</div></div>';
  }

  Halaman.asisten = {
    muat: function () { return [['asisten.status', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');

      var riwayat = [];
      var mengirim = false;
      var sudahChat = false;

      return Q('asisten.status', {}).then(function (st) {
        if (ctx.basi()) return;
        var aktif = !!(st && st.aktif);
        var penyedia = (st && st.penyedia) ? String(st.penyedia) : '';

        var h = Kom.kepala('Asisten AI',
          'Panduan menu, impor data, presensi QR, munaqosah, dan fitur SIM-LPPTKA. Jawaban dari panduan sistem — bukan isi spreadsheet Anda.', '');

        if (!aktif) {
          h += '<div class="kartu asisten-off">' +
            '<div class="asisten-off-hero" aria-hidden="true">🌙</div>' +
            '<h3>Asisten belum siap</h3>' +
            '<p class="meta">Super Admin perlu mengaktifkan penyedia AI dan mengisi kunci API di menu pengaturan penyedia, lalu muat ulang halaman ini.</p>' +
            '<a href="#/pengaturan" class="btn btn-hijau">Buka pengaturan</a></div>';
          ctx.el.innerHTML = h;
          return;
        }

        h += '<div class="asisten-studio">' +
          '<div class="asisten-status-bar">' +
          '<span class="asisten-status-lampu" aria-hidden="true"></span>' +
          '<span><strong>Online</strong>' + (penyedia ? ' · ' + esc(penyedia) : '') + '</span>' +
          '<button type="button" class="btn btn-ghost btn-kecil asisten-bersih" id="asisten-bersih" title="Mulai percakapan baru">Percakapan baru</button>' +
          '</div>' +
          '<div class="asisten-panel">' +
          '<div id="asisten-log" class="asisten-log" role="log" aria-live="polite" aria-relevant="additions">';
        h += renderBubble('assistant',
          'Assalamu\'alaikum! Saya asisten SIM-LPPTKA. Tanyakan cara memakai menu atau alur kerja — misalnya impor ustadz dengan kolom **Kecamatan** jika nama unit sama di kecamatan berbeda.');
        h += '</div>' +
          topikHtml() +
          '<form id="asisten-form" class="asisten-composer">' +
          '<div class="asisten-input-wrap">' +
          '<textarea id="asisten-inp" rows="1" maxlength="4000" placeholder="Tulis pertanyaan Anda…" class="asisten-input" aria-label="Pertanyaan untuk asisten"></textarea>' +
          '<span class="asisten-hitung" id="asisten-hitung" aria-live="off">0 / 4000</span>' +
          '</div>' +
          '<button type="submit" class="asisten-kirim" id="asisten-kirim" aria-label="Kirim pesan">' +
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h12M13 7l5 5-5 5"/></svg>' +
          '</button></form></div></div>';

        ctx.el.innerHTML = h;
        var logEl = document.getElementById('asisten-log');
        var inp = document.getElementById('asisten-inp');
        var topikEl = document.getElementById('asisten-topik');
        var hitungEl = document.getElementById('asisten-hitung');

        function scrollBawah() {
          if (logEl) logEl.scrollTop = logEl.scrollHeight;
        }

        function sembunyiTopik() {
          if (!sudahChat && topikEl) {
            sudahChat = true;
            topikEl.classList.add('asisten-topik-keluar');
            setTimeout(function () {
              if (topikEl && topikEl.parentNode) topikEl.parentNode.removeChild(topikEl);
            }, 280);
          }
        }

        function setMengetik(on) {
          var el = document.getElementById('asisten-mengetik');
          if (on && !el && logEl) {
            logEl.insertAdjacentHTML('beforeend', renderMengetik());
            scrollBawah();
          } else if (!on && el) {
            el.parentNode.removeChild(el);
          }
        }

        function perbaruiHitung() {
          if (!inp || !hitungEl) return;
          var n = inp.value.length;
          hitungEl.textContent = n + ' / 4000';
          hitungEl.classList.toggle('asisten-hitung-penuh', n > 3800);
        }

        function resizeInput() {
          if (!inp) return;
          inp.style.height = 'auto';
          inp.style.height = Math.min(inp.scrollHeight, 140) + 'px';
        }

        function setKirimAktif(on) {
          var btn = document.getElementById('asisten-kirim');
          if (btn) {
            btn.disabled = !on || mengirim;
            btn.classList.toggle('asisten-kirim-tunggu', mengirim);
          }
        }

        function kirim(teks) {
          teks = String(teks || '').trim();
          if (!teks || mengirim) return;
          mengirim = true;
          sembunyiTopik();
          setKirimAktif(false);
          logEl.insertAdjacentHTML('beforeend', renderBubble('user', teks));
          scrollBawah();
          if (inp) { inp.value = ''; resizeInput(); perbaruiHitung(); }
          setMengetik(true);

          var payloadRiwayat = riwayat.slice(-10).map(function (m) { return { role: m.role, content: m.content }; });

          T('asisten.chat', { pesan: teks, riwayat: payloadRiwayat }, { diam: true, batasMs: 90000 }).then(function (r) {
            if (ctx.basi()) return;
            setMengetik(false);
            var jawab = (r && r.jawaban) || '';
            riwayat.push({ role: 'user', content: teks });
            riwayat.push({ role: 'assistant', content: jawab });
            logEl.insertAdjacentHTML('beforeend', renderBubble('assistant', jawab));
            scrollBawah();
          }).catch(function (er) {
            setMengetik(false);
            logEl.insertAdjacentHTML('beforeend',
              '<div class="asisten-galat-wrap asisten-baris-masuk"><p class="galat asisten-galat">' + esc(Kom.errMsg(er)) + '</p></div>');
            scrollBawah();
          }).then(function () {
            mengirim = false;
            setKirimAktif(true);
            if (inp) inp.focus();
          });
        }

        ctx.on('#asisten-form', 'submit', function (e) {
          e.preventDefault();
          kirim(inp && inp.value);
        });
        ctx.on('.asisten-tanya', 'click', function (e, t) {
          kirim(t.getAttribute('data-q') || '');
        });
        ctx.on('#asisten-bersih', 'click', function () {
          if (mengirim) return;
          riwayat = [];
          sudahChat = false;
          var sapa = 'Assalamu\'alaikum! Percakapan baru dimulai. Ada yang ingin ditanyakan tentang SIM-LPPTKA?';
          ctx.el.querySelector('.asisten-panel').innerHTML =
            '<div id="asisten-log" class="asisten-log" role="log" aria-live="polite">' +
            renderBubble('assistant', sapa, { tanpaAnim: true }) + '</div>' +
            topikHtml() +
            '<form id="asisten-form" class="asisten-composer">' +
            '<div class="asisten-input-wrap">' +
            '<textarea id="asisten-inp" rows="1" maxlength="4000" placeholder="Tulis pertanyaan Anda…" class="asisten-input"></textarea>' +
            '<span class="asisten-hitung" id="asisten-hitung">0 / 4000</span></div>' +
            '<button type="submit" class="asisten-kirim" id="asisten-kirim" aria-label="Kirim pesan">' +
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h12M13 7l5 5-5 5"/></svg>' +
            '</button></form>';
          logEl = document.getElementById('asisten-log');
          inp = document.getElementById('asisten-inp');
          topikEl = document.getElementById('asisten-topik');
          hitungEl = document.getElementById('asisten-hitung');
          if (inp) {
            inp.addEventListener('input', function () { perbaruiHitung(); resizeInput(); setKirimAktif(!!inp.value.trim()); });
            inp.addEventListener('keydown', onKey);
            inp.focus();
          }
          setKirimAktif(false);
        });

        function onKey(e) {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); kirim(inp.value); }
        }

        if (inp) {
          inp.addEventListener('input', function () {
            perbaruiHitung();
            resizeInput();
            setKirimAktif(!!inp.value.trim());
          });
          inp.addEventListener('keydown', onKey);
          inp.focus();
        }
        setKirimAktif(false);
        perbaruiHitung();
      });
    }
  };
})();
/** Halaman Asisten AI — panduan menu & alur kerja SIM-LPPTKA */
(function () {
  var SARAN = [
    'Bagaimana cara impor data ustadz/ah?',
    'Menu apa saja yang bisa saya akses?',
    'Bagaimana alur presensi kegiatan dengan QR?',
    'Di mana input nilai munaqosah?'
  ];

  function renderBubble(role, teks) {
    var kelas = role === 'assistant' ? 'asisten-bot' : 'asisten-user';
    var label = role === 'assistant' ? 'Asisten' : 'Anda';
    return '<div class="asisten-baris ' + kelas + '"><small>' + esc(label) + '</small><div class="asisten-bubble">' +
      formatTeks(teks) + '</div></div>';
  }

  function formatTeks(s) {
    var t = esc(String(s || ''));
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\n/g, '<br/>');
  return t;
  }

  Halaman.asisten = {
    muat: function () { return [['asisten.status', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');

      var riwayat = [];
      var mengirim = false;

      return Q('asisten.status', {}).then(function (st) {
        if (ctx.basi()) return;
        var aktif = !!(st && st.aktif);

        var h = Kom.kepala('Asisten AI',
          'Tanya cara memakai menu, impor data, presensi, munaqosah, keuangan, dan fitur lain di SIM-LPPTKA. Jawaban berdasarkan panduan sistem, bukan data spreadsheet Anda.', '');

        if (!aktif) {
          h += '<div class="kartu"><p class="galat">Asisten belum aktif. Super Admin dapat mengisi <strong>ANTHROPIC_API_KEY</strong> di ' +
            '<a href="#/rahasia" class="tautan">Pengaturan → Kredensial</a>, lalu muat ulang halaman.</p></div>';
          ctx.el.innerHTML = h;
          return;
        }

        h += '<div class="kartu asisten-kartu"><div id="asisten-log" class="asisten-log">';
        h += renderBubble('assistant', 'Assalamu\'alaikum! Saya asisten SIM-LPPTKA. Tanyakan apa saja tentang menu dan alur kerja — misalnya impor ustadz dengan kolom Kecamatan bila nama unit sama di kecamatan berbeda.');
        h += '</div>';
        h += '<div class="asisten-saran">' + SARAN.map(function (q) {
          return '<button type="button" class="btn btn-ghost btn-kecil asisten-tanya" data-q="' + esc(q) + '">' + esc(q) + '</button>';
        }).join('') + '</div>';
        h += '<form id="asisten-form" class="asisten-form"><textarea id="asisten-inp" rows="2" maxlength="4000" placeholder="Tulis pertanyaan Anda…" class="sh-textarea"></textarea>' +
          '<button type="submit" class="btn btn-hijau" id="asisten-kirim">Kirim</button></form></div>';

        ctx.el.innerHTML = h;
        var logEl = document.getElementById('asisten-log');
        var inp = document.getElementById('asisten-inp');

        function scrollBawah() {
          if (logEl) logEl.scrollTop = logEl.scrollHeight;
        }

        function kirim(teks) {
          teks = String(teks || '').trim();
          if (!teks || mengirim) return;
          mengirim = true;
          var btn = document.getElementById('asisten-kirim');
          if (btn) { btn.disabled = true; btn.textContent = 'Menunggu…'; }
          logEl.insertAdjacentHTML('beforeend', renderBubble('user', teks));
          scrollBawah();
          if (inp) inp.value = '';

          var payloadRiwayat = riwayat.slice(-10).map(function (m) { return { role: m.role, content: m.content }; });

          T('asisten.chat', { pesan: teks, riwayat: payloadRiwayat }, { diam: true, batasMs: 90000 }).then(function (r) {
            if (ctx.basi()) return;
            var jawab = (r && r.jawaban) || '';
            riwayat.push({ role: 'user', content: teks });
            riwayat.push({ role: 'assistant', content: jawab });
            logEl.insertAdjacentHTML('beforeend', renderBubble('assistant', jawab));
            scrollBawah();
          }).catch(function (er) {
            logEl.insertAdjacentHTML('beforeend', '<p class="galat asisten-galat">' + esc(Kom.errMsg(er)) + '</p>');
            scrollBawah();
          }).then(function () {
            mengirim = false;
            if (btn) { btn.disabled = false; btn.textContent = 'Kirim'; }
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
        if (inp) {
          inp.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); kirim(inp.value); }
          });
        }
      });
    }
  };
})();
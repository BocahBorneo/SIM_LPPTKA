/** Pengaturan → Penyedia AI (setup-ai-api) + Basis Pengetahuan CS/Asisten */
(function () {
  /* ============== PENYEDIA AI (SUPER ADMIN) ============== */
  Halaman['ai-penyedia'] = {
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var h = Kom.kepala('Pengaturan & Manajemen Akses', 'Penyedia AI untuk Asisten AI, OCR dokumen, dan layanan CS. Kunci API hanya disimpan di Script Properties dan tampil tersamar.', '');
      h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Penyedia AI (multi-provider + failover)</h3>' +
        '<p class="meta">Atur urutan prioritas, tempel kunci API, pilih model dari daftar (tanda 📷 = bisa membaca gambar untuk OCR), lalu Uji.</p></div></div>' +
        '<div id="panel-ai"></div></div>';
      ctx.el.innerHTML = h;
      if (me.role !== 'super_admin') {
        ctx.el.querySelector('#panel-ai').innerHTML = '<p class="galat">Halaman Penyedia AI hanya untuk Super Admin.</p>';
        return;
      }
      if (!window.AiSetup || !AiSetup.pasang) {
        ctx.el.querySelector('#panel-ai').innerHTML = '<p class="galat">Skrip ai-setup.js belum termuat.</p>';
        return;
      }
      try {
        AiSetup.pasang(ctx.el.querySelector('#panel-ai'), {
          api: function (aksi, data) {
            return T(aksi, data || {}, { lengkap: true, batasMs: 60000 }).then(function (res) {
              return { success: !!(res && res.ok), data: res && res.data,
                message: (res && (res.message || (res.error && res.error.message))) || '' };
            }).catch(function (er) {
              return { success: false, data: null, message: Kom.errMsg(er) };
            });
          },
          toast: function (pesan, jenis) { Kom.toast(pesan, jenis === 'bad' ? 'galat' : (jenis === 'warn' ? 'info' : 'sukses')); },
          konfirmasi: function (html, op) { return Promise.resolve(window.confirm(String(html || '').replace(/<[^>]+>/g, ''))); },
          panel: function (o) { return buatPanelAi(o); },
          saatBerubah: function () { Kom.segar(); }
        });
      } catch (e) {
        var p = ctx.el.querySelector('#panel-ai');
        if (p) p.innerHTML = '<p class="galat">' + esc(e.message || e) + '</p>';
      }
    }
  };

  /** Panel/lembar (form tambah/ubah penyedia) — pakai Kom.modal agar konsisten. */
  function buatPanelAi(o) {
    var lay = document.createElement('div');
    lay.className = 'modal-latar ais';
    lay.innerHTML = '<div class="modal-kotak"><div class="modal-kepala"><h3>' + esc(o.judul || '') + '</h3>' +
      '<button type="button" class="modal-x" data-x aria-label="Tutup">×</button></div>' +
      '<div class="modal-isi"><div data-isi>' + (o.isi || '') + '</div><div class="modal-aksi" data-kaki>' + (o.kaki || '') + '</div></div></div>';
    document.body.appendChild(lay);
    function tutup() { if (lay.parentNode) lay.parentNode.removeChild(lay); }
    lay.querySelector('[data-x]').addEventListener('click', tutup);
    lay.addEventListener('click', function (e) { if (e.target === lay) tutup(); });
    return { el: lay, tutup: tutup };
  }

  /* ============== BASIS PENGETAHUAN (CS / ASISTEN) ============== */
  Halaman.pengetahuan = {
    muat: function () { return [['pengetahuan.list', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      if (['super_admin', 'pengurus_kota'].indexOf(me.role) < 0) {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Halaman Basis Pengetahuan hanya untuk Super Admin dan Pengurus Kota.</p></div>';
        return;
      }
      return Q('pengetahuan.list', {}).then(function (d) {
        if (ctx.basi()) return;
        d = d || { baris: [], info_bawaan: '' };
        gambar(d);
      }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });

      function gambar(d) {
        var rows = d.baris || [];
        var h = Kom.kepala('Basis Pengetahuan CS & Asisten AI', 'Tambahkan jawaban baku, info lembaga, dan FAQ agar Asisten AI / layanan CS menjawab sesuai kebijakan LPPTKA.', '',
          '<button type="button" class="btn btn-hijau" id="pnt-tambah">+ Pengetahuan Baru</button>');
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Pengetahuan Bawaan (otomatis)</h3>' +
          '<p class="meta">Struktur menu & alur kerja SIM-LPPTKA selalu ikut menjadi konteks Asisten AI.</p></div></div>' +
          '<details class="sh-studio-panduan"><summary>Lihat daftar menu bawaan</summary><pre style="white-space:pre-wrap;font-size:.8rem">' + esc(d.info_bawaan || '') + '</pre></details></div>';
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Pengetahuan Tambahan (manual)</h3>' +
          '<p class="meta">' + rows.length + ' entri. Aktif = ikut dijawab Asisten AI.</p></div></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Kategori</th><th>Judul</th><th>Isi</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="5" class="kosong"><div class="kosong-ikon">◈</div><strong>Belum ada pengetahuan manual</strong><p>Klik «Pengetahuan Baru» untuk menulis FAQ atau kebijakan layanan.</p></td></tr>';
        rows.forEach(function (r, i) {
          h += '<tr><td>' + Kom.badge(r.kategori || 'Umum', 'biru') + '</td><td><strong>' + esc(r.judul || '-') + '</strong></td>' +
            '<td><span class="meta">' + esc(String(r.isi || '').slice(0, 120)) + (String(r.isi || '').length > 120 ? '…' : '') + '</span></td>' +
            '<td>' + Kom.badge(r.aktif === 'Tidak' ? 'Nonaktif' : 'Aktif', r.aktif === 'Tidak' ? 'amber' : 'hijau') + '</td>' +
            '<td class="kolom-aksi"><button type="button" class="btn btn-kecil btn-ghost" data-edit="' + i + '">✎ Ubah</button> ' +
            '<button type="button" class="btn btn-kecil btn-merah" data-hapus="' + i + '">Hapus</button></td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('#pnt-tambah', 'click', function () { bukaForm({}, 'tambah'); });
        ctx.on('[data-edit]', 'click', function (e, t) { bukaForm(rows[Number(t.getAttribute('data-edit'))], 'ubah'); });
        ctx.on('[data-hapus]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-hapus'))];
          if (!confirm('Hapus pengetahuan "' + (r.judul || '') + '"?')) return;
          t.disabled = true;
          T('pengetahuan.hapus', { id_pengetahuan: r.id_pengetahuan }, { lengkap: true }).then(function () {
            Kom.toast('Pengetahuan dihapus.'); Kom.segar(); reload();
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }
      function reload() {
        Q('pengetahuan.list', {}).then(function (dd) { if (!ctx.basi()) gambar(dd); }).catch(function () {});
      }
      function bukaForm(row, mode) {
        row = row || {};
        var isi = '<div class="form-grid">' +
          '<label class="bidang"><span>Kategori</span><input name="kategori" value="' + esc(row.kategori || 'Umum') + '" placeholder="Umum / Pendaftaran / Iuran…"/></label>' +
          '<label class="bidang"><span>Status</span><select name="aktif"><option value="Ya"' + (row.aktif !== 'Tidak' ? ' selected' : '') + '>Aktif</option><option value="Tidak"' + (row.aktif === 'Tidak' ? ' selected' : '') + '>Nonaktif</option></select></label>' +
          '<label class="bidang lebar"><span>Judul / pertanyaan *</span><input name="judul" value="' + esc(row.judul || '') + '" placeholder="mis. Bagaimana cara mendaftar sebagai Ustadz/ah?"/></label>' +
          '<label class="bidang lebar"><span>Jawaban / isi *</span><textarea name="isi" rows="5" placeholder="Jawaban yang akan dipakai Asisten AI / CS…">' + esc(row.isi || '') + '</textarea></label>' +
          '<label class="bidang lebar"><span>Sumber (opsional)</span><input name="sumber" value="' + esc(row.sumber || 'Manual') + '"/></label>' +
          '</div>';
        Kom.modal({ judul: (mode === 'ubah' ? 'Ubah ' : 'Pengetahuan Baru ') + (row.judul ? '· ' + row.judul : ''), isi: isi, labelOk: 'Simpan', onOk: function (form, mk) {
          var fd = new FormData(form);
          var d = { kategori: fd.get('kategori'), judul: fd.get('judul'), isi: fd.get('isi'), sumber: fd.get('sumber'), aktif: fd.get('aktif') };
          if (mode === 'ubah') d.id_pengetahuan = row.id_pengetahuan;
          T('pengetahuan.simpan', { mode: mode, data: d }, { lengkap: true }).then(function () {
            mk.tutup(); Kom.toast('Pengetahuan tersimpan.'); Kom.segar(); reload();
          }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
        } });
      }
    }
  };
})();

/** OCR dokumen identitas (KTP / SIM / ijazah / akta lahir) — AI vision lewat aksi ocr.baca.
 *  Hasil AI = SARAN. Admin memeriksa & mengisi form lalu menyimpan sendiri. */
(function () {
  var Ocr = window.Ocr = {};

  /** Kompres gambar di browser (maks. sisi 1400 px, JPEG 0.82) → { gambar: base64, mime }. */
  Ocr.kompres = function (file) {
    return new Promise(function (ok, gagal) {
      if (!file) { gagal(new Error('Berkas belum dipilih.')); return; }
      if (!/^image\//.test(file.type || '')) { gagal(new Error('Berkas harus berupa gambar (JPG/PNG/WEBP).')); return; }
      if (file.size > 12 * 1024 * 1024) { gagal(new Error('Ukuran gambar maks. 12 MB.')); return; }
      var fr = new FileReader();
      fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca.')); };
        img.onload = function () {
          var maks = 1400, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var skala = Math.min(1, maks / Math.max(w, h));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w * skala)); cv.height = Math.max(1, Math.round(h * skala));
          var cx = cv.getContext('2d');
          cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          var url = cv.toDataURL('image/jpeg', 0.82);
          ok({ gambar: url.split(',')[1], mime: 'image/jpeg', pratinjau: url });
        };
        img.src = String(fr.result || '');
      };
      fr.readAsDataURL(file);
    });
  };

  var JENIS = [['KTP', 'KTP'], ['SIM', 'SIM'], ['IJAZAH', 'Ijazah / Sertifikat'], ['AKTA', 'Akta Lahir'], ['KK', 'Kartu Keluarga']];

  /** Dialog OCR: pilih jenis dokumen, unggah gambar, baca dengan AI, tampilkan hasil sebagai saran. */
  Ocr.buka = function (o) {
    o = o || {};
    var sibuk = false, hasil = null, pratinjau = '';
    var lay = document.createElement('div');
    lay.className = 'modal-latar';
    lay.innerHTML = '<div class="modal-kotak ocr-kotak" role="dialog" aria-modal="true"><div class="modal-kepala"><h3>' + esc(o.judul || 'Scan Dokumen Identitas (OCR)') + '</h3>' +
      '<button type="button" class="modal-x" data-x aria-label="Tutup">×</button></div><div class="modal-isi">' +
      '<p class="meta">Unggah foto KTP / SIM / ijazah / akta lahir (jelas, tidak silau). AI membaca nama, TTL, alamat, dsb. — <strong>hasilnya saran</strong>; periksa dulu sebelum dipakai.</p>' +
      '<div class="form-grid">' +
      '<label class="bidang"><span>Jenis dokumen</span><select id="ocr-jenis">' + JENIS.map(function (j) { return '<option value="' + j[0] + '">' + j[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="bidang"><span>Foto dokumen</span><input id="ocr-file" type="file" accept="image/*" capture="environment"/></label>' +
      '</div>' +
      '<div id="ocr-pratinjau" class="ocr-pratinjau" hidden></div>' +
      '<div class="modal-aksi" style="justify-content:space-between"><button type="button" class="btn btn-ghost" data-x>Batal</button>' +
      '<button type="button" class="btn btn-hijau" id="ocr-baca" disabled>🔎 Baca dengan AI</button></div>' +
      '<div id="ocr-galat" class="modal-galat"></div><div id="ocr-hasil" class="ocr-hasil"></div></div></div>';
    document.body.appendChild(lay);
    function tutup() { if (lay.parentNode) lay.parentNode.removeChild(lay); }
    lay.querySelectorAll('[data-x]').forEach(function (b) { b.addEventListener('click', tutup); });
    lay.addEventListener('click', function (e) { if (e.target === lay) tutup(); });
    var fileEl = lay.querySelector('#ocr-file'), prevEl = lay.querySelector('#ocr-pratinjau'), btn = lay.querySelector('#ocr-baca'),
      galatEl = lay.querySelector('#ocr-galat'), hasilEl = lay.querySelector('#ocr-hasil');
    if (o.jenis) { var selJ = lay.querySelector('#ocr-jenis'); if (selJ) selJ.value = o.jenis; }
    fileEl.addEventListener('change', function () {
      var f = fileEl.files && fileEl.files[0];
      if (!f) return;
      Ocr.kompres(f).then(function (g) {
        pratinjau = g.gambar;
        prevEl.hidden = false;
        prevEl.innerHTML = '<img src="' + g.pratinjau + '" alt="Pratinjau dokumen"/>';
        btn.disabled = false;
      }).catch(function (er) { galatEl.textContent = er.message || er; });
    });
    btn.addEventListener('click', function () {
      if (sibuk || !pratinjau) return;
      sibuk = true; btn.disabled = true; btn.textContent = 'Membaca…'; galatEl.textContent = ''; hasilEl.innerHTML = '';
      T('ocr.baca', { jenis: lay.querySelector('#ocr-jenis').value, gambar: pratinjau, mime: 'image/jpeg' }, { lengkap: true, batasMs: 120000 })
        .then(function (res) {
          var d = (res && res.data) || {};
          hasil = d.data || {};
          var r = hasil, k = r.keyakinan || {};
          var baris = [
            ['Nama', r.nama], ['NIK', r.nik], ['Tempat lahir', r.tempat_lahir], ['Tanggal lahir', r.tanggal_lahir],
            ['Jenis kelamin', r.jenis_kelamin === 'L' ? 'Laki-laki' : (r.jenis_kelamin === 'P' ? 'Perempuan' : '')],
            ['Alamat', r.alamat], ['RT/RW', r.rt_rw], ['Kelurahan', r.kelurahan], ['Kecamatan', r.kecamatan],
            ['Nama wali / orang tua', r.nama_wali || r.nama_ibu], ['Ijazah / institusi', r.institusi], ['Tahun lulus', r.tahun_lulus]
          ].filter(function (x) { return x[1]; });
          var keyakinan = Object.keys(k).length ? '<p class="meta">Keyakinan AI: ' + Object.keys(k).map(function (z) { return esc(z) + ' ' + esc(k[z]) + '%'; }).join(' · ') + '</p>' : '';
          hasilEl.innerHTML = '<div class="kartu-verif"><h3>✓ Hasil baca AI <small class="meta">(' + esc(d.penyedia || '') + ' · ' + esc(d.model || '') + ')</small></h3>' +
            (baris.length ? '<div class="detail-grid">' + baris.map(function (x) { return '<div><small>' + esc(x[0]) + '</small><strong>' + esc(x[1]) + '</strong></div>'; }).join('') + '</div>' : '<p class="meta">AI tidak menemukan teks yang jelas. Coba foto yang lebih terang / tegak lalu baca ulang.</p>') +
            keyakinan + '<p class="meta">' + esc(d.catatan || 'Hasil AI adalah SARAN — periksa kembali.') + '</p>' +
            '<div class="modal-aksi"><button type="button" class="btn btn-hijau" id="ocr-pakai">Pakai untuk isi form</button>' +
            '<button type="button" class="btn btn-ghost" id="ocr-ulang">Baca ulang</button></div></div>';
          var pakai = hasilEl.querySelector('#ocr-pakai');
          if (pakai) pakai.addEventListener('click', function () { tutup(); if (o.onHasil) o.onHasil(hasil); });
          var ulang = hasilEl.querySelector('#ocr-ulang');
          if (ulang) ulang.addEventListener('click', function () { hasilEl.innerHTML = ''; btn.disabled = false; btn.textContent = '🔎 Baca dengan AI'; });
        }).catch(function (er) {
          galatEl.textContent = Kom.errMsg(er) || 'Gagal membaca dokumen.';
          btn.disabled = false; btn.textContent = '🔎 Baca dengan AI';
        }).then(function () { sibuk = false; });
    });
    return { tutup: tutup };
  };

  /** Form tambah Ustadz/ah terisi dari hasil OCR. */
  Ocr.tambahUstadz = function (hasil) {
    hasil = hasil || {};
    var nm = String(hasil.nama || '').trim();
    var nama = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }).join(' ') : '';
    var kontak = /^(\+?62|0)/.test(String(hasil.nomor_dokumen || '')) ? hasil.nomor_dokumen : '';
    var isi = '<div class="form-grid">' +
      '<label class="bidang lebar"><span>Nama Lengkap Ustadz/ah *</span><input name="nama" value="' + esc(nama) + '"/></label>' +
      '<label class="bidang"><span>Jenis</span><select name="jenis"><option value="Ustadz-ah">Ustadz-ah</option><option value="Pengurus">Pengurus</option><option value="Munaqish">Munaqish</option><option value="Kepala Unit">Kepala Unit</option><option value="Admin Unit">Admin Unit</option></select></label>' +
      '<label class="bidang"><span>Jabatan</span><select name="jabatan"><option value="">— Tidak ada —</option><option value="Kepala Unit">Kepala Unit</option><option value="Admin Unit">Admin Unit</option><option value="Ustadz-ah Pengajar">Ustadz-ah Pengajar</option></select></label>' +
      '<label class="bidang"><span>Unit (pilih)</span><select name="id_unit">' + Kom.opsiUnit(Kom.ref).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
      '<label class="bidang"><span>Telepon / HP / WA</span><input name="telepon" value="' + esc(kontak) + '"/></label>' +
      '<label class="bidang"><span>Email (untuk akun Google)</span><input name="email" type="email"/></label>' +
      '</div><p class="meta">Alamat dari dokumen (jika ada): ' + esc([hasil.alamat, hasil.kelurahan, hasil.kecamatan].filter(Boolean).join(', ') || '—') + '</p>';
    Kom.modal({ judul: 'Tambah Ustadz/ah (dari OCR)', isi: isi, labelOk: 'Simpan Ustadz/ah', onOk: function (form, mk) {
      var fd = new FormData(form), d = {};
      ['nama', 'jenis', 'jabatan', 'id_unit', 'telepon', 'email'].forEach(function (k) { d[k] = fd.get(k) || ''; });
      if (!String(d.nama || '').trim()) { mk.galat('Nama wajib diisi.'); return; }
      T('master.sdm.simpan', { mode: 'tambah', data: d }, { lengkap: true }).then(function () {
        mk.tutup(); Kom.toast('Ustadz/ah tersimpan (dari OCR).'); Kom.segar();
      }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
    } });
  };

  /** Form tambah Santri terisi dari hasil OCR. */
  Ocr.tambahSantri = function (hasil) {
    hasil = hasil || {};
    var nm = String(hasil.nama || '').trim();
    var nama = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }).join(' ') : '';
    var jk = hasil.jenis_kelamin === 'L' ? 'L' : (hasil.jenis_kelamin === 'P' ? 'P' : '');
    var isi = '<div class="form-grid">' +
      '<label class="bidang lebar"><span>Nama Santri *</span><input name="nama" value="' + esc(nama) + '"/></label>' +
      '<label class="bidang"><span>Jenis Kelamin</span><select name="jenis_kelamin"><option value="">—</option><option value="L"' + (jk === 'L' ? ' selected' : '') + '>Laki-laki</option><option value="P"' + (jk === 'P' ? ' selected' : '') + '>Perempuan</option></select></label>' +
      '<label class="bidang"><span>Tanggal Lahir</span><input name="tanggal_lahir" type="date" value="' + esc(hasil.tanggal_lahir || '') + '"/></label>' +
      '<label class="bidang"><span>Unit (pilih) *</span><select name="id_unit">' + Kom.opsiUnit(Kom.ref).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
      '<label class="bidang"><span>Level</span><select name="level">' + Kom.opsiLevel(Kom.ref).map(function (o) { return '<option value="' + esc(o.v) + '">' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
      '<label class="bidang"><span>Nama Wali</span><input name="nama_wali" value="' + esc(hasil.nama_wali || hasil.nama_ibu || '') + '"/></label>' +
      '<label class="bidang"><span>Kontak Wali</span><input name="kontak_wali"/></label>' +
      '</div><p class="meta">Alamat dari dokumen (jika ada): ' + esc([hasil.alamat, hasil.kelurahan, hasil.kecamatan].filter(Boolean).join(', ') || '—') + '</p>';
    Kom.modal({ judul: 'Tambah Santri (dari OCR)', isi: isi, labelOk: 'Simpan Santri', onOk: function (form, mk) {
      var fd = new FormData(form), d = {};
      ['nama', 'jenis_kelamin', 'tanggal_lahir', 'id_unit', 'level', 'nama_wali', 'kontak_wali'].forEach(function (k) { d[k] = fd.get(k) || ''; });
      if (!String(d.nama || '').trim()) { mk.galat('Nama wajib diisi.'); return; }
      if (!String(d.id_unit || '').trim()) { mk.galat('Unit wajib dipilih.'); return; }
      T('master.santri.simpan', { mode: 'tambah', data: d }, { lengkap: true }).then(function () {
        mk.tutup(); Kom.toast('Santri tersimpan (dari OCR).'); Kom.segar();
      }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
    } });
  };
})();

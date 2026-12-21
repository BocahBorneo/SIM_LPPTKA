/** Halaman Impor Data Massal (Master Data) — unggah CSV / tempel dari Excel */
(function () {
  var MODUL = [
    { id: 'santri', label: 'Data Santri', aksi: 'impor.santri', ikon: '👥', ket: 'Kunci unik: NIS + Unit (atau Nama + Unit). Wajib: Nama + Unit (nomor atau nama unit). Isi kolom Kecamatan jika nama unit sama di kecamatan berbeda. NIS kosong → otomatis per kecamatan.' },
    { id: 'ustadz', label: 'Data Ustadz/ah', aksi: 'impor.ustadz', ikon: '🎓', ket: 'Kunci unik: Nomor Induk + Unit (atau Nama + Unit). Wajib: Nama + Unit. Isi Nomor Unit dan/atau Kecamatan bila ada unit bernama sama di kecamatan lain. Nomor Induk kosong → otomatis per kecamatan.' },
    { id: 'unit', label: 'Data Unit', aksi: 'impor.unit', ikon: '🏫', ket: 'Kunci unik: Nomor Unit. Kolom wajib: Nomor Unit, Nama Unit, Kecamatan.' }
  ];

  function tabImpor(aktif) {
    return '<div class="tab-pill">' + MODUL.map(function (m) {
      return '<a class="tab-tombol' + (m.id === aktif ? ' aktif' : '') + '" href="#/impor?m=' + m.id + '">' + m.ikon + ' ' + esc(m.label) + '</a>';
    }).join('') + '</div>';
  }

  function unduhTeks(nama, isi) {
    var blob = new Blob(['\ufeff' + isi], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nama + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /** Baca berkas: CSV/TXT apa adanya, XLSX diurai di klien bila SheetJS tersedia. */
  function bacaBerkas(file) {
    return new Promise(function (ok, gagal) {
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'csv' || ext === 'txt' || ext === 'tsv') {
        var fr = new FileReader();
        fr.onload = function () { ok(String(fr.result || '')); };
        fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
        fr.readAsText(file, 'UTF-8');
        return;
      }
      if (ext === 'xlsx' || ext === 'xls') {
        pastikanXlsx().then(function () {
          var fr2 = new FileReader();
          fr2.onload = function () {
            try {
              var wb = XLSX.read(new Uint8Array(fr2.result), { type: 'array' });
              var sh = wb.Sheets[wb.SheetNames[0]];
              ok(XLSX.utils.sheet_to_csv(sh, { FS: ';' }));
            } catch (e) { gagal(new Error('Berkas Excel tidak dapat dibaca. Coba simpan sebagai CSV.')); }
          };
          fr2.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
          fr2.readAsArrayBuffer(file);
        }, gagal);
        return;
      }
      gagal(new Error('Format berkas harus CSV, TSV, atau XLSX.'));
    });
  }

  Halaman.impor = {
    muat: function () { return [['ref.data', {}]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var q = ctx.q || {};
      var aktif = q.m || 'santri';
      var spec = MODUL.filter(function (m) { return m.id === aktif; })[0] || MODUL[0];
      var teks = '';
      var hasil = null;

      return Q('ref.data', {}).then(function (ref) {
        if (ctx.basi()) return;
        Kom.ref = ref;

        var h = Kom.kepala('Impor Data Massal',
          'Unggah berkas CSV atau tempel data dari Excel untuk memasukkan banyak data sekaligus. Data yang sudah ada akan diperbarui, bukan diduplikasi.', '');
        h += tabImpor(aktif);
        h += '<div class="kartu"><div class="kartu-kepala"><div><h3>' + spec.ikon + ' Impor ' + esc(spec.label) + '</h3><p class="meta">' + esc(spec.ket) + '</p></div>' +
          '<button type="button" class="btn btn-ghost" id="imp-template">⬇ Unduh Template CSV</button></div>';

        h += '<div class="impor-zona" id="imp-zona"><div class="impor-ikon">⬆</div><strong>Pilih berkas CSV / TSV / XLSX</strong>' +
          '<p class="meta">atau tarik berkas ke area ini</p><input type="file" id="imp-file" accept=".csv,.txt,.tsv,.xlsx,.xls" hidden/></div>';

        h += '<div class="impor-atau"><span>atau tempel data dari Excel</span></div>';
        h += '<textarea id="imp-tempel" rows="6" placeholder="Tempel di sini (Ctrl+V) — baris pertama harus berisi judul kolom, sama seperti berkas Excel Anda."></textarea>';

        h += '<div class="impor-opsi">' +
          '<label class="impor-cek"><input type="checkbox" id="imp-buat-unit"' + (aktif === 'unit' ? ' disabled' : '') + '/> Buat unit baru otomatis bila nama unit belum terdaftar</label>' +
          '</div>';

        h += '<div class="modal-aksi"><button type="button" class="btn btn-ghost" id="imp-pratinjau">🔍 Pratinjau</button>' +
          '<button type="button" class="btn btn-hijau" id="imp-simpan" disabled>✔ Terapkan Impor</button></div>';
        h += '<div id="imp-hasil"></div></div>';

        h += '<div class="kartu"><div class="kartu-kepala"><h3>Petunjuk Kolom</h3></div><div id="imp-kolom" class="impor-panduan"></div></div>';

        ctx.el.innerHTML = h;

        function gambarKolom(tpl) {
          var el = document.getElementById('imp-kolom');
          if (!el) return;
          el.innerHTML = '<p class="meta">Baris pertama berkas harus memuat judul kolom berikut (nama kolom tidak peka huruf besar/kecil).</p>' +
            '<div class="impor-tabel-wrap"><table class="tabel"><thead><tr><th>Kolom</th><th>Contoh Isi</th><th>Wajib</th></tr></thead><tbody>' +
            (tpl.header || []).map(function (h, i) {
              var wajib = h.indexOf('*') >= 0;
              return '<tr><td><strong>' + esc(h.replace(' *', '')) + '</strong></td><td class="meta">' + esc((tpl.contoh || [])[i] || '') + '</td><td>' + (wajib ? Kom.badge('Wajib', 'merah') : Kom.badge('Opsional', 'biru')) + '</td></tr>';
            }).join('') + '</tbody></table></div>';
        }

        T('impor.template', { modul: aktif }, { diam: true }).then(gambarKolom).catch(function () { });

        ctx.on('#imp-template', 'click', function () {
          T('impor.template', { modul: aktif }, { diam: true }).then(function (tpl) {
            var head = (tpl.header || []).map(function (h) { return h.replace(' *', ''); });
            unduhTeks('template-impor-' + aktif, [head.join(';'), (tpl.contoh || []).join(';')].join('\r\n'));
            Kom.toast('Template CSV terunduh — isi lalu unggah kembali.');
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        });

        ctx.on('#imp-zona', 'click', function () { var f = document.getElementById('imp-file'); if (f) f.click(); });
        ctx.on('#imp-zona', 'dragover', function (e) { e.preventDefault(); document.getElementById('imp-zona').classList.add('tarik'); });
        ctx.on('#imp-zona', 'dragleave', function () { document.getElementById('imp-zona').classList.remove('tarik'); });
        ctx.on('#imp-zona', 'drop', function (e) {
          e.preventDefault();
          document.getElementById('imp-zona').classList.remove('tarik');
          var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (f) pakaiBerkas(f);
        });
        ctx.on('#imp-file', 'change', function (e, t) { if (t.files && t.files[0]) pakaiBerkas(t.files[0]); });

        function pakaiBerkas(file) {
          bacaBerkas(file).then(function (isi) {
            teks = isi;
            /* Jangan tampilkan potongan berkas panjang di textarea — itu bisa ikut terkirim saat pratinjau.
               Textarea hanya menampilkan data pendek utuh; berkas panjang cukup ringkasan. */
            document.getElementById('imp-tempel').value = isi.length > 3000 ? '' : isi;
            if (isi.length > 3000) {
              document.getElementById('imp-tempel').placeholder = 'Berkas panjang (' + Math.round(file.size / 1024) + ' KB) — seluruh isi berkas tetap dipakai untuk pratinjau & impor.';
            }
            var z = document.getElementById('imp-zona');
            if (z) z.innerHTML = '<div class="impor-ikon">✔</div><strong>' + esc(file.name) + '</strong><p class="meta">' + Math.round(file.size / 1024) + ' KB — siap dipratinjau</p><input type="file" id="imp-file" accept=".csv,.txt,.tsv,.xlsx,.xls" hidden/>';
            Kom.toast('Berkas terbaca: ' + file.name);
            pratinjau();
          }).catch(function (er) { Kom.toast(er.message, 'galat'); });
        }

        ctx.on('#imp-tempel', 'input', function (e, t) { teks = t.value; document.getElementById('imp-simpan').disabled = true; });

        function payload(simpan) {
          /* Textarea diutamakan bila berisi (tempel manual / edit); jika kosong pakai isi berkas. */
          var ta = document.getElementById('imp-tempel').value || '';
          var t = ta.trim() ? ta : (teks || '');
          var buat = document.getElementById('imp-buat-unit');
          return { teks: t, simpan: !!simpan, buatUnitBaru: !!(buat && buat.checked) };
        }

        function pratinjau() {
          var box = document.getElementById('imp-hasil');
          var p = payload(false);
          if (!p.teks.trim()) { box.innerHTML = '<p class="galat">Belum ada data — pilih berkas atau tempel dari Excel.</p>'; return; }
          box.innerHTML = '<p class="meta">Memeriksa data…</p>';
          T(spec.aksi, p, { diam: true }).then(function (r) {
            if (ctx.basi()) return;
            hasil = r;
            var ok = (r.valid || 0) > 0;
            var html = '<div class="impor-hasil">' +
              '<div class="impor-stat"><div><small>Total baris</small><strong>' + (r.total_baris || 0) + '</strong></div>' +
              '<div class="hijau"><small>Siap diproses</small><strong>' + (r.valid || 0) + '</strong></div>' +
              '<div class="biru"><small>Akan ditambah</small><strong>' + (r.akan_tambah || 0) + '</strong></div>' +
              '<div class="amber"><small>Akan diperbarui</small><strong>' + (r.akan_ubah || 0) + '</strong></div>' +
              '<div class="merah"><small>Gagal / dilewati</small><strong>' + (r.total_gagal || 0) + '</strong></div></div>';
            if ((r.unit_baru || []).length) html += '<p class="meta">Unit baru yang akan dibuat: <strong>' + r.unit_baru.map(esc).join(', ') + '</strong></p>';
            if ((r.gagal || []).length) {
              html += '<div class="impor-galat"><h4>Baris bermasalah (maks. 25)</h4><table class="tabel"><thead><tr><th>Baris</th><th>Data</th><th>Masalah</th></tr></thead><tbody>' +
                r.gagal.map(function (g) { return '<tr><td>' + g.baris + '</td><td>' + esc(g.nama || '-') + '</td><td class="galat">' + esc(g.pesan) + '</td></tr>'; }).join('') + '</tbody></table></div>';
            }
            if ((r.contoh || []).length) {
              var kol = Object.keys(r.contoh[0]);
              html += '<details class="impor-contoh"><summary>Lihat 5 baris pertama yang terbaca</summary><div class="impor-tabel-wrap"><table class="tabel"><thead><tr>' +
                kol.map(function (k) { return '<th>' + esc(k) + '</th>'; }).join('') + '</tr></thead><tbody>' +
                r.contoh.map(function (c) { return '<tr>' + kol.map(function (k) { return '<td>' + esc(c[k] === undefined ? '' : c[k]) + '</td>'; }).join('') + '</tr>'; }).join('') +
                '</tbody></table></div></details>';
            }
            html += '</div>';
            box.innerHTML = html;
            document.getElementById('imp-simpan').disabled = !ok;
          }).catch(function (er) {
            box.innerHTML = '<p class="galat">' + esc(Kom.errMsg(er)) + '</p>';
            var b = document.getElementById('imp-simpan'); if (b) b.disabled = true;
          });
        }

        ctx.on('#imp-pratinjau', 'click', pratinjau);

        ctx.on('#imp-simpan', 'click', function (e, t) {
          var p = payload(true);
          if (!confirm('Terapkan impor ' + spec.label + '?\n\nBaris yang sudah ada akan diperbarui (bukan diduplikasi).')) return;
          t.disabled = true;
          t.textContent = 'Memproses…';
          T(spec.aksi, p, { diam: false, batasMs: 120000 }).then(function (r) {
            Kom.segar();
            document.getElementById('imp-hasil').innerHTML = '<div class="kartu-verif"><h3>✔ Impor selesai</h3>' +
              '<div class="detail-grid"><div><small>Ditambahkan</small><strong>' + (r.tambah || 0) + ' baris</strong></div>' +
              '<div><small>Diperbarui</small><strong>' + (r.ubah || 0) + ' baris</strong></div>' +
              '<div><small>Gagal</small><strong>' + (r.gagal || 0) + ' baris</strong></div>' +
              '<div><small>Unit baru</small><strong>' + (r.unit_baru || 0) + '</strong></div></div>' +
              '<p class="meta">Buka menu <a href="#/' + aktif + '" class="tautan">' + spec.label + '</a> untuk melihat hasilnya.</p></div>';
            Kom.toast('Impor ' + spec.label + ': +' + (r.tambah || 0) + ' baru, ' + (r.ubah || 0) + ' diperbarui.');
            t.textContent = '✔ Terapkan Impor';
            t.disabled = false;
            teks = '';
          }).catch(function (er) {
            Kom.toast(Kom.errMsg(er), 'galat');
            t.textContent = '✔ Terapkan Impor';
            t.disabled = false;
          });
        });
      });
    }
  };
})();

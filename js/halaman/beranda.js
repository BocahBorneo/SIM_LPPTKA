/** Beranda publik + Studio Konten (pengumuman, surat edaran, berkas) */
(function () {
  var JENIS_WARNA = { Pengumuman: 'biru', 'Surat Edaran': 'amber', Berkas: 'hijau', Berita: 'biru' };

  function tglIndo(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    if (!m) return String(s || '');
    var bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return parseInt(m[3], 10) + ' ' + bln[parseInt(m[2], 10) - 1] + ' ' + m[1];
  }
  function teksParagraf(s) {
    return String(s || '').replace(/\r/g, '').trim().split(/\n\s*\n/).filter(Boolean)
      .map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br/>') + '</p>'; }).join('');
  }

  /* ==================== BERANDA PUBLIK ==================== */
  Halaman.beranda = {
    render: function (ctx) {
      document.body.classList.add('halaman-masuk');
      document.body.classList.remove('halaman-app');
      var q = ctx.q || {};
      var id = q.id || q.slug || '';
      var jenis = q.jenis || '';
      var h = '<div class="pub-wrap"><header class="pub-kop">' +
        '<div class="pub-logo">' + Kom.logo() + '</div>' +
        '<div><h1 class="pub-judul">LPPTKA-BKPRMI Kota Tarakan</h1>' +
        '<p class="pub-sub">Lembaga Pengembangan Taman Pendidikan Al-Qur\'an · Bumi Paguntaka</p></div>' +
        '<a class="btn btn-hijau btn-kecil pub-masuk" href="#/masuk">Masuk</a></header>';
      if (id) {
        ctx.el.innerHTML = h + '<div id="pub-isi" class="pub-isi"><p class="meta">Memuat…</p></div></div>';
        return Q('konten.publik.detail', { id_konten: id }).then(function (d) {
          if (ctx.basi()) return;
          var el = ctx.el.querySelector('#pub-isi');
          if (!el) return;
          el.innerHTML = '<a class="btn btn-ghost btn-kecil" href="#/beranda">← Semua konten</a>' +
            '<article class="pub-artikel"><div class="pub-atas">' + Kom.badge(d.jenis || 'Pengumuman', JENIS_WARNA[d.jenis] || 'biru') +
            '<span class="meta">' + esc(tglIndo(d.tanggal_tayang)) + '</span></div>' +
            '<h2>' + esc(d.judul || '') + '</h2>' +
            (d.gambar_url ? '<img class="pub-gambar" src="' + esc(d.gambar_url) + '" alt=""/>' : '') +
            (d.kutipan ? '<p class="pub-kutipan">' + esc(d.kutipan) + '</p>' : '') +
            '<div class="pub-isi-teks">' + teksParagraf(d.isi || '') + '</div>' +
            (d.lampiran_url ? '<p class="pub-lampiran"><a class="btn btn-hijau btn-kecil" href="' + esc(d.lampiran_url) + '" target="_blank" rel="noopener">⬇ ' + esc(d.lampiran_nama || 'Unduh lampiran') + '</a></p>' : '') +
            '</article>';
        }).catch(function (er) {
          if (ctx.basi()) return;
          var el = ctx.el.querySelector('#pub-isi');
          if (el) el.innerHTML = '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
        });
      }
      ctx.el.innerHTML = h +
        '<nav class="pub-tabs" id="pub-tabs"></nav>' +
        '<div id="pub-isi" class="pub-daftar"><p class="meta">Memuat…</p></div></div>';
      return Q('konten.publik.list', { jenis: jenis, q: '' }).then(function (d) {
        if (ctx.basi()) return;
        var list = (d && d.barang) || [];
        var tabs = ctx.el.querySelector('#pub-tabs');
        if (tabs) {
          tabs.innerHTML = '<a class="pub-tab' + (!jenis ? ' aktif' : '') + '" href="#/beranda">Semua</a>' +
            (d.jenis || []).map(function (j) {
              return '<a class="pub-tab' + (jenis === j ? ' aktif' : '') + '" href="#/beranda?jenis=' + encodeURIComponent(j) + '">' + esc(j) + '</a>';
            }).join('');
        }
        var el = ctx.el.querySelector('#pub-isi');
        if (!el) return;
        if (!list.length) {
          el.innerHTML = '<div class="kosong-kartu"><div class="kosong"><div class="kosong-ikon">▤</div><strong>Belum ada konten</strong><p>Pengumuman, surat edaran, dan berkas resmi akan tampil di sini.</p></div></div>';
          return;
        }
        el.innerHTML = list.map(function (k) {
          return '<a class="pub-kartu" href="#/beranda?id=' + encodeURIComponent(k.id_konten) + '">' +
            '<div class="pub-atas">' + Kom.badge(k.jenis || 'Pengumuman', JENIS_WARNA[k.jenis] || 'biru') +
            '<span class="meta">' + esc(tglIndo(k.tanggal_tayang)) + '</span></div>' +
            '<h3>' + esc(k.judul || '') + '</h3>' +
            (k.kutipan ? '<p>' + esc(k.kutipan) + '</p>' : '') +
            '</a>';
        }).join('');
      }).catch(function (er) {
        if (ctx.basi()) return;
        var el = ctx.el.querySelector('#pub-isi');
        if (el) el.innerHTML = '<div class="kartu"><p class="galat">' + esc(Kom.errMsg(er)) + '</p></div>';
      });
    }
  };

  /* ==================== STUDIO KONTEN (ADMIN) ==================== */
  Halaman['studio-konten'] = {
    muat: function () { return [['konten.list', { q: '' }]]; },
    render: function (ctx) {
      document.body.classList.add('halaman-app'); document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var boleh = ['super_admin', 'pengurus_kota'].indexOf(me.role) >= 0;
      if (!boleh) {
        ctx.el.innerHTML = '<div class="kartu"><p class="galat">Studio Konten hanya untuk Super Admin dan Pengurus Kota.</p></div>';
        return;
      }
      var st = { q: '' };
      function muat() {
        return Q('konten.list', { q: st.q }).then(function (d) {
          if (ctx.basi()) return;
          gambar(d || { baris: [], jenis: [] });
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }
      function gambar(d) {
        var rows = d.baris || [];
        var h = Kom.kepala('Studio Konten', 'Kelola pengumuman, surat edaran, dan berkas resmi untuk beranda publik LPPTKA.',
          '<button type="button" class="btn btn-hijau" id="ktn-tambah">+ Konten Baru</button>');
        h += '<div class="kartu"><div class="toolbar">' +
          '<div class="toolbar-cari"><span>⌕</span><input id="ktn-cari" type="search" placeholder="Cari judul / jenis / status…" value="' + esc(st.q) + '"/></div>' +
          '<a class="btn btn-ghost" href="#/beranda" target="_blank" rel="noopener">↗ Lihat Beranda</a></div>';
        h += '<div class="table-wrap"><table class="tabel"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Judul</th><th>Status</th><th class="kolom-aksi">AKSI</th></tr></thead><tbody>';
        if (!rows.length) h += '<tr><td colspan="5" class="kosong"><div class="kosong-ikon">▤</div><strong>Belum ada konten</strong><p>Klik «Konten Baru» untuk menulis pengumuman pertama.</p></td></tr>';
        rows.forEach(function (r, i) {
          h += '<tr><td>' + esc(tglIndo(r.tanggal_tayang || r.diperbarui || '')) + '</td>' +
            '<td>' + Kom.badge(r.jenis || 'Pengumuman', JENIS_WARNA[r.jenis] || 'biru') + '</td>' +
            '<td><strong>' + esc(r.judul || '-') + '</strong>' + (r.kutipan ? '<br/><small class="meta">' + esc(r.kutipan) + '</small>' : '') + '</td>' +
            '<td>' + Kom.badge(r.status || 'Draf', r.status === 'Terbit' ? 'hijau' : 'amber') + '</td>' +
            '<td class="kolom-aksi"><button type="button" class="btn btn-kecil btn-ghost" data-edit="' + i + '">✎ Ubah</button> ' +
            '<button type="button" class="btn btn-kecil btn-merah" data-hapus="' + i + '">Hapus</button></td></tr>';
        });
        h += '</tbody></table></div></div>';
        ctx.el.innerHTML = h;
        ctx.on('#ktn-cari', 'input', debounce(function (e, t) { st.q = t.value; muat(); }, 250));
        ctx.on('#ktn-tambah', 'click', function () { bukaForm({}, 'tambah'); });
        ctx.on('[data-edit]', 'click', function (e, t) {
          bukaForm(rows[Number(t.getAttribute('data-edit'))], 'ubah');
        });
        ctx.on('[data-hapus]', 'click', function (e, t) {
          var r = rows[Number(t.getAttribute('data-hapus'))];
          if (!confirm('Hapus konten "' + (r.judul || '') + '"? Tindakan ini tidak dapat dibatalkan.')) return;
          t.disabled = true;
          T('konten.hapus', { id_konten: r.id_konten }, { lengkap: true }).then(function () {
            Kom.toast('Konten dihapus.'); Kom.segar(); muat();
          }).catch(function (er) { t.disabled = false; Kom.toast(Kom.errMsg(er), 'galat'); });
        });
      }
      function bukaForm(row, mode) {
        row = row || {};
        var jOpts = ['Pengumuman', 'Surat Edaran', 'Berkas', 'Berita'].map(function (j) { return { v: j, t: j }; });
        var sOpts = [{ v: 'Draf', t: 'Draf (tersimpan, belum tampil di beranda)' }, { v: 'Terbit', t: 'Terbit (tampil di beranda publik)' }];
        var isi = '<div class="form-grid">' +
          '<label class="bidang"><span>Jenis</span><select name="jenis">' + jOpts.map(function (o) { return '<option value="' + o.v + '"' + ((row.jenis || 'Pengumuman') === o.v ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
          '<label class="bidang"><span>Status</span><select name="status">' + sOpts.map(function (o) { return '<option value="' + o.v + '"' + ((row.status || 'Draf') === o.v ? ' selected' : '') + '>' + esc(o.t) + '</option>'; }).join('') + '</select></label>' +
          '<label class="bidang lebar"><span>Judul *</span><input name="judul" required value="' + esc(row.judul || '') + '"/></label>' +
          '<label class="bidang lebar"><span>Kutipan singkat</span><input name="kutipan" value="' + esc(row.kutipan || '') + '" placeholder="Ringkasan satu baris untuk kartu beranda"/></label>' +
          '<label class="bidang lebar"><span>Isi konten</span><textarea name="isi" rows="7" placeholder="Pisahkan paragraf dengan baris kosong.">' + esc(row.isi || '') + '</textarea></label>' +
          '<label class="bidang"><span>Tanggal tayang</span><input name="tanggal_tayang" type="date" value="' + esc(row.tanggal_tayang || '') + '"/></label>' +
          '<label class="bidang"><span>Urutan (opsional)</span><input name="urutan" type="number" value="' + esc(row.urutan || '') + '"/></label>' +
          '<label class="bidang lebar"><span>URL lampiran (Drive / PDF)</span><input name="lampiran_url" value="' + esc(row.lampiran_url || '') + '" placeholder="https://drive.google.com/…"/></label>' +
          '<label class="bidang"><span>Nama lampiran</span><input name="lampiran_nama" value="' + esc(row.lampiran_nama || '') + '" placeholder="Surat Edaran.pdf"/></label>' +
          '<label class="bidang"><span>URL gambar (opsional)</span><input name="gambar_url" value="' + esc(row.gambar_url || '') + '"/></label>' +
          '</div>';
        Kom.modal({ judul: (mode === 'ubah' ? 'Ubah ' : 'Konten Baru ') + (row.judul ? '· ' + row.judul : ''), isi: isi, labelOk: 'Simpan Konten', onOk: function (form, mk) {
          var fd = new FormData(form);
          var d = {
            jenis: fd.get('jenis'), status: fd.get('status'), judul: fd.get('judul'), kutipan: fd.get('kutipan'),
            isi: fd.get('isi'), tanggal_tayang: fd.get('tanggal_tayang'), urutan: fd.get('urutan'),
            lampiran_url: fd.get('lampiran_url'), lampiran_nama: fd.get('lampiran_nama'), gambar_url: fd.get('gambar_url')
          };
          if (mode === 'ubah') d.id_konten = row.id_konten;
          T('konten.simpan', { mode: mode, data: d }, { lengkap: true }).then(function () {
            mk.tutup(); Kom.toast('Konten tersimpan.'); Kom.segar(); muat();
          }).catch(function (er) { mk.galat(Kom.errMsg(er)); });
        } });
      }
      return muat();
    }
  };
})();

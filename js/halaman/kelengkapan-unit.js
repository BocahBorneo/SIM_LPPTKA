/** Kelengkapan administrasi dokumen per unit */
(function () {
  function kompresGambar(file, maxW, kualitas) {
    maxW = maxW || 1600;
    kualitas = kualitas || 0.82;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return resolve(file);
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var w = img.width;
          var h = img.height;
          var scale = w > maxW ? maxW / w : 1;
          var c = document.createElement('canvas');
          c.width = Math.round(w * scale);
          c.height = Math.round(h * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (blob) {
            if (!blob) return reject(new Error('Kompresi gagal'));
            resolve(new File([blob], (file.name || 'foto').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }));
          }, 'image/jpeg', kualitas);
        };
        img.onerror = reject;
        img.src = fr.result;
      };
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }
  function fileKeDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = reject;
      fr.readAsDataURL(file);
    });
  }

  Halaman['kelengkapan-unit'] = {
    muat: function () {
      return [['kelengkapan.panel', {}], ['ref.data', {}]];
    },
    render: function (ctx) {
      document.body.classList.add('halaman-app');
      document.body.classList.remove('halaman-masuk');
      if (window.innerWidth < 900) document.body.classList.add('sidebar-tutup');
      var me = Sesi.me() || {};
      var st = { id_unit: me.id_unit || '' };
      var bolehVerifikasi = ['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0;

      function muat(paksa) {
        var pay = {};
        if (st.id_unit) pay.id_unit = st.id_unit;
        return Q('kelengkapan.panel', pay, paksa ? { paksa: true } : undefined).then(function (d) {
          if (ctx.basi()) return;
          gambar(d);
        }).catch(function (er) { if (!ctx.basi()) Kom.toast(Kom.errMsg(er), 'galat'); });
      }

      function gambar(d) {
        var panels = d.panels || [];
        var h = Kom.kepala('Kelengkapan Administrasi Unit', 'Unggah SK, KTP, rekening, dan dokumen wajib TPA/TPQ. File PDF/JPG/PNG — gambar dikompres di perangkat agar hemat penyimpanan.', '');
        if (['super_admin', 'pengurus_kota', 'supervisi_kec'].indexOf(me.role) >= 0) {
          h += '<div class="toolbar"><label class="bidang"><span>Unit</span><select id="kel-unit">' +
            '<option value="">— Pilih unit —</option>' +
            ((Kom.ref && Kom.ref.unit) ? Kom.ref.unit : []).map(function (u) {
              return '<option value="' + esc(u.id_unit) + '"' + (String(u.id_unit) === String(st.id_unit) ? ' selected' : '') + '>' + esc(u.nama_unit) + '</option>';
            }).join('') + '</select></label></div>';
        }
        if (!panels.length) {
          h += '<div class="kartu kosong-kartu"><div class="kosong"><strong>Belum ada data unit.</strong></div></div>';
        }
        panels.forEach(function (p) {
          var r = p.ringkas || {};
          h += '<div class="kartu kelengkapan-panel"><div class="kartu-kepala"><div><h3>' + esc(p.nama_unit) + '</h3><p class="meta">' + esc(p.nama_kecamatan || '') + '</p></div>' +
            '<span class="badge-pill hijau">Wajib ' + (r.terisi || 0) + '/' + (r.wajib || 0) + ' (' + (r.persen || 0) + '%)</span></div><div class="kelengkapan-grid">';
          (p.item || []).forEach(function (it) {
            var stc = it.status === 'Valid' ? 'hijau' : (it.status === 'Menunggu' ? 'amber' : (it.status === 'Ditolak' ? 'merah' : 'abu'));
            h += '<article class="kelengkapan-item"><div class="kelengkapan-item-head"><strong>' + esc(it.nama) + '</strong>' +
              (it.wajib === 'Ya' ? '<span class="badge-pill merah">Wajib</span>' : '') + '</div>' +
              '<p class="meta">Status: ' + Kom.badge(it.status || 'Belum', stc) + (it.tanggal ? ' · ' + Kom.tgl(it.tanggal) : '') + '</p>';
            if (it.tautan) h += '<a class="btn btn-kecil btn-ghost" href="' + esc(it.tautan) + '" target="_blank" rel="noopener">Lihat berkas</a> ';
            h += '<button type="button" class="btn btn-kecil btn-hijau" data-unggah="' + esc(it.id_jenis) + '" data-unit="' + esc(p.id_unit) + '">Unggah / ganti</button>';
            if (bolehVerifikasi && it.id_file) {
              h += ' <button type="button" class="btn btn-kecil btn-ghost" data-valid="' + esc(it.id_file) + '">Valid</button>';
              h += ' <button type="button" class="btn btn-kecil btn-ghost" data-tolak="' + esc(it.id_file) + '">Tolak</button>';
            }
            h += '</article>';
          });
          h += '</div></div>';
        });
        Kom.gantiIsi(ctx.el, h);

        ctx.on('#kel-unit', 'change', function (e, t) { st.id_unit = t.value; muat(true); });
        ctx.on('[data-unggah]', 'click', function (e, t) {
          var idJenis = t.getAttribute('data-unggah');
          var idUnit = t.getAttribute('data-unit');
          var input = document.createElement('input');
          input.type = 'file';
          input.accept = 'application/pdf,image/png,image/jpeg';
          input.onchange = function () {
            var file = input.files && input.files[0];
            if (!file) return;
            if (file.size > 4500000) { Kom.toast('Berkas terlalu besar (maks ~4 MB).', 'galat'); return; }
            var proses = /^image\//.test(file.type) ? kompresGambar(file) : Promise.resolve(file);
            proses.then(fileKeDataUrl).then(function (dataUrl) {
              return T('kelengkapan.simpan', { data: { id_jenis: idJenis, id_unit: idUnit }, unggah: { data_url: dataUrl, nama: file.name } }, { lengkap: true });
            }).then(function () {
              Kom.toast('Dokumen terunggah, menunggu verifikasi.');
              Kom.segar();
              muat(true);
            }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
          };
          input.click();
        });
        function verif(idFile, status) {
          T('kelengkapan.verifikasi', { id_file: idFile, status: status }, { lengkap: true }).then(function () {
            Kom.toast(status === 'Valid' ? 'Dokumen divalidasi.' : 'Dokumen ditolak.');
            muat(true);
          }).catch(function (er) { Kom.toast(Kom.errMsg(er), 'galat'); });
        }
        ctx.on('[data-valid]', 'click', function (e, t) { verif(t.getAttribute('data-valid'), 'Valid'); });
        ctx.on('[data-tolak]', 'click', function (e, t) { verif(t.getAttribute('data-tolak'), 'Ditolak'); });
      }

      return Q('ref.data', {}).then(function (ref) {
        Kom.ref = ref || {};
        return muat(false);
      });
    }
  };
})();
var CFG=window.CONFIG||{};
function debounce(fn,ms){var t;return function(){var a=arguments,s=this;clearTimeout(t);t=setTimeout(function(){fn.apply(s,a);},ms);};}
var BACA={};
function aksiBaca(d){d.split(/\s+/).forEach(function(a){if(a)BACA[a]=1;});}
/* Aksi baca yang hasilnya bergantung pada payload → batch dulu, satu per aksi (tidak perlu diulang otomatis). */
var BACA_PAY={};
function aksiBacaPay(d){d.split(/\s+/).forEach(function(a){if(a){BACA[a]=1;BACA_PAY[a]=1;}});}
function ApiError(c,m,f){this.code=c||"SERVER";this.message=m||"Terjadi kesalahan.";this.fields=f||null;}
ApiError.prototype=Object.create(Error.prototype);
function jeda(ms){return new Promise(function(ok){setTimeout(ok,ms);});}
aksiBaca("auth.boot auth.config dash.data master.wilayah.list master.unit.list master.sdm.list master.santri.list modul.list doc.template.list doc.arsip.list verifikasi.syahadah ref.data ref.santri akademik.presensi akademik.jurnal akademik.kenaikan keuangan.iuran keuangan.iuran.ringkasan keuangan.setoran keuangan.bku keuangan.bku.ringkasan keuangan.ibu.kartu keuangan.program keuangan.program.tarif keuangan.spu.hitung kelengkapan.panel kelengkapan.ceklist kelengkapan.daftar kelengkapan.jenis kelengkapan.jenis.kelola informasi.dashboard mq.sktb mq.sktb.detail mq.remedial.pan  keaktifan.rekap keaktifan.indikator kalender.kegiatan mq.daftar mq.jadwal mq.agenda mq.agenda.opsi mq.plot mq.bank mq.nilai.bootstrap mq.rekap mq.nilai sh.peserta sh.agenda sh.agenda.opsi sh.bayar sh.absensi sh.bank sh.kategori sh.soal sh.pedoman sh.nilai sh.rekap sh.sertifikat pembinaan.agenda pembinaan.absensi pembinaan.pelatihan pembinaan.peserta pembinaan.statusguru event.daftar event.peserta event.pertandingan laporan.data laporan.rekap pengaturan.pengguna pengaturan.pengguna.sumber pengaturan.lembaga.info pengaturan.pintasan.info pengaturan.rahasia.info pengaturan.log crm.kontak.list daftar.form daftar.list impor.template sh.impor.template asisten.status konten.publik.list konten.list pengetahuan.list");
aksiBacaPay("sh.peserta.impor sh.nilai.impor keuangan.program keuangan.ibu.kartu kelengkapan.panel keaktifan.rekap kalender.kegiatan");
/* Bootstrap nilai/rekap & absensi munaqosah — payload bergantung agenda (wajib boleh di-batch). */
aksiBaca("sh.nilai.bootstrap sh.rekap.bootstrap mq.rekap.bootstrap mq.absensi");
aksiBacaPay("sh.nilai.bootstrap sh.rekap.bootstrap mq.nilai.bootstrap mq.rekap.bootstrap mq.absensi");
function apiSiap(){
  var u=(CFG.GAS_API_URL||"");
  if(!u||u.indexOf("GANTI_")>=0)return false;
  return u.indexOf("script.google.com")>=0||u.indexOf("localhost")>=0||u.indexOf("127.0.0.1")>=0;
}
var API={token:"",panggil:function(action,payload,o){o=o||{};
if(!apiSiap())return Promise.reject(new ApiError("SETUP","URL API (GAS_API_URL) belum dikonfigurasi di js/config.js. Hubungi admin."));
var self=this,req={action:action,token:this.token,payload:payload||{}};
if(o.sesudah)req.payload._sesudah=o.sesudah;
if(!o.diam&&window.Muat)Muat.mulai(o.tundaSkeleton);
return this._kirim(req,o,0).then(function(res){if(!o.diam&&window.Muat)Muat.selesai();
if(res.tokenBaru){self.token=res.tokenBaru;Sesi.simpanToken(res.tokenBaru);}
if(!res.ok){var er=res.error||{};if(er.code==="AUTH_REQUIRED"&&action!=="auth.login")Sesi.berakhir(er.message);
throw new ApiError(er.code,er.message,er.fields);}
if(!BACA[action]&&action!=="batch"&&window.Data)Data.setelahTulis(o.sesudah,res.sesudah);
return o.lengkap?res:res.data;},function(err){if(!o.diam&&window.Muat)Muat.selesai();
throw err instanceof ApiError?err:new ApiError("JARINGAN",(err&&err.message)||"Koneksi gagal.");});},
_kirim:function(req,o,coba){var ctrl=window.AbortController?new AbortController():null;
var batas=setTimeout(function(){if(ctrl)ctrl.abort();},o.batasMs||45000);
var bolehUlang=(BACA[req.action]&&!BACA_PAY[req.action])||req.action==="batch";
return fetch(CFG.GAS_API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},
body:JSON.stringify(req),redirect:"follow",signal:ctrl?ctrl.signal:undefined})
.then(function(r){clearTimeout(batas);if(!r.ok)throw new Error("HTTP "+r.status);return r.text();})
.then(function(t){try{return JSON.parse(t);}catch(e){throw new Error("Respons bukan JSON");}})
.then(function(res){if(!res.ok&&res.error&&res.error.code==="SERVER_BUSY"&&coba<2)
return jeda(700*(coba+1)).then(function(){return API._kirim(req,o,coba+1);});return res;},
function(err){clearTimeout(batas);if(bolehUlang&&coba<2)
return jeda(600*(coba+1)).then(function(){return API._kirim(req,o,coba+1);});
throw new ApiError("JARINGAN",err&&err.name==="AbortError"?"Server timeout":"Tidak terhubung");});},
hangatkan:function(lingkup){try{var k="warm_"+lingkup,t=+sessionStorage.getItem(k)||0;
if(Date.now()-t<240000)return;sessionStorage.setItem(k,Date.now());
fetch(CFG.GAS_API_URL+"?w="+lingkup,{mode:"no-cors"}).catch(function(){});}catch(e){}}};
var kurasNotif=debounce(function(){API.panggil("notif.kuras",{},{diam:true}).catch(function(){});},600);
function T(a,p,o){return API.panggil(a,p,o);}
/* Pustaka Excel (SheetJS) dimuat malas — hanya saat berkas .xlsx/.xls dipilih, tidak memperlambat boot. */
var _xlsxJanji=null;
function pastikanXlsx(){
  if(window.XLSX)return Promise.resolve(window.XLSX);
  if(!_xlsxJanji){
    _xlsxJanji=new Promise(function(ok,gagal){
      var s=document.createElement("script");
      s.src="js/vendor/xlsx.mini.min.js";
      s.onload=function(){ if(window.XLSX)ok(window.XLSX); else { _xlsxJanji=null; gagal(new Error("Pustaka Excel gagal dimuat.")); } };
      s.onerror=function(){ _xlsxJanji=null; gagal(new Error("Pustaka Excel gagal dimuat. Periksa koneksi internet lalu coba lagi.")); };
      document.head.appendChild(s);
    });
  }
  return _xlsxJanji;
}

/* Pustaka QR (qrcode-generator) & pemindai QR (jsQR) dimuat malas — hanya saat halaman
   Kartu Identitas / Presensi Kegiatan dibuka, tidak memperlambat boot. */
function pastikanQr(){
  if(window.qrcode)return Promise.resolve(window.qrcode);
  if(!window._qrJanji){
    window._qrJanji=new Promise(function(ok,gagal){
      var s=document.createElement("script");
      s.src="js/vendor/qrcode.min.js?v="+(window.CONFIG&&CONFIG.APP_VERSI||"1");
      s.onload=function(){ if(window.qrcode)ok(window.qrcode); else { window._qrJanji=null; gagal(new Error("Pustaka QR gagal dimuat.")); } };
      s.onerror=function(){ window._qrJanji=null; gagal(new Error("Pustaka QR gagal dimuat. Periksa koneksi internet lalu coba lagi.")); };
      document.head.appendChild(s);
    });
  }
  return window._qrJanji;
}
function pastikanJsQR(){
  if(window.jsQR)return Promise.resolve(window.jsQR);
  if(!window._jsqrJanji){
    window._jsqrJanji=new Promise(function(ok,gagal){
      var s=document.createElement("script");
      s.src="js/vendor/jsQR.min.js?v="+(window.CONFIG&&CONFIG.APP_VERSI||"1");
      s.onload=function(){ if(window.jsQR)ok(window.jsQR); else { window._jsqrJanji=null; gagal(new Error("Pemindai QR gagal dimuat.")); } };
      s.onerror=function(){ window._jsqrJanji=null; gagal(new Error("Pemindai QR gagal dimuat. Periksa koneksi internet lalu coba lagi.")); };
      document.head.appendChild(s);
    });
  }
  return window._jsqrJanji;
}

/* v1.8.0 — Kartu identitas & Presensi Kegiatan: tandai sebagai aksi BACA agar boleh di-batch.
   presensi.kegiatan hasilnya tidak bergantung payload; presensi.daftar bergantung payload. */
aksiBaca("master.kartu.list presensi.kegiatan sh.sertifikat.detail sh.sertifikat.pengaturan sh.sertifikat.publikasi doc.detail doc.template.baca supabase.status supabase.uji supabase.sql");
aksiBacaPay("presensi.daftar");
aksiBacaPay("verifikasi.dokumen verifikasi.cek konten.publik.detail");

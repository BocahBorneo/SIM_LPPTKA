var Halaman={};
var Router={seq:0,HST:{},_pembersih:[],
_hashPath:function(id,q){q=q||{};var s="";Object.keys(q).forEach(function(k){var v=q[k];if(v===undefined||v===null||v==="")return;s+=(s?"&":"?")+encodeURIComponent(k)+"="+encodeURIComponent(String(v));});return"#/"+id+s;},
tampilkanUtama:function(id,q){location.hash=this._hashPath(id,q);},navigasi:function(id,q){this.tampilkanUtama(id,q||{});},
_queryHash:function(raw){var q={},s=(raw||"").split("?")[1];if(!s)return q;
s.split("&").forEach(function(pair){var i=pair.indexOf("="),k=i<0?pair:pair.slice(0,i),v=i<0?"":pair.slice(i+1);
try{k=decodeURIComponent(k.replace(/\+/g," "));v=decodeURIComponent(v.replace(/\+/g," "));}catch(x){}
if(k)q[k]=v;});return q;},
segarkanDiam:debounce(function(){var raw=location.hash.replace(/^#\/?/,"")||"dashboard";
var id=raw.split("?")[0]||"dashboard";var d=Halaman[id];
if(d&&d.render)Router._render(id,Object.assign({},Router.HST[id]||{},Router._queryHash(raw)),true);},120),
_mulai:function(){window.addEventListener("hashchange",function(){Router._route();});Router._daftarNiat();Router._route();},
/** Prefetch saat niat: kursor menyentuh / jari menekan tautan menu → ambil datanya lebih awal. */
_daftarNiat:function(){var terakhir={};
function niat(e){var a=e.target&&e.target.closest?e.target.closest('a[href^="#/"]'):null;if(!a)return;
var id=(a.getAttribute("href")||"").slice(2).split(/[?\/]/)[0];var d=Halaman[id];
if(!d||!d.muat||Date.now()-(terakhir[id]||0)<8000)return;terakhir[id]=Date.now();
if(window.Data)Data.jedaPrefetch(6000);
try{Data.prefetch(d.muat({}),false);}catch(x){}}
["mouseover","touchstart","focusin"].forEach(function(ev){document.addEventListener(ev,niat,{passive:true});});
Router._niatSiap=true;},
_bersih:function(){this._pembersih.forEach(function(f){try{f();}catch(e){}});this._pembersih=[];},
_route:function(){var raw=location.hash.replace(/^#\/?/,"")||"masuk";var id=raw.split("?")[0]||"masuk";
if(window.Data){if(Router._halamanId!==id)Data.navigasiBaru();Router._halamanId=id;
if(id!=="masuk"&&id!=="verifikasi"&&id!=="beranda")Data.jedaPrefetch(10000);}
var token=Sesi.muatToken();if(!token&&id!=="masuk"&&id!=="verifikasi"&&id!=="beranda"){location.hash="#/masuk";return;}
if(token&&id==="masuk"){location.hash="#/dashboard";return;}
if(token&&id!=="verifikasi"&&id!=="beranda"&&window.Sesi)Sesi.bukaLayarApp();
if(token&&id!=="masuk"&&id!=="verifikasi"&&id!=="beranda"&&window.Sesi&&Sesi.boot&&window.Shell){
	var sb=document.getElementById("sidebar");if(sb&&!sb.querySelector(".sb-nav"))Shell.gambar(Sesi.boot);}
if(token&&id!=="masuk"&&id!=="verifikasi"&&id!=="beranda"&&window.Shell&&Shell._aktif)Shell._aktif();
if(token&&id!=="masuk"&&id!=="verifikasi"&&id!=="beranda"&&window.Kom&&Kom.menuAda&&!Kom.menuAda(id)){location.hash="#/dashboard";return;}
var d=Halaman[id]||Halaman._placeholder;Router.HST[id]=Router.HST[id]||{};
Router._render(id,Object.assign({},Router.HST[id],Router._queryHash(raw)),false);},
_render:function(id,q,diam){var d=Halaman[id]||Halaman._placeholder;var seq=++Router.seq,el=document.getElementById(id==="masuk"||id==="verifikasi"||id==="beranda"?"isi-login":"isi");
if(!el)return;
var ctx={q:q,el:el,seq:seq,basi:function(){return ctx.seq!==Router.seq;},
on:function(sel,ev,fn){var h=function(e){var t=e.target&&e.target.closest?e.target.closest(sel):null;if(t)fn(e,t);};el.addEventListener(ev,h);Router._pembersih.push(function(){el.removeEventListener(ev,h);});}};
var sk=null,muatKuat=null,adaCache=false,adaSebagian=false,m=[];
try{m=d.muat?d.muat(q):[];}catch(e){m=[];}
function nilaiCache(sp){if(!sp||!sp.length)return m.length?null:[];var out=sp.map(function(x){var e=Data.c[Data.kunci(x[0],x[1]||{})];return e?e.d:undefined;});return out.some(function(v){return v===undefined;})?null:out;}
function isiMuat(vals){if(m.length)ctx.muat={spes:m,hasil:vals};}
function jalankanRender(){window.__muatCtx=ctx;return Promise.resolve(d.render?d.render(ctx):null).finally(function(){if(window.__muatCtx===ctx)window.__muatCtx=null;});}
function selesaiRender(er){if(sk)clearTimeout(sk);if(ctx.basi())return;if(er)el.innerHTML='<div class="kartu"><p class="galat">'+esc((er&&er.message)||er)+'</p></div>';}
function lanjutRender(vals){if(ctx.basi())return;Router._bersih();isiMuat(vals);return jalankanRender().then(function(){selesaiRender();}).catch(function(er){selesaiRender(er);});}
if(diam){
	var dariCache=nilaiCache(m);
	if(dariCache)return lanjutRender(dariCache);
	if(!m.length)return lanjutRender([]);
	Promise.all(m.map(function(x){return Q(x[0],x[1]||{},{paksa:true});})).then(function(vals){lanjutRender(vals);}).catch(function(er){selesaiRender(er);});
	return;}
Router._bersih();el.innerHTML="";
if(m.length){var nAda=0;m.forEach(function(x){if(Data.ada(x[0],x[1]||{}))nAda++;});
adaCache=nAda===m.length;adaSebagian=nAda>0;muatKuat=Promise.all(m.map(function(x){return Q(x[0],x[1]||{});}));}
var basi=nilaiCache(m);
if(basi&&!adaCache){isiMuat(basi);jalankanRender().catch(function(er){if(!ctx.basi())el.innerHTML='<div class="kartu"><p class="galat">'+esc((er&&er.message)||er)+'</p></div>';});}
if(!adaCache&&!basi)sk=setTimeout(function(){if(ctx.seq===Router.seq)el.innerHTML='<div class="skeleton"></div>';},adaSebagian?0:120);
if(adaCache){
isiMuat(m.map(function(x){return Data.c[Data.kunci(x[0],x[1]||{})].d;}));
jalankanRender().then(function(){selesaiRender();}).catch(function(er){selesaiRender(er);});
}else if(muatKuat){
Promise.resolve(muatKuat).then(function(vals){isiMuat(vals);return jalankanRender();}).then(function(){selesaiRender();}).catch(function(er){selesaiRender(er);});
}else if(!basi){jalankanRender().then(function(){selesaiRender();}).catch(function(er){selesaiRender(er);});}
}};
Halaman._placeholder={render:function(ctx){ctx.el.innerHTML='<div class="hal-header"><h1>Modul</h1><div class="hal-divider"></div><p class="sub">Halaman belum tersedia.</p></div><div class="kartu"><p>Menu ini belum memiliki tampilan. Silakan hubungi admin bila menu ini seharusnya aktif.</p></div>';}};

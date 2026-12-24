function hashData(d){var s=JSON.stringify(d),h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return h;}
var Data={c:{},inflight:{},epoch:0,dipakai:{},antre:null,SEGAR:180000,SEGAR_REF:600000,
kunci:function(a,p){return a+"|"+JSON.stringify(p||{});},
ambil:function(a,p,o){o=o||{};var k=this.kunci(a,p),e=this.c[k];
var segar=o.ttl==null?(a==="ref.data"?this.SEGAR_REF:this.SEGAR):o.ttl;this.dipakai[k]=1;
if(e&&!o.paksa&&!e.tulis){if(e.basi||Date.now()-e.t>segar)this._jaringan(a,p,k,true);return Promise.resolve(e.d);}
return this._jaringan(a,p,k,false);},
/** Benar bila datanya sudah ada di cache (dipakai router untuk melewati skeleton). */
ada:function(a,p){var e=this.c[this.kunci(a,p)];return !!(e&&!e.tulis);},
_jaringan:function(a,p,k,latar){var self=this,ep=this.epoch;if(this.inflight[k])return this.inflight[k];
var pr=this._antre(a,p,!!latar).then(function(d){delete self.inflight[k];
if(ep!==self.epoch&&latar)return d;var lama=self.c[k];self.c[k]={d:d,t:Date.now(),h:hashData(d)};self.simpanSesi();
if(latar&&lama&&lama.h!==hashData(d)&&self.dipakai[k]&&window.Router)Router.segarkanDiam();return d;},
function(er){delete self.inflight[k];if(latar)return null;throw er;});this.inflight[k]=pr;return pr;},
_antre:function(a,p,diam){var self=this;return new Promise(function(ok,gagal){
if(!self.antre){self.antre=[];setTimeout(function(){self._kirimAntre();},0);}
self.antre.push({a:a,p:p,ok:ok,gagal:gagal,diam:!!diam});});},
/** Prefetch data inti setelah login / boot — dashboard & referensi dipakai hampir semua menu. */
prefetchInti:function(segera){var n=new Date();var bln=n.getMonth()+1,thn=n.getFullYear();
this.prefetch([["dash.data",{bulan:bln,tahun:thn}],["ref.data",{}]],!!segera);},
_kirimAntre:function(){var q=this.antre;this.antre=null;
/* Paket dikirim BERURUTAN: satu perjalanan jaringan pada satu waktu → GAS tidak dibanjiri
   eksekusi paralel (prefetch banyak menu sekaligus tetap antre rapi). */
var antrePaket=[];
while(q&&q.length){var paket=q.splice(0,10);paket=paket.filter(function(j){if(BACA[j.a])return true;j.gagal(new ApiError("VALIDATION","Aksi tidak boleh di-batch: "+j.a));return false;});
if(paket.length)antrePaket.push(paket);}
function satu(paket){return new Promise(function(ok){
if(paket.length===1){var j=paket[0];API.panggil(j.a,j.p,{diam:j.diam}).then(j.ok,j.gagal).then(ok,ok);return;}
API.panggil("batch",{calls:paket.map(function(j){return{action:j.a,payload:j.p};})},{diam:paket.every(function(j){return j.diam;})})
.then(function(hasil){paket.forEach(function(j,i){var r=hasil[i]||{};
if(r.tokenBaru){API.token=r.tokenBaru;Sesi.simpanToken(r.tokenBaru);}
if(r.ok)j.ok(r.data);else j.gagal(new ApiError((r.error||{}).code,(r.error||{}).message));});ok();},
function(er){paket.forEach(function(j){j.gagal(er);});ok();});});}
var jalur=Promise.resolve();
antrePaket.forEach(function(p){jalur=jalur.then(function(){return satu(p);});});},
setelahTulis:function(minta,hasil){this.epoch++;var c=this.c,self=this;
Object.keys(c).forEach(function(k){c[k].basi=true;c[k].tulis=true;});
(hasil||[]).forEach(function(r,i){var q=minta&&minta[i];if(r&&r.ok&&q)self.c[self.kunci(q[0],q[1])]={d:r.data,t:Date.now(),h:hashData(r.data)};});},
hapusSemua:function(){this.c={};this.inflight={};this.epoch++;try{sessionStorage.removeItem("swr_"+Sesi.uid);}catch(e){}},
prefetch:function(daftar,segera){var self=this,f=function(){daftar.forEach(function(x){var k=self.kunci(x[0],x[1]);if(!self.c[k]&&!self.inflight[k])self._jaringan(x[0],x[1]||{},k,true);});};
if(segera)f();else if(window.requestIdleCallback)requestIdleCallback(f,{timeout:2500});else setTimeout(f,900);},
simpanSesi:debounce(function(){try{var o={};Object.keys(Data.c).sort(function(a,b){return Data.c[b].t-Data.c[a].t;}).slice(0,30).forEach(function(k){o[k]=Data.c[k];});
sessionStorage.setItem("swr_"+Sesi.uid,JSON.stringify(o));}catch(e){}},1200),
pulihkanSesi:function(){try{var o=JSON.parse(sessionStorage.getItem("swr_"+Sesi.uid)||"{}");
Object.keys(o).forEach(function(k){o[k].basi=true;Data.c[k]=o[k];});}catch(e){}}};
function Q(a,p,o){return Data.ambil(a,p,o);}

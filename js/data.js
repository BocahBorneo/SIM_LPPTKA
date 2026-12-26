function hashData(d){var s=JSON.stringify(d),h=5381;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return h;}
var Data={c:{},inflight:{},epoch:0,navSeq:0,dipakai:{},antre:null,antreUser:null,_antreJalan:0,_antreUserJalan:0,_MAX_BATCH:4,_MAX_JALUR_USER:2,prefetchJeda:0,SEGAR:180000,SEGAR_REF:600000,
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
/** Batalkan antre prioritas saat pindah menu — stop antre panjang dari klik cepat. */
navigasiBaru:function(){this.navSeq=(this.navSeq||0)+1;var self=this,antre=this.antreUser,sisa=[];
	this.antreUser=null;
	if(!antre||!antre.length)return;
	antre.forEach(function(it){
	if(it.a==="auth.boot"){sisa.push(it);return;}
	var e=self.c[self.kunci(it.a,it.p||{})];if(e)it.ok(e.d);else it.gagal(new ApiError("BATAL","Dibatalkan"));});
	if(sisa.length){self.antreUser=sisa;setTimeout(function(){self._kirimAntre(true);},0);}},
_antre:function(a,p,diam){var self=this;return new Promise(function(ok,gagal){
	var it={a:a,p:p,ok:ok,gagal:gagal,diam:!!diam,navSeq:diam?0:self.navSeq};
	if(diam){
		if(!self.antre)self.antre=[];self.antre.push(it);
		setTimeout(function(){self._kirimAntre(false);},0);
	}else{
		if(!self.antreUser)self.antreUser=[];self.antreUser.unshift(it);
		setTimeout(function(){self._kirimAntre(true);},0);
	}
});},
/** Prefetch ref.data saja, tertunda — jangan rebut jalur saat dashboard/menu dibuka. */
prefetchInti:function(){if(window.API){API.hangatkan("login");API.hangatkan("admin");}
var self=this,tunda=1200;
setTimeout(function(){if(self.prefetchJeda&&Date.now()<self.prefetchJeda)return;
var k=self.kunci("ref.data",{});if(!self.c[k]&&!self.inflight[k])self._jaringan("ref.data",{},k,true);},tunda);},
_kirimAntre:function(prioritas){var self=this,urgensi=!!prioritas;
	if(!urgensi&&(self._antreUserJalan>0||(self.antreUser&&self.antreUser.length))){
	setTimeout(function(){self._kirimAntre(false);},500);return;}
	if(urgensi&&self._antreUserJalan>=self._MAX_JALUR_USER){
	setTimeout(function(){self._kirimAntre(true);},60);return;}
	var antre=urgensi?self.antreUser:self.antre;
	if((urgensi?!antre||!antre.length:self._antreJalan)||!urgensi&&(!antre||!antre.length))return;
	if(urgensi)self._antreUserJalan++;else self._antreJalan=1;
	var paket=[];
	while(antre.length&&paket.length<1){
	var potong=antre.splice(0,self._MAX_BATCH);
	potong=potong.filter(function(j){if(!j.diam&&j.navSeq!==self.navSeq){j.gagal(new ApiError("BATAL","Dibatalkan"));return false;}
	if(BACA[j.a])return true;j.gagal(new ApiError("VALIDATION","Aksi tidak boleh di-batch: "+j.a));return false;});
	if(potong.length)paket.push(potong);}
	if(!paket.length){if(urgensi)self._antreUserJalan--;else self._antreJalan=0;
	if(self.antreUser&&self.antreUser.length)setTimeout(function(){self._kirimAntre(true);},0);
	if(self.antre&&self.antre.length)setTimeout(function(){self._kirimAntre(false);},0);return;}
	function satu(paket){return new Promise(function(ok){
	var d=paket.every(function(j){return j.diam;}),batasBatch=75000;
	if(paket.length===1){var j=paket[0];API.panggil(j.a,j.p,{diam:j.diam,tundaSkeleton:d,batasMs:batasBatch}).then(j.ok,j.gagal).then(ok,ok);return;}
	API.panggil("batch",{calls:paket.map(function(j){return{action:j.a,payload:j.p};})},{diam:d,tundaSkeleton:d,batasMs:batasBatch})
	.then(function(hasil){paket.forEach(function(j,i){var r=hasil[i]||{};
	if(r.tokenBaru){API.token=r.tokenBaru;Sesi.simpanToken(r.tokenBaru);}
	if(r.ok)j.ok(r.data);else j.gagal(new ApiError((r.error||{}).code,(r.error||{}).message));});ok();},
	function(er){paket.forEach(function(j){j.gagal(er);});ok();});});}
	satu(paket[0]).finally(function(){
		if(urgensi)self._antreUserJalan--;else self._antreJalan=0;
		if(self.antreUser&&self.antreUser.length)setTimeout(function(){self._kirimAntre(true);},0);
		if(self.antre&&self.antre.length)setTimeout(function(){self._kirimAntre(false);},0);
	});},
setelahTulis:function(minta,hasil){this.epoch++;var c=this.c,self=this;
Object.keys(c).forEach(function(k){c[k].basi=true;c[k].tulis=true;});
(hasil||[]).forEach(function(r,i){var q=minta&&minta[i];if(r&&r.ok&&q)self.c[self.kunci(q[0],q[1])]={d:r.data,t:Date.now(),h:hashData(r.data)};});},
hapusSemua:function(){this.c={};this.inflight={};this.epoch++;try{sessionStorage.removeItem("swr_"+Sesi.uid);}catch(e){}},
prefetch:function(daftar,segera){var self=this,f=function(){
if(!segera&&self.prefetchJeda&&Date.now()<self.prefetchJeda)return;
daftar.forEach(function(x){var k=self.kunci(x[0],x[1]);if(!self.c[k]&&!self.inflight[k])self._jaringan(x[0],x[1]||{},k,true);});};
if(segera)f();else if(window.requestIdleCallback)requestIdleCallback(f,{timeout:4000});else setTimeout(f,1200);},
jedaPrefetch:function(ms){this.prefetchJeda=Date.now()+(ms||8000);},
simpanSesi:debounce(function(){try{var o={};Object.keys(Data.c).sort(function(a,b){return Data.c[b].t-Data.c[a].t;}).slice(0,48).forEach(function(k){o[k]=Data.c[k];});
sessionStorage.setItem("swr_"+Sesi.uid,JSON.stringify(o));}catch(e){}},1200),
pulihkanSesi:function(){try{var o=JSON.parse(sessionStorage.getItem("swr_"+Sesi.uid)||"{}");
Object.keys(o).forEach(function(k){o[k].basi=true;Data.c[k]=o[k];});}catch(e){}},
/** Ambil baris hasil muat router (aksi + payload sama) — hindari fetch ulang di render. */
cocokMuat:function(ctx,a,p){if(!ctx||!ctx.muat)return undefined;var spes=ctx.muat.spes,h=ctx.muat.hasil,i,k=this.kunci(a,p);
for(i=0;i<spes.length;i++){if(this.kunci(spes[i][0],spes[i][1]||{})===k)return h[i];}return undefined;}};
function Q(a,p,o){var v=Data.cocokMuat(typeof window!=="undefined"&&window.__muatCtx?window.__muatCtx:null,a,p);
if(v!==undefined&&!(o&&o.paksa))return Promise.resolve(v);return Data.ambil(a,p,o);}

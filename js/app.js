(function(){
var token=Sesi.muatToken();API.token=token;API.hangatkan("admin");
var bootLama=token?Sesi.bootTersimpan():null;
if(token){
if(bootLama)Sesi.terapkanBoot(bootLama);
Data.pulihkanSesi();
Data.prefetchInti(false);
Router._mulai();
Q("auth.boot",{},{diam:true}).then(function(b){Sesi.terapkanBoot(b);}).catch(function(er){if(er.code==="AUTH_REQUIRED")Sesi.berakhir(er.message);});
}else{Router._mulai();}
if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js?v="+CONFIG.APP_VERSI).catch(function(){});}
if(window.Pwa)Pwa.daftar();
})();

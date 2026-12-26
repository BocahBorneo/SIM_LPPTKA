(function(){
var token=Sesi.muatToken();API.token=token;API.hangatkan("admin");
var bootLama=token?Sesi.bootTersimpan():null;
function setelahBoot(b){Sesi.terapkanBoot(b);if(window.Data)Data.prefetchInti();}
function gagalBoot(er){if(er&&er.code==="AUTH_REQUIRED")Sesi.berakhir(er.message);}
if(token){
Data.pulihkanSesi();
if(bootLama)Sesi.terapkanBoot(bootLama);
Router._mulai();
Q("auth.boot",{},{diam:true}).then(setelahBoot).catch(gagalBoot);
}else{Router._mulai();}
if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js?v="+CONFIG.APP_VERSI).catch(function(){});}
if(window.Pwa)Pwa.daftar();
})();
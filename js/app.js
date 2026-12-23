(function(){
var token=Sesi.muatToken();API.token=token;API.hangatkan("admin");
var bootLama=token?Sesi.bootTersimpan():null;
if(token&&bootLama){Sesi.terapkanBoot(bootLama);Data.pulihkanSesi();Data.prefetchInti(true);Router._mulai();
Q("auth.boot",{},{diam:true}).then(function(b){if(hashData(b)!==hashData(bootLama))Sesi.terapkanBoot(b);}).catch(function(er){if(er.code==="AUTH_REQUIRED")Sesi.berakhir(er.message);});}
else if(token){Sesi.muatBoot().then(function(){Data.pulihkanSesi();Router._mulai();}).catch(function(){Sesi.berakhir();});}
else{Router._mulai();}
if("serviceWorker" in navigator){navigator.serviceWorker.register("sw.js?v="+CONFIG.APP_VERSI).catch(function(){});}
if(window.Pwa)Pwa.daftar();
})();

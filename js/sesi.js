var Sesi={uid:"anon",boot:null,
muatToken:function(){try{return sessionStorage.getItem("token_sim")||"";}catch(e){return "";}},
simpanToken:function(t){try{sessionStorage.setItem("token_sim",t);API.token=t;}catch(e){}},
simpan:function(token,me){this.simpanToken(token);this.uid=(me&&me.email)||"user";try{sessionStorage.setItem("me_sim",JSON.stringify(me));}catch(e){}},
me:function(){try{return JSON.parse(sessionStorage.getItem("me_sim")||"null");}catch(e){return null;}},
bootTersimpan:function(){try{return JSON.parse(sessionStorage.getItem("boot_"+this.uid)||"null");}catch(e){return null;}},
terapkanBoot:function(b){this.boot=b;try{sessionStorage.setItem("boot_"+this.uid,JSON.stringify(b));}catch(e){}if(window.Shell)Shell.gambar(b);},
muatBoot:function(){var ada=Sesi.bootTersimpan();return Q("auth.boot",{},{diam:!!ada}).then(function(b){Sesi.terapkanBoot(b);
if(window.Data){Data.prefetchInti();var bln=new Date().getMonth()+1,thn=new Date().getFullYear();
Data.prefetch([["dash.data",{bulan:bln,tahun:thn,ringkasan_sh:false}]],true);}return b;});},
bukaLayarApp:function(){document.body.classList.add("halaman-app");document.body.classList.remove("halaman-masuk");},
masukGoogle:function(idToken){Data.hapusSemua();
return T("auth.login",{id_token:idToken},{lengkap:true}).then(function(res){
Sesi.simpan(res.data.token,res.data.me);
Sesi.bukaLayarApp();
return Sesi.muatBoot().then(function(){return res.data;});});},
masukDarurat:function(payload){
return T("auth.login",payload,{lengkap:true}).then(function(res){
Sesi.simpan(res.data.token,res.data.me);
Sesi.bukaLayarApp();
return Sesi.muatBoot().then(function(){return res.data;});});},
berakhir:function(msg){try{sessionStorage.removeItem("token_sim");sessionStorage.removeItem("me_sim");sessionStorage.removeItem("boot_"+this.uid);}catch(e){}
Data.hapusSemua();location.hash="#/masuk";if(msg)alert(msg);}};

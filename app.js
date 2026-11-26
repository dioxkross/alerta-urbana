(function(){
  var KEY="alertaUrbana.reportes";
  var reportes=[], foto=null;
  var $=function(id){return document.getElementById(id)};

  function cargar(){
    try{var r=localStorage.getItem(KEY);reportes=r?JSON.parse(r):[]}catch(e){reportes=[]}
    if(!Array.isArray(reportes))reportes=[];
  }
  function persistir(){
    try{localStorage.setItem(KEY,JSON.stringify(reportes));return true}catch(e){return false}
  }
  function msg(t,err){var m=$("msg");m.textContent=t;m.className=err?"err":"";}

  function estadoRed(){
    var on=navigator.onLine,b=$("banner");
    b.textContent=on?"Con conexión (Listo para enviar)":"Sin conexión (Se guarda en tu celular)";
    b.className=on?"":"off";
  }
  window.addEventListener("online",estadoRed);
  window.addEventListener("offline",estadoRed);

  // Reduce la foto para que quepa en el almacenamiento del celular
  function comprimir(file,cb){
    var rd=new FileReader();
    rd.onerror=function(){cb(null)};
    rd.onload=function(){
      var img=new Image();
      img.onerror=function(){cb(null)};
      img.onload=function(){
        var max=900,s=Math.min(1,max/Math.max(img.width,img.height));
        var c=document.createElement("canvas");
        c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        cb(c.toDataURL("image/jpeg",.7));
      };
      img.src=rd.result;
    };
    rd.readAsDataURL(file);
  }
  function elegida(ev){
    var f=ev.target.files&&ev.target.files[0];
    ev.target.value="";
    if(!f)return;
    comprimir(f,function(d){
      if(!d){msg("No se pudo leer la foto. Intenta con otra.",true);return}
      foto=d;$("prevImg").src=d;$("preview").style.display="block";msg("");
    });
  }
  function quitarFoto(){foto=null;$("preview").style.display="none";$("prevImg").removeAttribute("src")}

  $("btnCam").onclick=function(){$("inCam").click()};
  $("btnFile").onclick=function(){$("inFile").click()};
  $("inCam").onchange=elegida;
  $("inFile").onchange=elegida;
  $("quitar").onclick=quitarFoto;

  $("guardar").onclick=function(){
    var calle=$("calle").value.trim();
    if(!calle){msg("Escribe la calle y la colonia.",true);$("calle").focus();return}
    var r={id:Date.now(),calle:calle,tipo:$("tipo").value,foto:foto,hora:new Date().toLocaleTimeString("es-MX"),estado:"espera"};
    reportes.unshift(r);
    if(!persistir()){
      r.foto=null;
      if(!persistir()){reportes.shift();msg("No hay espacio para guardar. Sube tus reportes y borra los enviados.",true);return}
      msg("Reporte guardado sin foto (poco espacio).",true);
    }else msg("Reporte guardado en tu celular.");
    $("calle").value="";quitarFoto();pintar();
  };

  $("subir").onclick=function(){
    if(!navigator.onLine){msg("Sin conexión. Intenta subir cuando tengas señal.",true);return}
    var n=0;
    reportes.forEach(function(r){if(r.estado==="espera"){r.estado="enviado";n++}});
    if(!n){msg("No tienes reportes en espera.",true);return}
    persistir();pintar();
    msg(n+(n===1?" reporte enviado":" reportes enviados")+" al Municipio.");
  };

  function esc(s){var d=document.createElement("div");d.textContent=s;return d.innerHTML}

  function pintar(){
    var L=$("lista");
    if(!reportes.length){L.innerHTML='<div class="card empty">Aún no tienes reportes. Llena el formulario y toca Guardar reporte.</div>';return}
    L.innerHTML=reportes.map(function(r){
      var th=r.foto?'<img class="thumb" src="'+r.foto+'" alt="Foto del reporte">':'<div class="thumb ph">Sin foto</div>';
      var pill=r.estado==="espera"?'<span class="pill w">En espera</span>':'<span class="pill s">Enviado</span>';
      return '<article class="card rep">'+th+
        '<div><h3>'+esc(r.tipo)+'</h3><div class="meta">'+esc(r.calle)+'<br>'+esc(r.hora)+'</div>'+pill+'</div>'+
        '<button type="button" class="del" data-id="'+r.id+'">Eliminar</button></article>';
    }).join("");
  }
  $("lista").addEventListener("click",function(e){
    var id=e.target.getAttribute&&e.target.getAttribute("data-id");
    if(!id)return;
    reportes=reportes.filter(function(r){return String(r.id)!==id});
    persistir();pintar();
  });

  cargar();estadoRed();pintar();

  // PWA: registrar service worker para que funcione sin internet
  if("serviceWorker" in navigator){
    window.addEventListener("load",function(){
      navigator.serviceWorker.register("sw.js").catch(function(e){console.warn("SW no registrado:",e)});
    });
  }
})();

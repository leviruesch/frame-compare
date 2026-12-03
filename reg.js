if("serviceWorker" in navigator&&location.protocol.startsWith("http")){navigator.serviceWorker.register("./sw.js").catch(()=>{});
  navigator.serviceWorker.ready.then(()=>{const s=document.getElementById("s");if(s)s.textContent="✓ Offline bereit"})}

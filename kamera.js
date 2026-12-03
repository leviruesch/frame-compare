const $=id=>document.getElementById(id),say=t=>$("msg").textContent=t,code=location.hash.slice(1);
let lock;const awake=async()=>{try{lock=await navigator.wakeLock.request("screen")}catch(e){}};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&lock)awake()});
if(!code){$("ctl").classList.add("hide");say("Starte am Laptop „Training → Handy per Hotspot“ und scanne den Code mit der Kamera-App dieses Handys. Diese Seite ist jetzt für offline gespeichert.")}
else say("Handy quer aufs Stativ stellen, dann Kamera freigeben.");
$("go").onclick=async()=>{try{
  const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:$("side").value,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}},audio:false});
  $("v").srcObject=s;$("ctl").classList.add("hide");awake();
  const pc=newPC();await pc.setRemoteDescription(unpack(unb64(code),"offer"));
  const sender=pc.addTrack(s.getVideoTracks()[0],s);pc.getTransceivers()[0].direction="sendonly";
  await pc.setLocalDescription(await pc.createAnswer());await gathered(pc);diag(pc,$("diag"));
  try{const p=sender.getParameters();p.degradationPreference="maintain-framerate";if(p.encodings&&p.encodings[0])p.encodings[0].maxBitrate=8e6;await sender.setParameters(p)}catch(e){}
  showQR($("qr"),"FC:"+b64(pack(pc.localDescription.sdp)));$("qr").classList.remove("hide");
  say("Diesen Code vor die Laptop-Kamera halten (am Laptop „Antwort-Code scannen“).");
  pc.onconnectionstatechange=()=>{const c=pc.connectionState;if(c==="connected"){$("qr").classList.add("hide");say("✓ Verbunden. Aufs Stativ stellen, Bildschirm anlassen.")}if(c==="failed"||c==="disconnected")say("Verbindung weg. Am Laptop neu starten und den neuen Code scannen.")};
}catch(e){say("Fehler: "+e.message);$("ctl").classList.remove("hide")}};

const $=id=>document.getElementById(id),live=$("live"),out=$("out"),ctx=out.getContext("2d");
const KEEP=95,say=t=>$("msg").textContent=t;
let stream,pc,enc,dec,buf=[],play=0,need=true,run=0,t0=0,count=0,clip=null,scanning=null,lastKey=0;

/* ---------- Quelle ---------- */
async function listCams(){const l=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput"),v=$("cam").value;
  $("cam").replaceChildren(...l.map((d,i)=>new Option(d.label||"Kamera "+(i+1),d.deviceId)));if(v)$("cam").value=v}
const getCam=id=>navigator.mediaDevices.getUserMedia({video:{deviceId:id?{exact:id}:undefined,width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}},audio:false});
function stopSource(){run++;if(stream)stream.getTracks().forEach(t=>t.stop());if(pc)pc.close();stream=pc=null;try{enc&&enc.close();dec&&dec.close()}catch(e){}enc=dec=null;buf=[];play=0;need=true;$("clip").disabled=true}
$("usb").onclick=async()=>{try{stopSource();$("pair").classList.add("hide");stream=await getCam($("cam").value);await listCams();start(stream);say("Kamera läuft.")}catch(e){say("Kamera nicht verfügbar: "+e.message)}};

/* ---------- Handy per Hotspot ---------- */
$("phone").onclick=async()=>{try{stopSource();$("pair").classList.remove("hide");$("qr").classList.remove("hide");$("scanbtn").classList.remove("hide");
  // Kamerafreigabe zuerst, damit der Browser die lokale Netzadresse herausgibt
  (await getCam($("cam").value)).getTracks().forEach(t=>t.stop());await listCams();
  const me=pc=newPC();const tr=me.addTransceiver("video",{direction:"recvonly"});
  const vp8=((RTCRtpReceiver.getCapabilities&&RTCRtpReceiver.getCapabilities("video"))||{codecs:[]}).codecs.filter(c=>/vp8/i.test(c.mimeType));if(vp8.length&&tr.setCodecPreferences)tr.setCodecPreferences(vp8);
  me.ontrack=e=>{stream=new MediaStream([e.track]);start(stream)};
  me.onconnectionstatechange=()=>{const s=me.connectionState;if(s==="connected"){$("pair").classList.add("hide");stopScan();say("Handy verbunden.")}if(s==="failed")say("Keine Verbindung. Sind beide im selben Hotspot? Dann nochmals „Handy per Hotspot“.");if(s==="disconnected")say("Verbindung unterbrochen …")};
  await me.setLocalDescription(await me.createOffer());await gathered(me);diag(me,$("diag"));
  showQR($("qr"),new URL("kamera.html",location.href).href+"#"+b64(pack(me.localDescription.sdp)));
  $("ptxt").textContent="1. Diesen Code mit der Kamera-App des Handys scannen. 2. Auf dem Handy „Kamera freigeben“. 3. Hier „Antwort-Code scannen“ und das Handy vor die Laptop-Kamera halten.";
}catch(e){say(e.message)}};
function stopScan(){if(scanning){scanning.getTracks().forEach(t=>t.stop());scanning=null}$("scan").classList.add("hide")}
async function answer(text){if(!pc||!text.startsWith("FC:"))return false;await pc.setRemoteDescription(unpack(unb64(text.slice(3)),"answer"));stopScan();$("qr").classList.add("hide");$("scanbtn").classList.add("hide");$("ptxt").textContent="Verbinde …";return true}
$("scanbtn").onclick=async()=>{if(typeof jsQR!=="function")return say("Die Datei jsQR.js fehlt (siehe README).");
  try{stopScan();scanning=await getCam($("cam").value)}catch(e){return say(e.message)}const v=$("scan"),c=document.createElement("canvas"),x=c.getContext("2d",{willReadFrequently:true});v.srcObject=scanning;v.classList.remove("hide");await v.play();
  const tick=async()=>{if(!scanning)return;if(v.videoWidth){c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);const r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height);
    if(r&&r.data){try{if(await answer(r.data))return}catch(e){say("Code ungültig: "+e.message)}}}setTimeout(tick,150)};tick()};

/* ---------- Puffer: jedes Bild komprimiert im Arbeitsspeicher ---------- */
function start(s){const my=++run;live.srcObject=s;live.play().catch(()=>{});buf=[];play=0;need=true;t0=0;count=0;
  if(!("VideoEncoder" in window))return say("Dieser Browser kann das nicht. Bitte Chrome oder Edge verwenden.");
  let w=0,h=0;
  const setup=()=>{w=live.videoWidth&~1;h=live.videoHeight&~1;try{enc&&enc.close();dec&&dec.close()}catch(e){}buf=[];play=0;need=true;count=0;
    dec=new VideoDecoder({output:f=>{if(out.width!==f.displayWidth){out.width=f.displayWidth;out.height=f.displayHeight}ctx.drawImage(f,0,0);f.close()},error:e=>say("Wiedergabe: "+e.message)});dec.configure({codec:"vp8"});
    enc=new VideoEncoder({output:ch=>{const d=new Uint8Array(ch.byteLength);ch.copyTo(d);buf.push({t:ch.timestamp/1000,key:ch.type==="key",d})},error:e=>say("Aufnahme: "+e.message)});
    enc.configure({codec:"vp8",width:w,height:h,bitrate:Math.min(8e6,w*h*5),framerate:30,latencyMode:"realtime"})};
  const frame=()=>{if(my!==run)return;live.requestVideoFrameCallback(frame);if(!live.videoWidth)return;
    if((live.videoWidth&~1)!==w||(live.videoHeight&~1)!==h)setup();
    if(enc.state!=="configured"||enc.encodeQueueSize>4)return;const now=performance.now();if(!t0){t0=now;lastKey=-1e9}
    const f=new VideoFrame(live,{timestamp:Math.round((now-t0)*1000)});const key=now-lastKey>=500;if(key)lastKey=now;enc.encode(f,{keyFrame:key});f.close()};
  live.requestVideoFrameCallback(frame)}
function show(){requestAnimationFrame(show);if(!buf.length||!dec||dec.state!=="configured")return;
  const now=performance.now()-t0,delay=Math.max(0,Math.min(80,+$("delay").value||0))*1000,target=now-delay;
  while(play<buf.length&&buf[play].t<=target&&dec.decodeQueueSize<20){const c=buf[play++];if(need&&!c.key)continue;need=false;dec.decode(new EncodedVideoChunk({type:c.key?"key":"delta",timestamp:c.t*1000,data:c.d}))}
  // altes verwerfen (immer ab einem Schlüsselbild)
  let cut=0;for(let i=1;i<buf.length&&buf[i].t<now-KEEP*1000;i++)if(buf[i].key)cut=i;if(cut){buf.splice(0,cut);play=Math.max(0,play-cut)}
  const have=(now-buf[0].t)/1000,wait=Math.ceil((delay-now)/1000);
  $("stat").textContent=wait>0?"Verzögertes Bild in "+wait+" s":"−"+Math.round(delay/1000)+" s · Puffer "+Math.round(have)+" s";$("clip").disabled=have<2}
requestAnimationFrame(show);

/* ---------- WebM schreiben (mit Länge und Sprungmarken) ---------- */
const bytes=(n,len)=>{const a=[];for(let i=len-1;i>=0;i--)a.push(Math.floor(n/256**i)%256);return a};
const cat=l=>{const o=new Uint8Array(l.reduce((s,a)=>s+a.length,0));let p=0;for(const a of l){o.set(a,p);p+=a.length}return o};
const el=(id,...c)=>{const d=cat(c.map(x=>x instanceof Uint8Array?x:new Uint8Array(x))),size=bytes(d.length,8);size[0]=1;let n=1;while(id>=256**n)n++;return cat([new Uint8Array(bytes(id,n)),new Uint8Array(size),d])};
const num=(id,v)=>el(id,bytes(v,8)),str=(id,s)=>el(id,new TextEncoder().encode(s));
const flt=(id,v)=>{const a=new Uint8Array(8);new DataView(a.buffer).setFloat64(0,v);return el(id,a)};
function webm(ch,w,h){const base=ch[0].t,step=ch.length>1?(ch[ch.length-1].t-base)/(ch.length-1):33,total=ch[ch.length-1].t-base+step;
  const head=el(0x1A45DFA3,num(0x4286,1),num(0x42F7,1),num(0x42F2,4),num(0x42F3,8),str(0x4282,"webm"),num(0x4287,2),num(0x4285,2));
  const info=el(0x1549A966,num(0x2AD7B1,1000000),flt(0x4489,total),str(0x4D80,"FrameCompare"),str(0x5741,"FrameCompare"));
  const tracks=el(0x1654AE6B,el(0xAE,num(0xD7,1),num(0x73C5,1),num(0x83,1),str(0x86,"V_VP8"),el(0xE0,num(0xB0,w),num(0xBA,h))));
  const groups=[];for(const c of ch){if(c.key||!groups.length)groups.push([]);groups[groups.length-1].push(c)}
  const clusters=groups.map(g=>{const T=Math.round(g[0].t-base);return{T,e:el(0x1F43B675,num(0xE7,T),...g.map(c=>{const rel=Math.round(c.t-base)-T;return el(0xA3,[0x81,(rel>>8)&255,rel&255,c.key?0x80:0],c.d)}))}});
  const cues=pos=>el(0x1C53BB6B,...clusters.map((c,i)=>el(0xBB,num(0xB3,c.T),el(0xB7,num(0xF7,1),num(0xF1,pos[i])))));
  let off=info.length+tracks.length+cues(clusters.map(()=>0)).length;const pos=clusters.map(c=>{const p=off;off+=c.e.length;return p});
  return new Blob([head,el(0x18538067,info,tracks,cues(pos),...clusters.map(c=>c.e))],{type:"video/webm"})}

/* ---------- Clip ---------- */
async function makeClip(){if($("clip").disabled||!$("edit").classList.contains("hide"))return;
  const w=live.videoWidth&~1,h=live.videoHeight&~1,from=buf[buf.length-1].t-Math.max(2,+$("len").value||20)*1000;
  let i=0;for(let k=0;k<buf.length&&buf[k].t<=from;k++)if(buf[k].key)i=k;while(i<buf.length&&!buf[i].key)i++;
  const ch=buf.slice(i);if(ch.length<2)return;const dur=(ch[ch.length-1].t-ch[0].t)/1000;clip={ch,w,h,dur};
  const p=$("prev");if(p.src)URL.revokeObjectURL(p.src);p.src=URL.createObjectURL(webm(ch,w,h));
  for(const id of["a","b"]){$(id).max=dur.toFixed(1)}$("a").value=0;$("b").value=dur.toFixed(1);labels();
  $("name").value="Clip "+new Date().toLocaleString("de-CH");$("done").textContent="";
  const cats=await meta().catch(()=>[]);$("cat").replaceChildren(new Option("Ohne Kategorie",""),...cats.map(c=>new Option(c,c)));
  $("edit").classList.remove("hide");$("edit").scrollIntoView({behavior:"smooth"})}
const labels=()=>{$("at").textContent=(+$("a").value).toFixed(1)+" s";$("bt").textContent=(+$("b").value).toFixed(1)+" s"};
for(const id of["a","b"])$(id).oninput=e=>{$("prev").pause();$("prev").currentTime=+e.target.value;labels()};
$("clip").onclick=e=>{e.target.blur();makeClip()};
addEventListener("keydown",e=>{if((e.key==="Enter"||e.key==="PageDown")&&!/INPUT|SELECT|BUTTON/.test(e.target.tagName)){e.preventDefault();makeClip()}});
$("drop").onclick=()=>{$("edit").classList.add("hide");clip=null};

/* ---------- Gemeinsame Galerie (gleiche Datenbank wie der Vergleich) ---------- */
const db=()=>new Promise((res,rej)=>{const r=indexedDB.open("framecompare",1);r.onupgradeneeded=()=>{const d=r.result;["videos","blobs"].forEach(s=>d.createObjectStore(s,{keyPath:"id"}));d.createObjectStore("meta",{keyPath:"k"})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
async function meta(){const d=await db();return new Promise((res,rej)=>{const r=d.transaction("meta").objectStore("meta").get("cats");r.onsuccess=()=>{d.close();res(r.result?r.result.v:[])};r.onerror=()=>rej(r.error)})}
$("save").onclick=async()=>{const{ch,w,h}=clip,a=+$("a").value*1000+ch[0].t,b=+$("b").value*1000+ch[0].t;
  let i=0;for(let k=0;k<ch.length&&ch[k].t<=a+50;k++)if(ch[k].key)i=k;const part=ch.slice(i).filter(c=>c.t<=b+50);
  if(part.length<2)return say("Das Ende muss nach dem Anfang liegen.");
  const blob=webm(part,w,h),dur=(part[part.length-1].t-part[0].t)/1000,fps=Math.max(1,Math.round((part.length-1)/dur));
  const t=document.createElement("canvas");t.width=240;t.height=Math.round(240*h/w);t.getContext("2d").drawImage($("prev"),0,0,t.width,t.height);
  const id=crypto.randomUUID(),m={id,name:$("name").value.trim()||"Clip",cat:$("cat").value,thumb:t.toDataURL("image/jpeg",.65),dur,size:blob.size,added:Date.now(),fps,start:0};
  try{const d=await db();await new Promise((res,rej)=>{const x=d.transaction(["videos","blobs"],"readwrite");x.objectStore("videos").put(m);x.objectStore("blobs").put({id,blob});x.oncomplete=res;x.onabort=x.onerror=()=>rej(x.error)});d.close();
    navigator.storage&&navigator.storage.persist&&navigator.storage.persist();$("edit").classList.add("hide");clip=null;
    const l=document.createElement("a");l.className="chip pri";l.href="vergleich.html?load="+id;l.target="_blank";l.textContent="Im Vergleich öffnen";$("done").replaceChildren("✓ Gespeichert ("+fps+" Bilder/s) ",l)}
  catch(e){say("Speichern fehlgeschlagen: "+(e&&e.message))}};
listCams().catch(()=>{});

/* Direkte Verbindung ohne Server: die Verbindungsdaten werden als kurzer Text in QR-Codes übertragen */
// heimische IPv4-Adressen zuerst, dann .local, dann der Rest
const rank=a=>/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)?0:/\.local$/.test(a)?1:a.includes(":")?3:2;
/* Diagnose: eigene und fremde Adressen, gesendete/empfangene Testpakete */
function diag(pc,el){const run=async()=>{if(pc.signalingState==="closed")return;
  const list=d=>d?[...d.sdp.matchAll(/a=candidate:\S+ \d \S+ \d+ (\S+) \d+ typ host/g)].map(m=>m[1].endsWith(".local")?"versteckt(.local)":m[1]).join(", ")||"keine":"–";
  let sent=0,got=0,asked=0;(await pc.getStats()).forEach(r=>{if(r.type==="candidate-pair"){sent+=r.requestsSent||0;got+=r.responsesReceived||0;asked+=r.requestsReceived||0}});
  el.textContent="Diagnose v3 · Status: "+pc.connectionState+" / "+pc.iceConnectionState+"\nEigene Adressen: "+list(pc.localDescription)+"\nGegenseite: "+list(pc.remoteDescription)+"\nTestpakete gesendet "+sent+", beantwortet "+got+", empfangen "+asked;
  setTimeout(run,1000)};run()}
const newPC=()=>new RTCPeerConnection({iceServers:[]});
const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==="complete")return r();pc.addEventListener("icegatheringstatechange",()=>pc.iceGatheringState==="complete"&&r());setTimeout(r,3000)});
function pack(sdp){const g=re=>(sdp.match(re)||[])[1];
  const c=[...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].sort((x,y)=>rank(x[1])-rank(y[1])).slice(0,8).map(m=>m[1]+"_"+m[2]);
  // nur der erste Videocodec-Satz H264/VP8 wird neu aufgebaut
  return JSON.stringify([g(/a=ice-ufrag:(\S+)/),g(/a=ice-pwd:(\S+)/),g(/a=fingerprint:sha-256 (\S+)/).replace(/:/g,""),c,g(/a=mid:(\S+)/),+g(/a=rtpmap:(\d+) VP8\//)||96])}
function unpack(str,type){const[u,p,f,c,mid,pt]=JSON.parse(str);
  return{type,sdp:["v=0","o=- 1 2 IN IP4 127.0.0.1","s=-","t=0 0","a=group:BUNDLE "+mid,"m=video 9 UDP/TLS/RTP/SAVPF "+pt,"c=IN IP4 0.0.0.0","a=rtcp-mux","a=ice-ufrag:"+u,"a=ice-pwd:"+p,
    "a=fingerprint:sha-256 "+f.match(/../g).join(":"),"a=setup:"+(type==="offer"?"actpass":"active"),"a=mid:"+mid,type==="offer"?"a=recvonly":"a=sendonly","a=rtpmap:"+pt+" VP8/90000","a=rtcp-fb:"+pt+" nack","a=rtcp-fb:"+pt+" nack pli","a=rtcp-fb:"+pt+" goog-remb",
    ...c.map((x,i)=>{const[ip,port]=x.split("_");return`a=candidate:${i+1} 1 udp ${2130706431-i} ${ip} ${port} typ host`}),""].join("\r\n")}}
const b64=s=>btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),unb64=s=>atob(s.replace(/-/g,"+").replace(/_/g,"/"));
function showQR(el,text){if(typeof qrcode!=="function")throw new Error("Die Datei qrcode.js fehlt (siehe README).");const q=qrcode(0,"L");q.addData(text);q.make();el.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}

/* Direkte Verbindung ohne Server: die Verbindungsdaten werden als kurzer Text in QR-Codes übertragen */
const newPC=()=>new RTCPeerConnection({iceServers:[]});
const gathered=pc=>new Promise(r=>{if(pc.iceGatheringState==="complete")return r();pc.addEventListener("icegatheringstatechange",()=>pc.iceGatheringState==="complete"&&r());setTimeout(r,3000)});
function pack(sdp){const g=re=>(sdp.match(re)||[])[1];
  const c=[...sdp.matchAll(/a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gi)].slice(0,4).map(m=>m[1]+"_"+m[2]);
  // nur der erste Videocodec-Satz H264/VP8 wird neu aufgebaut
  return JSON.stringify([g(/a=ice-ufrag:(\S+)/),g(/a=ice-pwd:(\S+)/),g(/a=fingerprint:sha-256 (\S+)/).replace(/:/g,""),c,g(/a=mid:(\S+)/),+g(/a=rtpmap:(\d+) VP8\//)||96])}
function unpack(str,type){const[u,p,f,c,mid,pt]=JSON.parse(str);
  return{type,sdp:["v=0","o=- 1 2 IN IP4 127.0.0.1","s=-","t=0 0","a=group:BUNDLE "+mid,"m=video 9 UDP/TLS/RTP/SAVPF "+pt,"c=IN IP4 0.0.0.0","a=rtcp-mux","a=ice-ufrag:"+u,"a=ice-pwd:"+p,
    "a=fingerprint:sha-256 "+f.match(/../g).join(":"),"a=setup:"+(type==="offer"?"actpass":"active"),"a=mid:"+mid,type==="offer"?"a=recvonly":"a=sendonly","a=rtpmap:"+pt+" VP8/90000","a=rtcp-fb:"+pt+" nack","a=rtcp-fb:"+pt+" nack pli","a=rtcp-fb:"+pt+" goog-remb",
    ...c.map((x,i)=>{const[ip,port]=x.split("_");return`a=candidate:${i+1} 1 udp ${2130706431-i} ${ip} ${port} typ host`}),""].join("\r\n")}}
const b64=s=>btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""),unb64=s=>atob(s.replace(/-/g,"+").replace(/_/g,"/"));
function showQR(el,text){if(typeof qrcode!=="function")throw new Error("Die Datei qrcode.js fehlt (siehe README).");const q=qrcode(0,"L");q.addData(text);q.make();el.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}

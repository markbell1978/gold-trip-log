// Keeps the logbook on this phone (IndexedDB) and offers it to the app.
{
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('gold-trip-log',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('blobs')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
let conn;const run=async(store,mode,fn)=>{const d=await(conn??=open().then(d=>{d.onclose=()=>conn=null;return d},e=>{conn=null;throw e}));return new Promise((ok,no)=>{const t=d.transaction(store,mode),r=fn(t.objectStore(store));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
const heard={};
const list=async c=>{const range=IDBKeyRange.bound(c+'/',c+'/\uffff');const [k,v]=await Promise.all([run('docs','readonly',s=>s.getAllKeys(range)),run('docs','readonly',s=>s.getAll(range))]);return k.map((x,i)=>({id:x.slice(c.length+1),data:()=>v[i]}))};
const tell=async c=>{const docs=await list(c);heard[c]?.({docs,metadata:{fromCache:false}})};
const db={
  doc:p=>({set:async v=>{await run('docs','readwrite',s=>s.put(JSON.parse(JSON.stringify(v)),p));await tell(p.split('/')[0])},delete:async()=>{await run('docs','readwrite',s=>s.delete(p));await tell(p.split('/')[0])}}),
  collection:c=>({onSnapshot(f,bad){heard[c]=f;tell(c).catch(bad)}})
};
const assets={
  async upload(b){const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);const buf=await b.arrayBuffer();await run('blobs','readwrite',s=>s.put({buf,type:b.type||'image/jpeg'},id));return{id}},
  delete:id=>run('blobs','readwrite',s=>s.delete(id))
};
async function handOver(filename,blob){
  const f=new File([blob],filename,{type:blob.type});
  if(/iPhone|iPad|Android/i.test(navigator.userAgent)&&navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
const downloads={save:({filename,data})=>handOver(filename,new Blob([data],{type:'text/csv'}))};
// One JSON record per line, so a big logbook never has to fit in memory twice
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function backup(){
  const out=[JSON.stringify({app:'gold-trip-log',v:1,at:new Date().toISOString()})+'\n'];
  for(const c of ['trips','finds','photos','notes','contacts','groups','kit'])for(const d of await list(c))out.push(JSON.stringify({doc:c+'/'+d.id,data:d.data()})+'\n');
  for(const id of await run('blobs','readonly',s=>s.getAllKeys())){const b=await run('blobs','readonly',s=>s.get(id));if(b)out.push(new Blob([JSON.stringify({blob:id,type:b.type,b64:await b64(new Blob([b.buf]))})+'\n']))}
  return new Blob(out,{type:'application/json'});
}
async function restore(file){
  const rd=file.stream().getReader(),dec=new TextDecoder();let left='',first=true,n=0;
  const line=async l=>{
    if(!l.trim())return;const o=JSON.parse(l);
    if(first){if(o.app!=='gold-trip-log')throw Error('not a backup');first=false;return}
    if(typeof o.doc==='string'&&/^(trips|finds|photos|notes|contacts|groups|kit)\/[a-z0-9]+$/.test(o.doc)&&o.data&&typeof o.data==='object'){await run('docs','readwrite',s=>s.put(o.data,o.doc));n++}
    else if(typeof o.blob==='string'&&/^[\w.-]+$/.test(o.blob)&&/^(image\/(jpeg|png|webp|gif)|audio\/(mp4|webm|ogg|aac)(;.*)?)$/.test(o.type)){const s=atob(o.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);await run('blobs','readwrite',t=>t.put({buf:u.buffer,type:o.type},o.blob))}
  };
  for(;;){const {done,value}=await rd.read();left+=value?dec.decode(value,{stream:true}):'';const p=left.split('\n');left=done?'':p.pop();for(const l of p)await line(l);if(done)break}
  if(first)throw Error('not a backup');
  for(const c of ['trips','finds','photos','notes','contacts','groups','kit'])await tell(c);return n;
}
// Sound recording. done resolves with the sound even if the phone cuts it short.
const canRecord=!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
async function record(tick,level){
  const st=await navigator.mediaDevices.getUserMedia({audio:true}),type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  const m=new MediaRecorder(st,{...(type?{mimeType:type}:{}),audioBitsPerSecond:48000}),bits=[],t0=Date.now();m.ondataavailable=e=>{if(e.data.size)bits.push(e.data)};
  // How loud it is, for the picture on screen. The recording works without it
  let ac=null,lt=0;try{ac=new(window.AudioContext||webkitAudioContext)();ac.resume?.();const an=ac.createAnalyser(),d=new Uint8Array(an.fftSize=512);ac.createMediaStreamSource(st).connect(an);lt=setInterval(()=>{an.getByteTimeDomainData(d);let q=0;for(const x of d)q+=((x-128)/128)**2;level?.(Math.min(1,Math.sqrt(q/d.length)*5))},100)}catch{}
  const timer=setInterval(()=>tick((Date.now()-t0)/1000),500);
  const done=new Promise(ok=>{m.onstop=()=>{clearInterval(timer);clearInterval(lt);ac?.close().catch(()=>{});st.getTracks().forEach(t=>t.stop());ok({blob:new Blob(bits,{type:(m.mimeType||type||'audio/mp4').split(';')[0]}),secs:(Date.now()-t0)/1000})}});
  st.getAudioTracks()[0].onended=()=>{if(m.state!=='inactive')m.stop()};m.start(1000);tick(0);
  return{stop(){if(m.state!=='inactive')m.stop()},done};
}
// Live speech to text where the browser has it. iPhones do this better from the keyboard, so it is left out there.
const SR=window.SpeechRecognition||window.webkitSpeechRecognition,ios=/iPhone|iPad/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const dictation=!SR||ios?null:(()=>{
  const on={state:[],partial:[],final:[]},say=(k,e)=>on[k].forEach(f=>f(e));let r=null,state='idle',ended=null;const set=x=>{state=x;say('state',{state:x})};
  return{active:()=>state!=='idle',onState:f=>on.state.push(f),onPartial:f=>on.partial.push(f),onFinal:f=>on.final.push(f),
    start:()=>new Promise((ok,no)=>{if(r)return ok();r=new SR();r.continuous=true;r.interimResults=true;r.lang=navigator.language;let bad=null;set('starting');
      r.onstart=()=>{set('listening');ok()};r.onresult=e=>{let live='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)say('final',{text:t});else live+=t}say('partial',{text:live})};
      r.onerror=e=>{bad=e.error};r.onend=()=>{r=null;set('idle');ended?.();ended=null;no({code:bad==='not-allowed'?'not_granted':bad==='aborted'?'stopped':'unavailable'})};try{r.start()}catch{r=null;set('idle');no({code:'unavailable'})}}),
    stop:()=>new Promise(ok=>{if(!r)return ok();ended=ok;set('finishing');r.stop()})};
})();
// Speech to text on the phone itself: nothing is sent anywhere. The helper is closed after a while to free memory.
let ear=null,rest;const fail=code=>Object.assign(Error(code),{code});
const heard1=()=>{try{return localStorage.getItem('voice-ready')==='1'}catch{return false}};
async function hear(id,tell){
  const b=await run('blobs','readonly',s=>s.get(id));let a;
  try{const d=await new OfflineAudioContext(1,1,16000).decodeAudioData(b.buf.slice(0));a=d.getChannelData(0).slice();
    // Some phones hand the sound back at its own speed. Bring it to the speed the listener needs.
    if(d.sampleRate!==16000){const k=d.sampleRate/16000,o=new Float32Array(Math.floor(a.length/k));for(let i=0;i<o.length;i++){const s=i*k,e=Math.min(a.length,Math.max(Math.floor(s)+1,Math.floor(s+k)));let t=0;for(let j=Math.floor(s);j<e;j++)t+=a[j];o[i]=t/(e-Math.floor(s))}a=o}
  }catch{throw fail('sound')}
  clearTimeout(rest);ear??=new Worker('speech.js');const w=ear,end=()=>{w.terminate();if(ear===w)ear=null};
  return new Promise((ok,no)=>{
    w.onmessage=({data:d})=>{if(d.stage){if(d.stage==='hear')try{localStorage.setItem('voice-ready','1')}catch{}return tell(d)}rest=setTimeout(end,60000);if(d.bad){end();no(fail(d.bad))}else{window.vault.lastHeard={secs:d.secs,level:d.level};ok(d.text)}};
    w.onerror=()=>{end();no(fail('other'))};w.postMessage(a,[a.buffer]);
  });
}
window.vault={photo:async id=>{const b=await run('blobs','readonly',s=>s.get(id));if(!b)throw Error('gone');return new Blob([b.buf],{type:b.type})},backup,restore,handOver,canRecord,record,hear:window.Worker&&window.WebAssembly&&window.OfflineAudioContext?hear:null,heard:heard1};
window.claude={use:async n=>({db,assets,downloads,dictation}[n]||null)};
}

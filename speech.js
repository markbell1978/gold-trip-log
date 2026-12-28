// Turns speech into text on this phone. Runs apart from the app so the screen stays responsive.
const V='voice/',SIZE=44;let ready;
const get=async(f,add)=>{const r=await fetch(V+f);if(!r.ok)throw Error('net');const rd=r.body.getReader(),bits=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;bits.push(value);n+=value.length;add(value.length)}const u=new Uint8Array(n);let o=0;for(const b of bits){u.set(b,o);o+=b.length}return u};
async function load(){
  let n=0;const add=k=>{n+=k;postMessage({stage:'get',pct:Math.min(99,Math.round(n/SIZE/1e4))})};
  let wasm,enc,dec,tok;
  try{importScripts(V+'ort.wasm.min.js');[wasm,enc,dec,tok]=await Promise.all(['ort-wasm-simd-threaded.wasm','encoder_model.onnx','decoder_model_merged.onnx','tokens.txt'].map(f=>get(f,add)))}catch{throw Error('net')}
  postMessage({stage:'start'});
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL(V,location.href).href;ort.env.wasm.wasmBinary=wasm.buffer;
  const words=new TextDecoder().decode(tok).trim().split('\n').map(l=>{const s=atob(l.split(/\s/)[0]);return Uint8Array.from(s,c=>c.charCodeAt(0))});
  const o={executionProviders:['wasm']};return{e:await ort.InferenceSession.create(enc,o),d:await ort.InferenceSession.create(dec,o),words};
}
// Loud enough to be speech? Also used to find the quietest moment to cut at.
const loud=(a,i,j)=>{let s=0;for(let k=i;k<j;k++)s+=a[k]*a[k];return Math.sqrt(s/Math.max(1,j-i))};
function cuts(a){
  const R=16000,w=3200,out=[];let i=0;
  while(a.length-i>16*R){let best=i+15*R,low=1e9;for(let k=i+7*R;k<i+15*R;k+=1600){const l=loud(a,k,k+w);if(l<low){low=l;best=k+w/2}}out.push([i,best]);i=best}
  if(a.length-i>R*.3||!out.length)out.push([i,a.length]);return out;
}
async function hear(m,a){
  const T=ort.Tensor,h=(await m.e.run({input_values:new T('float32',a,[1,a.length])})).last_hidden_state,past={};
  for(let l=0;l<6;l++)for(const s of ['decoder','encoder'])for(const k of ['key','value'])past[`past_key_values.${l}.${s}.${k}`]=new T('float32',new Float32Array(0),[0,8,1,36]);
  const ids=[];let last=1;
  for(let i=0,max=Math.ceil(a.length/16000*6.5)+4;i<max;i++){
    const r=await m.d.run({input_ids:new T('int64',BigInt64Array.of(BigInt(last)),[1,1]),encoder_hidden_states:h,use_cache_branch:new T('bool',[i>0]),...past});
    const p=r.logits.data;let b=0;for(let k=1;k<p.length;k++)if(p[k]>p[b])b=k;
    if(b===2)break;ids.push(last=b);
    for(const k in past)if(!i||k.includes('decoder'))past[k]=r[k.replace('past_key_values','present')];
    // Stuck repeating itself: keep one copy and stop
    let stuck=0;for(let n=1;n<=8&&!stuck;n++)if(ids.length>=n*4&&ids.slice(-n*4).every((x,j,z)=>x===z[j%n]))stuck=n;
    if(stuck){ids.length-=stuck*3;break}
  }
  const bytes=ids.filter(x=>x>2&&x<32000).flatMap(x=>[...m.words[x]]);return new TextDecoder().decode(Uint8Array.from(bytes)).replace(/\u2581/g,' ').trim();
}
onmessage=async({data:a})=>{
  try{
    ready??=load();let m;try{m=await ready}catch(e){ready=null;throw e}
    // Bring the voice up to a steady level. Go by how loud the speech is, not by the loudest click, so a tap on the phone can't hide a quiet voice.
    const fr=[];for(let k=0;k+1600<=a.length;k+=1600)fr.push(loud(a,k,k+1600));fr.sort((x,y)=>x-y);const ref=fr.length?fr[Math.min(fr.length-1,Math.floor(fr.length*.9))]:loud(a,0,a.length),top=ref>.00002?1:0;
    if(top){const g=Math.min(400,.09/ref);if(g>1.2||g<.6)for(let i=0;i<a.length;i++){const v=a[i]*g;a[i]=v>1?1:v<-1?-1:v}}
    const l=cuts(a),out=[];
    for(let i=0;i<l.length;i++){postMessage({stage:'hear',pct:Math.round(i/l.length*100)});const c=a.slice(...l[i]);let peak=0;for(let k=0;k<c.length;k+=1600)peak=Math.max(peak,loud(c,k,Math.min(k+1600,c.length)));if(top&&peak>.01)out.push(await hear(m,c))}
    postMessage({text:out.filter(Boolean).join(' '),secs:a.length/16000,level:ref});
  }catch(e){postMessage({bad:e.message==='net'?'net':'other',why:String(e.message||e).slice(0,200)})}
};

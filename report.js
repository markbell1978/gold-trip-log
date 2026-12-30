// Draws a trip as A4 pages in the look of the app, then packs them into a PDF. Everything happens on this device.
window.tripReport=async(m,tick=()=>{})=>{
const W=600,H=848.6,S=2.8,L=34,R=W-34,CW=R-L,BOTTOM=H-54,INK='#2a130c',SOFT='#75503f',GREEN='#3f5f28';
const Z=n=>`700 ${n}px "Zilla Slab",Georgia,serif`,B=n=>`400 ${n}px "Work Sans",Helvetica,sans-serif`,M=n=>`600 ${n}px "Work Sans",Helvetica,sans-serif`;
await Promise.all([Z(20),B(20),M(20)].map(f=>document.fonts?.load(f).catch(()=>{})));
const cv=document.createElement('canvas');cv.width=W*S;cv.height=Math.round(H*S);const c=cv.getContext('2d');
const width=(t,f)=>{c.font=f;return c.measureText(t).width};
function wrap(text,f,w){
  const out=[];for(const p of String(text??'').replace(/\r/g,'').split('\n')){let l='';
    for(let word of p.split(/\s+/).filter(Boolean)){
      while(width(word,f)>w){let n=word.length-1;while(n>1&&width(word.slice(0,n),f)>w)n--;if(l){out.push(l);l=''}out.push(word.slice(0,n));word=word.slice(n)}
      if(l&&width(l+' '+word,f)>w){out.push(l);l=word}else l=l?l+' '+word:word}
    out.push(l)}
  while(out.length&&!out[out.length-1])out.pop();return out;
}
const pages=[];let y=0,ops;
// Pages after the first carry a strip of the same hills
const TOP=66,newPage=()=>{ops=[];pages.push(ops);y=32;if(pages.length>1){y=TOP;const t=wrap(m.title,M(13),CW-20)[0]||'';ops.push(()=>{const g=c.createLinearGradient(0,0,0,48);g.addColorStop(0,'#ffd9a8');g.addColorStop(1,'#fff0d6');c.fillStyle=g;c.fillRect(0,0,W,48);
  for(const [f,d] of [['#e9b48f','M0 34C70 10 130 14 210 30S360 34 430 16 540 10 600 26V48H0Z'],['#dd9468','M0 42C90 24 170 30 260 39S450 40 600 28V48H0Z'],['#a3b95c','M0 45C150 39 380 47 600 41V48H0Z']]){c.fillStyle=f;c.fill(new Path2D(d))}});text(t,L,9,M(13),INK)}};
const need=h=>{if(y+h>BOTTOM)newPage()};
const box=(x,y,w,h,r,fill,o=ops)=>o.push(()=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()});
// y is the top of the line
const text=(t,x,ty,f,color,o=ops,href)=>{if(!t)return;const n=parseFloat(/(\d+(\.\d+)?)px/.exec(f)[1]);o.push(p=>{c.font=f;c.fillStyle=color;c.textBaseline='alphabetic';const b=ty+n*1.05;c.fillText(t,x,b);const w=c.measureText(t).width;p.words.push({t,x,b,n,w});if(href)p.links.push({href,x,y:ty,w,h:n*1.4})})};
// Read through fetch where possible, so the browser never locks the page picture
const load=async id=>{const i=new Image();let u;try{const r=await fetch('_blob/'+id);if(!r.ok)throw 0;u=URL.createObjectURL(await r.blob());i.src=u;await i.decode()}catch{i.crossOrigin='anonymous';i.src='_blob/'+id;await i.decode()}finally{if(u)URL.revokeObjectURL(u)}return i};
const photo=(id,x,py,w,h,r=10)=>ops.push(async()=>{
  c.save();c.beginPath();c.roundRect(x,py,w,h,r);c.clip();c.fillStyle='#eef3e2';c.fillRect(x,py,w,h);
  try{const i=await load(id),k=Math.max(w/i.naturalWidth,h/i.naturalHeight),sw=w/k,sh=h/k;c.imageSmoothingQuality='high';c.drawImage(i,(i.naturalWidth-sw)/2,(i.naturalHeight-sh)/2,sw,sh,x,py,w,h);i.src=''}catch{c.fillStyle=SOFT;c.font=B(12);c.fillText('Photo not available',x+10,py+h/2)}
  c.restore()});
const HI={book:'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 8h6M9 12h6',car:'M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v2.500M17 16v2.500',dig:'M14 4l6 6M17 7l-7 7M12 11l-6 2-2 7 7-2 2-6',pin:'M12 21c-5-6-7-8.500-7-12a7 7 0 0 1 14 0c0 3.500-2 6-7 12zM12 6.500a2.500 2.500 0 1 0 .01 0',map:'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',cal:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'};
const heading=(t,keep=60,icon='book')=>{if(y>TOP+4)y+=16;need(34+keep);const oy=y;ops.push(()=>{c.fillStyle=GREEN;c.beginPath();c.arc(L+14,oy+14,14,0,7);c.fill();c.save();c.translate(L+5.500,oy+5.500);c.scale(.71,.71);c.strokeStyle='#fff';c.lineWidth=2.200;c.lineCap=c.lineJoin='round';c.stroke(new Path2D(HI[icon]));c.restore()});text(t,L+37,y,Z(23),INK);y+=37};
const para=(t,f=B(14.5),color=INK,lh=21)=>{const a=wrap(t,f,CW);a.forEach((l,i)=>{need(i===a.length-2&&i?lh*2:lh);if(l)text(l,L,y,f,color);y+=lh})};
const ref=(a,href)=>a?{t:a,f:M(13),c:SOFT,lh:19,href}:null;
// A tinted card with words on the left and photos beside and below. Falls back to plain text if it is longer than a page.
function card(e,tint='#fff7ea'){
  const pics=e.photos||[],side=pics.length?144:0,tw=CW-28-side,lines=[];
  const add=(t,f,color,lh,href)=>wrap(t,f,tw).forEach(t=>lines.push({t,f,c:color,lh,href}));
  add(e.h,Z(18),INK,24);if(e.meta)add(e.meta,B(13.5),SOFT,19);for(const i of e.items||[])add(i,M(14),INK,20);if(e.note)add(e.note,B(14),INK,20);if(e.again)add('Place to revisit',M(13),GREEN,19);const r=ref(e.ref,e.href);if(r)add(r.t,r.f,r.c,r.lh,r.href);
  const th=lines.reduce((a,l)=>a+l.lh,0),more=pics.slice(1),pw=(CW-28-30)/4,rows=Math.ceil(more.length/4),top=Math.max(th,side?90:0),h=top+22+rows*(84+10);
  if(h>BOTTOM-TOP){for(const l of lines)for(const t of wrap(l.t,l.f,CW)){need(l.lh);text(t,L,y,l.f,l.c,ops,l.href);y+=l.lh}y+=8;grid(pics.map(id=>({id})));return}
  need(h);box(L,y,CW,h,12,tint);let ty=y+10;for(const l of lines){text(l.t,L+14,ty,l.f,l.c,ops,l.href);ty+=l.lh}
  if(side)photo(pics[0],R-10-130,y+11,130,88);
  more.forEach((id,i)=>photo(id,L+14+(i%4)*(pw+10),y+11+top+10+Math.floor(i/4)*94,pw,84,8));y+=h+9;
}
function grid(l){
  const n=l.length===1?1:l.length===2||l.length===4?2:3,g=14,w=n===1?Math.min(CW,400):(CW-g*(n-1))/n,h=w*.72;
  for(let i=0;i<l.length;i+=n){const row=l.slice(i,i+n).map(p=>({...p,cap:[...wrap(p.cap||'',B(13),w).map(t=>({t,f:B(13),c:INK})),...(p.ref?[{t:p.ref,f:M(12.5),c:SOFT,href:p.href}]:[])]}));
    // A very long caption carries on underneath as ordinary text
    const cut=row.map(p=>p.cap.length>12?p.cap.splice(11,p.cap.length-11-(p.ref?1:0)):[]),most=Math.max(...row.map(p=>p.cap.length));need(h+6+most*18);
    row.forEach((p,k)=>{const x=L+k*(w+g);photo(p.id,x,y,w,h);p.cap.forEach((q,j)=>text(q.t,x,y+h+5+j*18,q.f,q.c,ops,q.href))});y+=h+6+most*18+12;
    cut.forEach(a=>{for(const q of a){need(19);text(q.t,L,y,q.f,q.c);y+=19}});
  }
}
function plot(l,route){
  const h=230,ph=h;need(h);const oy=y,xs=[...l.map(q=>q.x),...route.flat().map(q=>q[0])],ys=[...l.map(q=>q.y),...route.flat().map(q=>q[1])],x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=Math.min((CW-170)/Math.max(x1-x0,10),(ph-100)/Math.max(y1-y0,10));
  box(L,y,CW,h,12,'#eef3e2');const at=q=>[L+CW/2+(q.x-(x0+x1)/2)*k,oy+ph/2-6-(q.y-(y0+y1)/2)*k],used=[];
  if(route.length)ops.push(()=>{c.strokeStyle='#c2410c';c.lineWidth=2.6;c.lineJoin=c.lineCap='round';c.beginPath();for(const s of route)s.forEach((q,i)=>c[i?'lineTo':'moveTo'](...at({x:q[0],y:q[1]})));c.stroke()});
  for(const q of l){const [x,yy]=at(q);used.push([x-9,yy-9,18,18])}
  l.forEach(q=>{const [x,yy]=at(q),r=q.g>0?Math.min(15,6+Math.cbrt(q.g)*4):5;
    ops.push(()=>{if(q.g>0){c.save();c.translate(x,yy);c.scale(r/10,r/10);c.fillStyle='#f5b921';c.fill(new Path2D('M-9 1C-10-5-5-9 0-8 4-11 10-6 9-1 12 5 6 9 1 8-4 11-9 7-9 1Z'));c.fillStyle='#c98508';c.fill(new Path2D('M-9 1C-9 7-4 11 1 8 6 9 12 5 9-1 7 4 3 5-1 4-4 6-8 4-9 1Z'));c.restore()}else{c.strokeStyle=SOFT;c.lineWidth=2;c.beginPath();c.arc(x,yy,r,0,7);c.stroke()}});
    const f=M(12),w=width(q.label,f),spot=[[x-w/2,yy+r+2],[x-w/2,yy-r-18],[x+r+5,yy-8],[x-r-5-w,yy-8]].find(([a,b])=>a>L+4&&a+w<R-4&&b>oy+4&&b+16<oy+ph-4&&!used.some(u=>a<u[0]+u[2]&&a+w>u[0]&&b<u[1]+u[3]&&b+16>u[1]));
    if(spot){used.push([...spot,w,16]);text(q.label,...spot,f,INK)}});
  const raw=100/k,e=10**Math.floor(Math.log10(raw)),bar=[5,2,1].map(v=>v*e).find(v=>v<=raw)||e;
  ops.push(()=>{c.strokeStyle=INK;c.lineWidth=1.8;c.stroke(new Path2D(`M${L+16} ${oy+h-14}h${bar*k}m0-5v10M${L+16} ${oy+h-19}v10M${R-22} ${oy+36}V${oy+14}m-6 8l6-9 6 9`))});
  text(bar>=1000?bar/1000+' km':bar+' m',L+16,oy+h-36,B(12),INK);text('N',R-26,oy+38,B(12),INK);y+=h+10;
}
// ---- Front page ----
newPage();
{ let size=44,t=wrap(m.title,Z(size),440);if(t.length>1){size=34;t=wrap(m.title,Z(size),450)}if(t.length>3){t.length=3;t[2]=t[2].slice(0,-1)+'…'}
  const sub=wrap(m.sub,B(15),450).slice(0,3),lh=size*1.06,base=318,extra=Math.max(0,(t.length-1)*lh-10)+(sub.length-1)*20,sh=base+extra;
  const art=await(async()=>{const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m.scene);await i.decode();return i})().catch(()=>null);
  ops.push(()=>{const g=c.createLinearGradient(0,0,0,sh*.8);g.addColorStop(0,'#ffd9a8');g.addColorStop(1,'#fff0d6');c.fillStyle=g;c.fillRect(0,0,W,sh);if(art)c.drawImage(art,0,sh-266,W,280)});
  box(0,sh-22,W,H-sh+22,22,'#fff');
  text('Prospector\'s Toolkit',L,24,M(14),INK);let ty=46;for(const l of t){text(l,L,ty,Z(size),INK);ty+=lh}ty+=10;for(const l of sub){text(l,L,ty,B(15),INK);ty+=20}
  y=sh;const cols=m.stats.length,cw=CW/cols;m.stats.forEach((s,i)=>{const w=Math.max(width(s[0],Z(27)),width(s[1],B(14))),x=cols===1?L:L+(CW-w)*i/(cols-1);text(s[0],x,y,Z(27),INK);text(s[1],x,y+31,B(14),SOFT)});y+=cols?64:10;
}
if(m.hero){photo(m.hero,L,y,CW,200);y+=212}
if(m.people)para('With '+m.people,M(14.5));
for(const w of m.walked)para('Walked '+w,M(14.5));
if(m.notes){heading(m.about,40);para(m.notes)}
if(m.bases.length){heading(m.bases.length>1?'Parking and camp':m.bases[0].h,90,'car');for(const b of m.bases)card(b,'#eef3e2')}
if(m.holes.length){heading('Hole by hole',110,'dig');m.holes.forEach(h=>card(h))}
if(m.finds.length){heading(m.holes.length?'Other finds and spots':'Finds and spots',110,'pin');m.finds.forEach(h=>card(h))}
if(m.spots.length>1||m.route.length){heading(m.route.length?'Your route':'Where they were',235,'map');plot(m.spots,m.route)}
if(m.days.length){heading('Trip diary',120,'cal');for(const d of m.days){need(130);if(m.days.length>1||m.dayTitles){text(d.h,L,y,Z(18),GREEN);y+=26}
  for(const s of d.says){const f=B(14.5);need(21);if(s.time){text(s.time,L,y,M(14.5),INK)}const ind=s.time?52:0;for(const l of wrap(s.text,f,CW-ind)){need(21);text(l,L+ind,y,f,INK);y+=21}y+=6}
  if(d.shots.length){y+=4;grid(d.shots)}}}
// ---- Paint, then pack ----
const icon=await(async()=>{const i=new Image();i.src='icons/prospector-192.png';await i.decode();return i})().catch(()=>null),out=[];
for(const [n,list] of pages.entries()){
  tick(n+1,pages.length);await new Promise(r=>setTimeout(r));const p={words:[],links:[]};
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.setTransform(S,0,0,S,0,0);
  for(const f of list)await f(p);
  c.fillStyle=GREEN;c.fillRect(0,H-38,W,38);if(icon){c.save();c.beginPath();c.roundRect(L,H-31,24,24,6);c.clip();c.drawImage(icon,L,H-31,24,24);c.restore()}
  const last=[];text('Prospector\'s Toolkit',L+(icon?33:0),H-27.5,B(13),'#fff',last);const no=`Page ${n+1} of ${pages.length}`;text(no,R-width(no,B(13)),H-27.5,B(13),'#fff',last);for(const f of last)f(p);
  p.jpg=await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(Error('page')),'image/jpeg',.88));
  // Hidden words under the picture, so the PDF can be searched and copied from
  p.words.forEach(q=>{c.font=`${q.n}px Helvetica,Arial,sans-serif`;q.z=q.w/Math.max(1,c.measureText(q.t).width)*100});out.push(p);
}
const px=[cv.width,cv.height];cv.width=cv.height=0;
return{pages:out.map(p=>p.jpg),pdf:await pack(out,px,m.title)};
};
async function pack(pages,[pw,ph],title){
  const A=[595.28,841.89],k=A[0]/600,parts=[],at=[];let len=0;
  const put=d=>{const u=typeof d==='string'?Uint8Array.from(d,x=>x.charCodeAt(0)&255):d;parts.push(u);len+=u.length};
  const obj=(n,...d)=>{at[n]=len;put(n+' 0 obj\n');d.forEach(put);put('\nendobj\n')};
  const esc=s=>s.replace(/[\\()]/g,'\\$&'),plain=s=>s.replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/[^\x20-\x7e\xa0-\xff]/g,'?'),f=v=>v.toFixed(2);
  put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>5+i*3+' 0 R').join(' ')}]>>`);obj(3,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
  obj(4,`<</Title<FEFF${[...Array(title.length)].map((_,i)=>title.charCodeAt(i).toString(16).padStart(4,'0')).join('')}>/Creator(Prospector's Toolkit)>>`);
  for(const [i,p] of pages.entries()){
    const n=5+i*3,j=new Uint8Array(await p.jpg.arrayBuffer());
    const s=`q ${A[0]} 0 0 ${A[1]} 0 0 cm /I Do Q BT 3 Tr ${p.words.map(q=>`/F ${f(q.n*k)} Tf ${f(q.z)} Tz 1 0 0 1 ${f(q.x*k)} ${f(A[1]-q.b*k)} Tm (${esc(plain(q.t))}) Tj`).join('\n')} ET`;
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${A[0]} ${A[1]}]/Contents ${n+1} 0 R/Resources<</Font<</F 3 0 R>>/XObject<</I ${n+2} 0 R>>>>/Annots[${p.links.map(q=>`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${f(q.x*k)} ${f(A[1]-(q.y+q.h)*k)} ${f((q.x+q.w)*k)} ${f(A[1]-q.y*k)}]/A<</S/URI/URI(${esc(q.href)})>>>>`).join('')}]>>`);
    obj(n+1,`<</Length ${s.length}>>stream\n`,s,'\nendstream');obj(n+2,`<</Type/XObject/Subtype/Image/Width ${pw}/Height ${ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`,j,'\nendstream');
  }
  const x=len;put(`xref\n0 ${at.length}\n0000000000 65535 f \n`+at.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer<</Size ${at.length}/Root 1 0 R/Info 4 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}

{
// ---------- andmed ja olek ----------
const BUILTIN={tabasalu:{name:'Tabasalu',segs:DATA.segs,plan:DATA.plan}};
const KEY='radar-v2',OLDKEY='tabasalu-lumi-web-v1',FREE='vaba';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const clone=o=>JSON.parse(JSON.stringify(o));
function newBuiltin(id){return{name:BUILTIN[id].name,builtin:id,plan:clone(BUILTIN[id].plan),done:{},obs:[]}}
let st=null;
// andmed hoitakse telefonis failis (localStorage'i 5 MB piirang ajas tööpäeviku täis olles salvestamise katki)
const NS=window.Native&&window.Native.saveState?window.Native:null;
try{const t=NS&&NS.loadState('main');if(t){st=JSON.parse(t);const h=NS.loadState('hist');st.hist=h?JSON.parse(h):[]}}catch(e){st=null}
if(!st)try{st=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
if(!st){st={plans:{tabasalu:newBuiltin('tabasalu')},cur:'tabasalu',trk:[],auto:true,sess:null,hist:[]};
 try{const o=JSON.parse(localStorage.getItem(OLDKEY)||'null');if(o&&o.plan){Object.assign(st.plans.tabasalu,{plan:o.plan,done:o.done||{},obs:o.obs||[]});st.trk=o.trk||[];st.auto=o.auto!==false;st.sess=o.sess||null;st.hist=o.hist||[]}}catch(e){}}
for(const id in BUILTIN)if(!st.plans[id])st.plans[id]=newBuiltin(id);
if(!st.hist)st.hist=[];if(!st.trk)st.trk=[];if(!st.seeded)st.seeded=[];
// uued tänavad olemasolevale Tabasalu rajale (lisatakse üks kord, kasutaja enda muudatused jäävad alles)
if(!st.seeded.includes('tab-add-1212')){const p=st.plans.tabasalu;if(p&&p.builtin==='tabasalu'){const has=(o,s)=>p.plan.some(q=>q.o===o||String(q.s)===s);
 if(!p.plan.some(q=>String(q.s)==='44'))p.plan.push({o:has(46,'44')?Math.max(...p.plan.map(q=>q.o))+1:46,s:44,k:2,t:'Tammede allee: loodeots edasi-tagasi, siis itta 34-ni.'});
 for(let i=1;i<=6;i++)if(!has(1000+i,'r'+i))p.plan.push({o:1000+i,s:'r'+i,k:2,t:''})}
 st.seeded.push('tab-add-1212')}
for(const tid in (window.TEMPLATES||{})){if(st.seeded.includes(tid)||st.plans[tid])continue;const T=TEMPLATES[tid],p={name:T.name,sid:tid,segs:{},plan:[],done:{},obs:[]};
 T.items.forEach((it,i)=>{const sid='t'+(i+1);p.segs[sid]={n:it[0],l:0,g:[],pend:{q:it[1],tw:it[2],kind:it[4]}};p.plan.push({o:i+1,s:sid,k:it[3],t:it[5]||''})});st.plans[tid]=p;st.seeded.push(tid)}
for(const tid in (window.TEMPLATES||{}))for(const k in st.plans){const q=st.plans[k];if(k!==tid&&!q.builtin&&q.name===TEMPLATES[tid].name&&!Object.values(q.segs||{}).some(x=>x.g&&x.g.length)&&!Object.keys(q.done||{}).length){delete st.plans[k];if(st.cur===k)st.cur=tid}}
if(st.cur!==FREE&&!st.plans[st.cur])st.cur='tabasalu';
let saveT=null;const save=()=>{clearTimeout(saveT);saveT=setTimeout(saveNow,150)};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNow()});window.addEventListener('pagehide',()=>saveNow());
let histSig=null,saveWarned=false;
function saveNow(){let ok=true;
 if(NS){const hs=st.hist.length+':'+st.hist.map(s=>s.start+(s.sent?'s':'')).join(',');
  try{ok=NS.saveState('main',JSON.stringify(st,(k,v)=>k==='hist'?undefined:v));if(ok&&hs!==histSig){ok=NS.saveState('hist',JSON.stringify(st.hist));if(ok)histSig=hs}}catch(e){ok=false}}
 else try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){ok=false}
 if(!ok&&!saveWarned){saveWarned=true;setTimeout(()=>ask('Salvestamine ei õnnestunud','Muudatusi ei saanud telefoni salvestada. Telefoni mälu võib olla täis – saada vanad töökorrad arvutisse ja kustuta need tööpäevikust.',null),100)}
 if(ok)saveWarned=false;return ok}
const PL=()=>st.cur===FREE?null:st.plans[st.cur];
const SG=()=>{const p=PL();if(!p)return{};if(p.builtin)return p.extra&&Object.keys(p.extra).length?Object.assign({},BUILTIN[p.builtin].segs,p.extra):BUILTIN[p.builtin].segs;return p.segs||(p.segs={})};
const plan=()=>PL()?PL().plan:[];
const cnt=p=>PL().done[p.o]||0,stat=p=>cnt(p)>=p.k?'done':cnt(p)>0?'part':'todo',nextP=()=>{const P=plan(),pl=PL();if(!P.length)return;let i=P.findIndex(q=>q.o===pl.cur);if(i<0)i=0;for(let k=0;k<P.length;k++){const q=P[(i+k)%P.length];if(stat(q)!=='done')return q}};
// järgmine järjekorras: liigub edasi ka siis, kui eelmine jäi tegemata (see jääb punaseks ja tuleb hiljem uuesti ette)
function advance(from){const P=plan(),i=P.indexOf(from);for(let k=1;k<=P.length;k++){const q=P[(i+k)%P.length];if(q!==from&&stat(q)!=='done'){PL().cur=q.o;return q}}if(from)PL().cur=from.o}
let sel=null,editing=false,undo=null;
// ---------- geomeetria ----------
const LAT0=59.43,LON0=24.53,KX=Math.cos(LAT0*Math.PI/180)*111320,KY=111320;
const m=(la,lo)=>[(lo-LON0)*KX,(la-LAT0)*KY];
const lenOf=g=>{let d=0;for(let i=1;i<g.length;i++){const a=m(...g[i-1]),b=m(...g[i]);d+=Math.hypot(a[0]-b[0],a[1]-b[1])}return Math.round(d)};
const areaOf=g=>{const P=g.map(q=>m(q[0],q[1]));let s=0;for(let i=0;i<P.length;i++){const[a,b]=[P[i],P[(i+1)%P.length]];s+=a[0]*b[1]-b[0]*a[1]}return Math.round(Math.abs(s)/2)};
const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c};
const cenOf=g=>[g.reduce((a,q)=>a+q[0],0)/g.length,g.reduce((a,q)=>a+q[1],0)/g.length];
const sizeTxt=sg=>sg.a?`${sg.l} m²`:`${sg.l} m`;
let samp={};
// läbimise edenemine jääb meelde 4 tundi (ka kui vahepeal mujale sõidad, rada muutub või rakendus suletakse)
const HIT_KEEP=4*3600e3;const hitKey=id=>st.cur+'|'+id;
// iga punkti kohta loetakse, mitu korda sellest on eraldi üle sõidetud – nii loetakse ka pooleks tehtud ja vahepeal katkestatud tänava läbimised
function hLoad(sp,h,now){if(h&&h.n===sp.pts.length&&now-h.t<HIT_KEEP){sp.t=h.t;sp.cr=h.cr||0;sp.c={};if(h.c)for(const[k,n,lt,d]of h.c)sp.c[k]=[n,lt,d||0];else if(h.k)for(const k of h.k)sp.c[k]=[1,h.t]}}
function hSave(sp){return {n:sp.pts.length,t:sp.t,cr:sp.cr||0,c:Object.keys(sp.c).map(k=>[+k,sp.c[k][0],sp.c[k][1],sp.c[k][2]||0])}}
function hClr(sp){sp.c={};sp.cr=0}
// uus ülesõit loetakse, kui punktist oli vahepeal eemal või sõidad sealt nüüd vastassuunas (tupiku lõpus ümberpööramine)
function hHit(sp,x,y,now,dx,dy){if(sp.t&&now-sp.t>HIT_KEEP)hClr(sp);const rad=sp.area?6:18,mv=Math.hypot(dx||0,dy||0);let ch=false;
 sp.pts.forEach((q,k)=>{if(Math.hypot(q[0]-x,q[1]-y)<rad){let dir=0;if(!sp.area&&mv>=3){const a=sp.pts[Math.min(k+1,sp.pts.length-1)],b=sp.pts[Math.max(k-1,0)],tx=a[0]-b[0],ty=a[1]-b[1],tl=Math.hypot(tx,ty);if(tl>0){const c=(dx*tx+dy*ty)/(mv*tl);if(Math.abs(c)>0.5)dir=c>0?1:-1}}
  const e=sp.c[k];if(!e){sp.c[k]=[1,now,dir];ch=true}else{if(now-e[1]>8000||(dir&&e[2]&&dir!==e[2])){e[0]++;ch=true}e[1]=now;if(dir)e[2]=dir}sp.t=now}});return ch}
function hCov(sp,n){let c=0;for(const k in sp.c)if(sp.c[k][0]>=n)c++;return sp.pts.length?c/sp.pts.length:0}
function hPass(sp,max){let j=0;for(let n=1;n<=max;n++){if(hCov(sp,n)>=0.8)j=n;else break}return j}
function buildSamp(){buildSamp0();if(!st.hits)st.hits={};const now=Date.now();
 for(const id in samp)hLoad(samp[id],st.hits[hitKey(id)],now)}
function saveHits(id){const sp=samp[id];if(!st.hits)st.hits={};if(sp&&Object.keys(sp.c).length)st.hits[hitKey(id)]=hSave(sp);else delete st.hits[hitKey(id)]}
function buildSamp0(){samp=sampOf(SG());oSamp={}}
let oSamp={};
function sampOf(S){const samp={};for(const id in S){if(!S[id].g.length)continue;const g=S[id].g.map(p=>m(p[0],p[1])),out=[];
 if(S[id].a){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of g){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
  const sp=Math.max(4,Math.sqrt(areaOf(S[id].g)/1500));for(let x=x0+sp/2;x<x1;x+=sp)for(let y=y0+sp/2;y<y1;y+=sp)if(inPoly(g,x,y))out.push([x,y]);if(!out.length)out.push(m(...cenOf(S[id].g)));samp[id]={pts:out,c:{},cr:0,area:1};continue}for(let i=0;i<g.length-1;i++){const[a,b]=[g[i],g[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/10));for(let k=0;k<n;k++)out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}if(g.length)out.push(g[g.length-1]);samp[id]={pts:out,c:{},cr:0}}return samp}
const sgOf=p=>p.builtin?Object.assign({},BUILTIN[p.builtin].segs,p.extra||{}):(p.segs||{});
function simplify(pts,tol){if(pts.length<3)return pts;const P=pts.map(p=>m(p[0],p[1]));const keep=new Array(pts.length).fill(false);keep[0]=keep[pts.length-1]=true;const stack=[[0,pts.length-1]];
 while(stack.length){const[a,b]=stack.pop();let mx=0,mi=-1;const[ax,ay]=P[a],[bx,by]=P[b],L=Math.hypot(bx-ax,by-ay)||1;
  for(let i=a+1;i<b;i++){const d=Math.abs((bx-ax)*(ay-P[i][1])-(ax-P[i][0])*(by-ay))/L;if(d>mx){mx=d;mi=i}}
  if(mx>tol){keep[mi]=true;stack.push([a,mi],[mi,b])}}
 return pts.filter((_,i)=>keep[i])}
// ---------- kaart ----------
const map=L.map('map',{zoomControl:false,attributionControl:true}).setView([59.428,24.535],15);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
const COL={todo:'#d1352b',part:'#f08c00',done:'#1f9d55',oth:'#0e9aa7',xtra:'#7b3fe4'};
for(const el of document.querySelectorAll('#map .ctl,#map .gps,#map .draw,#map .cutbar,#map .hint')){L.DomEvent.disableClickPropagation(el);L.DomEvent.disableScrollPropagation(el)}
const segLayer=L.layerGroup().addTo(map),numLayer=L.layerGroup().addTo(map),obLayer=L.layerGroup().addTo(map),drawLayer=L.layerGroup().addTo(map);
const trkLine=L.polyline(st.trk,{color:'#2563eb',weight:4,opacity:.7}).addTo(map);
function fitPlan(){const S=SG(),all=[].concat(...Object.values(S).map(s=>s.g));if(!all.length&&PL()&&PL().sid==='harkujarve'){map.setView([59.405,24.62],14);return}if(all.length)map.fitBounds(L.latLngBounds(all),{padding:[10,10]});else if(me)map.setView(me,16)}
function segStat(s){const ps=plan().filter(p=>String(p.s)===String(s));if(!ps.length)return'todo';if(ps.every(p=>stat(p)==='done'))return PL().by&&ps.every(p=>PL().by[p.o])?'oth':'done';if(ps.some(p=>stat(p)!=='todo'))return'part';return'todo'}
let selOff=null;
function drawMap(){segLayer.clearLayers();numLayer.clearLayers();if(!PL())return;const S=SG(),cur=sel||nextP(),inPlan=new Set(plan().map(q=>String(q.s)));
 // mitte lükatavad lõigud/alad: hallid, katkendjoonega
 for(const id in S){if(!S[id].g.length||inPlan.has(String(id))||S[id].hide)continue;const on=selOff===id,clk=()=>{if(drawing||cutP||mergeP)return;sel=null;selOff=id;render()};
  if(S[id].a)L.polygon(S[id].g,{color:on?'#2563eb':'#8a94a6',weight:on?4:2,dashArray:'6 6',fillColor:'#8a94a6',fillOpacity:.15}).addTo(segLayer).on('click',clk);
  else{L.polyline(S[id].g,{color:'#000',weight:14,opacity:0}).addTo(segLayer).on('click',clk);L.polyline(S[id].g,{color:on?'#2563eb':'#8a94a6',weight:on?7:5,opacity:.85,dashArray:'8 8',interactive:false}).addTo(segLayer)}}
 for(const id in S){if(!S[id].g.length||!inPlan.has(String(id)))continue;const on=cur&&String(cur.s)===id;
  if(S[id].a){L.polygon(S[id].g,{color:on?'#2563eb':COL[segStat(id)],weight:on?5:2,fillColor:COL[segStat(id)],fillOpacity:on?.45:.3}).addTo(segLayer).on('click',()=>{if(drawing||cutP||mergeP)return;const ps=plan().filter(p=>String(p.s)===id);sel=ps.find(p=>stat(p)!=='done')||ps[0]||null;render()});continue}
  if(on)L.polyline(S[id].g,{color:'#2563eb',weight:16,opacity:.35,interactive:false}).addTo(segLayer);
  L.polyline(S[id].g,{color:COL[segStat(id)],weight:on?8:6,opacity:.95}).addTo(segLayer).on('click',()=>{if(drawing||cutP||mergeP)return;const ps=plan().filter(p=>String(p.s)===id);sel=ps.find(p=>stat(p)!=='done')||ps[0]||null;render()});}
 // suunanool: suur nool tänava alguses ja keskel, nähtav kogu aeg
 const ARW='<svg viewBox="0 0 44 44" width="44" height="44"><path d="M4 17h22V7l15 15-15 15V27H4z" fill="#2563eb" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>';
 const cosA=Math.cos(59.4*Math.PI/180),ang=(a,b)=>Math.atan2(-(b[0]-a[0]),(b[1]-a[1])*cosA)*180/Math.PI,dm=(a,b)=>Math.hypot((b[0]-a[0])*111320,(b[1]-a[1])*111320*cosA);
 const putA=(pt,deg)=>L.marker(pt,{icon:L.divIcon({className:'dira',html:`<div style="transform:rotate(${deg.toFixed(0)}deg)">${ARW}</div>`,iconSize:[44,44]}),interactive:false,zIndexOffset:800}).addTo(numLayer);
 plan().forEach(p=>{if(!p.dir)return;const s=S[p.s];if(!s||s.a||!s.g||s.g.length<2)return;const g=p.dir===1?s.g:s.g.slice().reverse(),a=g[0];
  let b=g[1];for(const q of g.slice(1)){b=q;if(dm(a,q)>12)break}putA(a,ang(a,b));
  let tot=0;for(let i=1;i<g.length;i++)tot+=dm(g[i-1],g[i]);if(tot<120)return;let acc=0;for(let i=1;i<g.length;i++){const d=dm(g[i-1],g[i]);if(acc+d>=tot/2){const t=(tot/2-acc)/d,pt=[g[i-1][0]+(g[i][0]-g[i-1][0])*t,g[i-1][1]+(g[i][1]-g[i-1][1])*t];putA(pt,ang(g[i-1],g[i]));break}acc+=d}});
 const z=map.getZoom();plan().forEach((p,i)=>{if(z<16&&p!==cur)return;const s=S[p.s];if(!s||!s.g.length)return;const g=s.g,c=s.a?cenOf(g):g[Math.floor(g.length/2)];
  L.marker(c,{icon:L.divIcon({className:'num',html:String(i+1)}),interactive:false}).addTo(numLayer)})}
map.on('zoomend',drawMap);
const TY={kivi:['Kivi','K'],kaev:['Kaev / luuk','L'],aare:['Äärekivi','Ä'],auto:['Pargitud auto','A'],oks:['Madal oks / juhe','O'],postid:['Post / piire','P'],auk:['Auk / kraav','X'],muu:['Muu','!']};
const obsArr=()=>PL()?PL().obs:(st.freeObs||(st.freeObs=[]));
function drawObs(){obLayer.clearLayers();for(const o of obsArr()){const c=o.tmp?'#7c5cff':'#f08c00',t=TY[o.t]?TY[o.t][1]:'!';
 L.marker([o.la,o.lo],{icon:L.divIcon({className:'ob',html:`<svg viewBox="0 0 30 30" width="30" height="30"><path d="M15 2 L28 26 L2 26Z" fill="${c}" stroke="#fff" stroke-width="2"/><text x="15" y="23" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="Barlow">${t}</text></svg>`})}).addTo(obLayer).on('click',()=>openOb({...o}))}}
// ---------- raja valik ----------
function planSelect(){const s=$('psel');const ids=Object.keys(st.plans);
 s.innerHTML=ids.map(id=>`<option value="${esc(id)}">${esc(st.plans[id].name)}</option>`).join('')+`<option value="${FREE}">Vaba sõit (ainult jälgimine)</option><option value="__new">＋ Uus rada…</option>`;s.value=st.cur}
$('psel').onchange=e=>{const v=e.target.value;if(v==='__new'){e.target.value=st.cur;openNew();return}switchPlan(v)};
function switchPlan(id){if(drawing)stopDraw();stopCut();setTimeout(showEund);st.cur=id;sel=null;undo=null;editing=false;buildSamp();save();render();fitPlan();autoFind()}
function autoFind(){const p=PL();if(!p||p.autoTried)return;const n=p.plan.filter(q=>{const s=SG()[q.s];return s&&s.pend&&(s.pend.kind==='tee'||s.pend.kind==='osa')}).length;if(!n)return;p.autoTried=1;save();setTimeout(findAll,400)}
let newFrom=null;
function openNew(from){newFrom=from||null;$('ndt').textContent=from?'Salvesta sõit rajaks':'Uus rada';$('nname').value='';$('ndlg').classList.add('on');setTimeout(()=>$('nname').focus(),50)}
$('ncan').onclick=()=>$('ndlg').classList.remove('on');
$('nok').onclick=()=>{const name=$('nname').value.trim()||'Uus rada';const id='p'+Date.now();const p={name,segs:{},plan:[],done:{},obs:[]};
 if(newFrom){const g=simplify(newFrom.map(q=>[q[0],q[1]]),4);if(g.length>1){p.segs.s1={n:name,l:lenOf(g),g};p.plan.push({o:1,s:'s1',k:1,t:'Salvestatud sõidust.'})}}
 st.plans[id]=p;$('ndlg').classList.remove('on');planSelect();switchPlan(id);if(!newFrom)startDraw()};
$('pmenu').onclick=()=>{const p=PL();$('pdt').textContent=p?p.name:'Vaba sõit';
 const b=[];if(p){const np=p.plan.filter(q=>{const s=SG()[q.s];return s&&s.pend&&(s.pend.kind==='tee'||s.pend.kind==='osa')}).length;if(np)b.push(['findall',`🔎 Leia kõik tänavad kaardilt (${np})`]);b.push(['near','🎯 Lähim tegemata lõik']);b.push(['find','Otsi tänav nime järgi']);b.push(['draw','Lisa lõike kaardil']);b.push(['area','Lisa parkla / ala']);b.push(['ren','Nimeta rada ümber']);if(p.builtin)b.push(['orig','Taasta algne järjekord ja lõigud']);else b.push(['del','Kustuta see rada'])}
 b.push(['bak','💾 Varunda kõik andmed']);b.push(['imp','Ava raja või varukoopia fail']);b.push(['new','＋ Uus rada']);
 $('pdb').innerHTML=p?`<p style="color:var(--mut);margin:0">${plan().length} lõiku · ${(plan().reduce((a,q)=>a+(SG()[q.s]&&!SG()[q.s].a?SG()[q.s].l:0),0)/1000).toFixed(1)} km</p>`:'<p style="color:var(--mut);margin:0">Kaart jälgib ainult sinu teekonda. Töö ja tööpäevik töötavad samamoodi.</p>';
 $('pbtns').innerHTML=b.map(([a,t])=>`<button class="b${a==='del'?'':''}" data-a="${a}" ${a==='del'?'style="color:var(--todo);border-color:var(--todo)"':''}>${t}</button>`).join('');$('pdlg').classList.add('on')};
$('pcan').onclick=()=>$('pdlg').classList.remove('on');
$('pbtns').onclick=e=>{const a=e.target.dataset.a;if(!a)return;$('pdlg').classList.remove('on');const p=PL();
 if(a==='draw')startDraw();
 if(a==='area')startDraw(true);
 if(a==='find')openFind();
 if(a==='findall')findAll();
 if(a==='near')nearestTodo();
 if(a==='share')sharePlan();
 if(a==='imp')$('impf').click();
 if(a==='bak'){saveNow();const d=new Date(),tag=d.toISOString().slice(0,10),txt=JSON.stringify({radarBackup:1,t:Date.now(),st}),nm=`RADAR_varukoopia_${tag}.json`;
  if(NAT)NAT.share(JSON.stringify([{name:nm,content:txt}]),'RADAR varukoopia '+tag);else{const a2=document.createElement('a');a2.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a2.download=nm;a2.click()}}
 if(a==='new')openNew();
 if(a==='ren'){$('ndt').textContent='Nimeta rada ümber';$('nname').value=p.name;$('ndlg').classList.add('on');$('nok').onclick=()=>{p.name=$('nname').value.trim()||p.name;$('ndlg').classList.remove('on');restoreNok();save();planSelect();render()}}
 if(a==='orig')ask('Taasta algne rada?','Järjekord, kordade arv ja kustutatud lõigud lähevad tagasi algseks. Tehtud märked jäävad alles.',()=>{p.plan=clone(BUILTIN[p.builtin].plan);delete p.extra;buildSamp();save();render()});
 if(a==='del')ask('Kustuta rada?',`Rada „${p.name}“ kustutatakse koos tema lõikude ja takistustega. Tööpäevik jääb alles.`,()=>{(st.delPk||(st.delPk=[])).push(pkey(st.plans[st.cur],st.cur));delete st.plans[st.cur];planSelect();switchPlan('tabasalu')})};
const nokDefault=$('nok').onclick;function restoreNok(){$('nok').onclick=nokDefault;$('nok').textContent='Loo'}
function renameSeg(p){const pl=PL(),sg=SG()[p.s];if(!sg)return;$('ndt').textContent=sg.a?'Muuda ala nime':'Muuda lõigu nime';$('nname').value=sg.n;$('nok').textContent='Salvesta';$('ndlg').classList.add('on');setTimeout(()=>$('nname').select(),50);
 $('nok').onclick=()=>{const n=$('nname').value.trim();if(n&&n!==sg.n){if(pl.builtin&&!(pl.extra&&pl.extra[p.s]))(pl.extra||(pl.extra={}))[p.s]=Object.assign({},sg,{n});else sg.n=n}$('ndlg').classList.remove('on');restoreNok();save();render()}}
$('ncan').addEventListener('click',restoreNok);
// ---------- lõikude joonistamine ----------
let drawing=false,dpts=[],dgeo=[],follow2=true,dreq=0,dArea=false,dTarget=null;
let dExt=null;
function startDraw(area,target,ext){setTimeout(drvBar);if(!PL())return;dArea=!!area;dTarget=target||null;dExt=ext||null;if(ext){sel=null;focus({s:ext})}if(target){const sg=SG()[target];sel=null;if(me)map.setView(me,17)}$('dfol').style.display=dArea?'none':'';$('dok').textContent=dArea?'Salvesta ala':'Salvesta lõik';drawing=true;dpts=[];dgeo=[];$('map').classList.add('drawing');updDraw();window.scrollTo({top:0,behavior:'smooth'})}
function stopDraw(){setTimeout(drvBar);dMk.clearLayers();dTarget=null;dExt=null;drawing=false;dpts=[];dgeo=[];drawLayer.clearLayers();$('map').classList.remove('drawing')}
const dMk=L.layerGroup().addTo(map);let dDrag=false;
function drawMarkers(){dMk.clearLayers();dpts.forEach((p,i)=>{const fixed=dExt&&i===0;const mk=L.marker(p,{draggable:!fixed,icon:L.divIcon({className:'dpt',html:'<i></i>',iconSize:[34,34]}),zIndexOffset:1200}).addTo(dMk);
  mk.on('dragstart',()=>{dDrag=true});mk.on('drag',e=>{const ll=e.target.getLatLng();dpts[i]=[+ll.lat.toFixed(6),+ll.lng.toFixed(6),dpts[i][2]];dgeo=[];updDraw()});
  mk.on('dragend',()=>{setTimeout(()=>{dDrag=false},50);route();updDraw()})})}
function updDraw(){drawLayer.clearLayers();if(!dDrag)drawMarkers();
 const g=dgeo.length?dgeo:dpts;if(dArea){if(g.length>2)L.polygon(g,{color:'#7c3aed',weight:3,fillOpacity:.3}).addTo(drawLayer);else if(g.length>1)L.polyline(g,{color:'#7c3aed',weight:3}).addTo(drawLayer);
  $('dinfo').textContent=dpts.length<3?`Puuduta parkla/ala nurki (${dpts.length}/3+).`:`Ala ${areaOf(g)} m². Lisa nurki või salvesta.`;return}
 if(g.length>1)L.polyline(g,{color:'#7c3aed',weight:7,opacity:.9}).addTo(drawLayer);
 if(dExt){const eg=SG()[dExt];if(eg&&eg.g.length>1)L.polyline(eg.g,{color:'#7c3aed',weight:5,opacity:.4,dashArray:'8 8',interactive:false}).addTo(drawLayer)}
 $('dinfo').textContent=dExt&&dpts.length<2?'Puuduta kohta, kuhu lõik pikeneb – algab lähimast otsast.':!dpts.length?'Puuduta kaardil lõigu algust.':dpts.length===1?'Nüüd puuduta lõigu lõppu (või järgmist käänu).':`Lõik ${lenOf(g)} m. Lisa punkte või salvesta.`;
 $('dfol').classList.toggle('on',follow2);$('dfol').textContent=follow2?'Järgi teid: sees':'Järgi teid: väljas'}
async function route(){const my=++dreq;if(dArea||dpts.length<2){dgeo=[];updDraw();return}
 // iga lõik punktide vahel kas järgib teed või on sirge – vastavalt sellele, kas "Järgi teid" oli punkti lisamisel sees
 const fol=k=>dpts[k][2]!==0;
 if(!dpts.some((p,k)=>k>0&&fol(k))){dgeo=dpts.map(p=>[p[0],p[1]]);updDraw();return}
 $('dinfo').textContent='Otsin teed…';let out=[],fail=false,offRoad=false;
 for(let i=1;i<dpts.length;){let j=i;const f=fol(i);while(j+1<dpts.length&&fol(j+1)===f)j++;const pts=dpts.slice(i-1,j+1);let g=pts.map(p=>[p[0],p[1]]);
  if(f){try{const c=pts.map(p=>`${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(';');const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${c}?overview=full&geometries=geojson`).then(r=>r.json());if(r.code!=='Ok')throw 0;
   // kui puudutatud koht on kaardil olevast teest kaugel (tee puudub kaardil), tõmmatakse joon otse
   if((r.waypoints||[]).some(w=>w.distance>25))offRoad=true;else g=r.routes[0].geometry.coordinates.map(q=>[+q[1].toFixed(6),+q[0].toFixed(6)])}catch(e){fail=true}}
  if(my!==dreq)return;for(const q of g){const l=out[out.length-1];if(!l||l[0]!==q[0]||l[1]!==q[1])out.push(q)}i=j+1}
 dgeo=out;updDraw();if(fail)$('dinfo').textContent='Teed ei leitud (internet?), kasutan sirget joont.';else if(offRoad)$('dinfo').textContent='Seal pole kaardil teed – joon tõmmatakse otse punktide vahel.'}
map.on('click',e=>{if(dDrag)return;if(mergeP){mergeAt(e.latlng);return}if(cutP){cutAt(e.latlng);return}if(addMode){setAdd(false);openOb({la:e.latlng.lat,lo:e.latlng.lng,t:'muu',n:'',tmp:false});return}
 if(!drawing)return;if(dExt&&!dpts.length){const eg=SG()[dExt].g,a=eg[0],b=eg[eg.length-1],c=[e.latlng.lat,e.latlng.lng],d2=q=>(q[0]-c[0])**2+((q[1]-c[1])*.5)**2;dpts.push((d2(a)<d2(b)?a:b).slice())}dpts.push([+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6),follow2?1:0]);updDraw();route()});
$('dund').onclick=()=>{dpts.pop();if(dExt&&dpts.length===1)dpts.pop();route();updDraw()};
$('dfol').onclick=()=>{follow2=!follow2;updDraw();toast(follow2?'Järgmised punktid järgivad teed':'Järgmised punktid: sirge joon, teed ei järgita')};
$('dcan').onclick=()=>stopDraw();
let spass=1,squeue=[];
$('dok').onclick=()=>{const g=dgeo.length?dgeo:dpts.map(p=>[p[0],p[1]]);if(g.length<(dArea?3:2)){$('dinfo').textContent=dArea?'Lisa vähemalt kolm nurka.':'Lisa vähemalt kaks punkti.';return}
 if(dExt){editSnap('pikendamine');const p=PL(),old=SG()[dExt],eg=old.g,E=g[0],atEnd=eg[eg.length-1][0]===dpts[0][0]&&eg[eg.length-1][1]===dpts[0][1];
  const ng=atEnd?eg.concat(g.slice(1)):g.slice().reverse().slice(0,-1).concat(eg);const nw=Object.assign({},old,{g:ng,l:lenOf(ng)});
  if(p.builtin)(p.extra||(p.extra={}))[dExt]=nw;else p.segs[dExt]=nw;const id=dExt;stopDraw();buildSamp();save();sel=plan().find(q=>String(q.s)===String(id))||null;render();return}
 if(dTarget){const sg=SG()[dTarget];if(sg){const gg=g.slice();Object.assign(sg,dArea?{g:gg,l:areaOf(gg),a:1}:{g:gg,l:lenOf(gg)});delete sg.pend}const nm=sg?sg.n:'';stopDraw();buildSamp();save();render();return}
 $('sname').value=dArea?'Parkla':'';spass=1;for(const b of $('spass').children)b.classList.toggle('on',b.dataset.k==='1');$('sdlg').classList.add('on')};
$('spass').onclick=e=>{const b=e.target.closest('button');if(!b)return;spass=+b.dataset.k;for(const x of $('spass').children)x.classList.toggle('on',x===b)};
$('scan').onclick=()=>{$('sdlg').classList.remove('on');squeue=[];if(!drawing){dgeo=[];drawLayer.clearLayers()}};
$('sok').onclick=()=>{const p=PL(),S=SG(),g=(dgeo.length?dgeo:dpts.map(p=>[p[0],p[1]])).slice();
 const isA=dArea&&drawing,id='c'+Date.now(),name=$('sname').value.trim()||(isA?'Parkla':`Lõik ${plan().length+1}`);
 const tgt=p.builtin?(p.extra||(p.extra={})):S;tgt[id]=isA?{n:name,l:areaOf(g),g,a:1}:{n:name,l:lenOf(g),g};
 const o=Math.max(0,...plan().map(q=>q.o))+1;p.plan.push({o,s:id,k:spass,t:''});
 while(squeue.length){const g2=squeue.shift(),id2='c'+Date.now()+'_'+squeue.length;tgt[id2]={n:name,l:lenOf(g2),g:g2};p.plan.push({o:Math.max(0,...plan().map(q=>q.o))+1,s:id2,k:spass,t:''})}
 $('sdlg').classList.remove('on');dpts=[];dgeo=[];buildSamp();save();render();updDraw();if(!drawing)drawLayer.clearLayers();$('dinfo').textContent=`Salvestatud: ${name}. Puuduta järgmise lõigu algust või vajuta „Lõpeta“.`};
// ---------- kaart + nimekiri ----------
const segsAll=SG;
let modOpen=false,lastCardP=null;
function card(){if(sel)selOff=null;const el=$('now');const S=segsAll();
 if(selOff){const sg=SG()[selOff];if(!sg||plan().some(q=>String(q.s)===String(selOff)))selOff=null;else{const id=selOff;
  el.innerHTML=`<div class="ord">Mitte lükatav</div><h2>${esc(sg.n)}</h2><p>${sg.a?'Seda ala':'Seda lõiku'} ei pea lükkama ja seda ei loeta tehtuks. Kaardil on see hall.</p><div class="row"><button class="b p" id="offon">Tee lükatavaks</button><button class="b" id="offx">Sulge</button><button class="b" id="offdel" style="grid-column:1/-1">🗑 Kustuta kaardilt</button></div>`;
  $('offx').onclick=()=>{selOff=null;render()};
  $('offon').onclick=()=>{editSnap('lükatavaks');const p=PL(),st2=segStore(p);let s2=st2[id];const k=(s2&&s2.k0)||1,t=(s2&&s2.t0)||'';if(s2){delete s2.off;delete s2.k0;delete s2.t0}
   const q={o:Math.max(0,...plan().map(x=>x.o))+1,s:isNaN(id)?id:(typeof plan()[0]?.s==='number'?+id:id),k,t};plan().push(q);selOff=null;sel=q;buildSamp();save();render();toast('Lisatud järjekorra lõppu')};
  $('offdel').onclick=()=>ask('Kustuta kaardilt?',`„${sg.n}“ kustutatakse kaardilt täielikult.`,()=>{editSnap('kustutamine');const p=PL(),st2=segStore(p);
   if(p.builtin&&BUILTIN[p.builtin].segs[id])st2[id]=Object.assign({},sg,{hide:1});else delete st2[id];selOff=null;buildSamp();save();render()});return}}
 const p=sel||nextP();if(p!==lastCardP){modOpen=false;lastCardP=p}$('now').classList.remove('drive');
 if(!p){el.innerHTML=plan().length?'<h2>Kõik tehtud</h2><p>Kõik lõigud on vajaliku arvu kordi läbitud.</p>':'<h2>Lõike pole</h2><p>Lisa lõike ⋯ menüüst.</p>';return}
 const sg=S[p.s];if(!sg){el.innerHTML='';return}
 if(sg.pend){const K=sg.pend.kind,i=plan().indexOf(p),c=cnt(p);
  el.innerHTML=`<div class="ord">${sel&&sel!==nextP()?'Valitud':'Järgmine'} · ${i+1}/${plan().length} · 📍 asukoht märkimata</div><h2>${esc(sg.n)}</h2>${p.t?`<p>${esc(p.t)}</p>`:''}
  <p>${K==='ala'?'Joonista parkla/plats kaardile (puuduta nurki).':K==='joon'?'Joonista sissesõit kaardile (puuduta algust ja lõppu).':'Otsi tänav kaardilt (vajab internetti).'}</p>
  <div class="dots">${Array.from({length:p.k},(_,j)=>`<i class="${j<c?'f':''}"></i>`).join('')}<span style="margin-left:6px">${c}/${p.k} läbimist</span></div>
  <div class="row">${K==='tee'||K==='osa'?'<button class="b p" id="pfind">🔎 Leia kaardilt</button>':''}<button class="b${K==='tee'||K==='osa'?'':' p'}" id="pdraw">✏ Joonista ${K==='ala'?'ala':'kaardile'}</button><button class="b g" id="fin">Tehtud</button><button class="b" id="plus">+1 läbimine</button><button class="b" id="nx">Järgmine ▶</button></div><p id="pmsg" style="margin:8px 0 0"></p>`;
  $('plus').onclick=()=>mark(p,cnt(p)+1);$('fin').onclick=()=>mark(p,p.k);$('nx').onclick=()=>{const c0=sel||nextP();sel=null;advance(c0);save();render()};
  $('pfind')&&($('pfind').onclick=async()=>{$('pmsg').textContent='Otsin…';const r=await findPending(p);$('pmsg').textContent=r});
  $('pdraw').onclick=()=>startDraw(K==='ala',p.s);return}
 const i=plan().indexOf(p),c=cnt(p),ok=c>=p.k,sp=samp[p.s],cv=sp?Math.round(hCov(sp,(sp.cr||0)+1)*100):0,drv=false;el.classList.toggle('drive',drv);
 el.innerHTML=`<div class="ord">${sel&&sel!==nextP()?'Valitud':'Järgmine'} · ${i+1}/${plan().length} · ${sizeTxt(sg)}</div><h2>${esc(sg.n)}</h2>${p.t?`<p>${esc(p.t)}</p>`:''}
 <div class="dots${ok?' ok':''}">${Array.from({length:p.k},(_,j)=>`<i class="${j<c?'f':''}"></i>`).join('')}<span style="margin-left:6px">${rndOf(PL(),p.o)>1?rndOf(PL(),p.o)+'. ring: ':''}${c}/${p.k} läbimist</span></div>
 ${ok?'':`<div class="cov" title="Praeguse läbimise kaetus"><i style="width:${cv}%"></i></div>${sg.a?`<p style="margin:-6px 0 10px">Alast kaetud ${cv}% (80% = läbimine)</p>`:''}`}
 ${drv?`<div class="drv" id="drv">${navTxt(p,sg)}</div>`:''}
 <div class="row${drv?' big':''}"><button class="b g" id="fin">Tehtud</button><button class="b p" id="plus">+1 läbimine</button><button class="b" id="nx">Järgmine ▶</button>${drv?'<button class="b" id="obx" style="border-color:var(--warn,#f08c00)">⚠ Takistus</button>':'<button class="b" id="zm">Näita kaardil</button>'}${ok?`<button class="b" id="rnd" style="grid-column:1/-1">🔁 Lükka uuesti (${(PL().rnd&&PL().rnd[p.o]||1)+1}. ring)</button>`:''}${c>0?`<button class="b" id="unm" style="grid-column:1/-1">↺ Võta läbimine tagasi (${c}/${p.k}${PL().xtra&&PL().xtra[p.o]?' +'+PL().xtra[p.o]:''})</button>`:''}<button class="b" id="mod" style="grid-column:1/-1">${modOpen?'✕ Sulge muutmine':'✏ Muuda'}</button></div>
 ${modOpen?`<div class="row">${sg.a?'':'<button class="b" id="cut">✂ Lõika / lühenda</button><button class="b" id="ext">➕ Pikenda</button><button class="b" id="mrg">🔗 Liida teisega</button>'}<button class="b" id="ren">✏ Muuda nime</button><button class="b" id="km">− läbimine (${p.k}×)</button><button class="b" id="kp">+ läbimine (${p.k}×)</button><button class="b" id="off" style="grid-column:1/-1">🚫 Mitte lükatav</button></div>`:''}`;
 $('plus').onclick=()=>mark(p,cnt(p)+1);$('fin').onclick=()=>mark(p,p.k);$('rnd')&&($('rnd').onclick=()=>newRound(p));$('unm')&&($('unm').onclick=()=>{sel=p;const P=PL();if(P.xtra&&P.xtra[p.o]){editSnap('märge');if(!--P.xtra[p.o])delete P.xtra[p.o];(P.xt||(P.xt={}))[p.o]=Date.now();save();render()}else mark(p,cnt(p)-1)});
 $('nx').onclick=()=>{const c0=sel||nextP();sel=null;advance(c0);save();focus(nextP());render()};
 $('mod').onclick=()=>{modOpen=!modOpen;render()};$('obx')&&($('obx').onclick=()=>{if(me)openOb({la:me[0],lo:me[1],t:'muu',n:'',tmp:true});else{setAdd(true);toast('Puuduta kaardil takistuse kohta')}});
 $('km')&&($('km').onclick=()=>{if(p.k>1){p.k--;save();render()}});$('kp')&&($('kp').onclick=()=>{if(p.k<8){p.k++;save();render()}});$('off')&&($('off').onclick=()=>offItem(p));$('zm')&&($('zm').onclick=()=>focus(p));$('cut')&&($('cut').onclick=()=>startCut(p));$('ext')&&($('ext').onclick=()=>startDraw(false,null,p.s));$('mrg')&&($('mrg').onclick=()=>startMerge(p));$('ren')&&($('ren').onclick=()=>renameSeg(p));}
function offItem(it){const sg=segsAll()[it.s];ask('Märgi mitte lükatavaks?',`„${sg?sg.n:'Lõik'}“ jääb kaardile halliga, aga seda ei pea lükkama. Hiljem saad selle kaardil puudutades uuesti lükatavaks teha.`,()=>{editSnap('mitte lükatavaks');const P=plan(),i=P.indexOf(it);if(i<0)return;if(PL().cur===it.o)advance(it);P.splice(i,1);const p=PL();delete p.done[it.o];if(!P.some(q=>String(q.s)===String(it.s))){const st2=segStore(p);const base=st2[it.s]||(p.builtin&&BUILTIN[p.builtin].segs[it.s]);if(base)st2[it.s]=Object.assign({},base,{off:1,k0:it.k,t0:it.t||''})}sel=null;modOpen=false;buildSamp();save();render()})}
// sõidurežiim: kaugus ja suund järgmise lõigu alguseni
let heading=null,prevMe=null,navT=0;
function navTxt(p,sg){if(!me)return'<span class="dk">GPS otsib…</span>';if(!sg.g||!sg.g.length)return'';
 const ends=sg.a?[cenOf(sg.g)]:p.dir===-1?[sg.g[sg.g.length-1]]:p.dir===1?[sg.g[0]]:[sg.g[0],sg.g[sg.g.length-1]];
 const dist=q=>{const a=m(me[0],me[1]),b=m(q[0],q[1]);return Math.hypot(a[0]-b[0],a[1]-b[1])};let t=ends[0];for(const q of ends)if(dist(q)<dist(t))t=q;
 const samp_=samp[p.s];let on=false;if(samp_){const[a,b]=m(me[0],me[1]);on=samp_.pts.some(q=>Math.hypot(q[0]-a,q[1]-b)<25)}
 if(on)return'<span class="dk">✅ Oled sellel lõigul</span>';
 const d=dist(t),[ax,ay]=m(me[0],me[1]),[bx,by]=m(t[0],t[1]);let brg=Math.atan2(bx-ax,by-ay)*180/Math.PI;const rel=heading===null?brg:brg-heading;
 return`<span class="dk"><span class="da" style="transform:rotate(${rel.toFixed(0)}deg)">⬆</span>${d<1000?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km'}</span><small>${heading===null?'suund põhja suhtes':'sõidusuuna suhtes'}</small>`}
function logEv(p,how,t){if(st.sess){const sg=segsAll()[p.s],r=rndOf(PL(),p.o);st.sess.ev.push([t||Date.now(),p.o,sg?sg.n:'?',PL().done[p.o]||0,how+(r>1?' ('+r+'. ring)':''),PL().name,sg?sg.g[Math.floor(sg.g.length/2)]:null])}}
// ergutuslaused: ainult Andruse telefonis, Harkujärve rajal, kui lõik saab täiesti tehtud
function cheer(){}
function addX(p,how,t){const P=PL();editSnap('märge');(P.xtra||(P.xtra={}))[p.o]=(P.xtra[p.o]||0)+1;(P.xt||(P.xt={}))[p.o]=Date.now();if(st.sess){const sg=segsAll()[p.s];st.sess.ev.push([t||Date.now(),p.o,sg?sg.n:'?',(P.done[p.o]||0)+'+'+P.xtra[p.o],how+' (lisaläbimine)',P.name,sg?sg.g[Math.floor(sg.g.length/2)]:null])}save();render();toast('Lisaläbimine: '+((segsAll()[p.s]||{}).n||'')+' (+'+P.xtra[p.o]+')')}
function rndOf(P,o){return (P.rnd&&P.rnd[o])||1}
function newRound(p,quiet){const P=PL();editSnap('uus ring');const was=P.done[p.o]||0;(P.rnd||(P.rnd={}))[p.o]=rndOf(P,p.o)+1;(P.rt||(P.rt={}))[p.o]=Date.now();P.done[p.o]=0;noteDec(P,{[p.o]:was});if(P.xtra&&P.xtra[p.o]){delete P.xtra[p.o];(P.xt||(P.xt={}))[p.o]=Date.now()}if(samp[p.s]){hClr(samp[p.s]);saveHits(p.s)}if(!quiet){P.cur=p.o;sel=p}save();render();toast(((segsAll()[p.s]||{}).n||'')+': '+P.rnd[p.o]+'. ring')}
function noteDec(P,before){for(const q of P.plan){const n=P.done[q.o]||0;if(n<(before[q.o]||0)){if(P.xtra&&P.xtra[q.o]){delete P.xtra[q.o];(P.xt||(P.xt={}))[q.o]=Date.now()}(P.dz||(P.dz={}))[q.s]=[n,Date.now()];if(!n&&P.by)delete P.by[q.o]}}}
function mark(p,v){const was=PL().done[p.o]||0;editSnap('märge');PL().done[p.o]=Math.max(0,Math.min(v,p.k));if(PL().done[p.o]<was)noteDec(PL(),{[p.o]:was});else if(PL().by)delete PL().by[p.o];if(PL().done[p.o]>was)logEv(p,'käsitsi');if(samp[p.s]){hClr(samp[p.s]);saveHits(p.s)}
 if(PL().done[p.o]>=p.k){if(was<p.k)cheer(p);const cur=nextP();sel=null;if(!cur||cur===p||PL().cur===p.o)advance(p);const nx=nextP();if(nx&&st.sess)toast('Järgmine: '+((segsAll()[nx.s]||{}).n||''))}save();render()}
function list(){const ol=$('list');ol.classList.toggle('editing',editing);const S=segsAll();
 ol.innerHTML=plan().map((p,i)=>{const sg=S[p.s]||{n:'?',l:0};return`<li class="${stat(p)}${PL().by&&PL().by[p.o]&&stat(p)==='done'?' oth':''}${(sel||nextP())===p?' sel':''}" data-i="${i}"><span class="n">${i+1}</span><span class="sw"></span>
 <span class="nm">${esc(sg.n)}<small>${sg.pend?'📍 asukoht märkimata':(sg.a?'▦ ':'')+sizeTxt(sg)}${p.t?' · '+esc(p.t):''}</small></span><span class="c">${rndOf(PL(),p.o)>1?`<small class="rn">${rndOf(PL(),p.o)}. ring</small>`:''}${cnt(p)}/${p.k}×${PL().by&&PL().by[p.o]&&cnt(p)?`<small class="by">${esc(PL().by[p.o])}</small>`:''}</span>${stat(p)==='done'?'<button class="rb" data-a="rnd" title="Lükka uuesti">🔁</button>':''}
 <span class="ed"><button data-a="mv">Tõsta…</button><button data-a="up">▲</button><button data-a="dn">▼</button><button data-a="km">−</button><span>${p.k}×</span><button data-a="kp">+</button><button data-a="rm" aria-label="Mitte lükatav">🚫</button></span></li>`}).join('');
 $('emptymsg').style.display=plan().length?'none':''}
function obsList(){const O=obsArr();$('obl').innerHTML=O.length?O.map(o=>`<li class="${o.tmp?'tmp':''}" data-ob="${o.id}"><span class="ic">${TY[o.t]?TY[o.t][1]:'!'}</span><span class="nm">${esc(TY[o.t]?TY[o.t][0]:'Takistus')}${o.tmp?' (ajutine)':''}<small>${esc(o.n||'')}</small></span></li>`).join(''):'<li><span class="nm" style="color:var(--mut)">Takistusi pole veel märgitud.</span></li>'}
// sõidurežiim: töö ajal kaardi peal suur riba – tänava nimi, kaugus/suund ja suured nupud
const dbar=document.createElement('div');dbar.className='dbar';dbar.style.display='none';$('map').appendChild(dbar);L.DomEvent.disableClickPropagation(dbar);L.DomEvent.disableScrollPropagation(dbar);
function drvBar(){const on=!!st.sess&&!!PL()&&!drawing&&!cutP&&!mergeP;const was=document.body.classList.contains('driving');document.body.classList.toggle('driving',on);if(was!==on)setTimeout(()=>{try{map.invalidateSize()}catch(e){}},50);
 if(!on){dbar.style.display='none';return}dbar.style.display='';const p=sel||nextP();
 if(!p){dbar.innerHTML='<div class="dt"><b>✅ Kõik tehtud</b></div>';return}
 const sg=segsAll()[p.s];if(!sg){dbar.innerHTML='';return}const c=cnt(p),sp=samp[p.s],cv=sp&&sp.pts.length?Math.round(hCov(sp,(sp.cr||0)+1)*100):0;
 dbar.innerHTML=`<div class="dt"><b>${esc(sg.n)}</b><span>${c}/${p.k}×</span></div><div class="drv" id="drv">${sg.pend?'<span class="dk">📍 asukoht märkimata</span>':navTxt(p,sg)}</div>${sg.pend||c>=p.k?'':`<div class="cov"><i style="width:${cv}%"></i></div>`}
 <div class="dbtn"><button id="dfin" class="g">Tehtud</button><button id="dplus">+1</button><button id="dnx">Järgmine</button><button id="dob">⚠</button>${eSnap&&eSnap.id===st.cur?'<button id="dun">↶</button>':''}</div>`;
 $('dfin').onclick=()=>mark(p,p.k);$('dplus').onclick=()=>mark(p,cnt(p)+1);$('dnx').onclick=()=>{const c0=sel||nextP();sel=null;advance(c0);save();render()};
 $('dob').onclick=()=>{if(me)openOb({la:me[0],lo:me[1],t:'muu',n:'',tmp:true});else{setAdd(true);toast('Puuduta kaardil takistuse kohta')}};$('dun')&&($('dun').onclick=()=>eund.onclick())}
function render(){document.body.classList.toggle('free',!PL());document.body.classList.toggle('empty',!!PL()&&!plan().length);
 drawMap();drawObs();if(PL()){card();list()}obsList();work();hist();drvBar();
 if(!PL()){$('prog').textContent='Vaba sõit';$('mt').style.width='0';return}
 const S=segsAll(),L_=p=>S[p.s]&&!S[p.s].a?S[p.s].l:0;
 const tot=plan().reduce((a,p)=>a+L_(p)*p.k,0),dn=plan().reduce((a,p)=>a+L_(p)*Math.min(cnt(p),p.k),0),nd=plan().filter(p=>stat(p)==='done').length;
 $('prog').textContent=`${nd}/${plan().length} lõiku · ${(dn/1000).toFixed(1)}/${(tot/1000).toFixed(1)} km`;$('mt').style.width=(tot?dn/tot*100:0)+'%'}
function focus(p){const sg=p&&segsAll()[p.s];if(sg&&sg.g.length)map.fitBounds(L.latLngBounds(sg.g),{padding:[40,40],maxZoom:17})}
$('list').addEventListener('click',e=>{const li=e.target.closest('li');if(!li)return;const i=+li.dataset.i,a=e.target.dataset.a,P=plan();
 if(a==='rnd'){e.stopPropagation();newRound(P[i],true);return}
 if(a==='mv'){openMove(i);return}
 if(a==='rm'){offItem(P[i]);return}
 if(a==='up'&&i>0)[P[i-1],P[i]]=[P[i],P[i-1]];else if(a==='dn'&&i<P.length-1)[P[i+1],P[i]]=[P[i],P[i+1]];
 else if(a==='km'&&P[i].k>1)P[i].k--;else if(a==='kp'&&P[i].k<8)P[i].k++;
 else if(!a){sel=P[i];focus(sel);render();window.scrollTo({top:0,behavior:'smooth'});return}else return;save();render()});
$('edit').onclick=e=>{editing=!editing;e.target.textContent=editing?'Valmis':'Muuda järjekorda';$('orig').style.display='none';list()};
let mvI=null;
function openMove(i){mvI=i;const sg=segsAll()[plan()[i].s];$('mt2').textContent=`Tõsta: ${i+1}. ${sg?sg.n:''}`;$('mnum').value='';$('mdlg').classList.add('on')}
function moveTo(to){const P=plan();to=Math.max(0,Math.min(P.length-1,to));const[it]=P.splice(mvI,1);P.splice(to,0,it);save();$('mdlg').classList.remove('on');render();document.querySelector(`#list li[data-i="${to}"]`)?.scrollIntoView({block:'center'})}
$('m1').onclick=()=>moveTo(0);$('ml').onclick=()=>moveTo(plan().length-1);
$('mn').onclick=()=>{const n=nextP();if(!n||plan()[mvI]===n){moveTo(mvI);return}let to=plan().indexOf(n);if(to>mvI)to--;moveTo(to)};
$('mcan').onclick=()=>$('mdlg').classList.remove('on');$('mok').onclick=()=>{const v=parseInt($('mnum').value,10);if(v)moveTo(v-1)};
let yes=null;function ask(t,mm,f){$('dt').textContent=t;$('dm').textContent=mm;yes=f;$('dy').style.display=f?'':'none';$('dlg').classList.add('on')}
$('dn').onclick=()=>$('dlg').classList.remove('on');$('dy').onclick=()=>{$('dlg').classList.remove('on');yes&&yes()};
function newSnow(){const p=PL();p.done={};delete p.by;p.rs=Date.now();delete p.cur;st.trk=[];st.hits={};trkLine.setLatLngs([]);for(const k in samp)hClr(samp[k]);p.obs=p.obs.filter(o=>!o.tmp);delete p.dz;delete p.xtra;delete p.xt;delete p.rnd;delete p.rt;undo=null;sel=null;eSnap=null;showEund();save();render()}
$('reset').onclick=()=>ask('Uus lumesadu?','Selle raja lõigud märgitakse tegemata ja sõidujälg kustutatakse. Järjekord ja püsivad takistused jäävad alles.',newSnow);
$('trc').onclick=()=>ask('Kustuta sõidujälg?','Sinine joon kaardilt kustutatakse. Läbimised ja tööpäevik jäävad alles.',()=>{st.trk=[];trkLine.setLatLngs([]);save()});
$('auto').checked=st.auto!==false;$('auto').onchange=e=>{st.auto=e.target.checked;save()};
// ---------- takistused ----------
let addMode=false,edit=null;
function setAdd(v){addMode=v;$('map').classList.toggle('adding',v);$('bo').classList.toggle('warn',v)}
// alguse nool: puudutatud kohale lähim tänav, nool selle lähemasse otsa (sama otsa uuesti valides nool kaob)
function setArrow(la,lo){const S=SG(),[x,y]=m(la,lo);let best=[1e9,null];
 for(const q of plan()){const sg=S[q.s];if(!sg||sg.a||!sg.g||sg.g.length<2)continue;const G=sg.g.map(z=>m(z[0],z[1]));
  for(let i=0;i<G.length-1;i++){const[a,b]=[G[i],G[i+1]],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;let t=L2?((x-a[0])*dx+(y-a[1])*dy)/L2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);if(d<best[0])best=[d,q]}}
 if(!best[1]||best[0]>40){ask('Tänavat ei leitud','Puuduta tänava peal, selle otsa lähedal, kust tuleb alustada.',null);return}
 const q=best[1],g=S[q.s].g,d=z=>{const[a,b]=m(z[0],z[1]);return Math.hypot(a-x,b-y)},dir=d(g[0])<=d(g[g.length-1])?1:-1;
 if(q.dir===dir){delete q.dir;toast('Nool eemaldatud: '+S[q.s].n)}else{q.dir=dir;toast('➤ Nool lisatud: '+S[q.s].n)}save();render()}
function openOb(o){edit=o;$('ot').textContent=o.id?'Muuda takistust':'Uus takistus';
 $('och').innerHTML=Object.entries(TY).map(([k,v])=>`<button data-t="${k}" class="${o.t===k?'on':''}">${v[0]}</button>`).join('')+(o.id?'':'<button data-t="nool" style="border-color:#2563eb;color:#2563eb">➤ Alguse nool</button>');
 $('onote').value=o.n||'';setTmp(!!o.tmp);$('odel').style.display=o.id?'':'none';$('odlg').classList.add('on')}
$('bo').onclick=()=>setAdd(!addMode);$('oa2').onclick=()=>{setAdd(true);window.scrollTo({top:0,behavior:'smooth'})};
$('oa3').onclick=()=>{if(!me){ask('Asukoht puudub','Lülita enne GPS sisse (📍 nupp kaardil).',null);return}openOb({la:me[0],lo:me[1],t:'muu',n:'',tmp:false})};
function setTmp(v){$('otmp').checked=v;for(const x of $('otc').children)x.classList.toggle('on',(x.dataset.v==='1')===v)}
$('otc').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTmp(b.dataset.v==='1')});
$('och').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;edit.t=b.dataset.t;if(edit.t==='auto')setTmp(true);for(const x of $('och').children)x.classList.toggle('on',x===b)});
$('ocan').onclick=()=>$('odlg').classList.remove('on');
$('osave').onclick=()=>{if(edit.t==='nool'){$('odlg').classList.remove('on');setArrow(edit.la,edit.lo);return}
const O=obsArr();edit.n=$('onote').value.trim();edit.tmp=$('otmp').checked;if(edit.id){const i=O.findIndex(o=>o.id===edit.id);if(i>=0)O[i]=edit}else{edit.id='o'+Date.now();O.push(edit)}if(st.sess){const L2=st.sess.obs||(st.sess.obs=[]),k=L2.findIndex(o=>o.id===edit.id),c=Object.assign({},edit);if(k>=0)L2[k]=c;else L2.push(c)}save();$('odlg').classList.remove('on');render()};
$('odel').onclick=()=>{const O=obsArr();const i=O.findIndex(o=>o.id===edit.id);if(i>=0)O.splice(i,1);save();$('odlg').classList.remove('on');render()};
$('obl').addEventListener('click',e=>{const li=e.target.closest('[data-ob]');if(!li)return;const o=obsArr().find(o=>o.id===li.dataset.ob);if(o){map.setView([o.la,o.lo],18);window.scrollTo({top:0,behavior:'smooth'})}});
// ---------- GPS ----------
let watch=null,me=null,meMk=null,acc=null,follow=true,wake=null,lastT=null;
async function keepAwake(){try{if('wakeLock'in navigator&&document.visibilityState==='visible')wake=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(watch!==null&&document.visibilityState==='visible')keepAwake()});
const NAT=window.Native||null;let poll=null;
function pump(){if(!NAT)return;let arr=[];try{arr=JSON.parse(NAT.take())}catch(e){}arr.forEach((p,i)=>onPos({coords:{latitude:p[0],longitude:p[1],accuracy:p[2]},timestamp:p[3]},i===arr.length-1))}
window.nativeGps=s=>{if(s==='on'){watch='native';setTimeout(updPin);$('gps').textContent='GPS: otsin…';if(!poll)poll=setInterval(pump,1000);try{NAT.keepScreen(true)}catch(e){}}
 else if(s==='off'){pump();clearInterval(poll);poll=null;watch=null;setTimeout(updPin);$('gps').textContent='GPS: väljas';try{NAT.keepScreen(false)}catch(e){}}
 else if(s==='denied'){$('gps').textContent='Asukoha luba puudub – luba see telefoni seadetes'}};
window.nativeResume=()=>{pump();render()};
function gpsOn(){if(NAT){NAT.start();return}if(!('geolocation'in navigator)){$('gps').textContent='GPS pole saadaval';return}
 $('gps').textContent='GPS: otsin…';keepAwake();
 watch=navigator.geolocation.watchPosition(onPos,err=>{$('gps').textContent=err.code===1?'GPS keelatud – luba asukoht seadetes':'GPS viga: '+err.message},{enableHighAccuracy:true,maximumAge:2000,timeout:20000});updPin()}
function gpsOff(){if(NAT){NAT.stop();return}if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;updPin();$('gps').textContent='GPS: väljas';try{wake&&wake.release()}catch(e){}}
// 📍: näita ennast teistele (lülitab vajadusel GPS-i sisse). Töö käivitamine lülitab GPS-i alati sisse.
function visNow(){return LV.vis!==false&&LV.on&&watch!==null}
function updPin(){$('bg').classList.toggle('on',visNow());$('bg').title=visNow()?'Teised näevad sind – vajuta peitmiseks':'Näita ennast teistele'}
$('bg').onclick=()=>{if(visNow()){LV.vis=false;if(!st.sess)gpsOff();toast('Sinu asukohta teised enam ei näe');}
 else{if(!LV.name){$('blv').click();return}LV.vis=true;LV.on=true;if(watch===null)gpsOn();toast('Teised näevad nüüd sinu asukohta')}save();lvNative();updPin();lvDraw()};
$('bf').onclick=()=>{follow=!follow;$('bf').classList.toggle('on',follow);if(follow&&me)map.panTo(me)};$('bf').classList.toggle('on',follow);
map.on('dragstart',()=>{follow=false;$('bf').classList.remove('on')});
$('ba').onclick=()=>{follow=false;$('bf').classList.remove('on');PL()&&plan().length?fitPlan():(st.trk.length?map.fitBounds(trkLine.getBounds(),{padding:[20,20]}):fitPlan())};
// Takistuse hoiatus: pulseeriv punane kuma ekraani äärtes
const obG=document.createElement('div');obG.className='obglow';obG.innerHTML='<span></span>';document.body.appendChild(obG);let obGT=null;
function allObs(){const r=[];for(const k in st.plans){const q=st.plans[k];if(q)for(const o of (q.obs||[]))if(o&&o.la!=null)r.push(o)}for(const o of (st.freeObs||[]))r.push(o);return r}
function obWarn(la,lo){const[x,y]=m(la,lo);let best=null,bd=1e9;
 for(const o of allObs()){if(o.la==null)continue;const[ox,oy]=m(o.la,o.lo),d=Math.hypot(ox-x,oy-y);if(d>25)continue;
  if(d>8&&heading!=null){let a=Math.atan2(ox-x,oy-y)*180/Math.PI-heading;a=((a+540)%360)-180;if(Math.abs(a)>75)continue}
  if(d<bd){bd=d;best=o}}
 clearTimeout(obGT);
 if(!best){obG.classList.remove('on','near');return}
 obG.classList.add('on');obG.classList.toggle('near',bd<12);
 obG.firstChild.textContent='⚠ '+(TY[best.t]?TY[best.t][0]:'Takistus')+(best.n?' – '+best.n:'')+' · '+Math.round(bd)+' m';
 obGT=setTimeout(()=>obG.classList.remove('on','near'),15000)}
function onPos(pos,live=true){const{latitude:la,longitude:lo,accuracy:a}=pos.coords;me=[la,lo];if(prevMe){const[x1,y1]=m(prevMe[0],prevMe[1]),[x2,y2]=m(la,lo);if(Math.hypot(x2-x1,y2-y1)>8){heading=Math.atan2(x2-x1,y2-y1)*180/Math.PI;prevMe=me}}else prevMe=me;if(live)lvPub();
 if(live&&st.sess&&$('drv')){const n2=Date.now();if(n2-navT>2000){navT=n2;const p=sel||nextP();if(p&&segsAll()[p.s])$('drv').innerHTML=navTxt(p,segsAll()[p.s])}}
 $('gps').textContent=`GPS: täpsus ${Math.round(a)} m`;
 if(!meMk){meMk=L.marker(me,{icon:L.divIcon({className:'me'}),interactive:false,zIndexOffset:1000}).addTo(map);acc=L.circle(me,{radius:a,color:'#2563eb',weight:1,fillOpacity:.08,interactive:false}).addTo(map)}
 else{meMk.setLatLng(me);acc.setLatLng(me).setRadius(a)}
 if(follow&&live&&!drawing)map.panTo(me,{animate:true});
 if(live)try{obWarn(la,lo)}catch(e){}
 if(a>35)return;
 const last=st.trk[st.trk.length-1];const[x,y]=m(la,lo);
 if(!last||Math.hypot(...[0,1].map(i=>m(...last)[i]-[x,y][i]))>4){st.trk.push([+la.toFixed(6),+lo.toFixed(6)]);if(st.sess)st.sess.pts.push([+la.toFixed(6),+lo.toFixed(6),Math.round(pos.timestamp/1000)]);if(st.trk.length>20000)st.trk.splice(0,1000);trkLine.addLatLng(me);save()}
 // üle 30 km/h on lihtsalt läbisõit – tööks ei loeta
 let spd=pos.coords.speed;if((spd==null||isNaN(spd))&&spdP){const dt=(pos.timestamp-spdP[2])/1000;if(dt>0.5)spd=Math.hypot(x-spdP[0],y-spdP[1])/dt}spdP=[x,y,pos.timestamp];
 if(spd!=null&&spd>30/3.6){if(live)$('gps').textContent=`Läbisõit ${Math.round(spd*3.6)} km/h – ei loeta`;return}
 if(st.auto!==false&&PL())detect(x,y,pos.timestamp)}
let spdP=null;
let detP=null;
function detect(x,y,now){let changed=false,credited=null,onIt=null;now=now||Date.now();let dx=0,dy=0;if(detP&&now-detP[2]<15000){dx=x-detP[0];dy=y-detP[1]}if(!detP||Math.hypot(dx,dy)>=3||now-detP[2]>=15000)detP=[x,y,now];else{dx=0;dy=0}try{detectOther(x,y,now,dx,dy)}catch(e){}
 for(const id in samp){const sp=samp[id];let ps=plan().filter(p=>String(p.s)===id&&stat(p)!=='done'),xp=null;if(!ps.length)continue;
  let ch1=hHit(sp,x,y,now,dx,dy);if(ch1)changed=true;const p=ps[0],tg=hPass(sp,p.k);
  if(tg>(sp.cr||0)){editSnap('läbimine');for(let j=(sp.cr||0);j<tg&&(PL().done[p.o]||0)<p.k;j++){PL().done[p.o]=(PL().done[p.o]||0)+1;logEv(p,'GPS',now)}sp.cr=tg;if(PL().by)delete PL().by[p.o];credited=p;ch1=true}
  else if(ch1&&hCov(sp,(sp.cr||0)+1)>=0.25&&Object.keys(sp.c).length>=4)onIt=p;
  if(ch1){saveHits(id);save()}}
 // kui sõidad juba teisel tegemata lõigul, saab see praeguseks
 if(!credited&&onIt&&PL().cur!==onIt.o&&nextP()!==onIt&&!sel){PL().cur=onIt.o;save();render()}
 if(credited){if(stat(credited)==='done'){cheer(credited);if(sel===credited)sel=null;if(PL().cur===credited.o||nextP()===credited)advance(credited);const nx=nextP();if(nx)toast('Järgmine: '+((segsAll()[nx.s]||{}).n||''))}else PL().cur=credited.o;save();render();const sg=segsAll()[credited.s];$('gps').textContent=`+1 läbimine: ${sg?sg.n:''}`}
 else if(changed){const n2=Date.now();if(!lastT||n2-lastT>3000){lastT=n2;card()}}}
// teiste radade lõigud: kui sõidad mõne muu raja tänaval (nt lähed kolleegile appi), loetakse läbimine sellele rajale
function detectOther(x,y,now,dx,dy){const done=[];
 for(const pid in st.plans){if(pid===st.cur)continue;const p=st.plans[pid];if(!p.plan||!p.plan.length)continue;
  let os=oSamp[pid];if(!os){const S=sgOf(p);os=oSamp[pid]={s:sampOf(S),bb:null};let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const id in os.s)for(const q of os.s[id].pts){x0=Math.min(x0,q[0]);y0=Math.min(y0,q[1]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1])}os.bb=[x0-60,y0-60,x1+60,y1+60];
   for(const id in os.s)hLoad(os.s[id],st.hits&&st.hits[pid+'|'+id],now)}
  if(x<os.bb[0]||x>os.bb[2]||y<os.bb[1]||y>os.bb[3])continue;
  for(const id in os.s){const sp=os.s[id],ps=p.plan.filter(q=>String(q.s)===id&&(p.done[q.o]||0)<q.k);if(!ps.length)continue;
   if(!hHit(sp,x,y,now,dx,dy))continue;const q=ps[0],tg=hPass(sp,q.k);
   if(tg>(sp.cr||0)){const sg=sgOf(p)[q.s];for(let j=(sp.cr||0);j<tg&&(p.done[q.o]||0)<q.k;j++){p.done[q.o]=(p.done[q.o]||0)+1;
     if(st.sess)st.sess.ev.push([now,q.o,sg?sg.n:'?',p.done[q.o],'GPS'+(p.rnd&&p.rnd[q.o]>1?' ('+p.rnd[q.o]+'. ring)':''),p.name,sg?sg.g[Math.floor(sg.g.length/2)]:null])}
    sp.cr=tg;if(p.by)delete p.by[q.o];done.push(`${sg?sg.n:'?'} (${p.name})`)}
   if(!st.hits)st.hits={};if(Object.keys(sp.c).length)st.hits[pid+'|'+id]=hSave(sp);else delete st.hits[pid+'|'+id]}}
 if(done.length){save();toast('+1 läbimine: '+done.join(', '));try{lvSnapAll()}catch(e){}}}
// ---------- töö ja tööpäevik ----------
const dur=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60;return`${h}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`};
const fdt=t=>new Date(t).toLocaleString('et-EE',{day:'numeric',month:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'});
const ftm=t=>new Date(t).toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'});
const km=pts=>{let d=0;for(let i=1;i<pts.length;i++){const a=m(pts[i-1][0],pts[i-1][1]),b=m(pts[i][0],pts[i][1]);d+=Math.hypot(a[0]-b[0],a[1]-b[1])}return d/1000};
function work(){const w=$('work');
 if(!st.sess){w.innerHTML=`<div><b>Töö pole alustatud.</b><br><span style="color:var(--mut)">„Alusta tööd“ käivitab aja ja GPS-i ning salvestab sõidujälje ja tehtud lõigud tööpäevikusse.</span></div><button class="b g" id="ws" style="min-height:56px;font-size:19px">Alusta tööd</button>`;$('ws').onclick=startWork;$('tmr').style.display='none';return}
 const s=st.sess;w.innerHTML=`<div><span style="color:var(--mut)">Töö käib alates ${ftm(s.start)}</span><div class="big" id="wt">${dur(Date.now()-s.start)}</div><span style="color:var(--mut)">${km(s.pts).toFixed(1)} km sõidetud · ${s.ev.length} läbimist</span></div><button class="b" id="we" style="min-height:52px;border-color:var(--todo);color:var(--todo)">Lõpeta töö</button>`;
 $('we').onclick=()=>ask('Lõpeta töö?','Aeg peatatakse ja see kord salvestatakse tööpäevikusse. Sealt saad selle arvutisse saata.',endWork);$('tmr').style.display=''}
function startWork(){const last=st.hist[0]&&st.hist[0].end,p=PL();st.sess={start:Date.now(),pts:[],ev:[],plan:p?p.name:'Vaba sõit'};save();if(watch===null)gpsOn();render();
 if(p&&Object.keys(p.done||{}).length&&last&&new Date(last).toDateString()!==new Date().toDateString())setTimeout(()=>ask('Uus lumesadu?',`Eelmine töö oli ${fdt(last)}. Kas märgin kõik lõigud tegemata ja alustad puhtalt? (Tühista = jätka eelmiste märgetega)`,newSnow),300)}
function endWork(){const s=st.sess;if(!s)return;pump();if(watch!==null)gpsOff();s.end=Date.now();{const m={};for(const o of (s.obs||[]))m[o.id]=o;for(const o of obsArr())m[o.id]=Object.assign({},o);s.obs=Object.values(m).map(o=>Object.assign(o,{tn:o.tn||nearSeg(o)}))}st.hist.unshift(s);if(st.hist.length>30)st.hist.length=30;st.sess=null;render();
 if(!saveNow())ask('Mälu täis','Telefoni mälu sai täis. Saada vanemad korrad arvutisse ja kustuta need tööpäevikust.',null)}
setInterval(()=>{if(!st.sess)return;const v=dur(Date.now()-st.sess.start);$('tmr').textContent='⏱ '+v;const e=$('wt');if(e)e.textContent=v},1000);
function hist(){$('hist').innerHTML=st.hist.length?st.hist.map((s,i)=>`<li data-h="${i}"><span class="nm"><b>${fdt(s.start)}–${ftm(s.end)}</b><small>${esc(s.plan||'')}${s.plan?' · ':''}${dur(s.end-s.start)} · ${km(s.pts).toFixed(1)} km · ${s.ev.length} läbimist${s.obs&&s.obs.length?` · ${s.obs.length} takistust`:''}${s.sent?' · saadetud':''}</small></span>
 <span class="bt"><button data-a="send">Saada arvutisse</button><button data-a="show">Näita kaardil</button><button data-a="mk">Tee rajaks</button><button data-a="del">Kustuta</button></span></li>`).join(''):'<li><span class="nm" style="color:var(--mut)">Lõpetatud töökordi veel pole.</span></li>'}
let histLine=null;
$('hist').addEventListener('click',async e=>{const li=e.target.closest('[data-h]');const a=e.target.dataset.a;if(!li||!a)return;const s=st.hist[+li.dataset.h];
 if(a==='del')ask('Kustuta see töökord?','Kustutatakse ainult tööpäevikust, tehtud lõigud jäävad alles.',()=>{st.hist.splice(+li.dataset.h,1);save();hist()});
 if(a==='show'){if(histLine)map.removeLayer(histLine);histLine=L.polyline(s.pts.map(p=>[p[0],p[1]]),{color:'#7c5cff',weight:4}).addTo(map);if(s.pts.length)map.fitBounds(histLine.getBounds(),{padding:[20,20]});window.scrollTo({top:0,behavior:'smooth'})}
 if(a==='mk'){if(s.pts.length<2){ask('Sõitu pole','Selles töökorras pole salvestatud sõidujälge.',null);return}openNew(s.pts)}
 if(a==='send'){await sendSess(s);s.sent=true;save();hist()}});
const iso=t=>new Date(t).toISOString();
function nearSeg(o){const S=SG(),cl=Math.cos(o.la*Math.PI/180);let best='',bd=1e18;for(const id in S){for(const q of S[id].g||[]){const dx=(q[1]-o.lo)*cl,dy=q[0]-o.la,d=dx*dx+dy*dy;if(d<bd){bd=d;best=S[id].n}}}return Math.sqrt(bd)*111000<150?best:''}
const sObs=s=>s.obs||obsArr();
function gpxOf(s){const x=v=>esc(v);const name=`Lumelükkamine ${fdt(s.start)}`;
 return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="RADAR" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${x(name)}</name><time>${iso(s.start)}</time></metadata>`+
 sObs(s).map(o=>`<wpt lat="${o.la}" lon="${o.lo}"><name>${x((TY[o.t]||['Takistus'])[0]+(o.tn?' – '+o.tn:''))}</name><desc>${x(o.n||'')}</desc></wpt>`).join('')+
 s.ev.map(ev=>{const c=ev[6]||null;return c?`<wpt lat="${c[0]}" lon="${c[1]}"><time>${iso(ev[0])}</time><name>${x(ev[2]+' '+ev[3]+'. läbimine')}</name></wpt>`:''}).join('')+
 `<trk><name>${x(name)}</name><trkseg>${s.pts.map(p=>`<trkpt lat="${p[0]}" lon="${p[1]}"><time>${new Date(p[2]*1000).toISOString()}</time></trkpt>`).join('')}</trkseg></trk></gpx>`}
// kaardifail: avaneb igas telefonis/arvutis brauseris, midagi pole vaja paigaldada
function htmlOf(s){const r5=v=>Math.round(v*1e5)/1e5,names=new Set([s.plan,...s.ev.map(e=>e[5])].filter(Boolean)),L=[];
 for(const id in st.plans){const p=st.plans[id];if(!p||!names.has(p.name)||!p.plan)continue;const S=sgOf(p),hit=new Set(s.ev.filter(e=>e[5]===p.name).map(e=>e[1]));
  for(const q of p.plan){const sg=S[q.s];if(!sg||!sg.g||sg.g.length<2)continue;L.push([hit.has(q.o)?1:0,sg.n||'',sg.g.map(c=>[r5(c[0]),r5(c[1])]),sg.a?1:0])}}
 const D={t:`Lumelükkamine ${fdt(s.start)}`,sub:`${s.plan||''} · ${ftm(s.start)}–${ftm(s.end)} · ${dur(s.end-s.start)} · ${km(s.pts).toFixed(1)} km · ${s.ev.length} läbimist`,
  trk:s.pts.map(c=>[r5(c[0]),r5(c[1])]),L,ev:s.ev.map(e=>[new Date(e[0]).toLocaleTimeString('et-EE',{hour:'2-digit',minute:'2-digit'}),e[2],e[3],e[4],e[6]||null]),
  ob:sObs(s).map(o=>[o.la,o.lo,(TY[o.t]||['Takistus'])[0]+(o.n?' – '+o.n:'')+(o.tmp?' (ajutine)':'')])};
 const J=JSON.stringify(D).replace(/</g,'\\x3c');
 return `<!DOCTYPE html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(D.t)}</title>
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"><script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"><\/script>
<style>body{margin:0;font:15px/1.4 system-ui,sans-serif;color:#13213a}header{background:#13213a;color:#fff;padding:10px 14px}h1{margin:0;font-size:20px}header p{margin:2px 0 0;opacity:.85;font-size:14px}#m{height:65vh}.lg{display:flex;gap:14px;flex-wrap:wrap;padding:8px 14px;font-size:14px}.lg b{display:inline-block;width:18px;height:5px;border-radius:3px;vertical-align:middle;margin-right:5px}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:6px 14px;border-bottom:1px solid #e3e8ee;text-align:left}th{background:#eef2f6}</style></head><body>
<header><h1>${esc(D.t)}</h1><p>${esc(D.sub)}</p></header><div id="m"></div>
<div class="lg"><span><b style="background:#1f9d55"></b>läbitud tänav</span><span><b style="background:#9aa5b1"></b>läbimata</span><span><b style="background:#2563eb"></b>sõidetud teekond</span><span><b style="background:#d1352b;width:10px;height:10px;border-radius:50%"></b>takistus</span></div>
<table><tr><th>Kell</th><th>Tänav</th><th>Läbimine</th></tr>${D.ev.map(e=>`<tr><td>${esc(e[0])}</td><td>${esc(e[1])}</td><td>${esc(String(e[2]))}. läbimine${e[3]?' · '+esc(e[3]):''}</td></tr>`).join('')}</table>
<script>const D=${J};const m=L.map('m');const T1=L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',{subdomains:'abcd',maxZoom:20,attribution:'© OpenStreetMap, © CARTO'}).addTo(m),T2=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'© Esri'});L.control.layers({'Kaart':T1,'Satelliit':T2}).addTo(m);const all=[];
for(const[h,n,g,a]of D.L){const o={color:h?'#1f9d55':'#9aa5b1',weight:h?6:4,opacity:h?.9:.6};(a?L.polygon(g,{...o,fillOpacity:.25}):L.polyline(g,o)).bindTooltip(n).addTo(m);all.push(...g)}
if(D.trk.length>1){L.polyline(D.trk,{color:'#2563eb',weight:3,opacity:.8}).addTo(m);all.push(...D.trk)}
for(const[la,lo,t]of D.ob)L.circleMarker([la,lo],{radius:7,color:'#fff',weight:2,fillColor:'#d1352b',fillOpacity:1}).bindTooltip(t).addTo(m);
for(const e of D.ev)if(e[4])L.circleMarker(e[4],{radius:4,color:'#1f9d55',fillOpacity:1}).bindTooltip(e[0]+' '+e[1]+' – '+e[2]+'. läbimine').addTo(m);
const pts=D.trk.length>1?D.trk:all;if(pts.length)m.fitBounds(L.latLngBounds(pts),{padding:[20,20]});else m.setView([59.43,24.55],13)<\/script></body></html>`}
function csvOf(s){const rows=[['Kuupäev',new Date(s.start).toLocaleDateString('et-EE')],['Rada',s.plan||''],['Algus',ftm(s.start)],['Lõpp',ftm(s.end)],['Kestus',dur(s.end-s.start)],['Sõidetud km',km(s.pts).toFixed(2)],['Läbimisi',s.ev.length],[],['Kellaaeg','Tänav','Läbimine','Kuidas']];
 for(const ev of s.ev)rows.push([new Date(ev[0]).toLocaleTimeString('et-EE'),ev[2],ev[3],ev[4]]);
 const ob=sObs(s);if(ob.length){rows.push([],['Takistused'],['Tüüp','Märkus','Lähim tänav','Ajutine','Märgitud','Kaart']);
  for(const o of ob){const t=+String(o.id).slice(1);rows.push([(TY[o.t]||['Takistus'])[0],o.n||'',o.tn||nearSeg(o),o.tmp?'jah':'ei',t?new Date(t).toLocaleString('et-EE'):'',`https://www.openstreetmap.org/?mlat=${o.la}&mlon=${o.lo}#map=19/${o.la}/${o.lo}`])}}
 return '﻿'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\r\n')}
async function sendSess(s){const d=new Date(s.start),tag=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}_${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`;
 const n1=`lumelykkamine_${tag}_kaart.html`,n2=`lumelykkamine_${tag}.csv`,title=`Lumelükkamine ${fdt(s.start)}: ${dur(s.end-s.start)}, ${km(s.pts).toFixed(1)} km, ${s.ev.length} läbimist`;
 if(NAT){NAT.share(JSON.stringify([{name:n1,content:htmlOf(s)},{name:n2,content:csvOf(s)}]),title);return}
 const f1=new File([htmlOf(s)],n1,{type:'text/html'}),f2=new File([csvOf(s)],n2,{type:'text/csv'});
 try{if(navigator.canShare&&navigator.canShare({files:[f1,f2]})){await navigator.share({files:[f1,f2],title,text:title});return}}catch(e){if(e.name==='AbortError')return}
 for(const f of [f1,f2]){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);await new Promise(r=>setTimeout(r,400))}}
// ---------- tänava otsing ----------
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\"]/g,'\\$&');
function chains(ways){let rest=ways.map(w=>w.slice());const out=[];const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 while(rest.length){let c=rest.shift();let grew=true;while(grew){grew=false;for(let i=0;i<rest.length;i++){const w=rest[i];
  if(eq(c[c.length-1],w[0])){c=c.concat(w.slice(1))}else if(eq(c[c.length-1],w[w.length-1])){c=c.concat(w.slice().reverse().slice(1))}
  else if(eq(c[0],w[w.length-1])){c=w.slice(0,-1).concat(c)}else if(eq(c[0],w[0])){c=w.slice().reverse().slice(0,-1).concat(c)}else continue;
  rest.splice(i,1);grew=true;break}}out.push(c)}return out.sort((a,b)=>lenOf(b)-lenOf(a))}
let found=[];
function openFind(){if(!PL())return;$('fres').innerHTML='';$('fst').value='';if(!$('ftw').value)$('ftw').value=st.lastTown||'';$('fdlg').classList.add('on');setTimeout(()=>$('fst').focus(),50)}
$('fcan').onclick=()=>{$('fdlg').classList.remove('on');drawLayer.clearLayers()};
$('fgo').onclick=async()=>{const s=$('fst').value.trim(),tw=$('ftw').value.trim();if(!s||!tw){$('fres').textContent='Kirjuta tänav ja asula.';return}
 st.lastTown=tw;save();$('fres').textContent='Otsin…';
 const base=reEsc(s).replace(/\s+(tee|tänav|tn|põik|maantee|mnt)$/i,'');
 const q=`[out:json][timeout:25];area["name"~"^${reEsc(tw)}$",i]->.a;way(area.a)["highway"]["name"~"^${base}( tee| tänav| põik| maantee| allee| puiestee)?$",i];out geom;`;
 let ways=[],nm=s;
 const nom=async q=>{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=40&countrycodes=ee&polygon_geojson=1&q='+encodeURIComponent(q)).then(r=>r.json());
  const tl=tw.toLowerCase();return r.filter(x=>x.class==='highway'&&x.geojson&&x.display_name.toLowerCase().includes(tl))};
 try{let res=await nom(s+', '+tw);const b2=s.replace(/\s+(tee|tänav|tn|põik|maantee|mnt)$/i,'');if(!res.length&&b2!==s){await new Promise(r=>setTimeout(r,1100));res=await nom(b2+', '+tw)}
  for(const x of res){const G=x.geojson;const ls=G.type==='LineString'?[G.coordinates]:G.type==='MultiLineString'?G.coordinates:[];for(const l of ls)ways.push(l.map(c=>[+c[1].toFixed(6),+c[0].toFixed(6)]))}
  if(res.length)nm=res[0].name||res[0].display_name.split(',')[0]}catch(e){}
 if(!ways.length){try{const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q)}).then(r=>r.json());
  ways=(r.elements||[]).filter(e=>e.geometry).map(e=>e.geometry.map(p=>[+p.lat.toFixed(6),+p.lon.toFixed(6)]));const el=(r.elements||[]).find(e=>e.tags&&e.tags.name);if(el)nm=el.tags.name}catch(e){}}
 {const seen=new Set();ways=ways.filter(w=>{const k=JSON.stringify(w);if(seen.has(k))return false;seen.add(k);return true})}
 try{
  if(!ways.length){$('fres').textContent='Sellist tänavat ei leitud (või internet puudub). Kontrolli kirjapilti, nt „Kase tee“ ja „Tabasalu“.';return}
  found=chains(ways).map(g=>({n:nm,g}));
  drawLayer.clearLayers();const cols=['#7c3aed','#0ea5e9','#f59e0b','#ec4899','#10b981'];found.forEach((f,i)=>L.polyline(f.g,{color:cols[i%5],weight:8,opacity:.9}).addTo(drawLayer));
  map.fitBounds(L.latLngBounds([].concat(...found.map(f=>f.g))),{padding:[30,30]});
  $('fres').innerHTML=`<p style="margin:6px 0;color:var(--mut)">Leitud: ${esc(nm)}${found.length>1?` – ${found.length} eraldi osa (värvid kaardil)`:''}</p>`+
   (found.length>1?found.map((f,i)=>`<button class="b" data-i="${i}" style="width:100%;margin-top:6px;border-color:${cols[i%5]}">Lisa osa ${i+1} (${lenOf(f.g)} m)</button>`).join('')+`<button class="b p" data-i="all" style="width:100%;margin-top:6px">Lisa kõik osad</button>`
   :`<button class="b p" data-i="0" style="width:100%;margin-top:6px">Lisa rajale (${lenOf(found[0].g)} m)</button>`)}
 catch(e){$('fres').textContent='Otsing ebaõnnestus. Kas internet töötab?'}};
$('fres').onclick=e=>{const i=e.target.dataset.i;if(i===undefined)return;$('fdlg').classList.remove('on');
 const pick=i==='all'?found:[found[+i]];dgeo=pick[0].g;dpts=[];squeue=pick.slice(1).map(f=>f.g);
 $('sname').value=pick[0].n;spass=1;for(const b of $('spass').children)b.classList.toggle('on',b.dataset.k==='1');$('sdlg').classList.add('on')};
// ---------- lõikamine ----------
let cutP=null,cutNew=null;
const segStore=p=>p.builtin?(p.extra||(p.extra={})):(p.segs||(p.segs={}));
// tagasivõtmine (lõikamine, pikendamine, liitmine)
let eSnap=null;const eund=document.createElement('button');eund.className='eund';$('map').appendChild(eund);L.DomEvent.disableClickPropagation(eund);
function editSnap(label){const p=PL();eSnap={id:st.cur,label,d:JSON.stringify({rnd:p.rnd||null,xtra:p.xtra||null,plan:p.plan,done:p.done,segs:p.segs||null,extra:p.extra||null,cur:p.cur})};showEund()}
function showEund(){eund.style.display=eSnap&&eSnap.id===st.cur?'':'none';if(eSnap)eund.textContent='↶ Võta tagasi: '+eSnap.label}
eund.onclick=()=>{if(!eSnap)return;const p=st.plans[eSnap.id],d=JSON.parse(eSnap.d);const bf=Object.assign({},p.done);p.plan=d.plan;p.done=d.done;noteDec(p,bf);if(d.xtra)p.xtra=d.xtra;else delete p.xtra;if(d.rnd)p.rnd=d.rnd;else delete p.rnd;p.cur=d.cur;if(d.segs)p.segs=d.segs;else delete p.segs;if(d.extra)p.extra=d.extra;else delete p.extra;
 eSnap=null;showEund();$('kdlg').classList.remove('on');drawLayer.clearLayers();stopCut();sel=null;buildSamp();for(const k in samp)hClr(samp[k]);save();render()};
showEund();
// kahe lõigu liitmine
let mergeP=null;
function startMerge(p){setTimeout(drvBar);stopCut();mergeP=p;$('map').classList.add('cutting');$('cinfo').textContent='Puuduta kaardil teist lõiku, mis selle külge liita.';focus(p);window.scrollTo({top:0,behavior:'smooth'})}
function mergeAt(ll){const p=mergeP,S=segsAll(),[x,y]=m(ll.lat,ll.lng);let best=[1e9,null];
 for(const q of plan()){if(String(q.s)===String(p.s))continue;const sg=S[q.s];if(!sg||sg.a||!sg.g||sg.g.length<2)continue;const G=sg.g.map(z=>m(z[0],z[1]));
  for(let i=0;i<G.length-1;i++){const[a,b]=[G[i],G[i+1]],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;let t=L2?((x-a[0])*dx+(y-a[1])*dy)/L2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);if(d<best[0])best=[d,q]}}
 if(!best[1]||best[0]>40){$('cinfo').textContent='Puuduta otse teise lõigu joonel.';return}
 const q=best[1],A=S[p.s].g,B=S[q.s].g,d=(u,v)=>{const a=m(u[0],u[1]),b=m(v[0],v[1]);return Math.hypot(a[0]-b[0],a[1]-b[1])};
 const opts=[[d(A[A.length-1],B[0]),A,B],[d(A[A.length-1],B[B.length-1]),A,B.slice().reverse()],[d(A[0],B[B.length-1]),B,A],[d(A[0],B[0]),B.slice().reverse(),A]].sort((u,v)=>u[0]-v[0])[0];
 const g=opts[1].concat(opts[0]<1?opts[2].slice(1):opts[2]);editSnap('liitmine');
 const pl=PL(),old=S[p.s],nw=Object.assign({},old,{g,l:lenOf(g)});segStore(pl)[p.s]=nw;
 p.k=Math.max(p.k,q.k);if(q.t&&!p.t)p.t=q.t;plan().splice(plan().indexOf(q),1);delete pl.done[q.o];dropSeg(q.s);
 stopCut();sel=p;buildSamp();save();render();focus(p)}
function dropSeg(id){const p=PL();if(plan().some(q=>String(q.s)===String(id)))return;const B=p.builtin&&BUILTIN[p.builtin].segs[id];
 // sisseehitatud (Tabasalu) lõiku ei saa kustutada – peidame selle, et see ei jääks kaardile halliks
 if(B)(p.extra||(p.extra={}))[id]=Object.assign({},B,{hide:1});else if(p.extra&&p.extra[id])delete p.extra[id];else if(!p.builtin&&p.segs)delete p.segs[id]}
function startCut(p){setTimeout(drvBar);cutP=p;$('map').classList.add('cutting');$('cinfo').textContent='Puuduta lõigul kohta, kust see pooleks lõigata.';focus(p);window.scrollTo({top:0,behavior:'smooth'})}
function stopCut(){cutP=null;mergeP=null;setTimeout(drvBar);$('map').classList.remove('cutting')}
$('ccan').onclick=()=>{stopCut();drawLayer.clearLayers()};
$('kcan').onclick=()=>{if(eSnap&&eSnap.label==='lõikamine')eund.onclick();else{$('kdlg').classList.remove('on');drawLayer.clearLayers();stopCut();render()}};
function cutAt(ll){const p=cutP,sg=segsAll()[p.s];if(!sg)return stopCut();const G=sg.g.map(q=>m(q[0],q[1])),[x,y]=m(ll.lat,ll.lng);
 let best=[1e9,0,0];for(let i=0;i<G.length-1;i++){const[a,b]=[G[i],G[i+1]],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;let t=L2?((x-a[0])*dx+(y-a[1])*dy)/L2:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);if(d<best[0])best=[d,i,t]}
 if(best[0]>40){$('cinfo').textContent='See koht on lõigust liiga kaugel. Puuduta otse lõigu peal.';return}
 const[,i,tt]=best,A=sg.g[i],B=sg.g[i+1],P=[+(A[0]+(B[0]-A[0])*tt).toFixed(6),+(A[1]+(B[1]-A[1])*tt).toFixed(6)];
 const g1=sg.g.slice(0,i+1).concat([P]),g2=[P].concat(sg.g.slice(i+1));
 if(lenOf(g1)<5||lenOf(g2)<5){$('cinfo').textContent='Liiga lõigu otsas. Puuduta natuke kaugemal.';return}
 editSnap('lõikamine');const pl=PL(),st2=segStore(pl),id1='c'+Date.now()+'a',id2='c'+Date.now()+'b';
 st2[id1]={n:sg.n+' (1)',l:lenOf(g1),g:g1};st2[id2]={n:sg.n+' (2)',l:lenOf(g2),g:g2};
 const mo=Math.max(0,...plan().map(q=>q.o)),ix=plan().indexOf(p),q1={o:mo+1,s:id1,k:p.k,t:p.t},q2={o:mo+2,s:id2,k:p.k,t:''};if(p.dir===1)q1.dir=1;if(p.dir===-1)q2.dir=-1;
 plan().splice(ix,1,q1,q2);delete pl.done[p.o];dropSeg(p.s);stopCut();sel=null;cutNew=[q1,q2];buildSamp();save();render();
 drawLayer.clearLayers();L.polyline(g1,{color:'#2563eb',weight:10,opacity:.9}).addTo(drawLayer);L.polyline(g2,{color:'#f08c00',weight:10,opacity:.9}).addTo(drawLayer);
 $('kdlg').classList.add('on')}
$('kdlg').onclick=e=>{const a=e.target.dataset.k;if(!a)return;$('kdlg').classList.remove('on');drawLayer.clearLayers();const[q1,q2]=cutNew;
 const rm=a==='1'?q2:a==='2'?q1:null;if(rm){plan().splice(plan().indexOf(rm),1);dropSeg(rm.s)}
 const keep=a==='2'?q2:q1;const sg=segsAll()[keep.s];if(rm&&sg)sg.n=sg.n.replace(/ \([12]\)$/,'');
 buildSamp();save();render();focus(keep)};
// ---------- märkimata kohtade otsing ----------
async function nomWays(q,tw){const town=s=>{const l=s.toLowerCase(),t=tw.toLowerCase();return l===t||[' küla',' alevik',' alev',' linn'].some(x=>l===t+x)};
 const go=async qq=>{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=40&countrycodes=ee&polygon_geojson=1&q='+encodeURIComponent(qq)).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});return r.filter(x=>x.class==='highway'&&x.geojson&&x.display_name.split(', ').slice(1,3).some(town))};
 let res=await go(q+', '+tw);const b2=q.replace(/\s+(tee|tänav|tn|põik|maantee|mnt)$/i,'');const W=()=>new Promise(r=>setTimeout(r,1100));if(!res.length&&b2!==q){await W();res=await go(b2+', '+tw)}
 if(!res.length){await W();const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=40&countrycodes=ee&polygon_geojson=1&q='+encodeURIComponent(q+', Harku vald')).then(r=>r.json());res=r.filter(x=>x.class==='highway'&&x.geojson&&x.display_name.split(', ')[0].toLowerCase()===q.toLowerCase()&&/Harku vald/.test(x.display_name))}
 const ways=[];for(const x of res){const G=x.geojson;const ls=G.type==='LineString'?[G.coordinates]:G.type==='MultiLineString'?G.coordinates:[];for(const l of ls)ways.push(l.map(c=>[+c[1].toFixed(6),+c[0].toFixed(6)]))}
 const seen=new Set();return chains(ways.filter(w=>{const k=JSON.stringify(w);if(seen.has(k))return false;seen.add(k);return true}))}
async function findPending(p){const pl=PL(),sg=SG()[p.s];if(!sg||!sg.pend)return'';const{q,tw,kind}=sg.pend;
 let ch=[];try{ch=await nomWays(q,tw)}catch(e){return'Otsing ebaõnnestus – kas internet töötab? ('+(e&&e.message||e)+')'}
 if(!ch.length)return`„${q}“ ei leitud asulast ${tw}. Joonista see ise ✏.`;
 sg.g=ch[0];sg.l=lenOf(ch[0]);delete sg.pend;let ix=plan().indexOf(p);
 ch.slice(1).forEach((g,j)=>{const id=p.s+'_'+(j+2);pl.segs[id]={n:sg.n+' (osa '+(j+2)+')',l:lenOf(g),g};plan().splice(++ix,0,{o:Math.max(0,...plan().map(q=>q.o))+1,s:id,k:p.k,t:p.t})});
 buildSamp();save();render();return`Leitud${ch.length>1?` (${ch.length} osa)`:''}.${kind==='osa'?' Lõika nüüd ✂ õigest kohast.':''}`}
async function findAll(){const L2=plan().filter(p=>{const s=SG()[p.s];return s&&s.pend&&(s.pend.kind==='tee'||s.pend.kind==='osa')});let ok=0,bad=[],err='';
 ask('Otsin tänavaid…',`0 / ${L2.length}`,null);$('dn').textContent='Peata';let stop=false;$('dn').onclick=()=>{stop=true;$('dlg').classList.remove('on')};
 for(let i=0;i<L2.length&&!stop;i++){const sg=SG()[L2[i].s];const r=await findPending(L2[i]);if(/ebaõnnestus/.test(r)){err=r;if(i===0&&!ok){bad=[];break}}if(SG()[L2[i].s]&&!SG()[L2[i].s].pend)ok++;else bad.push(sg?sg.n:'?');$('dm').textContent=`${i+1} / ${L2.length} · leitud ${ok}`;await new Promise(r=>setTimeout(r,1200))}
 $('dn').textContent='Tühista';$('dn').onclick=()=>$('dlg').classList.remove('on');
 if(err&&!ok){PL().autoTried=0;save();ask('Otsing ei õnnestunud','Tänavaid ei saanud kaardilt otsida – kontrolli, et telefonis oleks internet, ja proovi uuesti: ⋯ → „Leia kõik tänavad kaardilt“.',null);return}
 ask('Otsing valmis',`Leitud ${ok} tänavat.${bad.length?` Ei leitud: ${bad.join(', ')} – need saad ise joonistada ✏.`:''} Kontrolli kaardilt ja lõika ✂ need, mida lükkad ainult osaliselt.`,null);fitPlan()}
// ---------- raja jagamine ----------
function sharePlan(){const p=PL();if(!p)return;if(!p.sid)p.sid=p.builtin||('r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));save();
 const S=SG(),used={};for(const q of p.plan)if(S[q.s])used[q.s]=p.builtin&&BUILTIN[p.builtin].segs[q.s]?null:S[q.s];
 const done={};for(const q of p.plan)if(p.done[q.o])done[q.s]=p.done[q.o];
 const data={radar:1,sid:p.sid,name:p.name,builtin:p.builtin||null,segs:used,plan:p.plan.map(q=>({s:q.s,k:q.k,t:q.t})),done,obs:p.obs,at:Date.now()};
 const txt=JSON.stringify(data),fn='RADAR_'+p.name.replace(/[^\wäöüõšžÄÖÜÕŠŽ-]+/g,'_')+'.json';
 if(NAT){NAT.share(JSON.stringify([{name:fn,content:txt}]),`RADAR rada: ${p.name}`);return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
function importPlan(txt){let d;try{d=JSON.parse(txt)}catch(e){ask('Vigane fail','See fail ei ole RADAR-i rada.',null);return}
 if(d&&d.radarOwner===1&&d.priv){ownImport(d);return}
 if(d&&d.radarBackup===1&&d.st&&d.st.plans){ask('Taasta varukoopia?',`Varukoopia on tehtud ${new Date(d.t).toLocaleString('et-EE')}. Kõik praegused rajad, märked ja tööpäevik asendatakse sellega.`,()=>{st=d.st;if(!st.hist)st.hist=[];histSig=null;saveNow();location.reload()});return}
 if(!d||d.radar!==1||!Array.isArray(d.plan)){ask('Vigane fail','See fail ei ole RADAR-i rada.',null);return}
 let id=Object.keys(st.plans).find(k=>st.plans[k].sid===d.sid||(d.builtin&&st.plans[k].builtin===d.builtin));let isNew=false;
 if(!id){if(d.builtin&&BUILTIN[d.builtin]){id=d.builtin;st.plans[id]=newBuiltin(d.builtin)}else{id='p'+Date.now();st.plans[id]={name:d.name,segs:{},plan:[],done:{},obs:[]};isNew=true}}
 const p=st.plans[id];p.sid=d.sid;const store=p.builtin?(p.extra||(p.extra={})):(p.segs||(p.segs={}));
 const have=s=>p.builtin&&BUILTIN[p.builtin].segs[s]?true:!!store[s];
 let nSeg=0,nDone=0,nObs=0;
 for(const it of d.plan){const sid=String(it.s);let loc=p.plan.find(q=>String(q.s)===sid);
  if(!loc){const g=d.segs[sid];if(!have(sid)){if(!g)continue;store[sid]=g}
   loc={o:Math.max(0,...p.plan.map(q=>q.o))+1,s:isNaN(+sid)||!p.builtin?sid:+sid,k:it.k||1,t:it.t||''};p.plan.push(loc);nSeg++}
  const dv=d.done[sid]||0;if(dv>(p.done[loc.o]||0)){p.done[loc.o]=Math.min(dv,loc.k);nDone++}}
 for(const o of d.obs||[])if(o&&o.id&&!p.obs.some(x=>x.id===o.id)){p.obs.push(o);nObs++}
 save();planSelect();switchPlan(id);
 ask(isNew?'Uus rada lisatud':'Rada uuendatud',isNew?`„${p.name}“: ${p.plan.length} lõiku, ${p.obs.length} takistust.`:`„${p.name}“: ${nSeg} uut lõiku, ${nDone} uut tehtud märget, ${nObs} uut takistust.`,null)}
window.nativeImport=txt=>importPlan(txt);
window.nativeImportError=m=>ask('Faili ei saanud avada',String(m||''),null);
$('impf').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>importPlan(r.result);r.readAsText(f);e.target.value=''};
// ---------- teised traktorid (ühine grupp) ----------
if(!st.live)st.live={on:false,name:'',id:''};
const LV=st.live,others={},othLayer=L.layerGroup().addTo(map);let lvLast=0;
try{const did=NAT&&NAT.deviceId&&NAT.deviceId();if(did)LV.id='a'+did}catch(e){}
if(!LV.id)LV.id='d'+Math.random().toString(36).slice(2,10);
if(!LV.g2){LV.g2=1;LV.locked=false;LV.lkT=0;delete LV.lkMsg;for(const k of ['admPriv','admPub','admName','bans','banT','code'])delete LV[k]}
LV.code='G';LV.blk={};if(!LV.mem)LV.mem={};if(!LV.off)LV.off={};
const GT=(window.GROUP&&GROUP.topic)||'radar-proov-testgrupp-000000',topic=()=>GT;
// ühine andmebaas (Firebase Realtime Database): muudatused jõuavad teistele kohe, päevapiiri pole
const FBU='https://radar-lumi-default-rtdb.europe-west1.firebasedatabase.app',FBG=FBU+'/g/'+GT,SV={'.sv':'timestamp'};
const fk=x=>String(x).replace(/[.#$\[\]\/]/g,'_');
let lvStat={t:0,err:'',n:0,sent:0};
function fbPut(path,obj){return fetch(FBG+'/'+path+'.json',{method:'PUT',body:JSON.stringify(obj)}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);lvStat.sent++;return true}).catch(e=>{lvStat.err='Saatmine ebaõnnestus: '+(e&&e.message||e);$('blv').classList.add('warn');return false})}
let lvLastPt=null;
function lvNative(){try{if(NAT&&NAT.setLive)NAT.setLive(LV.on&&LV.vis!==false&&!LV.locked?FBG:'',LV.name||'',LV.id)}catch(e){}}
function lvPub(){if(!LV.on||LV.vis===false||!me||LV.locked)return;if(NAT&&NAT.isRunning()&&NAT.setLive)return;const now=Date.now();if(now-lvLast<15000)return;
 if(lvLastPt){const[a,b]=m(lvLastPt[0],lvLastPt[1]),[c,d]=m(me[0],me[1]);if(Math.hypot(a-c,b-d)<10&&now-lvLast<120000)return}lvLast=now;lvLastPt=me;
 fbPut('loc/'+fk(LV.id),{id:LV.id,n:LV.name||'',la:+me[0].toFixed(6),lo:+me[1].toFixed(6),t:SV})}
let helloT=0;function hello(){if(LV.locked||Date.now()-helloT<60*60e3)return;helloT=Date.now();fbPut('u/'+fk(LV.id),{id:LV.id,n:LV.name||'',t:SV})}
// voog: andmebaas saadab iga muudatuse kohe; hoiame koopiat mälus ja töötleme ainult uuenenud kirjeid
let fbES=null,fbM={},fbDeb=null,fbBusy=false,fbAgain=false;const fbSeen={};
function fbOpen(){if(fbES&&fbES.readyState!==2)return;try{fbES=new EventSource(FBG+'.json')}catch(e){lvStat.err='Ühendus ebaõnnestus';return}
 const up=()=>{lvStat.t=Date.now();if(/Ühendus/.test(lvStat.err))lvStat.err='';$('blv').classList.remove('warn')};
 fbES.addEventListener('put',e=>{up();fbEv(e.data,false)});fbES.addEventListener('patch',e=>{up();fbEv(e.data,true)});fbES.addEventListener('keep-alive',up);
 fbES.addEventListener('cancel',()=>{lvStat.err='Ühendus: andmebaas keeldus';$('blv').classList.add('warn')});
 fbES.onerror=()=>{$('blv').classList.add('warn');lvStat.err='Ühendus katkes – proovin uuesti';if(fbES&&fbES.readyState===2){fbES=null;setTimeout(fbOpen,5000)}}}
function fbSet(parts,val){if(!parts.length){fbM=val&&typeof val==='object'?val:{};return}let o=fbM;for(let i=0;i<parts.length-1;i++){if(!o[parts[i]]||typeof o[parts[i]]!=='object')o[parts[i]]={};o=o[parts[i]]}const k=parts[parts.length-1];if(val===null)delete o[k];else o[k]=val}
function fbEv(raw,patch){let e;try{e=JSON.parse(raw)}catch(x){return}if(!e||typeof e.path!=='string')return;const P=e.path.split('/').filter(Boolean);
 if(patch){for(const k in (e.data||{}))fbSet(P.concat(k.split('/').filter(Boolean)),e.data[k])}else fbSet(P,e.data);
 clearTimeout(fbDeb);fbDeb=setTimeout(fbProcess,250)}
const memSeen=v=>{const mm=LV.mem[v.id]||(LV.mem[v.id]={n:'',t:0});if(v.n)mm.n=v.n;mm.t=Math.max(mm.t,v.t||0)};
async function fbProcess(){if(fbBusy){fbAgain=true;return}fbBusy=true;try{await fbProc1()}catch(e){lvStat.err='Viga: '+e.message}finally{fbBusy=false;if(fbAgain){fbAgain=false;setTimeout(fbProcess,50)}}}
async function fbProc1(){const M=fbM||{};
 if(M.k&&M.k.txt&&fbSeen.k!==M.k.txt){fbSeen.k=M.k.txt;await lkRecv(M.k)}
 if(LV.locked)return;
 for(const id in (M.u||{})){const v=M.u[id];if(v&&v.id&&v.id!==LV.id)memSeen(v)}
 const now=Date.now();
 for(const id in (M.loc||{})){const v=M.loc[id];if(!v||!v.id||v.id===LV.id)continue;memSeen(v);if(LV.off[v.id]||!LV.on||typeof v.la!=='number'||now-v.t>30*60e3)continue;
  if(!others[v.id])lvPlanT={};const o=others[v.id]||(others[v.id]={n:'',pts:[]});if(v.n)o.n=v.n;if(!o.pts.some(q=>q[2]===v.t)){o.pts.push([v.la,v.lo,v.t]);lvStat.n++}}
 for(const id in others){const o=others[id];o.pts=o.pts.filter(q=>now-q[2]<30*60e3).sort((a,b)=>a[2]-b[2]);if(!o.pts.length||LV.off[id])delete others[id]}
 let chg=false;
 if(LV.on)for(const pk in (M.d||{}))for(const id in M.d[pk]){const v=M.d[pk][id];if(!v||!v.id||v.id===LV.id||LV.off[v.id])continue;const key='d|'+pk+'|'+id;if(fbSeen[key]===v.t)continue;fbSeen[key]=v.t;
  let d;try{d=JSON.parse(v.j)}catch(e){continue}d.id=v.id;d.n=encodeURIComponent(v.n||'');memSeen(v);lvStat.n++;try{if(lvApply(d))chg=true}catch(e){lvStat.err='Märgete viga: '+e.message}}
 try{for(const pid in st.plans)if(pid!==st.cur&&st.plans[pid].plan)lvSigs[pid]=doneSigOf(st.plans[pid],pid);if(chg){lvSig=doneSig();buildSamp();save();render()}}catch(e){lvStat.err='Viga: '+e.message}lvDraw();
 if(LV.on)for(const pk in (M.p||{}))for(const id in M.p[pk]){const v=M.p[pk][id];if(!v||!v.id||v.id===LV.id||LV.off[v.id])continue;const key='p|'+pk+'|'+id;if(fbSeen[key]===v.t)continue;
  if(drawing||cutP||mergeP){clearTimeout(fbDeb);fbDeb=setTimeout(fbProcess,5000);continue}fbSeen[key]=v.t;
  let R;try{R=JSON.parse(v.j)}catch(e){continue}memSeen(v);lvStat.n++;try{lvRecvPlanR(R,{pk:v.pk,n:encodeURIComponent(v.n||'')})}catch(e){lvStat.err='Raja viga: '+e.message}}
 if(OWN())save();if($('ldlg').classList.contains('on'))lvList()}
function lvFetch(){hello();fbOpen();fbProcess()}
function quota(){return true}
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'praegu':m<120?m+' min tagasi':Math.round(m/60)+' h tagasi'};
function lvDraw(){othLayer.clearLayers();if(LV.on)for(const id in others){const o=others[id],last=o.pts[o.pts.length-1];
  if(o.pts.length>1)L.polyline(o.pts.map(p=>[p[0],p[1]]),{color:'#ea580c',weight:4,opacity:.55,interactive:false}).addTo(othLayer);
  L.marker([last[0],last[1]],{icon:L.divIcon({className:'oth',html:`<div class="othb">🚜 ${esc(o.n||'?')}<small>${ago(last[2])}</small></div><i></i>`,iconSize:[0,0]}),zIndexOffset:900}).addTo(othLayer).on('click',()=>map.setView([last[0],last[1]],17))}
 const n=LV.on?Object.keys(others).length:0;$('blv').textContent=n?'🚜'+n:'📡';$('blv').classList.toggle('on',!!LV.on);if($('ldlg').classList.contains('on'))lvList()}
function lvList(){const k=Object.keys(others);$('lst').innerHTML=(!LV.on?'':k.length?k.map(id=>{const o=others[id],l=o.pts[o.pts.length-1];return`<button class="b" data-id="${id}" style="width:100%;margin:0 0 6px;text-align:left">🚜 <b>${esc(o.n||'?')}</b> · ${ago(l[2])}</button>`}).join(''):'<p style="color:var(--mut);margin:0 0 8px">Teisi pole praegu kaardil näha.</p>')
  +(LV.on?`<p style="color:var(--mut);margin:0 0 8px;font-size:13px">${lvStat.t?`Ühendus olemas · viimati ${new Date(lvStat.t).toLocaleTimeString('et-EE')} · ${lvStat.n} uuendust`:'Ühendust pole veel olnud'}<br>Saadetud ${lvStat.sent} muudatust${lvStat.err?`<br><b style="color:var(--todo)">${esc(lvStat.err)}</b>`:''}</p>`:'');
 $('lusers').style.display=OWN()?'':'none';if(OWN())$('lusers').innerHTML='<h4 style="margin:6px 0">Kasutajad</h4>'+(Object.keys(LV.mem).length?Object.keys(LV.mem).sort((a,b)=>LV.mem[b].t-LV.mem[a].t).map(id=>{const u=LV.mem[id],off=!!LV.off[id];
  return`<div style="display:flex;gap:6px;align-items:center;margin:0 0 6px"><span style="flex:1;${off?'color:var(--mut)':''}"><b>${esc(u.n||'Nimetu')}</b><br><small>${off?'välja lülitatud':'viimati '+ago(u.t)}</small></span><button class="b${off?' p':''}" data-uo="${id}">${off?'Luba':'Lülita välja'}</button></div>`}).join(''):'<p style="color:var(--mut)">Teisi kasutajaid pole veel nähtud.</p>');
 $('lon').textContent=LV.on?'Lülita välja':'Lülita sisse';$('lon').classList.toggle('p',!LV.on)}
$('lst').onclick=e=>{const id=e.target.closest('[data-id]')?.dataset.id;const o=others[id];if(!o)return;const l=o.pts[o.pts.length-1];$('ldlg').classList.remove('on');follow=false;$('bf').classList.remove('on');map.setView([l[0],l[1]],17)};
$('lusers').onclick=e=>{const id=e.target.closest('[data-uo]')?.dataset.uo;if(!id||!OWN())return;const u=LV.mem[id]||{};
 if(LV.off[id]){delete LV.off[id];LV.lkT=Date.now();save();lkPub(true);lvList();toast((u.n||'Kasutaja')+' on lubatud');return}
 $('ldlg').classList.remove('on');ask(`Lülita ${u.n||'see kasutaja'} välja?`,'Tema rakendus lõpetab töötamise, kuni sa ta uuesti lubad.',()=>{LV.off[id]=u.n||'';delete others[id];LV.lkT=Date.now();save();lkPub(true);lvDraw();toast((u.n||'Kasutaja')+' on välja lülitatud')})};
$('blv').onclick=()=>{$('lname').value=LV.name||'';lvList();$('ldlg').classList.add('on')};
$('lcan').onclick=()=>$('ldlg').classList.remove('on');
$('lsync').onclick=()=>{lvPlanT={};st.fbp={};lvSnap(true);if(fbES){fbES.close();fbES=null}lvFetch();toast('Saadan ja küsin muudatusi…')};
$('lnear').onclick=()=>{$('ldlg').classList.remove('on');nearestTodo()};
$('lon').onclick=()=>{const nm=$('lname').value.trim();
 if(!LV.on){if(!nm){$('lname').focus();$('lname').placeholder='Kirjuta oma nimi!';return}LV.name=nm;LV.on=true;lvLast=0;helloT=0}else LV.on=false;
 save();lvNative();lvPub();lvDraw();lvFetch();lvSnap(true);lvPlanT={};lvList()};
$('lname').onchange=()=>{const nm=$('lname').value.trim();if(nm&&nm!==LV.name){LV.name=nm;helloT=0;save();lvNative()}};
// ---------- omaniku võti (ainult omaniku telefonis) ----------
const SUB=window.crypto&&crypto.subtle;
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))),ub64=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
const ECk={name:'ECDSA',namedCurve:'P-256'},ECs={name:'ECDSA',hash:'SHA-256'};
function OWN(){return !!LV.own}
async function ownImport(d){try{const k=await SUB.importKey('jwk',d.priv,ECk,false,['sign']),txt='radar-test',sig=await SUB.sign(ECs,k,new TextEncoder().encode(txt));
  const pk=await SUB.importKey('jwk',window.OWNER_PUB,ECk,false,['verify']);if(!await SUB.verify(ECs,pk,sig,new TextEncoder().encode(txt)))throw 0;
  LV.own=d.priv;LV.locked=false;applyLock();if(!LV.on&&LV.name)LV.on=true;save();lkPub(true);ask('Peavõti lisatud','📡 aknas näed nüüd kõiki kasutajaid ja saad neid vajadusel välja lülitada.',null)}
 catch(e){ask('Vale fail','See peavõti ei sobi selle rakendusega.',null)}}
async function lkPub(force){if(!OWN()||!SUB)return;
 try{const txt=JSON.stringify({off:Object.keys(LV.off),t:LV.lkT||0});if(!force&&LV.lkPub===txt)return;const k=await SUB.importKey('jwk',LV.own,ECk,false,['sign']),sig=b64(await SUB.sign(ECs,k,new TextEncoder().encode(txt)));
  LV.lkPub=txt;save();fbPut('k',{txt,sig,t:SV})}catch(e){}}
async function lkRecv(v){if(OWN()){lkPub();return}if(!SUB||!window.OWNER_PUB)return;let o;try{o=JSON.parse(v.txt)}catch(e){return}
 if(o.t>(LV.lkT||0)){let ok=false;try{const pk=await SUB.importKey('jwk',window.OWNER_PUB,ECk,false,['verify']);ok=await SUB.verify(ECs,pk,ub64(v.sig),new TextEncoder().encode(v.txt))}catch(e){}
  if(ok){LV.lkT=o.t;LV.lkMsg={txt:v.txt,sig:v.sig};const was=!!LV.locked;LV.locked=(o.off||[]).includes(LV.id);save();if(was!==LV.locked)applyLock()}}}
function applyLock(){let o=$('lockov');
 if(LV.locked){if(!o){o=document.createElement('div');o.id='lockov';o.className='lockov';document.body.appendChild(o)}o.innerHTML='<p>Rakendus ei ole praegu kasutatav.</p>';
  try{if(NAT&&NAT.isRunning())NAT.stop()}catch(e){}try{if(st.sess)endWork()}catch(e){}}
 else if(o)o.remove();lvNative()}
setInterval(()=>{fbOpen();hello();if(OWN())lkPub()},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){fbOpen();fbProcess()}});
// tehtud lõikude sünk: sama raja tehtud märked liiguvad kõigi sama koodiga telefonide vahel
const pkey=(p,id)=>p.sid||p.builtin||id;
function doneSigOf(p,pid){const d={};for(const q of p.plan)if(p.done[q.o])d[q.s]=Math.max(d[q.s]||0,p.done[q.o]);const x={};for(const q of p.plan)if(p.xt&&p.xt[q.o])x[q.s]=[(p.xtra&&p.xtra[q.o])||0,p.xt[q.o]];const r={};for(const q of p.plan)if(p.rt&&p.rt[q.o])r[q.s]=[rndOf(p,q.o),p.rt[q.o]];return JSON.stringify([pkey(p,pid),p.rs||0,d,p.dz||{},x,r])}
const lvSigs={};function lvSnapAll(){if(!LV.on||LV.locked)return;for(const pid in st.plans){if(pid===st.cur)continue;const p=st.plans[pid];if(!p.plan)continue;const sig=doneSigOf(p,pid);if(lvSigs[pid]===undefined){lvSigs[pid]=sig;continue}if(lvSigs[pid]===sig)continue;lvSigs[pid]=sig;lvPubDone(sig).then(ok=>{if(!ok&&lvSigs[pid]===sig)lvSigs[pid]=''})}}
function lvPubDone(sig,pid){const[pk,rs,d,z,x,r]=JSON.parse(sig);return fbPut('d/'+fk(pk)+'/'+fk(LV.id),{id:LV.id,n:LV.name||'',pk,t:SV,j:JSON.stringify({pk,rs,d,z,x,r})})}
function doneSig(){const p=PL();if(!p)return'';return doneSigOf(p,st.cur)}
let lvSig=null,lvSnapT=0,lvPendSig=null,lvPendT=0;
function lvSnap(force){if(!LV.on||LV.locked)return;const sig=doneSig();if(!sig)return;const now=Date.now();
 if(!force){if(sig===lvSig)return;if(lvPendSig!==sig){lvPendSig=sig;lvPendT=now;return}if(now-lvPendT<1500)return}
 lvSig=sig;lvSnapT=Date.now();lvPubDone(sig).then(ok=>{if(!ok&&lvSig===sig)lvSig=null})}
function lvApply(m){const id=Object.keys(st.plans).find(k=>pkey(st.plans[k],k)===m.pk);if(!id)return false;const p=st.plans[id];if(!p.done)p.done={};if(!Array.isArray(p.plan))return false;let c=false;
 if((m.rs||0)<(p.rs||0))return false;
 if((m.rs||0)>(p.rs||0)){p.rs=m.rs;p.done={};delete p.by;delete p.dz;delete p.xtra;delete p.xt;delete p.rnd;delete p.rt;if(p.obs)p.obs=p.obs.filter(o=>!o.tmp||(+String(o.id).slice(1)||0)>m.rs);c=true;if(id===st.cur){st.trk=[];st.hits={};trkLine.setLatLngs([]);for(const k in samp)hClr(samp[k])}else for(const k in st.hits||{})if(k.startsWith(id+'|'))delete st.hits[k];delete oSamp[id]}
 for(const q of p.plan){const r=m.r&&m.r[q.s];if(Array.isArray(r)&&r[1]>((p.rt&&p.rt[q.o])||0)){(p.rt||(p.rt={}))[q.o]=r[1];if(rndOf(p,q.o)!==r[0]){(p.rnd||(p.rnd={}))[q.o]=r[0];c=true}}}
 const Z=p.dz||(p.dz={}),mz=m.z||{};
 for(const s in mz){const r=mz[s];if(!Z[s]||r[1]>Z[s][1]){Z[s]=r;for(const q of p.plan)if(String(q.s)===s&&(p.done[q.o]||0)>r[0]){p.done[q.o]=r[0];if(!r[0]&&p.by)delete p.by[q.o];c=true}}}
 for(const q of p.plan){let v=m.d&&m.d[q.s];if(v&&Z[q.s]&&!(mz[q.s]&&mz[q.s][1]>=Z[q.s][1]))v=Math.min(v,Z[q.s][0]);if(v&&(p.done[q.o]||0)<Math.min(v,q.k)){p.done[q.o]=Math.min(v,q.k);(p.by||(p.by={}))[q.o]=m.n?decodeURIComponent(m.n):'kolleeg';c=true}}
 for(const q of p.plan){const r=m.x&&m.x[q.s];if(Array.isArray(r)&&r[1]>((p.xt&&p.xt[q.o])||0)){(p.xt||(p.xt={}))[q.o]=r[1];const P2=p.xtra||(p.xtra={});if((P2[q.o]||0)!==r[0]){if(r[0])P2[q.o]=r[0];else delete P2[q.o];c=true}}}
 if(c)delete oSamp[id];
 return c&&id===st.cur?true:(c&&save(),false)}
setInterval(()=>{if(!document.hidden)lvSnap()},1000);
// raja muudatuste sünk (lõigud, alad, nimed, järjekord, takistused): uuem muudatus võidab, kustutamised liiguvad ka
const hsh=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33+s.charCodeAt(i))|0;return h};
function ents(p){const E={},S=segStore(p);for(const k in S)E['s:'+k]=S[k];for(const o of (p.obs||[]))E['o:'+o.id]=o;E.meta={name:p.name,plan:p.plan.map(q=>q.dir?{o:q.o,s:q.s,k:q.k,t:q.t||'',dir:q.dir}:{o:q.o,s:q.s,k:q.k,t:q.t||''})};return E}
// iga tänav nimekirjas jätab meelde, millal see lisati ja millal kustutati – nii ei too teise telefoni hilisem muudatus kustutatud tänavat tagasi
const qk=q=>q.o+'|'+q.s;
function qTrack(p){const cur=p.plan.map(qk);p.qt=p.qt||{};p.qg=p.qg||{};if(!p.qset){p.qset=cur;return}const old=new Set(p.qset),cs=new Set(cur),now=Date.now();
 for(const k of cur)if(!old.has(k))p.qt[k]=now;for(const k of p.qset)if(!cs.has(k))p.qg[k]=now;p.qset=cur}
function track(p){qTrack(p);const E=ents(p),first=!p.eh;let ch=false;if(first){p.eh={};p.eu={};p.gone={}}
 for(const k in E){const h=hsh(JSON.stringify(E[k]));if(p.eh[k]!==h){p.eh[k]=h;p.eu[k]=first?0:Date.now();delete p.gone[k];if(!first)ch=true}}
 for(const k in p.eh)if(!(k in E)){delete p.eh[k];delete p.eu[k];p.gone[k]=Date.now();ch=true}
 if(first)save();return ch}
let lvPlanT={},plDeb=null;
function lvPubPlan(p,pid,force){if(!LV.on||LV.locked)return;lvPlanT[pid]=Date.now();const body=JSON.stringify({E:ents(p),eu:p.eu,gone:p.gone,qt:p.qt||{},qg:p.qg||{}}),h=hsh(body);const F=st.fbp||(st.fbp={});if(!force&&F[pid]===h)return;F[pid]=h;save();const pk=pkey(p,pid);
 fbPut('p/'+fk(pk)+'/'+fk(LV.id),{id:LV.id,n:LV.name||'',pk,t:SV,j:body}).then(ok=>{if(!ok&&F[pid]===h){delete F[pid];lvPlanT[pid]=Date.now()-10*60e3+15000}})}
function lvPlanTick(){const p=PL(),pid=st.cur;
 if(p&&!cutP&&!mergeP&&track(p)){save();clearTimeout(plDeb);plDeb=setTimeout(()=>{if(st.plans[pid])lvPubPlan(st.plans[pid],pid)},5000);return}
 if(!LV.on||LV.locked)return;
 // kõik rajad saadetakse kohe käivitamisel ja siis iga 10 min tagant (üks rada korraga), et teine telefon saaks ka vanemad muudatused
 for(const id in st.plans){if(Date.now()-(lvPlanT[id]||0)>10*60e3){const q=st.plans[id];if(!q.eh)track(q);lvPubPlan(q,id);break}}}
setInterval(()=>{if(!document.hidden)lvPlanTick()},3000);
function lvRecvPlanR(R,d){
 if(!R||!R.E||!R.E.meta)return;
 let id=Object.keys(st.plans).find(k=>pkey(st.plans[k],k)===d.pk);
 if(!id){if((st.delPk||[]).includes(d.pk))return;id=/^p\d+$/.test(d.pk)&&!st.plans[d.pk]?d.pk:'p'+Date.now();st.plans[id]={name:R.E.meta.name||'Rada',segs:{},plan:[],done:{},obs:[]};if(id!==d.pk)st.plans[id].sid=d.pk;track(st.plans[id])}
 const p=st.plans[id];if(lvMerge(p,id,R)){const who=decodeURIComponent(d.n||'')||'Kolleeg';toast(`🔄 ${who} muutis rada „${p.name}“`);planSelect()}}
function lvMerge(p,pid,R){if(!p.eh)track(p);const S=segStore(p),eu=R.eu||{};let ch=false;
 const bySeg={};for(const q of p.plan)if(p.done[q.o])bySeg[q.s]=Math.max(bySeg[q.s]||0,p.done[q.o]);
 const set=(k,v)=>{if(k==='meta'){if(v.name)p.name=v.name;p.plan=v.plan.map(q=>Object.assign({},q))}else if(k.startsWith('s:'))S[k.slice(2)]=v;else if(k.startsWith('o:')){p.obs=p.obs||[];const i=p.obs.findIndex(o=>'o:'+o.id===k);if(i>=0)p.obs[i]=v;else p.obs.push(v)}};
 const del=k=>{if(k.startsWith('s:'))delete S[k.slice(2)];else if(k.startsWith('o:'))p.obs=(p.obs||[]).filter(o=>'o:'+o.id!==k)};
 for(const k in (R.gone||{})){const t=R.gone[k];if(k in p.eh){if(t>(p.eu[k]||0)){del(k);delete p.eh[k];delete p.eu[k];p.gone[k]=t;ch=true}}else p.gone[k]=Math.max(p.gone[k]||0,t)}
 for(const k in R.E){const ru=eu[k]||0,has=k in p.eh;if(has?ru>(p.eu[k]||0):!(k in p.gone&&p.gone[k]>=ru)){const v=R.E[k];set(k,v);p.eh[k]=hsh(JSON.stringify(k==='meta'?{name:p.name,plan:p.plan}:v));p.eu[k]=ru;delete p.gone[k];ch=true}}
 if(R.qt||R.qg){const QT=p.qt||(p.qt={}),QG=p.qg||(p.qg={});
  for(const k in (R.qt||{}))QT[k]=Math.max(QT[k]||0,R.qt[k]);for(const k in (R.qg||{}))QG[k]=Math.max(QG[k]||0,R.qg[k]);
  const keep=p.plan.filter(q=>!((QG[qk(q)]||0)>(QT[qk(q)]||0))),have=new Set(keep.map(qk)),rp=(R.E&&R.E.meta&&R.E.meta.plan)||[];
  for(let i=0;i<rp.length;i++){const q=rp[i],k=qk(q);if(have.has(k)||!((QT[k]||0)>0&&(QT[k]||0)>(QG[k]||0)))continue;
   let at=keep.length;for(let j=i-1;j>=0;j--){const x=keep.findIndex(z=>qk(z)===qk(rp[j]));if(x>=0){at=x+1;break}}keep.splice(at,0,Object.assign({},q));have.add(k)}
  if(keep.length!==p.plan.length||keep.some((q,i)=>qk(q)!==qk(p.plan[i]))){p.plan=keep;ch=true}}
 if(!ch){if(p.qset)p.qset=p.plan.map(qk);return false}
 const all=p.builtin?Object.assign({},BUILTIN[p.builtin].segs,p.extra||{}):(p.segs||{});
 p.plan=p.plan.filter(q=>all[q.s]);const used=new Set(p.plan.map(q=>String(q.s)));let mo=Math.max(0,...p.plan.map(q=>q.o));
 for(const k in S)if(!used.has(String(k))&&!(p.builtin&&BUILTIN[p.builtin].segs[k])&&!S[k].off&&!S[k].hide)p.plan.push({o:++mo,s:k,k:1,t:''});
 p.done={};for(const q of p.plan)if(bySeg[q.s])p.done[q.o]=Math.min(bySeg[q.s],q.k);
 p.qset=p.plan.map(qk);
 if(pid===st.cur){if(sel&&!p.plan.includes(sel))sel=null;eSnap=null;showEund();buildSamp();render()}
 save();return true}
const toastEl=document.createElement('div');toastEl.className='toast';document.body.appendChild(toastEl);let toastT=null;
function toast(t){toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastEl.classList.remove('on'),4500)}
// lähim tegemata lõik
function nearestTodo(){if(!me){ask('Asukoht puudub','Lülita GPS sisse (📍), siis saan leida lähima tegemata lõigu.',null);return}
 const S=SG(),cl=Math.cos(me[0]*Math.PI/180);let best=null,bd=1e18;
 for(const p of plan()){if(stat(p)==='done')continue;const g=S[p.s]&&S[p.s].g;if(!g||!g.length)continue;for(const q of g){const dx=(q[1]-me[1])*cl,dy=q[0]-me[0],dd=dx*dx+dy*dy;if(dd<bd){bd=dd;best=p}}}
 if(!best){ask('Kõik tehtud','Sellel rajal pole kaardil ühtegi tegemata lõiku.',null);return}
 sel=best;follow=false;$('bf').classList.remove('on');render();focus(best)}

// ---------- start ----------
planSelect();buildSamp();
if(NAT&&NAT.isRunning())window.nativeGps('on');
applyLock();if(!LV.name&&!LV.on&&!LV.asked){LV.asked=1;save();setTimeout(()=>{$('blv').click()},600)}
render();fitPlan();autoFind();lvNative();lvDraw();lvFetch();
}

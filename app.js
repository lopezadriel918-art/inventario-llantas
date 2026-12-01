'use strict';
const VERSION='2.1.1';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- Reglas de llantas ---------- */
const BRANDS=['michelin','bridgestone','goodyear','pirelli','continental','firestone','hankook','yokohama','toyo','bfgoodrich','bf goodrich','kumho','general','dunlop','falken','nexen','sumitomo','cooper','euzkadi','tornel','westlake','triangle','linglong','maxxis','nitto','kelly','uniroyal','laufenn','sailun','goodride','kenda','double coin','chaoyang','aeolus','hercules','mirage','ovation','atlas','landsail','kapsen','roadmaster','ironman','dextero','jk tyre','mastercraft','achilles','federal','gt radial','giti','marshal','zeta','winrun','haida','three-a','rapid','fortune','arisun','roadx','delinte','blackhawk','sunfull','wanli','austone','comforser','lassa','petlas','vredestein','barum','fullrun','aptany','nankang','gremax','joyroad','annaite','doublestar','zmax','tracmax','hifly','minerva','davanti','nereus'];
const PISOS=['Nueva','90%','80%','70%','60%','50%','40%','30%','20%','Lisa','?'];
const NUM={un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,'dieciséis':16,veinte:20};
const title=s=>String(s||'').trim().toLowerCase().replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase());
function findSizes(t){
  const s=' '+String(t).toUpperCase().replace(/,/g,'.')+' ',out=[];
  const pats=[
    [/(P|LT)?\s?(\d{3})\s*[\/\s-]\s*(\d{2})\s*(?:Z?R|-|\/)?\s*(\d{2}(?:\.5)?)(?!\d)/g,m=>(m[1]||'')+m[2]+'/'+m[3]+'R'+m[4]],
    [/(\d{2})\s*[X×]\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:R|-)?\s*(\d{2})(?!\d)/g,m=>m[1]+'x'+m[2]+'R'+m[3]],
    [/(?<!\d)(\d{2}(?:\.\d{2})?)\s*R\s*(22\.5|24\.5|19\.5|17\.5)(?!\d)/g,m=>m[1]+'R'+m[2]]];
  for(const [re,f] of pats){let m;while((m=re.exec(s))){const w=+(m[2]||0);if(f===pats[0][1]&&(w<125||w>395))continue;if(!out.some(o=>m.index<o.end&&m.index+m[0].length>o.start))out.push({start:m.index,end:m.index+m[0].length,medida:f(m)})}}
  return out.sort((a,b)=>a.start-b.start).map(o=>({...o,src:s}));
}
const RINES=[12,13,14,15,16,17,17.5,18,19,19.5,20,21,22,22.5,24,24.5];
// Para la cámara en vivo: solo medidas que existen de verdad, para no agregar lecturas falsas
function plausible(m){const a=m.match(/^(?:P|LT)?(\d{3})\/(\d{2})R([\d.]+)$/);if(!a)return true;const w=+a[1],p=+a[2],r=+a[3];return w%10===5&&w>=145&&w<=335&&p%5===0&&p>=25&&p<=85&&RINES.includes(r)}
const normMedida=m=>{const f=findSizes(m||'');return f.length?f[0].medida:String(m||'').trim().toUpperCase()};
function brandIn(t){const l=' '+String(t).toLowerCase().replace(/[.,;]/g,' ')+' ';let best='';for(const b of BRANDS)if(l.includes(' '+b+' ')&&b.length>best.length)best=b;return best?(best.replace(' ','')==='bfgoodrich'?'BFGoodrich':title(best)):''}
function qtyIn(t){const u=String(t).toUpperCase();let m=u.match(/(?:\bX|\bPOR|\*)\s*(\d{1,4})\b/)||u.match(/\b(\d{1,4})\s*(?:PIEZAS?|PZAS?|PZ|LLANTAS?|UNIDADES?|U)\b/);if(m)return +m[1];
  m=String(t).toLowerCase().match(/\b(un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|dieciséis|veinte)\b/);return m?NUM[m[1]]:0}
function normPiso(p){
  if(p==null)return'?';const s=String(p).toLowerCase().trim();if(!s)return'?';
  if(/nuev|etiquet|100/.test(s))return'Nueva';if(/lis|pel[oó]n|calv|^0\s*%/.test(s))return'Lisa';
  if(/semi/.test(s))return'80%';if(/media/.test(s))return'50%';if(/baj/.test(s))return'30%';
  const n=s.match(/(\d{1,3})/);if(n){const v=Math.round(Math.min(90,Math.max(20,+n[1]))/10)*10;return v+'%'}
  return'?';
}
function pisoIn(t){const l=String(t).toLowerCase();const m=l.match(/\b(\d{2})\s*%|\b(nuevas?|seminuevas?|media vida|lisas?|bajas?|pel[oó]nas?)\b/);return m?normPiso(m[0]):'?'}
function parseText(t,ubicDef){
  const f=findSizes(t);if(!f.length)return[];const s=f[0].src;
  return f.map((o,i)=>{const seg=(i===0?s.slice(0,o.start):'')+' '+s.slice(o.end,i+1<f.length?f[i+1].start:s.length);
    return{medida:o.medida,marca:brandIn(seg),cantidad:Math.max(1,qtyIn(seg)||1),piso:pisoIn(seg),ubic:ubicDef}});
}
const keyOf=(m,b,p,u,mo)=>[m,b||'-',mo||'-',p||'?',u||'-'].join('|').toLowerCase();
const normModelo=x=>String(x||'').trim().toUpperCase();

/* ---------- Estado ---------- */
let inv=LS.get('llantas.inv',{});
{const n={};for(const v of Object.values(inv))if(v&&v.medida){const id=keyOf(v.medida,v.marca,v.piso,v.ubic,v.modelo);if(n[id])n[id].cantidad+=+v.cantidad||0;else n[id]={...v,modelo:v.modelo||''}}inv=n}
let undoStack=[];let pend=[];let pendNote='';let pendTitle='';let q='';
const sUbic=$('#sUbic'),sMarca=$('#sMarca');sUbic.value=LS.get('llantas.ubic','');sMarca.value=LS.get('llantas.marca','');
sUbic.addEventListener('change',()=>LS.set('llantas.ubic',sUbic.value.trim()));
sMarca.addEventListener('change',()=>LS.set('llantas.marca',sMarca.value.trim()));
const curUbic=()=>sUbic.value.trim();
$('#key').value=LS.get('llantas.key','');$('#model').value=LS.get('llantas.model','claude-sonnet-5-5');
$('#key').addEventListener('change',e=>{LS.set('llantas.key',e.target.value.trim());updQueue()});
$('#model').addEventListener('change',e=>LS.set('llantas.model',e.target.value));
$('#ver').textContent='Versión '+VERSION;
const save=()=>LS.set('llantas.inv',inv);

function put(id,item){if(item)inv[id]=item;else delete inv[id]}
function apply(items,silent){
  const step=[];let total=0;const lines=[];
  for(const it of items){const medida=normMedida(it.medida);if(!medida)continue;
    const marca=normMarca(it.marca),modelo=normModelo(it.modelo),piso=normPiso(it.piso),ubic=String(it.ubic||'').trim(),n=Math.max(1,Math.round(+it.cantidad||1));
    const id=keyOf(medida,marca,piso,ubic,modelo);const prev=inv[id]?{...inv[id]}:null;step.push({id,prev});
    put(id,{medida,marca,modelo,piso,ubic,cantidad:(prev?prev.cantidad:0)+n,t:Date.now()});total+=n;lines.push(n+' × '+medida+(marca?' '+marca:'')+(modelo?' '+modelo:''));
  }
  if(!step.length)return 0;
  undoStack.push(step);if(undoStack.length>60)undoStack.shift();save();render();
  if(!silent)showOk(total,lines);return step.length;
}
function undo(){const step=undoStack.pop();if(!step)return;for(const {id,prev} of [...step].reverse())put(id,prev);save();render();toast('Se deshizo el último cambio')}
function change(id,d){const v=inv[id];if(!v)return;undoStack.push([{id,prev:{...v}}]);put(id,{...v,cantidad:Math.max(0,v.cantidad+d),t:Date.now()});save();render()}

let okT;function showOk(total,lines){
  $('#okT').textContent=total+(total===1?' pieza':' piezas')+(lines.length<=4?' — '+lines.join(', '):' en '+lines.length+' renglones');
  $('#ok').hidden=false;clearTimeout(okT);okT=setTimeout(()=>{$('#ok').hidden=true;toast('Listo',true)},1500);
}
$('#ok').onclick=()=>{$('#ok').hidden=true};
let tT;function toast(t,u){$('#toastT').textContent=t;$('#toastU').hidden=!u;$('#toast').hidden=false;clearTimeout(tT);tT=setTimeout(()=>$('#toast').hidden=true,4000)}
$('#toastU').onclick=()=>{undo()};

/* ---------- Lista: ordenada por medida, sumando todos los lugares ---------- */
const nums=m=>(String(m).match(/\d+(?:\.\d+)?/g)||[]).map(Number);
function cmpMed(a,b){const x=nums(a),y=nums(b);const rx=x.length>=3?x[2]:x[1]||0,ry=y.length>=3?y[2]:y[1]||0;return rx-ry||(x[0]||0)-(y[0]||0)||(x[1]||0)-(y[1]||0)||a.localeCompare(b)}
const pisoOrd=p=>{const i=PISOS.indexOf(p);return i<0?99:i};
function render(){
  const all=Object.entries(inv);
  const k=q.trim().toLowerCase().replace(/[\s\/r]/g,'');
  const vis=all.filter(([,v])=>!k||(v.medida+v.marca+(v.modelo||'')+v.ubic+v.piso).toLowerCase().replace(/[\s\/r]/g,'').includes(k));
  const pz=all.reduce((s,[,v])=>s+(+v.cantidad||0),0),md=new Set(all.filter(([,v])=>v.cantidad>0).map(([,v])=>v.medida)).size;
  $('#sum').textContent=pz+(pz===1?' pieza':' piezas')+' · '+md+(md===1?' medida':' medidas');
  const groups=new Map();for(const e of vis){const m=e[1].medida;if(!groups.has(m))groups.set(m,[]);groups.get(m).push(e)}
  const meds=[...groups.keys()].sort(cmpMed);
  $('#list').innerHTML=meds.length?meds.map(m=>{const rows=groups.get(m).sort(([,a],[,b])=>(a.marca||'').localeCompare(b.marca||'')||(a.modelo||'').localeCompare(b.modelo||'')||pisoOrd(a.piso)-pisoOrd(b.piso)||(a.ubic||'').localeCompare(b.ubic||''));
    const tot=rows.reduce((s,[,v])=>s+v.cantidad,0);
    return `<div class="grp"><div class="gh"><b>${esc(m)}</b><span>${tot} ${tot===1?'pieza':'piezas'}</span></div>`+rows.map(([id,v])=>{
      const lab=[v.marca||'Sin marca',v.modelo,v.piso!=='?'?'piso '+v.piso:'',v.ubic].filter(Boolean).join(' · ');
      return `<div class="lr${v.cantidad>0?'':' zero'}" data-id="${esc(id)}"><span>${esc(lab)}</span>${v.cantidad>0?'':'<button class="x" data-a="del">Quitar</button>'}<div class="qty"><button data-a="dec" aria-label="Restar una">−</button><output>${esc(v.cantidad)}</output><button data-a="inc" aria-label="Sumar una">+</button></div></div>`}).join('')+'</div>'}).join('')
  :`<div class="empty">${all.length?'Nada coincide con la búsqueda.':'Aún no hay llantas. Toca Iniciar cámara.'}</div>`;
}
$('#list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=b.closest('.lr').dataset.id;const a=b.dataset.a;
  if(a==='inc')change(id,1);else if(a==='dec')change(id,-1);
  else if(a==='del'){undoStack.push([{id,prev:{...inv[id]}}]);put(id,null);save();render();toast('Renglón quitado',true)}});
$('#q').addEventListener('input',e=>{q=e.target.value;render()});

/* ---------- Revisión antes de agregar (importar, fotos) ---------- */
function pendShow(items,titleTxt,note){pend=items.map(x=>({...x,medida:normMedida(x.medida),marca:normMarca(x.marca),modelo:normModelo(x.modelo),piso:normPiso(x.piso),cantidad:Math.max(1,Math.round(+x.cantidad||1))}));pendTitle=titleTxt;pendNote=note||'';pendRender();$('#pend').scrollIntoView({behavior:'smooth',block:'start'})}
function pendRender(){
  const el=$('#pend');el.hidden=false;
  el.innerHTML=`<h2>${esc(pend.length?pendTitle:(pendTitle.endsWith('…')?pendTitle:'No se encontró ninguna medida'))}</h2>`+(pendNote?`<p class="pnote">${esc(pendNote)}</p>`:'')+
  pend.map((p,i)=>`<div class="pi${p.chk?' chk':''}" data-i="${i}"><input class="pm" value="${esc(p.medida)}" aria-label="Medida"><input class="pb" value="${esc(p.marca)}" placeholder="Marca" aria-label="Marca"><input class="pmo" value="${esc(p.modelo)}" placeholder="Modelo" aria-label="Modelo" style="grid-column:1/-1">
    <div class="meta"><select class="pp" aria-label="Piso">${PISOS.map(o=>`<option${o===p.piso?' selected':''} value="${o}">${o==='?'?'Piso ?':'Piso '+o}</option>`).join('')}</select>
    <div class="qty"><button data-a="pdec" aria-label="Restar">−</button><output>${esc(p.cantidad)}</output><button data-a="pinc" aria-label="Sumar">+</button></div><button class="x" data-a="prm">Quitar</button>
    <span class="tag">${esc(p.ubic||'Sin lugar')}${p.iguales?' · '+esc(p.iguales)+' iguales sin etiqueta':''}</span></div></div>`).join('')+
  (pend.some(p=>p.chk)?'<p class="pnote">Las marcadas en rojo no se leyeron seguras: revísalas.</p>':'')+
  `<div class="prow">${pend.length?'<button class="go" data-a="padd">Agregar '+pend.reduce((s,p)=>s+p.cantidad,0)+' piezas</button>':''}<button data-a="pclose">${pend.length?'Descartar':'Cerrar'}</button></div>`;
}
$('#pend').addEventListener('change',e=>{const r=e.target.closest('.pi');if(!r)return;const p=pend[+r.dataset.i];
  if(e.target.classList.contains('pm'))p.medida=normMedida(e.target.value);else if(e.target.classList.contains('pb'))p.marca=normMarca(e.target.value);else if(e.target.classList.contains('pmo'))p.modelo=normModelo(e.target.value);else if(e.target.classList.contains('pp'))p.piso=e.target.value;p.chk=false;pendRender()});
$('#pend').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(a==='pclose'){pend=[];$('#pend').hidden=true;return}
  if(a==='padd'){const items=pend;pend=[];$('#pend').hidden=true;apply(items);return}
  const r=b.closest('.pi');if(!r)return;const i=+r.dataset.i;
  if(a==='pinc')pend[i].cantidad++;else if(a==='pdec')pend[i].cantidad=Math.max(1,pend[i].cantidad-1);else if(a==='prm')pend.splice(i,1);
  pendRender()});

/* ---------- Agregar a mano, con sugerencias ---------- */
$('#form').addEventListener('submit',e=>{e.preventDefault();const t=$('#fMed').value.trim();if(!t)return;
  const items=parseText(t,curUbic());
  if(!items.length){toast('No encontré una medida. Ejemplo: 205/55R16');return}
  const mar=$('#fMar').value.trim(),mod=$('#fMod').value.trim(),n=Math.round(+$('#fN').value||0);
  for(const it of items){if(mar)it.marca=mar;if(mod)it.modelo=mod;if(n>1||items.length===1&&n>=1&&it.cantidad===1)it.cantidad=Math.max(1,n)}
  apply(items);$('#fMed').value='';$('#fN').value='1'});
$('#man').onclick=()=>{$('#mas').open=true;$('#fMed').focus();$('#form').scrollIntoView({behavior:'smooth',block:'center'})};

/* ---------- Lector dentro del teléfono (sin internet) ---------- */
let ocrWorker=null,ocrP=null;
function loadScript(src){return new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s)})}
async function makeWorker(wl){if(!window.Tesseract)await loadScript('vendor/tesseract.min.js');
  const w=await Tesseract.createWorker('eng',1,{workerPath:'vendor/worker.min.js',corePath:'vendor/core',langPath:'vendor/lang',workerBlobURL:false,gzip:true,cacheMethod:'none'});
  await w.setParameters({tessedit_char_whitelist:wl,tessedit_pageseg_mode:'11'});return w}
function getOcr(){return ocrP||(ocrP=makeWorker('0123456789/RLTPZXrx.- ').then(w=>ocrWorker=w).catch(e=>{ocrP=null;throw e}))}
// Segundo lector, solo letras, para la marca; corre al mismo tiempo que el de medidas
let brandW=null,brandP=null;
function getBrandOcr(){return brandP||(brandP=makeWorker('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/- ').then(w=>brandW=w).catch(()=>{brandP=null;return null}))}
const BR=[...new Map(BRANDS.map(b=>[b.replace(/[^a-z]/g,'').toUpperCase(),b.replace(/\s/g,'')==='bfgoodrich'?'BFGoodrich':title(b)])).entries()];
function lev1(a,b){if(a===b)return 0;const la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return 9;let i=0;while(i<la&&i<lb&&a[i]===b[i])i++;
  if(la===lb)return a.slice(i+1)===b.slice(i+1)?1:9;const [x,y]=la>lb?[a,b]:[b,a];return x.slice(i+1)===y.slice(i)?1:9}
const MODELS=['Primacy','Energy','Pilot Sport','Defender','Agilis','Latitude','CrossClimate','Turanza','Potenza','Ecopia','Dueler','Alenza','Blizzak','Assurance','Wrangler','Eagle','EfficientGrip','Direction','Cinturato','Scorpion','PZero','Chrono','PowerContact','PremiumContact','CrossContact','ExtremeContact','ProContact','SportContact','VanContact','Kinergy','Ventus','Dynapro','Optimo','Vantra','Proxes','Open Country','Solus','Ecsta','Crugen','Road Venture','Destination','Firehawk','Transforce','Altimax','Grabber','Geolandar','Advan','BluEarth','Avid','Ziex','Azenis','Wildpeak','Sincera','Nblue','Nfera','Roadian','Advantage','Trail Terrain','Mud Terrain','All Terrain','Astral','Americana','Direccional','Eurodrive','Discoverer','Zeon','Evolution','Trailcutter','Bravo','Premitra','Victra','Razr','Bighorn','Crosswind','Dimax','Rivera','Atrezzo','Terramax','Commercio','Catchfors','Catchgre','Rotalla','Setula','Enviro','Supermax','Scorpion Verde','Kelly Edge','Weatherready','Duratrac','Excellence','Fortera','Cargo','Marathon','Sport Maxx','Grandtrek','Enasave','Wintrac','Sportrac','Ultrac','Comtrac','Quatrac'];
const MO=[...new Map(MODELS.map(m=>[m.replace(/[^a-z]/gi,'').toUpperCase(),m.toUpperCase()])).entries()];
function modelFuzzy(text){const tk=String(text).toUpperCase().split(/[^A-Z]+/).filter(Boolean);const c=tk.filter(t=>t.length>=4);for(let i=0;i+1<tk.length;i++)c.push(tk[i]+tk[i+1]);
  let best=null;for(const t of c)for(const [B,name] of MO){const d=t===B?0:(B.length>=7?lev1(t,B):9);if(d<=1&&(!best||d<best.d||(d===best.d&&B.length>best.l)))best={d,name,l:B.length}}return best?best.name:''}
// Catálogo grande (marcas, modelos por marca y medidas), se carga de catalogo.json
let CAT={},CATALL=null;const catTok={};
const normMarca=x=>{const k=String(x||'').replace(/[^a-z]/gi,'').toUpperCase();const e=k&&BR.find(b=>b[0]===k);return e?e[1]:title(x)};
function modelFromCat(text,brand){const ms=CAT[brand];if(!ms)return'';
  const tk=new Set(String(text).toUpperCase().split(/[^A-Z0-9]+/).filter(t=>t.length>=2));if(!tk.size)return'';
  let best=null;for(const m of ms){const mt=m.split(/[^A-Z0-9]+/).filter(Boolean);let n=0,strong=false;
    for(const t of mt){let hit=tk.has(t);if(!hit&&t.length>=7)for(const x of tk)if(lev1(x,t)<=1){hit=true;break}
      if(hit){n++;if(t.length>=5&&/^[A-Z]+$/.test(t))strong=true}}
    if(!strong)continue;const sc=n*2-(mt.length-n);if(!best||sc>best.sc||(sc===best.sc&&m.length<best.m.length))best={sc,m}}
  return best?best.m:''}
function isModelTok(t,brand){if(!CAT[brand])return false;const c=catTok[brand]||(catTok[brand]=new Set(CAT[brand].flatMap(m=>m.split(/[^A-Z0-9]+/)).filter(x=>x.length>=4)));return c.has(t)}
// Marca tolerando una letra mal leída (solo en marcas de 6+ letras)
function brandFuzzy(text){const tk=String(text).toUpperCase().split(/[^A-Z]+/).filter(Boolean);const c=tk.filter(t=>t.length>=4);for(let i=0;i+1<tk.length;i++)c.push(tk[i]+tk[i+1]);
  let best=null;for(const t of c)for(const [B,name] of BR){const d=t===B?0:(B.length>=6?lev1(t,B):9);if(d<=1&&(!best||d<best.d||(d===best.d&&B.length>best.l)))best={d,name,l:B.length}}return best?best.name:''}
// Recorta, pasa a grises, estira el contraste (y opcionalmente invierte) para letras grabadas en hule
function prep(src,sx,sy,sw,sh,invert,angle=0,max=1200){const k=Math.min(1,max/Math.max(sw,sh));const w=Math.max(8,Math.round(sw*k)),h=Math.max(8,Math.round(sh*k));
  const c=document.createElement('canvas');const rot=angle%180!==0;c.width=rot?h:w;c.height=rot?w:h;const x=c.getContext('2d',{willReadFrequently:true});
  x.translate(c.width/2,c.height/2);x.rotate(angle*Math.PI/180);x.drawImage(src,sx,sy,sw,sh,-w/2,-h/2,w,h);x.setTransform(1,0,0,1,0,0);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data,hist=new Uint32Array(256),g=new Uint8Array(p.length/4);
  for(let i=0,j=0;i<p.length;i+=4,j++){const v=(p[i]*.3+p[i+1]*.59+p[i+2]*.11)|0;g[j]=v;hist[v]++}
  let lo=0,hi=255,acc=0;const n=g.length;for(let v=0;v<256;v++){acc+=hist[v];if(acc>n*.02){lo=v;break}}acc=0;for(let v=255;v>=0;v--){acc+=hist[v];if(acc>n*.02){hi=v;break}}
  const sc=255/Math.max(1,hi-lo);for(let i=0,j=0;i<p.length;i+=4,j++){let v=Math.max(0,Math.min(255,(g[j]-lo)*sc));if(invert)v=255-v;p[i]=p[i+1]=p[i+2]=v}
  x.putImageData(d,0,0);return c}
async function ocrBlob(blob){const w=await getOcr();const bmp=await createImageBitmap(blob);let all='';
  for(const [iv,ang] of [[false,0],[true,0],[false,180],[true,180],[false,90],[false,-90]]){const {data}=await w.recognize(prep(bmp,0,0,bmp.width,bmp.height,iv,ang));all+=' '+data.text;if(findSizes(all).length)break}
  return all}

/* ---------- Cámara en vivo: 1) marca  2) modelo  3) medida  4) cantidad ---------- */
const scan=$('#scan'),vid=$('#vid'),sModelo=$('#sModelo'),sWords=$('#sWords');
sModelo.value=LS.get('llantas.modelo','');
let stream=null,track=null,running=false,torch=false,wake=null,actx=null;
let step='marca',mManual=false,moManual=false;
let cand=null,hits=0,miss=0,lastAdded=null,armed=true,lastId=null;
const curMarca=()=>normMarca(sMarca.value),curModelo=()=>normModelo(sModelo.value);
const STRICT=/\d{3}\s?\/\s?\d{2}\s?Z?R\s?\d{2}/;
const WR=[.02,.16,.96,.52];   // zona donde se leen marca y modelo (fracciones de la pantalla)
const SR=[.05,.35,.9,.3];     // recuadro de la medida
// Cuatro formas de leer: al derecho o al revés, letras claras u oscuras
const combo=i=>({rot:i>>1?180:0,inv:!!(i&1)});
const lookAlike=t=>String(t).toUpperCase().replace(/0/g,'O').replace(/1/g,'I').replace(/5/g,'S').replace(/8/g,'B');
const sSt=t=>{$('#sSt').textContent=t};
function updOk(){const b=$('#sOk');if(step==='marca')b.textContent=curMarca()?'Confirmar marca: '+curMarca():'Seguir sin marca';else if(step==='modelo')b.textContent=curModelo()?'Confirmar modelo: '+curModelo():'Seguir sin modelo'}
sMarca.addEventListener('input',()=>{mManual=true;updOk()});sModelo.addEventListener('input',()=>{moManual=true;updOk()});
function setStep(st){step=st;const w=st==='marca'||st==='modelo';scan.classList.toggle('s1',w);$('#sOk').hidden=!w;$('#sChg').hidden=st!=='medida';$('#sLast').hidden=true;$('#sQty').hidden=true;
  words=[];drawWords();
  if(st==='marca'){updOk();sSt('1. Toca la marca en la pantalla')}
  else if(st==='modelo'){updOk();sSt('2. Toca el modelo en la pantalla')}
  else{cand=null;hits=0;miss=0;lastAdded=null;armed=true;LS.set('llantas.marca',sMarca.value.trim());LS.set('llantas.modelo',sModelo.value.trim());sSt('3. Apunta a la medida')}}
function beep(){try{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=988;g.gain.value=.2;o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.13)}catch(e){}}
async function startScan(){
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('#cam').click();return}
  scan.hidden=false;step='foto';scan.classList.remove('s1');scan.classList.add('foto');for(const id of ['sOk','sChg','sLast','sQty'])$('#'+id).hidden=true;$('#sShot').hidden=false;updShot();sSt('Abriendo cámara…');
  $('#sFoto').hidden=true;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})}
  catch(e){scan.hidden=true;toast('No se pudo abrir la cámara. Da permiso de cámara, o toma una foto.');$('#cam').click();return}
  vid.srcObject=stream;try{await vid.play()}catch(e){}
  track=stream.getVideoTracks()[0];let caps={};try{caps=track.getCapabilities?track.getCapabilities():{}}catch(e){}
  $('#sTorch').hidden=!caps.torch;torch=false;
  try{wake=await navigator.wakeLock.request('screen')}catch(e){}
  if(scan.hidden)return;
  sSt('Encuadra la etiqueta completa');
}
function stopScan(){running=false;try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}stream=null;track=null;vid.srcObject=null;try{wake&&wake.release()}catch(e){}wake=null;scan.hidden=true;render();
  if(navigator.onLine&&LS.get('llantas.key','')&&queueN)readQueue()}
function frameRegion(fx,fy,fw,fh){const vw=vid.videoWidth,vh=vid.videoHeight,ew=vid.clientWidth,eh=vid.clientHeight;if(!vw||!ew)return null;
  const s=Math.max(ew/vw,eh/vh),visW=ew/s,visH=eh/s,ox=(vw-visW)/2,oy=(vh-visH)/2;return[ox+visW*fx,oy+visH*fy,visW*fw,visH*fh]}

/* Pasos 1 y 2: palabras que se ven en pantalla, para tocarlas */
let words=[],wordsT=0,wBest=0;const wSc=[0,0,0,0];let wPass=0,wRR=0;
function drawWords(){sWords.innerHTML=words.map((w,i)=>`<button data-i="${i}" class="${w.k?'k':''}" style="left:${(w.x*100).toFixed(1)}%;top:${(w.y*100).toFixed(1)}%;width:${(w.w*100).toFixed(1)}%;height:${(w.h*100).toFixed(1)}%"><span>${esc(w.t)}</span></button>`).join('')}
sWords.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const w=words[+b.dataset.i];if(!w)return;
  if(step==='marca'){sMarca.value=brandFuzzy(lookAlike(w.t))||normMarca(w.t);mManual=true}
  else if(step==='modelo'){const cur=moManual?curModelo().split(/\s+/).filter(Boolean):[];const k=cur.indexOf(w.t);if(k>=0)cur.splice(k,1);else cur.push(w.t);sModelo.value=cur.join(' ');moManual=true}
  updOk();beep()});
async function wordsLoop(){
  const w=await getBrandOcr();if(!w){if(step==='marca')sSt('Escribe la marca arriba y confirma');return}
  while(running){
    const on=step==='marca'||step==='modelo';const r=on&&frameRegion(...WR);
    if(!r){await sleep(150);continue}
    try{
      let ci=wBest;if(wPass++%3===2||!wSc[wBest]){wRR=(wRR+1)%4;ci=wRR}
      const {rot,inv:iv}=combo(ci);const c=prep(vid,r[0],r[1],r[2],r[3],iv,rot,900);const W=c.width,H=c.height;
      const {data}=await w.recognize(c);if(!running)break;if(step!=='marca'&&step!=='modelo')continue;
      const st=step,txt=lookAlike(data.text),bf=brandFuzzy(txt),mf=st==='modelo'?(modelFromCat(data.text,curMarca())||modelFuzzy(txt)):'';
      const ws=(data.words||[]).map(x=>({t:String(x.text).toUpperCase().replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g,''),c:x.confidence,b:x.bbox}))
        .filter(x=>x.b&&x.c>=55&&(x.t.length>=3||(st==='modelo'&&x.t.length>=1&&x.c>=75))).sort((a,b)=>b.c-a.c).slice(0,14);
      const score=ws.reduce((a,x)=>a+x.c*x.t.length,0)+(bf?2000:0)+(mf?1000:0);
      wSc[ci]=wSc[ci]?wSc[ci]*.5+score*.5:score;wBest=wSc.indexOf(Math.max(...wSc));
      if(ci===wBest&&ws.length){
        words=ws.map(x=>{let x0=x.b.x0/W,x1=x.b.x1/W,y0=x.b.y0/H,y1=x.b.y1/H;if(rot===180)[x0,x1,y0,y1]=[1-x1,1-x0,1-y1,1-y0];
          const lt=lookAlike(x.t);return{t:x.t,x:WR[0]+x0*WR[2],y:WR[1]+y0*WR[3],w:(x1-x0)*WR[2],h:(y1-y0)*WR[3],k:st==='marca'?!!brandFuzzy(lt):(isModelTok(x.t,curMarca())||!!modelFuzzy(lt))}});
        wordsT=Date.now();drawWords();
        if(st==='marca'&&bf&&!mManual&&document.activeElement!==sMarca&&sMarca.value!==bf){sMarca.value=bf;updOk()}
        if(st==='modelo'&&mf&&!moManual&&document.activeElement!==sModelo&&sModelo.value!==mf){sModelo.value=mf;updOk()}
      }else if(words.length&&Date.now()-wordsT>2500){words=[];drawWords()}
    }catch(e){}
    await sleep(20);
  }
}

/* Paso 3: la medida, dentro del recuadro, al derecho o al revés */
let sCi=0;
async function loop(){
  while(running){
    const r=step==='medida'&&frameRegion(...SR);
    if(!r){sCi=wBest&2;await sleep(150);continue}
    try{const {rot,inv:iv}=combo(sCi);const {data}=await ocrWorker.recognize(prep(vid,r[0],r[1],r[2],r[3],iv,rot,900));if(!running)break;
      if(step==='medida'){const m=findSizes(data.text).map(o=>o.medida).filter(plausible)[0];if(!m)sCi=(sCi+1)%4;handle(m,!!m&&STRICT.test(data.text.toUpperCase()))}}catch(e){}
    await sleep(20);
  }
}
function handle(m,sure){
  if(!m){miss++;if(miss>=6){cand=null;hits=0;armed=true;sSt(lastAdded?'Apunta a la siguiente medida':'3. Apunta a la medida')}return}
  miss=0;
  if(m===lastAdded&&!armed){sSt('Ya agregada. Pasa a la siguiente');return}
  if(cand===m)hits++;else{cand=m;hits=1}
  if(hits<2&&!sure){sSt('Leyendo '+m+'…');return}
  askQty(m);
}

/* Paso 4: elegir cuántas hay */
let qM=null,qN=1;
function updQ(){$('#qN').textContent=qN;$('#qAdd').textContent='Guardar × '+qN;document.querySelectorAll('#sQty .chips button').forEach(b=>b.classList.toggle('on',+b.dataset.n===qN))}
// Modo rápido: solo se guarda la foto de la etiqueta; Claude la lee después
let shotBlob=null;
function updShot(){$('#sShot').textContent=queueN?'Guardar etiqueta · llevas '+queueN:'Guardar etiqueta'}
$('#sShot').onclick=async()=>{if(!vid.videoWidth)return;try{vid.pause()}catch(e){}
  const c=document.createElement('canvas');const k=Math.min(1,1568/Math.max(vid.videoWidth,vid.videoHeight));c.width=Math.round(vid.videoWidth*k);c.height=Math.round(vid.videoHeight*k);c.getContext('2d').drawImage(vid,0,0,c.width,c.height);
  shotBlob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));beep();
  qN=1;step='cant';$('#sShot').hidden=true;$('#sQty').hidden=false;$('#sQtyT').textContent='Etiqueta capturada';updQ();sSt('¿Cuántas hay de esta?')};
async function endQty(add){if(step!=='cant')return;$('#sQty').hidden=true;$('#sShot').hidden=false;step='foto';try{vid.play()}catch(e){}
  const b=shotBlob;shotBlob=null;
  if(!add||!b){sSt('No se guardó. Encuadra la siguiente');return}
  try{await DB.add({id:Date.now()+'-'+Math.random().toString(36).slice(2,7),blob:b,ubic:curUbic(),qty:qN,t:Date.now()});await updQueue();updShot();
    scan.classList.add('hit');setTimeout(()=>scan.classList.remove('hit'),500);sSt('Guardada correctamente. Encuadra la siguiente')}
  catch(e){sSt('No se pudo guardar la foto')}}
$('#qMinus').onclick=()=>{qN=Math.max(1,qN-1);updQ()};$('#qPlus').onclick=()=>{qN++;updQ()};
$('#sQty .chips').addEventListener('click',e=>{const b=e.target.closest('button');if(b){qN=+b.dataset.n;updQ()}});
$('#qAdd').onclick=()=>endQty(true);$('#qCancel').onclick=()=>endQty(false);

function showLast(){const v=inv[lastId];if(!v){$('#sLast').hidden=true;return}$('#sLast').hidden=false;$('#sLastT').textContent=[v.medida,v.marca,v.modelo].filter(Boolean).join(' ')+' · llevas '+v.cantidad}
$('#start').onclick=startScan;$('#sEnd').onclick=stopScan;
$('#sOk').onclick=()=>{try{document.activeElement.blur()}catch(e){}setStep(step==='marca'?'modelo':'medida')};
$('#sChg').onclick=()=>{sMarca.value='';sModelo.value='';mManual=moManual=false;setStep('marca')};
$('#sPlus').onclick=()=>{if(lastId&&inv[lastId]){change(lastId,1);showLast();beep()}};
$('#sUndo').onclick=()=>{undo();$('#sLast').hidden=true;lastAdded=null;lastId=null;armed=true;sSt('3. Apunta a la medida')};
$('#sTorch').onclick=async()=>{try{torch=!torch;await track.applyConstraints({advanced:[{torch}]});$('#sTorch').textContent=torch?'Apagar linterna':'Linterna'}catch(e){$('#sTorch').hidden=true}};
$('#sFoto').onclick=async()=>{try{const c=document.createElement('canvas');const k=Math.min(1,1568/Math.max(vid.videoWidth,vid.videoHeight));c.width=vid.videoWidth*k;c.height=vid.videoHeight*k;c.getContext('2d').drawImage(vid,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));await DB.add({id:Date.now()+'-'+Math.random().toString(36).slice(2,7),blob,ubic:curUbic(),t:Date.now()});await updQueue();toast('Foto guardada para leer con Claude')}catch(e){toast('No se pudo guardar la foto')}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!scan.hidden)stopScan()});


/* ---------- Fotos guardadas (para Claude, cuando haya señal) ---------- */
const DB={db:null,async open(){if(this.db)return this.db;this.db=await new Promise((ok,ko)=>{const r=indexedDB.open('llantas',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});return this.db},
  async tx(mode,fn){const db=await this.open();return new Promise((ok,ko)=>{const t=db.transaction('fotos',mode);const s=t.objectStore('fotos');const r=fn(s);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>ko(t.error)})},
  add(o){return this.tx('readwrite',s=>s.put(o))},del(id){return this.tx('readwrite',s=>s.delete(id))},all(){return this.tx('readonly',s=>s.getAll())}};
let queueN=0;
async function updQueue(){try{queueN=(await DB.all()).length}catch(e){queueN=0}
  $('#queue').hidden=!queueN;const key=!!LS.get('llantas.key','');const on=navigator.onLine;
  $('#qT').textContent=queueN+(queueN===1?' etiqueta guardada':' etiquetas guardadas')+(on?(key?'':'. Pon la clave de Claude en Más opciones para leerlas solas, o mándalas al chat.'):'. Se leen cuando haya señal.');
  $('#qGo').hidden=!(on&&key);$('#qShare').hidden=key}
$('#qShare').onclick=async()=>{let recs=[];try{recs=(await DB.all()).slice(0,10)}catch(e){}
  const files=recs.map((r,i)=>new File([r.blob],'llanta-'+(i+1)+'_x'+(r.qty||1)+(r.ubic?'_'+r.ubic.replace(/[^\w]+/g,'-'):'')+'.jpg',{type:'image/jpeg'}));
  try{if(files.length&&navigator.canShare&&navigator.canShare({files})){await navigator.share({files});toast('Enviadas '+files.length+'. Cuando Claude te dé el archivo, impórtalo y vacía las fotos.')}else toast('Este teléfono no deja compartir fotos desde la app.')}catch(e){}};
$('#qClear').onclick=async e=>{const b=e.currentTarget;if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='¿Borrar fotos?';setTimeout(()=>{b.classList.remove('sure');b.textContent='Vaciar'},3000);return}
  b.classList.remove('sure');b.textContent='Vaciar';try{for(const r of await DB.all())await DB.del(r.id)}catch(_){}updQueue()};
async function toJpeg(file,max=1568){try{const bmp=await createImageBitmap(file);const k=Math.min(1,max/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.85))}catch(e){return file}}
// Respaldo si la cámara en vivo no abre: una foto normal
async function onPhoto(f){if(!f)return;const blob=await toJpeg(f);const ubic=curUbic();
  pendTitle='Leyendo la foto…';pend=[];pendNote='';pendRender();$('#pend').querySelector('.prow').hidden=true;
  const t=await ocrBlob(blob).catch(()=>'');const items=parseText(t,ubic).slice(0,1).map(x=>({...x,cantidad:1,marca:brandFuzzy(t)||sMarca.value,modelo:modelFuzzy(t)||sModelo.value,chk:true}));
  if(!items.length){try{await DB.add({id:Date.now()+'-f',blob,ubic,t:Date.now()});await updQueue()}catch(e){}}
  pendShow(items,'Revisa la medida',items.length?'':'No se pudo leer. La foto quedó guardada para leerla con Claude cuando haya señal.')}
$('#cam').addEventListener('change',e=>{onPhoto(e.target.files[0]);e.target.value=''});
$('#qGo').onclick=()=>readQueue();

/* ---------- Claude (opcional, con señal) ---------- */
const PROMPT_FOTO='Eres experto en llantas de una llantera en México. La foto es de la etiqueta o del costado de una llanta (o de varias) en una bodega, quizá con poca luz, flash, de cabeza o borrosa. Lee todo el texto de la etiqueta. Agrupa las llantas iguales (misma medida, marca y piso) y para cada grupo da: medida leída del costado (formatos 205/55R16, P215/65R15, LT265/75R16, 31x10.50R15, 11R22.5, 295/80R22.5; ignora índices de carga/velocidad y DOT), marca, modelo (nombre del diseño, p. ej. PRIMACY 4; "" si no se lee), cantidad (cuenta todas, incluso apiladas o parcialmente visibles), piso (vida de la banda: "Nueva" si tiene etiqueta, pelitos/rebabas o banda completa; si no "90%","80%","70%","60%","50%","40%","30%","20%" o "Lisa"; "?" si no se ve la banda), iguales (cuántas del grupo NO tienen etiqueta ni medida visible pero son claramente iguales a las que sí: mismo dibujo, ancho y rin), seguro (false si algún dígito de la medida es dudoso). No inventes medidas. Responde SOLO JSON: {"llantas":[{"medida":"205/55R16","marca":"Michelin","modelo":"PRIMACY 4","cantidad":4,"piso":"70%","iguales":2,"seguro":true}],"nota":"frase corta en español si algo no se leyó o cómo tomar mejor la foto"}';
const PROMPT_LISTA='Esta imagen es un inventario de llantas (lista en papel, pizarrón o pantalla). Extrae cada renglón. Responde SOLO JSON: {"llantas":[{"medida":"205/55R16","marca":"Michelin","modelo":"","cantidad":4,"piso":"?","ubic":""}],"nota":""}. Medida en formato 205/55R16. Si no hay cantidad pon 1. No inventes.';
const b64=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(b)});
async function claude(blobs,prompt){
  const key=LS.get('llantas.key','');if(!key)throw{code:'nokey'};
  const imgs=await Promise.all(blobs.map(b64));
  let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
    body:JSON.stringify({model:LS.get('llantas.model','claude-sonnet-5-5'),max_tokens:2000,messages:[{role:'user',content:[...imgs.map(d=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:d}})),{type:'text',text:prompt}]}]})})}
  catch(e){throw{code:'offline'}}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw{code:r.status===401?'badkey':r.status===429||r.status===529?'busy':r.status===400&&/credit|balance/i.test(j?.error?.message||'')?'credit':'error'}}
  const j=await r.json();const t=(j.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('');
  const a=t.indexOf('{'),z=t.lastIndexOf('}');if(a<0)throw{code:'json'};return JSON.parse(t.slice(a,z+1));
}
const ERR={nokey:'Falta la clave de Claude en Más opciones.',offline:'Sin señal. Las fotos quedan guardadas.',badkey:'La clave de Claude no es válida.',busy:'Claude está ocupado; intenta en un momento.',credit:'Tu cuenta de la API de Claude no tiene saldo.',json:'No se pudo interpretar la respuesta; intenta otra vez.',error:'No se pudo leer la foto; intenta otra vez.'};
let reading=false;
async function readQueue(){
  if(reading)return;reading=true;$('#qGo').disabled=true;
  let recs=[];try{recs=await DB.all()}catch(e){}
  const found=[],notes=[];let done=0,err='',stop=false,blank=0;
  pendTitle='Leyendo con Claude…';pend=[];pendNote='0 de '+recs.length;pendRender();$('#pend').querySelector('.prow').hidden=true;
  const run=async r=>{try{const j=await claude([r.blob],PROMPT_FOTO);const l=(Array.isArray(j&&j.llantas)?j.llantas:[]).filter(x=>x&&(x.medida||x.marca));
      if(!l.length){blank++;found.push({medida:'',marca:'',modelo:'',cantidad:r.qty||1,piso:'?',ubic:r.ubic,chk:true})}
      for(const x of l)found.push({medida:x.medida||'',marca:x.marca||'',modelo:x.modelo||'',cantidad:r.qty&&l.length===1?r.qty:x.cantidad,piso:x.piso,ubic:r.ubic,iguales:+x.iguales||0,chk:x.seguro===false||!x.medida});
      if(j&&j.nota&&!l.length)notes.push(String(j.nota));await DB.del(r.id);done++;
      const pn=$('#pend').querySelector('.pnote');if(pn)pn.textContent=done+' de '+recs.length;
    }catch(e){err=ERR[e&&e.code]||ERR.error;if(e&&['offline','badkey','credit','nokey'].includes(e.code))stop=true}};
  for(let i=0;i<recs.length&&!stop;i+=3)await Promise.all(recs.slice(i,i+3).map(run));
  reading=false;$('#qGo').disabled=false;await updQueue();
  pendShow(found,'Revisa y agrega',[err,blank?blank+(blank===1?' etiqueta no se pudo leer: escribe':' etiquetas no se pudieron leer: escribe')+' la medida en los renglones en rojo o quítalos.':''].filter(Boolean).join(' '));
}

/* ---------- Importar ---------- */
function rowsToItems(rows){
  rows=rows.map(r=>r.map(c=>String(c??'').trim())).filter(r=>r.some(Boolean));
  const H=/medida|marca|modelo|dise|cant|exist|stock|piezas|pzas|piso|estado|vida|ubic|lugar|estante|bodega|rack|almac|ancho|perfil|rin|aro|tama/i;
  let hi=rows.slice(0,6).findIndex(r=>r.filter(c=>H.test(c)).length>=2);
  const col={};if(hi>=0){rows[hi].forEach((c,i)=>{const l=c.toLowerCase();
    if(col.med==null&&/medida|tama|size|descrip/.test(l))col.med=i;else if(col.mod==null&&/modelo|model|dise/.test(l))col.mod=i;else if(col.mar==null&&/marca|brand/.test(l))col.mar=i;
    else if(col.cant==null&&/cant|exist|stock|piezas|pzas|qty|inv/.test(l))col.cant=i;else if(col.piso==null&&/piso|estado|vida/.test(l))col.piso=i;
    else if(col.ub==null&&/ubic|lugar|estante|bodega|rack|almac|pasillo/.test(l))col.ub=i;
    else if(col.an==null&&/ancho/.test(l))col.an=i;else if(col.pe==null&&/perfil|serie|alto/.test(l))col.pe=i;else if(col.ri==null&&/rin|aro/.test(l))col.ri=i})}
  const out=[];const def=curUbic();
  for(const r of rows.slice(hi+1)){const line=r.join(' ');
    let med='';if(col.an!=null&&col.pe!=null&&col.ri!=null&&r[col.an])med=normMedida(r[col.an]+'/'+r[col.pe]+'R'+r[col.ri]);
    if(!findSizes(med).length&&col.med!=null)med=findSizes(r[col.med]).length?normMedida(r[col.med]):'';
    if(!med){const f=findSizes(line);if(!f.length)continue;med=f[0].medida}
    let n=col.cant!=null?parseFloat(String(r[col.cant]).replace(/[^\d.]/g,'')):NaN;
    if(!(n>=0)){const rest=line.replace(/\d{3}\s*[\/\s-]\s*\d{2}\s*\w?\s*\d{2}(\.5)?/,' ');n=qtyIn(rest);if(!n){const nn=rest.match(/(?:^|\s)(\d{1,4})(?:\s|$)/);n=nn?+nn[1]:1}}
    if(n===0)continue;
    out.push({medida:med,marca:col.mar!=null?r[col.mar]:brandIn(line),modelo:col.mod!=null?r[col.mod]:'',cantidad:n,piso:col.piso!=null?r[col.piso]:pisoIn(line),ubic:col.ub!=null&&r[col.ub]?r[col.ub]:def});
  }return out}
function csvRows(t){const h=t.split('\n')[0],cnt=c=>(h.match(new RegExp(c,'g'))||[]).length;const sep=cnt('\t')>cnt(';')&&cnt('\t')>=cnt(',')?'\t':cnt(';')>cnt(',')?';':',';
  const rows=[];let row=[],cur='',qt=false;for(let i=0;i<t.length;i++){const c=t[i];if(qt){if(c==='"'){if(t[i+1]==='"'){cur+='"';i++}else qt=false}else cur+=c}
    else if(c==='"')qt=true;else if(c===sep){row.push(cur);cur=''}else if(c==='\n'){row.push(cur);rows.push(row);row=[];cur=''}else if(c!=='\r')cur+=c}
  row.push(cur);rows.push(row);return rows}
async function importFile(f){
  const name=f.name.toLowerCase();let items=[];
  try{
    if(/\.json$/.test(name))return restore(f);
    if(f.type.startsWith('image/')){if(!navigator.onLine)return toast('Para leer una foto de una lista necesitas señal.');
      pendTitle='Leyendo la lista con Claude…';pend=[];pendNote='';pendRender();$('#pend').querySelector('.prow').hidden=true;
      const j=await claude([await toJpeg(f,2000)],PROMPT_LISTA);items=(j.llantas||[]).filter(x=>x&&x.medida).map(x=>({...x,ubic:x.ubic||curUbic()}))}
    else if(/\.xlsx?$/.test(name)){if(!window.XLSX)await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.read(await f.arrayBuffer());
      for(const sn of wb.SheetNames)items.push(...rowsToItems(XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:false,defval:''})))}
    else items=rowsToItems(csvRows((await f.text()).replace(/^﻿/,'')));
  }catch(e){pendShow([],'No se pudo leer el archivo',ERR[e&&e.code]||'Revisa que sea Excel, CSV o texto.');return}
  pendShow(items,'Revisa lo importado ('+items.length+' renglones)','Se suma a lo que ya tienes.');
}
$('#impF').addEventListener('change',e=>{const f=e.target.files[0];if(f)importFile(f);e.target.value='';$('#mas').open=false});
$('#impGo').onclick=()=>{const t=$('#impT').value;if(!t.trim())return;const items=rowsToItems(csvRows(t));pendShow(items,'Revisa lo pegado ('+items.length+' renglones)','');$('#impT').value='';$('#mas').open=false};

/* ---------- Exportar y respaldo ---------- */
function table(){return Object.values(inv).sort((a,b)=>cmpMed(a.medida,b.medida)||(a.marca||'').localeCompare(b.marca||'')||(a.modelo||'').localeCompare(b.modelo||'')||pisoOrd(a.piso)-pisoOrd(b.piso)||(a.ubic||'').localeCompare(b.ubic||'')).map(v=>[v.medida,v.marca||'',v.modelo||'',v.piso,v.ubic||'',v.cantidad])}
async function shareFile(name,type,data){const file=new File([data],name,{type});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
const today=()=>new Date().toISOString().slice(0,10);
$('#exp').onclick=()=>{const c=v=>'"'+String(v).replace(/"/g,'""')+'"';
  shareFile('inventario-llantas-'+today()+'.csv','text/csv','﻿'+[['Medida','Marca','Modelo','Piso','Ubicación','Cantidad'],...table()].map(r=>r.map(c).join(',')).join('\r\n'))};
$('#bak').onclick=()=>shareFile('respaldo-llantas-'+today()+'.json','application/json',JSON.stringify({app:'llantas',v:1,inv},null,1));
async function restore(f){try{const j=JSON.parse(await f.text());if(!j||typeof j.inv!=='object')throw 0;
  const items=Object.values(j.inv).filter(v=>v&&v.medida);const old=inv;const next={};
  for(const v of items)next[keyOf(v.medida,v.marca,normPiso(v.piso),v.ubic,v.modelo)]={medida:v.medida,marca:v.marca||'',modelo:v.modelo||'',piso:normPiso(v.piso),ubic:v.ubic||'',cantidad:+v.cantidad||0,t:+v.t||Date.now()};
  undoStack.push([...new Set([...Object.keys(old),...Object.keys(next)])].map(id=>({id,prev:old[id]?{...old[id]}:null})));
  inv=next;save();render();toast('Respaldo restaurado',true)}catch(e){toast('Ese archivo no es un respaldo válido.')}}
$('#bakF').addEventListener('change',e=>{const f=e.target.files[0];if(f)restore(f);e.target.value=''});
$('#wipe').onclick=e=>{const b=e.currentTarget;if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Toca otra vez para borrar todo';setTimeout(()=>{b.classList.remove('sure');b.textContent='Borrar todo el inventario'},4000);return}
  undoStack.push(Object.keys(inv).map(id=>({id,prev:{...inv[id]}})));inv={};save();render();b.classList.remove('sure');b.textContent='Borrar todo el inventario';toast('Inventario borrado',true)};

/* ---------- Sugerencias al escribir: medidas, marcas y modelos ---------- */
const COMMON='155/70R13,165/70R13,175/70R13,185/70R13,165/65R13,175/65R14,185/65R14,175/70R14,185/70R14,195/70R14,185/60R14,195/60R14,185/60R15,195/60R15,205/60R15,185/65R15,195/65R15,205/65R15,215/65R15,195/55R15,205/55R15,195/50R15,205/70R15,215/70R15,225/70R15,215/75R15,225/75R15,235/75R15,31x10.50R15,205/55R16,215/55R16,225/55R16,205/60R16,215/60R16,225/60R16,235/60R16,205/65R16,215/65R16,225/65R16,235/65R16,215/70R16,225/70R16,235/70R16,245/70R16,255/70R16,265/70R16,225/75R16,245/75R16,265/75R16,235/85R16,205/45R17,215/45R17,225/45R17,235/45R17,205/50R17,215/50R17,225/50R17,215/55R17,225/55R17,235/55R17,215/60R17,225/60R17,225/65R17,235/65R17,245/65R17,255/65R17,265/65R17,245/70R17,265/70R17,285/70R17,225/40R18,235/40R18,245/40R18,225/45R18,235/45R18,245/45R18,225/50R18,235/50R18,225/55R18,235/55R18,255/55R18,225/60R18,235/60R18,265/60R18,265/65R18,275/65R18,245/40R19,245/45R19,235/50R19,255/50R19,235/55R19,275/40R20,245/45R20,255/50R20,265/50R20,285/50R20,275/55R20,275/60R20,215/75R17.5,11R22.5,12R22.5,275/80R22.5,295/80R22.5,315/80R22.5,11R24.5'.split(',');
const uniq=a=>[...new Set(a.filter(Boolean))];
const invVals=(k,f)=>uniq(Object.values(inv).filter(v=>!f||f(v)).map(v=>v[k]));
const nk=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,'');
// Primero lo que ya existe en tu inventario, luego la lista general
const LISTS={
  medida:()=>uniq([...invVals('medida').sort(cmpMed),...COMMON]),
  marca:()=>uniq([...invVals('marca').sort(),...BR.map(x=>x[1])]),
  modelo:br=>uniq([...(br?invVals('modelo',v=>v.marca===br).sort():[]),...(CAT[br]||[]),...(CAT[br]?[]:[...invVals('modelo').sort(),...MO.map(x=>x[1]),...(CATALL||(CATALL=uniq(Object.values(CAT).flat())))])]),
  ubic:()=>invVals('ubic').sort(),
  buscar:()=>uniq([...invVals('medida').sort(cmpMed),...invVals('marca'),...invVals('modelo'),...invVals('ubic')])};
function suggest(input,box,kind,ctx){
  const show=()=>{const qv=nk(input.value);if(kind==='buscar'&&!qv){box.hidden=true;return}const all=LISTS[kind](ctx?normMarca(ctx()):'');
    const res=(qv?[...all.filter(x=>nk(x).startsWith(qv)),...all.filter(x=>!nk(x).startsWith(qv)&&nk(x).includes(qv))]:all).filter(x=>nk(x)!==qv).slice(0,10);
    box.innerHTML=res.map(x=>`<button type="button" data-v="${esc(x)}">${esc(x)}</button>`).join('');box.hidden=!res.length;box._in=input};
  input.addEventListener('focus',show);input.addEventListener('input',show);
  input.addEventListener('blur',()=>setTimeout(()=>{if(box._in===input&&document.activeElement!==input)box.hidden=true},200));
  if(!box._w){box._w=true;box.addEventListener('pointerdown',e=>e.preventDefault());
    box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!box._in)return;const i=box._in;i.value=b.dataset.v;box.hidden=true;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));box.hidden=true;try{i.blur()}catch(_){}})}
}
suggest(sUbic,$('#sSug'),'ubic');suggest(sMarca,$('#sSug'),'marca');suggest(sModelo,$('#sSug'),'modelo',()=>sMarca.value);
suggest($('#fMed'),$('#fSug'),'medida');suggest($('#fMar'),$('#fSug'),'marca');suggest($('#fMod'),$('#fSug'),'modelo',()=>$('#fMar').value);
suggest($('#q'),$('#qSug'),'buscar');

fetch('catalogo.json').then(r=>r.json()).then(j=>{
  for(const b of j.marcas||[]){const k=b.replace(/[^a-z]/gi,'').toUpperCase();if(k.length<3)continue;const e=BR.find(x=>x[0]===k);if(e)e[1]=b;else BR.push([k,b])}
  for(const [b,ms] of Object.entries(j.modelos||{}))CAT[normMarca(b)]=ms;CATALL=null;
  for(const m of j.medidas||[])if(!COMMON.includes(m))COMMON.push(m);
  $('#ver').textContent='Versión '+VERSION+' · catálogo: '+BR.length+' marcas, '+Object.values(CAT).reduce((a,v)=>a+v.length,0)+' modelos';
}).catch(()=>{});

/* ---------- Comprobar un inventario de Excel (conteo rápido) ---------- */
let chk=LS.get('llantas.chk',null),cFil='pend',cRin='',cQ='';
const cSave=()=>LS.set('llantas.chk',chk);
const rinOf=m=>{const x=String(m).toUpperCase().match(/(\d{2}(?:\.5)?)\s*[A-Z]*\s*$/);return x?x[1]:''};
const cKey=m=>{const n=(String(m).match(/\d+(?:\.\d+)?/g)||[]).map(Number);return[+rinOf(m)||0,n[0]||0,n[1]||0]};
function sheetRows(rows){rows=rows.map(r=>(r||[]).map(c=>c==null?'':String(c).trim()));
  const hi=rows.slice(0,15).findIndex(r=>r.some(c=>/^medida/i.test(c))&&r.some(c=>/^(pzs|pzas|piezas|unidades|cant|exist)/i.test(c)));if(hi<0)return null;
  const H=rows[hi],ix=re=>H.findIndex(c=>re.test(c));const iq=ix(/^(pzs|pzas|piezas|unidades|cant|exist)/i),im=ix(/^medida/i),ib=ix(/^(marca|descrip|modelo)/i),ic=ix(/^costo/i);
  const out=[];for(const r of rows.slice(hi+1)){const med=(r[im]||'').replace(/\s+/g,' ');if(!med)continue;const n=parseFloat(String(r[iq]).replace(/[^\d.-]/g,''));
    out.push({m:med,b:ib>=0?r[ib]||'':'',c:ic>=0?r[ic]||'':'',s:isFinite(n)?n:0,r:null})}
  return out}
async function chkLoad(f){
  try{if(!window.XLSX)await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.read(await f.arrayBuffer());
    const sh=wb.SheetNames.map(n=>({n,rows:sheetRows(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false,defval:''}))})).filter(x=>x.rows&&x.rows.length);
    if(!sh.length){toast('No encontré columnas de PZS y MEDIDA en ese archivo.');return}
    const use=x=>{x.rows.sort((a,b)=>{const p=cKey(a.m),q=cKey(b.m);return p[0]-q[0]||p[1]-q[1]||p[2]-q[2]||a.b.localeCompare(b.b)});chk={name:f.name,sheet:x.n,rows:x.rows};cSave();cFil='pend';cRin='';cQ='';$('#cQ').value='';chkOpen()};
    if(sh.length===1){use(sh[0]);return}
    $('#chk').hidden=false;$('#cProg').textContent='¿Qué hoja quieres comprobar?';$('#cRin').innerHTML='';
    $('#cList').innerHTML=sh.map((x,i)=>`<button class="big" data-sh="${i}" style="margin:8px 0;font-size:20px">${esc(x.n)} · ${x.rows.length} renglones</button>`).join('');
    $('#cList').onclick=e=>{const b=e.target.closest('[data-sh]');if(b){$('#cList').onclick=null;use(sh[+b.dataset.sh])}};
  }catch(e){toast('No se pudo leer ese archivo.')}}
function cProg(){const R=chk.rows,d=R.filter(r=>r.r!=null).length,df=R.filter(r=>r.r!=null&&r.r!==r.s).length;$('#cProg').textContent=d+' de '+R.length+' revisadas · '+df+(df===1?' diferencia':' diferencias')}
function cRow(r,i){const st=r.r==null?'':(r.r===r.s?' cdone':' dif');
  return `<div class="cr${st}" data-i="${i}"><div class="ci"><b>${esc(r.m)}</b><span>${esc(r.b)}</span><i>Sistema: ${esc(r.s)}${r.r!=null&&r.r!==r.s?' · diferencia '+(r.r-r.s>0?'+':'')+(r.r-r.s):''}</i></div><div class="qty"><button data-a="dec" aria-label="Menos">−</button><input class="cnum" type="number" inputmode="numeric" min="0" value="${r.r==null?r.s:r.r}" aria-label="Contadas"><button data-a="inc" aria-label="Más">+</button></div><button class="cok" data-a="ok" aria-label="Está bien">✓</button></div>`}
function chkRender(){const R=chk.rows,k=nk(cQ);
  const rins=[...new Set(R.map(r=>rinOf(r.m)).filter(Boolean))].sort((a,b)=>a-b);
  $('#cRin').innerHTML=`<button data-r="" class="${cRin?'':'on'}">Todos</button>`+rins.map(x=>{const left=R.filter(r=>rinOf(r.m)===x&&r.r==null).length;return `<button data-r="${esc(x)}" class="${cRin===x?'on':''}">R${esc(x)}${left?' · '+left:' ✓'}</button>`}).join('');
  document.querySelectorAll('#cFil button').forEach(b=>b.classList.toggle('on',b.dataset.f===cFil));
  const vis=R.map((r,i)=>[r,i]).filter(([r])=>(!cRin||rinOf(r.m)===cRin)&&(!k||nk(r.m+r.b).includes(k))&&(cFil==='all'||(cFil==='pend'?r.r==null:(r.r!=null&&r.r!==r.s))));
  $('#cList').innerHTML=vis.length?vis.map(([r,i])=>cRow(r,i)).join(''):`<div class="empty">${cFil==='pend'?'No queda nada pendiente aquí.':'Nada que mostrar.'}</div>`;cProg()}
function chkOpen(){if(!chk){$('#chkF').click();return}$('#chk').hidden=false;chkRender()}
$('#chkBtn').onclick=chkOpen;$('#cClose').onclick=()=>{$('#chk').hidden=true};
$('#chkF').addEventListener('change',e=>{const f=e.target.files[0];if(f)chkLoad(f);e.target.value=''});
$('#cQ').addEventListener('input',e=>{cQ=e.target.value;chkRender()});
$('#cRin').addEventListener('click',e=>{const b=e.target.closest('button');if(b){cRin=b.dataset.r;chkRender();$('#chk').scrollTop=0}});
$('#cFil').addEventListener('click',e=>{const b=e.target.closest('button');if(b){cFil=b.dataset.f;chkRender()}});
$('#cList').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||!chk)return;const el=b.closest('.cr'),i=+el.dataset.i,r=chk.rows[i],a=b.dataset.a;
  if(a==='ok')r.r=r.r===r.s?null:r.s;else r.r=Math.max(0,(r.r==null?r.s:r.r)+(a==='inc'?1:-1));
  cSave();el.outerHTML=cRow(r,i);cProg()});
$('#cList').addEventListener('change',e=>{if(!e.target.classList.contains('cnum')||!chk)return;const el=e.target.closest('.cr'),i=+el.dataset.i,r=chk.rows[i];if(e.target.value==='')return;r.r=Math.max(0,Math.round(+e.target.value)||0);cSave();el.outerHTML=cRow(r,i);cProg()});
$('#cList').addEventListener('focusin',e=>{if(e.target.classList.contains('cnum'))e.target.select()});
$('#cAdd').onclick=()=>{const f=$('#cNewRow');f.hidden=!f.hidden;if(!f.hidden)$('#cnM').focus()};
$('#cNewRow').addEventListener('submit',e=>{e.preventDefault();const m=$('#cnM').value.trim();if(!m||!chk)return;const n=Math.max(0,Math.round(+$('#cnN').value||1));
  chk.rows.push({m,b:$('#cnB').value.trim().toUpperCase()+' (NO ESTABA EN LISTA)',c:'',s:0,r:n});cSave();$('#cnM').value='';$('#cnB').value='';$('#cnN').value='1';$('#cNewRow').hidden=true;cFil='dif';chkRender();toast('Agregada como diferencia')});
$('#cExp').onclick=async()=>{if(!chk)return;const rows=[['PZS SISTEMA','MEDIDA','MARCA','COSTO','CONTEO','DIFERENCIA','ESTADO'],...chk.rows.map(r=>[r.s,r.m,r.b,r.c,r.r==null?'':r.r,r.r==null?'':r.r-r.s,r.r==null?'SIN REVISAR':(r.r===r.s?'OK':'DIFERENCIA')])];
  try{if(!window.XLSX)await loadScript('vendor/xlsx.full.min.js');const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Conteo');
    const dif=rows.filter((r,i)=>i===0||r[6]==='DIFERENCIA');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(dif),'Diferencias');
    shareFile('conteo-'+today()+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',XLSX.write(wb,{type:'array',bookType:'xlsx'}))}
  catch(e){const c=v=>'"'+String(v).replace(/"/g,'""')+'"';shareFile('conteo-'+today()+'.csv','text/csv','﻿'+rows.map(r=>r.map(c).join(',')).join('\r\n'))}};
$('#cNew').onclick=e=>{const b=e.currentTarget;if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='¿Borrar este conteo?';setTimeout(()=>{b.classList.remove('sure');b.textContent='Cargar otro'},3000);return}
  b.classList.remove('sure');b.textContent='Cargar otro';chk=null;cSave();$('#chk').hidden=true;$('#chkF').click()};

/* ---------- Sin conexión ---------- */
addEventListener('online',()=>{updQueue().then(()=>{if(queueN&&LS.get('llantas.key','')&&scan.hidden)readQueue()})});addEventListener('offline',updQueue);
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl&&scan.hidden){rl=true;location.reload()}});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
  reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)toast('App actualizada. Ciérrala y ábrela para ver lo nuevo.')})})}).catch(()=>{})}
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
updQueue();render();

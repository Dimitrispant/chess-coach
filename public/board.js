// ---------- pieces ----------
const base='<rect x="10" y="35.500" width="25" height="5" rx="1.500"/>';
const SH=['',
'<circle cx="22.5" cy="13.500" r="5.500"/><path d="M16.500 20h12l-2 3.200c.3 5.300 3 8.800 5 12.300h-18c2-3.500 4.700-7 5-12.300z"/>'+base,
'<path d="M13.500 35.500c0-8.500 9-10 8.500-16.500-2.500 1-3.500 4-7 5.200-2.600.8-5.200-.7-5-3.700.2-3.200 4-6 5.200-9 .7-1.900 2-3 3.300-3.600L19 4l4.200 3.300c8 1 12.300 8 12.300 17.200 0 4-1 7.500-2 11z"/>'+base+'<circle cx="18.500" cy="13.500" r="1.500" class="i"/>',
'<circle cx="22.500" cy="6.500" r="2.700"/><path d="M22.500 9.500c6 4 9 9 8 14-.7 3-2.500 4.500-4 5.500l3 6.500h-14l3-6.500c-1.500-1-3.300-2.500-4-5.500-1-5 2-10 8-14z"/>'+base+'<path d="M22.500 15v8.500M18.500 19h8" class="l"/>',
'<path d="M11.500 7h5.500v4h3V7h5v4h3V7h5.500v9.500l-3.500 3v11.500l3.500 4.500h-22l3.500-4.500V19.500l-3.500-3z"/>'+base+'<path d="M15.500 19.500h14M15.500 30.500h14" class="l"/>',
'<path d="M8.500 13.500l6.500 9 2.300-13.500 5.200 11.500L27.700 9 30 22.500l6.500-9-4 22h-20z"/><circle cx="8" cy="11.500" r="2.500"/><circle cx="17" cy="7.500" r="2.500"/><circle cx="28" cy="7.500" r="2.500"/><circle cx="37" cy="11.500" r="2.500"/>'+base+'<path d="M13 30h19" class="l"/>',
'<path d="M20.800 3h3.400v3h3v3.300h-3V14h-3.400V9.300h-3V6h3z"/><path d="M13 16.500c-5.500 2-5.500 8.500-1.200 12l1.700 7h18l1.700-7c4.300-3.500 4.300-10-1.200-12-4-1.400-8 0-9.500 3.500-1.500-3.500-5.500-4.900-9.500-3.500z"/>'+base+'<path d="M12.500 30.500h20" class="l"/>'];
const pic=p=>{const w=p>0,a=w?'#fffdf6':'#21100d',s=w?'#21100d':'#f8e3b6';return`<svg class="p" viewBox="0 0 45 45" aria-hidden="true" fill="${a}" stroke="${s}" stroke-width="1.500" stroke-linejoin="round">${SH[Math.abs(p)].replace(/class="i"/g,`fill="${s}"`).replace(/class="l"/g,'fill="none"')}</svg>`};
const NAME=['','pawn','knight','bishop','rook','queen','king'];

// ---------- board ----------
const bd=$('board');let cells=[],drag=null;
function layout(){
  let h='';const fl=S.flip;for(let r=0;r<8;r++)for(let x=0;x<8;x++){const s=(fl?r:7-r)*16+(fl?7-x:x);h+=`<button data-s="${s}" class="${((s>>4)+(s&7))%2?'':'d'}" tabindex="${r==7&&!x?0:-1}"></button>`}
  bd.innerHTML=h+'<svg id="arrow" viewBox="0 0 8 8" aria-hidden="true"></svg><div id="promo" hidden></div>';cells=[...bd.querySelectorAll('[data-s]')];
}
const xy=s=>S.flip?[7-(s&7)+.5,(s>>4)+.5]:[(s&7)+.5,7-(s>>4)+.5];
function draw(){
  const risk=S.danger&&S.tab=='play'&&atEnd()&&!over&&opp()!='friend'?losable(fen,S.game.you).map(x=>x.at):[];
  C.load(fen);legal=C.moves();const mine=p=>p&&can&&(can=='both'?col(p)==turn(fen):col(p)==can&&turn(fen)==can);
  const chk=C.check()?C.king(C.side):-1,t=sel>=0?legal.filter(m=>C.from(m)==sel).map(C.to):[];
  cells.forEach((c,i)=>{const s=+c.dataset.s,p=C.b[s];
    c.className=[((s>>4)+(s&7))%2?'':'d',mine(p)?'mv':'',last&&(C.from(last)==s||C.to(last)==s)?'last':'',s==sel?'sel':'',s==chk?'chk':'',risk.includes(s)?'dng':'',t.includes(s)?(p?'cap':'dot'):''].join(' ');
    c.innerHTML=(p?pic(p):'')+(i%8==0?`<small class="r">${(s>>4)+1}</small>`:'')+(i>55?`<small class="f">${'abcdefgh'[s&7]}</small>`:'');
    c.setAttribute('aria-label',C.nm(s)+(p?` ${p>0?'white':'black'} ${NAME[Math.abs(p)]}`:' empty')+(t.includes(s)?', can move here':''));
  });
  let a='';if(arrow){const[x1,y1]=xy(arrow[0]),[x2,y2]=xy(arrow[1]),d=Math.hypot(x2-x1,y2-y1)||1,u=(x2-x1)/d,v=(y2-y1)/d,x=x2-u*.35,y=y2-v*.35;
    a=arrow[0]==arrow[1]?`<circle cx="${x1}" cy="${y1}" r=".44" fill="none" stroke="#1d45c4" stroke-width=".09"/>`:`<path d="M${x1} ${y1}L${x} ${y}" stroke="#1d45c4" stroke-width=".16" opacity=".85"/><path d="M${x2} ${y2}L${x-v*.24} ${y+u*.24}L${x+v*.24} ${y-u*.24}z" fill="#1d45c4"/>`}
  $('arrow').innerHTML=a;
  const V=[0,1,3,3,5,9,0];let e=0,k=0;for(const p of C.b)if(p){e+=Math.sign(p)*V[Math.abs(p)];if(Math.abs(p)==6)k++}
  $('mat').textContent=k<2?'':(turn(fen)=='w'?'White':'Black')+' to move. '+(e?`${e>0?'White':'Black'} is ${Math.abs(e)} point${Math.abs(e)>1?'s':''} ahead.`:'Material is even.');
}
function show(f,m=0,who=null,cb=null){fen=f;last=m;sel=-1;can=who;onMove=cb;$('promo').hidden=true;draw()}
async function attempt(a,z){
  const c=legal.filter(m=>C.from(m)==a&&C.to(m)==z);if(!c.length||!onMove)return false;
  let m=c[0];
  if(c.length>1){const at=fen,q=await new Promise(r=>{const o=$('promo');o.hidden=false;o.innerHTML=[5,4,3,2].map(t=>`<button data-q="${t}" aria-label="${NAME[t]}">${pic(turn(fen)=='w'?t:-t)}</button>`).join('');o.onclick=e=>{const b=e.target.closest('[data-q]');o.hidden=true;r(b?+b.dataset.q:0)};o.firstChild.focus()});
    if(!q||at!=fen){sel=-1;draw();return true}m=c.find(x=>C.promo(x)==q)}
  sel=-1;C.load(fen);const san=C.san(m);C.make(m);const f=C.fen(),cb=onMove;arrow=null;cb(m,san,f);return true;
}
function tap(s){if(pick){pick(s);return}C.load(fen);if(sel>=0&&sel!=s&&legal.some(m=>C.from(m)==sel&&C.to(m)==s))return attempt(sel,s);
  sel=sel==s?-1:cells.find(c=>+c.dataset.s==s).classList.contains('mv')?s:-1;draw()}
bd.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-s]');if(!c||e.button||!$('promo').hidden)return;const s=+c.dataset.s;
  if(!c.classList.contains('mv')){tap(s);return}
  e.preventDefault();c.focus({preventScroll:true});drag={s,was:sel==s,x:e.clientX,y:e.clientY,g:null};
  if(sel!=s){sel=s;draw()}});
addEventListener('pointermove',e=>{if(!drag)return;if(!drag.g){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;const w=cells[0].clientWidth;drag.g=document.createElement('div');drag.g.id='ghost';drag.g.style.cssText=`width:${w}px;height:${w}px`;C.load(fen);drag.g.innerHTML=pic(C.b[drag.s]);document.body.append(drag.g);const q=cells.find(c=>+c.dataset.s==drag.s).querySelector('svg');if(q)q.style.opacity=.25}
  const w=drag.g.offsetWidth;drag.g.style.left=e.clientX-w/2+'px';drag.g.style.top=e.clientY-w/2+'px'});
addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;d.g?.remove();const c=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('#board [data-s]');
  if(d.g){if(c&&+c.dataset.s!=d.s&&legal.some(m=>C.from(m)==d.s&&C.to(m)==+c.dataset.s))attempt(d.s,+c.dataset.s);else draw()}else if(d.was){sel=-1;draw()}});
addEventListener('pointercancel',()=>{if(drag){drag.g?.remove();drag=null;draw()}});
bd.addEventListener('click',e=>{if(e.detail==0){const c=e.target.closest('[data-s]');if(c)tap(+c.dataset.s)}});
bd.addEventListener('keydown',e=>{const i=cells.indexOf(document.activeElement),d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key];if(i<0||!d)return;e.preventDefault();e.stopPropagation();const n=i+d;if(n<0||n>63||(Math.abs(d)==1&&(n>>3)!=(i>>3)))return;cells[i].tabIndex=-1;cells[n].tabIndex=0;cells[n].focus()});


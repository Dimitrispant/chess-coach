// Plain-language facts worked out by the rules engine, so the language model never has to guess them.
const H=Core(),VAL=[0,1,3,3,5,9,100],PN=['','pawn','knight','bishop','rook','queen','king'];
const asSide=(f,s)=>{const p=f.split(' ');if(p[1]!=s){p[1]=s;p[3]='-'}return p.join(' ')};
const foe=s=>s=='w'?'b':'w';
function moveWords(f,san){
  H.load(f);const m=H.find(san);if(!m)return san;const p=Math.abs(H.b[H.from(m)]),v=Math.abs(H.b[H.to(m)]),t=H.nm(H.to(m)),end=/#/.test(san)?', checkmate':/\+/.test(san)?', check':'';
  if(H.flag(m)==2)return(H.to(m)>H.from(m)?'castle on the short side':'castle on the long side')+end;
  return`${PN[p]} ${v?`takes the ${PN[v]} on ${t}`:H.flag(m)==1?`takes a pawn, landing on ${t}`:`from ${H.nm(H.from(m))} to ${t}`}${H.promo(m)?`, becoming a ${PN[H.promo(m)]}`:''}${end}`;
}
// Pieces of side `who` that the other side could win with one capture, allowing for one recapture.
function losable(f,who){
  H.load(asSide(f,foe(who)));const o={};
  for(const m of H.moves()){const at=H.to(m),v=Math.abs(H.b[at]),a=Math.abs(H.b[H.from(m)]);if(!v||v==6)continue;
    const from=H.nm(H.from(m));H.make(m);const back=H.moves().some(x=>H.to(x)==at);H.undo();const g=VAL[v]-(back?VAL[a]:0);
    if(g>0&&(!o[at]||g>o[at].g))o[at]={at,g,piece:PN[v],sq:H.nm(at),by:PN[a],from}}
  return Object.values(o).sort((a,b)=>b.g-a.g);
}
// What a move does, in words.
function virtues(f,san){
  H.load(f);const m=H.find(san),me=f.split(' ')[1],o=[];if(!m)return o;const p=Math.abs(H.b[H.from(m)]),v=Math.abs(H.b[H.to(m)]),r=H.from(m)>>4,had=new Set(losable(f,foe(me)).map(x=>x.sq)),risk=losable(f,me);
  H.load(f);if(v)o.push(`takes a ${PN[v]}`);if(/#/.test(san))o.push('is checkmate');else if(/\+/.test(san))o.push('gives check');
  if(H.flag(m)==2)o.push('gets the king safe');if(H.promo(m))o.push(`makes a new ${PN[H.promo(m)]}`);
  if((p==2||p==3)&&r==(me=='w'?0:7))o.push(`brings out a ${PN[p]}`);if(p==1&&/^[de][45]$/.test(san))o.push('takes space in the centre');
  const from=H.nm(H.from(m));H.make(m);const g=H.fen(),n=losable(g,foe(me)).filter(x=>!had.has(x.sq));if(n[0]&&!/#/.test(san))o.push(`attacks the ${n[0].piece} on ${n[0].sq}`);
  if(risk.some(x=>x.sq==from))o.push(`saves the ${PN[p]}`);return o;
}
const Side=s=>s=='w'?'White':'Black';
function facts(f,me){
  H.load(f);const t=f.split(' ')[1],o=[`${Side(t)} is to move${H.check()?' and is in check':''}.`],a=losable(f,me),b=losable(f,foe(me)),you=t==me;
  for(const x of a.slice(0,2))o.push(`Your ${x.piece} on ${x.sq} can be taken by the ${x.by} on ${x.from}.`);
  for(const x of b.slice(0,2))o.push(`${you?'You can':'If it were your turn, you could'} win the ${x.piece} on ${x.sq} with your ${x.by} on ${x.from}.`);
  if(!a.length)o.push('None of your pieces can be taken for free.');
  return o;
}

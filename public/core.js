function Core(){
  // Board: 0x88 array, a1=0, h8=119. Pieces: 1P 2N 3B 4R 5Q 6K, negative for black.
  // Move: from | to<<7 | promo<<14 | flag<<17 (flag 1 en passant, 2 castle, 3 double push)
  const L=' pnbrqk',V=[0,100,320,330,500,900,0],MATE=30000;
  const N=[33,31,18,14,-33,-31,-18,-14],D=[17,15,-17,-15],O=[16,1,-16,-1],A=[...D,...O];
  const b=new Int8Array(128),k=[-1,-1];
  let side=1,cr=0,ep=-1,half=0,full=1,st=[];
  const nm=s=>'abcdefgh'[s&7]+((s>>4)+1), sq=n=>n.charCodeAt(0)-97+(n[1]-1)*16;
  const from=m=>m&127,to=m=>m>>7&127,promo=m=>m>>14&7,flag=m=>m>>17;
  const ki=s=>s>0?0:1;
  function load(f){
    const p=f.split(' ');b.fill(0);k[0]=k[1]=-1;st=[];
    p[0].split('/').forEach((row,i)=>{let x=0;for(const c of row){if(c>'0'&&c<'9')x+=+c;else{const t=L.indexOf(c.toLowerCase()),s=(7-i)*16+x,w=c<'a'?1:-1;b[s]=t*w;if(t==6)k[ki(w)]=s;x++}}});
    side=p[1]=='b'?-1:1;cr=0;for(const c of p[2]||'')cr|={K:1,Q:2,k:4,q:8}[c]||0;
    ep=p[3]&&p[3]!='-'?sq(p[3]):-1;half=+p[4]||0;full=+p[5]||1;
  }
  function fen(){
    let o='';for(let r=7;r>=0;r--){let e=0;for(let x=0;x<8;x++){const p=b[r*16+x];if(!p){e++;continue}if(e)o+=e;e=0;const c=L[Math.abs(p)];o+=p>0?c.toUpperCase():c}if(e)o+=e;if(r)o+='/'}
    const c=(cr&1?'K':'')+(cr&2?'Q':'')+(cr&4?'k':'')+(cr&8?'q':'');
    // only record en passant when a pawn can actually take, so repetition keys match
    let e='-';if(ep>=0)for(const d of[-1,1]){const s=ep-side*16+d;if(!(s&136)&&b[s]==side)e=nm(ep)}
    return `${o} ${side>0?'w':'b'} ${c||'-'} ${e} ${half} ${full}`;
  }
  function hit(s,by){
    if(s<0)return false;
    for(const d of[15,17]){const f=s-by*d;if(!(f&136)&&b[f]==by)return true}
    for(const d of N){const f=s+d;if(!(f&136)&&b[f]==2*by)return true}
    for(let i=0;i<8;i++){const d=A[i];let f=s+d,first=true;while(!(f&136)){const p=b[f]*by;if(b[f]){if(p==5||p==(i<4?3:4)||(first&&p==6))return true;break}first=false;f+=d}}
    return false;
  }
  const check=()=>hit(k[ki(side)],-side);
  function gen(caps){
    const o=[],add=(f,t,g=0)=>{const r=t>>4;if(Math.abs(b[f])==1&&(r==7||r==0))for(const q of caps?[5]:[5,4,3,2])o.push(f|t<<7|q<<14);else o.push(f|t<<7|g<<17)};
    for(let f=0;f<120;f++){
      if(f&136){f+=7;continue}
      const p=b[f]*side;if(p<=0)continue;
      if(p==1){
        const u=f+16*side;
        if(!(u&136)&&!b[u]){if(!caps||(u>>4)%7==0)add(f,u);const w=u+16*side;if(!caps&&(f>>4)==(side>0?1:6)&&!b[w])add(f,w,3)}
        for(const d of[-1,1]){const t=u+d;if(t&136)continue;if(b[t]*side<0)add(f,t);else if(t==ep&&!b[t])add(f,t,1)}
      }else if(p==2||p==6){
        for(const d of p==2?N:A){const t=f+d;if(!(t&136)&&(b[t]?b[t]*side<0:!caps))add(f,t)}
        if(p==6&&!caps){const h=side>0?0:112,c=side>0?cr:cr>>2;
          if(f==h+4&&c&3&&!hit(f,-side)){
            if(c&1&&b[h+7]==4*side&&!b[h+5]&&!b[h+6]&&!hit(h+5,-side))add(f,h+6,2);
            if(c&2&&b[h]==4*side&&!b[h+1]&&!b[h+2]&&!b[h+3]&&!hit(h+3,-side))add(f,h+2,2);
          }}
      }else for(const d of p==3?D:p==4?O:A){let t=f+d;while(!(t&136)){if(b[t]){if(b[t]*side<0)add(f,t);break}if(!caps)add(f,t);t+=d}}
    }
    return o;
  }
  const mask=s=>s==0?2:s==7?1:s==4?3:s==112?8:s==119?4:s==116?12:0;
  function make(m){
    const f=from(m),t=to(m),g=flag(m),p=b[f];let c=b[t];
    st.push([m,c,cr,ep,half,p]);
    b[f]=0;b[t]=promo(m)?promo(m)*side:p;
    if(g==1)b[t-16*side]=0;
    if(g==2){const r=t>f?t+1:t-2,n=t>f?t-1:t+1;b[n]=b[r];b[r]=0}
    if(p*side==6)k[ki(side)]=t;
    cr&=~(mask(f)|mask(t));ep=g==3?f+16*side:-1;
    half=c||p*side==1?0:half+1;if(side<0)full++;side=-side;
  }
  function undo(){
    const[m,c,r,e,h,p]=st.pop(),f=from(m),t=to(m),g=flag(m);
    side=-side;if(side<0)full--;b[f]=p;b[t]=c;
    if(g==1)b[t-16*side]=-side;
    if(g==2){const q=t>f?t+1:t-2,n=t>f?t-1:t+1;b[q]=b[n];b[n]=0}
    if(p*side==6)k[ki(side)]=f;cr=r;ep=e;half=h;
  }
  const ok=m=>{make(m);const x=hit(k[ki(-side)],side);undo();return!x};
  const moves=()=>gen().filter(ok);
  function san(m,all=moves()){
    const f=from(m),t=to(m),p=Math.abs(b[f]);let o;
    if(flag(m)==2)o=t>f?'O-O':'O-O-O';
    else{
      const x=b[t]||flag(m)==1;
      if(p==1)o=(x?nm(f)[0]+'x':'')+nm(t)+(promo(m)?'='+L[promo(m)].toUpperCase():'');
      else{
        const r=all.filter(n=>to(n)==t&&from(n)!=f&&Math.abs(b[from(n)])==p).map(from);let d='';
        if(r.length)d=r.every(s=>(s&7)!=(f&7))?nm(f)[0]:r.every(s=>s>>4!=f>>4)?nm(f)[1]:nm(f);
        o=L[p].toUpperCase()+d+(x?'x':'')+nm(t);
      }
    }
    make(m);if(check())o+=moves().length?'+':'#';undo();return o;
  }
  const bare=s=>String(s).replace(/[+#!?\s]/g,'').replace(/0/g,'O').replace(/=/g,'').replace(/^\d+\.+/,'');
  const find=s=>{const a=moves();return a.find(m=>bare(san(m,a))==bare(s))||a.find(m=>nm(from(m))+nm(to(m))+(promo(m)?L[promo(m)]:'')==String(s).trim().toLowerCase())||0};
  function thin(){let n=0;for(let s=0;s<120;s++){if(s&136)continue;const p=Math.abs(b[s]);if(p==1||p>3&&p<6)return false;if(p==2||p==3)n++}return n<2}
  function status(){const a=moves().length;if(!a)return check()?'mate':'stalemate';if(thin())return'material';if(half>99)return'fifty';return''}

  // --- evaluation: material plus piece placement, from the side to move ---
  const P=[null,
   [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
   [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
   [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
   [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
   [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
   [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]];
  const mid=s=>Math.max(3-(s&7),(s&7)-4)+Math.max(3-(s>>4),(s>>4)-4);
  function evalu(){
    let e=0,wm=0,bm=0,wp=0,bp=0;
    for(let r=0;r<8;r++)for(let x=0;x<8;x++){
      const s=r*16+x,p=b[s];if(!p)continue;const w=p>0,t=w?p:-p;
      if(t==6)continue;
      if(t==1){
        let adv=w?r:7-r,free=true;w?wp++:bp++;
        for(let q=w?s+16:s-16;!(q&136);q+=w?16:-16)if(b[q]==(w?-1:1)||(!(q-1&136)&&b[q-1]==(w?-1:1))||(!(q+1&136)&&b[q+1]==(w?-1:1))){free=false;break}
        if(free)e+=(w?1:-1)*adv*adv*3;
      }else w?wm+=V[t]:bm+=V[t];
      const v=V[t]+P[t][(w?7-r:r)*8+x];e+=w?v:-v;
    }
    const end=wm<1400&&bm<1400;
    for(const w of[1,-1]){const s=k[ki(w)];if(s<0)continue;e+=w*(end?-10*mid(s):P[6][(w>0?7-(s>>4):s>>4)*8+(s&7)])}
    // lone king: drive it to the edge and bring our king up
    const lone=(a,c,w)=>{if(k[0]<0||k[1]<0||a||c)return;const m=k[ki(-w)],o=k[ki(w)];e+=w*(25*mid(m)+8*(14-Math.abs((m&7)-(o&7))-Math.abs((m>>4)-(o>>4))))};
    if(wm>=500)lone(bm,bp,1);if(bm>=500)lone(wm,wp,-1);
    return e*side;
  }
  let nodes,stop,kill,hist,pvs;
  const order=(a,ply,first)=>a.map(m=>{const c=Math.abs(b[to(m)]);return[m,m==first?1e9:c?1e6+V[c]*10-V[Math.abs(b[from(m)])]:promo(m)?9e5:kill[ply]==m?8e5:hist[from(m)*128+to(m)]]}).sort((x,y)=>y[1]-x[1]);
  const tick=()=>{if((++nodes&1023)==0&&Date.now()>stop)throw 0};
  function quiet(al,be,ply){
    tick();const e=evalu();if(e>=be||ply>40)return e;if(e>al)al=e;
    for(const[m]of order(gen(true),60)){make(m);if(hit(k[ki(-side)],side)){undo();continue}const v=-quiet(-be,-al,ply+1);undo();if(v>=be)return v;if(v>al)al=v}
    return al;
  }
  function ab(d,al,be,ply,nul){
    pvs[ply]=[];
    if(half>99||thin())return 0;
    const c=check();if(c&&ply<30)d++;
    if(d<=0)return quiet(al,be,ply);
    tick();
    if(nul&&!c&&d>2&&evalu()>=be){let big=0;for(let s=0;s<120;s++)if(!(s&136)&&b[s]*side>1&&b[s]*side<6)big++;
      if(big>1){const e=ep;ep=-1;side=-side;let v;try{v=-ab(d-3,-be,-be+1,ply+1,false)}finally{side=-side;ep=e}if(v>=be)return be}pvs[ply]=[]}
    let n=0,best=-MATE;
    for(const[m]of order(gen(),ply,pvs.last?.[ply])){
      make(m);if(hit(k[ki(-side)],side)){undo();continue}n++;
      let v;
      if(n>4&&d>2&&!c&&!st[st.length-1][1]&&!promo(m)&&!check()){v=-ab(d-2,-al-1,-al,ply+1,true);if(v>al)v=-ab(d-1,-be,-al,ply+1,true)}
      else v=-ab(d-1,-be,-al,ply+1,true);
      undo();
      if(v>best)best=v;
      if(v>al){al=v;pvs[ply]=[m,...(pvs[ply+1]||[])];if(v>=be){if(!b[to(m)]){kill[ply]=m;hist[from(m)*128+to(m)]+=d*d}break}}
    }
    if(!n)return c?-MATE+ply:0;
    return best;
  }
  const key=()=>fen().split(' ').slice(0,4).join(' ');
  // Search. o: {ms, depth, all, seen:[position keys already on the board]}
  function search(f,o={}){
    load(f);const root=moves();nodes=0;stop=Date.now()+(o.ms||500);kill=[];hist=new Int32Array(16384);pvs=[];
    const seen=new Set(o.seen||[]);if(!root.length)return{score:check()?-MATE:0,line:[],list:[],depth:0};
    let list=root.map(m=>({m,s:0,line:[m]})),done=0;
    for(let d=1;d<=(o.depth||30);d++){
      const now=[];let al=-MATE*2;
      try{for(const r of list){
        const bk=st.length;make(r.m);
        let s;if(seen.has(key())){s=0;pvs[1]=[]}else s=-ab(d-1,-MATE*2,o.all?MATE*2:-al,1,true);
        undo();now.push({m:r.m,s,line:[r.m,...(s>al||o.all?pvs[1]||[]:[])]});if(s>al)al=s;
      }}catch(e){if(e!==0)throw e;load(f);if(!done||(!o.all&&now.length)){const g=new Set(now.map(x=>x.m));list=[...now.sort((x,y)=>y.s-x.s),...list.filter(x=>!g.has(x.m))]}break}
      list=now.sort((x,y)=>y.s-x.s);done=d;
      if(Math.abs(list[0].s)>MATE-100&&MATE-Math.abs(list[0].s)<=d)break;
    }
    load(f);const a=moves(),names=x=>{const o=[];let n=0;for(const m of x){if(!moves().includes(m))break;o.push(san(m));make(m);n++}while(n--)undo();return o};
    return{score:list[0].s,line:names(list[0].line),depth:done,list:list.map(x=>({san:san(x.m,a),m:x.m,s:x.s}))};
  }
  return{load,fen,moves,san,find,make,undo,check,status,search,key,nm,sq,from,to,promo,flag,b,MATE,get side(){return side},king:s=>k[ki(s)]};
}

// ---------- state ----------
const KEY='chess-coach-1',$=i=>document.getElementById(i),C=Core();
const S={t:0,tab:'plan',stage:0,opp:'computer',level:0,color:'w',coach:true,warn:true,danger:true,on:'',flip:false,game:{start:START,sans:[],you:'w'},done:{},mine:[],kind:'m1',idx:{},lesson:0,step:0,open:0,log:{games:0,wins:{}},summary:{}};
let fens=[START],ply=0,fen=START,last=0,sel=-1,legal=[],can=null,onMove=null,pick=null,arrow=null,run=0,busy=false,over='',review=null,pz=null,llmErr='',lastFb='',net=null,saveT=0,ms=[],hintN=0;
let dirty=false;
// keepalive requests share a small browser allowance, so use one only when the page is closing.
async function send(leaving){
  clearTimeout(saveT);dirty=false;
  try{const r=await fetch('api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(S),keepalive:!!leaving});await r.text();if(!r.ok)throw 0}
  catch(e){dirty=true;clearTimeout(saveT);saveT=setTimeout(()=>send(),10000)}   // try again until the server is back
}
addEventListener('pagehide',()=>{if(dirty)send(true)});
function save(){S.t=Date.now();const p=PLAN.map(s=>s[2].filter(isDone).length+' of '+s[2].length);S.summary={updated:new Date().toISOString(),stage:PLAN[S.stage][0],stageProgress:p[S.stage],nextTask:(nextTask()||[])[2]||'Stage complete',gamesFinished:S.log.games,puzzlesSolved:Object.keys(S.done).filter(k=>k.includes('/')).length};
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}dirty=true;clearTimeout(saveT);saveT=setTimeout(()=>send(),700)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const say=(h,c='')=>{$('say').innerHTML=c?`<span class="${c}">${h}</span>`:h},talk=h=>{$('talk').innerHTML=h};
const turn=f=>f.split(' ')[1],col=p=>p>0?'w':'b',wait=t=>new Promise(r=>setTimeout(r,t));
const cap=x=>Math.max(-1500,Math.min(1500,x)),Up=s=>s[0].toUpperCase()+s.slice(1);

// ---------- small engine (all moves scored; used for easy levels and shortlists) ----------
let W=null,wid=0;const jobs={},E2=Core();
try{W=new Worker('worker.js');W.onmessage=e=>{const j=jobs[e.data.i];delete jobs[e.data.i];j?.ok(e.data.r)};W.onerror=()=>{W=null;for(const i in jobs)jobs[i].again()}}catch(e){W=null}
const local=(f,o)=>new Promise(r=>setTimeout(()=>r(E2.search(f,o)),20));
const small=(f,o)=>W?new Promise(ok=>{const i=++wid;jobs[i]={ok,again:()=>local(f,o).then(ok)};W.postMessage({i,f,o})}):local(f,o);

// ---------- Stockfish (feedback, hints, review, strong levels) ----------
let F=null,fOK=false,fJob=null,fQ=Promise.resolve();
try{F=new Worker('stockfish/stockfish-19-lite-single.js');
  F.onmessage=e=>{const l=String(e.data);if(l=='readyok'){fOK=true}else if(fJob){if(l.startsWith('info ')&&/ pv /.test(l)&&!/bound/.test(l))fJob.info=l;else if(l.startsWith('bestmove')){const j=fJob;fJob=null;j.ok({best:l.split(' ')[1],info:j.info||''})}}};
  F.onerror=()=>{fOK=false;F=null;const j=fJob;fJob=null;j?.ok(null)};
  F.postMessage('uci');F.postMessage('isready')}catch(e){F=null}
// o: {ms, elo (0 = full strength), start, uci: moves so far, for spotting repetitions}
function best(f,o={}){
  if(!fOK||!/K/.test(f)||!/k/.test(f))return small(f,{ms:o.ms,seen:o.seen});
  const p=fQ.then(()=>new Promise(ok=>{if(!F)return ok(null);fJob={ok};
    F.postMessage('setoption name UCI_LimitStrength value '+(o.elo?'true':'false'));if(o.elo)F.postMessage('setoption name UCI_Elo value '+o.elo);
    F.postMessage('position fen '+(o.start||f)+(o.uci?.length?' moves '+o.uci.join(' '):''));F.postMessage('go movetime '+(o.ms||400))}));
  fQ=p;return p.then(r=>{
    if(!r)return small(f,{ms:o.ms});
    const x=r.info.match(/score (cp|mate) (-?\d+)/),pv=(r.info.match(/ pv (.+)$/)||[,''])[1].trim().split(' ');const s=x?(x[1]=='cp'?+x[2]:+x[2]>0?30000-+x[2]:-30000-+x[2]):0;
    const line=[],H2=Core();H2.load(f);const b=H2.find(r.best);if(!b)return small(f,{ms:o.ms});const list=[{m:b,san:H2.san(b),s}];
    for(const u of pv){const m=H2.find(u);if(!m)break;line.push(H2.san(m));H2.make(m)}
    return{score:s,line:line.length&&line[0]==list[0].san?line:[list[0].san],list}});
}

// ---------- plan ----------
const solved=k=>Object.keys(S.done).filter(x=>x.startsWith(k+'/')).length;
const isDone=([k,a,b])=>k=='l'?!!S.done['l'+a]:k=='d'?!!S.done['d'+a]:k=='o'?!!S.done['o'+a]:k=='p'?solved(a)>=Math.min(b,PUZ[a].length):k=='g'?S.log.games>0:Object.keys(S.log.wins).some(l=>+l>=a);
const nextTask=()=>PLAN[S.stage][2].find(x=>!isDone(x));
function start(x){const[k,a]=x;if(k=='l'){S.lesson=a;S.step=0;go('learn')}else if(k=='d')drill(a);else if(k=='o'){S.open=a;go('open')}else if(k=='p'){S.kind=a;jump();go('prac')}else{S.opp='computer';S.level=a;S.tab='play';nav();newGame()}}
function planView(){
  const P=PLAN[S.stage],n=nextTask(),d=P[2].filter(isDone).length,more=x=>x[0]=='p'&&!isDone(x)?`${solved(x[1])} of ${Math.min(x[2],PUZ[x[1]].length)}`:'';
  const label=x=>x[0]=='p'?x[3]:x[2];
  $('panel').innerHTML=`<h2>Your training plan</h2><label>Your level<select id="stage">${PLAN.map((p,i)=>`<option value="${i}" ${i==S.stage?'selected':''}>${p[0]}</option>`).join('')}</select></label><p style="margin-top:12px">${P[1]}</p>
  <div class="bar" role="img" aria-label="${d} of ${P[2].length} steps done"><i style="width:${d/P[2].length*100}%"></i></div><p class="note">${d} of ${P[2].length} steps done</p>
  <div class="row">${n?`<button class="go" id="cont">${d?'Continue':'Start here'}: ${esc(label(n))}</button>`:S.stage<PLAN.length-1?'<button class="go" id="up">Move up to the next level</button>':'<p>You have finished the whole plan. Keep playing and reviewing your games.</p>'}</div>
  <ul class="list">${P[2].map((x,i)=>`<li><button data-task="${i}" ${x==n?'aria-current="true"':''}><span>${esc(label(x))}</span>${isDone(x)?'<i>Done</i>':`<span class="note">${more(x)}</span>`}</button></li>`).join('')}</ul>`;
  show(START);
}

// ---------- play ----------
const ucis=()=>ms.map(m=>C.nm(C.from(m))+C.nm(C.to(m))+(C.promo(m)?' pnbrq'[C.promo(m)]:''));
function replay(){C.load(S.game.start);fens=[S.game.start];ms=[];const ok=[];for(const s of S.game.sans){const m=C.find(s);if(!m)break;ok.push(s);C.make(m);ms.push(m);fens.push(C.fen())}S.game.sans=ok}
const keys=()=>fens.map(f=>f.split(' ').slice(0,4).join(' '));
const D=()=>S.game.drill!=null?DRILLS[S.game.drill]:null;
function result(){
  const G=S.game;if(G.res)return G.res;const f=fens.at(-1);C.load(f);const s=C.status(),w=C.side>0?'Black':'White',l=G.sans.at(-1)||'';
  if(s=='mate')return`Checkmate. ${w} wins.`;
  if(D()?.[3]=='queen'&&l.includes('='))return`${w} made a queen first and wins.`;
  const k=keys(),n=k.filter(x=>x==k.at(-1)).length;
  const r=s=='stalemate'?'Stalemate. The game is a draw.':s=='material'?'Draw: neither side has enough pieces to give mate.':s=='fifty'?'Draw: fifty moves each without a capture or pawn move.':n>2?'Draw: the same position came up three times.':'';
  return r||(D()?.[3]=='hold'&&G.sans.length>=50&&!/q/.test(f.split(' ')[0])?'You survived 25 moves. That is a draw held.':'');
}
const opp=()=>D()?'computer':S.opp,atEnd=()=>ply==fens.length-1;
function playView(){
  over=result();const f=fens[ply];
  show(f,ply?ms[ply-1]:0,atEnd()&&!over&&!busy?(opp()=='friend'?'both':S.game.you):null,played);
  const mv=S.game.sans,n0=+S.game.start.split(' ')[5]||1,off=turn(S.game.start)=='b'?1:0;let h='';
  for(let i=0;i<mv.length+off;i+=2){const c=j=>j<0?'<span>…</span>':mv[j]?`<button data-p="${j+1}" ${ply==j+1?'aria-current="true"':''}>${mv[j]}</button>`:'<i></i>';h+=`<span>${n0+i/2}</span>${c(i-off)}${c(i+1-off)}`}
  const dr=D(),chk=(id,on,t)=>`<label class="chk"><input type="checkbox" id="${id}" ${on?'checked':''}>${t}</label>`;
  $('panel').innerHTML=(dr?`<h2>${dr[0]}</h2><p>${dr[2]}</p>`:
  `<div class="seg" role="group" aria-label="Opponent">${[['computer','Computer'],['ai','Local AI'],['friend','Friend']].map(([k,t])=>`<button data-opp="${k}" aria-pressed="${S.opp==k}">${t}</button>`).join('')}</div>
  ${S.opp=='friend'?'':`<div class="set"><label>Strength<select id="level">${LEVELS.map((l,i)=>S.opp=='ai'&&i>3?'':`<option value="${i}" ${i==S.level?'selected':''}>${l.t}</option>`).join('')}</select></label><label>You play<select id="color"><option value="w">White</option><option value="b" ${S.color=='b'?'selected':''}>Black</option></select></label></div>`}
  ${S.opp=='ai'?'<p class="note">A chess engine picks a few sensible moves for this strength, and the language model on your Pi chooses one and tells you why.</p>':''}`)+
  `${over?`<h2>${over}</h2>`:''}
  ${llmErr?`<p class="bad">${llmErr}</p><div class="row"><button id="again" class="go">Try the local AI again</button><button id="sub">Let the computer move</button></div>`:''}
  <div id="moves">${h||'<p>Your moves will be listed here.</p>'}</div>
  <div class="row"><button id="new" class="${over||!mv.length?'go':''}">${dr?'Restart':'New game'}</button><button id="back" ${mv.length?'':'disabled'}>Take back</button><button id="hint" ${over||busy?'disabled':''}>Hint</button>${dr?'':`<button id="resign" ${over||!mv.length?'disabled':''}>Resign</button>`}</div>
  ${mv.length>3&&!dr?`<div class="row"><button id="rev" class="${over?'go':''}">Review my game</button><button id="pgn">Copy game</button></div>`:''}
  ${review?reviewHtml():''}
  <h3>Help while you play</h3>${chk('warn',S.warn,'Warn me before a move that loses a piece')}${chk('danger',S.danger,'Mark my pieces that can be taken')}${chk('fb',S.coach,'Tell me how good each move was')}`;
  const q=$('moves').querySelector('[aria-current=true]');$('moves').scrollTop=q?q.offsetTop-80:9999;
}
function push(m,san,f){S.game.sans.push(san);ms.push(m);fens.push(f);ply=fens.length-1;review=null;hintN=0;save()}
const matter=(f,s)=>{H.load(f);let e=0;for(const p of H.b)if(p&&Math.abs(p)<6)e+=Math.sign(p)*VAL[Math.abs(p)]*100;return s=='w'?e:-e};
let choice=null;
async function played(m,san,f){
  const id=run,b=fens.at(-1),me=turn(b),seen=keys(),no=Math.ceil((S.game.sans.length+1)/2);let x=null,y=null;
  say('');C.load(f);const st=C.status();
  if(S.warn&&!D()&&opp()!='friend'&&!st){
    busy=true;show(f,m);x=await best(b,{ms:250,seen});y=await best(f,{ms:250});if(id!=run)return;
    if(cap(y.score)+cap(x.score)>=180&&(y.score>28000||y.score+matter(b,me)>=160)){
      const r=y.line[0],ok=await new Promise(res=>{choice=res;say(`<b>Wait a moment.</b> After this, ${Side(foe(me))} can play: <b>${esc(moveWords(f,r))}</b>.<div class="row" style="margin:10px 0 0"><button class="go" data-c="0">Take it back</button><button data-c="1">Play it anyway</button></div>`,'')});
      choice=null;if(id!=run)return;say('');if(!ok){busy=false;playView();return}
    }
    busy=false;
  }
  push(m,san,f);playView();
  if(over){finish();return}
  const fb=S.coach?()=>feedback(id,b,f,san,no,seen,me,x,y):()=>{};
  if(opp()=='friend'){fb();return}
  if(opp()=='ai'){fb();reply(id)}else{await reply(id);if(id==run)fb()}
}
$('say').onclick=e=>{const b=e.target.closest('[data-c]');if(b&&choice)choice(+b.dataset.c)};
function finish(){
  const f=fens.at(-1),dr=D(),G=S.game;C.load(f);const st=C.status(),won=(st=='mate'&&col(-C.side)==G.you)||/survived/.test(over)||(dr?.[3]=='queen'&&turn(f)!=G.you&&/queen first/.test(over));
  if(dr){const drawOk=dr[3]=='hold'&&/draw/i.test(over);if(won||drawOk){S.done['d'+G.drill]=1;say('You did it. This one is ticked off.','good')}else say('Not this time. Press Restart to try again.','bad');save();return}
  if(G.sans.length<4||G.logged)return;G.logged=1;S.log.games++;const w=won||(/resigned/.test(over)&&over.endsWith(Side(G.you)+' wins.'));
  if(w&&opp()=='computer')S.log.wins[S.level]=(S.log.wins[S.level]||0)+1;save();
  say(w&&opp()=='computer'&&S.level<LEVELS.length-1?`Well played. Next time try <b>${LEVELS[S.level+1].t}</b>. First, review the game to see what to improve.`:'Good game. Press Review my game to see the moves that mattered most.',w?'good':'');
}
async function feedback(id,b,a,san,no,seen,me,x,y){
  x=x||await best(b,{ms:400,seen});y=y||await best(a,{ms:400});if(id!=run||S.tab!='play')return;C.load(a);if(C.status())return;
  const loss=x.line[0]==san?0:Math.max(0,cap(x.score)+cap(y.score)),n=`<b>${no}${me=='b'?'…':'.'} ${esc(san)}</b>`,v=virtues(b,san),why=v.length?` It ${v.slice(0,2).join(' and ')}.`:'';
  const bv=virtues(b,x.line[0]),bt=` Better was: <b>${esc(moveWords(b,x.line[0]))}</b> (${esc(x.line[0])})${bv.length?`, because it ${bv.slice(0,2).join(' and ')}`:''}.`,re=y.line[0]?` Now ${Side(foe(me))} can play: <b>${esc(moveWords(a,y.line[0]))}</b>.`:'';
  let t,c='';if(loss<30){t=`${n} is a very good move.${why}`;c='good'}else if(loss<80){t=`${n} is fine.${why}`;c='good'}else if(loss<150)t=`${n} is a little inaccurate.${bt}`;else{t=`${n} is a ${loss<300?'mistake':'serious mistake'}.${re}${bt}`;c='bad'}
  if(S.stage>2)t+=` <span class="note">(${loss?'-'+(loss/100).toFixed(1):'0.0'})</span>`;lastFb=t.replace(/<[^>]+>/g,'');say(t,c);
}
const noisy=(l,n)=>l.map(x=>[x,x.s+(Math.random()-.5)*2*n]).sort((p,q)=>q[1]-p[1]).map(x=>x[0]);
async function engineMove(id,lv){
  const f=fens.at(-1),L=lv<0?{elo:0}:LEVELS[lv],t=Date.now();let m;
  if(L.d){const r=await small(f,{all:true,depth:L.d,ms:900,seen:keys()});m=noisy(r.list,L.n)[0].m}
  else m=(await best(f,{ms:L.elo?500:1200,elo:L.elo,start:S.game.start,uci:ucis(),seen:keys()})).list[0].m;
  await wait(Math.max(0,400-(Date.now()-t)));if(id==run)commit(m);
}
function commit(m){C.load(fens.at(-1));const s=C.san(m);C.make(m);busy=false;llmErr='';push(m,s,C.fen());playView();if(over)finish()}
async function reply(id){
  if(over)return;busy=true;llmErr='';playView();
  if(opp()=='ai')return aiMove(id);
  await engineMove(id,D()?(D()[3]=='queen'?1:-1):S.level);
}
async function llm(task,prompt,{signal,onText,on}={}){
  const r=await fetch('api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task,prompt,on}),signal});
  if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'HTTP '+r.status);
  const d=new TextDecoder(),rd=r.body.getReader();let t='';for(;;){const{done,value}=await rd.read();if(done)break;t+=d.decode(value,{stream:true});onText?.(t)}
  return{text:t.trim(),model:r.headers.get('X-Model')||''};
}
let mv8=null;
async function aiMove(id){
  const f=fens.at(-1),me=turn(f),L=LEVELS[Math.min(S.level,3)];talk('The local AI is thinking…');
  const r=await small(f,{all:true,depth:Math.max(L.d,2),ms:900,seen:keys()});if(id!=run)return;
  // Two to four candidates that suit the strength, in random order, each with checked facts.
  const c=noisy(r.list,L.n).slice(0,4).sort(()=>Math.random()-.5),why=c.map(x=>virtues(f,x.san)),win=c.find(x=>x.san.endsWith('#'));
  if(win){commit(win.m);talk(`<b>The local AI played ${esc(win.san)}.</b>`);return}
  const p=`You play chess as ${Side(me)} against a beginner. Choose one of these moves:\n${c.map((x,i)=>`${i+1}. ${moveWords(f,x.san)}${why[i].length?' ('+why[i].join(', ')+')':''}`).join('\n')}\nAnswer with the number, then one short friendly sentence saying why. Example: 2. I want my knight in the centre.`;
  mv8?.abort();const ab=mv8=new AbortController(),tm=setTimeout(()=>ab.abort(),75e3);
  try{
    const a=await llm('move',p,{signal:ab.signal});if(id!=run)return;
    const n=a.text.match(/[1-4]/),i=n&&+n[0]<=c.length?+n[0]-1:-1;
    if(i<0){commit(c[0].m);talk(`<b>The computer played ${esc(c[0].san)}</b>, because the local AI gave no clear choice.`);return}
    const said=a.text.replace(/^[^A-Za-z]*(?:move|number|answer)?[^A-Za-z]*/i,'').replace(/\s+/g,' ').slice(0,180);
    commit(c[i].m);talk(`<b>${esc(Up(moveWords(f,c[i].san)))} (${esc(c[i].san)}).</b>${why[i].length?` It ${why[i].slice(0,2).join(' and ')}.`:''}${said?`<br>“${esc(said)}”`:''}<br><span class="note">${esc(a.model)}</span>`);
  }catch(e){if(id!=run)return;busy=false;talk('');llmErr=e.name=='AbortError'?'The local AI took too long.':`The local AI did not answer (${esc(e.message)}).`;playView()}finally{clearTimeout(tm)}
}
function newGame(start=START,dr=null){run++;mv8?.abort();busy=false;llmErr='';review=null;over='';hintN=0;arrow=null;lastFb='';S.game={start,sans:[],you:dr!=null?'w':S.color};if(dr!=null)S.game.drill=dr;if(S.opp=='ai'&&S.level>3)S.level=3;replay();ply=0;talk('');
  if(opp()!='friend')S.flip=S.game.you=='b';layout();save();say('');playView();if(opp()!='friend'&&turn(start)!=S.game.you)reply(run)}
function drill(i){S.tab='play';nav();newGame(DRILLS[i][1],i)}
async function hint(){const id=run,f=fen,r=await best(f,{ms:600});if(id!=run||f!=fen||!r.list.length)return;const m=r.list[0].m,s=r.list[0].san,v=virtues(f,s);C.load(f);const p=NAME[Math.abs(C.b[C.from(m)])];
  if(hintN++%2==0){arrow=[C.from(m),C.from(m)];say(`Look at your <b>${p} on ${C.nm(C.from(m))}</b>. Press Hint again to see the move.`)}else{arrow=[C.from(m),C.to(m)];say(`Try <b>${esc(moveWords(f,s))}</b> (${esc(s)}).${v.length?` It ${v.slice(0,2).join(' and ')}.`:''}`)}draw()}
async function doReview(){
  const id=++run;busy=true;playView();const sc=[],n=fens.length;
  for(let i=0;i<n;i++){say(`Checking position ${i+1} of ${n}…`);C.load(fens[i]);const st=C.status();sc.push(st=='mate'?{score:-1500,line:[]}:st?{score:0,line:[]}:await best(fens[i],{ms:S.stage>2?500:220}));if(id!=run)return}
  const all=S.game.sans.map((s,i)=>({i,s,best:sc[i].line[0],re:sc[i+1].line[0],l:sc[i].line[0]==s?0:Math.max(0,cap(sc[i].score)+cap(sc[i+1].score)),w:turn(fens[i])})).filter(x=>opp()=='friend'||x.w==S.game.you);
  const bad=all.filter(x=>x.l>=(S.stage>2?80:130));review={n:all.length,ok:all.filter(x=>x.l<50).length,bad:[...bad].sort((a,b)=>b.l-a.l).slice(0,8).sort((a,b)=>a.i-b.i)};
  for(const x of review.bad)if(!S.mine.some(q=>q.f==fens[x.i]))S.mine.unshift({f:fens[x.i],s:[x.best],bad:x.s});S.mine=S.mine.slice(0,60);busy=false;save();say('');playView();
}
const reviewHtml=()=>`<h3>Game review</h3><p>${review.ok} of ${review.n} moves were close to Stockfish's choice.${review.bad.length?' These cost the most. Practise them under Practice, My mistakes.':' There were no big mistakes.'}</p><ul class="list">${review.bad.map(x=>`<li><button data-rv="${x.i}"><span><b>${1+(x.i>>1)}${x.i%2?'…':'.'} ${esc(x.s)}</b>, better was ${esc(x.best)}</span><span class="bad">-${(x.l/100).toFixed(1)}</span></button></li>`).join('')}</ul>`;
const pgnText=()=>{let s='';const n0=+S.game.start.split(' ')[5]||1,o=turn(S.game.start)=='b'?1:0;S.game.sans.forEach((m,i)=>{const j=i+o;s+=(j%2?(i?'':n0+'... '):(n0+j/2)+'. ')+m+' '});return s.trim()};

// ---------- lessons ----------
const lessonStage=i=>i<11?0:i<14?1:i<20?2:i<25?3:4;
function learnView(){
  const L=LESSONS[S.lesson],st=L[1][S.step],lf=st.f;let n=0;
  const mark=()=>{if(S.step==L[1].length-1){S.done['l'+S.lesson]=1;save()}panel(true)};
  const cb=(m,s,f)=>{
    if(st.g=='take'){n++;const p=f.split(' ');p[1]='w';f=p.join(' ');if(!/p/.test(p[0])){show(f,m);say(`Done in ${n} move${n>1?'s':''}.`,'good');mark()}else show(f,m,'w',cb);return}
    const good=st.a.some(a=>a.replace(/[+#]/g,'')==s.replace(/[+#]/g,''))||(st.a[0].endsWith('#')&&s.endsWith('#'));show(f,m);
    if(good){say(st.ok||'Exactly right.','good');mark()}
    else{C.load(f);say(C.status()=='stalemate'?'That is stalemate: Black has no legal move but is not in check, so it is a draw. Try again.':`${esc(s)} is legal, but it is not the move for this task. Try again.`,'bad');const id=run;setTimeout(()=>{if(id==run)show(lf,0,'w',cb)},1200)}
  };
  const panel=ok=>{const cur=lessonStage(S.lesson);$('panel').innerHTML=`<h2>${L[0]}</h2><p>${st.t}</p><div class="row">${ok?`<button class="go" id="lnext">${S.step<L[1].length-1?'Next step':'Back to my plan'}</button>`:''}<button id="lagain">${ok?'Do it again':'Reset'}</button>${!ok&&st.g=='move'?'<button id="lshow">Show me</button>':''}<span class="note" style="align-self:center">Step ${S.step+1} of ${L[1].length}</span></div>${PLAN.map((p,g)=>`<details ${g==cur?'open':''}><summary>${p[0]}</summary><ul class="list">${LESSONS.map((x,i)=>lessonStage(i)!=g?'':`<li><button data-l="${i}" ${i==S.lesson?'aria-current="true"':''}><span>${x[0]}</span>${S.done['l'+i]?'<i>Done</i>':''}</button></li>`).join('')}</ul></details>`).join('')}<details><summary>Chess words explained</summary><dl>${WORDS.map(w=>`<dt>${w[0]}</dt><dd>${w[1]}</dd>`).join('')}</dl></details>`;
    if($('lshow'))$('lshow').onclick=()=>{C.load(lf);const m=C.find(st.a[0]);show(lf,0,'w',cb);arrow=[C.from(m),C.to(m)];say(`The move is <b>${esc(moveWords(lf,st.a[0]))}</b>. Now play it.`);draw()}};
  if(st.g=='info'){panel(true);show(lf);if(S.step==L[1].length-1)mark();return}
  if(st.g=='squares'){let i=0;panel(false);show(lf);say(`Tap <b>${st.a[0]}</b>.`);pick=s=>{const q=C.nm(s);if(q==st.a[i]){if(++i==st.a.length){pick=null;say('You can read the board now.','good');mark()}else say(`Yes. Now tap <b>${st.a[i]}</b>.`,'good')}else say(`That is ${q}. Look for <b>${st.a[i]}</b>: letter ${st.a[i][0]}, then number ${st.a[i][1]}.`,'bad')};return}
  panel(false);show(lf,0,'w',cb);
}

// ---------- practice ----------
const pool=()=>S.kind=='mine'?S.mine:PUZ[S.kind]||[],pkey=z=>S.kind+'/'+z.f;
function jump(){const P=pool();if(!P.length)return;const from=S.idx[S.kind]||0;for(const want of[z=>!S.done[pkey(z)],z=>S.done[pkey(z)]==2])for(let i=0;i<P.length;i++){const j=(from+i)%P.length;if(want(P[j])){S.idx[S.kind]=j;return}}S.idx[S.kind]=(from+1)%P.length}
const kinds=()=>`<label>What to practise<select id="kind">${KINDS.map(([k,t])=>`<option value="${k}" ${S.kind==k?'selected':''}>${t}${PUZ[k]?` (${solved(k)} of ${PUZ[k].length})`:''}</option>`).join('')}</select></label><div style="height:16px"></div>`;
function pracView(){
  if(S.kind=='end'){$('panel').innerHTML=kinds()+`<h2>Endgame drills</h2><p>Finish these against Stockfish at full strength.</p>${PLAN.map((p,g)=>`<h3>${p[0]}</h3><ul class="list">${DRILLS.map((d,i)=>d[4]!=g?'':`<li><button data-d="${i}"><span>${d[0]}</span>${S.done['d'+i]?'<i>Done</i>':''}</button></li>`).join('')}</ul>`).join('')}`;S.flip=false;layout();show(DRILLS[1][1]);return}
  const P=pool();if(!P.length){$('panel').innerHTML=kinds()+'<h2>No mistakes saved yet</h2><p>Play a game and press Review my game. Every big mistake turns into a puzzle here, so you can find the better move.</p><div class="row"><button class="go" id="toplay">Play a game</button></div>';show(START);return}
  const i=(S.idx[S.kind]||0)%P.length,z=P[i],w=turn(z.f);pz=z;let k=0,clean=true;S.flip=w=='b';layout();
  const win=t=>{S.done[pkey(z)]=clean&&!z.seen||S.done[pkey(z)]==1?1:2;delete z.seen;save();say(t,'good');panel(true)};
  const wrong=(s,back,m,f,r)=>{clean=false;show(f,m);say(`${esc(s)} is not it.${r?` ${Side(foe(w))} can answer: <b>${esc(moveWords(f,r))}</b>.`:' Look at checks, captures and threats, then try again.'}`,'bad');const id=run;setTimeout(()=>{if(id==run)show(...back,w,cb)},r?2200:1200)};
  const cb=async(m,s,f)=>{
    const at=fen,lm=last,id=run;
    if(S.kind=='mine'){
      show(f,m);say('Checking your move…');const a=await best(z.f,{ms:500}),b=await best(f,{ms:500});if(id!=run)return;C.load(f);const st=C.status(),v=st=='mate'?1500:st?0:-cap(b.score);
      if(s==z.s[0]||s==a.line[0]||cap(a.score)-v<60)win(`<b>${esc(s)}</b> is much better than ${esc(z.bad)}, which you played in the game.`);else wrong(s,[z.f,0],m,f,b.line[0]);return}
    const lastOne=k>=z.s.length-1,mate=S.kind[0]=='m';
    if(s!=z.s[k]&&!(mate&&lastOne&&s.endsWith('#'))){show(f,m);const r=await best(f,{ms:200});if(id!=run)return;return wrong(s,[at,lm],m,f,r.line[0])}
    show(f,m);if(lastOne)return win(mate?`<b>${esc(s)}</b> is mate. Solved.`:`<b>${esc(s)}</b> is right.${virtues(at,s).length?` It ${virtues(at,s).slice(0,2).join(' and ')}.`:''}`);
    say('Yes. Keep going.','good');await wait(600);if(id!=run)return;C.load(f);const q=C.find(z.s[k+1]);C.make(q);k+=2;show(C.fen(),q,k<z.s.length?w:null,cb);if(k>=z.s.length)win('Solved.')
  };
  const T={m1:'mate in one move',m2:'force mate in two moves',m3:'force mate in three moves',mine:'find a better move'}[S.kind]||'win material';
  const panel=ok=>{$('panel').innerHTML=kinds()+`<h2>${Side(w)} to play and ${T}</h2>${z.bad?`<p>In your game you played ${esc(z.bad)}.</p>`:''}<div class="row"><button class="${ok?'go':''}" id="pnext">${ok?'Next puzzle':'Skip'}</button><button id="phint">Hint</button><button id="psol">Show answer</button><button id="pagain">Reset</button></div><p class="note">Puzzle ${i+1} of ${P.length}. Puzzles you needed help with come back once you have been through the rest.</p>`;
    $('phint').onclick=()=>{z.seen=1;if(S.kind=='mine'||ok)return hint();C.load(fen);const m=C.find(z.s[k]);if(!m)return;arrow=[C.from(m),C.from(m)];say(`Start with the ${NAME[Math.abs(C.b[C.from(m)])]} on <b>${C.nm(C.from(m))}</b>.`);draw()};
    $('psol').onclick=()=>{run++;z.seen=1;C.load(z.f);const m=C.find(z.s[0]);show(z.f);arrow=[C.from(m),C.to(m)];draw();say(`The answer is <b>${z.s.map(esc).join(' ')}</b>. Press Reset to play it yourself.`)}};
  panel(false);show(z.f,0,w,cb);
}

// ---------- openings ----------
const LEV=['Beginner','Club player','Improver','Improver','Advanced','Club player','Improver','Advanced'];
function openView(){
  const[n,c,l,notes]=OPEN[S.open],mv=l.split(' ');S.flip=c=='b';layout();let i=0,f=START,miss=0;const id=run,mine=()=>(i%2?'b':'w')==c;
  const panel=()=>{const j=i>>1,end=i>=mv.length||(!mine()&&i+1>=mv.length);$('panel').innerHTML=`<h2>${n}</h2><p>You play ${Side(c)}. ${end?'That is the whole line.':`<b>Your next idea:</b> ${notes[c=='w'?(i+1)>>1:j]||''}`}</p><p class="note">${mv.slice(0,i).map((m,k)=>(k%2?'':(k/2+1)+'. ')+m).join(' ')||'No moves yet.'}</p><div class="row"><button id="oshow" ${end?'hidden':''}>Show the move</button><button id="oagain" class="${end?'go':''}">Start over</button>${end?'<button id="oplay">Play on from here</button>':''}</div><h3>All openings</h3><ul class="list">${OPEN.map((x,k)=>`<li><button data-o="${k}" ${k==S.open?'aria-current="true"':''}><span>${x[0]}, as ${Side(x[1])}</span>${S.done['o'+k]?'<i>Learned</i>':`<span class="note">${LEV[k]}</span>`}</button></li>`).join('')}</ul>`;
    if(end){S.done['o'+S.open]=1;save()}
    if($('oshow'))$('oshow').onclick=()=>{C.load(f);const m=C.find(mv[i]);if(!m||!mine())return;arrow=[C.from(m),C.to(m)];say(`Play <b>${esc(moveWords(f,mv[i]))}</b> (${mv[i]}).`);draw()};
    if($('oplay'))$('oplay').onclick=()=>{S.color=c;S.tab='play';S.opp='computer';nav();newGame();run++;busy=false;S.game.sans=mv.slice(0,i);replay();ply=fens.length-1;save();playView();if(turn(fens[ply])!=c)reply(run)}};
  const step=m=>{C.load(f);C.make(m);f=C.fen();i++;return m};
  const cb=(m,s)=>{if(s.replace(/[+#]/g,'')!=mv[i].replace(/[+#]/g,'')){show(f,last,c,cb);say(`${esc(s)} is not this line.${++miss>1?' Press Show the move if you are stuck.':''}`,'bad');return}
    miss=0;step(m);show(f,m);say('Right.','good');panel();next()};
  const next=async()=>{if(i>=mv.length){say('You know this line.','good');return}if(!mine()){await wait(600);if(id!=run)return;C.load(f);const m=step(C.find(mv[i]));show(f,m,i<mv.length?c:null,cb);panel();if(i>=mv.length)say('You know this line.','good')}};
  panel();show(f,0,mine()?c:null,cb);next();
}

// ---------- coach ----------
let ctl=null;
const ASKS={plan:['How should I practise each day?','What should I learn first?'],play:['What should I think about here?','What is my opponent threatening?','Was my last move good?'],learn:['Explain this more simply','When does this matter in a game?'],prac:['Give me a nudge, not the answer'],open:['What is the plan in this opening?','What should I avoid here?']};
async function ask(q){
  if(!q.trim())return;const A=$('ans'),Fx=$('facts');ctl?.abort();const me=ctl=new AbortController(),f=fen;let known=[],ctx='';
  A.textContent='Looking at the position…';Fx.innerHTML='';$('askb').disabled=true;
  const kings=/K/.test(f)&&/k/.test(f),you=S.tab=='play'&&opp()!='friend'?S.game.you:S.tab=='prac'&&pz?turn(pz.f):turn(f);
  if(kings&&S.tab!='plan'&&S.tab!='learn'){
    known=facts(f,you);
    if(S.tab=='play'){C.load(f);if(!C.status()){const r=await best(f,{ms:600});if(me.signal.aborted)return;const t=turn(f);
      if(r.line[0])known.push(t==you||opp()=='friend'?`A strong move here: ${moveWords(f,r.line[0])} (${r.line[0]})${virtues(f,r.line[0]).length?'. It '+virtues(f,r.line[0]).slice(0,2).join(' and '):''}.`:`The opponent's best move is ${moveWords(f,r.line[0])} (${r.line[0]}).`);
      const u=t==you?-r.score:r.score,v=-u;known.push(Math.abs(v)>28000?(v>0?'You can force checkmate.':'You are facing forced checkmate.'):v>150?'You are clearly ahead.':v<-150?'You are clearly behind.':'The game is roughly balanced.')}
      if(/last move/i.test(q)&&lastFb)known.push('About the last move: '+lastFb)}}
  ctx=S.tab=='learn'?`Lesson: ${LESSONS[S.lesson][0]}. ${LESSONS[S.lesson][1][S.step].t}`:S.tab=='prac'?`The learner is solving a puzzle: ${KINDS.find(k=>k[0]==S.kind)[1]}. Do not name the solution.`:S.tab=='open'?`Opening: ${OPEN[S.open][0]}, learner plays ${Side(OPEN[S.open][1])}. Ideas: ${OPEN[S.open][3].join(' ')}`:S.tab=='plan'?`Training plan stage: ${PLAN[S.stage][0]}. Next steps: ${PLAN[S.stage][2].filter(x=>!isDone(x)).slice(0,4).map(x=>x[0]=='p'?x[3]:x[2]).join('; ')}.`:`The learner plays ${Side(you)}.`;
  if(known.length)Fx.innerHTML=`<b>What the engine sees</b><ul>${known.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  A.textContent='The local AI is writing…';
  const p=`You are a kind chess coach. The learner's level: ${PLAN[S.stage][0]}.\n${ctx}\n${known.length?'Checked facts about the position:\n- '+known.join('\n- ')+'\n':''}Question: ${q.slice(0,400)}\nAnswer in at most 80 words, in simple language, without markdown. Use only the facts above when you talk about pieces and squares. Never invent moves. End with one simple habit to remember.`;
  try{const r=await llm('coach',p,{signal:me.signal,on:S.on||undefined,onText:t=>{if(ctl==me)A.textContent=t}});if(ctl==me)A.innerHTML=esc(r.text)+`<br><span class="note">${esc(r.model)}, running on your Pi. Small models can be wrong; the engine's facts above are checked.</span>`}
  catch(e){if(ctl==me)A.textContent=`The local AI did not answer (${e.message}).${known.length?' The engine facts above still hold.':''}`}
  if(ctl==me)$('askb').disabled=false;
}
async function status(){try{net=await(await fetch('api/status')).json();const o=[];for(const b of['cpu','hat'])o.push(`<option value="${b}" ${(S.on||net.use.coach)==b?'selected':''}>${net[b].ok?esc(net[b].model):'Not available'}, on the ${net[b].label}</option>`);$('on').innerHTML=o.join('');$('net').innerHTML=net.cpu.ok||net.hat.ok?'':`<span class="bad">No local model is reachable. AI HAT: ${esc(net.hat.error)}. Processor: ${esc(net.cpu.error)}.</span>`}catch(e){$('net').textContent='The chess server is not reachable.'}}

// ---------- wiring ----------
const TABS=[['plan','My plan'],['learn','Lessons'],['prac','Practice'],['open','Openings'],['play','Play']];
function nav(){$('nav').innerHTML=TABS.map(([k,t])=>`<button data-t="${k}" ${S.tab==k?'aria-current="page"':''}>${t}</button>`).join('');$('asks').innerHTML=ASKS[S.tab].map(q=>`<button data-q="${q}">${q}</button>`).join('');for(const i of['first','prev','next'])$(i).hidden=S.tab!='play'}
function go(t){run++;ctl?.abort();mv8?.abort();ctl=null;pick=null;$('askb').disabled=false;$('ans').textContent='';$('facts').innerHTML='';S.tab=t;arrow=null;hintN=0;say('');talk('');busy=false;llmErr='';nav();save();
  if(t=='play'){replay();ply=fens.length-1;if(opp()!='friend')S.flip=S.game.you=='b';layout();playView();if(!over&&opp()!='friend'&&turn(fens[ply])!=S.game.you)reply(run)}
  else if(t=='learn'||t=='plan'){S.flip=false;layout();t=='plan'?planView():learnView()}else if(t=='prac')pracView();else openView()}
$('nav').onclick=e=>{const b=e.target.closest('[data-t]');if(b)go(b.dataset.t)};
$('asks').onclick=e=>{const b=e.target.closest('[data-q]');if(b)ask(b.dataset.q)};
$('askf').onsubmit=e=>{e.preventDefault();ask($('askq').value)};$('on').onchange=e=>{S.on=e.target.value;save()};
$('flip').onclick=()=>{S.flip=!S.flip;layout();draw()};
const seek=p=>{if(S.tab!='play'||choice)return;ply=Math.max(0,Math.min(fens.length-1,p));arrow=null;playView()};
$('first').onclick=()=>seek(0);$('prev').onclick=()=>seek(ply-1);$('next').onclick=()=>seek(ply+1);
addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName))return;if(e.key=='ArrowLeft')seek(ply-1);if(e.key=='ArrowRight')seek(ply+1)});
$('panel').onchange=e=>{const t=e.target,i=t.id;if(i=='level')S.level=+t.value;if(i=='warn'||i=='danger')S[i]=t.checked;if(i=='danger')draw();if(i=='fb')S.coach=t.checked;
  if(i=='stage'){S.stage=+t.value;const L=[0,1,3,4,7][S.stage];if(!S.game.sans.length)S.level=L;S.warn=S.danger=S.stage<3;save();return go('plan')}if(i=='kind'){S.kind=t.value;jump();return go('prac')}
  if(i=='color'){S.color=t.value;if(!S.game.sans.length||S.game.sans.length==1&&S.game.you=='b')newGame();else say('Your colour changes in the next game.')}save()};
$('panel').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,i=b.id;
  if(d.task)start(PLAN[S.stage][2][+d.task]);else if(i=='cont')start(nextTask());else if(i=='up'){S.stage++;S.warn=S.danger=S.stage<3;save();go('plan')}
  else if(d.p)seek(+d.p);
  else if(d.opp){if(S.opp==d.opp)return;S.opp=d.opp;if(d.opp=='ai'&&S.level>3)S.level=3;run++;mv8?.abort();busy=false;llmErr='';say('');talk('');save();playView();if(!over&&d.opp!='friend'&&turn(fens.at(-1))!=S.game.you){ply=fens.length-1;reply(run)}}
  else if(i=='new')newGame(S.game.start,S.game.drill??null);
  else if(i=='back'){run++;mv8?.abort();choice=null;talk('');busy=false;llmErr='';review=null;delete S.game.res;const g=S.game.sans,t=j=>(j%2==0)==(turn(S.game.start)=='w')?'w':'b';g.pop();if(opp()!='friend')while(g.length&&t(g.length)!=S.game.you)g.pop();replay();ply=fens.length-1;arrow=null;save();say('');playView();if(!over&&opp()!='friend'&&turn(fens[ply])!=S.game.you)reply(run)}
  else if(i=='hint'){if(!atEnd())seek(fens.length-1);hint()}
  else if(i=='resign'){run++;mv8?.abort();choice=null;busy=false;llmErr='';const l=opp()=='friend'?turn(fens.at(-1)):S.game.you;S.game.res=`${Side(l)} resigned. ${Side(foe(l))} wins.`;save();playView();finish()}
  else if(i=='rev')doReview();
  else if(d.rv){const x=review.bad.find(q=>q.i==+d.rv);ply=x.i;playView();C.load(fens[x.i]);const m=C.find(x.best),v=virtues(fens[x.i],x.best);arrow=[C.from(m),C.to(m)];draw();say(`You played <b>${esc(x.s)}</b>.${x.re?` It allowed: ${esc(moveWords(fens[x.i+1],x.re))}.`:''} The arrow shows the better move: <b>${esc(moveWords(fens[x.i],x.best))}</b>${v.length?`, which ${v.slice(0,2).join(' and ')}`:''}.`)}
  else if(i=='pgn'){try{await navigator.clipboard.writeText(pgnText());b.textContent='Copied'}catch(_){say(esc(pgnText()))}}
  else if(i=='again')reply(run);else if(i=='sub'){llmErr='';busy=true;playView();engineMove(run,Math.min(S.level,3))}
  else if(d.l){S.lesson=+d.l;S.step=0;go('learn')}else if(i=='lagain')go('learn');
  else if(i=='lnext'){if(S.step<LESSONS[S.lesson][1].length-1){S.step++;go('learn')}else go('plan')}
  else if(d.d)drill(+d.d);else if(i=='toplay')go('play');else if(i=='pagain')go('prac');else if(i=='pnext'){S.idx[S.kind]=((S.idx[S.kind]||0)+1)%pool().length;jump();go('prac')}
  else if(d.o){S.open=+d.o;go('open')}else if(i=='oagain')go('open');
};
// Newest copy wins: this browser's or the server's, so you can switch between phone and computer.
addEventListener('DOMContentLoaded',async()=>{let a=null,b=null;try{a=JSON.parse(localStorage.getItem(KEY))}catch(e){}try{b=await(await fetch('api/progress')).json()}catch(e){}
  const s=[a,b].filter(x=>x&&x.game).sort((x,y)=>(y.t||0)-(x.t||0))[0];if(s)Object.assign(S,s);go(TABS.some(t=>t[0]==S.tab)?S.tab:'plan');status()});

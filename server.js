// Chess coach server. No dependencies: Node's standard library only.
// It serves the app, saves progress, and passes questions to the Pi's two model servers.
const http=require('http'),fs=require('fs'),path=require('path');
const env=(k,d)=>process.env[k]||d;
const PORT=+env('PORT',8090),DATA=env('DATA_DIR','/data'),PUB=path.join(__dirname,'public');
const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
const BACK={
  hat:{label:'AI HAT',url:env('HAT_URL','http://host.docker.internal:8000').replace(/\/$/,''),want:list(env('HAT_MODELS','qwen2.5-instruct:1.5b,qwen2.5:1.5b,qwen2:1.5b')),first:90e3},
  cpu:{label:'processor',url:env('CPU_URL','http://host.docker.internal:11434').replace(/\/$/,''),want:list(env('CPU_MODELS','gemma3:4b,gemma3:1b')),first:240e3}};
const USE={move:env('MOVE_ON','hat'),coach:env('COACH_ON','cpu')};
for(const k in USE)if(!BACK[USE[k]]){console.error(`${k.toUpperCase()}_ON must be "hat" or "cpu"`);process.exit(1)}
const other=b=>b=='hat'?'cpu':'hat';

// Which of the wanted models does this backend have? Remembered for a minute.
async function model(b){
  const B=BACK[b];if(B.t>Date.now())return B.model;
  let m='',err='';
  try{const r=await fetch(B.url+'/api/tags',{signal:AbortSignal.timeout(4000)});if(!r.ok)throw Error('HTTP '+r.status);
    const have=((await r.json()).models||[]).map(x=>x.name||x.model);
    m=B.want.find(w=>have.includes(w)||have.includes(w+':latest'))||'';if(!m)err=`none of ${B.want.join(', ')} is installed`;
  }catch(e){err=e.name=='TimeoutError'?'no answer':'cannot connect'+(e.message.startsWith('HTTP')?` (${e.message})`:'')}
  B.model=m;B.err=err;B.t=Date.now()+(m?60e3:5e3);return m;
}
// hailo-ollama can fail on raw newlines, quotes and backslashes inside a message, so keep its text plain.
const plain=s=>s.replace(/\\/g,'/').replace(/"/g,"'").replace(/\s+/g,' ').trim();

async function generate(b,prompt,signal,onText){
  const B=BACK[b],m=await model(b);if(!m)throw Error(B.err);
  const body=b=='hat'
    ?{model:m,messages:[{role:'user',content:plain(prompt)}],stream:true}               // no tools, format or options: the HAT server rejects some of them
    :{model:m,messages:[{role:'user',content:prompt}],stream:true,think:false,keep_alive:'10m',options:{temperature:.4,num_predict:260}};
  const quiet=new AbortController();let timer=setTimeout(()=>quiet.abort(),B.first);
  try{
    const post=()=>fetch(B.url+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.any([signal,quiet.signal])});
    let r=await post();if(r.status==400&&'think' in body){delete body.think;r=await post()}   // some models refuse the think setting
    if(!r.ok)throw Error('HTTP '+r.status);
    const dec=new TextDecoder();let buf='',all='',sent=0;
    const line=l=>{if(!l.trim())return;const j=JSON.parse(l);if(j.error)throw Error(j.error);all+=j.message?.content||'';
      const clean=all.replace(/<think>[\s\S]*?(<\/think>|$)/g,'').trimStart();if(clean.length>sent){onText(clean.slice(sent),m);sent=clean.length}};
    for await(const c of r.body){clearTimeout(timer);timer=setTimeout(()=>quiet.abort(),60e3);buf+=dec.decode(c,{stream:true});let i;while((i=buf.indexOf('\n'))>=0){line(buf.slice(0,i));buf=buf.slice(i+1)}}
    line(buf);if(!sent)throw Error('empty answer');
  }finally{clearTimeout(timer)}
}
// One question at a time per backend: two at once are slower than one after the other.
const queue={hat:Promise.resolve(),cpu:Promise.resolve()};
const inLine=(b,f)=>{const p=queue[b].then(f);queue[b]=p.catch(()=>{});return p};

const body=(q,max)=>new Promise((ok,no)=>{let s='',n=0;q.setEncoding('utf8');q.on('data',c=>{n+=c.length;if(n>max){no(Object.assign(Error('too large'),{code:413}));q.pause()}else s+=c});q.on('end',()=>ok(s));q.on('error',no)});
const json=(r,o,c=200)=>{r.writeHead(c,{'Content-Type':'application/json','Cache-Control':'no-store'});r.end(JSON.stringify(o))};
const FILE=path.join(DATA,'progress.json');
const readP=()=>{try{return JSON.parse(fs.readFileSync(FILE,'utf8'))}catch{return null}};
const TYPE={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',woff2:'font/woff2',txt:'text/plain; charset=utf-8',svg:'image/svg+xml',wasm:'application/wasm'};

async function handle(q,r){
  const u=new URL(q.url,'http://x').pathname;
  r.setHeader('X-Content-Type-Options','nosniff');r.setHeader('Referrer-Policy','no-referrer');
  r.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'");
  if(q.method=='POST'){
    // Requiring JSON stops other websites from posting here through your browser.
    if(!/^application\/json/.test(q.headers['content-type']||''))return json(r,{error:'send JSON'},415);
    let d;try{d=JSON.parse(await body(q,u=='/api/chat'?12e3:1e6))}catch(e){return json(r,{error:e.code==413?'too large':'bad JSON'},e.code||400)}
    if(u=='/api/progress'){if(!d||typeof d!='object'||!d.game)return json(r,{error:'not a progress file'},400);
      fs.writeFileSync(FILE+'.tmp',JSON.stringify(d));fs.renameSync(FILE+'.tmp',FILE);return json(r,{ok:true})}
    if(u=='/api/chat'){
      if(!USE[d.task]||typeof d.prompt!='string')return json(r,{error:'bad request'},400);
      const gone=new AbortController();r.on('close',()=>gone.abort());
      const b1=BACK[d.on]?d.on:USE[d.task],why=[];
      for(const b of[b1,other(b1)]){
        try{await inLine(b,()=>{if(gone.signal.aborted)return;return generate(b,d.prompt,gone.signal,(t,m)=>{if(!r.headersSent)r.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Model':m});r.write(t)})});return r.end()}
        catch(e){if(gone.signal.aborted)return;console.warn(`${b}: ${e.message}`);why.push(`${BACK[b].label}: ${e.message}`);if(r.headersSent)return r.end()}
      }
      return json(r,{error:why.join('; ')},502);
    }
    return json(r,{error:'not found'},404);
  }
  if(q.method!='GET'&&q.method!='HEAD')return json(r,{error:'not allowed'},405);
  if(u=='/healthz')return json(r,{ok:true});
  if(u=='/api/progress')return json(r,readP());
  if(u=='/api/summary')return json(r,readP()?.summary||{message:'No progress saved yet'});
  if(u=='/api/status'){const o={};await Promise.all(Object.keys(BACK).map(async b=>{const m=await model(b);o[b]={label:BACK[b].label,ok:!!m,model:m,error:BACK[b].err}}));return json(r,{...o,use:USE})}
  const f=path.join(PUB,path.normalize(u=='/'?'/index.html':u));
  if(!f.startsWith(PUB+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return json(r,{error:'not found'},404);
  r.writeHead(200,{'Content-Type':TYPE[path.extname(f).slice(1)]||'application/octet-stream','Cache-Control':'no-cache'});r.end(q.method=='HEAD'?undefined:fs.readFileSync(f));
}
const s=http.createServer((q,r)=>handle(q,r).catch(e=>{console.error(e.message);if(!r.headersSent)json(r,{error:'server error'},500);else r.end()}));
s.listen(PORT,()=>console.log(`Chess coach is ready on port ${PORT}. Moves: ${USE.move}, coach: ${USE.coach}`));
for(const x of['SIGTERM','SIGINT'])process.on(x,()=>{s.close(()=>process.exit(0));s.closeAllConnections();});

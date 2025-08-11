
const BEEP = new Audio('data:audio/wav;base64,UklGRmQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABYAaW1hZ2VkaXRpbmcuLi4=');
const state = { day: 1, data: null };

function rng(seed){ let t = seed>>>0; return function(){ t += 0x6D2B79F5; let r=Math.imul(t^t>>>15,1|t); r^=r+Math.imul(r^r>>>7,61|r); return ((r^r>>>14)>>>0)/4294967296; }}

async function loadData(){ const res = await fetch('./data.json'); state.data = await res.json(); }

function pickN(arr, n, rnd){ const a=arr.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]];} return a.slice(0, Math.max(0,Math.min(n,a.length))); }

function renderDay(){
  const rnd = rng(state.day*100003);
  const root = document.getElementById('content'); root.innerHTML='';
  // Vocabulary
  const vocab = pickN(state.data.vocab, 6, rnd);
  const cardV = document.createElement('div'); cardV.className='card';
  cardV.innerHTML = `<div class="section-title">Vocabulary</div><div class="stack" id="vocabStack"></div>`;
  root.appendChild(cardV);
  const vs = document.getElementById('vocabStack');
  vocab.forEach(item=>{
    const row=document.createElement('div'); row.className='flashcard';
    row.innerHTML=`<div class="term">${item.es}</div><button class="btn translate">Translate</button><div class="small en" style="display:none">${item.en}</div>`;
    row.querySelector('.translate').addEventListener('click',()=> row.querySelector('.en').style.display='block');
    vs.appendChild(row);
  });

  // Quiz (3–5)
  const qCount = 3 + Math.floor(rnd()*3);
  const qs = [];
  // vocab MC
  const vq = pickN(state.data.vocab,1,rnd)[0];
  if(vq){ const opts = pickN(state.data.vocab.filter(x=>x!==vq).map(x=>x.en),3,rnd); opts.push(vq.en);
    const sh = pickN(opts, opts.length, rnd);
    qs.push({kind:'mc', prompt:`What does "${vq.es}" mean?`, answer:vq.en, options:sh});
  }
  // flag
  const c1 = pickN(state.data.countries,1,rnd)[0];
  if(c1){ const opts = pickN(state.data.countries.filter(x=>x!==c1).map(x=>x.name),3,rnd); opts.push(c1.name);
    const sh = pickN(opts, opts.length, rnd);
    qs.push({kind:'flag', prompt:'Which country does this flag belong to?', answer:c1.name, flag:`./flags/${c1.flag}`, options:sh});
  }
  // food
  const c2 = pickN(state.data.countries,1,rnd)[0];
  if(c2){ const opts = pickN(state.data.countries.filter(x=>x!==c2).map(x=>x.food),3,rnd); opts.push(c2.food);
    const sh = pickN(opts, opts.length, rnd);
    qs.push({kind:'mc', prompt:`Which is a specialty from ${c2.name}?`, answer:c2.food, options:sh});
  }
  // custom true/false
  const c3 = pickN(state.data.countries,1,rnd)[0];
  if(c3){ const truth = rnd()>0.5; const wrong = pickN(state.data.countries.filter(x=>x!==c3),1,rnd)[0];
    qs.push({kind:'tf', prompt: truth ? `A common custom in ${c3.name} is: "${c3.custom}".` : `A common custom in ${c3.name} is: "${wrong.custom}".`, answer: truth?'True':'False', options:['True','False']});
  }
  // capital
  const c4 = pickN(state.data.countries,1,rnd)[0];
  if(c4){ const opts = pickN(state.data.countries.filter(x=>x!==c4).map(x=>x.capital),3,rnd); opts.push(c4.capital);
    const sh = pickN(opts, opts.length, rnd);
    qs.push({kind:'mc', prompt:`What is the capital of ${c4.name}?`, answer:c4.capital, options:sh});
  }
  while(qs.length > qCount) qs.pop();

  const cardQ = document.createElement('div'); cardQ.className='card';
  cardQ.innerHTML = `<div class="section-title">Cultural Quiz</div><div id="quizArea"></div><div class="hr"></div><div class="small">3–5 questions — flags, foods, customs, capitals & vocab.</div>`;
  root.appendChild(cardQ);

  const qa = document.getElementById('quizArea'); let score=0, seen=0;
  qs.forEach((q,i)=>{
    const wrap=document.createElement('div'); wrap.className='stack';
    const title=document.createElement('div'); title.className='question'; title.textContent=`${i+1}. ${q.prompt}`; wrap.appendChild(title);
    if(q.kind==='flag'){ const img=document.createElement('img'); img.className='flag'; img.src=q.flag; img.alt='flag'; wrap.appendChild(img); }
    const choices=document.createElement('div'); choices.className='choices';
    q.options.forEach(opt=>{
      const btn=document.createElement('button'); btn.className='choice'; btn.textContent=opt;
      btn.addEventListener('click',()=>{
        if(btn.dataset.locked) return;
        btn.dataset.locked='1';
        const ok = (opt===q.answer); btn.classList.add(ok?'correct':'wrong'); if(ok) score++; seen++;
        if(seen===qs.length){ const res=document.createElement('div'); res.innerHTML=`<div class="section-title">Score: ${score} / ${qs.length}</div>`; qa.appendChild(res); }
      });
      choices.appendChild(btn);
    });
    wrap.appendChild(choices); qa.appendChild(wrap);
  });

  // Listen & Speak (listen-only friendly)
  const listen=document.createElement('div'); listen.className='card';
  const sentences=["Hola. ¿Cómo estás?","Quisiera un café, por favor.","¿Dónde está la estación de autobuses?","Me gusta aprender español."];
  const count=3 + Math.floor(rnd()*2); const subset=sentences.slice(0,count);
  listen.innerHTML=`<div class="section-title">Listen & Speak</div><div class="stack" id="listenList"></div><div class="hr"></div><div class="small">Tap ▶ to hear each sentence.</div>`;
  root.appendChild(listen);
  const ll=document.getElementById('listenList');
  subset.forEach(line=>{
    const row=document.createElement('div'); row.className='flashcard'; row.innerHTML=`<div>${line}</div><button class="btn">▶ Play</button>`;
    row.querySelector('.btn').addEventListener('click',()=>{ try{ const u=new SpeechSynthesisUtterance(line); u.lang='es-ES'; speechSynthesis.speak(u);}catch(e){} });
    ll.appendChild(row);
  });
}

function setDay(day){
  state.day = day;
  document.querySelectorAll('.day-tile').forEach(x=>x.classList.toggle('active', Number(x.dataset.day)===day));
  try{ BEEP.currentTime=0; BEEP.play(); }catch(e){}
  renderDay();
}

function buildDayControls(){
  const tiles = document.getElementById('dayTiles'); tiles.innerHTML='';
  for(let i=1;i<=31;i++){
    const b=document.createElement('button'); b.className='day-tile'; b.dataset.day=String(i); b.textContent=i;
    b.addEventListener('click',()=> setDay(i));
    tiles.appendChild(b);
  }
  const dd=document.getElementById('daySelect'); dd.innerHTML='';
  for(let i=1;i<=31;i++){ const o=document.createElement('option'); o.value=String(i); o.textContent=`Day ${i}`; dd.appendChild(o); }
  dd.addEventListener('change', ()=> setDay(Number(dd.value)));
}

window.addEventListener('DOMContentLoaded', async ()=>{
  await loadData();
  buildDayControls();
  // default to Day 1
  setDay(1);
});


const APP = { data:{}, state:{set:'irregular_verbs', mode:'flash', index:0}, storageKey:'speeq_pwa_full_v1' };

async function loadSet(name){
  if(APP.data[name]){ APP.state.set = name; APP.state.index = 0; render(); return; }
  try{
    const res = await fetch('data/'+name+'.json');
    const json = await res.json();
    APP.data[name]=json;
    APP.state.set = name;
    APP.state.index = 0;
    render();
  }catch(e){
    document.getElementById('main').innerHTML = '<p>Nie udało się załadować zestawu.</p>';
  }
}

function init(){
  document.querySelectorAll('.set').forEach(b=> b.onclick=()=>{ document.querySelectorAll('.set').forEach(x=>x.classList.remove('active')); b.classList.add('active'); loadSet(b.dataset.set); });
  document.getElementById('mode-flash').onclick = ()=> switchMode('flash');
  document.getElementById('mode-quiz').onclick = ()=> switchMode('quiz');
  document.getElementById('mode-list').onclick = ()=> switchMode('list');
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').then(()=>console.log('SW registered')).catch(()=>console.log('SW failed')); }
  loadSet('irregular_verbs');
}

function switchMode(m){
  APP.state.mode = m;
  document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));
  document.getElementById('mode-'+m).classList.add('active');
  render();
}

function render(){
  const main = document.getElementById('main'); main.innerHTML='';
  const items = APP.data[APP.state.set] || [];
  if(APP.state.mode==='flash') renderFlash(main, items);
  else if(APP.state.mode==='quiz') renderQuiz(main, items);
  else renderList(main, items);
}

function renderFlash(container, items){
  if(!items.length){ container.innerHTML='<p>Brak danych.</p>'; return; }
  const idx = APP.state.index % items.length;
  const it = items[idx];
  const card = document.createElement('div'); card.className='card flash-card';
  const title = document.createElement('div'); title.className='word'; title.textContent = it.word || it.inf;
  const meta = document.createElement('div'); meta.className='meta'; meta.textContent = it.forms? ('Forms: '+ it.forms.join(' • ')) : (it.level || '');
  const example = document.createElement('div'); example.className='example'; example.innerHTML = '<strong>Example:</strong><br>' + (it.example_en || '') + '<br><em>' + (it.example_pl || '') + '</em>';
  const controls = document.createElement('div'); controls.className='controls-bottom';
  const left = document.createElement('div');
  const prev = document.createElement('button'); prev.className='btn'; prev.textContent='◀ Poprzedni'; prev.onclick = ()=>{ APP.state.index = Math.max(0, APP.state.index-1); render(); };
  const next = document.createElement('button'); next.className='btn'; next.textContent='Następny ▶'; next.onclick = ()=>{ APP.state.index++; render(); };
  left.appendChild(prev); left.appendChild(next);
  const right = document.createElement('div');
  const dont = document.createElement('button'); dont.className='btn'; dont.textContent='Nie znam'; dont.onclick = ()=>{ mark(it,false); APP.state.index++; render(); };
  const know = document.createElement('button'); know.className='btn primary'; know.textContent='Znam'; know.onclick = ()=>{ mark(it,true); APP.state.index++; render(); };
  right.appendChild(dont); right.appendChild(know);
  controls.appendChild(left); controls.appendChild(right);
  card.appendChild(title); card.appendChild(meta); card.appendChild(example); card.appendChild(controls);
  container.appendChild(card);
  if(document.getElementById('autoPron').checked) pronounce(it.word || it.inf || it.word);
}

function mark(it, known){
  const key = APP.storageKey;
  let state = JSON.parse(localStorage.getItem(key) || '{}');
  const id = (it.word || it.inf);
  state[id] = state[id] || {correct:0,wrong:0,next:Date.now()};
  if(known) state[id].correct++; else state[id].wrong++;
  state[id].next = Date.now() + (known? state[id].correct*24*60*60*1000 : 24*60*60*1000);
  localStorage.setItem(key, JSON.stringify(state));
}

function renderQuiz(container, items){
  const card = document.createElement('div'); card.className='card';
  if(!items.length){ card.innerHTML='<p>Brak danych.</p>'; container.appendChild(card); return; }
  const it = items[Math.floor(Math.random()*items.length)];
  let question = '', answer='';
  if(it.forms){ const type = Math.random()<0.5?1:2; question = 'Podaj formę '+(type===1?'Past Simple':'Past Participle')+' dla: '+it.inf; answer = it.forms[type]; }
  else { const w = it.word; if(it.example_en && it.example_en.includes(w)) question = it.example_en.replace(w,'_____'); else question = 'Podaj tłumaczenie: '+ w; answer = it.pl || ''; }
  card.innerHTML = '<h3>'+question+'</h3><div class="row" id="choices"></div><p class="meta">Tłumaczenie (PL): '+(it.pl||'')+'</p>';
  container.appendChild(card);
  const choicesDiv = document.getElementById('choices');
  const choices = new Set(); choices.add(answer);
  while(choices.size < 4){ const c = items[Math.floor(Math.random()*items.length)]; choices.add(c.forms? c.forms[1] : c.pl); }
  Array.from(choices).sort(()=>0.5-Math.random()).forEach(ch=>{ const btn=document.createElement('button'); btn.className='btn'; btn.textContent=ch; btn.onclick=()=>{ if(ch===answer){ alert('Dobrze!'); mark(it,true); renderQuiz(container, items);} else { alert('Źle. Poprawna odpowiedź: '+answer); mark(it,false); renderQuiz(container, items);} }; choicesDiv.appendChild(btn); });
  if(document.getElementById('autoPron').checked) pronounce(it.word || it.inf || it.word);
}

function renderList(container, items){
  const card = document.createElement('div'); card.className='card';
  let html = '<input id="search" placeholder="Szukaj..." style="padding:8px;margin-bottom:12px;width:100%"><table class="list-table"><thead><tr><th>EN</th><th>PL</th><th>Example</th></tr></thead><tbody>';
  items.forEach(it=> html += '<tr><td>' + (it.word||it.inf) + '</td><td>' + (it.pl||'') + '</td><td>' + (it.example_en||'') + '</td></tr>');
  html += '</tbody></table>';
  card.innerHTML = html; container.appendChild(card);
  document.getElementById('search').oninput = (e)=>{ const q = e.target.value.toLowerCase(); const rows = card.querySelectorAll('tbody tr'); rows.forEach(r=> r.style.display = r.textContent.toLowerCase().includes(q)? 'table-row' : 'none'); };
}

function pronounce(text){ if(!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(text); u.lang='en-US'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); }

window.addEventListener('load', init);

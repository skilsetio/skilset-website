/* Skilset — shared site JS (demo auth + email capture are front-end only) */

/* ---------- safe storage ---------- */
const store = (() => {
  let mem = {};
  try {
    localStorage.setItem('__t','1'); localStorage.removeItem('__t');
    return { get:k=>localStorage.getItem(k), set:(k,v)=>localStorage.setItem(k,v), del:k=>localStorage.removeItem(k) };
  } catch(e) {
    return { get:k=>(k in mem?mem[k]:null), set:(k,v)=>{mem[k]=v;}, del:k=>{delete mem[k];} };
  }
})();

/* ---------- mobile nav ---------- */
function initNav(){
  const t=document.querySelector('.nav-toggle'), l=document.querySelector('.nav-links');
  if(t&&l) t.addEventListener('click',()=>l.classList.toggle('open'));
}

/* ---------- toast ---------- */
function toast(msg){
  let el=document.querySelector('.toast');
  if(!el){el=document.createElement('div');el.className='toast';document.body.appendChild(el);}
  el.textContent=msg; el.classList.add('show');
  setTimeout(()=>el.classList.remove('show'),2600);
}

/* ---------- hero typing demo ---------- */
function initDemo(){
  const q=document.getElementById('demo-q'), a=document.getElementById('demo-a');
  if(!q||!a) return;
  const trig='@AutoExpert';
  const text=trig+' my brakes are grinding when I stop. What do I do?';
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduced){ q.innerHTML='<span class="at">'+trig+'</span>'+text.slice(trig.length); a.classList.add('show'); return; }
  let i=0;
  q.innerHTML='<span class="caret"></span>';
  function type(){
    i++;
    const done=text.slice(0,i);
    const styled=done.replace(trig,'<span class="at">'+trig+'</span>');
    q.innerHTML=styled+(i<text.length?'<span class="caret"></span>':'');
    if(i<text.length){ setTimeout(type, 28+Math.random()*40); }
    else{ setTimeout(()=>a.classList.add('show'), 600); }
  }
  setTimeout(type, 800);
}

/* ---------- category search ---------- */
function initSearch(){
  const input=document.getElementById('creator-search');
  if(!input) return;
  const rows=[...document.querySelectorAll('.creator-row[data-search]')];
  const count=document.getElementById('result-count');
  function run(){
    const q=input.value.trim().toLowerCase();
    let shown=0;
    rows.forEach(r=>{
      const hit=r.dataset.search.toLowerCase().includes(q);
      r.style.display=hit?'':'none';
      if(hit) shown++;
    });
    if(count) count.textContent=shown+' skill'+(shown===1?'':'s')+(q?' matching "'+q+'"':' in this category');
  }
  input.addEventListener('input',run); run();
}

/* ---------- notify-me capture ---------- */
function initNotify(){
  document.querySelectorAll('[data-notify]').forEach(box=>{
    const input=box.querySelector('input'), btn=box.querySelector('button');
    btn.addEventListener('click',()=>{
      const email=input.value.trim();
      if(!email||!email.includes('@')){ toast('Enter a valid email'); return; }
      const key='ss_notify_'+(box.dataset.notify||'general');
      store.set(key,email);
      input.value='';
      toast("You're on the list — we'll email you at launch");
    });
  });
}

/* ---------- demo auth ---------- */
function currentUser(){ return store.get('ss_user'); }
function initAuth(){
  const btn=document.getElementById('login-btn');
  if(!btn) return;
  btn.addEventListener('click',()=>{
    const email=document.getElementById('email').value.trim();
    if(!email||!email.includes('@')){ toast('Enter a valid email to continue'); return; }
    store.set('ss_user',email);
    renderDashboard();
  });
}
function logout(){ store.del('ss_user'); renderDashboard(); }

/* ---------- dashboard data ---------- */
const OWNED_SKILLS=[
  {
    name:'Sample Skill — Auto & Mechanics',
    trigger:'@AutoExpert',
    version:'v1.2',
    updated:'2026-06-08',
    files:[
      {label:'Claude Code version', file:'Sample_Skill_v1.2_ClaudeCode.md'},
      {label:'Claude.ai upload version', file:'Sample_Skill_v1.2_ClaudeAI.md'}
    ],
    includes:'DIY car repair + detailing — one trigger routes to the right expertise automatically',
    changelog:[
      {v:'v1.2', d:'2026-06-08', t:'12 new videos rolled in — added EV brake regen notes, expanded rust-repair decision tree.'},
      {v:'v1.1', d:'2026-05-20', t:'Detailing micro-skill expanded: ceramic coating prep rules confirmed across 4 sources.'},
      {v:'v1.0', d:'2026-05-02', t:'Initial release — 380 videos, 8 domains, dual-file packaging.'}
    ]
  }
];

function renderDashboard(){
  const login=document.getElementById('login-view'), dash=document.getElementById('dash-view');
  if(!login||!dash) return;
  const user=currentUser();
  if(!user){ login.classList.remove('hidden'); dash.classList.add('hidden'); return; }
  login.classList.add('hidden'); dash.classList.remove('hidden');
  document.getElementById('dash-email').textContent=user;

  const list=document.getElementById('skill-list');
  list.innerHTML='';
  OWNED_SKILLS.forEach(s=>{
    const block=document.createElement('div');
    block.className='skill-block';
    let filesHtml='';
    s.files.forEach((f,idx)=>{
      filesHtml+='<div class="dl-row"><div><div class="f">'+f.file+'</div><div class="v">'+f.label+'</div></div>'+
        '<button class="btn '+(idx===0?'btn-primary':'btn-ghost')+'" style="padding:9px 16px;font-size:13.5px;" data-dl="'+idx+'">Download latest</button></div>';
    });
    let clHtml='';
    s.changelog.forEach(c=>{
      clHtml+='<div class="cl-row"><span class="cl-v">'+c.v+'</span><span class="cl-d">'+c.d+'</span><span class="cl-t">'+c.t+'</span></div>';
    });
    block.innerHTML=
      '<div class="sb-head"><h3>'+s.name+'</h3><span class="sb-meta">'+s.version+' · updated '+s.updated+' · trigger '+s.trigger+'</span></div>'+
      '<p style="color:var(--text-lo);font-size:14px;margin-top:8px;">'+s.includes+'</p>'+
      filesHtml+
      '<div style="margin-top:22px;"><span class="mono-label" style="margin-bottom:4px;">Changelog</span><div class="changelog">'+clHtml+'</div></div>';
    block.querySelectorAll('[data-dl]').forEach(btn=>{
      btn.addEventListener('click',()=>downloadSkill(s, s.files[+btn.dataset.dl]));
    });
    list.appendChild(block);
  });
}

/* ---------- sample skill file download ---------- */
function downloadSkill(s, f){
  const md=[
    '---',
    'name: '+f.file.replace('.md',''),
    'skill: '+s.name,
    'trigger: '+s.trigger,
    'version: '+s.version,
    'updated: '+s.updated,
    'license: single user — purchased on Skilset, not for redistribution',
    '---',
    '',
    '# '+s.name,
    '',
    'Sample placeholder generated by the demo dashboard.',
    'The production download is the full skill file ('+f.label+'):',
    '',
    '- Confirmed rules, decision trees, and common mistakes',
    '- The creator\'s philosophy and communication style',
    '- Trigger routing: '+s.trigger+' plus natural variations',
    '',
    'Install guide: see install-guide.pdf — setup takes about 60 seconds.'
  ].join('\n');
  const blob=new Blob([md],{type:'text/markdown'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=f.file;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  toast(f.file+' downloaded');
}

/* ---------- creator apply form (builds an email) ---------- */
function initApply(){
  const btn=document.getElementById('apply-btn');
  if(!btn) return;
  btn.addEventListener('click',()=>{
    const v=id=>document.getElementById(id).value.trim();
    const name=v('ap-name'), channel=v('ap-channel'), email=v('ap-email'), cat=v('ap-category'), msg=v('ap-msg');
    if(!name||!channel||!email.includes('@')){ toast('Name, channel, and a valid email are required'); return; }
    const body=encodeURIComponent('Name: '+name+'\nChannel: '+channel+'\nEmail: '+email+'\nCategory: '+cat+'\n\n'+msg);
    window.location.href='mailto:creators@skilset.io?subject='+encodeURIComponent('Creator application: '+name)+'&body='+body;
  });
}

/* ---------- boot ---------- */
document.addEventListener('DOMContentLoaded',()=>{
  initNav(); initDemo(); initSearch(); initNotify(); initAuth(); initApply(); renderDashboard();
  const lo=document.getElementById('logout-btn');
  if(lo) lo.addEventListener('click',logout);
});

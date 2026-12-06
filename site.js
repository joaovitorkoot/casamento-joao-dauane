const pages=[...document.querySelectorAll('[data-page]')],tabs=[...document.querySelectorAll('[data-tab]')];
const pageContainer=document.querySelector('main');
const transitionStyle=document.createElement('style');
transitionStyle.textContent='nav[aria-label="Páginas"] button{transition:background-color 180ms ease,border-color 180ms ease,box-shadow 180ms ease,transform 150ms ease}nav[aria-label="Páginas"] button:active,#prev:active,#next:active{transform:scale(.97)}#prev,#next{transition:transform 150ms ease}@media(prefers-reduced-motion:reduce){nav[aria-label="Páginas"] button,#prev,#next{transition:none}nav[aria-label="Páginas"] button:active,#prev:active,#next:active{transform:none}}';
document.head.appendChild(transitionStyle);
let current=0,transitioning=false,pendingPage=null;
function showPage(n){
  current=n;
  pages.forEach((p,i)=>p.hidden=i!==n);
  tabs.forEach((t,i)=>t.setAttribute('aria-current',i===n?'page':'false'));
  document.getElementById('prev').disabled=n===0;
  document.getElementById('next').disabled=n===pages.length-1;
}
async function go(n,immediate=false){
  if(n<0||n>=pages.length)return;
  if(immediate){showPage(n);return;}
  if(transitioning){pendingPage=n;return;}
  if(n===current)return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||typeof pageContainer.animate!=='function'){showPage(n);return;}
  transitioning=true;
  const direction=n>current?1:-1;
  const outgoing=pages[current],incoming=pages[n];
  const animations=[];
  const originalOverflow=pageContainer.style.overflow;
  const originalHeight=pageContainer.style.height;
  const originalBoxSizing=pageContainer.style.boxSizing;
  try{
    pageContainer.style.overflow='hidden';
    pageContainer.style.boxSizing='border-box';
    const fromHeight=pageContainer.getBoundingClientRect().height;
    pageContainer.style.height=fromHeight+'px';
    // Keep the wedding card and header still; only the inner page slides.
    const exit=outgoing.animate([
      {transform:'translateX(0)',opacity:1},
      {transform:'translateX('+(-direction*32)+'%)',opacity:0}
    ],{duration:180,easing:'cubic-bezier(.4,0,.8,.3)',fill:'forwards'});
    animations.push(exit);
    await exit.finished;
    showPage(n);
    exit.cancel();
    pageContainer.style.height='auto';
    const toHeight=pageContainer.getBoundingClientRect().height;
    pageContainer.style.height=fromHeight+'px';
    const enter=incoming.animate([
      {transform:'translateX('+(direction*32)+'%)',opacity:0},
      {transform:'translateX(0)',opacity:1}
    ],{duration:280,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
    const resize=pageContainer.animate([
      {height:fromHeight+'px'},{height:toHeight+'px'}
    ],{duration:280,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
    animations.push(enter,resize);
    await Promise.all([enter.finished,resize.finished]);
  }catch(error){
    showPage(n);
  }finally{
    animations.forEach(a=>a.cancel());
    pageContainer.style.height=originalHeight;
    pageContainer.style.overflow=originalOverflow;
    pageContainer.style.boxSizing=originalBoxSizing;
    transitioning=false;
    if(pendingPage!==null){const nextPage=pendingPage;pendingPage=null;go(nextPage);}
  }
}
tabs.forEach(t=>t.addEventListener('click',()=>go(Number(t.dataset.tab))));
document.getElementById('prev').onclick=()=>go(current-1);
document.getElementById('next').onclick=()=>go(current+1);
go(0,true);
document.getElementById('rsvp').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button'),msg=document.getElementById('rsvpMessage'),nome=document.getElementById('guestName').value.trim(),quantidade=Number(document.getElementById('guestCount').value);if(nome.length<2||nome.length>120||!Number.isInteger(quantidade)||quantidade<1||quantidade>9){msg.textContent='Preencha o nome e a quantidade de pessoas.';return;}btn.disabled=true;msg.textContent='Enviando confirmação...';try{const r=await fetch('https://zvhebfgnhadjoououoqh.supabase.co/rest/v1/confirmacoes',{method:'POST',headers:{'Content-Type':'application/json','apikey':'sb_publishable_9rKsB66h0G5b3zRUQ3YqOQ_UUS9baZZ','Prefer':'return=minimal'},body:JSON.stringify({nome,quantidade,modalidade:'presencial'})});if(!r.ok){let detail='';try{detail=(await r.json()).message||''}catch{}throw Error(detail||'O servidor recusou a confirmação.');}msg.textContent='Presença confirmada! Agradecemos sua resposta. ♡';form.reset();}catch(err){msg.textContent='Não foi possível confirmar: '+err.message;}finally{btn.disabled=false;}});
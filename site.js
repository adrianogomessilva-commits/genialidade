const menu=document.getElementById('menu');
const nav=document.getElementById('nav');

if(menu && nav){
  const setMenu=(open)=>{
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
    menu.textContent=open?'×':'☰';
  };

  menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));

  nav.querySelectorAll('a').forEach(link=>{
    link.addEventListener('click',()=>setMenu(false));
  });

  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && nav.classList.contains('open')){
      setMenu(false);
      menu.focus();
    }
  });

  document.addEventListener('click',event=>{
    if(nav.classList.contains('open') && !nav.contains(event.target) && !menu.contains(event.target)){
      setMenu(false);
    }
  });

  window.addEventListener('resize',()=>{
    if(window.innerWidth>760) setMenu(false);
  });
}

const year=document.getElementById('year');
if(year) year.textContent=new Date().getFullYear();

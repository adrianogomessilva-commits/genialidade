'use strict';

const menu = document.getElementById('menu');
const nav = document.getElementById('nav');

if (menu && nav) {
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.textContent = open ? '×' : '☰';
  };

  menu.addEventListener('click', () => {
    setMenu(menu.getAttribute('aria-expanded') !== 'true');
  });

  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });

  document.addEventListener('click', event => {
    if (nav.classList.contains('open') &&
        !nav.contains(event.target) &&
        !menu.contains(event.target)) {
      setMenu(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 760) setMenu(false);
  });
}

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

const calcButton=document.getElementById('calcBtn');
const output=document.getElementById('calcOutput');
const parseValues=(id)=>{const raw=document.getElementById(id).value.trim();if(!raw)return [];return raw.split(/[\s,;]+/).filter(Boolean).map(Number)};
const median=(arr)=>{const n=arr.length,m=Math.floor(n/2);return n%2?arr[m]:(arr[m-1]+arr[m])/2};
const fmt=(n)=>Number.isFinite(n)?n.toLocaleString('pt-BR',{maximumFractionDigits:4}):'—';
const stats=(values)=>{const x=[...values].sort((a,b)=>a-b),n=x.length,sum=x.reduce((s,v)=>s+v,0),mean=sum/n,med=median(x),freq=new Map();x.forEach(v=>freq.set(v,(freq.get(v)||0)+1));const maxFreq=Math.max(...freq.values()),modes=maxFreq===1?[]:[...freq].filter(([,f])=>f===maxFreq).map(([v])=>v);const lower=x.slice(0,Math.floor(n/2)),upper=x.slice(Math.ceil(n/2)),q1=lower.length?median(lower):x[0],q3=upper.length?median(upper):x[n-1],ss=x.reduce((s,v)=>s+(v-mean)**2,0);return {n,sum,mean,median:med,mode:modes,min:x[0],max:x[n-1],range:x[n-1]-x[0],q1,q3,varPop:ss/n,sdPop:Math.sqrt(ss/n),varSample:n>1?ss/(n-1):NaN,sdSample:n>1?Math.sqrt(ss/(n-1)):NaN};};
const renderStats=(label,s)=>'<article class="card" style="min-height:auto;margin-top:16px"><div class="num">'+label+' · '+s.n+' valores</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:16px">'+[['Soma',s.sum],['Média',s.mean],['Mediana',s.median],['Moda',s.mode.length?s.mode.join(', '):'Sem moda única'],['Mínimo',s.min],['Máximo',s.max],['Amplitude',s.range],['Q1',s.q1],['Q2',s.median],['Q3',s.q3],['Variância populacional',s.varPop],['Desvio populacional',s.sdPop],['Variância amostral',s.varSample],['Desvio amostral',s.sdSample]].map(([k,v])=>'<div><small style="color:var(--muted)">'+k+'</small><br><strong>'+ (typeof v==='number'?fmt(v):v) +'</strong></div>').join('')+'</div></article>';
calcButton.addEventListener('click',()=>{const sets=[['BASE A',parseValues('dataA')],['BASE B',parseValues('dataB')],['BASE C',parseValues('dataC')]];let html='';const means=[];for(const [name,values] of sets){if(!values.length)continue;if(values.some(v=>!Number.isFinite(v))){output.innerHTML='<p role="alert">Há um valor inválido. Use apenas números separados por espaço, vírgula ou ponto e vírgula.</p>';return;}const s=stats(values);means.push(name+': '+fmt(s.mean));html+=renderStats(name,s);}if(!html){output.innerHTML='<p>Insira números em pelo menos uma das bases para calcular.</p>';return;}html+='<article class="card" style="min-height:auto;margin-top:16px"><h3>Comparação das médias</h3><p>'+means.join(' · ')+'</p></article>';output.innerHTML=html;});
document.getElementById('clearBtn').addEventListener('click',()=>{['dataA','dataB','dataC'].forEach(id=>document.getElementById(id).value='');output.innerHTML='';});

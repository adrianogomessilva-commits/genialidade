'use strict';
const $=id=>document.getElementById(id), ids=['A','B','C'];let datasets=[],lastReport='',deferredInstall=null;
function parseNumbers(text){const raw=String(text||'').replace(/^\uFEFF/,'').trim();if(!raw)return [];const tokens=[];raw.split(/\r?\n/).forEach(line=>{const row=line.trim();if(!row)return;if(row.includes(';'))tokens.push(...row.split(';'));else if(row.includes('\t'))tokens.push(...row.split('\t'));else if(/\s/.test(row))tokens.push(...row.split(/\s+/));else if((row.match(/,/g)||[]).length>1)tokens.push(...row.split(','));else tokens.push(row)});return tokens.filter(v=>v.trim()!=='').map(token=>{let value=token.trim().replace(/^['"]|['"]$/g,'').trim();if(/^[+-]?\d+,$/.test(value))value=value.slice(0,-1);if(/^[+-]?\d+,\d+$/.test(value))value=value.replace(',','.');return Number(value)});}
function median(a){const n=a.length,m=Math.floor(n/2);return n%2?a[m]:(a[m-1]+a[m])/2}
function quantile(a,p){if(!a.length)return NaN;const pos=(a.length-1)*p,lo=Math.floor(pos),hi=Math.ceil(pos);return a[lo]+(a[hi]-a[lo])*(pos-lo)}
function stats(values,confidence=95){const a=[...values].sort((x,y)=>x-y),n=a.length,mean=a.reduce((s,x)=>s+x,0)/n,ss=a.reduce((s,x)=>s+(x-mean)**2,0),freq=new Map();a.forEach(x=>freq.set(x,(freq.get(x)||0)+1));const maxf=Math.max(...freq.values()),modes=maxf===1?[]:[...freq].filter(x=>x[1]===maxf).map(x=>x[0]),q1=quantile(a,.25),q3=quantile(a,.75),iqr=q3-q1,lowerFence=q1-1.5*iqr,upperFence=q3+1.5*iqr,outliers=a.filter(x=>x<lowerFence||x>upperFence),tcrit=n>1?tCritical95(n-1):null,tcrit99=n>1?tCritical99(n-1):null,margin95=tcrit===null||ss===0?null:tcrit*Math.sqrt(ss/(n-1))/Math.sqrt(n),margin99=tcrit99===null||ss===0?null:tcrit99*Math.sqrt(ss/(n-1))/Math.sqrt(n),ci95=margin95===null?null:{lower:mean-margin95,upper:mean+margin95,confidence:0.95},ci99=margin99===null?null:{lower:mean-margin99,upper:mean+margin99,confidence:0.99},selectedCritical=n>1?tCritical(n-1,1-confidence/100):null,selectedMargin=selectedCritical===null||ss===0?null:selectedCritical*Math.sqrt(ss/(n-1))/Math.sqrt(n),ciSelected=selectedMargin===null?null:{lower:mean-selectedMargin,upper:mean+selectedMargin,confidence:confidence/100};return {n,mean,median:median(a),modes,modeFrequency:modes.length?maxf:0,min:a[0],max:a[n-1],range:a[n-1]-a[0],sum:a.reduce((s,x)=>s+x,0),uniqueCount:freq.size,q1,q3,iqr,lowerFence,upperFence,outliers,ci95,ci99,ciSelected,varianceSample:n>1?ss/(n-1):null,sdSample:n>1?Math.sqrt(ss/(n-1)):null,variancePop:ss/n,sdPop:Math.sqrt(ss/n),cv:n>1&&mean!==0?Math.sqrt(ss/(n-1))/Math.abs(mean)*100:null};}
const fmt=x=>x===null||!Number.isFinite(x)?'—':Number(x).toLocaleString('pt-BR',{maximumFractionDigits:5});
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function updateCounts(){ids.forEach(id=>{const n=parseNumbers($('base'+id).value).length;$('count'+id).textContent=n+' '+(n===1?'valor':'valores')});}
function currentData(){const out=[],errors=[];ids.forEach(id=>{const raw=$('base'+id).value.trim();if(!raw)return;const v=parseNumbers(raw),bad=v.findIndex(x=>!Number.isFinite(x));if(!v.length)errors.push('Base '+id+': não foram encontrados números.');else if(bad!==-1)errors.push('Base '+id+': valor inválido na posição '+(bad+1)+'. Retire cabeçalhos e confira os separadores.');else out.push({name:'Base '+id,values:v,s:stats(v,Number($('confidenceLevel').value)||95)});});return {out,errors};}
function metric(label,value){return '<div class="metric"><small>'+label+'</small><strong>'+value+'</strong></div>'}
function histogramSvg(d){const values=d.values,minimum=d.s.min,maximum=d.s.max,range=maximum-minimum;const bins=range===0?1:Math.min(12,Math.max(5,Math.ceil(1+3.322*Math.log10(values.length))));const counts=Array(bins).fill(0);values.forEach(v=>{const index=range===0?0:Math.min(bins-1,Math.floor((v-minimum)/range*bins));counts[index]++});const maxCount=Math.max(...counts),W=600,H=238,L=48,R=18,T=18,B=45,PW=W-L-R,PH=H-T-B,bw=PW/bins,barW=Math.max(2,bw-5);let marks='';[0,Math.ceil(maxCount/2),maxCount].filter((v,i,a)=>a.indexOf(v)===i).forEach(v=>{const y=T+PH-(v/maxCount)*PH;marks+='<line x1="'+L+'" y1="'+y+'" x2="'+(W-R)+'" y2="'+y+'" stroke="#e5eaf1" stroke-width="1"/><text x="'+(L-9)+'" y="'+(y+4)+'" text-anchor="end" font-size="11" fill="#718096">'+v+'</text>'});let bars='';counts.forEach((count,i)=>{const bh=count/maxCount*PH,x=L+i*bw+(bw-barW)/2,y=T+PH-bh;bars+='<rect x="'+x+'" y="'+y+'" width="'+barW+'" height="'+bh+'" rx="4" fill="#c79d4d"/><text x="'+(x+barW/2)+'" y="'+(y-5)+'" text-anchor="middle" font-size="10" fill="#526176">'+count+'</text>'});return '<svg class="stat-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Histograma de '+d.name+' com '+bins+' classes"><title>Histograma — '+d.name+'</title>'+marks+bars+'<line x1="'+L+'" y1="'+(T+PH)+'" x2="'+(W-R)+'" y2="'+(T+PH)+'" stroke="#8290a2"/><text x="'+L+'" y="'+(H-13)+'" text-anchor="start" font-size="11" fill="#718096">'+fmt(minimum)+'</text><text x="'+(W-R)+'" y="'+(H-13)+'" text-anchor="end" font-size="11" fill="#718096">'+fmt(maximum)+'</text><text x="'+(W/2)+'" y="'+(H-1)+'" text-anchor="middle" font-size="10" fill="#718096">Valores</text></svg>';}
function boxplotSvg(d){const a=[...d.values].sort((x,y)=>x-y),s=d.s,W=600,H=168,L=48,R=18,PW=W-L-R,min=s.min,max=s.max,span=max-min||1,x=v=>L+(v-min)/span*PW,inside=a.filter(v=>v>=s.lowerFence&&v<=s.upperFence),lo=inside.length?inside[0]:min,hi=inside.length?inside[inside.length-1]:max,cy=73,boxY=48,boxH=50;let points='';s.outliers.forEach((v,i)=>{const jitter=(i%5-2)*5;points+='<circle cx="'+x(v)+'" cy="'+(cy+jitter)+'" r="4" fill="#c66a55" stroke="#fff" stroke-width="1.5"><title>Possível valor atípico: '+fmt(v)+'</title></circle>'});return '<svg class="stat-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Diagrama de caixa de '+d.name+'"><title>Diagrama de caixa — '+d.name+'</title><line x1="'+L+'" y1="126" x2="'+(W-R)+'" y2="126" stroke="#8290a2"/><line x1="'+x(lo)+'" y1="'+cy+'" x2="'+x(s.q1)+'" y2="'+cy+'" stroke="#42658d" stroke-width="2"/><line x1="'+x(s.q3)+'" y1="'+cy+'" x2="'+x(hi)+'" y2="'+cy+'" stroke="#42658d" stroke-width="2"/><line x1="'+x(lo)+'" y1="'+(cy-13)+'" x2="'+x(lo)+'" y2="'+(cy+13)+'" stroke="#42658d" stroke-width="2"/><line x1="'+x(hi)+'" y1="'+(cy-13)+'" x2="'+x(hi)+'" y2="'+(cy+13)+'" stroke="#42658d" stroke-width="2"/><rect x="'+x(s.q1)+'" y="'+boxY+'" width="'+Math.max(2,x(s.q3)-x(s.q1))+'" height="'+boxH+'" rx="4" fill="#e8d4a6" stroke="#a17a32" stroke-width="2"/><line x1="'+x(s.median)+'" y1="'+boxY+'" x2="'+x(s.median)+'" y2="'+(boxY+boxH)+'" stroke="#102544" stroke-width="3"/>'+points+'<text x="'+L+'" y="148" text-anchor="start" font-size="11" fill="#718096">'+fmt(min)+'</text><text x="'+(W-R)+'" y="148" text-anchor="end" font-size="11" fill="#718096">'+fmt(max)+'</text><text x="'+(W/2)+'" y="164" text-anchor="middle" font-size="10" fill="#718096">Escala dos valores · pontos vermelhos: possíveis atípicos</text></svg>';}
function renderDescriptive(data){
 const cards=data.map(d=>{
  const s=d.s;
  const modes=s.modes.length?s.modes.map(fmt).join(', '):'Sem moda';
  return '<article class="result-card"><h3>'+d.name+' · n = '+s.n+'</h3><div class="metrics">'+
   metric('Média',fmt(s.mean))+
   metric('Mediana',fmt(s.median))+
   metric('Moda(s)',modes)+
   metric('Frequência da moda',s.modes.length?String(s.modeFrequency)+' ocorrência(s)':'Sem repetição')+
   metric('Desvio-padrão amostral',fmt(s.sdSample))+
   metric('Desvio-padrão populacional',fmt(s.sdPop))+
   metric('IC selecionado ('+Number($('confidenceLevel').value)+'%)',s.ciSelected?fmt(s.ciSelected.lower)+' a '+fmt(s.ciSelected.upper):'Não disponível (n<2 ou variância zero)')+
   metric('IC 95% da média',s.ci95?fmt(s.ci95.lower)+' a '+fmt(s.ci95.upper):'Não disponível (n<2)')+
   metric('IC 99% da média',s.ci99?fmt(s.ci99.lower)+' a '+fmt(s.ci99.upper):'Não disponível (n<2)')+
   metric('Variância amostral',fmt(s.varianceSample))+
   metric('Mínimo / máximo',fmt(s.min)+' / '+fmt(s.max))+
   metric('Amplitude',fmt(s.range))+
   metric('Q1 / Q3',fmt(s.q1)+' / '+fmt(s.q3))+
   metric('Intervalo interquartil',fmt(s.iqr))+
   metric('Valores únicos',String(s.uniqueCount))+
   metric('Possíveis valores atípicos',s.outliers.length?s.outliers.map(fmt).join(', '):'Nenhum identificado')+
   metric('Coef. variação',fmt(s.cv)+'%')+
   '</div><div class="chart-panel"><h4>Distribuição dos valores · histograma</h4>'+histogramSvg(d)+'</div><div class="chart-panel"><h4>Resumo da distribuição · diagrama de caixa</h4>'+boxplotSvg(d)+'</div></article>';
 }).join('');
 const rows=[
  ['n',d=>d.s.n],['Valores únicos',d=>d.s.uniqueCount],['Soma',d=>fmt(d.s.sum)],
  ['Média',d=>fmt(d.s.mean)],['IC selecionado ('+Number($('confidenceLevel').value)+'%)',d=>d.s.ciSelected?fmt(d.s.ciSelected.lower)+' a '+fmt(d.s.ciSelected.upper):'Não disponível'],['IC 95% da média',d=>d.s.ci95?fmt(d.s.ci95.lower)+' a '+fmt(d.s.ci95.upper):'Não disponível'],['IC 99% da média',d=>d.s.ci99?fmt(d.s.ci99.lower)+' a '+fmt(d.s.ci99.upper):'Não disponível'],
  ['Mediana',d=>fmt(d.s.median)],['Moda(s)',d=>d.s.modes.length?d.s.modes.map(fmt).join(', '):'Sem moda'],['Frequência da moda',d=>d.s.modes.length?d.s.modeFrequency+' ocorrência(s)':'Sem repetição'],
  ['Mínimo',d=>fmt(d.s.min)],['Máximo',d=>fmt(d.s.max)],['Amplitude',d=>fmt(d.s.range)],
  ['Q1',d=>fmt(d.s.q1)],['Q3',d=>fmt(d.s.q3)],['Intervalo interquartil',d=>fmt(d.s.iqr)],
  ['Possíveis valores atípicos (IQR)',d=>d.s.outliers.length?d.s.outliers.map(fmt).join(', '):'Nenhum identificado'],
  ['Variância amostral',d=>fmt(d.s.varianceSample)],['Desvio-padrão amostral',d=>fmt(d.s.sdSample)],
  ['Variância populacional',d=>fmt(d.s.variancePop)],['Desvio-padrão populacional',d=>fmt(d.s.sdPop)],
  ['CV (%)',d=>fmt(d.s.cv)]
 ];
 $('descResults').innerHTML='<div class="result-grid">'+cards+'</div><div class="panel"><h3>Tabela completa</h3><div class="table-wrap"><table><thead><tr><th>Medida</th>'+data.map(d=>'<th>'+d.name+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr><td>'+r[0]+'</td>'+data.map(d=>'<td>'+r[1](d)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="chart-explainer"><strong>Como interpretar:</strong> a moda é o valor (ou os valores) que mais se repete; se todos aparecem uma única vez, o conjunto não tem moda. O desvio-padrão amostral é usado quando os dados representam uma amostra; o populacional, quando os dados incluem toda a população estudada. O histograma mostra frequências e o diagrama de caixa resume quartis e mediana; pontos vermelhos indicam possíveis valores atípicos pelo critério de 1,5 × IQR.</p></div>';
}
function pearson(x,y){if(x.length!==y.length)return null;const n=x.length;if(n<2)return null;const a=x.slice(0,n),b=y.slice(0,n),ma=a.reduce((s,v)=>s+v,0)/n,mb=b.reduce((s,v)=>s+v,0)/n;let num=0,dx=0,dy=0;for(let i=0;i<n;i++){num+=(a[i]-ma)*(b[i]-mb);dx+=(a[i]-ma)**2;dy+=(b[i]-mb)**2;}return dx&&dy?num/Math.sqrt(dx*dy):null;}
function logGamma(z){const c=[676.5203681218851,-1259.1392167224028,771.3234287776531,-176.61502916214059,12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];if(z<.5)return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-logGamma(1-z);z-=1;let x=.99999999999980993;c.forEach((v,i)=>x+=v/(z+i+1));const t=z+c.length-.5;return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);}
function betaCF(a,b,x){const qab=a+b,qap=a+1,qam=a-1;let c=1,d=1-qab*x/qap;if(Math.abs(d)<1e-30)d=1e-30;d=1/d;let h=d;for(let m=1;m<=200;m++){let m2=2*m,aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c;aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<3e-12)break;}return h;}
function regBeta(x,a,b){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*betaCF(a,b,x)/a:1-bt*betaCF(b,a,1-x)/b;}
function tTwoTail(t,df){if(!Number.isFinite(t)||df<=0)return null;const x=df/(df+t*t);return regBeta(x,df/2,.5);}
function tCritical(df,alpha){if(!Number.isFinite(df)||df<=0||!(alpha>0&&alpha<1))return null;let low=0,high=100;for(let i=0;i<70;i++){const mid=(low+high)/2,p=tTwoTail(mid,df);if(p===null)return null;if(p>alpha)low=mid;else high=mid;}return (low+high)/2;}
function tCritical95(df){return tCritical(df,.05);}
function tCritical99(df){return tCritical(df,.01);}
function welch(a,b){const x=a.values,y=b.values;if(x.length<2||y.length<2)return null;const v1=a.s.varianceSample,v2=b.s.varianceSample,n1=x.length,n2=y.length,se2=v1/n1+v2/n2,se=Math.sqrt(se2);if(!Number.isFinite(se)||se===0)return null;const difference=a.s.mean-b.s.mean,t=difference/se,df=se2**2/((v1/n1)**2/(n1-1)+(v2/n2)**2/(n2-1)),critical=tCritical95(df);if(!Number.isFinite(df)||critical===null)return null;return {difference,t,df,se,p:tTwoTail(Math.abs(t),df),ci95:{lower:difference-critical*se,upper:difference+critical*se,confidence:0.95}};}
function anova(data){if(data.length<3||data.some(d=>d.values.length<2))return null;const all=data.flatMap(d=>d.values),grand=all.reduce((s,x)=>s+x,0)/all.length;let between=0,within=0;data.forEach(d=>{between+=d.values.length*(d.s.mean-grand)**2;within+=d.values.reduce((s,x)=>s+(x-d.s.mean)**2,0)});const df1=data.length-1,df2=all.length-data.length;if(df2<=0||within===0)return null;const f=(between/df1)/(within/df2);const p=1-regBeta((df1*f)/(df1*f+df2),df1/2,df2/2);return {f,df1,df2,p};}
function regGammaQ(a,x){if(!(a>0)||x<0||!Number.isFinite(a)||!Number.isFinite(x))return null;if(x===0)return 1;const gln=logGamma(a),tiny=1e-300,eps=3e-14;if(x<a+1){let ap=a,sum=1/a,del=sum;for(let n=1;n<=1000;n++){ap+=1;del*=x/ap;sum+=del;if(Math.abs(del)<Math.abs(sum)*eps)break;}return Math.max(0,Math.min(1,1-sum*Math.exp(-x+a*Math.log(x)-gln)));}let b=x+1-a,c=1/tiny,d=1/Math.max(Math.abs(b),tiny);if(b<0)d=-d;let h=d;for(let i=1;i<=1000;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<tiny)d=tiny;c=b+an/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;const delta=d*c;h*=delta;if(Math.abs(delta-1)<eps)break;}return Math.max(0,Math.min(1,Math.exp(-x+a*Math.log(x)-gln)*h));}
function rankGroups(groups){const entries=[];groups.forEach((values,g)=>values.forEach(value=>entries.push({value,group:g})));entries.sort((a,b)=>a.value-b.value);const sums=groups.map(()=>0),ties=[];for(let i=0;i<entries.length;){let j=i+1;while(j<entries.length&&entries[j].value===entries[i].value)j++;const size=j-i,averageRank=((i+1)+j)/2;if(size>1)ties.push(size);for(let k=i;k<j;k++)sums[entries[k].group]+=averageRank;i=j;}return {sums,ties,total:entries.length};}
function mannWhitney(a,b){const x=a.values,y=b.values,n1=x.length,n2=y.length,N=n1+n2;if(n1<2||n2<2||N<3)return null;const ranked=rankGroups([x,y]),u1=ranked.sums[0]-n1*(n1+1)/2,u2=n1*n2-u1,tieSum=ranked.ties.reduce((s,t)=>s+t*t*t-t,0),variance=n1*n2/12*(N+1-tieSum/(N*(N-1)));if(!(variance>0))return null;const distance=Math.abs(u1-n1*n2/2),z=Math.max(0,distance-.5)/Math.sqrt(variance),p=regGammaQ(.5,z*z/2);return {u:u1,uComplement:u2,z,p,method:'aproximação normal bilateral com correção de continuidade e ajuste para empates'};}
function kruskalWallis(data){if(data.length<3||data.some(d=>d.values.length<1))return null;const groups=data.map(d=>d.values),ranked=rankGroups(groups),N=ranked.total,k=groups.length,tieSum=ranked.ties.reduce((s,t)=>s+t*t*t-t,0),correction=1-tieSum/(N*N*N-N);if(!(correction>0))return null;let h=12/(N*(N+1))*ranked.sums.reduce((sum,r,i)=>sum+r*r/groups[i].length,0)-3*(N+1);h=Math.max(0,h/correction);const df=k-1,p=regGammaQ(df/2,h/2),epsilonSquared=Math.max(0,(h-k+1)/(N-k));return {h,df,p,epsilonSquared,n:N,tieCorrection:correction};}
function pairedT(a,b){
 const x=a.values,y=b.values;if(x.length!==y.length||x.length<2)return null;
 const differences=x.map((v,i)=>v-y[i]),n=differences.length,mean=differences.reduce((s,v)=>s+v,0)/n;
 const ss=differences.reduce((s,v)=>s+(v-mean)**2,0);if(!(ss>0))return null;
 const sd=Math.sqrt(ss/(n-1)),se=sd/Math.sqrt(n),t=mean/se,df=n-1,critical=tCritical95(df);
 if(!Number.isFinite(t)||critical===null)return null;
 return {n,meanDifference:mean,sd,se,t,df,p:tTwoTail(Math.abs(t),df),ci95:{lower:mean-critical*se,upper:mean+critical*se,confidence:.95}};
}
function wilcoxonSignedRank(a,b){
 const x=a.values,y=b.values;if(x.length!==y.length||x.length<2)return null;
 const diffs=x.map((v,i)=>v-y[i]).filter(v=>v!==0);const n=diffs.length;if(!n)return null;
 const ordered=diffs.map(v=>({abs:Math.abs(v),positive:v>0})).sort((u,v)=>u.abs-v.abs);
 let wPlus=0,wMinus=0,tieSum=0;
 for(let i=0;i<ordered.length;){
  let j=i+1;while(j<ordered.length&&ordered[j].abs===ordered[i].abs)j++;
  const size=j-i,rank=((i+1)+j)/2;if(size>1)tieSum+=size*size*size-size;
  for(let k=i;k<j;k++){if(ordered[k].positive)wPlus+=rank;else wMinus+=rank;}
  i=j;
 }
 const mean=n*(n+1)/4,variance=n*(n+1)*(2*n+1)/24-tieSum/48;
 if(!(variance>0))return null;
 const z=Math.max(0,Math.abs(wPlus-mean)-.5)/Math.sqrt(variance),p=regGammaQ(.5,z*z/2);
 return {n,wPlus,wMinus,statistic:Math.min(wPlus,wMinus),z,p,method:'aproximação normal bilateral, com correção de continuidade e ajuste para empates; zeros excluídos'};
}
function friedman(data){
 if(data.length<3)return null;const n=data[0].values.length,k=data.length;
 if(n<2||data.some(d=>d.values.length!==n))return null;
 const rankSums=Array(k).fill(0);let tieSum=0;
 for(let block=0;block<n;block++){
  const entries=data.map((d,g)=>({value:d.values[block],group:g})).sort((a,b)=>a.value-b.value);
  for(let i=0;i<k;){
   let j=i+1;while(j<k&&entries[j].value===entries[i].value)j++;
   const size=j-i,rank=((i+1)+j)/2;if(size>1)tieSum+=size*size*size-size;
   for(let q=i;q<j;q++)rankSums[entries[q].group]+=rank;
   i=j;
  }
 }
 const correction=1-tieSum/(n*k*(k*k-1));if(!(correction>0))return null;
 let q=12/(n*k*(k+1))*rankSums.reduce((sum,r)=>sum+r*r,0)-3*n*(k+1);
 q=Math.max(0,q/correction);const df=k-1,p=regGammaQ(df/2,q/2),kendallsW=q/(n*(k-1));
 return {q,df,p,kendallsW,n,k,tieCorrection:correction};
}
function comparisonMeanSvg(data){const ci=data.map(d=>d.s.ci95),low=Math.min(...data.map((d,i)=>ci[i]?ci[i].lower:d.s.mean)),high=Math.max(...data.map((d,i)=>ci[i]?ci[i].upper:d.s.mean)),span=high-low||1,W=600,H=245,L=54,R=24,T=24,B=48,PW=W-L-R,PH=H-T-B,colors=['#3d79c5','#2d9b82','#c58d35'],x=i=>L+(i+1)*PW/(data.length+1),y=v=>T+(high-v)/span*PH;let grid='';for(let k=0;k<=4;k++){const value=low+span*k/4,yy=y(value);grid+='<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" stroke="#e5eaf1"/><text x="'+(L-9)+'" y="'+(yy+4)+'" text-anchor="end" font-size="10" fill="#718096">'+fmt(value)+'</text>'}let marks='';data.forEach((d,i)=>{const xx=x(i),interval=d.s.ci95,color=colors[i%colors.length];if(interval){marks+='<line x1="'+xx+'" y1="'+y(interval.lower)+'" x2="'+xx+'" y2="'+y(interval.upper)+'" stroke="'+color+'" stroke-width="4" stroke-linecap="round"/><line x1="'+(xx-8)+'" y1="'+y(interval.lower)+'" x2="'+(xx+8)+'" y2="'+y(interval.lower)+'" stroke="'+color+'" stroke-width="2"/><line x1="'+(xx-8)+'" y1="'+y(interval.upper)+'" x2="'+(xx+8)+'" y2="'+y(interval.upper)+'" stroke="'+color+'" stroke-width="2"/>'}marks+='<circle cx="'+xx+'" cy="'+y(d.s.mean)+'" r="6" fill="'+color+'" stroke="#fff" stroke-width="2"><title>'+d.name+': média '+fmt(d.s.mean)+(interval?' · IC 95% '+fmt(interval.lower)+' a '+fmt(interval.upper):' · IC indisponível')+'</title></circle><text x="'+xx+'" y="'+(H-24)+'" text-anchor="middle" font-size="12" font-weight="700" fill="#526176">'+d.name+'</text>'});return '<svg class="stat-chart compare-mean-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Médias de cada base com intervalos t individuais de 95%"><title>Médias e intervalos individuais de confiança de 95%</title>'+grid+marks+'<line x1="'+L+'" y1="'+(T+PH)+'" x2="'+(W-R)+'" y2="'+(T+PH)+'" stroke="#8290a2"/><text x="'+(W/2)+'" y="'+(H-5)+'" text-anchor="middle" font-size="10" fill="#718096">Cada intervalo pertence à média da própria base</text></svg>';}
function renderCompare(data){
 if(data.length<2){$('compareResults').innerHTML='<div class="empty">São necessárias pelo menos duas bases válidas.</div>';return;}
 const paired=$('pairedMode').checked,comparisons=[];
 if(paired){
  for(let i=0;i<data.length;i++)for(let j=i+1;j<data.length;j++){
   const a=data[i],b=data[j],pt=pairedT(a,b),r=pearson(a.values,b.values),wx=wilcoxonSignedRank(a,b);
   comparisons.push({a,b,pt,r,wx});
  }
  const adjustment=comparisons.length;
  const rows=comparisons.map(c=>{
   const {a,b,pt,r,wx}=c;
   return '<tr><td>'+a.name+' × '+b.name+'</td><td>'+fmt(a.values.length)+'</td><td>'+fmt(a.s.mean-b.s.mean)+'</td><td>'+(pt?fmt(pt.ci95.lower)+' a '+fmt(pt.ci95.upper):'—')+'</td><td>'+fmt(r)+'</td><td>'+(pt?fmt(pt.t):'—')+'</td><td>'+(pt?fmt(pt.p):'—')+'</td><td>'+(pt?fmt(Math.min(1,pt.p*adjustment)):'—')+'</td><td>'+(wx?fmt(wx.statistic):'—')+'</td><td>'+(wx?fmt(wx.p):'—')+'</td><td>'+(wx?fmt(Math.min(1,wx.p*adjustment)):'—')+'</td></tr>';
  }).join('');
  const fr=friedman(data);
  $('compareResults').innerHTML='<div class="panel"><h3>Comparações pareadas</h3><div class="table-wrap"><table><thead><tr><th>Bases</th><th>Pares</th><th>Diferença média (A − B)</th><th>IC 95% da diferença (t pareado)</th><th>Pearson r</th><th>t pareado</th><th>p t</th><th>p t Bonferroni</th><th>V Wilcoxon</th><th>p Wilcoxon</th><th>p Wilcoxon Bonferroni</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="hint">As análises consideram que cada posição nas bases representa a mesma pessoa, unidade ou item, na mesma ordem. O teste t pareado avalia a média das diferenças. Wilcoxon usa postos das diferenças não nulas e aproximação normal bilateral, com correção de continuidade e ajuste para empates. Os p-valores pareados são ajustados por Bonferroni quando há várias comparações entre pares.</p></div>'+(fr?'<div class="panel"><h3>Friedman · teste global para três ou mais medidas pareadas</h3><p>χ² = <strong>'+fmt(fr.q)+'</strong> · gl = '+fr.df+' · p = <strong>'+fmt(fr.p)+'</strong> · W de Kendall = '+fmt(fr.kendallsW)+'</p><p class="hint">Compara três ou mais condições medidas nas mesmas unidades. O resultado é global e não identifica sozinho quais condições diferem.</p></div>':'')+'<div class="notice">Importante: as bases precisam ter o mesmo número de observações e estar alinhadas na mesma ordem. Não marque esta opção para grupos independentes. Se as quantidades forem diferentes, as análises pareadas ficam indisponíveis.</div>';
  return;
 }
 for(let i=0;i<data.length;i++)for(let j=i+1;j<data.length;j++){
  const a=data[i],b=data[j],w=welch(a,b),mw=mannWhitney(a,b);comparisons.push({a,b,w,mw});
 }
 const adjustment=comparisons.length;
 const rows=comparisons.map(c=>{
  const {a,b,w,mw}=c;
  return '<tr><td>'+a.name+' × '+b.name+'</td><td>'+fmt(a.s.mean)+'</td><td>'+fmt(b.s.mean)+'</td><td>'+fmt(a.s.mean-b.s.mean)+'</td><td>'+(w?fmt(w.ci95.lower)+' a '+fmt(w.ci95.upper):'—')+'</td><td>'+(w?fmt(w.p):'—')+'</td><td>'+(mw?fmt(mw.u):'—')+'</td><td>'+(mw?fmt(mw.p):'—')+'</td><td>'+(mw?fmt(Math.min(1,mw.p*adjustment)):'—')+'</td></tr>';
 }).join('');
 const av=anova(data),kw=kruskalWallis(data);
 $('compareResults').innerHTML='<div class="panel"><h3>Médias e intervalos individuais de 95%</h3>'+comparisonMeanSvg(data)+'<p class="hint">As barras mostram intervalos t de 95% de cada média separadamente. Elas não substituem o intervalo da diferença entre grupos; a sobreposição visual, sozinha, não decide significância.</p></div><div class="panel"><h3>Comparações entre grupos independentes</h3><div class="table-wrap"><table><thead><tr><th>Bases</th><th>Média A</th><th>Média B</th><th>Diferença</th><th>IC 95% da diferença (Welch)</th><th>p Welch</th><th>U Mann–Whitney</th><th>p MW (bruto)</th><th>p MW (Bonferroni)</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="hint">Welch compara médias de dois grupos independentes. Mann–Whitney compara os postos de dois grupos independentes; o p exibido usa aproximação normal com correção de continuidade e ajuste para empates. Quando há mais de uma comparação, o p de Mann–Whitney também aparece com ajuste Bonferroni. A correlação de Pearson não é calculada neste modo, pois exige dados pareados.</p></div>'+(av?'<div class="panel"><h3>ANOVA de uma via</h3><p>F = <strong>'+fmt(av.f)+'</strong> · gl = '+av.df1+' e '+av.df2+' · p = <strong>'+fmt(av.p)+'</strong></p><p class="hint">Teste paramétrico global de igualdade de médias entre três ou mais grupos independentes.</p></div>':'')+(kw?'<div class="panel"><h3>Kruskal–Wallis · teste não paramétrico</h3><p>H = <strong>'+fmt(kw.h)+'</strong> · gl = '+kw.df+' · p = <strong>'+fmt(kw.p)+'</strong> · ε² = '+fmt(kw.epsilonSquared)+'</p><p class="hint">Compara postos entre três ou mais grupos independentes, com correção para empates. É um teste global: um resultado significativo não identifica sozinho quais grupos diferem. As comparações par a par de Mann–Whitney acima têm p bruto e ajuste Bonferroni.</p></div>':'')+'<div class="notice">Este modo pressupõe grupos independentes. Para medidas nas mesmas pessoas ou unidades, marque a opção de dados pareados acima e confira se todas as bases estão na mesma ordem.</div>';
}
function reportText(data){
 let s='GENIALIDADE — GLOBAL TECHNOLOGY & SECURITY SYSTEM\nRELATÓRIO — CALCULADORA ESTATÍSTICA 1.8\nGerado em: '+new Date().toLocaleString('pt-BR')+'\n\n';
 data.forEach(d=>{
  s+=d.name+' (n='+d.s.n+')\n';
  s+='Soma: '+fmt(d.s.sum)+' | Média: '+fmt(d.s.mean)+' | Mediana: '+fmt(d.s.median)+'\n';
  s+='IC t bilateral selecionado ('+(d.s.ciSelected?fmt(d.s.ciSelected.confidence*100):Number($('confidenceLevel').value))+'%) para a média: '+(d.s.ciSelected?fmt(d.s.ciSelected.lower)+' a '+fmt(d.s.ciSelected.upper):'Não disponível')+'\n';
  s+='IC t bilateral de 95% para a média: '+(d.s.ci95?fmt(d.s.ci95.lower)+' a '+fmt(d.s.ci95.upper):'Não disponível (n<2 ou variância zero)')+'\n';
  s+='IC t bilateral de 99% para a média: '+(d.s.ci99?fmt(d.s.ci99.lower)+' a '+fmt(d.s.ci99.upper):'Não disponível (n<2 ou variância zero)')+'\n';
  s+='Moda: '+(d.s.modes.length?d.s.modes.map(fmt).join(', '):'Sem moda')+'\n';
  s+='Frequência da moda: '+(d.s.modes.length?d.s.modeFrequency+' ocorrência(s)':'Sem repetição')+'\n';
  s+='Mínimo: '+fmt(d.s.min)+' | Máximo: '+fmt(d.s.max)+' | Amplitude: '+fmt(d.s.range)+'\n';
  s+='Q1: '+fmt(d.s.q1)+' | Q3: '+fmt(d.s.q3)+' | IQR: '+fmt(d.s.iqr)+'\n';
  s+='Possíveis valores atípicos (critério 1,5×IQR): '+(d.s.outliers.length?d.s.outliers.map(fmt).join(', '):'Nenhum identificado')+'\n';
  s+='Variância amostral: '+fmt(d.s.varianceSample)+' | Desvio-padrão amostral: '+fmt(d.s.sdSample)+'\n';
  s+='Variância populacional: '+fmt(d.s.variancePop)+' | Desvio-padrão populacional: '+fmt(d.s.sdPop)+'\nCoeficiente de variação: '+fmt(d.s.cv)+'%\n\n';
 });
 if(data.length>1){
  if($('pairedMode').checked){
   s+='COMPARAÇÕES PAREADAS — MESMAS UNIDADES E MESMA ORDEM\n';
   const pairs=[];for(let i=0;i<data.length;i++)for(let j=i+1;j<data.length;j++)pairs.push({a:data[i],b:data[j],pt:pairedT(data[i],data[j]),r:pearson(data[i].values,data[j].values),wx:wilcoxonSignedRank(data[i],data[j])});
   pairs.forEach(c=>{
    const {a,b,pt,r,wx}=c;
    s+=a.name+' × '+b.name+'\nDiferença média pareada (A − B): '+fmt(a.s.mean-b.s.mean)+'\nIC 95% (t pareado): '+(pt?fmt(pt.ci95.lower)+' a '+fmt(pt.ci95.upper):'Não disponível')+'\nPearson r: '+fmt(r)+'\nt pareado: t='+fmt(pt?.t)+'; gl='+fmt(pt?.df)+'; p='+fmt(pt?.p)+'; p Bonferroni='+fmt(pt?Math.min(1,pt.p*pairs.length):null)+'\nWilcoxon: V='+fmt(wx?.statistic)+'; p='+fmt(wx?.p)+'; p Bonferroni='+fmt(wx?Math.min(1,wx.p*pairs.length):null)+'\n\n';
   });
   const fr=friedman(data);if(fr)s+='Friedman: χ²='+fmt(fr.q)+'; gl='+fr.df+'; p='+fmt(fr.p)+'; W de Kendall='+fmt(fr.kendallsW)+'\n';
  }else{
   s+='COMPARAÇÕES ENTRE GRUPOS INDEPENDENTES\n';
   const pairs=[];for(let i=0;i<data.length;i++)for(let j=i+1;j<data.length;j++)pairs.push({x:data[i],y:data[j],w:welch(data[i],data[j]),mw:mannWhitney(data[i],data[j])});
   pairs.forEach(c=>{
    const {x,y,w,mw}=c;
    s+=x.name+' × '+y.name+'\nDiferença entre médias: '+fmt(x.s.mean-y.s.mean)+'\nIC 95% da diferença (Welch): '+(w?fmt(w.ci95.lower)+' a '+fmt(w.ci95.upper):'Não disponível')+'\nWelch: t='+fmt(w?.t)+'; gl='+fmt(w?.df)+'; p='+fmt(w?.p)+'\nMann–Whitney: U='+fmt(mw?.u)+'; p bruto='+fmt(mw?.p)+'; p Bonferroni='+fmt(mw?Math.min(1,mw.p*pairs.length):null)+'\n\n';
   });
   const av=anova(data),kw=kruskalWallis(data);if(av)s+='ANOVA de uma via: F='+fmt(av.f)+'; gl='+av.df1+' e '+av.df2+'; p='+fmt(av.p)+'\n';if(kw)s+='Kruskal–Wallis: H='+fmt(kw.h)+'; gl='+kw.df+'; p='+fmt(kw.p)+'; epsilon²='+fmt(kw.epsilonSquared)+'\n';
  }
 }
 s+='NOTAS DE INTERPRETAÇÃO\n';
 if($('pairedMode').checked)s+='Modo pareado: cada observação deve corresponder à mesma pessoa, unidade ou item em todas as bases, sempre na mesma ordem. O t pareado analisa as diferenças e depende de pressupostos sobre sua distribuição, especialmente em amostras pequenas. Wilcoxon signed-rank exclui diferenças iguais a zero e usa aproximação normal bilateral, correção de continuidade e ajuste para empates; em amostras pequenas, a aproximação pode ser imprecisa. Friedman é o teste global por postos para três ou mais medidas relacionadas e usa aproximação qui-quadrado. Pearson mede associação linear entre pares correspondentes.\n';
 else s+='Modo independente: Welch compara médias de dois grupos independentes. Mann–Whitney e Kruskal–Wallis são testes por postos para grupos independentes; os p-valores são aproximados pelas distribuições normal e qui-quadrado, respectivamente, com correção para empates quando aplicável. Mann–Whitney usa correção de continuidade. O ajuste Bonferroni pode ser conservador.\n';
 s+='O intervalo t de 95% para cada média pressupõe observações independentes dentro da respectiva amostra. O p-valor não mede tamanho ou importância do efeito. Resultados dependem da qualidade dos dados, alinhamento das observações e desenho do estudo.';
 return s;
}
function run(){const {out,errors}=currentData();if(errors.length){$('dataStatus').textContent=errors.join(' ');toast('Corrija os valores inválidos.');return;}if(!out.length){$('dataStatus').textContent='Insira pelo menos uma base.';toast('Nenhuma base preenchida.');return;}datasets=out;$('exportCompare').disabled=out.length<2;renderDescriptive(out);renderCompare(out);$('dataStatus').textContent='Cálculo concluído · '+out.map(d=>d.name+': '+d.s.n).join(' · ');lastReport=reportText(out);$('report').textContent=lastReport;$('copyReport').disabled=false;$('downloadReport').disabled=true;toast('Cálculos concluídos. Confira moda e desvios-padrão na tela.');$('tabbtn-descritiva').click();}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab').forEach(x=>{const selected=x===b;x.classList.toggle('active',selected);x.setAttribute('aria-selected',String(selected));});document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id==='tab-'+b.dataset.tab));}));
function invalidateResults(){datasets=[];lastReport='';$('descResults').innerHTML='<div class="empty">Os dados foram alterados. Calcule novamente para atualizar os resultados.</div>';$('compareResults').innerHTML='<div class="empty">Calcule novamente para atualizar as comparações.</div>';$('report').textContent='O relatório será atualizado após um novo cálculo.';$('copyReport').disabled=true;$('downloadReport').disabled=true;$('exportCompare').disabled=true;$('dataStatus').textContent='Dados alterados — recalcule as bases.';}
ids.forEach(id=>{$('base'+id).addEventListener('input',()=>{updateCounts();invalidateResults();});$('file'+id).addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>5*1024*1024){toast('O arquivo excede o limite de 5 MB.');return;}const content=await f.text(),values=parseNumbers(content);if(!values.length||values.some(v=>!Number.isFinite(v))){toast('Arquivo inválido. Use apenas números, sem cabeçalho, em uma coluna ou linha.');return;}$('base'+id).value=content;updateCounts();invalidateResults();toast('Arquivo carregado na Base '+id);}catch(error){toast('Não foi possível ler esse arquivo. Tente outro CSV ou TXT.');}finally{e.target.value='';}});});
$('confidenceLevel').addEventListener('change',()=>{if(datasets.length){const {out}=currentData();datasets=out;renderDescriptive(out);lastReport=reportText(out);$('report').textContent=lastReport;$('dataStatus').textContent='Nível de confiança atualizado para '+$('confidenceLevel').value+'%.';}});
$('pairedMode').addEventListener('change',()=>{if(datasets.length>=2){renderCompare(datasets);lastReport=reportText(datasets);$('report').textContent=lastReport;$('downloadReport').disabled=true;$('dataStatus').textContent='Tipo de comparação atualizado — confira os resultados.';}});
$('runBtn').addEventListener('click',run);$('exampleBtn').addEventListener('click',()=>{$('baseA').value='12, 15, 18, 20, 22, 25, 27';$('baseB').value='10, 14, 16, 19, 21, 23, 26';$('baseC').value='13, 16, 17, 21, 24, 26, 29';updateCounts();run();});$('clearBtn').addEventListener('click',()=>{ids.forEach(id=>$('base'+id).value='');datasets=[];updateCounts();$('descResults').innerHTML='<div class="empty">Insira os dados e toque em “Calcular minhas bases”.</div>';$('compareResults').innerHTML='<div class="empty">São necessárias pelo menos duas bases válidas.</div>';$('exportCompare').disabled=true;$('report').textContent='O relatório aparecerá aqui após o cálculo.';$('copyReport').disabled=true;$('downloadReport').disabled=true;$('dataStatus').textContent='Dados limpos.';toast('Bases apagadas.');});
$('exportCompare').addEventListener('click',()=>{
 if(datasets.length<2){toast('Calcule pelo menos duas bases primeiro.');return;}
 const paired=$('pairedMode').checked,pairs=[];
 for(let i=0;i<datasets.length;i++)for(let j=i+1;j<datasets.length;j++){
  const a=datasets[i],b=datasets[j];
  pairs.push(paired?{a,b,pt:pairedT(a,b),r:pearson(a.values,b.values),wx:wilcoxonSignedRank(a,b)}:{a,b,w:welch(a,b),mw:mannWhitney(a,b)});
 }
 if(paired){
  const rows=[['Comparação','n de pares','Diferença média (A-B)','IC 95% (t pareado)','Pearson r','t pareado','gl','p t','p t Bonferroni','V Wilcoxon','p Wilcoxon','p Wilcoxon Bonferroni']];
  pairs.forEach(c=>{const {a,b,pt,r,wx}=c;rows.push([a.name+' × '+b.name,a.values.length,fmt(a.s.mean-b.s.mean),pt?fmt(pt.ci95.lower)+' a '+fmt(pt.ci95.upper):'—',fmt(r),pt?fmt(pt.t):'—',pt?fmt(pt.df):'—',pt?fmt(pt.p):'—',pt?fmt(Math.min(1,pt.p*pairs.length)):'—',wx?fmt(wx.statistic):'—',wx?fmt(wx.p):'—',wx?fmt(Math.min(1,wx.p*pairs.length)):'—']);});
  downloadCSV(rows);return;
 }
 const rows=[['Comparação','Média A','Média B','Diferença entre médias','IC 95% da diferença (Welch)','t de Welch','gl Welch','p Welch','U Mann–Whitney','p MW bruto','p MW Bonferroni']];
 pairs.forEach(c=>{const {a,b,w,mw}=c;rows.push([a.name+' × '+b.name,fmt(a.s.mean),fmt(b.s.mean),fmt(a.s.mean-b.s.mean),w?fmt(w.ci95.lower)+' a '+fmt(w.ci95.upper):'—',w?fmt(w.t):'—',w?fmt(w.df):'—',w?fmt(w.p):'—',mw?fmt(mw.u):'—',mw?fmt(mw.p):'—',mw?fmt(Math.min(1,mw.p*pairs.length)):'—']);});
 downloadCSV(rows);
});
$('exportDesc').addEventListener('click',()=>{if(!datasets.length){toast('Calcule as bases primeiro.');return;}const heads=['Medida',...datasets.map(d=>d.name)],rows=[['n',...datasets.map(d=>d.s.n)],['Valores únicos',...datasets.map(d=>d.s.uniqueCount)],['Soma',...datasets.map(d=>fmt(d.s.sum))],['Média',...datasets.map(d=>fmt(d.s.mean))],['IC selecionado ('+Number($('confidenceLevel').value)+'%)',...datasets.map(d=>d.s.ciSelected?fmt(d.s.ciSelected.lower)+' a '+fmt(d.s.ciSelected.upper):'Não disponível')],['IC 95% da média',...datasets.map(d=>d.s.ci95?fmt(d.s.ci95.lower)+' a '+fmt(d.s.ci95.upper):'Não disponível')],['IC 99% da média',...datasets.map(d=>d.s.ci99?fmt(d.s.ci99.lower)+' a '+fmt(d.s.ci99.upper):'Não disponível')],['Mediana',...datasets.map(d=>fmt(d.s.median))],['Moda',...datasets.map(d=>d.s.modes.length?d.s.modes.map(fmt).join(', '):'Sem moda')],['Mínimo',...datasets.map(d=>fmt(d.s.min))],['Máximo',...datasets.map(d=>fmt(d.s.max))],['Amplitude',...datasets.map(d=>fmt(d.s.range))],['Q1',...datasets.map(d=>fmt(d.s.q1))],['Q3',...datasets.map(d=>fmt(d.s.q3))],['Intervalo interquartil',...datasets.map(d=>fmt(d.s.iqr))],['Possíveis valores atípicos (IQR)',...datasets.map(d=>d.s.outliers.length?d.s.outliers.map(fmt).join(', '):'Nenhum identificado')],['Variância amostral',...datasets.map(d=>fmt(d.s.varianceSample))],['Desvio-padrão amostral',...datasets.map(d=>fmt(d.s.sdSample))],['Variância populacional',...datasets.map(d=>fmt(d.s.variancePop))],['Desvio-padrão populacional',...datasets.map(d=>fmt(d.s.sdPop))],['Coeficiente de variação (%)',...datasets.map(d=>fmt(d.s.cv))]];downloadCSV([heads,...rows]);});
function downloadFile(content,name,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function downloadCSV(rows){const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');downloadFile(csv,'resultados_calculadora_estatistica.csv','text/csv;charset=utf-8');}
function downloadText(text){downloadFile(text,'relatorio_calculadora_estatistica.txt','text/plain;charset=utf-8');}
$('reportBtn').addEventListener('click',()=>{if(!datasets.length){toast('Calcule as bases primeiro.');return;}lastReport=reportText(datasets);$('report').textContent=lastReport;$('downloadReport').disabled=false;});
$('downloadReport').addEventListener('click',()=>{if(!lastReport){toast('Gere o relatório primeiro.');return;}downloadText(lastReport);});$('copyReport').addEventListener('click',async()=>{if(!lastReport)return;try{await navigator.clipboard.writeText(lastReport);toast('Relatório copiado.')}catch(e){toast('Não foi possível copiar neste navegador.')}});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{}));updateCounts();
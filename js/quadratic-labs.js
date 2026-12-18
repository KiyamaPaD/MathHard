// C7 · exploratory visualizations; no XP, scoring or persistence.
const EPS=1e-8, fmt=n=>String(Number((Math.abs(n)<EPS?0:n).toFixed(3)));
let nextClip=0;
export function realRoots(a,b,c){
  const d=b*b-4*a*c;
  if(Math.abs(a)<EPS) throw new RangeError('a must be nonzero');
  if(d<-EPS)return [];
  if(Math.abs(d)<EPS)return [-b/(2*a)];
  const s=Math.sqrt(d);return [(-b-s)/(2*a),(-b+s)/(2*a)].sort((x,y)=>x-y);
}
export function lineIntersections(m,n,vertical=false){
  return vertical?[[n,n*n]]:realRoots(1,-m,-n).map(x=>[x,m*x+n]);
}
function graph(a,b,c,line,mode,uid,en){
  const f=x=>a*x*x+b*x+c, vx=-b/(2*a),vy=f(vx),rs=realRoots(a,b,c);
  const hits=line?lineIntersections(line.m,line.n,line.vertical):[];
  // Fit all critical points, plus representative points near the vertex.
  const extentX=Math.max(4,Math.abs(vx)+2,...rs.map(x=>Math.abs(x)+1),...hits.map(([x])=>Math.abs(x)+1));
  const xm=Math.ceil(extentX);
  const ys=[0,c,vy,f(vx-2),f(vx+2),...hits.map(([,y])=>y)];
  if(line&&!line.vertical)ys.push(line.n);
  const low=Math.min(-2,...ys),high=Math.max(2,...ys),pad=Math.max(1,(high-low)*.12);
  const ymin=Math.floor(low-pad), ymax=Math.ceil(high+pad);
  const W=600,H=400,L=58,R=580,T=18,B=370;
  const X=x=>L+(x+xm)/(2*xm)*(R-L),Y=y=>B-(y-ymin)/(ymax-ymin)*(B-T);
  function step(span){let r=span/8,p=10**Math.floor(Math.log10(r));return (r/p<=1?1:r/p<=2?2:r/p<=5?5:10)*p;}
  function ticks(min,max){const inc=step(max-min),vals=[];for(let v=Math.ceil(min/inc)*inc;v<=max+EPS;v+=inc)vals.push(v);return vals;}
  const grid=ticks(-xm,xm).map(x=>`<line class="mh-c7-graph-grid" x1="${X(x)}" y1="${T}" x2="${X(x)}" y2="${B}"/><text class="mh-c7-graph-tick" x="${X(x)}" y="${B+16}">${fmt(x)}</text>`).join('')+
    ticks(ymin,ymax).map(y=>`<line class="mh-c7-graph-grid" x1="${L}" y1="${Y(y)}" x2="${R}" y2="${Y(y)}"/><text class="mh-c7-graph-tick" x="${L-17}" y="${Y(y)+4}">${fmt(y)}</text>`).join('');
  const curve=(lo,hi)=>Array.from({length:201},(_,i)=>{const x=lo+(hi-lo)*i/200;return `${i?'L':'M'}${X(x).toFixed(2)},${Y(f(x)).toFixed(2)}`;}).join(' ');
  const intervals=[-xm,...rs.filter(x=>x>-xm&&x<xm),xm];
  const paths=mode==='sign'?intervals.slice(0,-1).map((lo,i)=>{const hi=intervals[i+1];const positive=f((lo+hi)/2)>0;return `<path class="mh-c7-graph-curve ${positive?'mh-c7-positive':'mh-c7-negative'}" d="${curve(lo,hi)}"/>`;}).join(''):`<path class="mh-c7-graph-curve" d="${curve(-xm,xm)}"/>`;
  const dot=(x,y,cls,label='')=>`<circle class="${cls}" cx="${X(x)}" cy="${Y(y)}" r="5"/>${label?`<text class="mh-c7-graph-label" x="${X(x)+12}" y="${Y(y)-8}">${label}</text>`:''}`;
  const lineSvg=!line?'':line.vertical?`<line class="mh-c7-graph-line" x1="${X(line.n)}" y1="${T}" x2="${X(line.n)}" y2="${B}"/>`:`<line class="mh-c7-graph-line" x1="${L}" y1="${Y(-xm*line.m+line.n)}" x2="${R}" y2="${Y(xm*line.m+line.n)}"/>`;
  return `<svg class="mh-c7-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="${en?'Graph of quadratic function':'Graficul funcției de gradul al II-lea'}"><defs><clipPath id="${uid}"><rect x="${L}" y="${T}" width="${R-L}" height="${B-T}"/></clipPath></defs>${grid}<g clip-path="url(#${uid})"><line class="mh-c7-graph-axis" x1="${L}" x2="${R}" y1="${Y(0)}" y2="${Y(0)}"/><line class="mh-c7-graph-axis" x1="${X(0)}" x2="${X(0)}" y1="${T}" y2="${B}"/>${mode==='vertex'?`<line class="mh-c7-symmetry-axis" x1="${X(vx)}" x2="${X(vx)}" y1="${T}" y2="${B}"/>`:''}${lineSvg}${paths}${dot(vx,vy,'mh-c7-graph-vertex','V')}${!line?rs.map(x=>dot(x,0,'mh-c7-graph-root')).join('')+dot(0,c,'mh-c7-graph-root'):hits.map(([x,y])=>dot(x,y,'mh-c7-graph-hit')).join('')}</g><text class="mh-c7-graph-label" x="${R-10}" y="${Y(0)-8}">x</text><text class="mh-c7-graph-label" x="${X(0)+10}" y="${T+12}">y</text></svg>`;
}
function mount(host,language){
  if(host.dataset.mhC7Mounted==='1')return;
  const mode=host.dataset.mhC7QuadraticLab;
  if(!['coefficients','vertex','sign','intersections'].includes(mode))return;
  const uid='mh-c7-'+(++nextClip), en=String(language||document.documentElement.lang).startsWith('en');
  const t=(ro,english)=>en?english:ro;const lineMode=mode==='intersections';
  const defaults=lineMode?{m:0,n:2,vertical:false}:mode==='vertex'?{a:1,b:-4,c:3}:{a:1,b:-2,c:-3};
  const state={...defaults};
  // a has a discrete index: -3 ... -0.5, 0.5 ... 3. No dead zone at zero.
  const avals=[-3,-2.5,-2,-1.5,-1,-.5,.5,1,1.5,2,2.5,3];
  const controls=lineMode?[['m',-4,4,.5],['n',-5,6,.25]]:[['a',0,11,1],['b',-6,6,.5],['c',-6,6,.5]];
  const title={coefficients:t('Coeficienții parabolei','Parabola coefficients'),vertex:t('Vârf și axă de simetrie','Vertex and axis of symmetry'),sign:t('Semnul trinomului','Quadratic sign'),intersections:t('Dreaptă și parabolă','Line and parabola')}[mode];
  const labels={a:'a',b:'b',c:'c',m:t('Pantă m','Slope m'),n:t('Ordonată n','Intercept n')};
  const inputValue=k=>k==='a'?avals.indexOf(state.a):state[k];
  host.innerHTML=`<section class="mh-c7-lab" aria-label="${title}"><div class="mh-c7-lab__heading"><strong>${title}</strong><button type="button" data-c7-reset>${t('Resetează','Reset')}</button></div>${lineMode?`<label class="mh-c7-vertical"><input type="checkbox" data-c7-vertical> ${t('Dreaptă verticală','Vertical line')}</label>`:''}<div class="mh-c7-lab__controls">${controls.map(([k,min,max,step])=>`<label><span data-c7-label="${k}">${labels[k]}</span><output data-c7-value="${k}"></output><input type="range" data-c7-input="${k}" min="${min}" max="${max}" step="${step}" value="${inputValue(k)}" aria-label="${labels[k]}"></label>`).join('')}</div><div class="mh-c7-lab__grid"><div class="mh-c7-lab__canvas" data-c7-canvas></div><div class="mh-c7-lab__aside"><div class="mh-c7-lab__formula" data-c7-formula></div><div data-c7-facts></div></div></div><p class="mh-c7-lab__note">${t('Modifică glisoarele și compară valorile. Coordonatele afișate sunt rotunjite la 3 zecimale.','Move the sliders and compare values. Coordinates are rounded to 3 decimal places.')}</p></section>`;
  const canvas=host.querySelector('[data-c7-canvas]'), formula=host.querySelector('[data-c7-formula]'),facts=host.querySelector('[data-c7-facts]');
  function render(){
    controls.forEach(([k])=>{host.querySelector(`[data-c7-value="${k}"]`).textContent=fmt(state[k]);host.querySelector(`[data-c7-input="${k}"]`).setAttribute('aria-valuetext',fmt(state[k]));});
    const {a=1,b=0,c=0,m,n,vertical}=state;
    if(lineMode){const points=lineIntersections(m,n,vertical);host.querySelector('[data-c7-input="m"]').disabled=vertical;host.querySelector('[data-c7-label="n"]').textContent=vertical?'x = k':labels.n;
      canvas.innerHTML=graph(1,0,0,{m,n,vertical},mode,uid,en);
      formula.textContent=vertical?`y = x²; x = ${fmt(n)}`:`y = x²; y = ${fmt(m)}x + (${fmt(n)})`;
      facts.innerHTML=`<p><strong>${t('Puncte comune','Intersections')}: ${points.length}</strong></p><p>${vertical?t('Dreapta verticală are exact un punct comun, dar nu este tangentă.','A vertical line has one intersection, but is not tangent.'):`Δ = ${fmt(m*m+4*n)} · ${points.length===1?t('tangentă','tangent'):points.length===2?t('secantă','secant'):t('fără intersecții','no intersections')}`}</p><p>${points.map(([x,y])=>`(${fmt(x)}; ${fmt(y)})`).join(' · ')||'—'}</p>`;
    }else{
      const vx=-b/(2*a),vy=a*vx*vx+b*vx+c,d=b*b-4*a*c,roots=realRoots(a,b,c),positive=a>0;
      canvas.innerHTML=graph(a,b,c,null,mode,uid,en);formula.textContent=`f(x) = ${fmt(a)}x² + (${fmt(b)})x + (${fmt(c)})`;
      let extra='';
      if(mode==='vertex')extra=`<p>f(x) = ${fmt(a)}(x − (${fmt(vx)}))² + (${fmt(vy)})</p><p>${t('Axa de simetrie','Axis of symmetry')}: x = ${fmt(vx)}</p>`;
      if(mode==='sign'){const s=positive?t('pozitiv','positive'):t('negativ','negative'),o=positive?t('negativ','negative'):t('pozitiv','positive');extra=roots.length===2?`<p>${t('Exterior','Outside')}: ${s}; ${t('între rădăcini','between roots')}: ${o}. ${t('La rădăcini: zero.','At roots: zero.')}</p>`:roots.length===1?`<p>${s} ${t('în afara rădăcinii duble; zero la rădăcină.','except at the double root, where it is zero.')}</p>`:`<p>${s} ${t('pe tot ℝ.','on all of ℝ.')}</p>`;extra+=`<p><span class="mh-c7-positive-text">+ ${t('pozitiv','positive')}</span> · <span class="mh-c7-negative-text">− ${t('negativ','negative')}</span></p>`;}
      if(mode==='coefficients'){const xs=[-2,-1,0,1,2].map(x=>vx+x);extra=`<p>Oy: (0; ${fmt(c)})</p><div class="mh-c7-lab__table-wrap"><table class="mh-c7-lab__table"><tr><th>x</th>${xs.map(x=>`<td>${fmt(x)}</td>`).join('')}</tr><tr><th>f(x)</th>${xs.map(x=>`<td>${fmt(a*x*x+b*x+c)}</td>`).join('')}</tr></table></div>`;}
      facts.innerHTML=`<p><strong>V(${fmt(vx)}; ${fmt(vy)})</strong></p><p>Δ = ${fmt(d)} · ${roots.length} ${t('rădăcini reale distincte','distinct real roots')}</p><p>${roots.map(x=>fmt(x)).join(' ; ')||'—'}</p><p>${positive?t('Minim','Minimum'):t('Maxim','Maximum')}: ${fmt(vy)}</p>${extra}`;
    }
  }
  host.querySelectorAll('[data-c7-input]').forEach(input=>input.addEventListener('input',()=>{let k=input.dataset.c7Input;state[k]=k==='a'?avals[Number(input.value)]:Number(input.value);render();}));
  const vert=host.querySelector('[data-c7-vertical]');vert?.addEventListener('change',()=>{state.vertical=vert.checked;render();});
  function reset(){Object.assign(state,defaults);host.querySelectorAll('[data-c7-input]').forEach(i=>i.value=String(inputValue(i.dataset.c7Input)));if(vert)vert.checked=false;render();}
  host.querySelector('[data-c7-reset]').addEventListener('click',reset);host.addEventListener('mathhard:interactive-reset',reset);render();host.dataset.mhC7Mounted='1';
}
export function mountQuadraticLabs(root=document,language){
  root.querySelectorAll('[data-mh-c7-quadratic-lab]').forEach(host=>{
    if(host.dataset.mhC7Mounted==='1')return;
    const fallback=host.innerHTML;
    try{mount(host,language);}
    catch(error){
      delete host.dataset.mhC7Mounted;
      host.innerHTML=fallback;
      console.error('Quadratic lab mount failed:',error);
    }
  });
}

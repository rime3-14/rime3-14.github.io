const data=JSON.parse(document.getElementById('interests-data').textContent);
const svg=document.getElementById('interest-map'),NS='http://www.w3.org/2000/svg';
const $=id=>document.getElementById(id),nodes=data.nodes,byId=new Map(nodes.map(n=>[n.id,n]));
const links=data.edges.map(([a,b,note])=>({a:byId.get(a),b:byId.get(b),note}));
const layer=document.createElementNS(NS,'g');svg.append(layer);
let camera={x:0,y:0,w:2700,h:2000},active=null,query='';
// Deterministic, spacious clusters: no restless simulation or moving targets.
const centers=[[560,360],[1140,280],[1810,320],[2310,830],[2350,1450],[1550,2020],[780,1670],[300,1120],[300,620],[2200,2150],[2950,1980]];
for(let k=0;k<data.groups.length;k++){
 const members=nodes.filter(n=>n.group===k),[cx,cy]=centers[k];
 members.forEach((n,i)=>{if(n.hub){n.x=cx;n.y=cy;return;}const angle=i*2.399963;const radius=115+Math.sqrt(i)*60;n.x=cx+Math.cos(angle)*radius;n.y=cy+Math.sin(angle)*radius;});
}
const life=byId.get('Life');life.x=1370;life.y=1080;
function el(tag,attrs,parent=layer){const e=document.createElementNS(NS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;}
for(const l of links){const dx=l.b.x-l.a.x,dy=l.b.y-l.a.y,bend=.12;l.el=el('path',{d:`M ${l.a.x} ${l.a.y} Q ${(l.a.x+l.b.x)/2-dy*bend} ${(l.a.y+l.b.y)/2+dx*bend} ${l.b.x} ${l.b.y}`,fill:'none',stroke:'#b9afb9','stroke-width':1});}
for(const n of nodes){const g=el('g',{role:'button',tabindex:'-1','aria-label':n.label,transform:`translate(${n.x} ${n.y})`});n.el=g;n.dot=el('circle',{r:n.hub?10:4,fill:data.groups[n.group].color},g);n.text=el('text',{x:n.hub?17:9,y:4,fill:n.hub?'#302b33':'#66616a','font-size':n.hub?30:19},g);n.text.textContent=n.label.length>42?n.label.slice(0,39)+'…':n.label;n.hit=el('circle',{r:14,fill:'transparent'},g);g.insertBefore(n.hit,n.dot);g.dataset.id=n.id;g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(n.id);}});}
let flight=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function fly(target){cancelAnimationFrame(flight);if(reduced.matches){camera=target;draw();return;}const from={...camera},start=performance.now();function frame(now){const t=Math.min(1,(now-start)/320),ease=1-Math.pow(1-t,3);for(const k of ['x','y','w','h'])camera[k]=from[k]+(target[k]-from[k])*ease;draw();if(t<1)flight=requestAnimationFrame(frame);}flight=requestAnimationFrame(frame);}
function draw(){const rect=svg.getBoundingClientRect(),scale=Math.min(rect.width/camera.w,rect.height/camera.h);svg.setAttribute('viewBox',`${camera.x} ${camera.y} ${camera.w} ${camera.h}`);const near=new Set(active?[active.id,...links.filter(l=>l.a===active||l.b===active).flatMap(l=>[l.a.id,l.b.id])]:[]);for(const n of nodes){const match=!query||n.label.toLowerCase().includes(query);const lit=active?near.has(n.id):match;const show=n.hub||n.important||camera.w<1500||!!query||near.has(n.id);n.el.style.opacity=lit?'1':'.15';n.text.style.display=show&&(!active||lit)?'':'none';n.text.setAttribute('text-anchor',active&&n.x<active.x?'end':'start');n.text.setAttribute('x',active&&n.x<active.x?-12:12);n.text.setAttribute('font-size',Math.max(n.hub?30:19,(n.root?16:n.hub||n.important?12:11)/scale));n.el.setAttribute('tabindex',show&&lit?'0':'-1');n.hit.setAttribute('r',11/scale);n.text.setAttribute('y',4/scale);n.dot.setAttribute('r',n===active||n.root?7/scale:n.hub||n.important?4/scale:2/scale);}
 const placed=[];for(const n of [...nodes].sort((a,b)=>(b===active)-(a===active)||Number(!!b.hub)-Number(!!a.hub)||Number(!!b.important)-Number(!!a.important))){if(n.text.style.display==='none')continue;let fits=false;for(const offset of [0,-16,16,-32,32]){n.text.setAttribute('y',(4+offset)/scale);const box=n.text.getBoundingClientRect();if(!placed.some(p=>box.left<p.right+5&&box.right>p.left-5&&box.top<p.bottom+3&&box.bottom>p.top-3)){placed.push(box);fits=true;break;}}if(!fits)n.text.style.display='none';}
 for(const l of links){const selected=active&&(l.a===active||l.b===active);l.el.style.opacity=active?(selected?'.8':'.06'):'.5';l.el.setAttribute('stroke',selected?data.groups[active.group].color:'#b9afb9');l.el.setAttribute('stroke-width',(selected?1.2:.6)/scale);}}
function select(id){active=byId.get(id);query='';$('map-search').value='';const span=active.hub?1850:1300;const target={x:active.x-span/2,y:active.y-span*.38,w:span,h:span*.76};$('map-category').textContent=data.groups[active.group].label;$('map-title').textContent=active.label;$('map-note').textContent=active.note||'Follow one of its connections to keep exploring.';const a=$('map-visit');a.hidden=!active.url;if(active.url){a.href=active.url;a.textContent=active.url.startsWith('http')?'Read / visit':'Explore in my nook';}const box=$('map-connections');box.replaceChildren();const heading=document.createElement('h3');heading.textContent='Connected to';box.append(heading);for(const n of [...new Set(links.filter(l=>l.a===active||l.b===active).map(l=>l.a===active?l.b:l.a))]){const b=document.createElement('button');b.textContent=n.label;b.onclick=()=>select(n.id);box.append(b);}fly(target);}
function reset(){cancelAnimationFrame(flight);active=null;query='';$('map-search').value='';camera={x:-250,y:-300,w:3600,h:2900};$('map-title').textContent='Everything is connected';$('map-category').textContent='Follow a thread';$('map-note').textContent='';$('map-connections').replaceChildren();$('map-visit').hidden=true;draw();}
function zoom(f,point=null,immediate=false){
 const w=Math.max(450,Math.min(4300,camera.w*f)),ratio=w/camera.w,h=camera.h*ratio;
 const anchor=point||{x:camera.x+camera.w/2,y:camera.y+camera.h/2};
 const target={x:anchor.x-(anchor.x-camera.x)*ratio,y:anchor.y-(anchor.y-camera.y)*ratio,w,h};
 if(immediate){cancelAnimationFrame(flight);camera=target;draw();}else fly(target);
}
function mapPoint(x,y){const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(svg.getScreenCTM().inverse());}

$('zoom-in').onclick=()=>zoom(.75);$('zoom-out').onclick=()=>zoom(1.33);$('map-reset').onclick=reset;
$('map-search').addEventListener('input',e=>{query=e.target.value.toLowerCase().trim();active=null;const box=$('map-connections');box.replaceChildren();$('map-title').textContent=query?'Matching threads':'Everything is connected';$('map-category').textContent='Search';$('map-note').textContent='Select a result to find it on the map.';$('map-visit').hidden=true;const found=nodes.filter(n=>n.label.toLowerCase().includes(query));if(query){for(const n of found){const b=document.createElement('button');b.textContent=n.label;b.onclick=()=>select(n.id);box.append(b);}if(!found.length)$('map-note').textContent='No matching threads yet.';}draw();});
document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>select(data.groups[+b.dataset.topic].label));document.querySelectorAll('[data-interest]').forEach(b=>b.onclick=()=>{select(b.dataset.interest);svg.scrollIntoView({block:'center',behavior:'instant'});});
let pressNode=null,dragged=false,pointers=new Map(),last=null;
svg.addEventListener('pointerdown',e=>{cancelAnimationFrame(flight);pressNode=e.target.closest('g[role=button]')?.dataset.id;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});last=null;dragged=false;svg.setPointerCapture(e.pointerId);});
svg.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),p={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,p);if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(last&&d>0)zoom(last/d,mapPoint((a.x+b.x)/2,(a.y+b.y)/2),true);last=d;dragged=true;}else{const dx=p.x-old.x,dy=p.y-old.y;if(Math.abs(dx)+Math.abs(dy)>2)dragged=true;const r=svg.getBoundingClientRect(),s=Math.max(camera.w/r.width,camera.h/r.height);camera.x-=dx*s;camera.y-=dy*s;draw();}});
for(const type of ['pointerup','pointercancel'])svg.addEventListener(type,e=>{if(type==='pointerup'&&!dragged&&pressNode)select(pressNode);pointers.delete(e.pointerId);last=null;pressNode=null;});
svg.addEventListener('wheel',e=>{
 e.preventDefault();
 if(e.shiftKey){cancelAnimationFrame(flight);camera.x+=(e.deltaX||e.deltaY)*camera.w/svg.clientWidth;draw();return;}
 const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?svg.clientHeight:1);
 zoom(Math.exp(Math.max(-.5,Math.min(.5,pixels*.002))),mapPoint(e.clientX,e.clientY),true);
},{passive:false});

document.querySelectorAll('.map-toolbar,.map-layout,.map-topics').forEach(e=>e.hidden=false);document.querySelector('.interest-index').open=false;reset();

new ResizeObserver(draw).observe(svg);

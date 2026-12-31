// Compiled paths retain full precision and stable IDs. No waypoints are user input.
const alternatives=DETOUR_DATA;
const bendsByBridge=new Map();
for(let i=0;i<alternatives.length;i++){
 const id=alternatives[i].key[1];
 if(!bendsByBridge.has(id))bendsByBridge.set(id,[]);
 bendsByBridge.get(id).push(i)
}
function routePoints(i,reverse){
 const p=alternatives[i].path;
 return reverse?p.slice().reverse():p
}
function turnTo(dx,dz,dt){
 const difference=atan2(dx,-dz)-P.yaw;
 const angle=difference-2*PI*Math.round(difference/(2*PI));
 P.yaw+=clamp(angle,-dt*3.6,dt*3.6)
}
function startBend(i,reverse=false,manual=false,straight=false){
 if(flat||!ready||ctxLost||travel||typeof reverse!=="boolean"||typeof manual!=="boolean"||typeof straight!=="boolean"||!Number.isInteger(i)||!alternatives[i])return false;
 const route=alternatives[i],source=routePoints(i,reverse),line=straight?[source[0],source.at(-1)]:source,[[x,z],[a,b]]=line;
 const h=ground(x,z);
 if(!valid(x,z)||!Number.isFinite(h))return false;
 modal();stopTour();clearInputs();pathAssist=null;regionSelected=true;
 $('veil').checked=false;$('fly').dataset.free='false';
 Object.assign(P,{x,z,y:h+P.height,yaw:atan2(a-x,z-b),pitch:-.16,fly:false,fast:false,name:'Zufahrt '+route.key[1]});
 lastPose=null;acc=0;last=0;bob=0;sync();
 if(manual){$('slope').checked=true;toast('Freies Gehen · 45° aktiv');return true}
 tour={bend:true,line,index:i,next:1,done:0,rate:1,paused:false,length:straight?route.dist:route.total,straight};
 $('stop').hidden=false;$('trail').hidden=true;
 for(const id of ['bar','height','move','look','dot'])$(id).hidden=true;
 $('pause').textContent='Pause';$('progress').textContent='0 / '+tour.length.toFixed(1)+' m';
 $('rate').textContent='Gehen';$('rate').title='Zwischen Gehen und Sprint wechseln';
 return true
}
// Consume each tick only once, splitting it exactly at a corner. The same contact
// solver as for walking can reject a step. A rejected step cannot advance the route.
function bendStep(dt){
 const s=tour;
 if(!s?.bend||s.paused||!Number.isFinite(dt)||dt<=0)return;
 if(flat||P.fly||ctxLost){s.blocked=true;stopTour();return}
 let budget=(s.rate===1?1.68:4.6)*min(.1,dt);
 const lookX=P.x,lookZ=P.z;
 while(budget>1e-11 && s.next<s.line.length){
  const [x,z]=s.line[s.next],dx=x-P.x,dz=z-P.z,len=hypot(dx,dz);
  if(len<1e-9){s.next++;continue}
  const d=min(len,budget),u=dx*d/len,v=dz*d/len;
  const ax=P.x+u,az=P.z+v;
  integrateMotion(u,v,d/(s.rate===1?1.68:4.6),true);
  if(!Number.isFinite(P.x+P.y+P.z)||hypot(P.x-ax,P.z-az)>1e-7){
   s.blocked=true;stopTour();toast('Weg gesperrt · hier angehalten');return
  }
  budget-=d;s.done+=d;
  if(len-d<1e-9)s.next++
 }
 if(hypot(P.x-lookX,P.z-lookZ)>1e-10)turnTo(P.x-lookX,P.z-lookZ,dt);
 const label=s.done.toFixed(1)+' / '+s.length.toFixed(1)+' m';
 if($('progress').textContent!==label)$('progress').textContent=label;
 if(s.next===s.line.length){s.complete=true;stopTour();toast('Ziel erreicht · freies Gehen')}
}
function matchesBend(r,category=$('bendSeries').value){
 return category==='all'||(category==='base'&&!r.series&&!r.off)||(category==='side'&&!!r.off)||(category==='revised'&&!!r.replanned)||r.series===category
}
function populateBends(index){
 const field=$('bendSpan');field.replaceChildren();
 for(const [id,list] of [...bendsByBridge].sort((a,b)=>a[0]-b[0])){
  const n=list.filter(i=>matchesBend(alternatives[i])).length;
  if(n)field.add(new Option('Brücke '+id+' · '+n,id))
 }
 if(index!==undefined)field.value=String(alternatives[index].key[1]);
 chooseBend(index)
}
function chooseBend(index){
 const sel=$('bendCase'),id=+$('bendSpan').value;
 sel.replaceChildren();
 for(const i of bendsByBridge.get(id)||[]){
  if(!matchesBend(alternatives[i]))continue;
  const {key:[group,,end,f,side],extra,off,series}=alternatives[i];
  sel.add(new Option('#'+(i+1)+' · '+(off?(off<0?'−5 cm':'＋5 cm'):extra?'Zusatz':'Ende '+(end+1))+' · '+(series||group[0])+' '+(100*f).toFixed(1)+' % '+(side>0?'+':'−'),i))
 }
 if(Number.isInteger(index))sel.value=String(index);
 drawBend()
}
function drawBend(){
 if(!$('bendCase').value)return;
 const i=+$('bendCase').value,row=alternatives[i],points=routePoints(i,$('bendFlip').checked);
 const c=$('bendPlot'),g=c.getContext('2d'),w=c.width,h=c.height;
 const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
 const cx=(min(...xs)+max(...xs))/2,cz=(min(...zs)+max(...zs))/2;
 const k=min((w-100)/max(.01,max(...xs)-min(...xs)),(h-86)/max(.01,max(...zs)-min(...zs)));
 const pos=([x,z])=>[w/2+(x-cx)*k,h/2+(z-cz)*k];
 g.fillStyle='#102d33';g.fillRect(0,0,w,h);
 g.lineCap=g.lineJoin='round';g.lineWidth=1;g.strokeStyle='#214249';
 g.beginPath();for(let x=0;x<w;x+=40){g.moveTo(x,0);g.lineTo(x,h)}
 for(let y=0;y<h;y+=40){g.moveTo(0,y);g.lineTo(w,y)}g.stroke();
 function stroke(ps,color,width,dash){
  g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.beginPath();
  ps.forEach((p,j)=>j?g.lineTo(...pos(p)):g.moveTo(...pos(p)));g.stroke()
 }
 stroke([points[0],points.at(-1)],'#ffb68e',5,[12,12]);stroke(points,'#70e0cd',8,[]);
 g.font='bold 22px system-ui';g.textAlign='center';g.textBaseline='middle';
 for(const [p,letter]of [[points[0],'A'],[points.at(-1),'B']]){
  const [x,z]=pos(p);g.fillStyle=letter==='A'?'#a9f7de':'#ffd893';g.beginPath();g.arc(x,z,19,0,2*PI);g.fill();
  g.fillStyle='#0a292e';g.fillText(letter,x,z)
 }
 g.fillStyle='#e9f2ee';g.fillText('N ↑',w-34,24);
 $('bendCompare').disabled=!row.off&&!alternatives.some(a=>a.parent===i);
 $('bendNumber').value=String(i+1);$('bendNumber').removeAttribute('aria-invalid');$('bendHint').textContent='';
 const category=row.series==='K'?'Abstimmung · ':row.series==='P'?'Kontrolle · ':'';
 const note='Weg '+(i+1)+' · '+category+(row.replanned?'neu geführt · ':'')+(row.off?'Seitenprobe zu '+(row.parent+1)+' · ':'')+(row.extra?'Zusatzprobe · ':'')+row.total.toFixed(2)+' m · '+Math.max(0,row.total-row.dist).toFixed(2)+' m länger · '+(points.length-2)+' Zwischenpunkt'+(points.length===3?'':'e');
 $('bendInfo').textContent=note;c.setAttribute('aria-label','Start A, Ziel B. '+note)
}
$('bendSeries').onchange=()=>populateBends();
$('bendSpan').onchange=()=>chooseBend();$('bendCase').onchange=$('bendFlip').onchange=drawBend;
$('bendBox').ontoggle=()=>{if($('bendBox').open)drawBend()};
function selectBend(index){
 if(!Number.isInteger(index)||!alternatives[index])return false;
 if(!matchesBend(alternatives[index]))$('bendSeries').value='all';
 populateBends(index);return true
}
function findBend(){
 const input=$('bendNumber'),raw=input.value.trim();
 if(!/^[1-9][0-9]{0,3}$/.test(raw)||!selectBend(Number(raw)-1)){
  input.setAttribute('aria-invalid','true');
  $('bendHint').textContent='Bitte eine Nummer von 1 bis '+alternatives.length+' eingeben. Die bisherige Auswahl bleibt bestehen.';
  input.focus();return
 }
 $('bendHint').textContent='Weg '+raw+' · Brücke '+$('bendSpan').value+' ausgewählt.'
}
$('bendFind').onclick=findBend;
$('bendNumber').addEventListener('keydown',e=>{
 if(e.key==='Enter'){e.preventDefault();findBend()}
 if(e.key!=='Escape')e.stopPropagation()
});
$('bendSide').onclick=()=>selectBend(alternatives.findIndex(r=>r.off<0&&r.key[1]===264&&r.key[0]==='As'&&r.key[4]===1));
$('bendCompare').onclick=()=>{
 const index=+$('bendCase').value,base=alternatives[index].parent??index;
 const cycle=[base,...bendsByBridge.get(alternatives[index].key[1]).filter(i=>alternatives[i].parent===base)];
 selectBend(cycle[(cycle.indexOf(index)+1)%cycle.length])
};
for(const id of ['bendGo','bendManual','bendStraight'])$(id).onclick=()=>{
 if(!$('bendCase').value||!startBend(+$('bendCase').value,$('bendFlip').checked,id==='bendManual',id==='bendStraight'))$('bendInfo').textContent='3D-Modell noch nicht bereit.'
};
populateBends()

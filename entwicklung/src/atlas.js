let regionSelected=false,pickIndex=0;
const names=['Aarau','Küttigen','Biberstein','Buchs AG','Suhr','Unterentfelden','Eppenberg','Erlinsbach SO','Erlinsbach AG','Rupperswil','Aarau Rohr','Rombach','Wöschnau','Oberentfelden','Schönenwerd','Gränichen','Hunzenschwil'];
const targets=atlas.centres.map(([raw,id,x,z,points],i)=>({name:names[i],id,x,z,points}));
const itinerary=[0,11,1,2,9,10,3,4,5,6,12,7,8,0].map(i=>targets[i]);
const flightLength=158;
let lastTown=null;
function regionLabel(x,z){
 let nearest=targets[0],d=Infinity;
 for(let c of targets){let r=hypot(c.x-x,c.z-z);if(r<d){nearest=c;d=r}}
 if(d<380&&[10,11,12,13,14,15,16].includes(targets.indexOf(nearest)))return nearest.name;
 for(const [id,name,area,path] of atlas.municipal){
  let inside=false;
  for(let i=0,j=path.length-1;i<path.length;j=i++){
   let a=path[i],b=path[j];
   if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside
  }
  if(inside)return name
 }
 return d<760?nearest.name:'Region Aarau'
}
function nearLand(){
 for(let r=0;r<=48;r+=1.5)for(let j=0;j<max(1,4*r);j++){
  let a=j*PI/(2*r||1),x=P.x+r*cos(a),z=P.z+r*sin(a);
  if(!valid(x,z))continue;
  Object.assign(P,{x,z,y:ground(x,z)+P.height,fly:false,pitch:.03});return true
 }
 return false
}
function bestStart(i){
 const t=targets[i];
 let score=-1,answer;
 for(const [x,z,yaw,street] of t.points){
  if(!valid(x,z))continue;
  for(const a of [yaw,yaw+PI]){
   let clear=0,y=ground(x,z);
   for(let j=.25;j<=35;j+=.25){
    const X=x+sin(a)*j,Z=z-cos(a)*j,h=ground(X,Z);
    if(!valid(X,Z)||abs(h-y)>.24)break;
    clear=j;y=h
   }
   let rating=clear-.12*hypot(t.x-x,t.z-z);
   if(rating>score){score=rating;answer={x,z,yaw:a,street,clear}}
  }
 }
 return answer
}
function arrive(i,foot=false){
 const t=targets[i];modal();stopTour();clearInputs();bob=0;
 let a=!flat&&bestStart(i);
 if(foot&&a){
  Object.assign(P,{name:t.name,x:a.x,z:a.z,y:ground(a.x,a.z)+P.height,pitch:.045,yaw:a.yaw,fly:false});
  toast(a.street+' · '+t.name)
 }else{
  const yaw=i===1?2.97:i===7?1.1:i===8?-2.1:i===2?2.4:-.46;
  const x=t.x-(flat?0:sin(yaw)*205),z=t.z+(flat?0:cos(yaw)*205);
  Object.assign(P,{name:t.name,x,z,fly:true,y:flat?328:max(ground(t.x,t.z)+157,ground(x,z)+94,roof(x,z)+40),pitch:-.58,yaw});
  if(foot&&!flat)toast('Kein freier Fussstart')
 }
 regionSelected=true;pickIndex=i;sync()
}
function switchArea(reg){
 regionSelected=reg;
 $('dest').classList.toggle('region',reg);
 $('regionPanel').hidden=!reg;
 $('areaTab').setAttribute('aria-pressed',reg);$('cityTab').setAttribute('aria-pressed',!reg);
 $('map').setAttribute('aria-label',reg?'Übersicht der Gemeinden und Ortszentren':'Karte mit Spaziergang und Standorten');
 $('caption').textContent=reg?'Region Aarau':'Orte in Aarau';
 $('map').width=reg?1120:960;$('map').height=reg?770:720;
 $('northPanel').hidden=$('options').hidden=flat;
 if(reg)choose(pickIndex);else drawCity()
 document.querySelector('.modal').scrollTop=0
}
function choose(i){
 $('levels').hidden=i!==3||flat;pickIndex=i;selectWalk(i);let t=targets[i],m=atlas.municipal.find(q=>q[0]===t.id);
 $('target').textContent=t.name;
 $('targetInfo').textContent=(i===6?'Eppenberg-Wöschnau':i>=10&&m?m[1]:m?m[2].toLocaleString('de-CH',{maximumFractionDigits:2})+' km²':'Ortszentrum')+' · '+(hypot(t.x-P.x,t.z-P.z)/1000).toFixed(1).replace('.',',')+' km';
 $('enter').textContent=flat?'Karte':'Überblick';
 for(const b of $('villages').querySelectorAll('button'))b.setAttribute('aria-pressed',Number(b.dataset.index)===i);
 drawRegion()
}
function drawRegion(){
 const c=$('map').getContext('2d'),q=1120/16160;
 c.drawImage(horizon,0,0,1120,770);c.fillStyle='#06191dac';c.fillRect(0,0,1120,770);
 const X=x=>(x-minX)*q,Z=z=>(z-minZ)*770/11100;
 for(const [id,name,area,path] of atlas.municipal){
  c.beginPath();for(const [x,z] of path)c.lineTo(X(x),Z(z));c.closePath();
  let selected=targets[pickIndex].id===id;c.fillStyle=selected?'#9aefd969':id===4001?'#d6dfec2b':'#98dbdb12';c.fill();
  c.lineWidth=2.2;c.strokeStyle='#d2e7dfaf';c.stroke()
 }
 c.beginPath();
 for(let t of itinerary)c.lineTo(X(t.x),Z(t.z));
 c.setLineDash([8,10]);c.strokeStyle='#e8fff47a';c.lineWidth=3;c.stroke();c.setLineDash([]);
 if(!flat){
  c.beginPath();for(let [x,z] of track)c.lineTo(X(x),Z(z));
  c.lineWidth=9;c.strokeStyle='#153b3d';c.stroke();c.lineWidth=5;c.strokeStyle='#7bffd4';c.stroke()
 }
 c.font='bold 22px system-ui';c.textAlign='center';c.textBaseline='middle';
 let dots=[];
 for(let i=0;i<targets.length;i++){
  let t=targets[i],x=X(t.x),z=Z(t.z);
  let [u,v]=({7:[-24,-5],8:[23,4],0:[0,15],11:[0,-11],10:[11,4]})[i]||[0,0];
  c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(x,z);c.lineTo(x+u,z+v);c.stroke();
  dots.push([x+u,z+v])
 }
 for(let i of [...dots.keys()].filter(i=>i!==pickIndex).concat(pickIndex)){
  let [x,z]=dots[i],active=i===pickIndex;
  c.beginPath();c.arc(x,z,active?25:21,0,PI*2);c.fillStyle=active?'#ff6549':'#123e43';c.fill();c.strokeStyle=active?'white':'#b7efda';c.stroke();
  c.fillStyle='white';c.fillText(i+1,x,z+1)
 }
 const [x,z]=dots[pickIndex];c.font='bold 25px system-ui';
 let name=targets[pickIndex].name,w=c.measureText(name).width+28,xx=clamp(x,w/2+3,1117-w/2);
 let zz=z<95||dots.some(([a,b],i)=>i!==pickIndex&&abs(a-xx)<w/2+22&&abs(b-z+53)<43)?z+55:z-53;
 c.fillStyle='#041c20ed';c.fillRect(xx-w/2,zz-20,w,40);c.fillStyle='white';c.fillText(name,xx,zz);
 c.fillStyle='#d3fbec';c.font='bold 21px system-ui';c.fillText('N',1064,73);c.fillText('1 km',81,710);c.fillRect(46,734,q*1000,4);
 c.beginPath();c.moveTo(1064,14);c.lineTo(1054,53);c.lineTo(1074,53);c.fill();
 c.beginPath();c.arc(X(P.x),Z(P.z),7,0,PI*2);c.fillStyle='#5cdfed';c.fill();c.strokeStyle='white';c.stroke();
 $('map').dots=dots
}
function atlasClick(e){
 const b=$('map').getBoundingClientRect(),x=1120*(e.clientX-b.left)/b.width,z=770*(e.clientY-b.top)/b.height;
 const close=$('map').dots.map(([a,b],i)=>[i,hypot(x-a,z-b)]).sort((a,b)=>a[1]-b[1])[0];
 if(close[1]<max(31,12*1120/b.width)){choose(close[0]);return}
 modal();P.x=clamp(minX+x*16160/1120,minX+6,maxX-6);P.z=clamp(minZ+z*11100/770,minZ+6,maxZ-6);
 P.fly=true;P.y=flat?360:max(ground(P.x,P.z)+199,roof(P.x,P.z)+32);P.pitch=-1.22;P.yaw=0;P.name=regionLabel(P.x,P.z);sync()
}
$('areaTab').onclick=()=>switchArea(true);$('cityTab').onclick=()=>switchArea(false);
$('enter').onclick=()=>arrive(pickIndex);$('onFoot').onclick=()=>arrive(pickIndex,true);
for(let [i,t] of targets.entries()){
 if([0,10,13].includes(i)){
  let h=document.createElement('h3');h.textContent=i===0?'Aarau und direkte Nachbarn':i===10?'Weitere Ortsteile':'Weitere Zentren im Umland';$('villages').appendChild(h)
 }
 let b=document.createElement('button'),n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');
 b.append(n,document.createTextNode(i===6?'Eppenberg-Wöschnau':t.name));b.dataset.index=i;
 b.onclick=()=>{choose(i);if(innerWidth<740||innerHeight<600)document.querySelector('.modal').scrollTop=0;$('enter').focus({preventScroll:true})};$('villages').appendChild(b)
}
function startRegional(){
 begin(false);regionSelected=true;
 const curve=new T.CatmullRomCurve3(itinerary.map(a=>new T.Vector3(a.x,0,a.z)));curve.arcLengthDivisions=2400;
 tour={regional:true,curve,time:0,rate:1};flyRegion(0)
}
function flyRegion(dt){
 if(tour.paused)return;
 const k=tour.time=min(flightLength,tour.time+dt*tour.rate);
 let a=k/flightLength,curve=tour.curve;
 let u=curve.getPointAt(a),b=curve.getPointAt(min(1,a+.012)),v=curve.getPointAt(max(0,a-.002));
 const y=ground(u.x,u.z);
 let h=0;for(let j=-4;j<=4;j++){let p=curve.getPointAt(clamp(a+j*.0012));h+=ground(p.x,p.z)/9}
 P.x=u.x;P.z=u.z;P.y=max(h+225,y+130,roof(u.x,u.z)+55);P.yaw=atan2(b.x-v.x,v.z-b.z);P.pitch=-.76;
 let label=regionLabel(u.x,u.z);
 if(lastTown!==label||P.name!==label){P.name=lastTown=label;$('where').textContent=label}
 $('progress').textContent=floor(k)+' / '+flightLength+' s';
 if(k>=flightLength){stopTour();toast('Zurück in Aarau')}
}
$('byAir').onclick=startRegional;
function scale2(){return max(sw/16160,sh/11100,190/max(28,P.y))}
function panFlat(dx,dz){P.x=clamp(P.x-dx/scale2(),minX+6,maxX-6);P.z=clamp(P.z-dz/scale2(),minZ+6,maxZ-6)}
function drawFlat(){
 let c=$('flat').getContext('2d'),q=scale2(),u=clamp(sw/2-(P.x-minX)*q,sw-16160*q,0),v=clamp(sh/2-(P.z-minZ)*q,sh-11100*q,0);
 let X=x=>u+(x-minX)*q,Z=z=>v+(z-minZ)*q;
 c.drawImage(horizon,u,v,16160*q,11100*q);c.drawImage(air,X(0),Z(0),1600*q,1200*q);
 if(q<1.25){
  c.strokeStyle='#e2fff6bc';c.lineWidth=1;
  for(const [id,name,area,path] of atlas.municipal){c.beginPath();for(let [x,z] of path)c.lineTo(X(x),Z(z));c.closePath();c.stroke()}
  c.font='600 12px system-ui';c.textAlign='center';let used=[];
  for(const a of targets){
   let x=X(a.x),z=Z(a.z)-12;
   if(x<0||x>sw||z<0||z>sh||used.some(p=>abs(x-p[0])<99&&abs(z-p[1])<20))continue;
   c.lineWidth=3;c.strokeStyle='#09222cee';c.strokeText(a.name,x,z);c.fillStyle='#fff';c.fillText(a.name,x,z);used.push([x,z])
  }
 }
 c.beginPath();c.arc(X(P.x),Z(P.z),7,0,2*PI);c.fillStyle='#ef5137';c.fill();c.lineWidth=3;c.strokeStyle='white';c.stroke();
 $('where').textContent=regionLabel(P.x,P.z)
}
startApp()

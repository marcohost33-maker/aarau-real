// A street coordinate can represent two floors. Resolve once from elevation.
const streetAxes=CITY_AXES,streetEnds=CITY_ENDS;
// If survey height is missing, trace each support along the requested line.
// The probe is read-only and independent of any player steering or speed.
function coherentRun(a,y){
 let distance=0;
 for(let j=1;j<a.length&&distance<24;j++){
  const [x,z]=a[j-1],dx=a[j][0]-x,dz=a[j][1]-z,L=hypot(dx,dz);
  if(!L)continue;
  const n=Math.ceil(L/.15);
  for(let i=1;i<=n&&distance<24;i++){
   const t=i/n,h=coreStep(x+dx*t,z+dz*t,y);
   if(!Number.isFinite(h)||abs(h-y)>.22)return distance;
   y=h;distance+=L/n
  }
 }
 return distance
}
function inferStreet(a){
 const [x,z]=a[0],upper=ground(x,z),p=underpass(x,z);
 if(p&&coreStep(x,z,p.y)!==null)return {y:p.y,reason:'passage'};
 if(bridgeIndex(x,z)<0)return {y:upper,reason:'single'};
 const lower=sampling(x,z);
 if(upper-lower<2.05||coreStep(x,z,lower)===null)return {y:upper,reason:'single'};
 const highRun=coherentRun(a,upper),lowRun=coherentRun(a,lower);
 if(lowRun>highRun+.3)return {y:lower,reason:'continuity'};
 if(highRun>lowRun+.3)return {y:upper,reason:'continuity'};
 return {y:upper,reason:'ambiguous'}
}
function streetStart(i,reverse,ignoreHeight=false){
 const [id,name,raw]=streetAxes[i],a=raw.slice();
 if(reverse)a.reverse();
 const [x,z]=a[0],ref=streetEnds?.[i]?.[+reverse];
 const {y,reason}=!ignoreHeight&&Number.isFinite(ref)?{y:arrivalHeight(x,z,ref),reason:'height'}:inferStreet(a);
 return {id,name,a,x,z,y,bottom:y<ground(x,z)-.5,reason}
}
function arrivalHeight(x,z,ref){
 const upper=ground(x,z),lower=sampling(x,z),p=underpass(x,z);
 if(p&&abs(p.y-ref)<abs(upper-ref)&&abs(p.y-ref)<.5)return p.y;
 if(bridgeIndex(x,z)>=0&&upper-lower>2.05&&abs(lower-ref)<abs(upper-ref)&&coreStep(x,z,lower)!==null)return lower;
 return upper
}
function selectStreet(i,reverse){
 if(flat)return;
 const {id,name,a,x,z,y}=streetStart(i,reverse,$('noHeight').checked);
 const title=name==='None'?'Weg '+id:name;
 if(coreStep(x,z,y)===null){$('routeInfo').textContent='Einstieg gesperrt. Anderes Ende wählen.';return}
 modal();stopTour();clearInputs();pathAssist=null;
 $('veil').checked=false;$('fly').dataset.free='false';
 const path=tracks(a.map(([u,v])=>[u,v,0])),first=path[0];
 Object.assign(P,{name:title,x,z,y:y+P.height,yaw:atan2(first.dx,-first.dz),pitch:.04,fast:false,fly:false});
 regionSelected=false;bob=0;
 if($('assist').checked)pathAssist={path,name:title,length:path.at(-1).s+path.at(-1).L};
 sync();toast(pathAssist?'Vorwärts der Spur folgen · seitwärts lösen':title)
}
const streetRows=streetAxes.map(([id,name,a],i)=>{
 const path=tracks(a.map(([x,z])=>[x,z,0]));
 const length=Math.round(path.at(-1).s+path.at(-1).L);
 return {id,i,title:(name==='None'?'Weg':name)+' · '+length+' m · #'+id}
});
const plainName=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/([aou])e/g,'$1');
function showStreets(){
 const query=plainName($('routeQuery').value.trim()),id=query.replace(/^#/,'');
 const found=streetRows.filter(r=>/^\d+$/.test(id)?String(r.id)===id:plainName(r.title).includes(query));
 const distance=r=>{const a=streetAxes[r.i][2];return min(...[a[0],a.at(-1)].map(([x,z])=>(x-P.x)**2+(z-P.z)**2))};
 found.sort((a,b)=>distance(a)-distance(b));
 const list=$('routeList');list.replaceChildren();
 for(const r of found)list.add(new Option(r.title,r.i));
 $('routeCount').textContent=found.length+' von 1’160 · nahe Enden zuerst';
 $('routeGo').disabled=list.disabled=!found.length;
 routePreview()
}
function routePreview(){
 const el=$('routeInfo'),list=$('routeList');
 if(list.disabled){el.textContent='Kein Treffer. Versuche einen Teil des Namens oder eine Wegnummer.';return}
 const r=streetStart(+list.value,$('flipWay').checked,$('noHeight').checked);
 const ctx=$('routeMap').getContext('2d'),a=r.a;
 const xs=a.map(v=>v[0]),zs=a.map(v=>v[1]);
 const X=(min(...xs)+max(...xs))/2,Z=(min(...zs)+max(...zs))/2;
 const scale=min(550/(max(...xs)-min(...xs)||.1),216/(max(...zs)-min(...zs)||.1),6);
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#27433f';ctx.fillRect(0,0,640,300);
 ctx.setTransform(scale,0,0,scale,320-X*scale,150-Z*scale);
 if(air?.width)ctx.drawImage(air,0,0,1600,1200);
 ctx.beginPath();for(const [x,z] of a)ctx.lineTo(x,z);
 ctx.lineCap=ctx.lineJoin='round';
 for(const [c,w] of [['#102e32',13],['#85ffdc',7]]){ctx.strokeStyle=c;ctx.lineWidth=w/scale;ctx.stroke()}
 for(const [[x,z],c] of [[a.at(-1),'#ffbd57'],[a[0],'#0df5bb']]){
  ctx.beginPath();ctx.arc(x,z,12/scale,0,2*PI);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#102e32';ctx.lineWidth=4/scale;ctx.stroke()
 }
 el.textContent='Start in Türkis'+(r.bottom?' · untere Ebene':'')+(r.reason==='ambiguous'?' · beide Ebenen möglich, oben gewählt':r.reason!=='height'?' · aus Wegverlauf':' · Originalachse')+' · Ziel in Gold'
}
$('routeBox').ontoggle=()=>{if($('routeBox').open)showStreets()};
$('noHeight').onchange=routePreview;
$('routeQuery').oninput=showStreets;
$('routeList').onchange=routePreview;
$('flipWay').onchange=()=>{if($('routeBox').open)routePreview()};
$('routeGo').onclick=()=>selectStreet(+$('routeList').value,$('flipWay').checked);

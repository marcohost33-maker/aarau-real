// Curated perspectives retain the measured wall position. Decoration is interpretive.
const views=[[7,'Smaragd'],[1,'Karmin'],[2,'Kobalt'],[4,'Salbei'],[6,'Nachtblau']];
function showArt(i){
 if(flat)return;
 if(!tour?.art){modal();stopTour();regionSelected=false;clearInputs();bob=0}
 const n=(i+views.length)%views.length,[id,title]=views[n];
 const [a,b,c,d,nx,nz,base,top]=paintedFronts[id];
 const m=hypot(c-a,d-b),bays=Math.max(1,Math.round(m/3.25));
 const t=(Math.floor(bays/2)+.5)/bays,cx=a+(c-a)*t,cz=b+(d-b)*t;
 const offset=sw<sh?.42:.78,L=sw<sh?3.45:2.65,depth=3.05;
 const x=cx+nx*depth+offset*(c-a)/m,z=cz+nz*depth+offset*(d-b)/m;
 let dx=cx+.82*nx-x,dz=cz+.82*nz-z;
 Object.assign(P,{name:'Rathausgasse',x,z,y:top-L,fly:true,yaw:atan2(dx,-dz),pitch:atan2(L-.12,hypot(dx,dz))-.055});
 sync();tour={art:true,n,paused:true};
 $('gallery').hidden=false;$('bar').hidden=$('height').hidden=$('move').hidden=$('look').hidden=true;
 $('artStatus').textContent=photoSlots.has(id)?'Lokales Foto':'Freie Gestaltung';
 $('artName').textContent=(n+1)+' / '+views.length+' · '+title;
 if(!$('gallery').contains(document.activeElement))$('nextArt').focus({preventScroll:true})
}
$('openArt').onclick=()=>showArt(0);
$('prevArt').onclick=()=>showArt(tour.n-1);
$('nextArt').onclick=()=>showArt(tour.n+1);
$('endArt').onclick=()=>{stopTour();visit(1);$('places').focus()};
function crossing(level){
 const x=2936.67,z=1083.62,levels=levelsAt(x,z),e=levels[level];
 if(flat||!e||!valid(x,z)||levels.length!==2||abs(ground(x,z,e.y)-e.y)>.01)return;
 modal();stopTour();clearInputs();bob=0;
 // Start on the incoming segment so the crossing is visible before the walk.
 const X=x-4.45*sin(e.yaw),Z=z+4.45*cos(e.yaw);
 Object.assign(P,{name:targets[3].name,x:X,z:Z,y:ground(X,Z,e.y)+P.height,yaw:e.yaw,pitch:level?.09:-.025,fly:false});
 regionSelected=true;pickIndex=3;sync();
 toast((level?'Unten':'Oben')+' · ca. '+Math.round(e.y+350)+' m ü. M.')
}
$('upper').onclick=()=>crossing(0);$('lower').onclick=()=>crossing(1)

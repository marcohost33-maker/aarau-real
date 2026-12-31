// Tour position is derived from signed distance. No timer mutates a paused scene.
let tour=null;
const walkPoints=axes[0].slice(0,-2);
const lengths=[0];
for(let i=1;i<walkPoints.length;i++){
 const [x,z]=walkPoints[i],p=walkPoints[i-1];
 lengths.push(lengths.at(-1)+hypot(x-p[0],z-p[1]))
}
const totalLength=lengths.at(-1);
function samplePath(d){
 d=clamp(d,0,totalLength);
 let i=1;while(i<lengths.length-1&&lengths[i]<d)i++;
 const p=walkPoints[i-1],q=walkPoints[i],k=(d-lengths[i-1])/(lengths[i]-lengths[i-1]);
 return [p[0]+k*(q[0]-p[0]),p[1]+k*(q[1]-p[1])]
}
function pointWalk(d){
 let [x,z]=samplePath(d),[u,v]=samplePath(d-5),[w,b]=samplePath(d+5);
 if(!valid(x,z)){stopTour();toast('Weg blockiert · freies Gehen aktiv');return}
 P.x=x;P.z=z;P.y=ground(x,z)+P.height;P.yaw=atan2(w-u,v-b);P.pitch=z<435?.035:.093;
 bob=.014*sin(d*7.1);P.name=z<391?'Kettenbrücke':z<540?'Zollrain':'Rathausgasse';
 if($('where').textContent!==P.name)$('where').textContent=P.name;
}
function begin(isWalk){
 modal();visit(isWalk?1:0);
 if(isWalk){tour={walk:true,d:0};pointWalk(0)}
 else{
 const line=a=>{let c=new T.CatmullRomCurve3(a.map(v=>new T.Vector3(...v)));c.arcLengthDivisions=1500;return c};
 tour={time:0,position:line([[675,166,889],[520,150,863],[300,130,705],[270,112,480],[366,117,323],[633,136,403],[824,147,580],[1048,119,611],[1140,107,770]]),target:line([[466,36,625],[485,45,640],[434,49,621],[395,27,441],[475,39,553],[526,43,593],[826,42,667],[1032,37,726],[1025,42,711]])}
 }
 if(!tour)return;
 $('stop').hidden=false;$('bar').hidden=true;$('height').hidden=true;
 $('move').hidden=$('look').hidden=true;$('dot').hidden=true;
 $('pause').textContent='Pause';$('progress').textContent=isWalk?'0 m':'0 s';$('rate').textContent='1×';tour.rate=1
}
function startTour(){begin(false)}
function stopTour(){
 if(!tour)return;
 if(tour.bend){$('rate').title='Tempo';lastPose=null}
 $('gallery').hidden=true;tour=null;$('trail').hidden=true;$('stop').hidden=true;$('move').hidden=false;bob=0;sync();clearInputs()
}
function pauseTour(){if(tour){lastPose=null;acc=0;changed=true;tour.paused=!tour.paused;$('pause').textContent=tour.paused?'Weiter':'Pause'}}
function tourFrame(dt){
 if(tour.paused)return;
 dt*=tour.rate;
 if(tour.walk){
 const d=tour.d=min(totalLength,tour.d+dt*1.72);
 pointWalk(d);if(!tour)return;
 const label=floor(d)+' / '+floor(totalLength)+' m';
 if($('progress').textContent!==label)$('progress').textContent=label;
 if(d>=totalLength){stopTour();toast('Rathausgasse erreicht')}
 return
 }
 tour.time+=dt;
 let t=clamp(tour.time/52),s=t*t*(3-2*t);
 const v=tour.position.getPointAt(s),dir=tour.target.getPoint(tour.position.getUtoTmapping(s)).sub(v);
 P.x=v.x;P.y=v.y;P.z=v.z;P.yaw=atan2(dir.x,-dir.z);P.pitch=atan2(dir.y,hypot(dir.x,dir.z));
 const label=floor(tour.time)+' / 52 s';if($('progress').textContent!==label)$('progress').textContent=label;
 if(t>=1)stopTour()
}
$('tour').onclick=startTour;$('stroll').onclick=()=>begin(true);$('end').onclick=stopTour;
$('pause').onclick=pauseTour;$('rate').onclick=()=>{if(tour?.bend){tour.rate=tour.rate===1?2:1;$('rate').textContent=tour.rate===1?'Gehen':'Sprint';return}if(tour){tour.rate=tour.rate===(tour.north?16:4)?1:tour.rate*2;$('rate').textContent=tour.rate+'×'}};
window.addEventListener('pointerdown',e=>{if(tour&&!$('align').open&&!e.target.closest('#sun,#full,#stop,#gallery'))stopTour()},true);
window.addEventListener('keydown',e=>{
 if($('align').open)return;
 if(!tour||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
 const action=logicalKey(e.code);
 if(!action)return;
 if(tour.art){
  if(['ArrowLeft','ArrowRight','Escape'].includes(e.code)){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.code==='Escape')$('endArt').click();else showArt(tour.n+(e.code==='ArrowLeft'?-1:1));return
  }
  if(e.code==='Space'){e.stopImmediatePropagation();return}
 }
 if(e.target.id==='distance'&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home','End','PageUp','PageDown'].includes(e.code)){e.stopImmediatePropagation();return}
 if(e.code==='Space'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)pauseTour()}
 else if(!['Tab','Enter','ShiftLeft','ShiftRight','KeyL'].includes(action))stopTour()
},true);

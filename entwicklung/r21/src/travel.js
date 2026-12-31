// A visible, cancellable change-of-location test. This measures time to the next
// animation callback. It makes no claim about GPU completion or screen presentation.
let travel=null,journey=null;
const stopsTest=[1,3,9,7,11,1,3,9,7,11];
function travelReport(){
 describeTrial();
 $('startJourney').disabled=!!(flat||capture?.live||ctxLost);
 $('getJourney').hidden=!journey;
 if(!journey)$('journeyStats').textContent='Zehn automatische Ortswechsel. Anschliessend kehrst du zum Ausgangspunkt zurück.';
 else $('journeyStats').textContent='10 Wechsel · Median '+Math.round(journey.median)+' ms · Maximum '+Math.round(journey.max)+' ms bis zum nächsten Bildaufruf.'
}
function endJourney(ok=false){
 if(travel?.course){finishNature(false);return}
 const s=travel;if(!s)return;
 travel=null;clearInputs();$('travelling').close();
 Object.assign(P,s.pos);regionSelected=s.reg;pickIndex=s.pick;bob=s.bob;dist=s.dist;
 sync();last=0;acc=0;samples.length=0;
 if(ok&&s.rows.length===10){
  const values=s.rows.map(r=>r.nextFrameMs).sort((a,b)=>a-b);
  journey={version:'R21',method:'next animation callback',median:(values[4]+values[5])/2,max:values[9],mode:s.mode,rows:s.rows}
 }
 $('settings').focus();modal('prefs');
 $('startJourney').scrollIntoView({block:'nearest'});
 if(!ok)$('journeyStats').textContent='Abgebrochen. Der Ausgangspunkt ist wiederhergestellt.'+(journey?' Der vorherige Bericht bleibt erhalten.':'')
}
function travelFrame(now){
 const s=travel;
 if(!s)return;
 if(s.width!==sw||s.height!==sh||ctxLost||flat){endJourney();return}
 if(s.course){courseFrame(s,now);return}
 if(s.pending){
  const end=performance.now(),r=s.pending;
  r.nextFrameMs=end-r.start;delete r.start;
  r.calls=renderer.info.render.calls;r.triangles=renderer.info.render.triangles;
  r.pixels=[$('view').width,$('view').height];
  s.rows.push(r);s.pending=null;
  $('journeyBar').value=s.rows.length;
  s.next=now+760
 }
 if(now<s.next)return;
 const i=s.rows.length;
 if(i===stopsTest.length){endJourney(true);return}
 const idx=stopsTest[i];
 $('journeyPlace').textContent=(i+1)+' / 10  ·  '+targets[idx].name;
 s.pending={index:idx,start:performance.now()};
 arrive(idx)
}
$('startJourney').onclick=()=>{
 if(flat||ctxLost||capture?.live||travel)return;
 modal();travel={pos:{...P},width:sw,height:sh,pick:pickIndex,reg:regionSelected,dist,bob,mode:$('mode').value,rows:[],next:performance.now()+450};
 $('journeyBar').value=0;$('journeyPlace').textContent='Ortswechsel wird vorbereitet';
 $('travelling').showModal()
};
$('travelling').oncancel=e=>{e.preventDefault();endJourney()};
$('stopJourney').onclick=()=>endJourney();
$('getJourney').onclick=()=>{
 if(!journey)return;
 const a=document.createElement('a');a.download='Aarau_Real_R21_Ortswechsel.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(journey,null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)endJourney()});
$('view').addEventListener('webglcontextlost',()=>endJourney());
$('view').addEventListener('webglcontextrestored',()=>travelReport())

// Local camera sweeps. Measure animation callbacks, excluding warmup and transitions.
let riverReport=null;
const natureCourse=[
 ['Brückenbogen',328,16.75,327.5,1.57,-.11],
 ['Aareufer',469,18.255,246,3.78,-.17],
 ['Baumkrone',469,21.835,246,-2.034,.66]
];
function describeTrial(){
 $('startNature').disabled=!!(flat||ctxLost||capture?.live);
 $('exportNature').hidden=!riverReport;
 $('trialInfo').textContent=riverReport?riverReport.scenes.map(r=>
  r.scene+' · '+r.intervals+' Intervalle · '+(r.intervals>=20?'Median '+r.median+' ms · P95 '+r.p95+' ms':'zu wenige Bilder')).join(' / '):
 'Drei kurze Kameraschwenks mit deinen Grafikeinstellungen. Die Messung dauert rund 16 Sekunden. Danach kehrst du zurück.'
}
function finishNature(ok){
 const s=travel;
 if(!s?.course)return;
 if(ok&&s.rows.length===natureCourse.length)riverReport={version:'R21',method:'requestAnimationFrame intervals in ms',warmupMs:700,sampleMs:4500,settings:s.settings,scenes:s.rows};
 travel=null;clearInputs();$('travelling').close();
 Object.assign(P,s.pos);bob=s.bob;samples.length=0;lastPose=null;last=0;acc=0;changed=true;paintPending=true;
 climate.lastMirror=null;
 $('journeyBar').max=10;$('journeyBar').value=0;
 $('travelling').setAttribute('aria-label','Ortswechseltest');
 $('journeyBar').setAttribute('aria-label','Abgeschlossene Wechsel');
 sync();modal('prefs');$('startNature').scrollIntoView({block:'nearest'});
 if(!ok)$('trialInfo').textContent='Abgebrochen. Ausgangspunkt wiederhergestellt.'+(riverReport?' Die letzte vollständige Messung bleibt verfügbar.':'')
}
function courseFrame(s,now){
 if(s.start===null)s.start=now;
 let t=now-s.start;
 // Include the final delayed callback. Its preceding frame belongs to this scene.
 if(s.prev!==null&&now>s.prev&&t>=5200){
  s.intervals.push(now-s.prev);
  const stat=renderer.info.render;s.calls=max(s.calls,stat.calls);s.tri=max(s.tri,stat.triangles)
 }
 if(t>=5200){
  const a=s.intervals.sort((a,b)=>a-b);
  const q=p=>a.length?Math.round(a[Math.ceil(p*a.length)-1]*10)/10:null;
  s.rows.push({scene:natureCourse[s.rows.length][0],intervals:a.length,elapsedMs:Math.round(t),median:q(.5),p95:q(.95),max:q(1),
   over50:a.filter(v=>v>50).length,buffer:[$('view').width,$('view').height],maxCalls:s.calls,maxTriangles:s.tri});
  if(s.rows.length===natureCourse.length){finishNature(true);return}
  s.start=now;t=0;s.intervals=[];s.prev=null;s.calls=0;s.tri=0
 }
 const [name,x,y,z,yaw,pitch]=natureCourse[s.rows.length];
 if(t===0){
  $('journeyPlace').textContent=(1+s.rows.length)+' / 3 · '+name;
  climate.lastMirror=null;lastPose=null
 }
 if(t>=700){
  if(s.prev!==null&&now>s.prev){
   s.intervals.push(now-s.prev);
   const stat=renderer.info.render;
   s.calls=max(s.calls,stat.calls);s.tri=max(s.tri,stat.triangles);
  }
  s.prev=now
 }
 const p=clamp((t-700)/4500);
 Object.assign(P,{name,x,y,z,yaw:yaw-.23*cos(PI*p),pitch,fly:true,fast:false});
 bob=0;changed=true;
 $('journeyBar').value=5200*s.rows.length+t
}
$('startNature').onclick=()=>{
 if(flat||ctxLost||capture?.live||travel)return;
 const settings={mode:$('mode').value,scale:quality,day,fov:camera.fov,trees:$('closeTrees').checked,treesEffective:$('mode').value!=='eco'&&$('closeTrees').checked,mirror:$('mirrorWater').checked,
  animation:!$('airStop').checked,wind:+$('airPower').value,direction:+$('airAngle').value,waves:+$('ripple').value,clarity:+$('clearWater').value};
 modal();clearInputs();
 travel={course:true,pos:{...P},width:sw,height:sh,bob,settings,rows:[],intervals:[],start:null,prev:null,calls:0,tri:0};
 $('journeyPlace').textContent='Naturtest';$('journeyBar').max=15600;$('journeyBar').value=0;
 $('travelling').setAttribute('aria-label','Naturtest');$('journeyBar').setAttribute('aria-label','Fortschritt der Messung');
 $('travelling').showModal()
};
$('exportNature').onclick=()=>{
 if(!riverReport)return;
 const a=document.createElement('a');a.download='Aarau_Real_R21_Naturtest.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(riverReport,null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
window.addEventListener('pagehide',()=>{if(travel?.course)finishNature(false)});

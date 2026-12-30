// A visible, cancellable change-of-location test. This measures time to the next
// animation callback. It makes no claim about GPU completion or screen presentation.
let travel=null,journey=null;
const stopsTest=[1,3,9,7,11,1,3,9,7,11];
function travelReport(){
 $('startJourney').disabled=!!(flat||capture?.live||ctxLost);
 $('getJourney').hidden=!journey;
 if(!journey)$('journeyStats').textContent='Zehn automatische Ortswechsel. Anschliessend kehrst du zum Ausgangspunkt zurück.';
 else $('journeyStats').textContent='10 Wechsel · Median '+Math.round(journey.median)+' ms · Maximum '+Math.round(journey.max)+' ms bis zum nächsten Bildaufruf.'
}
function endJourney(ok=false){
 const s=travel;if(!s)return;
 travel=null;clearInputs();$('travelling').close();
 Object.assign(P,s.pos);regionSelected=s.reg;pickIndex=s.pick;bob=s.bob;dist=s.dist;
 sync();last=0;acc=0;samples.length=0;
 if(ok&&s.rows.length===10){
  const values=s.rows.map(r=>r.nextFrameMs).sort((a,b)=>a-b);
  journey={version:'R10',method:'next animation callback',median:(values[4]+values[5])/2,max:values[9],mode:s.mode,rows:s.rows}
 }
 $('settings').focus();modal('prefs');
 $('startJourney').scrollIntoView({block:'nearest'});
 if(!ok)$('journeyStats').textContent='Abgebrochen. Der Ausgangspunkt ist wiederhergestellt.'+(journey?' Der vorherige Bericht bleibt erhalten.':'')
}
function travelFrame(now){
 const s=travel;
 if(!s)return;
 if(s.width!==sw||s.height!==sh||ctxLost||flat){endJourney();return}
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
 const a=document.createElement('a');a.download='Aarau_Real_R10_Ortswechsel.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(journey,null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)endJourney()});
$('view').addEventListener('webglcontextlost',()=>endJourney());
$('view').addEventListener('webglcontextrestored',()=>travelReport())

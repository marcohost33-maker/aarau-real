// Opt-in frame intervals. The counter never blocks on the GPU or stores positions.
let capture=null;
function pauseTiming(){if(capture)capture.prev=null}
function captureStats(){
 const c=capture;
 if(!c)return null;
 function quantile(q){
  if(!c.n)return null;
  let k=Math.ceil(q*c.n);
  for(let i=0;i<c.hist.length;i++)if((k-=c.hist[i])<=0)return i
 }
 return {version:'R21',maxFramesPending:c.queueFailed?null:c.pending??null,queueCapped:!!c.capped,running:c.live,activeSeconds:Math.round(c.elapsed)/1000,intervals:c.n,
  medianMs:quantile(.5),p95Ms:quantile(.95),over50Ms:c.slow,over2000Ms:c.stalls,maxMs:Math.round(c.max),
  modes:[...c.modes],maxTriangles:c.tri,maxCalls:c.calls,maxGeometries:c.geo,maxTextures:c.tex,
  minPixels:c.minPix||0,maxPixels:c.maxPix,backgroundEvents:c.background,contextLosses:c.loss}
}
function reportTiming(){
 travelReport();
 const r=captureStats(),live=r?.running;
 $('beginLog').textContent=live?'Beenden':r?'Neu messen':'Messung starten';
 $('beginLog').disabled=flat&&!live;$('getLog').hidden=!r;
 $('logText').textContent=!r?(flat?'Für den Gerätetest 3D wählen.':'Bis zu 10 Minuten in 3D. Menüs und ruhende Bilder pausieren die Messung.'):
  (live?'Läuft':'Beendet')+' · '+r.activeSeconds.toFixed(1)+' s · '+r.intervals+' Intervalle'+(r.intervals?' · Median '+r.medianMs+' ms · P95 '+(r.p95Ms===2000?'≥ ':'')+r.p95Ms+' ms · '+r.over50Ms+' über 50 ms':'')+ (r.maxFramesPending===null?'':' · GPU offen: '+(r.queueCapped?'≥ ':'')+r.maxFramesPending+' max.')
}
function startTiming(){
 dropQueue(capture);capture={live:true,prev:null,hist:new Uint32Array(2001),elapsed:0,n:0,slow:0,stalls:0,max:0,tri:0,calls:0,geo:0,tex:0,maxPix:0,minPix:0,modes:new Set(),background:0,loss:0}
}
function recordTiming(now){
 const c=capture;
 if(!c?.live)return;
 const info=renderer.info,px=$('view').width*$('view').height;
 c.maxPix=max(c.maxPix,px);c.minPix=min(c.minPix||px,px);
 c.tri=max(c.tri,info.render.triangles);c.calls=max(c.calls,info.render.calls);
 c.geo=max(c.geo,info.memory.geometries);c.tex=max(c.tex,info.memory.textures);c.modes.add($('mode').value);
 if(c.prev!==null&&now>c.prev){
  const dt=now-c.prev;c.n++;c.hist[min(Math.round(dt),2000)]++;
  c.max=max(c.max,dt);c.elapsed+=dt;if(dt>50)c.slow++;if(dt>2000)c.stalls++;
  if(c.elapsed>=600000){c.live=false;toast('Gerätetest abgeschlossen · Einstellungen')}
 }
 if(c.live)sampleQueue(c);else dropQueue(c);
 c.prev=now
}
$('beginLog').onclick=()=>{
 if(capture?.live){capture.live=false;dropQueue(capture);reportTiming();return}
 if(flat)return;
 startTiming();modal();toast('Gerätetest läuft · Stopp in Einstellungen')
};
$('getLog').onclick=()=>{
 const a=document.createElement('a');a.download='Aarau_Real_R21_Geraetetest.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(captureStats(),null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
document.addEventListener('visibilitychange',()=>{pauseTiming();if(capture?.live&&document.hidden)capture.background++});
$('view').addEventListener('webglcontextlost',()=>{pauseTiming();dropQueue(capture,true);if(capture?.live)capture.loss++})

// Nonblocking samples during explicit tests only. The cap is a lower bound.
function dropQueue(c,loss=false){
 if(!c?.queue)return;
 if(!loss&&renderer&&!ctxLost)for(const f of c.queue)renderer.getContext().deleteSync(f);
 c.queue=[]
}
function sampleQueue(c){
 const g=renderer.getContext();
 if(!g.fenceSync||ctxLost)return;
 const q=c.queue||(c.queue=[]);
 while(q.length){
  const state=g.clientWaitSync(q[0],0,0);
  if(state===g.TIMEOUT_EXPIRED)break;
  g.deleteSync(q.shift());
  if(state===g.WAIT_FAILED){c.queueFailed=true;dropQueue(c);return}
 }
 c.pending=max(c.pending||0,q.length);
 if(q.length>=8){c.capped=true;return}
 const fence=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);
 if(fence)q.push(fence);else c.queueFailed=true
}

// Stationing in projected metres. The historic walk remains a separate tour.
const northData=NORTH_DATA;
const routeBook=TOUR_DATA;
const northTrack=[...walkPoints].reverse().concat(northData.points.slice(1));
let backwards=false,track=northTrack,chainage=[],northLength=0,rombach=0,goal=1,streets=[];
function selectWalk(index){
 goal=index||1;
 track=goal===1?northTrack:routeBook[goal].points;
 chainage=[0];
 for(let i=1;i<track.length;i++)chainage.push(chainage.at(-1)+hypot(track[i][0]-track[i-1][0],track[i][1]-track[i-1][1]));
 northLength=chainage.at(-1);
 rombach=chainage[walkPoints.length-1+northData.cut];
 streets=goal===1?[]:routeBook[goal].streets.map(([i,name])=>[chainage[i],name]);
 routeCaption()
}
function routeCaption(){
 $('routeTitle').textContent=backwards?names[goal]+' → Aarau':'Aarau → '+names[goal];
 $('routeSubtitle').textContent=(goal===1?'Tour via Rombach':'Tour starten')+' · '+(northLength/1000).toFixed(2).replace('.',',')+' km'
}
function profile(){
 const c=$('profile').getContext('2d'),pts=[];
 for(let i=0;i<=155;i++){
  let [x,z]=northPoint(northLength*(tour.reverse?155-i:i)/155);
  pts.push(ground(x,z))
 }
 const lo=min(...pts),span=max(10,max(...pts)-lo);
 c.clearRect(0,0,620,64);c.beginPath();
 for(let i=0;i<=155;i++)c.lineTo(i*4,41-(pts[i]-lo)*37/span);
 c.lineWidth=2;c.strokeStyle='#96f7d5b0';c.stroke();c.lineTo(620,45);c.lineTo(0,45);c.closePath();
 const ramp=c.createLinearGradient(0,0,0,45);ramp.addColorStop(0,'#b6ffe6aa');ramp.addColorStop(1,'#75e7c92b');
 c.fillStyle=ramp;c.fill()
}
function walkLabel(s){
 if(goal===1)return s<totalLength-210?'Altstadt':s<totalLength+28?'Kettenbrücke':s<rombach+470?'Rombach':'Küttigen';
 if(s<=35)return 'Rathausgasse';
 if(s>=northLength-40)return names[goal];
 let i=0;while(i+1<streets.length&&streets[i+1][0]<=s)i++;
 return streets[i][1]
}
function northPoint(s){
 s=clamp(s,0,northLength);
 let a=0,b=track.length-1;
 while(b-a>1){let j=(a+b)>>1;if(chainage[j]<=s)a=j;else b=j}
 let t=(s-chainage[a])/(chainage[b]-chainage[a]);
 return [track[a][0]+t*(track[b][0]-track[a][0]),track[a][1]+t*(track[b][1]-track[a][1])]
}
function northView(d,seek=false){
 let s=tour.reverse?northLength-d:d,dir=tour.reverse?-1:1;
 let [x,z]=northPoint(s),h=ground(x,z);
 if(!valid(x,z)||!Number.isFinite(h)||(!seek&&abs(h+P.height-P.y)>.07)){
  stopTour();toast('Strecke blockiert · freies Gehen');return false
 }
 P.x=x;P.z=z;P.y=h+P.height;tour.d=d;
 return true
}
function northHUD(){
 let d=tour.d,s=tour.reverse?northLength-d:d,dir=tour.reverse?-1:1;
 let [u,v]=northPoint(s-dir*5),[x,z]=northPoint(s+dir*8);
 P.yaw=atan2(x-u,v-z);P.pitch=clamp(atan2(ground(x,z)-ground(u,v),hypot(x-u,z-v))+.035,-.16,.19);
 bob=tour.rate>2?0:.012*sin(s*7);
 const name=walkLabel(s);
 if(P.name!==name)$('where').textContent=P.name=name;
 let key=Math.round(d);
 if(tour.shown===key)return;
 tour.shown=key;
 $('progress').textContent=key+' / '+Math.round(northLength)+' m';
 $('distance').value=key;$('distance').style.setProperty('--pct',(100*d/northLength)+'%');
 $('distance').setAttribute('aria-valuetext',key+' Meter, '+name);
 $('elevation').textContent=Math.round(350+P.y-P.height)+' m ü. M.'
}
function northStep(dt){
 if(tour.paused)return;
 const end=min(northLength,tour.d+dt*1.72*tour.rate);
 while(end>tour.d)if(!northView(min(end,tour.d+.029)))return;
 northHUD();
 if(end>=northLength){let name=tour.reverse?'Rathausgasse':names[goal];stopTour();toast(name+' erreicht')}
}
function northBegin(){
 if(flat)return;
 selectWalk(pickIndex);begin(true);if(!tour)return;
 Object.assign(tour,{north:true,reverse:backwards});
 regionSelected=true;
 if(!northView(0,true))return;
 $('trail').hidden=false;$('toPlace').textContent=backwards?'Zur Rathausgasse':'Nach '+names[goal];
 $('distance').max=Math.round(northLength);profile();
 northHUD()
}
$('northStart').onclick=northBegin;
$('direction').onclick=()=>{
 backwards=!backwards;
 routeCaption();
 $('direction').setAttribute('aria-pressed',backwards)
};
$('distance').oninput=e=>{
 if(tour?.north&&northView(+e.target.value===+e.target.max?northLength:+e.target.value,true)){
  lastPose=null;acc=0;northHUD();changed=true
 }
};

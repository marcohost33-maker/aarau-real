// Project the unit square into a clockwise, convex quadrilateral (screen y increases down).
function squareProject(p){
 if(p.length!==4||!p.flat().every(n=>Number.isFinite(n)&&n>=0&&n<=1))return null;
 for(let i=0;i<4;i++){
  const [a,b]=p[i],[c,d]=p[(i+1)%4],[e,f]=p[(i+2)%4];
  if((c-a)*(f-b)-(d-b)*(e-a)<.0025)return null
 }
 const [[x,y],[r,s],[a,b],[l,t]]=p;
 const dx=r-a,dy=s-b,ex=l-a,ey=t-b,rx=x-r+a-l,ry=y-s+b-t,det=dx*ey-ex*dy;
 const g=(rx*ey-ex*ry)/det,h=(dx*ry-rx*dy)/det;
 if(min(1+g,1+h,1+g+h)<.001)return null;
 return [r-x+g*r,l-x+h*l,x,s-y+g*s,t-y+h*t,y,g,h]
}
// Bilinear inverse mapping at pixel centres, bounded by the reduced source buffer.
function rectify(source,coeff,canvas){
 const {width:w,height:h,data:s}=source,[a,b,c,d,e,f,g,k]=coeff;
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,im=ctx.createImageData(W,H),o=im.data;
 let i=0;
 for(let j=0;j<H;j++){
  const v=(j+.5)/H;
  for(let m=0;m<W;m++){
   const u=(m+.5)/W,inv=1/(g*u+k*v+1);
   const x=clamp((a*u+b*v+c)*inv*w-.5,0,w-1),y=clamp((d*u+e*v+f)*inv*h-.5,0,h-1);
   const X=floor(x),Y=floor(y),t=x-X,r=y-Y,p=4*(Y*w+X),q=X+1<w?p+4:p,z=Y+1<h?4*w:0;
   for(let n=0;n<3;n++)o[i++]=((1-t)*s[p+n]+t*s[q+n])*(1-r)+((1-t)*s[p+z+n]+t*s[q+z+n])*r;
   o[i++]=255
  }
 }
 ctx.putImageData(im,0,0)
}
function dropField(id){
 const old=photoSlots.get(id);if(!old)return;
 const {obj}=old;scene.remove(obj);obj.geometry.dispose();obj.material.map.dispose();obj.material.dispose();
 photoSlots.delete(id);changed=true
}
function mountField(id,canvas,meta){
 const {points}=artFields.get(id);
 // The two outer corners are at the top when viewed from the street.
 const order=(a,b)=>(a[0]-b[0])*cos(P.yaw)+(a[2]-b[2])*sin(P.yaw);
 const vertices=[...points.slice(2).sort(order),...points.slice(0,2).sort(order).reverse()];
 const image=document.createElement('canvas');image.width=canvas.width;image.height=canvas.height;
 image.getContext('2d').drawImage(canvas,0,0);
 const tex=new T.CanvasTexture(image);tex.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices.flatMap(([x,y,z])=>[x,y-.008,z]),3));
 g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));g.setIndex([0,1,2,0,2,3]);g.computeBoundingSphere();
 const obj=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,map:tex,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 obj.userData.customPhoto=true;
 dropField(id);scene.add(obj);photoSlots.set(id,{obj,meta:{...meta,lv95:vertices.map(([x,y,z])=>[2645200+x,1249900-z,350+y])}});changed=true
}
{
 const dlg=$('align'),plane=$('aplane'),src=$('asource'),sample=$('asample'),input=$('photoInput'),status=$('acheck');
 let source=null,points=[],dims,serial=0,id,coeff,active=null;
 const pins=[];
 function layout(){
  if(!source)return;
  const area=$('astage'),scale=min((area.clientWidth-48)/src.width,(area.clientHeight-48)/src.height);
  plane.style.width=src.width*scale+'px';plane.style.height=src.height*scale+'px'
 }
 function preview(final=true){
  points.forEach(([x,y],i)=>{pins[i].style.left=x*100+'%';pins[i].style.top=y*100+'%'});
  $('atrace').firstElementChild.setAttribute('points',points.map(([x,y])=>[x*100,y*100].join(',')).join(' '));
  coeff=squareProject(points);$('mountPhoto').disabled=!coeff||!final;$('proof').hidden=!coeff;
  if(!coeff){status.textContent='Ecken im Uhrzeigersinn setzen. Das Feld darf sich nicht kreuzen.';return}
  status.textContent=final?'Vorschau bereit · 512 × 256 px':'Beim Loslassen wird die Vorschau aktualisiert.';
  if(final)rectify(source,coeff,sample)
 }
 function reset(){points=[[.1,.1],[.9,.1],[.9,.9],[.1,.9]];preview()}
 for(let i=0;i<4;i++){
  const pin=document.createElement('button');pin.className='pin';pin.innerHTML='<span>'+(i+1)+'</span>';
  pin.setAttribute('aria-label','Ecke '+(i+1)+' '+['oben links','oben rechts','unten rechts','unten links'][i]);
  pins.push(pin);plane.append(pin);
  pin.onpointerdown=e=>{
   if(active||e.button!==0)return;
   pin.setPointerCapture(e.pointerId);
   active={pointer:e.pointerId,x:e.clientX,y:e.clientY,start:points[i].slice()}
  };
  pin.onpointermove=e=>{
   if(active?.pointer!==e.pointerId)return;
   const box=plane.getBoundingClientRect();
   points[i]=[clamp(active.start[0]+(e.clientX-active.x)/box.width),clamp(active.start[1]+(e.clientY-active.y)/box.height)];
   preview(false)
  };
  pin.onpointerup=pin.onpointercancel=pin.onlostpointercapture=e=>{
   if(active?.pointer!==e.pointerId)return;
   if(e.type==='pointercancel')points[i]=active.start;
   active=null;preview()
  };
  pin.onkeydown=e=>{
   const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
   if(!step)return;
   e.preventDefault();points[i]=points[i].map((n,j)=>clamp(n+step[j]*(e.shiftKey?10:1)/(j?src.height:src.width)));preview()
  }
 }
 function clean(){
  active=source=coeff=null;points=[];input.value='';src.width=src.height=1;
  sample.getContext('2d').clearRect(0,0,512,256);
  plane.hidden=$('proof').hidden=$('undoPins').hidden=true;$('aempty').hidden=false;
  $('mountPhoto').disabled=true;status.textContent='';
  $('guidance').textContent='Nur eigene oder freigegebene Aufnahmen verwenden. Das Bild bleibt bis zum Neuladen in dieser Sitzung.'
 }
 $('editPhoto').onclick=()=>{
  if(!tour?.art)return;
  const [key,name]=views[tour.n];id=key;
  const field=artFields.get(id),[x,,z]=field.points[0];
  clean();clearInputs();pauseTiming();$('alignPlace').textContent='Rathausgasse · '+name;
  $('alocation').textContent='Feld '+(field.j+1)+' von '+field.count+' · LV95 '+Math.round(2645200+x)+' / '+Math.round(1249900-z);
  $('removePhoto').hidden=$('saveNotes').hidden=!photoSlots.has(id);
  if(photoSlots.has(id))status.textContent='Ein lokales Foto ist eingesetzt. Du kannst es hier ersetzen oder entfernen.';
  dlg.showModal();dlg.scrollTop=0
 };
 $('loadPhoto').onclick=()=>input.click();
 input.onchange=async()=>{
  const file=input.files[0];if(!file)return;
  const job=++serial;clean();
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20000000){status.textContent='Bitte ein JPG, PNG oder WebP bis 20 MB wählen.';return}
  const url=URL.createObjectURL(file),img=new Image();
  try{
   status.textContent='Foto wird eingelesen …';img.src=url;await img.decode();
   if(job!==serial||!dlg.open)return;
   const w=img.naturalWidth,h=img.naturalHeight,scale=min(1,1600/max(w,h));
   if(min(w,h)<64||w*h>36000000||max(w/h,h/w)>8)throw Error();
   dims=[w,h];src.width=Math.round(w*scale);src.height=Math.round(h*scale);
   const ctx=src.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#eee7d8';ctx.fillRect(0,0,src.width,src.height);
   ctx.drawImage(img,0,0,src.width,src.height);source=ctx.getImageData(0,0,src.width,src.height);
   plane.hidden=$('undoPins').hidden=false;$('aempty').hidden=true;
   $('guidance').textContent='Ziehe die Punkte auf die vier Ecken eines Feldes. Beginne oben links und folge dem Uhrzeigersinn. Oben liegt die Dachkante, unten die Hauswand.';
   layout();reset();dlg.scrollTop=0
  }catch(e){if(job===serial){clean();status.textContent='Foto nicht lesbar. Wähle ein Bild ab 64 px und bis 36 Megapixel.'}}
  finally{URL.revokeObjectURL(url)}
 };
 $('mountPhoto').onclick=()=>{
  if(!source||!coeff||active||!tour?.art||ctxLost)return;
  const {j,count}=artFields.get(id);
  mountField(id,sample,{schema:'AarauReal/7',front:id,bay:j+1,bays:count,view:views[tour.n][1],input:dims,working:[src.width,src.height],output:[512,256],corners:points.map(p=>p.slice()),homography:coeff.slice(),yawRadians:P.yaw,pitchRadians:P.pitch,rights:'ungeprüft',verification:'zweite Aufnahme ausstehend'});
  $('artStatus').textContent='Lokales Foto';dlg.close()
 };
 $('saveNotes').onclick=()=>{
  const record=photoSlots.get(id);if(!record)return;
  const a=document.createElement('a');a.download='Aarau_Feld_'+id+'.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify(record.meta,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 };
 $('removePhoto').onclick=()=>{dropField(id);$('artStatus').textContent='Freie Gestaltung';dlg.close()};
 $('dismissAlign').onclick=()=>dlg.close();$('undoPins').onclick=reset;
 dlg.onclose=()=>{serial++;clean();clearInputs();$('editPhoto').focus()};
 new ResizeObserver(layout).observe($('astage'))
}

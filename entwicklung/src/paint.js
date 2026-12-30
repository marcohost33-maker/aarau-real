// Original ornamental patterns. Atlas row 3, column 2 stays reserved for paving.
const artFields=new Map(),photoSlots=new Map();
const drops=DROP_DATA;
const paintedFronts=FRONTS_JSON.map((row,i)=>{row[7]-=drops[i];return row});
const motifs=[0,1,3,4,5,6,7];
function paintedPanel(c,i){
 c.save();c.translate(0,512);c.rotate(-Math.PI/2);
 const [ink,field,flower]=[
 ['#173843','#487369','#bd4631'],['#502a28','#972f2e','#204854'],null,
 ['#213953','#416382','#a43924'],['#54291f','#b45b39','#324844'],
 ['#2d4542','#537d7b','#9a3232'],['#523530','#824541','#283843'],['#172e44','#305069','#b44627']][i];
 const light='#fff0c7',gold='#e8b65f';
 function shape(fill,stroke,l=2){if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}}
 function box(n,f,s,l){c.beginPath();c.rect(n,n,512-2*n,256-2*n);shape(f,s,l)}
 function disc(x,y,r,f,s,l){c.beginPath();c.arc(x,y,r,0,PI*2);shape(f,s,l)}
 function rosette(x,y,r,num){
  c.save();c.translate(x,y);c.scale(r/80,r/80);
  disc(0,0,80,ink,gold,4);disc(0,0,71,field,light,2);
  for(let j=0;j<num;j++){
   c.rotate(2*PI/num);
   c.beginPath();c.moveTo(0,-67);c.quadraticCurveTo(24,-44,0,-13);c.quadraticCurveTo(-24,-44,0,-67);shape(j%2?gold:light,ink);
   disc(0,-47,4,flower);disc(0,-75,2,light)
  }
  disc(0,0,23,flower,gold,3);disc(0,0,11,gold,ink);disc(-3,-3,4,light);c.restore()
 }
 box(0,ink);box(8,null,gold,5);box(15,field,light);box(29,ink,gold);box(36,i%2?light:field,ink);
 for(let x=23;x<500;x+=14)for(let y of [22,234])disc(x,y,3,light);
 for(let dx of [-1,1])for(let dy of [-1,1]){
  c.save();c.translate(256,128);c.scale(dx,dy);
  c.beginPath();c.moveTo(50,22);c.bezierCurveTo(116,10,145,105,196,72);c.bezierCurveTo(240,37,166,12,177,53);c.bezierCurveTo(181,66,201,57,193,48);
  shape(null,ink,9);shape(null,gold,4);
  for(let j=0;j<3;j++){
   c.save();c.translate(98+j*25,38+j*13);c.rotate(j%2?2.86:.3);
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-21,-12,-6,-28,8,-38);c.quadraticCurveTo(16,-14,0,0);shape(j===1?flower:ink,gold);c.restore()
  }
  disc(192,49,5,flower,gold);c.restore()
 }
 // Star, lozenge and leaf medallions use distinct silhouettes.
 if(i===3){
  c.save();c.translate(256,128);
  for(let j=0;j<8;j++){
   c.rotate(PI/4);c.beginPath();c.moveTo(-35,-28);c.lineTo(0,-89);c.lineTo(35,-28);c.lineTo(0,0);c.closePath();
   shape(j%2?ink:field,gold,3);
   c.beginPath();c.moveTo(-10,-44);c.lineTo(0,-77);c.lineTo(10,-44);c.closePath();shape(j%2?gold:light);
  }
  c.restore();rosette(256,128,44,8)
 }else if(i===1){
  c.save();c.translate(256,128);c.scale(1.25,1);c.rotate(PI/4);
  for(let [h,k] of [[62,ink],[57,gold],[51,flower]]){
   c.fillStyle=k;c.fillRect(-h,-h,2*h,2*h)
  }
  c.restore();rosette(256,128,46,10)
 }else if(i===7){
  disc(256,128,82,ink,gold,5);disc(256,128,68,field,light,2);
  for(let j=0;j<6;j++)rosette(256+49*cos(j*PI/3),128+49*sin(j*PI/3),22,6);
  rosette(256,128,30,12)
 }else rosette(256,128,86,i%2?10:14);
 for(let x of [95,417])rosette(x,128,31,8);
 for(let j=0;j<256;j+=17){
  c.fillStyle='#25141444';c.fillRect(0,j,512,1);c.fillStyle='#fffadd22';c.fillRect(0,j+1,512,1)
 }
 const g=c.createLinearGradient(0,0,0,256);
 g.addColorStop(0,'#180f13aa');g.addColorStop(.38,'#42202518');g.addColorStop(.87,'#fff6d005');g.addColorStop(1,'#33141966');
 c.fillStyle=g;c.fillRect(0,0,512,256);c.restore()
}

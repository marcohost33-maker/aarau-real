()=>{
const report={};
report.starts=spots.map(([name,x,z,h])=>[name,h||valid(x,z)]);
report.tables=decor;
report.axes=axes.map((a,j)=>{
 const span=j===0?[260,450]:[a[0][1],a.at(-1)[1]];
 return (j?[0,-.76,.76]:[0,-6.8,6.8]).map(f=>{
 let prev=null,delta=0,bad=[],count=0,rail=0;
 for(let z=span[0];z<span[1];z+=.04){
 let x=along(j,z)+f*edgeScale[j];let y=ground(x,z);count++;
 if(!valid(x,z))bad.push(z);
 if(prev!==null)delta=Math.max(delta,Math.abs(y-prev));prev=y;
 if(z>span[0]+11&&z<span[1]-11&&valid(along(j,z)+(j?1.2:8.85)*edgeScale[j],z))rail++
 }
 return [f,count,bad.length,bad.slice(0,1),delta,rail]
 })
});
let blocked=[];
for(let d=0;d<totalLength;d+=.06){
 let [x,z]=samplePath(d);
 if(!valid(x,z))blocked.push([x,z,blocked.length])
}
report.route=[totalLength,blocked.length,blocked.slice(0,1),blocked.slice(-1)];
begin(true);let t=0;
while(tour&&t<20000){tick(1/60);t++}
report.arrival=[t,P.x,P.z,P.y];report.labels=[$('stop').hidden,$('look').hidden];
return report
}

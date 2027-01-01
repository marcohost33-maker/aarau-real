// --- Mond, Finsternis und Berghorizont ---
// Mondort nach Meeus, Astronomical Algorithms, Kap. 47, grösste Glieder. Spalten: D, M, M′, F, Länge (1e-6 Grad), Abstand (m).
const MOND_L=[[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884]];
const MOND_B=[[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065]];
const brechung=wahr=>wahr>-1?max(0,1.02/Math.tan((wahr+10.3/(wahr+5.11))*GRAD)/60):0;
// Gesehen aus Aarau, nicht vom Erdmittelpunkt: Der Unterschied macht beim Mond bis zu ein Grad aus.
function mondstand(ms){
 const d=ms/864e5-10957.5,t=(d+69/86400)/36525,w=x=>(x-360*floor(x/360))*GRAD;
 const D=w(297.8501921+445267.1114034*t),M=w(357.5291092+35999.0502909*t),N=w(134.9633964+477198.8675055*t),F=w(93.272095+483202.0175233*t),E=1-.002516*t;
 const summe=(liste,k,f)=>liste.reduce((s,r)=>s+r[k]*E**abs(r[1])*f(r[0]*D+r[1]*M+r[2]*N+r[3]*F),0);
 const L=w(218.3164477+481267.88123421*t),nut=-.00478*sin(w(125.04-1934.136*t)),l=L+(summe(MOND_L,4,sin)+3958*sin(w(119.75+131.849*t))+1962*sin(L-F))*1e-6*GRAD+nut*GRAD,b=(summe(MOND_B,4,sin)-2235*sin(L))*1e-6*GRAD,r=385000.56+summe(MOND_L,5,cos)*1e-3,e=(23.4392911-.0130042*t)*GRAD;
 const th=(280.46061837+360.98564736629*d+AARAU[1])*GRAD,ph=AARAU[0]*GRAD,rho=6378.14;
 const x=r*cos(b)*cos(l)-rho*cos(ph)*cos(th),y=r*(cos(b)*sin(l)*cos(e)-sin(b)*sin(e))-rho*cos(ph)*sin(th),z=r*(cos(b)*sin(l)*sin(e)+sin(b)*cos(e))-rho*.99331*sin(ph);
 const weit=hypot(x,y,z),H=th-atan2(y,x),de=Math.asin(z/weit),wahr=Math.asin(sin(ph)*sin(de)+cos(ph)*cos(de)*cos(H))/GRAD;
 const az=180+atan2(sin(H),cos(H)*sin(ph)-Math.tan(de)*cos(ph))/GRAD;
 return {az:az%360,wahr,hoch:wahr+brechung(wahr),weit}
}
const trennung=(a,b)=>Math.acos(clamp(sin(a.wahr*GRAD)*sin(b.wahr*GRAD)+cos(a.wahr*GRAD)*cos(b.wahr*GRAD)*cos((a.az-b.az)*GRAD),-1,1))/GRAD;
// Helligkeit gegenüber Vollmond nach Allen. Der Halbmond gibt nur ein Elftel, nicht die Hälfte.
const mondHelle=abstand=>{const p=180-abstand;return Math.pow(10,-.4*(.026*p+4e-9*p**4))};
// Bedeckter Anteil der Sonnenscheibe.
function bedeckung(abstand,weit){
 const r=.2666,m=Math.asin(1737.4/weit)/GRAD;
 if(abstand>=r+m)return 0;
 if(abstand<=abs(r-m))return min(1,m*m/(r*r));
 const a=Math.acos(clamp((abstand**2+r*r-m*m)/(2*abstand*r),-1,1)),b=Math.acos(clamp((abstand**2+m*m-r*r)/(2*abstand*m),-1,1));
 return (r*r*(a-sin(a)*cos(a))+m*m*(b-sin(b)*cos(b)))/(PI*r*r)
}

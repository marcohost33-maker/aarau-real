uniform vec2 breeze;
uniform vec4 airPhase,windTravel;
uniform float windPower;
vec3 bendPlant(vec3 p,float fraction,float h,float seed,bool grass){
 // Fixed spatial frequencies, advected phases. Rotating wind rotates the
 // velocity and the bend, never a kilometre-long lever arm around (0,0).
 vec2 x=p.xz,dir=breeze,side=vec2(-dir.y,dir.x);
 float gust=.53+.24*sin(dot(x,vec2(.093,.043))-windTravel.x+
          .86*sin(dot(x,vec2(-.045,.123))-windTravel.y))
          +.15*sin(dot(x,vec2(.34,-.12))-windTravel.z)
          +.08*sin(seed*29.+airPhase.w);
 float bend=windPower*gust*(grass?.92:.043);
 float theta=bend*fraction;
 float advance=abs(theta)<.01?.5*theta:(1.-cos(theta))/theta;
 float up=abs(theta)<.01?1.-theta*theta/6.:sin(theta)/theta;
 float L=h*fraction;
 p.xz+=L*(dir*advance+side*(grass?.026:.0022)*windPower*fraction*
          sin(dot(x,vec2(-.22,.56))-windTravel.w+seed*21.));
 p.y+=L*(up-1.);
 return p;
}

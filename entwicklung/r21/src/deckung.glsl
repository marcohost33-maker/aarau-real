// Wie stark die erste Klasse deckt. Der Übergang ist so breit wie ein Bildpunkt, mindestens 5 cm. Gras franst aus.
float deckung(vec3 b,vec2 p,float d,float steil){
 if(b.z>=.9)return 1.;
 float e=min(.3,.03+.0006*d/max(.06,steil)),t=b.z;
 if(d<40.&&(b.x==5.||b.y==5.||b.x==0.||b.y==0.))t+=(b.x==5.||b.y==5.?.1:.04)*(noise(p*7.)+.6*noise(p*19.)-.8)*(1.-smoothstep(20.,40.,d))*(b.x==5.||b.x==0.?1.:-1.);
 return .5+.5*clamp((t-.5)/e,-1.,1.);
}

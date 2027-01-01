uniform vec2 herbst;
// Jeder Baum färbt sich zu seiner Zeit und in seiner Farbe. Ein Sechstel bleibt grün wie Nadelholz.
vec3 herbstLaub(vec3 c,float art,float laub){
 if(herbst.x<=0.||art>.84)return c;
 float weit=laub*smoothstep(art*.45,art*.45+.5,herbst.x);
 vec3 ton=art<.34?vec3(1.42,1.06,.30):art<.58?vec3(1.46,.80,.27):art<.68?vec3(1.20,.50,.26):vec3(1.05,.78,.42);
 return mix(c,dot(c,vec3(.3,.59,.11))*mix(ton,vec3(1.04,.93,.84),herbst.y),weit);
}
// Im Winter fallen die Blätter aus dem Kronenbild. Was bleibt, liest sich als Gezweig.
bool gefallen(vec2 p,float art,float laub){
 if(herbst.y<=0.||art>.84||laub<.5)return false;
 vec2 q=vec2((p.x-.5)/(.16+p.y),p.y)*vec2(46.,21.),i=floor(q),f=fract(q);
 float a=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);
 return abs(f.x-.5-.34*(a-.5)*sin(f.y*6.28))>mix(.5,.13+.13*a,herbst.y);
}

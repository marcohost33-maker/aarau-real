varying vec3 vc,wp;
uniform float isMirror,waterLevel;
/*DUNST*/
void main(){
 if(isMirror>.5&&wp.y<waterLevel)discard;
 vec3 v=wp-cameraPosition;float d=length(v);
 gl_FragColor=vec4(inLuft(vc,v/d,wp.y,d,1.-exp(-.00032*d-.00000013*d*d)),1.);
}

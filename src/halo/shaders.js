// The sky, rim, halo and rays are one full-screen fragment shader; the figure is a point cloud.
export const SKY_VERTEX ='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

export const SKY_FRAGMENT =`precision highp float;
uniform vec2 res,c,ptr;uniform float R,t,ang,hold,rot,wash;uniform vec3 A,B;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){
 vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),p=(px-c)/R;float r=length(p),a=atan(p.y,p.x);
 vec2 q=p*.75+ptr*.05;
 float cloud=fb(q*1.3+vec2(t*.02,-t*.013)),c2=fb(q*2.4-cloud*1.6+3.);
 vec3 col=mix(vec3(.012,.055,.078),vec3(.03,.25,.31),smoothstep(.3,.85,cloud));
 col+=vec3(.05,.42,.40)*pow(c2,3.)*.75;
 // phones: each stop tints its own sky
 col+=mix(A,B,smoothstep(.25,.7,c2))*cloud*cloud*wash;
 vec2 sg=p*16.+ptr*.3,si=floor(sg);float s=h(si);
 col+=step(.93,s)*smoothstep(.09,.0,length(fract(sg)-.5-.3*(vec2(h(si+3.),h(si+9.))-.5)))*(.5+.5*sin(t*1.3+s*80.))*.9;
 // city-light bokeh drifting past the window
 for(int k=0;k<2;k++){float z=1.5+float(k)*1.1;vec2 b=p*z+vec2(t*.03,0.)*z+ptr*(.12+.1*float(k)),bi=floor(b);float e=h(bi+float(k)*17.);
  vec2 o=.5+.42*(vec2(h(bi+1.7),h(bi+5.3))-.5);float d=length(fract(b)-o),rad=.09+.15*h(bi+8.);
  float m=smoothstep(rad,rad-.06,d)*(.55+.45*smoothstep(rad*.4,rad,d))*step(.66,e)*smoothstep(.7,2.3,r);
  col+=mix(vec3(1.,.55,.16),vec3(.9,.23,.1),h(bi+2.))*m*.34;}
 float w=pow(max(.0001,.5+.5*cos(a-ang)),2.5);w=mix(.1+w,1.25,hold*.75);
 // window glass is darker inside so the figure reads
 col*=mix(1.,.42,smoothstep(1.02,.9,r));
 // rim: drilled metal that turns with the dial
 float band=smoothstep(1.065,1.075,r)*smoothstep(1.2,1.19,r);
 col=mix(col,vec3(.018,.05,.062)+vec3(.12,.16,.16)*pow(max(0.,1.-abs(r-1.08)*40.),2.)*w,band*.88);
 float cells=84.,aa=(a-rot)/6.2831853*cells;vec2 hc=vec2((fract(aa)-.5)*6.2831853*r/cells,r-1.133);
 float hole=smoothstep(.021,.015,length(hc));
 col=mix(col,mix(vec3(.004,.02,.026),mix(A,B,.3),w*.75),hole*band);
 // halo: each colour of light bends to its own radius
 float disp=.012+.03*w+.05*hold;vec3 rr=vec3(r-1.-disp,r-1.,r-1.+disp);
 vec3 glow=exp(-abs(rr)*vec3(20.))*.55+.0045/(abs(rr)+.0045);
 col+=glow*w*(1.+.8*hold);
 vec2 dir=vec2(cos(a),sin(a));float ray=pow(n(dir*7.+t*.12)*.6+n(dir*23.-t*.17)*.5,3.);
 float fall=r>1.?exp(-(r-1.)*(2.1-hold)):exp((r-1.)*7.);
 vec3 spec=.5+.5*cos(6.2831853*((r-1.)*.85+vec3(0.,.30,.62)));
 col+=spec*ray*fall*w*(1.5+hold*1.5);
 col+=mix(A,B,.5)*exp(-length(p-vec2(cos(ang),sin(ang)))*3.4)*.6;
 col=1.-exp(-col*1.35);col+=(h(gl_FragCoord.xy+fract(t))-.5)*.025;
 gl_FragColor=vec4(col,1.);}`;

export const LIGHT_VERTEX =`attribute vec3 x;uniform vec2 res,c,ptr;uniform float R,ds,ang;uniform vec3 A,B;varying vec3 k;
void main(){vec2 p=x.xy+ptr*(x.z-.5)*.05;vec2 px=(c+p*R)/res*2.-1.;gl_Position=vec4(px.x,-px.y,0.,1.);
gl_PointSize=ds*(1.3+x.z*x.z*1.7);float l=.5+.5*dot(p,vec2(cos(ang),sin(ang)));
k=(mix(A,B,clamp(.5+p.y*.55-p.x*.35,0.,1.))*(.75+.5*l))*(.42+.48*x.z);}`;

export const LIGHT_FRAGMENT ='precision mediump float;varying vec3 k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(k*smoothstep(.5,.1,d),1.);}';

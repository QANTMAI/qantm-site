// Home page opening: an AI workflow drawn as cell signaling.
// Signals reach a cell, dock on its receptors, and set off a relay inside that spreads as it goes. The nucleus answers,
// and the answer travels to the next cells. Orange signals don't fit a receptor and are turned away at the membrane.
// Drawn on the graphics card. The pointer does nothing to it.
const HEAD=`#version 300 es
precision highp float;uniform float T;uniform vec4 V;uniform vec2 R;uniform vec4 K;uniform vec3 Q;out vec4 C;
const float TAU=6.2831853;const vec3 NU=vec3(.16,-.04,-.05);
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
vec4 proj(vec3 p){float z=4.4-p.z;return vec4(V.x*z+p.x*V.z*5.2/R.x,V.y*z+p.y*V.z*5.2/R.y,0.,z);}
mat3 turn(){return ry(T*.045)*rx(.3+.1*sin(T*.07));}
float skin(vec3 d){return 1.+.028*sin(d.x*4.+T*.5)+.024*sin(d.y*5.-T*.43+1.)+.018*sin(d.z*7.+T*.6+2.)+.012*sin(d.x*11.-d.y*9.+T*.8);}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
// where each receptor is in its cycle: x = 0 to 1 through it, y = 1 if this signal is the wrong one
vec2 beat(vec4 r){float q=T*(.085+.05*r.y)+r.x*9.,n=floor(q);return vec2(q-n,step(.78,hash(n+r.z*91.)));}
float sq(float x){return x*x;}
`;
const LF=`#version 300 es
precision highp float;in vec4 C;out vec4 o;void main(){float a=C.a*(.88+.12*sin(gl_FragCoord.y*1.9));o=vec4(C.rgb*a,a);}`;
const PF=`#version 300 es
precision highp float;in vec4 C;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.,a=C.a*(exp(-r*r*5.)*.55+smoothstep(.36,.1,r)*.7)*smoothstep(1.,.7,r);o=vec4(C.rgb*a,a);}`;
// membrane: 2 layers of heads with tails between them. K = center and size, Q = density, brightness, turn on or off
const SKIN=`layout(location=0)in vec4 a;uniform float D;
void main(){vec3 d=a.xyz;if(Q.z>.5)d=turn()*d;else d=ry(T*.06+K.x)*d;vec3 p=K.xyz+K.w*d*skin(a.xyz)*(1.-.062*a.w);
  vec3 v=normalize(vec3(0.,0.,4.4)-p);float f=dot(d,v),rim=pow(1.-abs(f),2.2),al=(rim*1.05+.055)*(f<0.?.55:1.)*Q.y;gl_Position=proj(p);
  gl_PointSize=D*Q.x*(1.5+1.9*rim)*V.z/520.*(4.4/(4.4-p.z));C=vec4(mix(vec3(.2,.45,1.),vec3(.66,.86,1.),rim*(1.-.5*a.w)),al);}`;
// receptors: a stalk through the membrane with an open fork
const REC=`layout(location=0)in vec3 a;layout(location=1)in vec3 g;layout(location=2)in vec4 r;
void main(){vec2 b=beat(r);mat3 M=turn();vec3 d=M*g,s=normalize(cross(d,vec3(.3,.9,.2))),o=cross(d,s);float hit=exp(-sq((b.x-.33)*(b.x<.33?40.:9.)));
  vec3 p=d*skin(g)*a.x+(s*cos(a.z+r.w*6.)+o*sin(a.z+r.w*6.))*a.y*(1.-.45*hit*(1.-b.y));gl_Position=proj(p);
  vec3 v=normalize(vec3(0.,0.,4.4)-p);float al=(.34+1.1*hit)*(dot(d,v)<-.2?.35:1.);C=vec4(mix(vec3(.5,.76,1.),b.y>.5?vec3(1.,.45,.2):vec3(1.),hit),al);}`;
// signals coming in: they dock, or they're turned away
const SIG=`layout(location=0)in vec3 a;layout(location=1)in vec3 g;layout(location=2)in vec4 r;uniform float D;
void main(){vec2 b=beat(r);float x=b.x-a.x*.034;vec3 d=turn()*g,s=normalize(cross(d,vec3(.3,.9,.2))),o=cross(d,s);float far=1.-clamp(x/.33,0.,1.),out1=b.y*smoothstep(.33,.75,x);
  vec3 p=d*(skin(g)*1.09+far*far*1.35+out1*1.1)+(s*sin(far*5.+r.w*9.+a.y)+o*cos(far*4.+r.x*9.+a.y*2.))*(.42*far+.75*out1)+s*(a.z*.05*(far+out1));gl_Position=proj(p);
  float al=smoothstep(0.,.07,x)*(b.y>.5?smoothstep(.75,.45,x):smoothstep(.42,.34,x))*(1.-.09*a.x);gl_PointSize=D*(b.y>.5?17.:17.)*(1.-.085*a.x)*V.z/520.*(4.4/(4.4-p.z));C=vec4(b.y>.5?vec3(1.,.5,.22):vec3(.72,.9,1.),al);}`;
// the relay: 1 receptor sets off several branches, all the way to the nucleus
const RELAY=`
vec3 relay(float u,vec3 g,vec4 r,vec4 e){vec3 p0=turn()*g*skin(g)*.93,q=e.xyz*2.-1.,p1=NU+normalize(q+.001)*.33;float w=smoothstep(.06,.5,u);
  vec3 p=mix(p0,p1,u)+q.yzx*w*sin(u*3.1416)*.34;p+=.03*sin(u*3.1416)*vec3(sin(u*17.+e.w*20.+T*.6),cos(u*15.+e.x*20.-T*.5),sin(u*13.+e.y*20.));return p;}
float run(float u,vec2 b,vec4 e){float h=(b.x-.34)/(.26+.07*e.w);float x=h-u;return (1.-b.y)*(x>0.?exp(-x*5.):exp(-x*x*900.))*smoothstep(1.9,1.1,h)*step(0.,h+.05);}
`;
const RL=RELAY+`layout(location=0)in float a;layout(location=1)in vec3 g;layout(location=2)in vec4 r;layout(location=3)in vec4 e;
void main(){vec2 b=beat(r);vec3 p=relay(a,g,r,e);gl_Position=proj(p);float k=run(a,b,e);C=vec4(mix(vec3(.26,.52,1.),vec3(.86,.95,1.),min(1.,k*1.2)),.075+.95*k);}`;
const RP=RELAY+`layout(location=0)in float a;layout(location=1)in vec3 g;layout(location=2)in vec4 r;layout(location=3)in vec4 e;uniform float D;
void main(){vec2 b=beat(r);float u=clamp(a+.08*(e.z-.5),.05,.97);vec3 p=relay(u,g,r,e);gl_Position=proj(p);float k=run(u,b,e);gl_PointSize=D*(4.5+9.*k)*V.z/520.*(4.4/(4.4-p.z));C=vec4(mix(vec3(.4,.66,1.),vec3(.93,.98,1.),k),.3+.7*k);}`;
// the nucleus: coiled threads
const CORE=`layout(location=0)in float a;layout(location=1)in vec4 r;
void main(){float t=a*TAU,q=r.x*TAU;vec3 p=vec3(cos(t*2.+q)*cos(t*3.+r.y*9.),sin(t*3.+q*2.)*.95,sin(t*2.+q)*cos(t*5.+r.z*9.));p=normalize(p+.35*(r.yzw-.5))*(.29*(.45+.55*sqrt(r.w)))*(1.+.06*sin(t*9.+T+q));
  p=NU+ry(T*.11)*p;gl_Position=proj(p);float f=fract(a*2.-T*.16-r.x*5.);C=vec4(mix(vec3(.32,.56,1.),vec3(.95,.98,1.),pow(f,9.)),.13+.6*pow(f,9.));}`;
// the answer: out of the nucleus, through the membrane, on to the next cell. K = that cell
const ANS=`
vec3 ans(float u,vec4 r){vec3 P=K.xyz,e=normalize(P-NU)*vec3(1.,1.35,1.);vec3 a=NU,b=NU+e*1.25+vec3(.25,-.38,.35)*Q.x,c=P-normalize(P-NU)*1.2+vec3(0.,-.02,.3)*Q.x,d=P;float v=1.-u;vec3 p=v*v*v*a+3.*v*v*u*b+3.*v*u*u*c+u*u*u*d;
  float w=sin(u*3.1416);vec3 o=(r.yzw-.5);return p+o*w*.26+.02*w*vec3(sin(u*9.+r.x*30.+T*.7),cos(u*8.+r.y*30.-T*.6),0.);}
`;
const AL=ANS+`layout(location=0)in float a;layout(location=1)in vec4 r;
void main(){float u=a*(1.-K.w*.22);vec3 p=ans(u,r);gl_Position=proj(p);float f=fract(u*1.3-T*(.1+.05*r.w)-r.x*7.);C=vec4(mix(vec3(.28,.58,1.),vec3(.92,.98,1.),pow(f,12.)),(.11+.75*pow(f,12.)+.14*pow(f,3.))*Q.y*smoothstep(.0,.12,a)*smoothstep(1.,.9,a));}`;
const AP=ANS+`layout(location=0)in float a;layout(location=1)in vec4 r;uniform float D;
void main(){float u=fract(T*(.1+.05*r.w)/1.3+r.x*7./1.3+a);vec3 p=ans(u*(1.-K.w*.22),r);gl_Position=proj(p);gl_PointSize=D*(5.+7.*r.z)*V.z/520.*(4.4/(4.4-p.z));C=vec4(.8,.93,1.,.8*Q.y*smoothstep(.02,.15,u)*smoothstep(1.,.93,u));}`;
const GV=HEAD.replace('out vec4 C;','out vec2 q;')+`layout(location=0)in vec2 a;void main(){q=a;vec4 p=proj(K.xyz);gl_Position=vec4(p.xy/p.w+a*K.w*V.z*1.18/R*2.*(4.4/(4.4-K.z)),0.,1.);}`;
const GF=`#version 300 es
precision highp float;uniform vec3 Q;in vec2 q;out vec4 o;void main(){float r=length(q)*2.,a=.15*exp(-pow((r-.98)*7.,2.))+.2*smoothstep(1.02,.1,r)+.26*exp(-pow(length(q*2.-vec2(.14,-.04))/.36,2.)*1.4);a*=smoothstep(2.,1.3,r)*Q.y;o=vec4(vec3(.13,.4,.95)*a,a);}`;
export function startFlow(cv){
  const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});if(!gl){cv.hidden=true;return}
  const mk=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v.startsWith('#')?v:HEAD+v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);gl.attachShader(p,x)}gl.linkProgram(p);const u={p};for(const n of'TVRKQD')u[n]=gl.getUniformLocation(p,n);return u};
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=innerWidth<820;
  let s=29;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const buf=a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return b};
  // parts: [buffer, stride, [place, size, offset]..., per copy?]
  const vao=(...B)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[b,st,at,each]of B){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const[l,n,o]of at){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st*4,o*4);gl.vertexAttribDivisor(l,each?1:0)}}return v};
  const ball=(n,f)=>{const o=[];for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.399963;f(o,Math.cos(a)*r,y,Math.sin(a)*r)}return o};
  const nS=small?5200:12000,nN=small?900:1700,nR=small?44:72,nB=small?6:8,nC=small?46:80,nA=small?40:70;
  const heads=n=>vao([buf(ball(n,(o,x,y,z)=>o.push(x,y,z,0,x,y,z,1))),4,[[0,4,0]]]),skin=heads(nS),mid=heads(nN),tails=skin;
  const sites=ball(nR,(o,x,y,z)=>o.push(x,y,z,rnd(),rnd(),rnd(),rnd())),sb=buf(sites),site=[sb,7,[[1,3,0],[2,4,3]],1];
  const fork=[];for(let i=0;i<5;i++){const w=(i-2)*.0034;fork.push(.92,w,0,1.045,w,0,1.045,w,0,1.095,.032+w,0,1.045,w,0,1.095,-.032+w,0)}
  const rec=vao([buf(fork),3,[[0,3,0]]],site),dots=[];for(let i=0;i<7;i++)dots.push(i,i*.35,i?rnd()*2-1:0);const sig=vao([buf(dots),3,[[0,3,0]]],site);
  const br=[];for(let i=0;i<nR;i++)for(let j=0;j<nB;j++)br.push(...sites.slice(i*7,i*7+7),rnd(),rnd(),rnd(),rnd());const bb=[buf(br),11,[[1,3,0],[2,4,3],[3,4,7]],1];
  const lin=n=>buf([...Array(n+1)].map((_,i)=>i/n)),S=small?36:56,relay=vao([lin(S),1,[[0,1,0]]],bb),nodes=vao([buf([.18,.36,.54,.72,.92]),1,[[0,1,0]]],bb);
  const four=n=>[buf([...Array(n*4)].map(rnd)),4,[[1,4,0]],1],core=vao([lin(220),1,[[0,1,0]]],four(nC)),aB=four(nA),aL=vao([lin(110),1,[[0,1,0]]],aB),aP=vao([buf([0,.5]),1,[[0,1,0]]],aB);
  const quad=vao([buf([-1,-1,1,-1,-1,1,1,1]),2,[[0,2,0]]]);
  const pS=mk(SKIN,PF),pT=mk(SKIN,LF),pR=mk(REC,LF),pG=mk(SIG,PF),pL=mk(RL,LF),pN=mk(RP,PF),pC=mk(CORE,LF),pA=mk(AL,LF),pV=mk(AP,PF),pH=mk(GV,GF);
  let w,h,d,on=true,last=0,clock=40,X,Y,Z;
  const size=()=>{d=Math.min(2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*d;cv.height=h*d};
  // Where it sits: a close-up that runs off the right edge, with the answer passing under the buttons. Upright screens: above the words.
  const tall=matchMedia('(max-width:51.25em),(max-aspect-ratio:21/20)'),words=cv.parentElement.firstElementChild;let B,A;
  const place=()=>{size();if(tall.matches){Z=Math.min(w*1.02,h*.86);X=w-.16*Z;Y=h*.45;return}
    const a=cv.getBoundingClientRect(),b=words.getBoundingClientRect(),H=Math.min(h,innerHeight);A=b.top-a.top;B=b.bottom-a.top;Z=Math.min(H*1.12,(w-(b.right-a.left))/.74);X=w-.12*Z;Y=Math.max(H*.52,B-.24*Z)};
  const paint=()=>{const at=(px,py,z)=>{const q=(4.4-z)/2.6/Z;return[(px-X)*q,(Y-py)*q,z]},low=tall.matches,near=low?[...at(w*.13,Y+Z*.43,.35),.12]:[...at(w*.3,Math.max(B+.12*Z,Y+Z*.4),.35),.12],far=[...at(w*.4,Math.min(Y-Z*.39,A-.11*Z),-1.4),.13],back=low?[...at(w*.1,Y,-1.4),.12]:[...at(w*.06,Y+Z*.5,-1.6),.3];
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    const go=(q,v,K,Q)=>{gl.useProgram(q.p);gl.uniform1f(q.T,clock);gl.uniform4f(q.V,X/w*2-1,1-Y/h*2,Z,0);gl.uniform2f(q.R,w,h);gl.uniform4f(q.K,...K);gl.uniform3f(q.Q,...Q);q.D&&gl.uniform1f(q.D,d);gl.bindVertexArray(v)},M=[0,0,0,1],O=[1,1,1];
    for(const[c,b]of low?[[back,.5],[near,1]]:[[far,.4],[back,.5],[near,1]]){go(pH,quad,c,[1,b,0]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);go(pS,mid,c,[.95,b*.8,0]);gl.drawArrays(gl.POINTS,0,nN*2);go(pT,mid,c,[1,b*.35,0]);gl.drawArrays(gl.LINES,0,nN*2);
      go(pA,aL,c,[c==near?1:0,b*(c==near?1:.6),0]);gl.drawArraysInstanced(gl.LINE_STRIP,0,111,c==near?nA:nA>>2);go(pV,aP,c,[c==near?1:0,b,0]);gl.drawArraysInstanced(gl.POINTS,0,2,c==near?nA:nA>>2)}
    go(pH,quad,M,O);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);go(pC,core,M,O);gl.drawArraysInstanced(gl.LINE_STRIP,0,221,nC);go(pS,mid,[.16,-.04,-.05,.37],[.9,.75,0]);gl.drawArrays(gl.POINTS,0,nN*2);
    go(pL,relay,M,O);gl.drawArraysInstanced(gl.LINE_STRIP,0,S+1,nR*nB);go(pN,nodes,M,O);gl.drawArraysInstanced(gl.POINTS,0,5,nR*nB);
    go(pT,tails,M,[1,.42,1]);gl.drawArrays(gl.LINES,0,nS*2);go(pS,skin,M,[1.15,.8,1]);gl.drawArrays(gl.POINTS,0,nS*2);
    go(pR,rec,M,O);gl.drawArraysInstanced(gl.LINES,0,30,nR);go(pG,sig,M,O);gl.drawArraysInstanced(gl.POINTS,0,7,nR)};
  place();paint();addEventListener('resize',()=>{place();paint()});document.fonts?.ready.then(()=>{place();paint()});window.__flow=t=>{clock=t;paint()};
  new IntersectionObserver(x=>on=x[0].isIntersecting).observe(cv);
  const loop=t=>{const dt=Math.min(.04,(t-last)/1000);last=t;if(on){clock+=dt;paint()}requestAnimationFrame(loop)};if(!still&&!window.__manual)requestAnimationFrame(loop);
}

// One set of points drawn as five graphics, one for each story section. Each graphic moves and fades with its section:
// portrait, DNA, farmland, a company-wide data lattice, and the Earth with orbits.
import {LAND,FACE} from './data.js';
// Every graphic is the same hologram: thin wireframe, points of light, scan lines, one slow scan pass, and a projector below.
const COMMON=`#version 300 es
precision highp float;precision highp int;
uniform int N; uniform float Y,T,H,A,F,Z; uniform vec2 M; uniform vec3 O; uniform vec4 Q; uniform float B,J;
out vec4 C;
const vec3 deep=vec3(.05,.24,.68),mid=vec3(.16,.54,1.),ice=vec3(.8,.93,1.);
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hill(vec2 q){return .17*sin(q.x*1.5+.6)*cos(q.y*1.2)+.1*sin(q.y*2.1+q.x*.8);}
// the rigid pose of each graphic
vec3 pose(vec3 p){
  if(N==1){p.xz=R(T*.32+M.x*.5)*p.xz;p.xy=R(-.1)*p.xy;p*=A<1.05?.8:.88;}
  else if(N==2){p.xz=R(.62+T*.07+M.x*.3)*p.xz;p.yz=R(.44)*p.yz;p*=.88;}
  else if(N==3){p.xz=R(.62+T*.09+M.x*.4)*p.xz;p.yz=R(.3)*p.yz;p*=.74;}
  else if(N==4){p.xz=R(-T*.16+M.x*.5)*p.xz;p.xy=R(-.36)*p.xy;p.yz=R(.16)*p.yz;}
  return p;}
vec3 orbit(float a,float q,float n){vec3 p=vec3(cos(a)*q,0.,sin(a)*q);p.xy=R(.42-.6*n)*p.xy;p.yz=R(.26+.16*n)*p.yz;return p;}
// brighter where the scan passes, and a very small shimmer
float scan(float y){float s=y-(3.2-mod(T*.62,7.4));return (1.+1.5*exp(-s*s*70.)+.35*exp(-max(0.,s)*2.4)*step(0.,s))*(.97+.03*sin(T*19.)*sin(T*7.3));}
// surfaces facing away or edge-on: the front reads first, the back shows through, the rim glows
float shell(vec3 p){vec3 v=normalize(vec3(0.,-O.y,Z-O.z)-p);float f=dot(normalize(p),v);return (f>0.?.62:.2)+.75*pow(1.-abs(f),3.);}
void put(vec3 p,vec3 c,float al){
  p.yz+=O.yz;float z=Z-p.z;vec4 q=vec4(p.x*F/A,p.y*F,0.,z);q.x+=O.x*F/A/(Z-O.z)*z;q.y+=J*F/(Z-O.z)*z; // shifted like a lens, so the globe stays round and the rings stay level
  // dim behind the text, and soften the section's top and bottom edges
  vec2 g=q.xy/q.w;float quiet=(A>1.05?mix(.07,1.,smoothstep(-.2,.12,g.x)):mix(.05,1.,smoothstep(-.3,.0,g.y)))*smoothstep(1.,.86,abs(g.y));
  q.y+=Y*q.w;gl_Position=q;C=vec4(c,al*Q.w*quiet);}
`;
const VS=COMMON+`
in vec4 p0,p1,p2,p3,p4,r;
void main(){
  vec3 p,c;float s;
  if(N==0){p=p0.xyz;float l=p0.w;
    if(l<0.){p+=.12*vec3(sin(T*.3+r.x*40.),cos(T*.25+r.y*40.),0.);s=.007+.009*r.z;c=mid*(.12+.25*r.w);}
    else{p.z=0.;s=.0178*(.34+.5*sqrt(l));c=mix(mix(deep,mid*.9,smoothstep(.02,.34,l)),ice,smoothstep(.3,1.,l))*min(1.,.02+2.4*l)*(.5+.5*l*l)*mix(1.6,1.05,smoothstep(.0,.3,l));c*=mix(1.,scan(p.y),.55);}
  }else if(N==1){p=pose(p1.xyz);s=.007+.009*r.x;c=mix(mid,ice,p1.w*.8)*(.16+.55*smoothstep(-1.1,1.1,p.z))*scan(p.y);
  }else if(N==2){vec3 b=p2.xyz;float h=p2.w,w=sin(b.x*1.3+T*.9)+sin(b.z*1.6-T*.6);b.y+=hill(b.xz);b.x+=h*h*.05*w;p=pose(b);
    s=r.y<.5?0.:.006+.011*h;c=mix(mid*.8,ice,h*h*(.6+.2*w))*(.25+.6*smoothstep(-2.6,2.2,p.z))*scan(p.y);
  }else if(N==3){float u=fract(p3.x*.12-T*.16+.5+.04*p3.y),g=exp(-pow((u-.5)*9.,2.));p=pose(p3.xyz);
    s=(p3.w>.5?.02:.008)*(1.+g*.7);c=mix(p3.w>.5?mid:deep*1.3,ice,g*.9)*(.4+.7*g)*(.55+.45*smoothstep(-1.6,1.6,p.z))*scan(p.y);
  }else{float k=p4.w;
    if(k>1.5){float n=floor(k)-2.,a=p4.x+T*(.5-.11*n),h=pow(fract(a/6.28318-T*.02*(n+1.)),26.);p=orbit(a,p4.y,n);s=.008+.034*h;c=mix(mid,ice,h)*h*(p.z>0.?1.:.4);}
    else{p=pose(p4.xyz);float tw=pow(.5+.5*sin(T*.9+r.w*60.),24.);s=k<0.?0.:.0135+.006*tw;c=mix(mid,ice,.12+.7*tw)*(.62+1.2*tw)*shell(p)*scan(p.y)*step(0.,k);}
  }
  put(p,c,1.);
  vec2 e=(gl_Position.xy/gl_Position.w-Q.xy)*vec2(A,1.);float w=N==0?0.:Q.z*exp(-dot(e,e)*14.); // the pointer only lights points up, never the portrait
  float px=s*F/gl_Position.w*H*.5*(1.+w*.2),lo=min(1.,px/1.15);gl_PointSize=max(px,1.15)*1.5;C.rgb*=1.+w*.5;C.a*=lo*lo;
}`;
const FS=`#version 300 es
precision highp float;in vec4 C;out vec4 o;uniform float D,G;
void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.45,d)*C.a*(.78+.22*sin((gl_FragCoord.y-G)*D));o=vec4(C.rgb*a,a);}`;
// Wireframe, coastlines, air currents, projector rings, and the light above them
const LV=COMMON+`
in vec4 a,b;out vec3 W;
void main(){
  int k=int(a.w+.5);vec3 p=a.xyz,c=mid;float al=b.x;W=vec3(0.);
  if(k==0){if(N==2)p.y+=hill(p.xz);float u=fract(p.x*.12-T*.16+.5+.04*p.y),g=N==3?exp(-pow((u-.5)*9.,2.)):0.;p=pose(p);
    al*=N==4?shell(p):(.45+.55*smoothstep(-2.,2.,p.z))*(1.+g*2.);c=mix(mid,ice,g*.8);c*=scan(p.y);}
  else if(k==1){p=pose(p);al*=shell(p);c=mix(mid,ice,.6)*scan(p.y);}
  else if(k==2){p=orbit(a.x,a.y,a.z);al*=p.z>0.?1.:.45;c=mix(mid,ice,.2);}
  else if(k==3){ // air currents carried around the globe: trades, westerlies, and long waves
    float t0=T*.09+b.w,life=fract(t0),cy=floor(t0),la=a.x+.37*sin(cy*2.4+b.w*50.),lo=a.y+cy*1.7,t=(life-b.y*.085)*4.2;
    float u=-.62*cos(la*3.)*smoothstep(1.5,.9,abs(la));lo+=u*t;la+=.11*sin(lo*4.+T*.05)*cos(la);
    p=pose(vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo))*1.63);al*=shell(p)*smoothstep(0.,.12,life)*smoothstep(1.,.75,life)*pow(1.-b.y,1.4);c=mix(mid,ice,.75*(1.-b.y));}
  else if(k==4){float q=a.x+T*b.y;p=vec3(cos(q)*a.y,B+a.z,sin(q)*a.y);al*=.55+.45*sin(q)*1.;c=mix(mid,ice,b.z);}
  else if(k==5){p=vec3(cos(a.x)*a.y,B+a.z,sin(a.x)*a.y);c=mid;}
  else if(k==6){vec3 d=vec3(0.,O.y,O.z-Z);float L=length(d);d/=L;vec3 x=normalize(cross(d,vec3(0.,1.,0.))),y=cross(x,d);p=(x*a.x+y*a.y)*1.62*L/sqrt(L*L-2.6244);W=vec3(a.xy,1.);c=mid;}
  put(p,c,al);
}`;
const LF=`#version 300 es
precision highp float;in vec4 C;in vec3 W;out vec4 o;uniform float D,G;
void main(){float a=C.a*(.78+.22*sin((gl_FragCoord.y-G)*D));vec3 c=C.rgb;
  if(W.z>.5){float r=length(W.xy),e=r<1.?pow(r,9.)*.55+.07:.55*exp(-(r-1.)*11.);a*=e*smoothstep(1.5,1.2,r)*(.75+.4*W.y);c=mix(c,vec3(.6,.82,1.),smoothstep(.12,0.,abs(r-1.))*.6);}
  o=vec4(c*a,a);}`;
const rnd=(s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(7);

async function shapes(small){
  const im=new Image();im.src=FACE;await im.decode();
  const W=im.width,HH=im.height,cv=document.createElement('canvas');cv.width=W;cv.height=HH;
  const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);const px=cx.getImageData(0,0,W,HH).data;
  const face=[],k=3.9/HH;
  for(let y=0;y<HH;y++)for(let x=0;x<W;x++){const l=px[(y*W+x)*4]/255;if(l<.035)continue;
    const u=(x-W/2)*k,v=(HH/2-y)*k,hx=(x-W*.46)/(W*.2),hy=(y-HH*.31)/(HH*.27),h=.62*Math.exp(-(hx*hx+hy*hy)*.75);
    face.push(u+(y&1?k/2:0),v,h+l*.03-.25,l)}
  const nf=face.length/4,N=nf+(small?1500:5200),P=[0,1,2,3,4].map(()=>new Float32Array(N*4)),R=new Float32Array(N*4);
  for(let i=0;i<N*4;i++)R[i]=rnd();
  const land=atob(LAND),isLand=(lo,la)=>{const x=Math.min(359,(lo+180)|0),y=Math.min(179,(90-la)|0),i=y*360+x;return land.charCodeAt(i>>3)>>(i&7)&1};
  // shuffle so every shape draws from the whole portrait
  const ord=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=rnd()*(i+1)|0;[ord[i],ord[j]]=[ord[j],ord[i]]}
  // land as an even grid of data points
  const grid=[],gs=1.45;let lk=0;for(let la=-84;la<84;la+=gs){const n=Math.round(360*Math.cos(la/57.2958)/gs);for(let j=0;j<n;j++){const lo=-180+360*(j+(Math.round(la/gs)&1?.5:0))/n;if(isLand(lo,la)){const a=la/57.2958,b=lo/57.2958;grid.push([Math.cos(a)*Math.sin(b)*1.62,Math.sin(a)*1.62,Math.cos(a)*Math.cos(b)*1.62])}}}
  const cols=small?46:66,gold=Math.PI*(3-Math.sqrt(5));
  for(let j=0;j<N;j++){const i=ord[j],o=j*4,q=i/N,a=rnd(),b=rnd(),c=rnd();
    if(j<nf)P[0].set(face.slice(j*4,j*4+4),o);else{let x=(a-.5)*11,y=(b-.5)*6;while(Math.abs(x)<1.75&&y<2.1){x=(rnd()-.5)*11;y=(rnd()-.5)*6}P[0].set([x,y,(c-.5)*3-1,-1],o)} // dust stays clear of the portrait
    // DNA: two strands and their rungs
    {const y=(q-.5)*4,t=y*1.75,g=i%10;let x,z,w;
      if(g<7){const s=g%2?Math.PI*.8:0,e=.055*Math.sqrt(a),th=b*6.283;x=Math.cos(t+s)*.98+Math.cos(th)*e;z=Math.sin(t+s)*.98+Math.sin(th)*e;w=g%2?.95:.35;P[1].set([x,y,z,w],o)}
      else{const yy=Math.round(y/.16)*.16,tt=yy*1.75,m=a,x0=Math.cos(tt)*.98,z0=Math.sin(tt)*.98,x1=Math.cos(tt+Math.PI*.8)*.98,z1=Math.sin(tt+Math.PI*.8)*.98;P[1].set([x0+(x1-x0)*m,yy+(b-.5)*.03,z0+(z1-z0)*m,m<.5?.1:.75],o)}}
    // Farmland: rows of crops
    {const row=Math.floor(a*26),h=b*b;P[2].set([(row-12.5)*.15+(rnd()-.5)*.045*(1-h*.6),h*.2,(q*N*.61803%1-.5)*3.8,h],o)}
    // Lattice: stacked planes of nodes, joined up
    {const L=[-2.1,-1.05,0,1.05,2.1],n=7,st=.52,l=i%5,node=i%4==0,gy=Math.floor(a*n),gz=Math.floor(b*n);
      let x=L[l],y=(gy-(n-1)/2)*st,z=(gz-(n-1)/2)*st,w=node?1:0;
      if(!node){const e=c;if(l<4&&i%3){const y2=(Math.min(n-1,Math.max(0,gy+Math.floor(rnd()*3)-1))-(n-1)/2)*st,z2=(Math.min(n-1,Math.max(0,gz+Math.floor(rnd()*3)-1))-(n-1)/2)*st;x+=1.05*e;y+=(y2-y)*e;z+=(z2-z)*e}else if(i&1)y=(e-.5)*st*(n-1);else z=(e-.5)*st*(n-1)}
      else{y+=(c-.5)*.05;z+=(rnd()-.5)*.05;x+=(rnd()-.5)*.05;w=i%8==0?1:.4}P[3].set([x,y,z,w],o)}
    // Earth and three orbits
    if(i%9==0){const n=(i/9|0)%3;P[4].set([i/N*6.28319,2.02+n*.17,0,2.2+n],o)}
    else P[4].set(grid[lk]?[...grid[lk++],1]:[0,0,0,-1],o)
  }
  // wireframes: pairs of points, each with a kind
  const L=[0,1,2,3,4].map(()=>[]),S=[0,1,2,3,4].map(()=>[]);
  const seg=(n,k,p,q,e,f=e)=>L[n].push(...p,k,...e,...q,k,...f),I=v=>[v,0,0,0];
  const ball=(la,lo,e=1.62)=>[Math.cos(la)*Math.sin(lo)*e,Math.sin(la)*e,Math.cos(la)*Math.cos(lo)*e],D=Math.PI/180;
  for(let la=-75;la<=75;la+=15)for(let lo=0;lo<360;lo+=4)seg(4,0,ball(la*D,lo*D),ball(la*D,(lo+4)*D),I(la?.5:.95));
  for(let lo=0;lo<360;lo+=15)for(let la=-75;la<75;la+=5)seg(4,0,ball(la*D,lo*D),ball((la+5)*D,lo*D),I(.5));
  // coastlines, traced from the land map
  {const v=(x,y)=>{let s=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const X=(x+i+360)%360,Y=Math.min(179,Math.max(0,y+j)),b=Y*360+X;s+=(land.charCodeAt(b>>3)>>(b&7)&1)*(i||j?i&&j?1:2:4)}return s/16};
    const f=new Float32Array(360*180);for(let y=0;y<180;y++)for(let x=0;x<360;x++)f[y*360+x]=v(x,y);
    const at=(x,y)=>f[y*360+x%360],pt=(x,y)=>ball((89.5-y)*D,(x-179.5)*D,1.625);
    for(let y=3;y<172;y++)for(let x=0;x<360;x++){const A=at(x,y),B=at(x+1,y),C=at(x+1,y+1),E=at(x,y+1),z=.5,h=[];
      if(A>z!=B>z)h.push([x+(z-A)/(B-A),y]);if(B>z!=C>z)h.push([x+1,y+(z-B)/(C-B)]);if(E>z!=C>z)h.push([x+(z-E)/(C-E),y+1]);if(A>z!=E>z)h.push([x,y+(z-A)/(E-A)]);
      for(let i=0;i+1<h.length;i+=2)seg(4,1,pt(...h[i]),pt(...h[i+1]),I(1.5))}}
  for(let n=0;n<3;n++)for(let i=0;i<160;i++)seg(4,2,[i/160*6.28319,2.02+n*.17,n],[(i+1)/160*6.28319,2.02+n*.17,n],I(.5));
  for(let i=0;i<(small?260:480);i++){const la=Math.asin(1.9*rnd()-.95),lo=rnd()*6.283,w=rnd();for(let j=0;j<12;j++)seg(4,3,[la,lo,0],[la,lo,0],[1.6,j/12,0,w],[1.6,(j+1)/12,0,w])}
  S[4].push(...[[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,-1.5],[1.5,1.5],[-1.5,1.5]].flatMap(([x,y])=>[x,y,0,6,1,0,0,0]));
  // DNA backbones and rungs
  {const at=(y,s)=>[Math.cos(y*1.75+s)*.98,y,Math.sin(y*1.75+s)*.98],k=Math.PI*.8;for(const s of[0,k])for(let i=0;i<110;i++)seg(1,0,at(-2+i/27.5,s),at(-2+(i+1)/27.5,s),I(1.3));
    for(let y=-1.92;y<2;y+=.16)seg(1,0,at(y,0),at(y,k),I(.9))}
  // Field: the ground as a survey mesh
  {const m=20,e=4,g=i=>(i/m-.5)*e;for(let i=0;i<=m;i++)for(let j=0;j<m;j++){const w=I(i%m?.75:1.6);seg(2,0,[g(i),0,g(j)],[g(i),0,g(j+1)],w);seg(2,0,[g(j),0,g(i)],[g(j+1),0,g(i)],w)}}
  // Lattice: planes, their frames, and the links between them
  {const X=[-2.1,-1.05,0,1.05,2.1],g=i=>(i-3)*.52;for(const x of X)for(let i=0;i<7;i++)for(let j=0;j<6;j++){const w=I(i%6?.2:.7);seg(3,0,[x,g(i),g(j)],[x,g(i),g(j+1)],w);seg(3,0,[x,g(j),g(i)],[x,g(j+1),g(i)],w)}
    for(let l=0;l<4;l++)for(let i=0;i<7;i+=2)for(let j=0;j<7;j+=2)for(let s=0;s<4;s++)seg(3,0,[X[l]+s*.2625,g(i),g(j)],[X[l]+(s+1)*.2625,g(i),g(j)],I(.26))}
  // The projector under each graphic: 3 rings, a turning scale, and the light it throws
  for(let n=0;n<5;n++){const ring=(r,v,sp=0,from=0,to=1)=>{const k=128;for(let i=0;i<k;i++){const a=i/k;if(a<from||a>=to)continue;seg(n,4,[a*6.28319,r,0],[(i+1)/k*6.28319,r,0],[v,sp,.4,0])}};
    ring(.62,.9);ring(1.02,.5);ring(1.42,.28);ring(1.22,.9,.22,0,.22);ring(1.22,.9,.22,.5,.72);ring(.82,.7,-.3,.1,.4);
    for(let i=0;i<72;i++){const t=i/72*6.28319;seg(n,4,[t,1.46,0],[t,i%6?1.51:1.6,0],[i%6?.4:.8,.05,.5,0])}
    const m=48,wd=[1.7,1.15,2,1.7,1.66][n],hh=n==2?1.5:1.9;for(let i=0;i<m;i++){const p=i/m*6.28319,q=(i+1)/m*6.28319,a=.05,v=(t,r,y,al)=>S[n].push(t,r,y,5,al,0,0,0);
      v(p,.62,0,a);v(q,.62,0,a);v(q,wd,hh,0);v(p,.62,0,a);v(q,wd,hh,0);v(p,wd,hh,0);v(0,0,0,.2);v(p,.62,0,.03);v(q,.62,0,.03)}}
  return{N,P,R,L,S};
}
export async function startField(cv,getS){
  const gl=cv.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!gl)return false;
  const small=innerWidth<820,{N,P,R,L,S}=await shapes(small);
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  const names='N Y T H A F Z M O Q B D G J'.split(' ');
  const program=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};names.forEach(n=>u[n]=gl.getUniformLocation(p,n));return{p,u,v:gl.createVertexArray()}};
  const dots=program(VS,FS),wire=program(LV,LF);
  const feed=(p,n,d,size,stride=0,off=0)=>{const l=gl.getAttribLocation(p,n);if(l<0)return;if(d){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW)}gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,stride,off)};
  gl.bindVertexArray(dots.v);[...P.map((d,i)=>['p'+i,d]),['r',R]].forEach(([n,d])=>feed(dots.p,n,d,4));
  const all=[...L,...S],from=[];let sum=0;all.forEach(d=>{from.push(sum/8);sum+=d.length});const mesh=new Float32Array(sum);all.forEach((d,i)=>mesh.set(d,from[i]*8));
  gl.bindVertexArray(wire.v);feed(wire.p,'a',mesh,4,32,0);feed(wire.p,'b',null,4,32,16);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);gl.clearColor(.008,.02,.045,1);
  let w,h,dpr=Math.min(devicePixelRatio||1,small?2:1.75);
  const size=()=>{w=cv.clientWidth;h=cv.clientHeight;cv.width=w*dpr;cv.height=h*dpr;gl.viewport(0,0,cv.width,cv.height)};size();addEventListener('resize',size);
  let mx=0,my=0,tx=0,ty=0,qx=0,qy=0,qa=0,qt=0,last=0,slow=0,intro=0,off=0;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  addEventListener('pointermove',e=>{if(e.pointerType=='touch')return;tx=e.clientX/w*2-1;ty=1-e.clientY/h*2;qt=1},{passive:true});
  document.addEventListener('pointerleave',()=>qt=0);
  const draw=t=>{
    const g=document.hidden?[]:getS(),dt=Math.min(.05,last?t-last:.016);last=t;
    if(!g.length){if(!off)gl.clear(gl.COLOR_BUFFER_BIT);off=1;return}off=0;
    const k=1-Math.exp(-dt*5);mx+=(tx-mx)*k*.6;my+=(ty-my)*k*.6;qx+=(tx-qx)*k*2;qy+=(ty-qy)*k*2;qa+=(qt-qa)*k;
    intro=still||window.__snap?1:Math.min(1,intro+dt/1.6);
    const A=w/h,wide=A>1.05,F=2.15,hw=2.79*A,x=wide?Math.min(hw*.42,2.5):0,short=!wide&&h<740,y=wide?0:short?1.5:.95;
    const far=wide?0:short?-5.1:-4,O=[[x,wide?-.38:.62,wide?.55:-1],[x,wide?.1:.3,far],[x,.25,wide?0:far-.9],[x,.3,far],[x,.3,far]],lift=wide?0:short?2.1:1.74,base=[-1.62,wide?-1.95:-1.8,-1.75,-2.1,-2.2];
    gl.clear(gl.COLOR_BUFFER_BIT);
    for(const[g1,wired]of[[dots,0],[wire,1]]){const u=g1.u;gl.useProgram(g1.p);gl.bindVertexArray(g1.v);
      gl.uniform1f(u.T,still?4:t);gl.uniform1f(u.H,cv.height);gl.uniform1f(u.A,A);gl.uniform1f(u.F,F);gl.uniform1f(u.Z,6);gl.uniform2f(u.M,mx,my);gl.uniform1f(u.D,6.28319/(3.5*cv.height/h));
      for(const s of g){gl.uniform1i(u.N,s.n);gl.uniform1f(u.Y,-2*s.top/h);gl.uniform1f(u.G,-s.top*cv.height/h);gl.uniform3fv(u.O,O[s.n]);gl.uniform1f(u.B,base[s.n]);gl.uniform1f(u.J,s.n==1?lift*.87:s.n?lift:0);gl.uniform4f(u.Q,qx,qy,qa,s.a*intro);
        if(!wired)gl.drawArrays(gl.POINTS,0,N);else{gl.drawArrays(gl.TRIANGLES,from[5+s.n],S[s.n].length/8);gl.drawArrays(gl.LINES,from[s.n],L[s.n].length/8)}}}
    if(dt>.034&&++slow>50&&dpr>1){dpr=Math.max(1,dpr*.75);slow=0;size()}
  };
  window.__draw=draw;
  const loop=t=>{draw(t/1000);requestAnimationFrame(loop)};if(!window.__manual)requestAnimationFrame(loop);
  return true;
}

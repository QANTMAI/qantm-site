// Home page opening. Hundreds of threads of light arrive tangled, wind through one great ring, and leave in order.
// The orange ones never make it out of the ring. Drawn on the graphics card; the pointer does nothing to it.
const HEAD=`#version 300 es
precision highp float;uniform float T;uniform vec4 V;uniform vec2 R;
const float TAU=6.2831853;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
// 1 thread: u runs from its start to its end, r holds 4 random numbers, k is its place in line (-1 to 1)
vec3 path(float u,vec4 r,float k){
  float a=clamp(u/.36,0.,1.),b=(u-.3)/.44,c=clamp((u-.68)/.32,0.,1.);
  float w=pow(1.-a,1.15),q=r.x*40.;
  vec3 A=mix(vec3(1.7,2.3,-3.)+vec3(r.y-.5,r.z-.5,r.w-.5)*vec3(4.6,2.4,3.),vec3(.55,.8,-.25),a);
  A+=w*vec3(sin(a*9.+q+T*.31)+.5*sin(a*21.+q*2.-T*.4),cos(a*8.+q*1.7-T*.27)+.5*sin(a*19.+q*3.+T*.36),sin(a*7.+q*2.3+T*.22))*(.34+.5*r.z);
  float th=1.0-b*8.85+.18*(r.w-.5),ph=r.x*TAU+b*(4.+3.*r.y)+T*.16,m=.05+.3*sqrt(r.z);m*=1.+.12*sin(th*3.+T*.5+q);
  vec3 B=vec3(cos(th)*(1.+m*cos(ph)),sin(th)*(1.+m*cos(ph)),m*sin(ph));
  B=ry(-.42-.12*sin(T*.13))*rx(-.72+.07*sin(T*.17+1.))*B;
  float e=c*c;
  vec3 C=vec3(.2-c*4.9,-.9+.1*c+k*(.07+.17*c)+.05*sin(c*5.-T*.45),.45+c*1.35+k*.3);
  return mix(mix(A,B,smoothstep(.22,.4,u)),C,smoothstep(.62,.8,u));}
vec4 proj(vec3 p){float z=4.4-p.z;return vec4(V.x*z+p.x*V.z*2.6/R.x*2.,V.y*z+p.y*V.z*2.6/R.y*2.,0.,z);}
float dep(vec3 p){return clamp(.42+(p.z+1.2)*.3,.12,1.);}
`;
const LV=HEAD+`layout(location=0)in vec2 a;layout(location=1)in vec4 r;layout(location=2)in float k;out vec4 C;
void main(){float u=a.x;vec3 p=path(u,r,k);gl_Position=proj(p);
  float bad=step(.9,r.y),ord=smoothstep(.45,.85,u);
  float f=fract(u*1.6-T*(.075+.06*r.w)-r.x*7.),pulse=pow(f,14.)*1.6+pow(f,4.)*.22;
  float base=mix(.13,.13,ord)*(.6+.8*r.z),al=(base+pulse*mix(.55,.8,ord))*dep(p)*smoothstep(0.,.1,u)*smoothstep(1.,.95,u)*mix(1.,.42,smoothstep(.68,.86,u));
  vec3 c=mix(vec3(.36,.52,.95),mix(vec3(.32,.62,1.),vec3(.5,.78,1.),ord*.7),smoothstep(.1,.6,u));c=mix(c,vec3(.93,.97,1.),pow(f,18.));
  if(bad>.5){c=mix(vec3(1.,.42,.16),vec3(1.,.72,.5),pow(f,16.));al*=2.1*smoothstep(.56,.4,u);}
  C=vec4(c,al);}`;
const LF=`#version 300 es
precision highp float;in vec4 C;out vec4 o;void main(){float a=C.a*(.86+.14*sin(gl_FragCoord.y*1.9));o=vec4(C.rgb*a,a);}`;
// bright heads that run along the threads, plus the glow in the ring
const PV=HEAD+`layout(location=0)in vec2 a;layout(location=1)in vec4 r;layout(location=2)in float k;uniform float D;out vec4 C;
void main(){float u=fract((T*(.075+.06*r.w)+r.x*7.+a.y)/1.6),bad=step(.9,r.y);vec3 p=path(u,r,k);gl_Position=proj(p);float d=dep(p);
  gl_PointSize=D*(3.+9.*d*d)*(bad>.5?1.5:1.)*V.z/330.;
  float al=.62*d*smoothstep(0.,.1,u)*smoothstep(1.,.92,u);vec3 c=mix(vec3(.55,.75,1.),vec3(.9,.96,1.),r.z);
  if(bad>.5){c=vec3(1.,.5,.22);float end=smoothstep(.53,.45,u);al*=1.5*end;gl_PointSize*=1.+2.2*smoothstep(.38,.5,u);}
  C=vec4(c,al);}`;
const PF=`#version 300 es
precision highp float;in vec4 C;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.,a=C.a*(exp(-r*r*5.)*.55+smoothstep(.34,.1,r)*.7)*smoothstep(1.,.7,r);o=vec4(C.rgb*a,a);}`;
const GV=HEAD+`layout(location=0)in vec2 a;out vec2 q;void main(){q=a;vec4 p=proj(vec3(0.));gl_Position=vec4(p.xy/p.w+a*V.z*2.1/R*2.,0.,1.);}`;
const GF=`#version 300 es
precision highp float;in vec2 q;out vec4 o;void main(){float r=length(q),a=.13*exp(-r*r*5.)+.1*exp(-pow((r-.5)*5.,2.));a*=smoothstep(1.,.75,r);o=vec4(vec3(.12,.36,.9)*a,a);}`;
export function startFlow(cv){
  const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});if(!gl){cv.hidden=true;return}
  const mk=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);gl.attachShader(p,x)}gl.linkProgram(p);const u=n=>gl.getUniformLocation(p,n);return{p,T:u('T'),V:u('V'),R:u('R'),D:u('D')}};
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=innerWidth<820,N=small?260:520,S=small?130:200;
  let s=17;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const L=mk(LV,LF),P=mk(PV,PF),G=mk(GV,GF),buf=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b};
  // leave in 9 lanes, evenly spaced
  const each=new Float32Array(N*5);for(let i=0;i<N;i++){const lane=i%9,off=(rnd()-.5)*.13;each.set([rnd(),rnd(),rnd(),rnd(),(lane-4)/4+off],i*5)}
  const line=new Float32Array((S+1)*2);for(let i=0;i<=S;i++)line[i*2]=i/S;
  const heads=new Float32Array([0,0,0,.8]);
  const E=buf(each),vao=(b)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,E);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,20,0);gl.vertexAttribDivisor(1,1);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.FLOAT,false,20,16);gl.vertexAttribDivisor(2,1);return v};
  const vl=vao(buf(line)),vp=vao(buf(heads)),vg=gl.createVertexArray();gl.bindVertexArray(vg);buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  let w,h,d,on=true,last=0,clock=40;
  const size=()=>{d=Math.min(2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*d;cv.height=h*d};
  // Where it sits: to the right of the words, with the lanes passing under the buttons. Upright screens: above the words.
  const tall=matchMedia('(max-width:51.25em),(max-aspect-ratio:21/20)'),words=cv.parentElement.firstElementChild;let X,Y,Z;
  const place=()=>{size();if(tall.matches){Z=Math.min(w*.6,h*.52);X=w*.54;Y=h*.5;return}
    const a=cv.getBoundingClientRect(),b=words.getBoundingClientRect(),H=Math.min(h,innerHeight);Z=Math.min(H*.7,(w-(b.right-a.left))/1.4);X=w-.68*Z;Y=Math.max(H*.5,b.bottom-a.top+30-.56*Z)};
  const paint=()=>{const cx=X/w*2-1,cy=1-Y/h*2;
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    const use=q=>{gl.useProgram(q.p);gl.uniform1f(q.T,clock);gl.uniform4f(q.V,cx,cy,Z,0);gl.uniform2f(q.R,w,h);q.D&&gl.uniform1f(q.D,d)};
    use(G);gl.bindVertexArray(vg);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);use(L);gl.bindVertexArray(vl);gl.drawArraysInstanced(gl.LINE_STRIP,0,S+1,N);use(P);gl.bindVertexArray(vp);gl.drawArraysInstanced(gl.POINTS,0,2,N)};
  place();paint();addEventListener('resize',()=>{place();paint()});document.fonts?.ready.then(()=>{place();paint()});window.__flow=t=>{clock=t;paint()};
  new IntersectionObserver(x=>on=x[0].isIntersecting).observe(cv);
  const loop=t=>{const dt=Math.min(.04,(t-last)/1000);last=t;if(on){clock+=dt;paint()}requestAnimationFrame(loop)};if(!still&&!window.__manual)requestAnimationFrame(loop);
}

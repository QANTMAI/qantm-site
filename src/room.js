// What-if demo for the world models page. 1 real equation, a heat balance:  C dT/dt = load - G (T - supply)
// The room, its size, and its limits are made-up sample values and the page says so.
import {finish,rings} from './holo.js';
const C=1.5,SUP=14,LIMIT=32,START=24,END=60; // kWh per degree, degrees C, degrees C, degrees C, minutes
const CASES=[{load:100,g:10},{load:110,g:10},{load:100,g:5},{load:80,g:5}];
const at=(q,m)=>{const s=SUP+q.load/q.g;return s+(START-s)*Math.exp(-q.g/C*m/60)};
const cross=q=>{const s=SUP+q.load/q.g;return s<=LIMIT?null:-Math.log((LIMIT-s)/(START-s))*C/q.g*60};
const F=c=>Math.round(c*9/5+32);
export function startRoom(cv,tabs,out){
  const c=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let w,h,d,k=0,p=still?1:0,on=false,last=0,clock=4;
  let s=9;const rnd=()=>(s=s*16807%2147483647)/2147483647;const P=[...Array(420)].map(()=>[rnd()*2-1,rnd()*2-1,rnd()*2-1,rnd()]);
  const size=()=>{d=Math.min(2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*d;cv.height=h*d};
  const mix=x=>{const a=[130,187,255],b=[255,122,69];return a.map((v,i)=>Math.round(v+(b[i]-v)*x)).join()};
  const paint=()=>{const q=CASES[k],m=p*END,T=at(q,m),hot=Math.max(0,Math.min(1,(T-LIMIT+3)/3)),rgb=mix(T>LIMIT?1:hot*.45);
    c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';
    // the room: a wire box over the projector rings, with 8 racks and moving air
    const R=Math.min(w*.23,h*.2),x0=w*.5,y0=h*.25,a=clock*.16+.5,ca=Math.cos(a),sa=Math.sin(a),pr=(x,y,z)=>{const X=x*ca-z*sa,Z=x*sa+z*ca;return[x0+X*R*1.25,y0-y*R*.62+Z*R*.36]};
    rings(c,x0,y0+R*.68,R*1.75,clock,.3,.8);
    const line=(A,B,al,wd=1)=>{c.strokeStyle=`rgba(${rgb},${al})`;c.lineWidth=wd;c.beginPath();c.moveTo(...pr(...A));c.lineTo(...pr(...B));c.stroke()};
    const box=(x1,y1,z1,x2,y2,z2,al,wd)=>{for(const y of[y1,y2]){line([x1,y,z1],[x2,y,z1],al,wd);line([x2,y,z1],[x2,y,z2],al,wd);line([x2,y,z2],[x1,y,z2],al,wd);line([x1,y,z2],[x1,y,z1],al,wd)}for(const[x,z]of[[x1,z1],[x2,z1],[x2,z2],[x1,z2]])line([x,y1,z],[x,y2,z],al,wd)};
    box(-1,-1,-1,1,1,1,.95,1.6);for(let i=-3;i<4;i++){line([i/4,-1,-1],[i/4,-1,1],.16);line([-1,-1,i/4],[1,-1,i/4],.16)}
    for(const z of[-.45,.45])for(let i=0;i<4;i++){const x=-.72+i*.4;box(x,-1,z-.16,x+.24,.35,z+.16,.62,1.1);for(let j=1;j<5;j++)line([x,-1+j*.27,z+.16],[x+.24,-1+j*.27,z+.16],.45)}
    for(const[x,y,z,r]of P){const v=.12+.25*r+(q.g<10?0:.12),Y=((y+1+clock*v)%2)-1,t=clock*(.2+r*.3)+r*40,[X,Z]=pr(x*.94+.05*Math.sin(t),Y,z*.94+.05*Math.cos(t));c.fillStyle=`rgba(${rgb},${.4+.6*r})`;c.beginPath();c.arc(X,Z,1+1.3*r,0,7);c.fill()}
    // the forecast
    const f=w<480?14:16,L=w<480?46:58,Rr=w-12,t0=h*.56,b=h-34,X=m=>L+(Rr-L)*m/END,lo=22,hi=36,Y=v=>b-(v-lo)/(hi-lo)*(b-t0);
    c.lineWidth=1;for(const v of[24,28,32,36]){c.strokeStyle='rgba(110,175,255,.16)';c.beginPath();c.moveTo(L,Y(v));c.lineTo(Rr,Y(v));c.stroke()}
    c.strokeStyle='rgba(255,122,69,.85)';c.setLineDash([6,6]);c.beginPath();c.moveTo(L,Y(LIMIT));c.lineTo(Rr,Y(LIMIT));c.stroke();c.setLineDash([]);
    c.lineWidth=3;c.lineJoin='round';let prev=null;for(let i=0;i<=120*p;i++){const M=i/2,v=at(q,M),n=[X(M),Y(v)];if(prev){c.strokeStyle=v>LIMIT?'rgb(255,122,69)':'rgb(130,187,255)';c.beginPath();c.moveTo(...prev);c.lineTo(...n);c.stroke()}prev=n}
    const g=c.createRadialGradient(X(m),Y(T),0,X(m),Y(T),16);g.addColorStop(0,`rgba(${T>LIMIT?'255,122,69':'205,230,255'},1)`);g.addColorStop(.3,`rgba(${T>LIMIT?'255,122,69':'130,187,255'},.5)`);g.addColorStop(1,'rgba(130,187,255,0)');c.fillStyle=g;c.fillRect(X(m)-16,Y(T)-16,32,32);
    finish(c,w,h,d,clock);
    c.globalCompositeOperation='source-over';c.font=`400 ${f}px Geist, system-ui, sans-serif`;c.textBaseline='middle';c.fillStyle='#a9bdd8';c.textAlign='right';for(const v of[24,28,32,36])c.fillText(F(v)+'°F',L-8,Y(v));
    c.textBaseline='top';c.textAlign='left';c.fillText('Now',L,b+12);c.textAlign='center';c.fillText('30 min',X(30),b+12);c.textAlign='right';c.fillText('60 min',Rr,b+12);
    c.fillStyle='#ff7a45';c.textAlign='left';c.textBaseline='bottom';c.fillText('Limit',L+6,Y(LIMIT)-5)};
  const set=i=>{k=i;p=still||window.__manual?1:0;tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j==i));const q=CASES[i],x=cross(q),e=at(q,END);out.temp.textContent=F(e)+'°F';out.time.textContent=x==null?'Stays under it':`Crossed in ${Math.round(x)} minutes`;out.time.className=x==null?'good':'bad';out.temp.className=e>LIMIT?'bad':'good';paint()};
  size();tabs.forEach((b,i)=>b.addEventListener('click',()=>set(i)));addEventListener('resize',()=>{size();paint()});set(0);document.fonts?.ready.then(paint);window.__room=set;
  new IntersectionObserver(x=>on=x[0].isIntersecting).observe(cv);
  const loop=t=>{const dt=Math.min(.04,(t-last)/1000);last=t;if(on){clock+=dt;p=Math.min(1,p+dt/2.6);paint()}requestAnimationFrame(loop)};if(!still&&!window.__manual)requestAnimationFrame(loop);
}

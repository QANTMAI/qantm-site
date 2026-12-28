// Home page hero: an AI workflow, live. A request is planned, split across 3 workers, checked, approved by a person, and put to work.
// 1 job in 3 fails the check and goes back to be planned again. Orange only ever means "sent back".
import {finish,rings} from './holo.js';
const TAU=6.28319,circ=(x,y,r,a=0,b=TAU,n=18)=>[...Array(n+1)].map((_,i)=>{const q=a+(b-a)*i/n;return[x+Math.cos(q)*r,y+Math.sin(q)*r]});
// name, place on the board, icon as lines in a -1 to 1 square
const N={
  ask:['Request',-.98,0,[[[-.42,-.6],[.2,-.6],[.45,-.35],[.45,.6],[-.42,.6],[-.42,-.6]],[[-.2,-.1],[.22,-.1]],[[-.2,.14],[.22,.14]],[[-.2,.37],[.06,.37]]]],
  plan:['Plan',-.54,0,[circ(-.48,0,.15),circ(.46,-.48,.15),circ(.46,0,.15),circ(.46,.48,.15),[[-.33,0],[.31,0]],[[-.36,-.08],[.33,-.42]],[[-.36,.08],[.33,.42]]]],
  a:['Research',-.04,-.47,[circ(-.12,-.12,.38),[[.16,.16],[.55,.55]]]],
  b:['Analyze',-.04,0,[[[-.5,.5],[.5,.5]],[[-.32,.5],[-.32,.08]],[[0,.5],[0,-.24]],[[.32,.5],[.32,-.52]]]],
  c:['Draft',-.04,.47,[[[-.5,.5],[-.4,.12],[.28,-.56],[.56,-.28],[-.12,.4],[-.5,.5]],[[.08,-.36],[.36,-.08]]]],
  check:['Check',.42,0,[[[0,-.62],[.5,-.42],[.5,.05],[.32,.4],[0,.62],[-.32,.4],[-.5,.05],[-.5,-.42],[0,-.62]],[[-.22,0],[-.04,.18],[.26,-.18]]]],
  ok:['Approve',.72,-.47,[circ(0,-.26,.26),[[-.5,.56],[-.46,.3],[-.28,.14],[.28,.14],[.46,.3],[.5,.56],[-.5,.56]]]],
  live:['In production',1,0,[circ(0,0,.6),[[-.18,-.28],[.32,0],[-.18,.28],[-.18,-.28]]]],
  mem:['Shared memory',-.04,.98,[[...circ(0,-.4,.48,0,TAU)].map(([x,y])=>[x,-.4+(y+.4)*.36]),[[-.48,-.4],[-.48,.42]],[[.48,-.4],[.48,.42]],circ(0,0,.48,0,3.1416,10).map(([x,y])=>[x,.02+y*.36]),circ(0,0,.48,0,3.1416,10).map(([x,y])=>[x,.42+y*.36])]],
};
const side=(p,q)=>{const k=(q[1]-p[1])*.5;return[[p[1],p[2]],[p[1]+k,p[2]],[q[1]-k,q[2]],[q[1],q[2]]]},E={};
for(const[a,b]of['ask plan','plan a','plan b','plan c','a check','b check','c check'].map(s=>s.split(' ')))E[a+b]=side(N[a],N[b]);
E.checkok=[[.42,0],[.6,0],[.52,-.47],[.72,-.47]];E.oklive=[[.72,-.47],[1,-.47],[1,-.3],[1,0]];
E.back=[[.42,0],[.36,-1.12],[-.5,-1.12],[-.54,0]];
E.planmem=[[-.54,0],[-.54,.6],[-.4,.98],[-.04,.98]];E.cmem=[[-.04,.47],[-.04,.6],[-.04,.8],[-.04,.98]];E.checkmem=[[.42,0],[.42,.6],[.3,.98],[-.04,.98]];
const bez=(p,t)=>{const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return[a*p[0][0]+b*p[1][0]+c*p[2][0]+d*p[3][0],a*p[0][1]+b*p[1][1]+c*p[2][1]+d*p[3][1]]};
// 1 job, start to finish: which line it is on and when, and when it reaches each stop
const EVERY=3.6,LIFE=17,jobs={};
const job=j=>jobs[j]??=(()=>{const m=[],hit=[];let t=j*EVERY;const go=(es,dur,rest,bad)=>{for(const e of es)m.push({e,t,dur,bad});t+=dur;return()=>{t+=rest}};
  const at=(n,bad)=>n.forEach(k=>hit.push({k,t,bad}));at(['ask']);t+=.35;
  const run=bad=>{go(['plana','planb','planc'],1.1,0);at(['a','b','c']);t+=.9;go(['acheck','bcheck','ccheck'],1.1,0);at(['check'],bad);t+=.55};
  go(['askplan'],.9,0);at(['plan']);t+=.35;if(((j%3)+3)%3==1){run(1);go(['back'],1.7,0,1);at(['plan']);t+=.35}
  run(0);go(['checkok'],.9,0);at(['ok']);t+=.8;go(['oklive'],.9,0);at(['live']);return{m,hit}})();
export function startFlow(cv){
  const c=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let w,h,d,on=false,last=0,clock=23;
  let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647,DUST=[...Array(150)].map(()=>[rnd()*2.5-1.25,rnd()*2-.9,rnd()*.9-.45,rnd()]);
  const size=()=>{d=Math.min(2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*d;cv.height=h*d};
  const paint=()=>{const t=clock,U=Math.min(w*.41,(h-28)/2.11),x0=w*.5,y0=26+.86*U+(h-28-2.11*U)/2,ry=-.3+.13*Math.sin(t*.27),rx=.1+.04*Math.sin(t*.19+1),cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx);
    const pr=(x,y,z=0)=>{const X=x*cy+z*sy,Z=-x*sy+z*cy,Y=y*cx-Z*sx,q=4.2/(4.2+y*sx+Z*cx);return[x0+X*U*q,y0+Y*U*q,q]};
    c.setTransform(d,0,0,d,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';c.lineJoin=c.lineCap='round';
    // projector: rings on the floor and the light coming off them
    const by=y0+U*1.1,R=U*.78;rings(c,x0,by,R,t,.17,.85);
    let g;for(let i=0;i<9;i++){const k=.16+i*.11,top=y0-U*.8;g=c.createLinearGradient(0,by,0,top);g.addColorStop(0,'rgba(70,150,255,.05)');g.addColorStop(.45,'rgba(70,150,255,.016)');g.addColorStop(1,'rgba(70,150,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(x0-U*1.15*k,top);c.lineTo(x0+U*1.15*k,top);c.lineTo(x0+R*.6*k,by);c.ellipse(x0,by,R*.6*k,R*.6*k*.17,0,0,3.1416);c.closePath();c.fill()}
    for(const[x,y,z,r]of DUST){const Y=((y+.9-t*(.02+.03*r))%2+2)%2-.9,[X,Yp]=pr(x+.03*Math.sin(t*.4+r*40),Y,z);c.fillStyle=`rgba(130,187,255,${(.12+.4*r)*Math.sin((Y+.9)/2*3.1416)})`;c.beginPath();c.arc(X,Yp,.6+r,0,7);c.fill()}
    // what is happening now
    const live=[],heat={},J=Math.floor(t/EVERY);for(let j=J-Math.ceil(LIFE/EVERY);j<=J;j++){const q=job(j);for(const m of q.m){const u=(t-m.t)/m.dur;if(u>0&&u<1.35)live.push({...m,u})}
      for(const x of q.hit){const a=t-x.t;if(a>=0&&a<2.6){const v=Math.exp(-a*1.7),o=heat[x.k]??={v:0,bad:0,a:9};o.v=Math.min(1,o.v+v);if(x.bad)o.bad=Math.max(o.bad,v);if(a<o.a){o.a=a;o.b=x.bad}}}}
    // lines: 3 thin strands each
    const strand=(e,k,n=26)=>[...Array(n+1)].map((_,i)=>{const u=i/n,[x,y]=bez(E[e],u),f=Math.sin(u*3.1416)*.022*k;return pr(x,y+f,k*.03*Math.sin(u*3.1416))});
    const draw=(p,st,wd)=>{c.strokeStyle=st;c.lineWidth=wd;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke()};
    const back=live.find(m=>m.e=='back');
    for(const e in E){const mem=e.endsWith('mem');if(mem){c.setLineDash([3,7]);c.lineDashOffset=0;draw(strand(e,0),'rgba(130,187,255,.42)',1.1);c.setLineDash([]);for(let i=0;i<3;i++){const u=((t*.16+i/3)%1),v=i==1?1-u:u,[x,y]=bez(E[e],v),p=pr(x,y);c.fillStyle=`rgba(190,222,255,${.8*Math.sin(u*3.1416)})`;c.beginPath();c.arc(p[0],p[1],1.8,0,7);c.fill()}continue}
      if(e=='back'){const a=back?Math.min(1,back.u*5,(1.35-back.u)*3.5):0;c.setLineDash([2,6]);draw(strand(e,0),`rgba(${back?'255,122,69':'130,187,255'},${.22+.4*a})`,1.1);c.setLineDash([]);continue}
      for(const k of[-1,0,1])draw(strand(e,k),`rgba(110,175,255,${k?.34:.62})`,k?1:1.5)}
    // jobs: a bright head and a fading tail
    for(const m of live){const rgb=m.bad?'255,122,69':'150,205,255',H=Math.min(1,m.u),T0=Math.max(0,m.u-.35),n=14;if(H>T0){let q=null;for(let i=0;i<=n;i++){const u=T0+(H-T0)*i/n,[x,y]=bez(E[m.e],u),p=pr(x,y);if(q){c.strokeStyle=`rgba(${rgb},${i/n*.95})`;c.lineWidth=1+2.6*i/n;c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(p[0],p[1]);c.stroke()}q=p}
      if(m.u<1){const r=Math.max(10,U*.05);g=c.createRadialGradient(q[0],q[1],0,q[0],q[1],r);g.addColorStop(0,m.bad?'rgba(255,190,150,1)':'rgba(235,246,255,1)');g.addColorStop(.25,`rgba(${rgb},.75)`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(q[0]-r,q[1]-r,2*r,2*r)}}}
    // stops: glass tiles with depth
    const q=Math.max(17,U*.092)/U,RR=[];for(const[a,b,s0]of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=5;i++){const f=(s0+i/5)*1.5708;RR.push([a*.68+Math.cos(f)*.32,b*.68+Math.sin(f)*.32])}
    const lab=[];for(const k in N){const[name,x,y,ic]=N[k],o=heat[k]||{v:0,bad:0,a:9},v=o.v,rgb=o.bad>.12?'255,122,69':'130,187,255',tile=(z,m=1)=>RR.map(([a,b])=>pr(x+a*q*m,y+b*q*m,z));
      const F=tile(0);c.globalCompositeOperation='source-over';c.fillStyle='rgba(4,12,26,.9)';for(const z of[.07,0]){const p=tile(z);c.beginPath();p.forEach((r,i)=>i?c.lineTo(r[0],r[1]):c.moveTo(r[0],r[1]));c.closePath();c.fill()}c.globalCompositeOperation='lighter';
      const C0=pr(x,y),gr=U*q*2.15;g=c.createRadialGradient(C0[0],C0[1],0,C0[0],C0[1],gr);g.addColorStop(0,`rgba(${rgb},${.16+.5*v})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.fillRect(C0[0]-gr,C0[1]-gr,2*gr,2*gr);
      const shut=p=>[...p,p[0]];draw(shut(tile(.07)),`rgba(${rgb},.3)`,1);draw(shut(tile(.035)),`rgba(${rgb},.2)`,1);for(const i of[3,9,15,21])draw([F[i],tile(.07)[i]],`rgba(${rgb},.4)`,1);
      draw(shut(F),`rgba(${rgb},${.8+.2*v})`,1.5+v);
      for(const l of ic)draw(l.map(([a,b])=>pr(x+a*q*.82,y+b*q*.82,-.012)),v>.05?`rgba(${o.bad>.12?'255,200,170':'235,246,255'},${.8+.2*v})`:'rgba(190,222,255,.85)',Math.max(1.3,U*.0055));
      if(o.a<.9)draw(shut(tile(-.01,1.12+o.a*1.1)),`rgba(${o.b?'255,122,69':'150,205,255'},${.75*(1-o.a/.9)})`,1.3);
      if('abc'.includes(k)&&o.a<.95){const a=t*5+x,ar=circ(0,0,1.62,a,a+1.7,12);draw(ar.map(([A,B])=>pr(x+A*q,y+B*q)),'rgba(190,222,255,.8)',1.6)}
      lab.push([name,pr(x,y+q*1.28),v,o.bad])}
    finish(c,w,h,d,t);
    // words last, so the scan lines never cut through them
    c.globalCompositeOperation='source-over';const f=Math.max(12,Math.min(17,U*.048));c.font=`500 ${f}px Geist, system-ui, sans-serif`;c.textAlign='center';c.textBaseline='top';
    const say=(s,x,y,col)=>{const W=c.measureText(s).width/2+2;x=Math.max(W,Math.min(w-W,x));c.lineWidth=4;c.strokeStyle='rgba(2,5,11,.85)';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)};
    for(const[n,p,v,bad]of lab)say(n,p[0],p[1]+3,bad>.12?'#ff7a45':v>.25?'#fff':'#a9bdd8');
    if(back){const p=pr(-.06,-.84),a=Math.max(0,Math.min(1,back.u*5,(1.35-back.u)*3.5));c.globalAlpha=a;say('Sent back',p[0],p[1]-f-8,'#ff7a45');c.globalAlpha=1}
  };
  size();paint();addEventListener('resize',()=>{size();paint()});document.fonts?.ready.then(paint);window.__flow=t=>{clock=t;paint()};
  new IntersectionObserver(x=>on=x[0].isIntersecting).observe(cv);
  const loop=t=>{const dt=Math.min(.04,(t-last)/1000);last=t;if(on){clock+=dt;paint()}requestAnimationFrame(loop)};if(!still&&!window.__manual)requestAnimationFrame(loop);
}

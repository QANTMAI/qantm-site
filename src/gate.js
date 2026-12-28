import {finish} from './holo.js';
// Live lab. Every action has to pass the kernel. Unsigned ones stop there.
export function startGate(cv,btn,out){
  const c=cv.getContext('2d');let w,h,d,on=false,last=0,P=[],spawn=0,rings=[],tried=0,wall=0;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const size=()=>{d=Math.min(2,devicePixelRatio||1);w=cv.clientWidth;h=cv.clientHeight;cv.width=w*d;cv.height=h*d};size();addEventListener('resize',size);
  let seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const X=()=>w*.56,add=(bad,mine)=>P.push({x:-10,y:h*(.12+.76*rnd()),v:(.16+.1*rnd())*Math.max(520,w),bad,mine,a:1,t:0,s:0});
  const tick=dt=>{spawn+=dt;while(spawn>.075){spawn-=.075;add(rnd()<.2)}wall*=Math.exp(-dt*4);
    const gx=X();for(const p of P){p.t+=dt;if(p.s==2){p.a-=dt*1.5;p.x-=p.v*.22*dt;p.y+=p.dy*dt;continue}
      if(p.s==0&&p.x<gx-6){const pull=Math.max(0,1-(gx-p.x)/(w*.38));p.y+=(h*.5-p.y)*pull*dt*4.2}
      p.x+=p.v*dt;if(p.s==0&&p.x>=gx-7){if(p.bad){p.s=2;p.x=gx-8;p.dy=(rnd()-.5)*190;wall=1;rings.push({x:gx,y:p.y,r:2,a:1,bad:1});if(p.mine)out.textContent=`${tried} tried, 0 got through`}
        else{p.s=1;p.dy=(rnd()-.5)*.9;rings.push({x:gx,y:p.y,r:2,a:.6})}}
      if(p.s==1)p.y+=p.dy*p.v*dt}
    P=P.filter(p=>p.a>0&&p.x<w+20);for(const r of rings){r.r+=70*dt;r.a-=dt*1.7}rings=rings.filter(r=>r.a>0)};
  const paint=()=>{c.setTransform(d,0,0,d,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);const gx=X();c.globalCompositeOperation='lighter';
    let g=c.createLinearGradient(gx-70,0,gx+70,0);g.addColorStop(0,'rgba(40,120,255,0)');g.addColorStop(.5,`rgba(70,150,255,${.28+wall*.12})`);g.addColorStop(1,'rgba(40,120,255,0)');c.fillStyle=g;c.fillRect(gx-70,0,140,h);const now=still?4:window.__manual?(window.__clock||7):performance.now()/1000;
    // the kernel: a wire wall seen at an angle, with a turning lock ring at its center
    {const sx=26,sk=30,n=12,top=h*.06,bot=h*.94,a=.3+wall*.3;c.lineWidth=1;for(let i=0;i<=n;i++){const y=top+(bot-top)*i/n;c.strokeStyle=`rgba(120,185,255,${a*(1-Math.abs(i/n-.5)*1.3)})`;c.beginPath();c.moveTo(gx-sx,y+sk*.5);c.lineTo(gx+sx,y-sk*.5);c.stroke()}
      for(let i=-2;i<3;i++){const x=gx+sx*i/2,o=-sk*i/4,q=c.createLinearGradient(0,top,0,bot);q.addColorStop(0,'rgba(120,185,255,0)');q.addColorStop(.5,`rgba(120,185,255,${a*1.5})`);q.addColorStop(1,'rgba(120,185,255,0)');c.strokeStyle=q;c.beginPath();c.moveTo(x,top+o);c.lineTo(x,bot+o);c.stroke()}
      for(const[r,f,s]of[[h*.13,2,.4],[h*.16,3,-.25]])for(let i=0;i<f;i++){const s0=now*s+i*6.283/f;c.strokeStyle='rgba(190,222,255,.7)';c.lineWidth=1.3;c.beginPath();c.ellipse(gx,h*.5,r*.42,r,.0,s0,s0+4/f);c.stroke()}}
    g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(190,220,255,0)');g.addColorStop(.5,'rgba(225,240,255,1)');g.addColorStop(1,'rgba(190,220,255,0)');c.fillStyle=g;c.fillRect(gx-1.5,0,3,h);
    for(const r of rings){c.strokeStyle=r.bad?`rgba(255,110,60,${r.a})`:`rgba(150,205,255,${r.a})`;c.lineWidth=1.5;c.beginPath();c.arc(r.x,r.y,r.r,r.bad?1.57:-1.57,r.bad?4.71:1.57);c.stroke()}
    for(const p of P){const col=p.bad?'255,106,56':p.s==1?'120,185,255':'150,175,205',R=p.mine?7:3.4,L=p.s==2?0:p.v*.09;
      if(L){g=c.createLinearGradient(p.x-L,0,p.x,0);g.addColorStop(0,`rgba(${col},0)`);g.addColorStop(1,`rgba(${col},${.5*p.a})`);c.strokeStyle=g;c.lineWidth=R*.8;c.beginPath();c.moveTo(p.x-L,p.y-(p.s==1?p.dy*L:0));c.lineTo(p.x,p.y);c.stroke()}
      c.fillStyle=`rgba(${col},${p.a})`;c.beginPath();c.arc(p.x,p.y,R,0,7);c.fill()}finish(c,w,h,d,now)};
  btn?.addEventListener('click',()=>{tried++;add(true,true);const p=P[P.length-1];p.v*=1.9;if(still){for(let i=0;i<90;i++)tick(.02);paint()}});
  for(let i=0;i<260;i++)tick(.02);paint();window.__gate=dt=>{tick(dt);paint()};
  new IntersectionObserver(x=>on=x[0].isIntersecting).observe(cv);
  const loop=t=>{const dt=Math.min(.04,(t-last)/1000);last=t;if(on){tick(dt);paint()}requestAnimationFrame(loop)};if(!still&&!window.__manual)requestAnimationFrame(loop);
}

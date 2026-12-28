// The same hologram treatment as field.js, for the 2D demos: scan lines, one slow scan pass, projector rings, wire globe.
const TAU=6.28319;
export function finish(c,w,h,d,t){
  if(!c.__scan||c.__sd!=d){const p=document.createElement('canvas');p.width=4;p.height=Math.max(3,Math.round(3.5*d));const x=p.getContext('2d');x.fillStyle='rgba(0,0,0,.42)';x.fillRect(0,0,4,Math.max(1,Math.round(1.5*d)));c.__scan=c.createPattern(p,'repeat');c.__sd=d}
  c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-out';c.fillStyle=c.__scan;c.fillRect(0,0,w*d,h*d);c.restore();
  const y=((t*.085)%1)*(h+160)-80,g=c.createLinearGradient(0,y-90,0,y+3);g.addColorStop(0,'rgba(200,232,255,0)');g.addColorStop(.9,'rgba(200,232,255,.22)');g.addColorStop(1,'rgba(230,245,255,.7)');
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(0,y-90,w,93);c.restore();
}
export function rings(c,x,y,r,t,flat=1,k=1){
  const el=(q,a,f=0,e=TAU)=>{c.strokeStyle=`rgba(110,175,255,${a*k})`;c.beginPath();c.ellipse(x,y,r*q,r*q*flat,0,f,e);c.stroke()};c.lineWidth=1;
  el(.6,.34);el(.8,.18);el(1,.26);const s=t*.22;el(.9,.6,s,s+1.4);el(.9,.6,s+3.14,s+4.5);el(.7,.5,-t*.3,-t*.3+1.9);
  c.strokeStyle=`rgba(110,175,255,${.42*k})`;c.beginPath();for(let i=0;i<72;i++){const a=i/72*TAU+t*.05,o=i%6?1.035:1.075,C=Math.cos(a),S=Math.sin(a)*flat;c.moveTo(x+C*r*1.01,y+S*r*1.01);c.lineTo(x+C*r*o,y+S*r*o)}c.stroke();
}
export function globe(c,x,y,r,t,a=1,rgb='130,187,255'){
  const T=.36,ct=Math.cos(T),st=Math.sin(T),line=f=>{let on=0,q=null;for(let i=0;i<=40;i++){let[X,Y,Z]=f(i/40);const y2=Y*ct-Z*st,z2=Y*st+Z*ct,p=[x+X*r,y-y2*r],k=z2>0;if(q){if(on!==k||i==1){if(i>1)c.stroke();c.beginPath();c.strokeStyle=`rgba(${rgb},${(k?.42:.14)*a})`;c.moveTo(...q);on=k}c.lineTo(...p)}q=p}c.stroke()};
  c.lineWidth=1;for(let la=-60;la<=60;la+=20){const s=Math.sin(la*.01745),k=Math.cos(la*.01745);line(u=>[Math.cos(u*TAU)*k,s,Math.sin(u*TAU)*k])}
  for(let lo=0;lo<6;lo++){const p=lo*Math.PI/6+t*.16;line(u=>{const b=u*TAU;return[Math.cos(b)*Math.cos(p),Math.sin(b),Math.cos(b)*Math.sin(p)]})}
  const g=c.createRadialGradient(x,y,r*.55,x,y,r*1.12);g.addColorStop(0,`rgba(${rgb},0)`);g.addColorStop(.78,`rgba(${rgb},${.26*a})`);g.addColorStop(.8,`rgba(${rgb},${.2*a})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.beginPath();c.arc(x,y,r*1.12,0,TAU);c.fill();
  c.strokeStyle=`rgba(${rgb},${.75*a})`;c.lineWidth=1.2;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
}

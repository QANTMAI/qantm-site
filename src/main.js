import {startField} from './field.js';import {startGate} from './gate.js';import {startRoom} from './room.js';import {startFlow} from './flow.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],secs=$$('.step,.sec'),bodies=secs.map(e=>e.firstElementChild);
const fade=(x,a,b)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// The one transition, the same as on drsethdobrin.com: each section, text and graphic together, fades in as it rises and out as it leaves.
const at=()=>secs.map((e,i)=>{const b=e.getBoundingClientRect(),H=innerHeight;return{n:i,top:b.top,a:(i?1-fade(b.top/H,.42,.88):1)*(i<secs.length-1?fade(b.bottom/H,.12,.58):1)}});
const flow=()=>at().forEach(s=>bodies[s.n].style.opacity=s.a.toFixed(3));
const getS=()=>at().filter(s=>s.a>.004&&secs[s.n].dataset.n).map(s=>({...s,n:+secs[s.n].dataset.n}));
if($('#field'))startField($('#field'),getS).then(ok=>{if(!ok)throw 0}).catch(()=>document.documentElement.classList.add('nogl'));
if($('#flow'))startFlow($('#flow'));
if($('#gate'))startGate($('#gate'),$('#try'),$('#tried'));
if($('#room'))startRoom($('#room'),$$('#what-if button'),{temp:$('#temp'),time:$('#time')});
// self check: 1 line of advice for each count
$$('.check').forEach(f=>{const box=[...f.querySelectorAll('input')],out=f.parentElement.querySelector('.result'),say=JSON.parse(f.dataset.say);
  const run=()=>{const n=box.filter(b=>b.checked).length;out.textContent=`${n} of ${box.length}. ${say[n]}`;out.className='result '+(n==box.length?'good':n&&n<box.length&&f.dataset.strict?'bad':'')};f.addEventListener('change',run);run()});
// case study filter
const F=$$('#sectors button');F.forEach(b=>b.addEventListener('click',()=>{F.forEach(x=>x.setAttribute('aria-pressed',x==b));$$('#cases > li').forEach(l=>l.hidden=!!b.dataset.s&&l.dataset.s!=b.dataset.s);flow()}));
const mark=()=>document.documentElement.classList.toggle('past',scrollY>innerHeight*.6);
addEventListener('scroll',()=>{flow();mark()},{passive:true});addEventListener('resize',()=>{flow();mark()});flow();mark();

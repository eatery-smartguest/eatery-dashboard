// Run: node tests/forecast.test.js   (forecast range and statistical unusual days)
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const block=n=>src.match(new RegExp('/\\*'+n+'\\*/([\\s\\S]*?)/\\*/'+n+'\\*/'))[1];
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WK=['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];
const f=n=>String(Math.round(n)),pct=(a,b)=>b?a/b*100:0,key=(y,m)=>y*100+m;
const L=new Function('MN','WK','wkIdx','f','pct','short','key','idxOf','lbl',block('INS')+block('LOGIC')+';return {outlook,unusualDays}')(MN,WK,()=>0,f,pct,f,key,{},()=>'');
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const days=[]; for(let t=Date.UTC(2025,6,1);t<=Date.UTC(2025,11,10);t+=864e5){const d=new Date(t),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,wd=d.getUTCDay()||7;
  days.push({y,m,d:d.getUTCDate(),wd,total:(wd===5?2000:1000)*(0.85+0.3*rnd()),guests:10})}
const o=L.outlook([{y:2025,m:12,total:0,part:true}],days,{});
assert(o.lo!=null&&o.lo<=o.forecast&&o.forecast<=o.hi,'range brackets the forecast');
assert(o.hi/o.lo<1.3,'range is not absurdly wide for steady data');
assert.strictEqual(o.season,null);
const few=L.outlook([{y:2025,m:12,total:0,part:true}],days.slice(-20),{}); assert.strictEqual(few.lo,null,'no range without enough history');
// a normal noisy day is not flagged, a collapse is
const d2=days.map(x=>({...x})); const nov=d2.filter(x=>x.m===11); assert.strictEqual(L.unusualDays(d2,2025,11).length,0,'normal noise not flagged');
nov[14].total*=0.3; const U=L.unusualDays(d2,2025,11); assert.strictEqual(U.length,1); assert.strictEqual(U[0].d,nov[14].d);
console.log('FORECAST OK');

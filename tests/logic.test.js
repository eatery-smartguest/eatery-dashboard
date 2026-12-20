// Run: node tests/logic.test.js   (alerts, month outlook, patterns, summary)
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const block=n=>src.match(new RegExp('/\\*'+n+'\\*/([\\s\\S]*?)/\\*/'+n+'\\*/'))[1];
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WK=['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];
const f=n=>Math.round(n).toLocaleString('en-US'),pct=(a,b)=>b?a/b*100:0,short=v=>String(Math.round(v)),key=(y,m)=>y*100+m;
const mk=(months)=>{const idxOf={};months.forEach((r,i)=>idxOf[key(r.y,r.m)]=i);
  return new Function('MN','WK','wkIdx','f','pct','short','key','idxOf','lbl',block('INS')+block('LOGIC')+';return {insights,alerts,outlook,patterns,summary,yearOutlook,payChecks,topInsights,targetShare,bridge,unusualDays,seasonIn,pacing,calendarWeeks}')
   (MN,WK,w=>(w+1)%7,f,pct,short,key,idxOf,r=>MN[r.m-1]+' '+r.y);};
const wdOf=(y,m,d)=>new Date(Date.UTC(y,m-1,d)).getUTCDay()||7;
const run=(y,m,from,to,fn)=>{const o=[];for(let d=from;d<=to;d++)o.push({y,m,d,wd:wdOf(y,m,d),...fn(d)});return o};
const rec=(y,m,days)=>({y,m,total:days.reduce((s,x)=>s+x.total,0),guests:days.reduce((s,x)=>s+x.guests,0),visa:0,cash:0,insta:null,part:false});

// Oct 2026 flat 100/day, 10 guests. Nov: 100/day for days 1-2.
const oct=run(2026,10,1,31,()=>({total:100,guests:10}));
const nov=run(2026,11,1,2,()=>({total:100,guests:10}));
let months=[rec(2026,10,oct),{...rec(2026,11,nov),part:true}], days=[...oct,...nov], L=mk(months);

// forecast: 2 days done at 100, 28 left at the usual 100 => 3000; target 4000 => (4000-200)/28 a day
let o=L.outlook(months,days,{202611:4000});
assert.strictEqual(o.kind,'open'); assert.strictEqual(Math.round(o.forecast),3000); assert.strictEqual(o.hit,false);
assert(Math.abs(o.need-(4000-200)/28)<1e-9,'needed per day'); assert.strictEqual(L.outlook(months,days,{}).target,null);
// a finished month only reports when it has a target
const done=L.outlook([months[0]],oct,{202610:3000}); assert.strictEqual(done.kind,'done'); assert.strictEqual(Math.round(done.pct),103);
assert.strictEqual(L.outlook([months[0]],oct,{}),null);

// alerts: normal days are quiet; a collapsed latest day is flagged
assert.strictEqual(L.alerts(months,days)[0][1],'Nothing unusual');
const bad=[...oct.slice(0,-1),{...oct[30],total:30,guests:3}]; const a=L.alerts([months[0]],bad);
assert(a.some(x=>x[0]==='bad'&&/below a usual/.test(x[1])),'low day flagged'); assert(a.some(x=>/fewer guests/.test(x[1])),'low guests flagged');

// patterns: best/worst days, weekdays, no NaN anywhere
const mixed=run(2026,10,1,31,d=>({total:100+d,guests:10})); const P=mk([rec(2026,10,mixed)]).patterns([rec(2026,10,mixed)],mixed);
assert.strictEqual(P.top[0].total,131); assert.strictEqual(P.bottom[0].total,101); assert.strictEqual(P.wdAll.length,7);
assert(!/NaN|undefined/.test(JSON.stringify(P)),'no NaN');

// summary: readable text with the figures in it
const t=L.summary(months,days,0,o,L.alerts(months,days)); assert(/Sales 3,100 EGP/.test(t)&&/forecast 3,000 EGP/.test(t)&&/target 4,000 EGP/.test(t),t);
// year outlook: 2025 = 100/month; 2026 Jan-Oct = 110/month (+10%) => 1100 + 2 x 110 = 1320
const yr=[];for(let m=1;m<=12;m++)yr.push({y:2025,m,total:100,guests:10,visa:0,cash:0,insta:null,part:false});
for(let m=1;m<=10;m++)yr.push({y:2026,m,total:110,guests:10,visa:0,cash:0,insta:null,part:false});
const yo=mk(yr).yearOutlook(yr); assert.strictEqual(Math.round(yo.est),1320); assert.strictEqual(Math.round(yo.growth),10);
assert.strictEqual(mk(yr).yearOutlook(yr.slice(0,12)),null,'complete year has no outlook');
// payment checks: only meaningful gaps (over 1,000), biggest first; before Instapay started (22 Apr 2025) any gap counts
const pd=[{y:2026,m:1,d:1,wd:4,total:1000,guests:1,visa:600,cash:400,insta:0},{y:2026,m:1,d:2,wd:5,total:100000,guests:1,visa:50000,cash:10000,insta:0},
  {y:2026,m:1,d:3,wd:6,total:10000,guests:1,visa:60000,cash:0,insta:0},{y:2024,m:1,d:4,wd:4,total:9000,guests:1,visa:5000,cash:2000,insta:null}];
assert.deepStrictEqual(L.payChecks(pd).map(x=>Math.round(x.gap)),[-50000,40000,2000]);
const yd=[];yr.forEach(r=>{const n=new Date(Date.UTC(r.y,r.m,0)).getUTCDate();yd.push(...run(r.y,r.m,1,n,()=>({total:r.total/n,guests:1,visa:null,cash:null,insta:null})))});
const ti=mk(yr).topInsights(yr,yd); assert(ti.length>=3&&!/NaN|undefined/.test(JSON.stringify(ti)),JSON.stringify(ti));
assert(/2026 is heading for about 1320 EGP/.test(ti[0][1]),ti[0][1]);
// Targets: the month, and the year up to that month (a year target is month 0)
const tm=[{y:2026,m:1,total:100,guests:1,part:false},{y:2026,m:2,total:200,guests:1,part:false},{y:2026,m:3,total:50,guests:1,part:true}];
const ts=mk(tm).targetShare;
let T=ts(tm,{202603:200,202600:1000},2);
assert.strictEqual(T.month.achieved,50);assert.strictEqual(T.month.remaining,150);assert.strictEqual(Math.round(T.month.pct),25);assert.strictEqual(T.part,true);
assert.strictEqual(T.year.achieved,350);assert.strictEqual(T.year.remaining,650);assert.strictEqual(Math.round(T.year.pct),35);
T=ts(tm,{202602:150},1);assert.strictEqual(T.month.over,50);assert.strictEqual(T.month.remaining,0);assert.strictEqual(T.year,null,'no year target');
T=ts(tm,{},0);assert.strictEqual(T.month,null);assert.strictEqual(T.year,null);
T=ts(tm,{202600:1000},1);assert.strictEqual(T.year.achieved,300,'year counts only up to the selected month');
console.log('LOGIC OK');

// growth bridge: guest effect + check effect add up exactly; a running month meets the same weekdays (364 days back), not a full month
{
  const a=run(2025,10,1,31,()=>({total:100,guests:10})), b=run(2026,10,1,31,()=>({total:180,guests:12}));
  const ms=[rec(2025,10,a),rec(2026,10,b)], Lb=mk(ms), B=Lb.bridge(ms,[...a,...b],1);
  assert.strictEqual(B.diff,2480); assert(Math.abs(B.guestEff+B.checkEff-B.diff)<1e-6,'bridge adds up');
  assert(B.guestEff>0&&B.checkEff>0); assert.strictEqual(Lb.bridge(ms,[...a,...b],0),null,'no earlier year');
  // running Nov 2026, 7 days: compared with the 7 days 364 days before, not with all of Nov 2025
  const n25=run(2025,11,1,30,()=>({total:100,guests:10})), n26=run(2026,11,1,7,()=>({total:140,guests:10}));
  const mm=[rec(2025,11,n25),{...rec(2026,11,n26),part:true}], Bp=mk(mm).bridge(mm,[...n25,...n26],1);
  assert.strictEqual(Bp.n,7); assert.strictEqual(Bp.T0,700); assert.strictEqual(Bp.T1,980); assert(!/NaN/.test(JSON.stringify(Bp)));
  // a running month is never compared with the full month in the key insights
  assert(!mk(mm).insights(mm,[...n25,...n26],1).some(x=>/Vs Nov 2025/.test(x[1])),'no part-vs-full insight');
}
// unusual days: one collapsed Friday is flagged, normal days are not
{
  const d=run(2026,10,1,31,()=>({total:100,guests:10})); d[30]={...d[30],total:20};
  const U=mk([rec(2026,10,d)]).unusualDays(d,2026,10); assert.strictEqual(U.length,1); assert.strictEqual(U[0].d,31); assert(U[0].dev<-.7);
  assert.strictEqual(mk([rec(2026,10,oct)]).unusualDays(oct,2026,10).length,0);
}
// seasons: Ramadan 2026 starts 19 Feb (Dar al-Ifta); Eid al-Fitr 20-22 Mar; May has Eid al-Adha; November has none
{
  const S=mk([rec(2026,10,oct)]).seasonIn; assert.deepStrictEqual(S(2026,2),[{name:'Ramadan',from:19,to:28}]);
  assert.deepStrictEqual(S(2026,3).map(x=>x.name),['Ramadan','Eid al-Fitr']); assert.strictEqual(S(2026,11).length,0);
  assert.strictEqual(S(2026,5)[0].name,'Eid al-Adha');
}
console.log('analyst additions ok');

// pace to target: running total, straight target line, forecast joins at the last real day
{
  const d=run(2026,11,1,10,()=>({total:100,guests:10})), ms=[{...rec(2026,11,d),part:true}], P=mk(ms).pacing(d,2026,11,3000);
  assert.strictEqual(P.dim,30); assert.strictEqual(P.lastD,10); assert.strictEqual(P.soFar,1000); assert.strictEqual(Math.round(P.line[29]),3000);
  assert.strictEqual(P.actual[9],1000); assert.strictEqual(P.actual[10],null); assert.strictEqual(P.forecast[9],1000); assert.strictEqual(Math.round(P.forecast[29]),3000);
  assert.strictEqual(P.forecast[0],null); assert.strictEqual(Math.round(P.gap),0); assert(P.gap<=1e-9&&P.gap>=-1e-9);
  assert.strictEqual(mk(ms).pacing(d,2026,11,0),null,'no target, no pace');
  const full=run(2026,10,1,31,()=>({total:100,guests:10})), F=mk([rec(2026,10,full)]).pacing(full,2026,10,3000);
  assert(F.forecast.every(v=>v===null)&&F.end===3100,'a finished month has no forecast');
}
// calendar: Saturday-first weeks. 1 Nov 2026 is a Sunday, so one empty cell comes first
{
  const d=run(2026,11,1,3,d=>({total:d*100,guests:5})), C=mk([rec(2026,11,d)]).calendarWeeks(d,2026,11);
  assert.strictEqual(C.weeks[0][0],null); assert.strictEqual(C.weeks[0][1].d,1); assert.strictEqual(C.weeks.length,5); assert(C.weeks.every(w=>w.length===7));
  assert.strictEqual(C.weeks.flat().filter(Boolean).length,30); assert.strictEqual(C.max,300); assert.strictEqual(C.min,100);
  assert.strictEqual(C.weeks[0][4].total,null,'a day without data stays empty');
}
console.log('visual helpers ok');

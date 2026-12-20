// Run: node tests/quality.test.js   (data quality checks)
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const block=n=>src.match(new RegExp('/\\*'+n+'\\*/([\\s\\S]*?)/\\*/'+n+'\\*/'))[1];
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WK=['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];
const L=new Function('MN','WK','wkIdx','f','pct','short','key','idxOf','lbl',block('INS')+block('LOGIC')+';return {dataQuality}')(MN,WK,()=>0,String,()=>0,String,()=>0,{},()=>'');
const mk=(d,total,guests,visa=null,cash=null,insta=null)=>({y:2026,m:10,d,wd:1,total,guests,visa,cash,insta});
const days=[]; for(let d=1;d<=20;d++) days.push(mk(d,1000+d*7,10+d%3,500,500+d*7,0));
let Q=L.dataQuality(days); assert.deepStrictEqual([Q.missing.length,Q.zero.length,Q.repeat.length,Q.odd.length,Q.pay],[0,0,0,0,0],'clean data');
const bad=days.filter(x=>x.d!==8&&x.d!==9); bad[10].total=0; // day 12 zero, days 8-9 missing
bad[14]={...bad[13],d:bad[14].d};   // repeated figures
bad[17].total*=5;                    // odd check
bad[3].cash=0;                       // payment gap
Q=L.dataQuality(bad); assert.strictEqual(Q.missing.length,1); assert.strictEqual(Q.missing[0].n,2);
assert.strictEqual(Q.zero.length,1); assert.strictEqual(Q.repeat.length,1); assert.strictEqual(Q.odd.length,1); assert(Q.pay>=1);
console.log('QUALITY OK');
// before the first Instapay day (22 Apr 2025) a positive gap with an empty Instapay cell is a real error; after it, only with a value recorded
{const L2=new Function('MN','WK','wkIdx','f','pct','short','key','idxOf','lbl',block('INS')+block('LOGIC')+';return {payChecks}')(MN,WK,()=>0,String,()=>0,String,()=>0,{},()=>'');
 const day=(y,m,d,insta)=>({y,m,d,wd:1,total:200000,guests:100,visa:100000,cash:50000,insta});
 assert.strictEqual(L2.payChecks([day(2024,2,1,null)]).length,1,'2024 gap flagged');
 assert.strictEqual(L2.payChecks([day(2025,6,1,null)]).length,0,'after start, empty Instapay still tolerated');
 assert.strictEqual(L2.payChecks([day(2025,6,1,0)]).length,1,'after start, recorded 0 and a gap is flagged');
 console.log('QUALITY insta-start OK');}

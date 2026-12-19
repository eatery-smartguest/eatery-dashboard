// Run: node tests/export.test.js   (weekly WhatsApp summary and CSV export)
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const block=n=>src.match(new RegExp('/\\*'+n+'\\*/([\\s\\S]*?)/\\*/'+n+'\\*/'))[1];
const MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WK=['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];
const f=n=>Math.round(n).toLocaleString('en-US');
const L=new Function('MN','WK','wkIdx','f','pct','short','key','idxOf','lbl',block('INS')+block('LOGIC')+';return {weeklySummary,dailyCsv}')(MN,WK,w=>w%7,f,()=>0,f,()=>0,{},()=>'');
const days=[]; for(let d=1;d<=20;d++) days.push({y:2026,m:10,d,wd:(d%7)+1,total:d<=13?1000:2000,guests:10,visa:500,cash:500,insta:null});
assert.strictEqual(L.weeklySummary(days.slice(0,10),[],{}),null,'needs 14 days');
const w=L.weeklySummary(days,[{y:2026,m:10,total:30000,part:true}],{202610:60000}).split('\n');
assert(w[2].startsWith('Sales 14,000 EGP (+100.0% vs the week before)'),w[2]);
assert(w[3].startsWith('Guests 70 (0.0%')||w[3].includes('(+0.0%')||w[3].includes('(−0.0%'),w[3]);
assert(w[w.length-1].includes('50% of the 60,000 EGP target'),w[w.length-1]);
const c=L.dailyCsv(days.slice(0,2)).split('\r\n'); assert(c[0].startsWith('\ufeffDate,Weekday,Sales'),'BOM and header'); assert.strictEqual(c[1].split(',')[0],'2026-10-01'); assert.strictEqual(c[1].split(',')[4],'100'); assert.strictEqual(c.length,3);
console.log('EXPORT OK');

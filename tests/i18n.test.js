// Run: node tests/i18n.test.js   (Arabic translation rules)
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const blk=src.match(/\/\*I18N\*\/([\s\S]*?)\/\*\/I18N\*\//)[1];
const I=new Function('localStorage','document',blk+';return I18N')({getItem:()=>'ar'},{});
const clean=s=>s.replace(/[\u2066\u2069]/g,'');
const t=s=>clean(I.tr(s));
assert.strictEqual(t('Overview'),'نظرة عامة');
assert.strictEqual(t('Sales up 1.9%'),'المبيعات ارتفعت 1.9%');
assert.strictEqual(t('Sat 4 Oct 2026'),'السبت 4 أكتوبر 2026');
assert.strictEqual(t('9.4M vs 9.2M EGP last month'),'9.4 مليون مقابل 9.2 مليون جنيه في الشهر الماضي');
assert.ok(t('<b>Oct 2026</b> sales rose <b>1.9%</b> (+175,487 EGP) compared with Sep 2026.').includes('ارتفعت بنسبة'));
assert.ok(t('Fri and Sat bring 42% of sales').includes('42%'));
assert.strictEqual(t('9,453'),'9,453');                 // numbers alone are left as they are
assert.strictEqual(I.tr(I.tr('Cash')),I.tr('Cash'));    // translating twice changes nothing
// number marks are kept together inside right-to-left text
assert.ok(I.tr('Sales up 1.9%').includes('\u20661.9%\u2069'));
console.log('I18N OK');

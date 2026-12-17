// Offline regression checks. From the project directory run "node verify.mjs".
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import vm from 'node:vm';
const html=readFileSync(new URL("index.html",import.meta.url),'utf8');
assert.ok(/^<!doctype html>/i.test(html));
assert.doesNotMatch(html,/<script\b[^>]*\bsrc=|<link[^>]*stylesheet|\bfetch\s*\(|XMLHttpRequest|https?:\/\/(?!www.w3.org\/2000\/svg)/i);
assert.doesNotMatch(html,/\bis_synthetic["']?\s*:\s*false/);
const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
for(const src of scripts)new vm.Script(src);
const engine=scripts.at(-1).split("const dlg=$('dialog');")[0];
const t=`
reset();
assert.equal(behavior.length,1260);assert.equal(feedback.length,300);
for(const w of demoW){
 const chunk=behavior.filter(r=>r.country===w.country&&r.feature===w.feature&&inRange(r,w.week_start,shift(w.week_start,6)));
 assert.equal(chunk.length,7);
 assert.deepEqual(cohort(chunk,w.week_start,shift(w.week_start,6)).n,keys.map(k=>w[k]));
}
let g=groups();assert.equal(g.list.length,15);assert.equal(g.alerts.length,16);assert.equal(g.queue.length,7);
let d=diagnosis(g);assert.equal(d.x.g.c,'Russia');assert.equal(d.x.g.f,'Translation');
assert.equal(pct(d.x.v),'34.3%');assert.equal(pct(d.x.old),'48.1%');assert.equal(Math.round(d.x.loss),549);
assert.equal(d.src.length,4);assert.equal(profile(d.src).unique,1);
for(const language of ['zh','en']){
 lang=language;
 for(const c of ['All',...countries])for(const f of ['All',...features])for(let i=0;i<3;i++){
  market=c;feature=f;step=i;
  const g=groups(),rr=reviews(),p=profile(rr);
  const pages=[overview(g,rr,p),reviewPage(rr,p),behaviorPage(g),diagnosisPage(g)];
  for(const pageText of pages){assert.ok(pageText.length>25);assert.doesNotMatch(pageText,/NaN|undefined|Infinity/)}
 }
}
lang='zh';reset();market='Japan';feature=sp;
assert.equal(pct(groups().priority.v),'44.3%');
start=end;assert.equal(groups().days,1);assert.equal(groups().ps,'2026-11-28');
assert.equal(reviews().length,1);
assert.deepEqual(classify({review_text:'Мне сложно найти собеседника с похожими интересами.'}).tags,[mt]);
assert.deepEqual(classify({review_text:'翻译和语音房'}).tags,[tr,vr]);
assert.ok(classify({review_text:'最初の練習のあと、次に何をすればいいかわかりません。'}).score>0);
assert.equal(classify({review_text:'???'}).tags.length,0);
assert.equal(rate(2,0),null);
const testF='review_id,date,country,language,rating,review_text\\n1,2024-02-29,RU,ru,2,"Перевод, ""test""\\nневерный"';
const testB='date,country,feature,exposures,clicks,activations,d7_returned,as_of\\n2024-02-28,Russia,Translation,800,200,100,33,2024-03-12\\n2024-02-29,Russia,Translation,850,200,94,30,2024-03-12';
assert.throws(()=>validate(parseCSV(testF.replace('2024-02-29','2023-02-29')),0));
assert.throws(()=>validate(parseCSV(testB.replace('850','50')),1));
assert.throws(()=>validate(parseCSV(testB.replace('02-29','02-28')),1));
assert.throws(()=>parseCSV('a,b\\n"broken'));
reset();importRows(validate(parseCSV(testF),0),0,'review.csv');
assert.equal(behavior.length,0);assert.equal(diagnosis(groups()).joint,false);
assert.equal(feedback[0].country,'Russia');assert.equal(feedback[0].review_text,'Перевод, "test"\\nневерный');
importRows(validate(parseCSV(testB),1),1,'events.csv');
assert.equal(diagnosis(groups()).joint,true);
start=end;assert.equal(groups().queue.length,1);assert.equal(Math.round(groups().queue[0].loss),6);
behavior[1].as_of='2024-03-01';assert.equal(groups().list[0].a.rates[2],null);
behavior[1].clicks=99;assert.equal(groups().queue.length,0);
start='2024-02-20';assert.equal(groups().alerts.length,0);
feedback[0].date='2024-02-22';assert.equal(diagnosis(groups()).joint,false);
reset();importRows(validate(parseCSV(testB),1),1,'events.csv');
assert.equal(feedback.length,0);assert.equal(diagnosis(groups()).joint,false);
assert.ok(!reviewPage([],profile([])).includes('undefined'));
assert.equal(esc('<b>'),'&lt;b&gt;');
`;
vm.runInNewContext(engine+t,{window:{innerWidth:1280},assert});
console.log('PASS: static entry, weekly totals, 576 page renders, comparison gates, languages, labels, CSV, and evidence isolation.');

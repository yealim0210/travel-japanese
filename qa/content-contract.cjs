const assert=require('node:assert/strict');
const {build,load}=require('../tools/build-content.cjs');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..','content');
const read=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8'));
const packs=fs.readdirSync(root).filter(n=>n.endsWith('.json')&&n!=='curriculum.json').map(read);
const cfg=read('curriculum.json'),base=load();
assert.deepEqual([base.data.length,base.listening.length,base.kanjiWords.length,base.kanjiSigns.length,base.variantTurns13.length,base.menu39.length,Object.keys(base.nemoFiles29).length],[107,23,154,16,7,35,203]);
const pack={id:'test-ramen',category:'식당',items:[{id:107,type:'phrase',order:107,phraseOrder:107,cat:'식당',group:'라멘',jp:'ラーメン',kana:'ラーメン',ko:'라멘',kr:'라아멘',audio:'audio/nemo/999.mp3'},{id:'Mtest',type:'menu',order:35,cat:'식당',group:'라멘',jp:'麺',kana:'めん',ko:'면',kr:'멘',ruby:[['麺','めん']],audio:'audio/nemo/998.mp3'}]};
const added=build([...packs,pack],cfg,{checkAudio:false});
assert.equal(added.data.length,108);assert.equal(added.menu39.length,36);
assert(added.phraseGroups23.find(x=>x[0]==='식당')[1].some(([g,ids])=>g==='라멘'&&ids.includes(107)));
assert.equal(added.nemoFiles29['麺'],'audio/nemo/998.mp3');assert.deepEqual(added.rubyMap38['麺'],[['麺','めん']]);
assert.deepEqual(added.data.slice(0,107),base.data);assert.throws(()=>build([...packs,pack,pack],cfg,{checkAudio:false}),/duplicate pack/);
const extra={id:'test-existing-role',category:'식당',items:[{id:'Ltest',type:'listening',order:23,cat:'식당',jp:'テストですか？',kana:'テストですか？',ko:'검수용 직원 발화',audio:'audio/nemo/997.mp3'}]};
const expanded=build([...packs,extra],cfg,{checkAudio:false});
assert.deepEqual(expanded.roles.slice(0,base.roles.length),base.roles);
assert.equal(expanded.roles.flatMap(r=>r[1]).filter(id=>id==='Ltest').length,1);
assert(expanded.roles.some(r=>r[0]==='식당'&&r[1].includes('Ltest')));
for(const id of ["1","bad'ID","constructor",-1,Number.MAX_SAFE_INTEGER+1]){
 const bad=structuredClone(pack);bad.items[0].id=id;
 assert.throws(()=>build([...packs,bad],cfg,{checkAudio:false}),/unsafe content ID/);
}
for(const id of ["L'bad","__proto__","constructor",23]){
 const bad=structuredClone(extra);bad.items[0].id=id;
 assert.throws(()=>build([...packs,bad],cfg,{checkAudio:false}),/unsafe content ID/);
}
const unchanged=JSON.stringify(cfg);build([...packs,extra],cfg,{checkAudio:false});assert.equal(JSON.stringify(cfg),unchanged);
console.log('Content contract and synthetic expansion verified');

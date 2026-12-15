const assert=require('node:assert/strict');
const {build,load}=require('../tools/build-content.cjs');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..','content');
const read=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8'));
const packs=fs.readdirSync(root).filter(n=>n.endsWith('.json')&&n!=='curriculum.json').map(read);
const cfg=read('curriculum.json'),base=load();
const items=packs.flatMap(p=>p.items);
const next=t=>Math.max(-1,...items.filter(x=>x.type===t).map(x=>x.order))+1;
const nextId=Math.max(-1,...base.data.map(x=>x.id))+1;
const fresh=t=>`QA_${t}_${nextId}`;
const counts=[['phrase',base.data],['listening',base.listening],['kanji',base.kanjiWords],['sign',base.kanjiSigns],['variant',base.variantTurns13],['menu',base.menu39]];
for(const [type,rows] of counts)assert.equal(rows.length,items.filter(x=>x.type===type).length);
assert(counts.every(([,rows],i)=>rows.length>=[107,23,154,16,7,35][i]));
const pack={id:'test-ramen',category:'식당',items:[{id:nextId,type:'phrase',order:next('phrase'),phraseOrder:Math.max(-1,...items.filter(x=>x.type==='phrase').map(x=>x.phraseOrder))+1,cat:'식당',group:'라멘',jp:'テストラーメン',kana:'テストラーメン',ko:'라멘',kr:'라아멘',audio:'audio/nemo/999.mp3'},{id:fresh('menu'),type:'menu',order:next('menu'),cat:'식당',group:'라멘',jp:'麺',kana:'めん',ko:'면',kr:'멘',ruby:[['麺','めん']],audio:'audio/nemo-generated/0123456789abcdef01234567.mp3',audioReading:'めん',audioSpeaker:10005}]};
const added=build([...packs,pack],cfg,{checkAudio:false});
assert.equal(added.data.length,base.data.length+1);assert.equal(added.menu39.length,base.menu39.length+1);
assert(added.phraseGroups23.find(x=>x[0]==='식당')[1].some(([g,ids])=>g==='라멘'&&ids.includes(nextId)));
assert.equal(added.nemoFiles29['麺'],'audio/nemo-generated/0123456789abcdef01234567.mp3');assert(!Object.hasOwn(added.menu39.at(-1),'audioReading'));assert(!Object.hasOwn(added.menu39.at(-1),'audioSpeaker'));assert.deepEqual(added.rubyMap38['麺'],[['麺','めん']]);
assert.deepEqual(added.data.slice(0,base.data.length),base.data);assert.throws(()=>build([...packs,pack,pack],cfg,{checkAudio:false}),/duplicate pack/);
const extra={id:'test-existing-role',category:'식당',items:[{id:fresh('listen'),type:'listening',order:next('listening'),cat:'식당',jp:'テストですか？',kana:'テストですか？',ko:'검수용 직원 발화',audio:'audio/nemo/997.mp3'}]};
const expanded=build([...packs,extra],cfg,{checkAudio:false});
for(const [label,ids] of base.roles)assert(ids.every(id=>expanded.roles.find(r=>r[0]===label)[1].includes(id)));
assert.equal(expanded.roles.flatMap(r=>r[1]).filter(id=>id===fresh('listen')).length,1);
assert(expanded.roles.some(r=>r[0]==='식당'&&r[1].includes(fresh('listen'))));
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

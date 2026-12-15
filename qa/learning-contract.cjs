const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../core/learning.js'),'utf8');
const {gradeRecord40,effectiveRating40,dailyLimit40}=new Function(source+'\nreturn {gradeRecord40,effectiveRating40,dailyLimit40}')();
const date=(n=0)=>'date:'+n,intervals=[1,1,3,7,14,28];
function legacy(old,n,policy,diag){
 if(policy==='retry')return {...old,level:n===2?Math.max(1,old.level):0,due:date(1)};
 let level,days;
 if(policy==='recall'){level=n===0?0:n===1?Math.max(1,old.level):Math.min(5,old.level+1);days=n===2?intervals[level]:1}
 else if(policy==='review'){level=n===2?Math.min(5,old.level+1):n===1?Math.min(1,old.level):0;days=n===2?intervals[level]:1}
 else if(policy==='kanji'){level=n===0?0:n===1?Math.min(old.level,1):Math.min(5,old.level+1);if(diag&&n===2)level=Math.max(level,2);days=n<2?1:intervals[level]}
 else{level=n===2?Math.min(5,old.level+1):0;days=1}
 return {...old,level,attempts:old.attempts+1,correct:old.correct+(n===2?1:0),due:date(days),...(['recall','review','lesson'].includes(policy)?{last:date()}: {})}
}
let count=0;
for(let level=0;level<=5;level++)for(let n=0;n<=2;n++)for(const policy of ['recall','review','kanji','lesson','lessonWord','retry'])for(const diag of [false,true]){
 const old={level,attempts:8,correct:3,custom:'keep',last:'original',due:'previous'},snapshot=JSON.stringify(old);
 assert.deepEqual(gradeRecord40(old,n,policy,date,diag),legacy(old,n,policy,diag));assert.equal(JSON.stringify(old),snapshot);count++;
}
assert.equal(gradeRecord40(null,2,'retry',date),null);
assert.equal(effectiveRating40(2,true),1);assert.equal(effectiveRating40(1,true),1);assert.equal(effectiveRating40(2,false),2);
for(const [minutes,base] of [[15,3],[30,5],[60,8]]){assert.equal(dailyLimit40(minutes,[]),base);assert.equal(dailyLimit40(minutes,[{total:10,correct:5}]),Math.max(2,base-2));assert.equal(dailyLimit40(minutes,[{total:10,correct:9}]),base+1)}
console.log('Learning policy equivalence: '+count+' cases passed');

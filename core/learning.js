// Pure learning policies: retain V39 schedule and accounting semantics.
const reviewIntervals40=Object.freeze([1,1,3,7,14,28]);
function gradeRecord40(previous,n,policy,date,diagnostic=false){
 const old=previous||{level:0,attempts:0,correct:0};
 if(![0,1,2].includes(n))throw new RangeError('invalid rating');
 if(policy==='retry')return previous?{...old,level:n===2?Math.max(1,old.level):0,due:date(1)}:null;
 if(!['recall','review','kanji','lesson','lessonWord'].includes(policy))throw new RangeError('invalid policy');
 let level=n===2?Math.min(5,old.level+1):n===1?(policy==='recall'?Math.max(1,old.level):['review','kanji'].includes(policy)?Math.min(1,old.level):0):0;
 if(policy==='kanji'&&diagnostic&&n===2)level=Math.max(level,2);
 const days=n===2&&['recall','review','kanji'].includes(policy)?reviewIntervals40[level]:1;
 return {...old,level,attempts:old.attempts+1,correct:old.correct+(n===2?1:0),due:date(days),...(['recall','review','lesson'].includes(policy)?{last:date(0)}:{})};
}
function effectiveRating40(n,hint){return n===2&&hint?1:n}
function dailyLimit40(minutes,history){
 const log=Array.isArray(history)?history.slice(-3):[];
 const total=log.reduce((a,b)=>a+(Number(b.total)||0),0),correct=log.reduce((a,b)=>a+(Number(b.correct)||0),0);
 const p=total?correct/total:null,base=minutes===15?3:minutes===60?8:5;
 return Math.max(2,Math.min(10,base+(p===null?0:p<.6?-2:p>=.85?1:0)));
}

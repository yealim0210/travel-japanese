// Storage adapter: preserve the V39 key, fields and backup format.
const key='travelJapanese40_v1';
const defaultState=()=>({records:{},day:1,minutes:30,diagnosed:false});
function readProgress(){try{const x=JSON.parse(localStorage.getItem(key));if(x&&x.records)return {state:{...defaultState(),...x},legacy:!Object.hasOwn(x,'onboarding36')}}catch(e){}return {state:defaultState(),legacy:false}}
function writeProgress(value){try{localStorage.setItem(key,JSON.stringify(value))}catch(e){alert('저장할 수 없습니다. 진도 내보내기를 이용하세요.')}}
function validProgressRecord(r){return !!r&&Number.isInteger(r.level)&&r.level>=0&&r.level<=5&&Number.isInteger(r.attempts)&&r.attempts>=0&&Number.isInteger(r.correct)&&r.correct>=0&&r.correct<=r.attempts&&/^\d{4}-\d{2}-\d{2}$/.test(r.due)}
function validateProgress(x,phraseIds,wordIds){
 if(!x||!x.records||typeof x.records!=='object'||Array.isArray(x.records)||!Number.isInteger(x.day)||x.day<1||x.day>40||![15,30,60].includes(x.minutes))throw Error('invalid progress');
 for(const [id,r] of Object.entries(x.records))if(!phraseIds.has(id)||!validProgressRecord(r))throw Error('invalid record');
 if(x.kanjiRecords!==undefined){if(!x.kanjiRecords||typeof x.kanjiRecords!=='object'||Array.isArray(x.kanjiRecords))throw Error('invalid kanji records');for(const [id,r] of Object.entries(x.kanjiRecords))if(!wordIds.has(id)||!validProgressRecord(r))throw Error('invalid kanji record')}
 return x;
}
function exportProgress(value){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));a.download='travel-japanese-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

// Storage adapter: preserve the V39 key, fields and backup format.
const key='travelJapanese40_v1';
const defaultState=()=>({records:{},day:1,minutes:30,diagnosed:false});
let progressRecovery40=null;
function readProgress(){
 progressRecovery40=null;
 let raw=null;
 try{
  raw=localStorage.getItem(key);
  if(raw===null)return {state:defaultState(),legacy:false};
  const x=JSON.parse(raw);
  if(!validProgressSettings40(x,true))throw Error('invalid stored settings');
  if(!x||!x.records||typeof x.records!=='object'||Array.isArray(x.records))throw Error('invalid stored records');
  if(x.kanjiRecords!==undefined&&(!x.kanjiRecords||typeof x.kanjiRecords!=='object'||Array.isArray(x.kanjiRecords)))throw Error('invalid stored kanji records');
  if(Object.values(x.records).some(r=>!validProgressRecord(r))||Object.values(x.kanjiRecords||{}).some(r=>!validProgressRecord(r)))throw Error('invalid stored record');
  return {state:{...defaultState(),...x},legacy:!Object.hasOwn(x,'onboarding36')};
 }catch(e){progressRecovery40={raw};return {state:defaultState(),legacy:false}}
}
function writeProgress(value,{recover=false}={}){
 if(progressRecovery40&&!recover)return false;
 try{
  if(progressRecovery40){
   const raw=progressRecovery40.raw;
   if(raw===null||localStorage.getItem(key)!==raw)throw Error('storage changed or unavailable');
   let backupKey=key+'_recovery',i=0;
   while(localStorage.getItem(backupKey)!==null&&localStorage.getItem(backupKey)!==raw){backupKey=key+'_recovery_'+(++i);if(i>100)throw Error('recovery limit')}
   localStorage.setItem(backupKey,raw);
   if(localStorage.getItem(backupKey)!==raw)throw Error('recovery copy failed');
  }
  localStorage.setItem(key,JSON.stringify(value));progressRecovery40=null;return true;
 }catch(e){alert('저장할 수 없습니다. 기존 기록을 보존했습니다. 진도 내보내기를 이용하세요.');return false}
}
function exportRecovery40(){
 if(progressRecovery40?.raw===null||!progressRecovery40)return;
 downloadProgress40(progressRecovery40.raw,'travel-japanese-recovery.txt');
}
function validCalendarDate40(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v}
function validProgressRecord(r){return !!r&&Number.isInteger(r.level)&&r.level>=0&&r.level<=5&&Number.isInteger(r.attempts)&&r.attempts>=0&&Number.isInteger(r.correct)&&r.correct>=0&&r.correct<=r.attempts&&validCalendarDate40(r.due)}
function validProgressSettings40(x,legacy=false){
 if(!x||typeof x!=='object'||Array.isArray(x))return false;
 return (legacy&&!Object.hasOwn(x,'day')||Number.isInteger(x.day)&&x.day>=1&&x.day<=40)
 &&(legacy&&!Object.hasOwn(x,'minutes')||[15,30,60].includes(x.minutes))
 &&(!Object.hasOwn(x,'completed15')||Number.isSafeInteger(x.completed15)&&x.completed15>=0&&x.completed15<=40);
}
function validateProgress(x,phraseIds,wordIds){
 if(!x||!x.records||typeof x.records!=='object'||Array.isArray(x.records)||!validProgressSettings40(x))throw Error('invalid progress');
 for(const [id,r] of Object.entries(x.records))if(!phraseIds.has(id)||!validProgressRecord(r))throw Error('invalid record');
 if(x.kanjiRecords!==undefined){if(!x.kanjiRecords||typeof x.kanjiRecords!=='object'||Array.isArray(x.kanjiRecords))throw Error('invalid kanji records');for(const [id,r] of Object.entries(x.kanjiRecords))if(!wordIds.has(id)||!validProgressRecord(r))throw Error('invalid kanji record')}
 return x;
}
function downloadProgress40(raw,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([raw],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportProgress(value){downloadProgress40(JSON.stringify(value),'travel-japanese-progress.json')}

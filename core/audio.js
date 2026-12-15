// Single audio controller. MP3 first, browser Japanese speech fallback.
let speechToken14=0,activeSpeech14=null,nemoAudio29=null,nemoClick29=null;
document.addEventListener('click',e=>{const b=e.target.closest?.('button[onclick^="audio("],button[onclick^="say("]');if(b){nemoClick29=b.getAttribute('onclick');queueMicrotask(()=>{nemoClick29=null})}},true);
function audioStatus14(message){
 const status=document.getElementById('audioStatus14');if(status)status.textContent=message;
 document.querySelectorAll('button[data-audio14]').forEach(b=>b.setAttribute('aria-pressed',activeSpeech14===b.getAttribute('onclick')?'true':'false'));
 view.querySelectorAll('[data-audio-icon26]').forEach(syncSpeaker26);
}
function stopSpeech14(){
 const a=nemoAudio29;nemoAudio29=null;speechToken14++;activeSpeech14=null;
 if(a){a.onended=null;a.onerror=null;a.onplaying=null;a.pause();a.removeAttribute('src');a.load()}
 if('speechSynthesis' in window)window.speechSynthesis.cancel();
 audioStatus14('');
}
function speechFallback40(value,slow,trigger){
 if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){audioStatus14('이 기기는 음성 합성을 지원하지 않습니다.');return}
 const token=++speechToken14,u=new SpeechSynthesisUtterance(value);activeSpeech14=trigger;
 u.lang='ja-JP';u.rate=slow?.75:.95;
 const voice=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('ja'));if(voice)u.voice=voice;
 audioStatus14('음성 준비 중…');
 u.onstart=()=>{if(token===speechToken14)audioStatus14('재생 중 · 같은 버튼으로 정지')};
 u.onend=()=>{if(token===speechToken14){activeSpeech14=null;audioStatus14('재생 완료')}};
 u.onerror=()=>{if(token===speechToken14){activeSpeech14=null;audioStatus14('재생 실패 · 기기의 일본어 음성을 확인하세요.')}};
 try{window.speechSynthesis.speak(u)}catch(e){activeSpeech14=null;audioStatus14('재생 실패 · 일본어 음성 설정을 확인하세요.')}
}
function say(value,slow=false){
 const trigger=nemoClick29||document.activeElement?.getAttribute?.('onclick')||null;
 if(activeSpeech14&&trigger===activeSpeech14){stopSpeech14();return}
 stopTone22();stopSpeech14();
 const file=Object.hasOwn(nemoFiles29,value)?nemoFiles29[value]:null;
 if(!file){speechFallback40(value,slow,trigger);return}
 const token=++speechToken14,a=new Audio(file);nemoAudio29=a;activeSpeech14=trigger||'nemo';a.preload='none';a.playbackRate=slow?.75/.95:1;a.preservesPitch=true;
 audioStatus14('음성 준비 중…');
 const valid=()=>token===speechToken14&&nemoAudio29===a;
 const fail=()=>{if(!valid())return;stopSpeech14();speechFallback40(value,slow,trigger)};
 a.onplaying=()=>{if(valid())audioStatus14('재생 중 · 같은 버튼으로 정지')};
 a.onended=()=>{if(valid()){nemoAudio29=null;activeSpeech14=null;audioStatus14('재생 완료')}};
 a.onerror=fail;
 try{const p=a.play();if(p&&p.catch)p.catch(fail)}catch(e){fail()}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(nemoAudio29||activeSpeech14))stopSpeech14()});

const {test,expect}=require('@playwright/test');
const key='travelJapanese40_v1';
const baseline=require('../tools/build-content.cjs').load();
const live='https://yealim0210.github.io/travel-japanese/';
test.beforeEach(async({page})=>{page.setDefaultTimeout(8000);page.on('dialog',d=>d.accept());});
async function screenshot(page,info,name){await page.screenshot({path:info.outputPath(name+'.png'),fullPage:true});}
async function open(page){await page.goto('/index.html',{waitUntil:'domcontentloaded'});if(await page.getByRole('button',{name:'둘러보기',exact:true}).isVisible())await page.getByRole('button',{name:'둘러보기',exact:true}).click();await expect(page.locator('#view')).toContainText('학습');}
async function layout(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await expect(page.locator('#nav button')).toHaveCount(5);const bad=await page.locator('#nav button').evaluateAll(bs=>bs.filter(b=>b.getBoundingClientRect().height<44||b.getBoundingClientRect().width<44).length);expect(bad).toBe(0);}
test('mobile UI, navigation, JS errors',async({page},info)=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await open(page);await layout(page);await screenshot(page,info,'home');for(const t of ['복습','한자','실전','듣기','AI 튜터','표현집','진도','진단']){await page.evaluate(t=>go(t),t);await expect(page.locator('#view')).not.toBeEmpty();await layout(page);}await screenshot(page,info,'diagnosis');expect(errors).toEqual([]);});
test('lesson, reload, retry, daily limit and legacy records',async({page},info)=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(({key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({records:{94:{level:3,attempts:4,correct:3,due:'2099-01-01',custom:'keep'}},day:1,minutes:30,custom:'keep'}))},{key});await open(page);await page.locator('button[onclick="startLesson()"]').click();await expect(page.locator('#view')).toContainText('새 표현 배우기');await screenshot(page,info,'learn');await page.getByRole('button',{name:'다음',exact:true}).click();await page.reload();await page.getByRole('button',{name:'이어서 학습하기'}).click();expect(await page.evaluate(()=>lessonIndex)).toBe(1);let stages=[];for(let i=0;i<150;i++){const stage=await page.evaluate(()=>lessonStage);if(!stage)break;if(!stages.includes(stage)){stages.push(stage);await screenshot(page,info,stage);}if(stage==='practice'){if(await page.locator('button[onclick="checkPractice13()"]').count()){const order=await page.evaluate(()=>matchedExercise13(lessonItems[lessonIndex]).type==='order');if(order){while(await page.locator('.workbook-choices button:enabled').count())await page.locator('.workbook-choices button:enabled').first().click();}else await page.locator('.workbook-choices button').first().click();await page.getByRole('button',{name:'정답 확인',exact:true}).click();}else await page.locator('.workbook-choices button').first().click();await page.getByRole('button',{name:'다음',exact:true}).click();}else if(['test','retry','wordTest'].includes(stage)){await page.getByRole('button',{name:'정답 확인',exact:true}).click();await page.getByRole('button',{name:stage==='test'&&!(await page.evaluate(()=>lessonIndex))?'아니오':'네',exact:true}).click();}else if(stage==='role'){await page.getByRole('button',{name:'답변 확인'}).click();await page.getByRole('button',{name:'답할 수 있음',exact:true}).click();}else await page.getByRole('button',{name:'다음',exact:true}).click();}await expect(page.locator('#view')).toContainText('오늘의 학습 완료');await screenshot(page,info,'complete');expect(stages).toContain('retry');expect(stages).toContain('wordTest');expect(stages).toContain('role');const result=await page.evaluate(()=>({stored:JSON.parse(localStorage.getItem('travelJapanese40_v1')),remaining:lessonFresh().length,counts:[data.length,listening.length,kanjiWords.length,kanjiSigns.length]}));expect(result.counts).toEqual([baseline.data.length,baseline.listening.length,baseline.kanjiWords.length,baseline.kanjiSigns.length]);expect(result.stored.custom).toBe('keep');expect(result.stored.records[94].custom).toBe('keep');expect(result.stored.lessonDraft).toBeUndefined();expect(result.remaining).toBe(0);expect(errors).toEqual([]);});
test('illustration loading and missing categories',async({page},info)=>{await open(page);const results=[];for(const cat of ['기초','식당','교통','쇼핑','편의점','숙박·공항','디즈니씨']){await page.evaluate(cat=>{view.innerHTML=scene(cat)},cat);const imgs=page.locator('#view img');if(!await imgs.count()){results.push({cat,status:'missing'});continue;}await imgs.first().evaluate(img=>Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,8000))]));results.push({cat,status:await imgs.first().evaluate(img=>img.complete&&img.naturalWidth>0?'loaded':'failed'),url:await imgs.first().getAttribute('src')});await screenshot(page,info,'image-'+results.length);}await info.attach('illustrations',{body:JSON.stringify(results,null,2),contentType:'application/json'});expect(results.filter(x=>x.status!=='loaded'),JSON.stringify(results)).toEqual([]);});
test('public deployment reachability',async({page},info)=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));const response=await page.goto(live,{waitUntil:'domcontentloaded',timeout:30000});expect(response.status()).toBeLessThan(400);if(await page.getByRole('button',{name:'둘러보기',exact:true}).isVisible())await page.getByRole('button',{name:'둘러보기',exact:true}).click();await expect(page.locator('#view')).toContainText('학습');await layout(page);await screenshot(page,info,'public');expect(errors).toEqual([]);});

test('original sprite, removed mascot, phrase mapping and safe hit targets',async({page},info)=>{
 await open(page);
 await expect(page.locator('#mascot')).toHaveCount(0);
 const art=page.locator('#view .art-tile').first();
 await expect(art).toBeVisible();
 const geometry=await art.evaluate(tile=>{const img=tile.querySelector('img'),r=tile.getBoundingClientRect(),i=img.getBoundingClientRect();return {square:Math.abs(r.width-r.height)<1,scale:Math.abs(i.width-3*r.width)<2&&Math.abs(i.height-3*r.height)<2,clip:getComputedStyle(tile).overflow==='hidden',pointer:getComputedStyle(img).pointerEvents,local:new URL(img.src).origin===location.origin}});
 expect(geometry).toEqual({square:true,scale:true,clip:true,pointer:'none',local:true});
 await page.locator('button[onclick="startLesson()"]').click();
 await expect(page.locator('#view')).toContainText('새 표현 배우기');
 const mapping=await page.evaluate(()=>({heat:artTileFor('편의점',{jp:'温めてください。'}),bag:artTileFor('편의점',{jp:'袋をお願いします。'}),restaurant:artTileFor('식당'),hotel:artTileFor('숙박·공항')}));
 expect(mapping).toEqual({heat:4,bag:5,restaurant:1,hotel:6});
 await screenshot(page,info,'original-sprite-lesson');
});
test('illustration network failure does not block learning',async({page})=>{
 await page.route('**/tabi-illustrations*webp',route=>route.abort());
 await open(page);
 await expect(page.locator('#view .art-tile.failed')).toHaveCount(1);
 await page.locator('button[onclick="startLesson()"]').click();
 await expect(page.locator('#view')).toContainText('새 표현 배우기');
 await page.getByRole('button',{name:'다음',exact:true}).click();
 expect(await page.evaluate(()=>lessonIndex)).toBe(1);
});

test('relearning preserves original records and regular draft',async({page})=>{
 await page.addInitScript(({key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({records:{0:{level:4,attempts:5,correct:4,due:'2099-01-01',custom:'keep'}},day:1,minutes:30,custom:'keep'}))},{key});
 await open(page);await page.locator('button[onclick="startLesson()"]').click();await page.getByRole('button',{name:'다음',exact:true}).click();await page.getByRole('button',{name:'학습 종료',exact:true}).click();
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('travelJapanese40_v1')));
 await page.locator('button[onclick="showRelearn()"]').click();await page.locator('button[onclick="beginRelearn(0)"]').click();await page.getByRole('button',{name:'정답 확인',exact:true}).click();await page.getByRole('button',{name:'다음',exact:true}).click();await page.reload();await page.locator('button[onclick="showRelearn()"]').click();await page.locator('button[onclick="beginRelearn(0)"]').click();
 expect(await page.evaluate(()=>reIndex)).toBe(1);
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('travelJapanese40_v1')));
 expect(after.records).toEqual(before.records);expect(after.lessonDraft).toEqual(before.lessonDraft);expect(after.lessonDaily).toEqual(before.lessonDaily);expect(after.custom).toBe('keep');
 await page.getByRole('button',{name:'처음부터'}).click();expect(await page.evaluate(()=>reIndex)).toBe(0);
});
test('scheduled recall first, resume and preserve unknown fields',async({page})=>{
 await page.addInitScript(({key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({records:{0:{level:2,attempts:2,correct:2,due:'2020-01-01',custom:'keep'}},day:1,minutes:30,custom:'keep'}))},{key});
 await open(page);await page.locator('button[onclick="startLesson()"]').click();await expect(page.locator('#view')).toContainText('복습할 표현');
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();await page.reload();await page.getByRole('button',{name:'이어서 학습하기'}).click();await page.getByRole('button',{name:'네',exact:true}).click();await expect(page.locator('#view')).toContainText('새 표현 배우기');
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('travelJapanese40_v1')));expect(saved.records[0].attempts).toBe(3);expect(saved.records[0].custom).toBe('keep');expect(saved.reviewDraft13).toBeUndefined();expect(saved.reviewPlan13.count).toBe(1);
});

test('adaptive exercise checkpoint and independent skill evidence',async({page})=>{
 await open(page);
 await page.evaluate(()=>{lessonItems=[data.find(x=>matchedExercise13(x)?.type==='order')];lessonStage='practice';lessonIndex=0;lessonChoice=null;lessonOptions=[];renderLesson()});
 await page.locator('.workbook-choices button').first().click();
 const selected=await page.evaluate(()=>practiceChosen13.slice());
 await page.reload();await page.getByRole('button',{name:'이어서 학습하기'}).click();
 expect(await page.evaluate(()=>practiceChosen13)).toEqual(selected);
 while(await page.locator('.workbook-choices button:enabled').count())await page.locator('.workbook-choices button:enabled').first().click();
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('travelJapanese40_v1')));
 expect(Object.keys(saved.skills13).length).toBe(1);
 await page.reload();await page.getByRole('button',{name:'이어서 학습하기'}).click();
 await expect(page.locator('.feedback')).toBeVisible();
 expect(await page.evaluate(()=>Object.values(state.skills13)[0].total)).toBe(1);
});
test('variant turns and cumulative assessment',async({page})=>{
 await page.addInitScript(({key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({records:{0:{level:2,attempts:2,correct:2,due:'2099-01-01',custom:'keep'}},day:1,minutes:30}))},{key});
 await open(page);await page.getByRole('button',{name:'내 기록',exact:true}).click();await page.getByRole('button',{name:'종합 테스트'}).click();
 for(let i=0;i<12;i++){if(await page.getByRole('heading',{name:'종합 테스트 완료'}).count())break;let kind=await page.evaluate(()=>checkItems13[checkIndex13].kind);if(kind==='apply'){await page.getByRole('button',{name:'정답 확인',exact:true}).click();await page.getByRole('button',{name:'답할 수 있음',exact:true}).click()}else{await page.locator('.workbook-choices button').first().click();await page.getByRole('button',{name:'다음',exact:true}).click()}}
 await expect(page.getByRole('heading',{name:'종합 테스트 완료'})).toBeVisible();
 expect(await page.evaluate(()=>({variants:variantTurns13.length,original:listening.length,record:state.records[0].custom,skills:Object.keys(state.skills13).length}))).toEqual({variants:baseline.variantTurns13.length,original:baseline.listening.length,record:'keep',skills:3});
});

test('V14 flashcards, privacy and reduced motion',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await open(page);await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex, nofollow, noimageindex');
 const before=await page.evaluate(()=>JSON.stringify(state.records));
 await page.locator('#nav button').filter({hasText:'복습'}).click();
 await page.getByRole('button',{name:'회화 카드',exact:true}).click();
 await page.locator('#practiceStart27').click();
 await expect(page.locator('.flash14')).toHaveAttribute('aria-expanded','false');
 await page.locator('.flash14').click();await expect(page.locator('.flash14')).toHaveAttribute('aria-expanded','true');
 expect(await page.locator('.face14').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
 await page.getByRole('button',{name:'기억함'}).click();expect(await page.evaluate(()=>flashIndex14)).toBe(1);
 await page.getByRole('button',{name:'연습 종료'}).click();
 await page.locator('#nav button').filter({hasText:'복습'}).click();await page.getByRole('button',{name:'한자',exact:true}).click();
 await page.getByRole('button',{name:'한자 카드'}).click();await page.locator('.flash14').click();
 await expect(page.locator('.flash14')).toHaveAttribute('aria-expanded','true');
 expect(await page.evaluate(()=>JSON.stringify(state.records))).toBe(before);
});
test('V14 hint resume and assisted recall rating',async({page})=>{
 await open(page);await page.evaluate(()=>{lessonItems=[data[0]];lessonStage='test';lessonIndex=0;lessonChoice=null;lessonOptions=[];renderLesson()});
 await page.getByRole('button',{name:'첫 글자 힌트'}).click();
 await page.getByRole('button',{name:'추가 힌트'}).click();
 await page.reload();await page.getByRole('button',{name:'이어서 학습하기'}).click();
 await expect(page.getByRole('button',{name:'힌트 확인 완료'})).toBeDisabled();
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await page.getByRole('button',{name:'네',exact:true}).click();
 expect(await page.evaluate(()=>state.records[0].correct)).toBe(0);
});
test('V14 word chip removal and real audio event status',async({page})=>{
 await page.addInitScript(()=>{window.Audio=class{play(){return Promise.reject(new Error('test fallback'))}pause(){}removeAttribute(){}load(){}};window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],cancel(){},speak(u){window.testUtterance=u;u.onstart?.()}}})});
 await open(page);await page.evaluate(()=>{lessonItems=[data.find(x=>matchedExercise13(x)?.type==='order')];lessonStage='practice';lessonIndex=0;lessonChoice=null;lessonOptions=[];renderLesson()});
 await page.locator('.workbook-choices button').first().click();await expect(page.locator('.word-chip14')).toHaveCount(1);await page.locator('.word-chip14').click();await expect(page.locator('.word-chip14')).toHaveCount(0);
 await page.evaluate(()=>{lessonStage='learn';lessonIndex=0;renderLesson()});
 const speaker=page.getByRole('button',{name:'음성 듣기',exact:true});await speaker.click();await expect(page.locator('#audioStatus14')).toContainText('재생 중');await expect(page.getByRole('button',{name:'음성 정지',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.evaluate(()=>window.testUtterance.onend());await expect(page.locator('#audioStatus14')).toContainText('재생 완료');await expect(speaker).toHaveAttribute('aria-pressed','false');
});

test('current navigation, phrasebook search and settings',async({page})=>{
 await open(page);
 await expect(page.locator('#pageTitle25')).toHaveText('여행 일본어');
 await expect(page.locator('#nav button.active svg [fill="currentColor"]').first()).toBeVisible();
 await page.getByRole('button',{name:'표현집',exact:true}).click();
 await expect(page.locator('#pageTitle25')).toHaveText('표현집');
 await expect(page.locator('.phrase-row23:not(.menu-row39)')).toHaveCount(baseline.data.length);
 await expect(page.locator('.menu-row39')).toHaveCount(baseline.menu39.length);
 await expect(page.locator('.menu-group39')).toHaveCount(2);
 await page.getByRole('button',{name:'쇼핑',exact:true}).click();
 await expect(page.locator('.phrase-row23')).toHaveCount(15);
 await page.getByRole('searchbox',{name:'표현 검색'}).fill('재 고');
 await expect(page.locator('.phrase-row23').first()).toContainText('재고가 있나요?');
 await page.getByRole('searchbox',{name:'표현 검색'}).fill('zzzzzz');
 await expect(page.locator('#phrasePractice23')).toHaveCount(0);
 await expect(page.locator('#phraseFlash23')).toHaveCount(0);
 await page.locator('#nav button').filter({hasText:'복습'}).click();
 await expect(page.locator('.review-main27')).toContainText('0개 표현');
 await expect(page.locator('.review-main27 small')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'복습하기',exact:true})).toBeDisabled();
 await page.getByRole('button',{name:'회화 카드',exact:true}).click();
 await expect(page.getByRole('searchbox',{name:'연습 표현 검색'})).toHaveValue('');
 await expect(page.locator('#practiceStart27')).toBeEnabled();
 await page.getByRole('searchbox',{name:'연습 표현 검색'}).fill('zzzzzz');
 await expect(page.locator('#practiceStart27')).toBeDisabled();
 await expect(page.locator('#practiceCount27')).toHaveText('검색 결과가 없어요.');
 await page.getByRole('searchbox',{name:'연습 표현 검색'}).fill('재 고');
 await expect(page.locator('#practiceStart27')).toBeEnabled();
 await expect(page.locator('#practiceCat27')).toHaveValue('쇼핑');
 await page.locator('#practiceStart27').click();
 await expect(page.locator('.flash14')).toBeVisible();
 await page.getByRole('button',{name:'연습 종료'}).click();
 await expect(page.locator('.review-main27')).toBeVisible();
 await page.getByRole('button',{name:'단원별 복습',exact:true}).click();
 await page.getByRole('button',{name:'표현 연습',exact:true}).click();
 await expect(page.getByRole('searchbox',{name:'연습 표현 검색'})).toHaveValue('');
 await expect(page.locator('#practiceStart27')).toBeEnabled();
 await page.getByRole('button',{name:'내 기록',exact:true}).click();
 await expect(page.locator('#pageTitle25')).toHaveText('내 기록');
 await expect(page.getByText('여행 실력 기록',{exact:true})).toHaveCount(0);
 const sound=page.getByRole('switch',{name:'효과음'});
 await expect(sound).not.toBeChecked();
 await sound.check();
 await page.reload();
 await page.getByRole('button',{name:'내 기록',exact:true}).click();
 await expect(sound).toBeChecked();
 await sound.uncheck();
 await page.getByRole('button',{name:/학습 일정/}).click();
 await expect(page.locator('#start15')).toBeVisible();
 await expect(page.locator('#depart15')).toBeVisible();
});

test('review count matches speaking and listening queue',async({page})=>{
 await open(page);
 await page.evaluate(()=>{state.records[0]={level:1,attempts:1,correct:0,due:'2000-01-01'};state.records.L0={level:1,attempts:1,correct:0,due:'2000-01-01'};state.records[1]={level:4,attempts:1,correct:1,due:'2099-01-01'};save();go('복습')});
 await expect(page.locator('.review-number27')).toHaveText('2개 표현');
 await page.getByRole('button',{name:'복습하기',exact:true}).click();
 expect(await page.evaluate(()=>queue.map(x=>x.id))).toEqual([0,'L0']);
});

test('review outline stays identical and navigation icons align',async({page},info)=>{
 await open(page);
 const review=page.locator('#nav button').filter({hasText:'복습'});
 const measure=()=>review.locator('svg').evaluate(el=>({markup:el.innerHTML,stroke:getComputedStyle(el).strokeWidth,color:getComputedStyle(el).color,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height}));
 const before=await measure();
 await review.click();
 await expect(review).toHaveAttribute('aria-current','page');
 const after=await measure();
 expect(after.markup).toBe(before.markup);
 expect(after.stroke).toBe(before.stroke);
 expect(after.color).not.toBe(before.color);
 expect(after.width).toBe(before.width);
 expect(after.height).toBe(before.height);
 expect(after.width).toBe(25);
 expect(after.height).toBe(25);
 await expect(review.locator('svg')).toHaveAttribute('fill','none');
 const bounds=await page.locator('#nav button svg').evaluateAll(icons=>icons.map(el=>{const b=el.getBoundingClientRect();const p=el.parentElement.getBoundingClientRect();return {w:b.width,h:b.height,top:b.top,dx:b.x+b.width/2-p.x-p.width/2}}));
 expect(bounds).toHaveLength(5);
 for(const b of bounds){expect(b.w).toBe(25);expect(b.h).toBe(25);expect(Math.abs(b.dx)).toBeLessThan(1);expect(Math.abs(b.top-bounds[0].top)).toBeLessThan(1);}
 await screenshot(page,info,'active-review-outline');
});

test('Nemo audio uses fixed file, speed, stop and legacy fallback',async({page})=>{
 await page.addInitScript(()=>{window.Audio=class{constructor(src){this.src=src;window.nemoTest=this}play(){this.onplaying?.();return Promise.resolve()}pause(){this.paused=true}removeAttribute(){}load(){}};window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],cancel(){},speak(u){window.testUtterance=u;u.onstart?.()}}})});
 await open(page);
 await page.evaluate(()=>{go('표현집');say(data[0].jp)});
 expect(await page.evaluate(()=>window.nemoTest.src)).toMatch(/^audio\/nemo\/\d+\.mp3$/);
 expect(await page.evaluate(()=>window.nemoTest.playbackRate)).toBe(1);
 await page.evaluate(()=>stopSpeech14());
 expect(await page.evaluate(()=>window.nemoTest.paused)).toBe(true);
 await page.evaluate(()=>say(data[0].jp,true));
 expect(await page.evaluate(()=>window.nemoTest.playbackRate)).toBeCloseTo(.75/.95);
 await page.evaluate(()=>window.nemoTest.onerror());
 expect(await page.evaluate(()=>window.testUtterance.text)).toBe(await page.evaluate(()=>data[0].jp));
 await page.evaluate(()=>go('진도'));
 await expect(page.getByText('음성 합성: VOICEVOX Nemo',{exact:true})).toBeVisible();
});

test('study controls align and header exit preserves session behavior',async({page},info)=>{
 await open(page);await page.evaluate(()=>{go('듣기');start(listening,'listen')});
 await expect(page.getByText('음성을 듣고 대답해 보세요.',{exact:true})).toBeVisible();
 const close=page.locator('#studyExit30');await expect(close).toBeVisible();await expect(page.locator('#view button').filter({hasText:'학습 종료'})).toHaveCount(0);
 const sizes=await page.locator('.study-audio30 button').evaluateAll(bs=>bs.map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height,y:b.getBoundingClientRect().y})));
 expect(sizes).toHaveLength(2);expect(Math.abs(sizes[0].w-sizes[1].w)).toBeLessThan(1);expect(sizes[0].h).toBe(48);expect(sizes[1].h).toBe(48);expect(sizes[0].y).toBe(sizes[1].y);
 const primary=page.getByRole('button',{name:'정답 확인',exact:true});await expect(primary).toHaveClass(/study-primary30/);
 await screenshot(page,info,'study-controls');await close.click();await expect(close).toBeHidden();
 await page.evaluate(()=>go('오늘'));await page.locator('button[onclick="startLesson()"]').click();await expect(close).toBeVisible();await close.click();await expect(close).toBeHidden();
 await expect(page.getByRole('button',{name:'이어서 학습하기'})).toBeVisible();
});

test('listening feedback uses two ratings and meaningful response labels',async({page},info)=>{
 await open(page);await page.evaluate(()=>{go('듣기');start(listening,'listen')});
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await expect(page.locator('.reply31-label')).toHaveText(['긍정','부정']);
 await expect(page.locator('.rating31 button')).toHaveCount(2);
 expect(await page.locator('.reply31 .jp').evaluateAll(es=>es.map(e=>{let c=e.cloneNode(true);c.querySelectorAll('rt').forEach(n=>n.remove());return c.textContent}))).toEqual(['はい、お願いします。','いいえ、大丈夫です。']);
 await screenshot(page,info,'listening-feedback');
 await page.getByRole('button',{name:'아니요',exact:true}).click();
 expect(await page.evaluate(()=>state.records.L0.level)).toBe(0);
 expect(await page.evaluate(()=>queue.filter(x=>x.id==='L0').length)).toBe(2);
 await page.evaluate(()=>start([listening[8]],'listen'));
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await expect(page.locator('.reply31-label')).toHaveText(['두 명','한 명']);
 await page.getByRole('button',{name:'네',exact:true}).click();
 expect(await page.evaluate(()=>state.records.L8.correct)).toBe(1);
});

test('reviewed dialogue examples preserve IDs, contrasts and readings',async({page},info)=>{
 await open(page);
 const summary=await page.evaluate(()=>({ids:Object.keys(replyData32),valid:Object.values(replyData32).every(r=>r.length>=1&&r.length<=2&&new Set(r.map(x=>x[0])).size===r.length&&r.every(x=>x.length===4&&x.every(Boolean))),count:rolePool13.length}));
 expect(summary.ids).toHaveLength(30);expect(summary.count).toBe(30);expect(summary.valid).toBe(true);
 await page.evaluate(()=>{go('듣기');start([listening[3]],'listen')});
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await expect(page.locator('.reply31-label')).toHaveText(['긍정','부정']);
 expect(await page.locator('.reply31 .jp').evaluateAll(es=>es.map(e=>{let c=e.cloneNode(true);c.querySelectorAll('rt').forEach(n=>n.remove());return c.textContent}))).toEqual(['はい、あります。','いいえ、持っていません。']);
 await expect(page.locator('.reply31').first().locator('.reading-aid [lang="ja"]')).toHaveCount(0);
 await expect(page.locator('.reply-meaning32')).toHaveText(['네, 있어요.','아니요, 없어요.']);
 await page.evaluate(()=>start([listening[6]],'listen'));
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await expect(page.locator('.reply31-label')).toHaveText(['긍정','부정·발급 문의']);
 await screenshot(page,info,'reviewed-dialogue');
 await page.evaluate(()=>start([listening[13]],'listen'));
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await expect(page.locator('.reply31')).toHaveCount(1);
});

test('all curated replies map to audio assets and play through existing controls',async({page})=>{
 await page.addInitScript(()=>{window.Audio=class{constructor(src){this.src=src;window.nemoTest=this}play(){this.onplaying?.();return Promise.resolve()}pause(){}removeAttribute(){}load(){}}});
 await open(page);
 expect(await page.evaluate(()=>Object.values(replyData32).flat().every(r=>Object.hasOwn(nemoFiles29,r[1])))).toBe(true);
 await page.evaluate(()=>{go('듣기');start([listening[3]],'listen')});
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await page.locator('.reply31').first().getByRole('button',{name:'음성 듣기',exact:true}).click();
 expect(await page.evaluate(()=>window.nemoTest.src)).toBe('audio/nemo/138.mp3');
 await page.locator('.reply31').first().getByRole('button',{name:'음성 정지',exact:true}).click();
 await expect(page.locator('.reply31').first().getByRole('button',{name:'음성 듣기',exact:true})).toBeVisible();
});

test('neutral listening ratings have identical typography, no animation and immediate single scoring',async({page},info)=>{
 await open(page);await page.evaluate(()=>{go('듣기');start([listening[0],listening[1]],'listen')});
 await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 const styles=await page.locator('.rating31 button').evaluateAll(bs=>bs.map(b=>{const s=getComputedStyle(b);return [s.backgroundColor,s.color,s.fontSize,s.fontWeight,s.height,s.transform,s.transitionDuration]}));
 expect(styles[0]).toEqual(styles[1]);expect(styles[0]).toEqual(['rgb(242, 244, 246)','rgb(25, 31, 40)','16px','500','48px','none','0s']);
 expect(await page.locator('.reply31-group').evaluate(e=>getComputedStyle(e.closest('.card')).backgroundColor)).toBe(styles[0][0]);
 await screenshot(page,info,'neutral-rating');
 const result=await page.evaluate(()=>{const b=document.querySelector('.rating31 button:last-child');b.click();b.click();return {pos,attempts:state.records.L0.attempts,revealed}});
 expect(result).toEqual({pos:1,attempts:1,revealed:false});
 await expect(page.getByRole('button',{name:'정답 확인',exact:true})).toBeVisible();
});

test('first visit, optional schedule, resume and placement scoring',async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/index.html');await expect(page.getByText('내 실력에 맞춰 시작하기')).toBeVisible();await expect(page.locator('#nav')).toBeHidden();await screenshot(page,info,'welcome36');
 await page.getByRole('button',{name:'실력 진단',exact:true}).click();await page.getByRole('button',{name:'정답 확인'}).click();
 await page.reload();await expect(page.getByText('바로 답했나요?')).toBeVisible();await page.getByRole('button',{name:'네',exact:true}).click();
 await page.getByRole('button',{name:'나중에 계속하기'}).click();await page.getByRole('button',{name:'이어서 진단하기'}).click();await expect(page.getByText('2 / 12')).toBeVisible();
 for(let i=1;i<12;i++){const kind=await page.evaluate(i=>dxBank36[i].kind,i);if(kind==='회화'){await page.getByRole('button',{name:'정답 확인'}).click();await page.getByRole('button',{name:'아니요',exact:true}).click()}else await page.getByRole('button',{name:'모르겠어요'}).click()}
 await expect(page.getByRole('heading',{name:'진단 결과'})).toBeVisible();expect(await page.evaluate(()=>state.diagnosis.known)).toEqual([4]);expect(await page.evaluate(()=>Object.keys(state.records))).toEqual([]);
 await page.reload();await expect(page.getByRole('heading',{name:'진단 결과'})).toBeVisible();await page.getByRole('button',{name:'다음',exact:true}).click();await expect(page.locator('#depart36')).toHaveValue('');await page.locator('#minutes36').selectOption('15');await page.getByRole('button',{name:'학습 시작',exact:true}).click();await expect(page.locator('#nav')).toBeVisible();expect(await page.evaluate(()=>state.plan15.departure)).toBeNull();expect(await page.evaluate(()=>state.minutes)).toBe(15);await page.reload();await expect(page.getByRole('button',{name:'학습 시작',exact:true})).toBeVisible();expect(errors).toEqual([]);
});
test('beginner route and legacy user are not forced through placement',async({page})=>{
 await page.goto('/index.html');await page.getByRole('button',{name:'기초부터 시작'}).click();await page.getByRole('button',{name:'학습 시작',exact:true}).click();await expect(page.locator('#nav')).toBeVisible();expect(await page.evaluate(()=>state.diagnosed)).toBe(false);
 await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({records:{0:{level:3,attempts:4,correct:3,due:'2099-01-01'}},day:1,minutes:30,custom:'keep'})),key);await page.reload();await expect(page.locator('#nav')).toBeVisible();expect(await page.evaluate(()=>[state.records[0].level,state.custom,plan15().departure])).toEqual([3,'keep','2027-01-21']);
});

test('spoken roleplay removes typing and uses full-width actions',async({page},info)=>{
 await open(page);await page.evaluate(()=>go('실전'));
 const card=page.locator('.role37');await expect(card.locator('textarea')).toHaveCount(0);
 await expect(card.getByText('음성을 듣고 대답해 보세요.',{exact:true})).toHaveCount(1);
 const width=await card.evaluate(e=>{const s=getComputedStyle(e);return e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)});
 for(const el of [card.locator('select'),card.getByRole('button',{name:'예시 답변 보기'})]){const b=await el.boundingBox();expect(Math.abs(b.width-width)).toBeLessThan(2);expect(b.height).toBeGreaterThanOrEqual(48)}
 await screenshot(page,info,'role37');await card.getByRole('button',{name:'예시 답변 보기'}).click();await expect(card.locator('.reply31')).toHaveCount(2);await expect(card.locator('.reply31 button')).toHaveCount(2);
 await card.getByRole('button',{name:'다음 상황'}).click();await expect(card.getByText('직원 · 2/4')).toBeVisible();
 await card.locator('select').selectOption('1');await expect(card.getByText('직원 · 1/4')).toBeVisible();await expect(card.locator('.reply31')).toHaveCount(0);
});

test('ruby readings and neutral three-way recall',async({page},info)=>{
 await open(page);await page.evaluate(()=>{go('복습');start([data[21]],'recall')});
 await expect(page.locator('#view rt')).toHaveCount(0);await page.getByRole('button',{name:'정답 확인',exact:true}).click();
 await expect(page.locator('.rating38 button')).toHaveText(['아니오','헷갈림','네']);
 await expect(page.locator('.jp rt')).toHaveText(['みず','ねが']);await expect(page.locator('.reading-aid [lang="ja"]')).toHaveCount(0);
 const styles=await page.locator('.rating38 button').evaluateAll(bs=>bs.map(b=>getComputedStyle(b).backgroundColor));expect(new Set(styles).size).toBe(1);
 expect(await page.evaluate(()=>[...data,...listening,...variantTurns13,...kanjiWords,...kanjiSigns,...Object.values(replyData32).flat().map(r=>({jp:r[1],kana:r[2]}))].filter(x=>/[\p{Script=Han}々]/u.test(x.jp)).every(x=>Object.hasOwn(rubyMap38,x.jp)))).toBe(true);
 await screenshot(page,info,'ruby-recall');await page.getByRole('button',{name:'헷갈림',exact:true}).click();expect(await page.evaluate(()=>state.records[21].level)).toBe(1);
});

test('restaurant additions preserve old IDs, optional menus and audio links',async({page},info)=>{
 await open(page);expect(await page.evaluate(()=>[data.length,listening.length,menu39.length,data[94].id,data[95].id])).toEqual([baseline.data.length,baseline.listening.length,baseline.menu39.length,94,95]);
 expect(await page.evaluate(()=>menu39.every(x=>!data.includes(x)&&Object.hasOwn(nemoFiles29,x.jp)))).toBe(true);
 await page.evaluate(()=>go('표현집'));await page.getByRole('button',{name:'식당',exact:true}).click();await expect(page.getByText('야키토리 · 회화',{exact:true})).toBeVisible();
 await page.getByText('야키토리 · 메뉴 15개',{exact:true}).click();await expect(page.locator('.menu-group39[open] .menu-row39')).toHaveCount(15);
 await page.getByRole('button',{name:'메뉴 카드 연습'}).click();await expect(page.locator('.flash14')).toBeVisible();expect(await page.evaluate(()=>flashItems14.length)).toBe(15);
 await page.evaluate(()=>go('표현집'));await page.locator('#phraseSearch').fill('성게알');await expect(page.locator('.menu-row39')).toHaveCount(1);
 await page.evaluate(()=>go('실전'));await page.locator('.role37 select').selectOption('6');await page.getByRole('button',{name:'예시 답변 보기'}).click();await expect(page.locator('.reply31')).toHaveCount(2);await screenshot(page,info,'yakitori39');
});


test('V40 lazy phrase and kanji details preserve search and keyboard access',async({page})=>{
 await open(page);await page.evaluate(()=>go('표현집'));
 const row=page.locator('.phrase-row23:not(.menu-row39)').first();
 await expect(row.locator('summary')).toBeVisible();await expect(row.locator('.jp')).toHaveCount(0);
 await row.locator('summary').focus();await page.keyboard.press('Enter');
 await expect(row.locator('.jp')).toBeVisible();await expect(row.getByRole('button',{name:'듣기'})).toBeVisible();
 await row.locator('summary').click();await expect(row.locator('.jp')).toHaveCount(0);
 await page.locator('#phraseSearch').fill('성게알');
 const menu=page.locator('.menu-row39');await expect(menu).toHaveCount(1);await menu.locator('summary').click();await expect(menu.locator('.jp')).toBeVisible();
 await page.evaluate(()=>go('한자'));const words=page.locator('details[data-lazy40="kanji"]');
 await expect(words.locator('b[lang="ja"]')).toHaveCount(0);await words.locator('summary').click();
 await expect(words.locator('b[lang="ja"]')).toHaveCount(baseline.kanjiWords.length);await words.locator('summary').click();await expect(words.locator('b[lang="ja"]')).toHaveCount(0);
});


test('V40 pack expansion connects new category, menu and role automatically',async({page},info)=>{
 const fs=require('node:fs'),path=require('node:path'),{build,output}=require('../tools/build-content.cjs');
 const dir=path.resolve(__dirname,'../content'),read=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
 const packs=fs.readdirSync(dir).filter(n=>n.endsWith('.json')&&n!=='curriculum.json').sort().map(read);
 const items=packs.flatMap(p=>p.items),next=t=>Math.max(-1,...items.filter(x=>x.type===t).map(x=>x.order))+1,phraseId=Math.max(-1,...baseline.data.map(x=>x.id))+1;
 const pack={id:'qa-only',category:'테스트 교통',items:[
 {id:phraseId,type:'phrase',order:next('phrase'),phraseOrder:Math.max(-1,...items.filter(x=>x.type==='phrase').map(x=>x.phraseOrder))+1,cat:'테스트 교통',group:'테스트 표현',ko:'검수 전용 표현',jp:'テストです。',kana:'テストです。',kr:'테스토데스',audio:'audio/nemo/999.mp3'},
 {id:'Mtest',type:'menu',order:next('menu'),cat:'테스트 교통',group:'야키토리',ko:'검수 전용 단어',jp:'試験',kana:'しけん',kr:'시켄',ruby:[['試験','しけん']],audio:'audio/nemo/998.mp3'},
 {id:'LqaExpansion',type:'listening',order:next('listening'),cat:'테스트 교통',ko:'검수 직원 발화',jp:'テストですか？',kana:'テストですか？',audio:'audio/nemo/997.mp3'}]};
 const catalog=build([...packs,pack],read('curriculum.json'),{checkAudio:false});
 await page.route('**/content/catalog.generated.js',r=>r.fulfill({contentType:'application/javascript',body:output(catalog)}));
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await open(page);await page.evaluate(()=>go('표현집'));
 await page.getByRole('button',{name:'테스트 교통',exact:true}).click();
 await expect(page.getByText('검수 전용 표현',{exact:true})).toBeVisible();
 await expect(page.locator('.menu-row39')).toHaveCount(1);
 await page.getByText('야키토리 · 메뉴 1개',{exact:true}).click();await page.getByText('검수 전용 단어',{exact:true}).click();await expect(page.locator('.menu-row39 rt')).toHaveText('しけん');
 await page.getByRole('button',{name:'메뉴 카드 연습'}).click();expect(await page.evaluate(()=>flashItems14.map(x=>x.id))).toEqual(['Mtest']);
 await page.evaluate(id=>{go('복습');start([data.find(x=>x.id===id)])},phraseId);await page.getByRole('button',{name:'정답 확인'}).click();await page.getByRole('button',{name:'네',exact:true}).click();
 expect(await page.evaluate(id=>state.records[id].level,phraseId)).toBe(1);
 await page.evaluate(()=>go('실전'));await page.locator('.role37 select').selectOption({label:'테스트 교통'});await page.getByRole('button',{name:'예시 답변 보기'}).click();await expect(page.getByText('검수 직원 발화',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>nemoFiles29['試験'])).toBe('audio/nemo/998.mp3');expect(errors).toEqual([]);
});


test('V40 actual MP3 playback, stop on collapse and no eager media',async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const requests=[];page.on('request',r=>{if(r.url().endsWith('.mp3'))requests.push(r.url())});
 await open(page);await page.evaluate(()=>go('표현집'));expect(requests).toEqual([]);
 const row=page.locator('.phrase-row23:not(.menu-row39)').first();await row.locator('summary').click();
 const button=row.getByRole('button',{name:'듣기',exact:true});await button.click();
 await expect.poll(()=>page.evaluate(()=>!!nemoAudio29&&nemoAudio29.readyState>=2)).toBe(true);
 expect(await page.evaluate(()=>nemoAudio29.duration)).toBeGreaterThan(0);
 await row.locator('summary').click();await expect.poll(()=>page.evaluate(()=>nemoAudio29===null&&activeSpeech14===null)).toBe(true);
 expect(requests.length).toBeGreaterThan(0);expect(errors).toEqual([]);
});

test('V40 render timing and DOM measurement',async({page},info)=>{
 await open(page);
 const metrics=await page.evaluate(()=>{const out=[];for(const tab of ['오늘','표현집','한자','실전','진도']){const times=[];for(let i=0;i<7;i++){const t=performance.now();go(tab);document.querySelector('#view').getBoundingClientRect();times.push(performance.now()-t)}times.sort((a,b)=>a-b);out.push({tab,medianMs:times[3],maxMs:times[6],nodes:view.querySelectorAll('*').length})}return {viewport:[innerWidth,innerHeight],screens:out,resources:performance.getEntriesByType('resource').filter(e=>/\.(js|css|webp)$/.test(e.name)).map(e=>({name:e.name.split('/').pop(),transferBytes:e.transferSize,decodedBytes:e.decodedBodySize}))}});
 await info.attach('render-metrics',{body:JSON.stringify(metrics,null,2),contentType:'application/json'});console.log('V40_RENDER_METRICS '+JSON.stringify(metrics));
 expect(metrics.screens.every(x=>Number.isFinite(x.medianMs)&&x.nodes>0)).toBe(true);
 await page.evaluate(()=>go('표현집'));await expect(page.locator('.phrase-row23 .jp')).toHaveCount(0);
});


test('V40 damaged stored progress cannot be silently overwritten',async({page})=>{
 const raw='{"records":';
 await page.addInitScript(({key,raw})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,raw)},{key,raw});
 await open(page);await expect(page.getByText('학습 기록 확인 필요')).toBeVisible();
 expect(await page.evaluate(()=>writeProgress(defaultState()))).toBe(false);
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(raw);
 const download=page.waitForEvent('download');await page.getByRole('button',{name:'원본 기록 내보내기'}).click();expect((await download).suggestedFilename()).toBe('travel-japanese-recovery.txt');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.locator('#restore20').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({records:{},day:1,minutes:30,custom:'keep'}))});
 await expect.poll(()=>page.evaluate(key=>{try{return JSON.parse(localStorage.getItem(key))?.custom??null}catch{return null}},key)).toBe('keep');
 expect(await page.evaluate(key=>localStorage.getItem(key+'_recovery'),key)).toBe(raw);
 await expect(page.getByText('학습 기록 확인 필요')).toHaveCount(0);
 await page.reload();await expect(page.locator('#nav button')).toHaveCount(5);
 expect(await page.evaluate(()=>state.custom)).toBe('keep');expect(errors).toEqual([]);
});

 test('V40 rejects unsafe progress settings and preserves stored raw data',async({page})=>{
 const raw=JSON.stringify({records:{},day:1,minutes:'30',custom:'keep'});
 await page.addInitScript(({key,raw})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,raw)},{key,raw});
 await open(page);await expect(page.getByText('학습 기록 확인 필요')).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(raw);
 expect(await page.evaluate(()=>writeProgress(defaultState()))).toBe(false);
 expect(await page.evaluate(()=>{const ids=new Set(['0']);const base={records:{},day:1,minutes:30};const invalid=[{...base,day:41},{...base,minutes:'30'},{...base,completed15:-1},{...base,records:{0:{level:1,attempts:1,correct:1,due:'2026-02-30'}}}];return invalid.every(x=>{try{validateProgress(x,ids,new Set());return false}catch{return true}})})).toBe(true);
 });

 test('V40 nested lesson transitions show one hint and keep bottom actions reachable',async({page})=>{
 await open(page);
 await page.evaluate(()=>{lessonItems=[data[0]];lessonRetry=[data[0]];lessonOptions=[];lessonStage='practice';lessonIndex=1;lessonChoice=null;renderLesson()});
 await expect(page.locator('.hint14')).toHaveCount(1);
 await expect(page.getByRole('button',{name:'첫 글자 힌트',exact:true})).toHaveCount(1);
 await page.getByRole('button',{name:'첫 글자 힌트',exact:true}).click();
 await expect(page.locator('.hint14')).toHaveCount(1);
 await page.evaluate(()=>{lessonStage='test';lessonIndex=lessonItems.length;lessonChoice=null;renderLesson()});
 await expect(page.locator('.hint14')).toHaveCount(1);
 await page.evaluate(()=>{lessonTalk=rolePool13.filter(x=>replyData32[x.id]?.length).slice(0,1);lessonStage='roleLearn';lessonIndex=0;lessonChoice=null;renderLesson()});
 const next=page.getByRole('button',{name:'다음',exact:true});await next.scrollIntoViewIfNeeded();await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
 expect(await next.evaluate(b=>{const r=b.getBoundingClientRect(),n=document.querySelector('#nav');return r.bottom<=innerHeight+1&&(n.hidden||r.bottom<=n.getBoundingClientRect().top+1)})).toBe(true);
 });

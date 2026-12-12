const {test,expect}=require('@playwright/test');
const key='travelJapanese40_v1';
const live='https://yealim0210.github.io/travel-japanese/';
test.beforeEach(async({page})=>{page.on('dialog',d=>d.accept());});
async function screenshot(page,info,name){await page.screenshot({path:info.outputPath(name+'.png'),fullPage:true});}
async function open(page){await page.goto('/index.html',{waitUntil:'domcontentloaded'});await expect(page.locator('#view')).toContainText('학습');}
async function layout(page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();await expect(page.locator('#nav button')).toHaveCount(5);const bad=await page.locator('#nav button').evaluateAll(bs=>bs.filter(b=>b.getBoundingClientRect().height<44||b.getBoundingClientRect().width<44).length);expect(bad).toBe(0);}
test('mobile UI, navigation, JS errors',async({page},info)=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await open(page);await layout(page);await screenshot(page,info,'home');for(const t of ['복습','한자','실전','듣기','AI 튜터','표현집','진도','진단']){await page.evaluate(t=>go(t),t);await expect(page.locator('#view')).not.toBeEmpty();await layout(page);}await screenshot(page,info,'diagnosis');expect(errors).toEqual([]);});
test('lesson, reload, retry, daily limit and legacy records',async({page},info)=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(({key})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({records:{94:{level:3,attempts:4,correct:3,due:'2020-01-01',custom:'keep'}},day:1,minutes:30,custom:'keep'}))},{key});await open(page);await page.locator('button[onclick="startLesson()"]').click();await expect(page.locator('#view')).toContainText('새 표현 배우기');await screenshot(page,info,'learn');await page.getByRole('button',{name:'다음',exact:true}).click();await page.reload();await page.getByRole('button',{name:'이어서 학습하기'}).click();expect(await page.evaluate(()=>lessonIndex)).toBe(1);let stages=[];for(let i=0;i<150;i++){const stage=await page.evaluate(()=>lessonStage);if(!stage)break;if(!stages.includes(stage)){stages.push(stage);await screenshot(page,info,stage);}if(stage==='practice'){await page.locator('.workbook-choices button').first().click();await page.getByRole('button',{name:'다음',exact:true}).click();}else if(['test','retry','wordTest'].includes(stage)){await page.getByRole('button',{name:'정답 확인',exact:true}).click();await page.getByRole('button',{name:stage==='test'&&!(await page.evaluate(()=>lessonIndex))?'모름':'즉시 가능',exact:true}).click();}else if(stage==='role'){await page.getByRole('button',{name:'예시 답변 확인'}).click();await page.getByRole('button',{name:'다음',exact:true}).click();}else await page.getByRole('button',{name:'다음',exact:true}).click();}await expect(page.locator('#view')).toContainText('오늘의 학습 완료');await screenshot(page,info,'complete');expect(stages).toContain('retry');expect(stages).toContain('wordTest');expect(stages).toContain('role');const result=await page.evaluate(()=>({stored:JSON.parse(localStorage.getItem('travelJapanese40_v1')),remaining:lessonFresh().length,counts:[data.length,listening.length,kanjiWords.length,kanjiSigns.length]}));expect(result.counts).toEqual([95,17,154,16]);expect(result.stored.custom).toBe('keep');expect(result.stored.records[94].custom).toBe('keep');expect(result.stored.lessonDraft).toBeUndefined();expect(result.remaining).toBe(0);expect(errors).toEqual([]);});
test('illustration loading and missing categories',async({page},info)=>{await open(page);const results=[];for(const cat of ['기초','식당','교통','쇼핑','편의점','숙박·공항','디즈니씨']){await page.evaluate(cat=>{view.innerHTML=scene(cat)},cat);const imgs=page.locator('#view img');if(!await imgs.count()){results.push({cat,status:'missing'});continue;}await imgs.first().evaluate(img=>Promise.race([img.decode().catch(()=>{}),new Promise(r=>setTimeout(r,8000))]));results.push({cat,status:await imgs.first().evaluate(img=>img.complete&&img.naturalWidth>0?'loaded':'failed'),url:await imgs.first().getAttribute('src')});await screenshot(page,info,'image-'+results.length);}await info.attach('illustrations',{body:JSON.stringify(results,null,2),contentType:'application/json'});expect(results.filter(x=>x.status!=='loaded'),JSON.stringify(results)).toEqual([]);});
test('public deployment reachability',async({page},info)=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));const response=await page.goto(live,{waitUntil:'domcontentloaded',timeout:30000});expect(response.status()).toBeLessThan(400);await expect(page.locator('#view')).toContainText('학습');await layout(page);await screenshot(page,info,'public');expect(errors).toEqual([]);});

test('original sprite, mascot, phrase mapping and safe hit targets',async({page},info)=>{
 await open(page);
 const mascot=page.locator('#mascot .art-tile[data-tile="8"] img');
 await expect(mascot).toHaveCount(1);
 await expect.poll(()=>mascot.evaluate(img=>img.complete&&img.naturalWidth===720&&img.naturalHeight===720)).toBe(true);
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

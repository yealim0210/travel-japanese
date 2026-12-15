const {defineConfig,devices}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'.',testMatch:'travel.spec.cjs',timeout:90000,workers:1,
 reporter:[['list'],['html',{outputFolder:'playwright-report',open:'never'}],['json',{outputFile:'test-results/results.json'}]],
 outputDir:'test-results/artifacts',
 use:{baseURL:'http://127.0.0.1:8765',screenshot:'only-on-failure',trace:'retain-on-failure'},
 webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1 --directory ..',url:'http://127.0.0.1:8765',reuseExistingServer:false},
 projects:[{name:'mobile-360',use:{...devices['Pixel 7'],viewport:{width:360,height:800}}},{name:'mobile-375',use:{...devices['iPhone 13 Mini'],browserName:'chromium',viewport:{width:375,height:812}}},{name:'mobile-390',use:{...devices['Pixel 7'],viewport:{width:390,height:844}}},{name:'landscape',use:{browserName:'chromium',viewport:{width:844,height:390}}}]
});

const {defineConfig,devices}=require('@playwright/test');
const base=require('./playwright.config.cjs');
module.exports=defineConfig({...base,
 reporter:[['list'],['html',{outputFolder:'webkit-report',open:'never'}],['json',{outputFile:'webkit-results/results.json'}]],
 outputDir:'webkit-results/artifacts',
 projects:[{name:'ios-webkit',use:{...devices['iPhone 13 Mini'],browserName:'webkit',viewport:{width:375,height:812}}}]
});

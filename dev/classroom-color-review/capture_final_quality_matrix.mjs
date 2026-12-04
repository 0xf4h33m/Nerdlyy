import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const configurations=[
 {tier:'cinematic',theme:'light'},
 {tier:'high',theme:'light'},
 {tier:'balanced',theme:'light'},
 {tier:'efficient',theme:'light'},
 {tier:'minimal',theme:'light'},
 {tier:'balanced',theme:'dark'},
 {tier:'minimal',theme:'dark'},
];
const results=[];const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 for(const cfg of configurations){
  const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1});
  const page=await context.newPage();const errors=[];
  page.on('pageerror',e=>errors.push('PAGE '+e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});
  const response=await page.goto(`http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html?tier=${cfg.tier}`,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>window.roomColorTest?.loaded===true,null,{timeout:90000});
  const materials=await page.evaluate(()=>window.applyNerdlyyColorPalette());
  await page.evaluate(theme=>window.setTheme(theme),cfg.theme);
  await page.waitForTimeout(650);
  const info=await page.evaluate(()=>({
    loaded:window.roomColorTest.loaded,
    clipCount:window.roomColorTest.clips,
    errors:window.roomColorTest.errors,
    materialResults:window.roomColorTest.materialResults,
    exposure:document.querySelector('model-viewer').exposure,
    toneMapping:document.querySelector('model-viewer').toneMapping,
    environment:document.querySelector('model-viewer').environmentImage,
    minimumRenderScale:document.querySelector('model-viewer').constructor.minimumRenderScale,
    shadowIntensity:document.querySelector('model-viewer').shadowIntensity,
  }));
  const name=`final-${cfg.tier}-${cfg.theme}`;
  await page.screenshot({path:out+name+'.png'});
  results.push({...cfg,status:response?.status(),...info,browserErrors:errors});
  console.log('CAPTURED',name,JSON.stringify({status:response?.status(),clips:info.clipCount,exposure:info.exposure,toneMapping:info.toneMapping,environment:info.environment,minRenderScale:info.minimumRenderScale,shadow:info.shadowIntensity,materialFailures:Object.entries(materials).filter(([,v])=>v!==true),browserErrors:errors.length}));
  if(!info.loaded||info.clipCount!==197||info.errors.length||Object.values(materials).some(v=>v!==true))throw new Error(`Verification failed for ${name}`);
  await context.close();
 }
 // One wider composition confirms the Teacher, stage, wall panels and board together.
 const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1});
 const page=await context.newPage();await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html?tier=balanced',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.roomColorTest?.loaded===true,null,{timeout:90000});
 await page.evaluate(()=>window.applyNerdlyyColorPalette());await page.evaluate(()=>window.setWideCamera());await page.waitForTimeout(650);
 await page.screenshot({path:out+'final-balanced-wide.png'});await context.close();
 writeFileSync(out+'final-quality-matrix.json',JSON.stringify(results,null,2));
 console.log('MATRIX_DONE',results.length,'tier/theme cases; 1 wide camera render');
}catch(e){console.error('FINAL_BROWSER_TEST_FAILED',e.stack||String(e));process.exitCode=1;}finally{await browser.close();}

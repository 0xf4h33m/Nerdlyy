import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push('PAGE '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});
const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const resp=await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html',{waitUntil:'domcontentloaded',timeout:30000});
 console.log('PAGE',resp?.status());
 await page.waitForFunction(()=>window.roomColorTest?.loaded===true,null,{timeout:120000});
 await page.waitForTimeout(1500);
 const base=await page.evaluate(()=>({clipCount:window.roomColorTest.clips,errors:window.roomColorTest.errors,exposure:document.querySelector('model-viewer').exposure,toneMapping:document.querySelector('model-viewer').toneMapping}));
 console.log('SCENE_LOADED',JSON.stringify(base));
 const cases=[
  {name:'current-overlays',exposure:1.3,toneMapping:'aces',overlays:true,tier:'balanced',theme:'light'},
  {name:'current-no-overlays',exposure:1.3,toneMapping:'aces',overlays:false,tier:'balanced',theme:'light'},
  {name:'exposure-1-0-aces',exposure:1.0,toneMapping:'aces',overlays:false,tier:'balanced',theme:'light'},
  {name:'exposure-0-95-aces',exposure:0.95,toneMapping:'aces',overlays:false,tier:'balanced',theme:'light'},
  {name:'exposure-1-0-neutral',exposure:1.0,toneMapping:'neutral',overlays:false,tier:'balanced',theme:'light'},
  {name:'exposure-1-0-agx',exposure:1.0,toneMapping:'agx',overlays:false,tier:'balanced',theme:'light'},
  {name:'base-cinematic',exposure:1.0,toneMapping:'aces',overlays:false,tier:'cinematic',theme:'light'},
  {name:'base-high',exposure:1.0,toneMapping:'aces',overlays:false,tier:'high',theme:'light'},
  {name:'base-balanced',exposure:1.0,toneMapping:'aces',overlays:false,tier:'balanced',theme:'light'},
  {name:'base-efficient',exposure:1.0,toneMapping:'aces',overlays:false,tier:'efficient',theme:'light'},
  {name:'base-minimal',exposure:1.0,toneMapping:'aces',overlays:false,tier:'minimal',theme:'light'},
 ];
 const result=[];
 for(const cfg of cases){
  const state=await page.evaluate(c=>window.setRoomLook(c),cfg);
  await page.waitForTimeout(900);
  await page.screenshot({path:out+cfg.name+'.png'});
  result.push({name:cfg.name,...state,loaded:true,errors:[...errors]});
  console.log('CAPTURED',cfg.name,JSON.stringify(state));
 }
 writeFileSync(out+'renderer-comparison.json',JSON.stringify({scene:base,cases:result,browserErrors:errors},null,2));
 console.log('DONE',result.length,'cases','errors',errors.length);
}catch(e){console.error('TEST_FAILED',e.stack||String(e));console.error(errors);process.exitCode=1;}finally{await browser.close();}

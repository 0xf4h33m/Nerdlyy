import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push('PAGE '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});
const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const response=await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html',{waitUntil:'domcontentloaded',timeout:30000});
 console.log('PAGE',response?.status());
 await page.waitForFunction(()=>window.roomColorTest?.loaded===true,null,{timeout:120000});
 await page.waitForTimeout(1000);
 const cases=[
  {name:'palette-before-current',exposure:1.0,toneMapping:'aces',shade:true,glow:false},
  {name:'palette-after-brand',exposure:1.0,toneMapping:'aces',shade:false,glow:false,palette:true},
  {name:'palette-after-subtle-shade',exposure:1.0,toneMapping:'aces',shade:true,glow:false,palette:true},
  {name:'palette-after-full-original-lighting',exposure:1.0,toneMapping:'aces',shade:true,glow:true,palette:true},
  {name:'palette-dark-theme',exposure:1.0,toneMapping:'aces',shade:false,glow:false,palette:true,theme:'dark'},
 ];
 const results=[];
 for(const c of cases){
  if(c.palette){const p=await page.evaluate(()=>window.applyNerdlyyColorPalette());console.log('PALETTE',JSON.stringify(p));}
  const settings=await page.evaluate(x=>window.setRoomLook(x),{...c,overlays:false});
  await page.waitForTimeout(800);
  await page.screenshot({path:out+c.name+'.png'});
  const info=await page.evaluate(()=>({exposure:document.querySelector('model-viewer').exposure,toneMapping:document.querySelector('model-viewer').toneMapping,clipCount:document.querySelector('model-viewer').availableAnimations.length}));
  results.push({name:c.name,settings,info});
  console.log('CAPTURED',c.name,JSON.stringify(settings));
 }
 writeFileSync(out+'palette-comparison.json',JSON.stringify({results,browserErrors:errors},null,2));
 console.log('DONE',results.length,'browser errors',errors.length,'unique',JSON.stringify([...new Set(errors)]));
}catch(e){console.error('FAILED',e.stack||String(e));console.error(errors);process.exitCode=1;}finally{await browser.close();}

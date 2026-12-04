import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push('PAGE '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});
const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const response=await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html?tier=balanced',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.roomColorTest?.loaded===true,null,{timeout:90000});
 await page.waitForFunction(()=>Object.keys(window.roomColorTest?.materialResults||{}).length>=19,null,{timeout:30000});
 await page.evaluate(()=>window.setWideCamera());
 const cases=[
  {name:'plants-studio-075',environment:'/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr',exposure:0.75},
  {name:'plants-studio-080',environment:'/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr',exposure:0.80},
  {name:'plants-studio-085',environment:'/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr',exposure:0.85},
  {name:'plants-studio-090',environment:'/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr',exposure:0.90},
  {name:'plants-neutral-085',environment:'neutral',exposure:0.85},
 ];
 const results=[];
 for(const c of cases){
  const state=await page.evaluate(x=>window.setRenderLook(x),c);
  await page.waitForTimeout(2100);
  await page.screenshot({path:out+c.name+'.png'});
  results.push({name:c.name,...state});
  console.log('CAPTURED',c.name,JSON.stringify(state));
 }
 const state=await page.evaluate(()=>({clips:window.roomColorTest.clips,materialResults:window.roomColorTest.materialResults,loadErrors:window.roomColorTest.errors}));
 writeFileSync(out+'plant-lighting-results.json',JSON.stringify({results,state,browserErrors:errors},null,2));
 console.log('DONE',results.length,'cases','clips',state.clips,'materialSuccess',Object.values(state.materialResults).filter(x=>x===true).length,'browserErrors',errors.length);
}catch(e){console.error('FAILED',e.stack||String(e));console.error(errors);process.exitCode=1;}finally{await browser.close();}

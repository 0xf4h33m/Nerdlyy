import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1});const page=await context.newPage();const errors=[];
page.on('pageerror',e=>errors.push('PAGE '+e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Mesh is missing primitive index association'))errors.push('CONSOLE '+m.text());});
const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const response=await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html?tier=balanced&exposure=0.8',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.roomColorTest?.loaded&&window.roomColorTest?.materialReady&&window.roomColorTest?.environmentReady,null,{timeout:90000});
 await page.evaluate(()=>window.setWideCamera());
 const cases=[
  {name:'web-ibl-40-aces-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-40.hdr',tone:'aces',exposure:0.8},
  {name:'web-ibl-48-aces-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-48.hdr',tone:'aces',exposure:0.8},
  {name:'web-ibl-52-aces-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr',tone:'aces',exposure:0.8},
  {name:'web-ibl-56-aces-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-56.hdr',tone:'aces',exposure:0.8},
  {name:'web-ibl-52-agx-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr',tone:'agx',exposure:0.8},
  {name:'web-ibl-56-agx-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-56.hdr',tone:'agx',exposure:0.8},
  {name:'web-ibl-52-agx-090',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr',tone:'agx',exposure:0.9},
 ];
 const results=[];
 for(const c of cases){
  const look=await page.evaluate(x=>window.setRenderLook({environment:x.env,exposure:x.exposure,toneMapping:x.tone}),c);
  await page.waitForTimeout(1000);await page.screenshot({path:out+c.name+'.png'});
  const meta=await page.evaluate(()=>({loaded:window.roomColorTest.loaded,clips:window.roomColorTest.clips,env:document.querySelector('model-viewer').environmentImage,exposure:document.querySelector('model-viewer').exposure,toneMapping:document.querySelector('model-viewer').toneMapping,materials:Object.keys(window.roomColorTest.materialResults).length,failed:Object.entries(window.roomColorTest.materialResults).filter(([,v])=>v!==true)}));
  results.push({name:c.name,...look,...meta});console.log('CAPTURED',JSON.stringify(results.at(-1)));
 }
 writeFileSync(out+'web-tonemap-comparison.json',JSON.stringify({results,browserErrors:errors},null,2));
 console.log('DONE',results.length,'cases','errors',errors.length,'HTTP',response?.status());
}catch(e){console.error(e.stack||String(e));process.exitCode=1;}finally{await browser.close();}

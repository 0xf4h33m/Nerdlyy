import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1});
const page=await context.newPage();const errors=[];
page.on('pageerror',e=>errors.push('PAGE '+e.message));
page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text());});
const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const response=await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html?tier=balanced&exposure=0.8',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.roomColorTest?.loaded===true&&window.roomColorTest?.materialReady===true&&window.roomColorTest?.environmentReady===true,null,{timeout:90000});
 await page.evaluate(()=>window.setWideCamera());
 const state=await page.evaluate(()=>({clips:window.roomColorTest.clips,materials:window.roomColorTest.materialResults,environment:window.roomColorTest.activeEnvironment,exposure:window.roomColorTest.activeExposure}));
 console.log('INITIAL',JSON.stringify({status:response?.status(),clips:state.clips,materials:Object.keys(state.materials).length,failed:Object.entries(state.materials).filter(([,v])=>v!==true)}));
 const cases=[
  {name:'full-brightness-custom-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr'},
  {name:'web-ibl-18-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-18.hdr'},
  {name:'web-ibl-22-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-22.hdr'},
  {name:'web-ibl-26-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-26.hdr'},
  {name:'web-ibl-30-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-30.hdr'},
  {name:'web-ibl-34-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-34.hdr'},
  {name:'web-ibl-40-080',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-40.hdr'},
  {name:'built-in-neutral-080',env:'neutral'},
 ];
 const results=[];
 for(let i=0;i<cases.length;i++){
  const c=cases[i];
  if(i>0) await page.evaluate(x=>window.setRenderLook({environment:x.env,exposure:0.8}),c);
  await page.waitForTimeout(1200);
  await page.screenshot({path:out+'web-'+c.name+'.png'});
  const meta=await page.evaluate(()=>({environment:document.querySelector('model-viewer').environmentImage,exposure:document.querySelector('model-viewer').exposure,toneMapping:document.querySelector('model-viewer').toneMapping,environmentReady:window.roomColorTest.environmentReady,clips:window.roomColorTest.clips,materialCount:Object.keys(window.roomColorTest.materialResults).length,failed:Object.entries(window.roomColorTest.materialResults).filter(([,v])=>v!==true)}));
  results.push({name:c.name,...meta});
  console.log('CAPTURED',JSON.stringify(results.at(-1)));
 }
 writeFileSync(out+'web-ibl-calibration.json',JSON.stringify({results,initial:state,browserErrors:errors},null,2));
 console.log('DONE',results.length,'browser errors',errors.length);
}catch(e){console.error('FAILED',e.stack||String(e));console.error(errors);process.exitCode=1;}finally{await browser.close();}

import {chromium} from '../../web/frontend/node_modules/playwright/index.mjs';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1});const page=await context.newPage();const consoleErrors=[],pageErrors=[],failed=[],responses=[];
page.on('pageerror',e=>pageErrors.push(e.message));
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Mesh is missing primitive index association'))consoleErrors.push(m.text());});
page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
page.on('response',r=>{if(r.url().includes('room-v3-baked-test.glb')||r.url().includes('teacher-room-v2.glb')||r.url().includes('nerdlyy-web-ibl-52.hdr'))responses.push({url:r.url(),status:r.status()});});
const root='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const resp=await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test-baked.html?tier=balanced&exposure=0.8&env=/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.roomColorTest?.loaded&&window.roomColorTest?.materialReady&&window.roomColorTest?.environmentReady,null,{timeout:120000});
 await page.waitForFunction(()=>document.querySelector('#teacher')?.src?.includes('teacher-room-v2.glb'),null,{timeout:20000}).catch(()=>{});
 await page.evaluate(()=>window.setWideCamera());
 await page.waitForTimeout(1000);
 const initial=await page.evaluate(()=>{const v=document.querySelector('model-viewer');return{clips:v.availableAnimations.length,bakedCount:window.roomColorTest.bakedMaterials.length,baked:window.roomColorTest.bakedMaterials,env:v.environmentImage,exposure:v.exposure,tone:v.toneMapping,errors:window.roomColorTest.errors}});
 console.log('INITIAL',JSON.stringify({http:resp.status(),clips:initial.clips,bakedCount:initial.bakedCount,missingMaps:initial.baked.filter(m=>!m.base||!m.roughness||!m.normal),environment:initial.env,exposure:initial.exposure,tone:initial.tone}));
 const tiers=['cinematic','high','balanced','efficient','minimal'];const results=[];
 for(const tier of tiers){
  const state=await page.evaluate(t=>window.setTier(t),tier);
  await page.waitForTimeout(900);
  await page.screenshot({path:root+'baked-tier-'+tier+'.png'});
  const snapshot=await page.evaluate(()=>{const v=document.querySelector('model-viewer');const sample=window.roomColorTest.bakedMaterials.find(m=>m.name.includes('MAT_WALL_WHITE'));const mat=sample?v.model.getMaterialByName(sample.name):null;return{tier:window.roomColorTest.tier,clips:v.availableAnimations.length,environment:v.environmentImage,exposure:v.exposure,tone:v.toneMapping,shadowIntensity:v.shadowIntensity,renderScale:v.dataset.renderScale||null,sampleBakedMaterial:sample?.name||null,sampleBaseFactor:mat?Array.from(mat.pbrMetallicRoughness.baseColorFactor):null,sampleHasMaps:sample?{base:sample.base,roughness:sample.roughness,normal:sample.normal}:null};});
  results.push({tier,state,...snapshot});console.log('TIER',JSON.stringify(results.at(-1)));
 }
 const tierColorEqual=results.every(x=>JSON.stringify(x.sampleBaseFactor)===JSON.stringify(results[0].sampleBaseFactor));
 const light=await page.evaluate(()=>window.setTheme('light'));await page.waitForTimeout(300);await page.screenshot({path:root+'baked-room-light-theme.png'});
 const dark=await page.evaluate(()=>window.setTheme('dark'));await page.waitForTimeout(300);await page.screenshot({path:root+'baked-room-dark-theme.png'});
 const report={httpStatus:resp.status(),initial,results,tierColorEqual,light,dark,responses,consoleErrors,pageErrors,failed};
 writeFileSync(root+'baked-room-five-tier-test.json',JSON.stringify(report,null,2));
 console.log('FINAL',JSON.stringify({http:resp.status(),bakedMaterials:initial.bakedCount,missingMaps:initial.baked.filter(m=>!m.base||!m.roughness||!m.normal).length,clips:initial.clips,tiers:results.map(t=>t.tier),tierColorEqual,responses,consoleErrors,pageErrors,failed},null,2));
 if(resp.status()!==200||initial.bakedCount!==42||initial.baked.some(m=>!m.base||!m.roughness||!m.normal)||initial.clips!==197||!tierColorEqual||consoleErrors.length||pageErrors.length||failed.length||responses.some(r=>r.status!==200))process.exitCode=1;
}catch(e){console.error('BAKED_TIER_TEST_FAILED',e.stack||String(e));console.error({consoleErrors,pageErrors,failed,responses});process.exitCode=1;}finally{await browser.close();}

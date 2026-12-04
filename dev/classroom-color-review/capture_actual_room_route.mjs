import {chromium} from '../../web/frontend/node_modules/playwright/index.mjs';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});const page=await context.newPage();const consoleErrors=[];const pageErrors=[];const failed=[];const responses=[];
page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Mesh is missing primitive index association'))consoleErrors.push(m.text());});
page.on('pageerror',e=>pageErrors.push(e.message));
page.on('requestfailed',r=>failed.push({url:r.url(),failure:r.failure()?.errorText}));
page.on('response',r=>{if(r.url().includes('nerdlyy-web-ibl')||r.url().includes('/generated/room-v3.glb')||r.url().includes('/generated/teacher-room-v2.glb'))responses.push({url:r.url(),status:r.status(),type:r.headers()['content-type']});});
try{
 const response=await page.goto('http://127.0.0.1:3002/room',{waitUntil:'domcontentloaded',timeout:30000});
 console.log('PAGE_RESPONSE',response?.status());
 await page.waitForFunction(()=>{
  const v=document.querySelector('model-viewer');
  return !!v&&v.loaded===true&&!!v.model;
 },null,{timeout:90000});
 await page.waitForFunction(()=>document.querySelector('model-viewer')?.classList.contains('visible'),null,{timeout:30000}).catch(()=>{});
 await page.waitForTimeout(2000);
 const info=await page.evaluate(()=>{
  const v=document.querySelector('model-viewer');
  const get=n=>{try{const m=v.model?.getMaterialByName(n);if(!m)return null;const f=m.pbrMetallicRoughness?.baseColorFactor;return {name:n,base:f?.toString?.()??String(f),metallic:m.pbrMetallicRoughness?.metallicFactor,roughness:m.pbrMetallicRoughness?.roughnessFactor};}catch(e){return {name:n,error:String(e)}}};
  return {
   url:location.href,
   title:document.title,
   roomLoaded:v.loaded,
   src:v.src,
   environmentImage:v.environmentImage,
   exposure:v.exposure,
   toneMapping:v.toneMapping,
   shadowIntensity:v.shadowIntensity,
   shadowSoftness:v.shadowSoftness,
   visible:v.classList.contains('visible'),
   performanceTier:v.dataset.performanceTier,
   animationCount:v.availableAnimations?.length,
   materials:['MAT_WALL_WHITE','MAT_WALL_WARM','MAT_WALL_SOFTGREY','MAT_CEILING','MAT_BOARD_SCREEN','MAT_ROOM_PLANT_ICE','MAT_ROOM_PLANT_AQUA','MAT_ROOM_PLANT_POT','MAT_FLOOR_PORCELAIN','MAT_TEAL_LED','MAT_CEILING_LED'].map(get),
   sceneBackground:getComputedStyle(v).backgroundColor,
   sceneFilters:getComputedStyle(v).filter,
   sceneOpacity:getComputedStyle(v).opacity,
  };
 });
 await page.screenshot({path:'/home/kali/Nerdlyy/dev/classroom-color-review/actual-web-room-final.png'});
 writeFileSync('/home/kali/Nerdlyy/dev/classroom-color-review/actual-web-room-final.json',JSON.stringify({info,responses,consoleErrors,pageErrors,failed},null,2));
 console.log('ACTUAL_ROOM_RESULT',JSON.stringify({info,responses,consoleErrors:consoleErrors.slice(0,20),pageErrors,failed},null,2));
 if(response?.status()!==200||!info.roomLoaded||info.environmentImage!=='/nerdlyy/studio/nerdlyy-web-ibl-52.hdr')process.exitCode=1;
}catch(e){console.error('ACTUAL_ROUTE_TEST_FAILED',e.stack||String(e));console.error({consoleErrors,pageErrors,failed,responses});process.exitCode=1;}finally{await browser.close();}

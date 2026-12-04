import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],
});
const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const browserErrors=[];
page.on('pageerror',(error)=>browserErrors.push(error.message));
page.on('console',(message)=>{if(message.type()==='error')browserErrors.push(message.text());});
try {
  const response=await page.goto('http://127.0.0.1:8138/dev/classroom-blender-review/test_extra_model.html',{waitUntil:'domcontentloaded',timeout:30000});
  if(!response?.ok()) throw new Error(`Test page returned HTTP ${response?.status()}`);
  await page.waitForFunction(()=>window.__nerdlyyAnimationCheck?.done===true,null,{timeout:65000});
  const result=await page.evaluate(()=>window.__nerdlyyAnimationCheck);
  await page.screenshot({path:'/home/kali/Nerdlyy/dev/classroom-blender-review/teacher-animation-runtime.png'});
  const output={...result,browserErrors};
  writeFileSync('/home/kali/Nerdlyy/dev/classroom-blender-review/teacher-animation-runtime.json',JSON.stringify(output,null,2));
  console.log(JSON.stringify(output,null,2));
  if(result.timeout || result.errors?.length || result.missing?.length || !result.idleBodyActive || !result.idleFaceActive || result.clipCount!==197) process.exitCode=1;
} catch(error) {
  console.error('BROWSER_TEST_FAILED',error.stack||String(error));
  console.error('BROWSER_ERRORS',browserErrors);
  process.exitCode=1;
} finally { await browser.close(); }

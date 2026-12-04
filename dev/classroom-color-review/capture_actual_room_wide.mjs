import {chromium} from '../../web/frontend/node_modules/playwright/index.mjs';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});const page=await context.newPage();const errors=[];const responses=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Mesh is missing primitive index association'))errors.push(m.text());});
page.on('response',r=>{if(r.url().includes('nerdlyy-web-ibl-52')||r.url().includes('room-v3.glb')||r.url().includes('teacher-room-v2.glb'))responses.push({url:r.url(),status:r.status()});});
try{
 const resp=await page.goto('http://127.0.0.1:3002/room',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>{const v=document.querySelector('model-viewer');return v?.loaded===true&&!!v.model;},null,{timeout:90000});
 const buttonLabels=await page.locator('button').allTextContents();
 const reject=page.getByRole('button',{name:/Reject optional/i});
 if(await reject.count())await reject.first().click().catch(()=>{});
 const wide=page.getByRole('button',{name:/Wide/i});
 if(await wide.count())await wide.first().click().catch(()=>{});
 await page.waitForTimeout(2200);
 const info=await page.evaluate(()=>{const v=document.querySelector('model-viewer');return{title:document.title,src:v.src,environmentImage:v.environmentImage,exposure:v.exposure,toneMapping:v.toneMapping,performanceTier:v.dataset.performanceTier,loaded:v.loaded,visible:getComputedStyle(v).opacity,clips:v.availableAnimations.length,shadowIntensity:v.shadowIntensity,bodyTheme:document.documentElement.dataset.theme,buttons:[...document.querySelectorAll('button')].map(x=>x.textContent?.trim()).filter(Boolean).slice(0,24)}});
 const path='/home/kali/Nerdlyy/dev/classroom-color-review/actual-web-room-wide-final.png';await page.screenshot({path});
 writeFileSync('/home/kali/Nerdlyy/dev/classroom-color-review/actual-web-room-wide-final.json',JSON.stringify({httpStatus:resp.status(),info,responses,errors},null,2));
 console.log('ACTUAL_WIDE_RESULT',JSON.stringify({httpStatus:resp.status(),info,responses,errors},null,2));
}catch(e){console.error(e.stack||String(e));process.exitCode=1;}finally{await browser.close();}

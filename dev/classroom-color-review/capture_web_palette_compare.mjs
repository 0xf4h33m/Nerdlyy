import {chromium} from '../../web/frontend/node_modules/playwright/index.mjs';
import {writeFileSync} from 'node:fs';
const b=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const resp=await p.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html?tier=balanced',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.roomColorTest?.loaded&&window.roomColorTest?.materialReady&&window.roomColorTest?.environmentReady,null,{timeout:90000});
 await p.evaluate(()=>window.setWideCamera());
 const cases=[
  {name:'current-materials-webibl-52',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr',palette:false,exposure:0.8},
  {name:'deeper-neutrals-webibl-52',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr',palette:true,exposure:0.8},
  {name:'deeper-neutrals-webibl-56',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-56.hdr',palette:true,exposure:0.8},
  {name:'deeper-neutrals-webibl-52-exp090',env:'/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr',palette:true,exposure:0.9},
 ];
 const results=[];
 for(const x of cases){
  const look=await p.evaluate(v=>window.setRenderLook({environment:v.env,exposure:v.exposure,toneMapping:'aces'}),x);
  let paletteResult={};if(x.palette)paletteResult=await p.evaluate(()=>window.applyDeeperClassroomNeutrals());
  await p.waitForTimeout(1100);await p.screenshot({path:out+x.name+'.png'});
  results.push({...x,look,paletteResult,clips:await p.evaluate(()=>window.roomColorTest.clips)});
  console.log('CAPTURED',JSON.stringify(results.at(-1)));
 }
 writeFileSync(out+'web-palette-comparison.json',JSON.stringify({httpStatus:resp.status(),results,errors:errs},null,2));
}catch(e){console.error(e.stack||String(e));process.exitCode=1;}finally{await b.close();}

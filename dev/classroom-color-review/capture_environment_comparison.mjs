import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const out='/home/kali/Nerdlyy/dev/classroom-color-review/';
try{
 const res=await page.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test.html',{waitUntil:'domcontentloaded',timeout:30000});
 await page.waitForFunction(()=>window.roomColorTest?.loaded===true,null,{timeout:120000});
 await page.evaluate(()=>window.applyNerdlyyColorPalette());
 const neutral='neutral';
 const cases=[
  {name:'env-sunrise-1-0',exposure:1,toneMapping:'aces',environment:'/web/frontend/public/nerdlyy/studio/spruit-sunrise-1k.hdr'},
  {name:'env-neutral-1-0',exposure:1,toneMapping:'aces',environment:neutral},
  {name:'env-neutral-0-95',exposure:.95,toneMapping:'aces',environment:neutral},
  {name:'env-neutral-1-05',exposure:1.05,toneMapping:'aces',environment:neutral},
  {name:'env-neutral-1-0-agx',exposure:1,toneMapping:'agx',environment:neutral},
 ];
 const results=[];
 for(const c of cases){
  const s=await page.evaluate(x=>window.setRoomLook({...x,overlays:false,shade:false,glow:false}),c);
  await page.waitForTimeout(1800);
  await page.screenshot({path:out+c.name+'.png'});
  results.push({name:c.name,settings:s});
  console.log('CAPTURED',c.name,JSON.stringify(s));
 }
 writeFileSync(out+'environment-comparison.json',JSON.stringify({results,errors},null,2));
 console.log('DONE',results.length,'console errors',errors.length,'unique',JSON.stringify([...new Set(errors)]));
}catch(e){console.error('FAILED',e.stack||String(e));console.error(errors);process.exitCode=1;}finally{await browser.close();}

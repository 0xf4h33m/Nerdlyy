import {chromium} from '../../web/frontend/node_modules/playwright/index.mjs';
import {writeFileSync} from 'node:fs';
const b=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1});const root='/home/kali/Nerdlyy/dev/classroom-color-review/';const results=[];
try{
 for(const [name,src] of [['light-25','/dev/classroom-color-review/room-v3-baked-light-25.glb'],['light-35','/dev/classroom-color-review/room-v3-baked-light-35.glb']]){
  const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Mesh is missing primitive index association'))errors.push(m.text());});
  const r=await p.goto('http://127.0.0.1:8139/dev/classroom-color-review/room-render-test-baked.html?tier=balanced&exposure=0.8&env=/web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr&src='+encodeURIComponent(src),{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.roomColorTest?.loaded&&window.roomColorTest?.materialReady&&window.roomColorTest?.environmentReady,null,{timeout:120000});
  await p.evaluate(()=>window.setWideCamera());await p.waitForTimeout(800);await p.screenshot({path:root+name+'.png'});
  const data=await p.evaluate(()=>({clips:document.querySelector('model-viewer').availableAnimations.length,loaded:document.querySelector('model-viewer').loaded,baked:window.roomColorTest.bakedMaterials.length,env:document.querySelector('model-viewer').environmentImage,exposure:document.querySelector('model-viewer').exposure,theme:document.body.dataset.theme}));
  results.push({name,src,status:r.status(),...data,errors});console.log('CAPTURED',JSON.stringify(results.at(-1)));await p.close();
 }
 writeFileSync(root+'light-balance-compare.json',JSON.stringify(results,null,2));
}catch(e){console.error(e.stack||String(e));process.exitCode=1;}finally{await b.close();}

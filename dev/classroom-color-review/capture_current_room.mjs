import { chromium } from '../../web/frontend/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'],
});
const tiers=['cinematic','high','balanced','efficient','minimal'];
const cases=[...tiers.map(tier=>({tier,theme:'light'})),{tier:'balanced',theme:'dark'},{tier:'minimal',theme:'dark'}];
const results=[];
try {
 for (const item of cases) {
  const context=await browser.newContext({viewport:{width:1600,height:900},deviceScaleFactor:1});
  await context.addInitScript(({tier,theme})=>{
    localStorage.setItem('nerdlyy-classroom-quality',tier);
    localStorage.setItem('nerdlyy-theme',theme);
    localStorage.removeItem('nerdlyy-classroom-active-quality');
  },item);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push('PAGE: '+e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push('CONSOLE: '+m.text());});
  const response=await page.goto('http://127.0.0.1:3000/room',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('[data-nerdlyy-room]',{timeout:60000});
  await page.waitForFunction(()=>{
    const viewer=document.querySelector('model-viewer');
    return viewer && viewer.loaded && viewer.model && document.querySelector('.container.loaded');
  },null,{timeout:90000});
  await page.waitForTimeout(1500);
  const info=await page.evaluate(()=>{
    const viewer=document.querySelector('model-viewer');
    const room=document.querySelector('[data-nerdlyy-room]');
    const shade=room?.querySelector('[class*="lightingShade"]');
    const glow=room?.querySelector('[class*="lightingGlow"]');
    const style=x=>x?{opacity:getComputedStyle(x).opacity,display:getComputedStyle(x).display,mixBlendMode:getComputedStyle(x).mixBlendMode,background:getComputedStyle(x).backgroundImage}:null;
    return {
      url:location.pathname,theme:document.documentElement.dataset.theme||'light-default',tier:room?.dataset.performanceTier||viewer?.dataset.performanceTier||null,
      loaded:viewer?.loaded,src:viewer?.getAttribute('src'),environmentImage:viewer?.environmentImage,exposure:viewer?.exposure,toneMapping:viewer?.toneMapping,
      shade:style(shade),glow:style(glow),canvasCount:viewer?.shadowRoot?.querySelectorAll('canvas').length||0,
      viewerSize:viewer?{width:viewer.clientWidth,height:viewer.clientHeight}:null,
      textContent:room?.innerText?.slice(0,160),
    };
  });
  const name=`current-${item.tier}-${item.theme}`;
  await page.screenshot({path:`/home/kali/Nerdlyy/dev/classroom-color-review/${name}.png`,fullPage:false});
  results.push({...item,status:response?.status(),...info,errors});
  console.log(name,JSON.stringify({status:response?.status(),loaded:info.loaded,tier:info.tier,exposure:info.exposure,toneMapping:info.toneMapping,shadeOpacity:info.shade?.opacity,glowOpacity:info.glow?.opacity,errors:errors.length}));
  await context.close();
 }
 writeFileSync('/home/kali/Nerdlyy/dev/classroom-color-review/current-render-matrix.json',JSON.stringify(results,null,2));
 console.log('MATRIX_DONE',results.length);
} finally {await browser.close();}

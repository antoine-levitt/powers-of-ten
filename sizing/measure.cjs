// Run from the atlas checkout on Linux with playwright-core and Chrome available.
// Only the public viewer and its assets are served, on a loopback port.
const {chromium} = require('playwright-core');
const fs = require('node:fs');
const http = require('node:http');
const types = {js:'application/javascript',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png'};
const server = http.createServer((request,response)=>{
  const file = request.url.split('?')[0].slice(1) || 'index.html';
  if(file==='empty') {
    response.setHeader('content-type','text/html');
    return response.end('<meta name="viewport" content="width=device-width">');
  }
  const publicFile=file==='index.html' || /^[a-z0-9-]+\.(js|css|webp|png)$/.test(file);
  if(!publicFile || !fs.existsSync(file)) {
    response.writeHead(404);
    return response.end();
  }
  response.setHeader('content-type',types[file.split('.').pop()]);
  response.end(fs.readFileSync(file));
});

const mobile = {viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2};
async function memoryTour(browser,url,stress) {
  const page = await browser.newPage({...mobile,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>{throw error});
  const browserSession = await browser.newBrowserCDPSession();
  const tab = await page.context().newCDPSession(page);
  let base;
  async function measure(label) {
    await page.waitForTimeout(150);
    await tab.send('HeapProfiler.collectGarbage');
    const {usedSize} = await tab.send('Runtime.getHeapUsage');
    const {processInfo} = await browserSession.send('SystemInfo.getProcessInfo');
    let sum = 0;
    for(const {id} of processInfo) {
      const file = '/proc/'+id+'/smaps_rollup';
      const match = fs.readFileSync(file,'utf8').match(/^Pss:\s+(\d+)/m);
      sum += Number(match[1])/1024;
    }
    base ??= sum;
    console.log(label,'PSS delta (MiB)',Math.round(sum-base),'JS heap (MiB)',(usedSize/2**20).toFixed(1));
  }
  await page.goto(url+'empty');
  await measure('blank');
  await page.goto(url+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  await measure('opening');
  console.log('Response body bytes',await page.evaluate(()=>['resource','navigation']
    .flatMap(type=>performance.getEntriesByType(type)).reduce((n,e)=>n+e.decodedBodySize,0)));
  for(const name of ['leaf/surface','leaf/epidermis','leaf/stoma','leaf/mitochondrion',
    'leaf/chloroplast','leaf/granum','leaf/water','leaf/chlorophyll','leaf/magnesium',
    'slice','cloth','print','leaf']) {
    await page.evaluate(k=>{location.hash=k},name);
    await page.waitForTimeout(60);
    await page.waitForSelector('#loading',{state:'hidden'});
    if(['leaf/magnesium','leaf','print','slice','cloth'].includes(name)) await measure(name);
  }
  // A repeated tour distinguishes allocator high water marks from live
  // models retained on every visit. Leave this off for the short run.
  if(stress) {
    for(let i=1;i<=5;i++) {
      for(const id of ['slice','cloth','print','leaf']) {
        await page.evaluate(id=>{location.hash=id},id);
        await page.waitForFunction(id=>specimens[id].scene && document.querySelector('#loading').hidden,id);
        const live=await page.evaluate(()=>Object.keys(specimens).filter(k=>specimens[k].scene || specimens[k].draw));
        if(live.length!==1 || live[0]!==id) throw new Error('Retained specimens '+live);
      }
      await measure('tour '+i);
    }
  }
  return page;
}

// One jittered point per bin. Repeated epidermis is one sample of the motif.
// The water and TODO counts can overlap. Tag the actual water picker to
// distinguish oxygen in water from oxygen in a pigment.
function survey() {
  let seed = 12345678;
  const rand = ()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  function sample(s,cx,cy,w,h) {
    const level = s.stage(1e-9/390);
    const counts = {points:0,todo:0,water:0,both:0,todos:{},fluids:{}};
    const original = water.inspect;
    let fluid;
    water.inspect = (point,level,parent)=>{
      fluid = parent.title;
      return original(point,level,parent);
    };
    try {
      for(let i=0;i<36;i++) for(let j=0;j<30;j++) {
        const point = {x:cx+((i+rand())/36-.5)*w,y:cy+((j+rand())/30-.5)*h};
        fluid = null;
        const {todo} = s.inspect(point,level);
        counts.points++;
        if(todo) {
          counts.todo++;
          counts.todos[todo.id] = (counts.todos[todo.id]||0)+1;
        }
        if(fluid) {
          counts.water++;
          counts.fluids[fluid] = (counts.fluids[fluid]||0)+1;
          if(todo) counts.both++;
        }
      }
    } finally { water.inspect = original; }
    return counts;
  }
  const a = specimens.leaf.scene, b = makeSlice();
  return {skin:sample(a,a.centre.x,a.centre.y,a.pavement.width*1e-6,a.pavement.height*1e-6),
    section:sample(b,b.width/2,b.height/2,b.width,b.height)};
}

async function motion(browser,url) {
  const page = await browser.newPage({...mobile,reducedMotion:'no-preference'});
  page.setDefaultTimeout(5000);
  await page.goto(url+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  for(let i=0;i<6;i++) {
    await page.tap('#stage');
    await page.evaluate(()=>{
      window.times=[];
      window.handle=requestAnimationFrame(function tick(t){
        times.push(t);
        window.handle=requestAnimationFrame(tick);
      });
    });
    await page.tap('#find');
    await page.waitForSelector('#pin',{state:'visible'});
    const gaps = await page.evaluate(()=>{
      cancelAnimationFrame(window.handle);
      return times.slice(1).map((t,j)=>t-times[j]).sort((a,b)=>a-b);
    });
    console.log(await page.innerText('#stage span'),'frames',gaps.length,'median/p95/max (ms)',
      ...[.5,.95,1].map(q=>Math.round(gaps[Math.floor(q*(gaps.length-1))])));
  }
}

server.listen(0,'127.0.0.1',async()=>{
  try {
    const url = 'http://127.0.0.1:'+server.address().port+'/';
    const stress=process.env.STRESS==='1';
    const runs=stress ? 1 : 3;
    for(let i=0;i<runs;i++) {
      const browser = await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
      try {
        console.log('Chrome',browser.version());
        const page = await memoryTour(browser,url,stress);
        if(i===runs-1 && !stress) {
          console.log(await page.evaluate(survey));
          await page.close();
          await motion(browser,url);
        }
      } finally { await browser.close(); }
    }
  } finally { server.close(); }
});

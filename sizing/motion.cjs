// Isolate the moving canvas (no SVG or gesture handler). Compare the same
// 31-frame path with and without reusing a padded preview. Run after bundle.py.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROME || '/usr/bin/google-chrome',
    headless:!!process.env.HEADLESS,
    args:process.env.GPU ? ['--enable-gpu','--use-gl=angle','--use-angle=gl'] : ['--window-position=-10000,-10000']
  });
  try {
    const session=await browser.newBrowserCDPSession();
    const {gpu}=await session.send('SystemInfo.getInfo');
    console.log(browser.version(),gpu.auxAttributes.glRenderer,'Canvas 2D',gpu.featureStatus['2d_canvas']);
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    page.on('pageerror',err=>{throw err});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../atlas.html')).href+'#leaf');
    await page.waitForSelector('#labels.visible',{state:'attached',timeout:5000});
    const topics=process.argv.slice(2);
    console.log('scene        redraw fps   p90 ms    reuse fps   p90 ms');
    let first=true;
    for(const topic of topics.length?topics:['pore','primaryWall','cellulose','nucleus','ribosome','granum','chlorophylla','atomN']) {
      const row=await page.evaluate(async ({topic,first})=>{
        const {draw,scene}=specimens.leaf,camera=new Camera(scene);
        const canvas=document.querySelector('#view');
        camera.resize(innerWidth,innerHeight);
        const {target,pixel}=atlasIndex.find(e=>e.topic===topic).view(scene);
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        const result={};
        for(const reuse of [first,!first]) {
          const render=interactiveRenderer(canvas,draw.drawTo,()=>true,{reuse});
          const times=[];
          for(let j=-3;j<31;j++) {
            const now=await frame();
            if(j>=0) times.push(now);
            camera.place(target,{x:innerWidth/2+j*3,y:innerHeight/2+j*1.6},
              Math.log10(camera.base/pixel)+.014*(j-15));
            render(camera.viewport,1,true,null);
          }
          render.cancel();
          await frame();
          const ms=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
          result[reuse]=[Math.round(30000/(times.at(-1)-times[0])),ms[26].toFixed(1)];
        }
        return [...result.false,...result.true];
      },{topic,first});
      console.log(topic.padEnd(13),row.map(n=>String(n).padStart(9)).join(' '));
      first=!first;
    }
  } finally {await browser.close();}
})();

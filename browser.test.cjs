// Optional integration checks. Run with node --test browser.test.cjs
// with playwright-core available and CHROME pointing at Chromium or Chrome.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
let chromium;
try { ({chromium}=require('playwright-core')); }
catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }

// Measure the rendered scale independently of the gesture that set it.
const readZoom=page=>page.evaluate(()=>{
  const [length,unit]=document.querySelector('#ruler span').textContent.split(' ');
  const metres=length*{cm:.01,mm:.001,'µm':1e-6,nm:1e-9,'Å':1e-10}[unit];
  const pixels=parseFloat(document.querySelector('#ruler div').style.width);
  const scene=specimens[document.querySelector('#specimen').value].scene;
  const base=Math.min(scene.width/innerWidth,scene.height/innerHeight);
  const z=Math.log10(base*pixels/metres);
  return Math.abs(z)<.00005 ? 0 : +z.toFixed(4);
});

test('leaf paths, cloth air, anchored navigation and specimen changes',
  {skip:!chromium && 'requires playwright-core',timeout:30000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1200,height:800},reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const ready=async()=>{
    await page.waitForSelector('#loading',{state:'hidden'});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const closer=async steps=>{
    for(let i=0;i<steps;i++) {
      await page.click('#closer');
      await ready();
    }
  };
  const pick=()=>page.textContent('#material');
  const select=async id=>{
    await page.selectOption('#specimen',id);
    await page.waitForFunction(id=>location.hash==='#'+id && document.title.startsWith(
      document.querySelector('#specimen').selectedOptions[0].text),id);
    await ready();
  };
  await page.goto(pathToFileURL(__dirname+'/atlas.html').href+'#leaf');
  await ready();
  const labels=await page.evaluate(()=>{
    const s=specimens.leaf.scene;
    const at=(x,y,n=0)=>s.inspect({x:x*1e-6,y:y*1e-6},n).title;
    const p=s.plastids[2];
    const stack=d=>at(p.x-d*p.sn,p.y+d*p.cs,4);
    return {
      chloroplasts:s.plastids.map(o=>at(o.x,o.y)),
      nuclei:s.nuclei.map(o=>at(o.x,o.y)),
      mitochondria:s.mitochondria.map(o=>at(o.x,o.y)),
      detail:[stack(0),stack(.004),stack(.007),stack(.0157)],
      paths:[at(45,30),at(26,27,3),at(26,27.08,3)],
      point:[p.x,p.y]
    };
  });
  assert.ok(labels.chloroplasts.every(name=>name==='Chloroplast'));
  assert.ok(labels.nuclei.every(name=>name==='Nucleus'));
  assert.ok(labels.mitochondria.every(name=>name==='Mitochondrion'));
  assert.deepEqual(labels.detail,['Thylakoid lumen','Thylakoid membrane','Stromal gap','Thylakoid lumen']);
  assert.deepEqual(labels.paths,['Stomatal pore','Middle lamella','Primary cell wall']);
  await page.mouse.click(...labels.point.map(n=>n*1200/90));
  assert.equal(await pick(),'Chloroplast');
  const pin=async()=>page.locator('#pin').boundingBox();
  const start=await pin();
  await closer(1);
  assert.equal(await pick(),'Granum');
  await closer(2);
  assert.equal(await pick(),'Thylakoid lumen');
  assert.deepEqual(await pin(),start);
  await page.keyboard.press('v');
  await page.waitForSelector('#compare .pair:not([hidden])');
  assert.match(await page.textContent('#metrics'),/difference [0-9.]+/);
  await page.keyboard.press('Escape');
  // Crossing a missing region never changes the anchor or stops the zoom.
  assert.ok(await page.isVisible('#todo'));
  assert.match(await page.textContent('#todo'),/Water molecules/);
  await page.click('#stage');
  assert.ok(await page.isVisible('#todo'));
  await page.click('#find');
  await ready();
  assert.equal(await pick(),'Chlorophyll a · 610');
  assert.ok(await page.isHidden('#todo'));
  await page.click('#find');
  await ready();
  assert.equal(await pick(),'Magnesium · Mg');
  assert.ok(await page.isHidden('#find'));
  await closer(1);
  assert.equal(await readZoom(page),5);
  await page.waitForTimeout(140);  // Let the high-resolution redraw replace the motion preview.
  const mg=await page.evaluate(()=>view.toDataURL());
  for(const key of ['-','-','=','=']) await page.keyboard.press(key);
  await ready();
  await page.waitForTimeout(140);
  assert.equal(await pick(),'Magnesium · Mg');
  assert.ok(await page.evaluate(()=>view.toDataURL())===mg);
  const hits=await page.evaluate(()=>{
    const s=specimens.leaf.scene;
    return s.plastids.map(p=>{
      const centre={x:p.x*1e-6,y:p.y*1e-6};
      const target=s.inspect(centre).find.target(s);
      const q=p.local(target.x*1e6,target.y*1e6);
      return [s.inspect(target,5).title,Math.hypot(q.u,q.v)<.02];
    });
  });
  assert.ok(hits.every(([name,near])=>name==='Magnesium · Mg' && near));
  await page.click('#about');
  await page.click('#coverage summary');
  assert.match(await page.textContent('#coverage dl'),/Chromatin/);
  await page.keyboard.press('Escape');
  await page.click('#home');
  await page.mouse.click(600,400);
  assert.equal(await pick(),'Stomatal pore');
  assert.ok(await page.isHidden('#todo'));
  await closer(4);
  assert.ok(await page.isVisible('#find'));
  await page.click('#find');
  assert.match(await pick(),/N₂|O₂|Ar$/);
  await select('cloth');
  assert.equal(await readZoom(page),0);
  assert.ok(await page.isHidden('#inspect'));
  await page.mouse.click(600,400);
  await closer(2);
  await page.keyboard.press('Escape');
  await page.mouse.click(600-.28*1200*100/384,400-.17*1200*100/384);
  assert.equal(await pick(),'Gap in the weave');
  await closer(6);
  if(await page.isVisible('#find')) await page.click('#find');
  assert.match(await pick(),/N₂|O₂|Ar$/);
  await ready();
  assert.equal(await page.locator('#overview,#zoom,#decades').count(),0);
  assert.ok(await page.evaluate(()=>!specimens.cloth.scene.image && !specimens.leaf.scene.image));
  const rgb=await page.evaluate(()=>Array.from(view.getContext('2d').getImageData(600,400,1,1).data));
  assert.notDeepEqual(rgb,[16,37,54,255]);
  await select('print');
  assert.equal(await readZoom(page),3);
  await select('leaf');
  assert.equal(await readZoom(page),0);
  assert.deepEqual(errors,[]);
});

test('phone gestures keep the anchor fixed and only the bottom name opens details',
  {skip:!chromium && 'requires playwright-core',timeout:30000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    deviceScaleFactor:2,reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const touch=await page.context().newCDPSession(page);
  const send=(type,...touchPoints)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints});
  const ready=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const z=()=>readZoom(page);
  const anchor={x:156,y:428,id:1};
  const tap=()=>page.touchscreen.tap(anchor.x,anchor.y);
  await page.goto(process.env.ATLAS_URL || pathToFileURL(__dirname+'/atlas.html').href+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  await ready();
  assert.equal(await page.textContent('#stage span'),'Stomatal pore');
  await tap();
  await ready();
  assert.ok(await page.isHidden('#inspect'));
  assert.ok(await page.isHidden('#pin'));
  assert.equal(await z(),0);
  assert.equal(await page.textContent('#stage span'),'Stomatal pore');
  await page.tap('#stage');
  assert.equal(await page.textContent('#material'),'Stomatal pore');
  assert.ok(await page.isVisible('#inspect'));
  assert.ok(await page.isHidden('dialog'));
  await tap();
  await ready();
  assert.ok(await page.isHidden('#inspect'));
  assert.ok(await page.isHidden('#pin'));
  await page.tap('#home');
  await ready();

  // Two imperfect taps. The first drifts 8 px, the second lands 30 px
  // away after a pause and drifts slightly upward before release.
  await send('touchStart',anchor);
  await send('touchMove',{...anchor,x:164,y:431});
  await send('touchEnd');
  await page.waitForTimeout(360);
  await send('touchStart',{...anchor,x:185,y:437});
  await send('touchMove',{...anchor,x:189,y:428});
  await send('touchEnd');
  await ready();
  assert.ok(Math.abs(await z()-Math.log10(3))<.001);
  assert.ok(await page.isHidden('#pin'));
  await page.tap('#home');
  await ready();

  await tap();
  await send('touchStart',anchor);
  await page.waitForTimeout(360);
  await send('touchMove',{...anchor,x:163,y:658});
  await ready();
  assert.ok(Math.abs(await z()-1)<.01);
  await send('touchMove',{...anchor,y:543});
  await ready();
  assert.ok(Math.abs(await z()-.5)<.01);
  await send('touchEnd');
  await ready();
  assert.equal(await z(),.5);
  assert.ok(await page.isHidden('#inspect'));
  // The label follows the centre while the gesture is anchored off-centre.
  const expected=await page.evaluate(anchor=>{
    const scene=specimens.leaf.scene, camera=new Camera(scene);
    camera.resize(innerWidth,innerHeight);
    camera.place(camera.world(anchor),anchor,.5);
    return scene.inspect(camera.centre,scene.stage(camera.pixel)).title;
  },anchor);
  assert.equal(await page.textContent('#stage span'),expected);
  await tap();
  await ready();
  assert.ok(await page.isHidden('#pin'));
  await tap();
  await ready();
  assert.ok(Math.abs(await z()-(.5+Math.log10(3)))<.001);
  const a={x:125,y:300,id:1}, b={x:225,y:300,id:2};
  await send('touchStart',a,b);
  await send('touchMove',{...a,x:75},{...b,x:275});
  await send('touchEnd');
  await ready();
  assert.ok(Math.abs(await z()-(.5+Math.log10(6)))<.001);
  assert.ok(await page.isHidden('#inspect'));
  await page.tap('#home');
  await ready();
  const [x,y]=await page.evaluate(()=>{
    const p=specimens.leaf.scene.plastids[2];
    return [innerWidth/2+(p.x-45)*innerHeight/60,innerHeight/2+(p.y-30)*innerHeight/60];
  });
  // Pan the selected chloroplast to the centre without opening details.
  await send('touchStart',{x,y,id:1});
  await send('touchMove',{x:195,y:422,id:1});
  await send('touchEnd');
  await ready();
  assert.ok(await page.isHidden('#pin'));
  for(const name of ['Chloroplast','Chlorophyll a · 610','Magnesium · Mg']) {
    assert.equal(await page.textContent('#stage span'),name);
    assert.ok(await page.isHidden('#inspect'));
    if(name==='Magnesium · Mg') break;
    await page.tap('#stage');
    await page.tap('#find');
    await ready();
  }
  for(const [key,name] of [['chlorophyll','Chlorophyll a · 610'],['magnesium','Magnesium · Mg'],['nucleus','Nucleus']]) {
    await page.evaluate(k=>{location.hash='leaf/'+k},key);
    await page.waitForFunction(title=>document.querySelector('#stage span').textContent===title,name);
    assert.ok(await page.isHidden('#inspect'));
    assert.equal(await page.isVisible('#stage b'),key==='nucleus');
  }
  await page.tap('#stage');
  assert.match(await page.textContent('#todo'),/Chromatin/);
  assert.deepEqual(errors,[]);
});

test('phone pans and zooms coast, while a pause or a new touch stops motion',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:360,height:600},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(4000);
  await page.goto(process.env.ATLAS_URL || pathToFileURL(__dirname+'/atlas.html').href+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const touch=await page.context().newCDPSession(page);
  const send=(type,x,y,time)=>touch.send('Input.dispatchTouchEvent',{
    type,timestamp:time/1000,touchPoints:type==='touchEnd' ? [] : [{x,y,id:1}]
  });
  const centre=async()=>{
    await page.tap('#stage');
    const x=parseFloat(await page.textContent('#position'));
    await page.tap('#inspect .close');
    return x;
  };
  // At this viewport size 60 px spans 6 µm. Keep event timestamps
  // reproducible even if the test machine renders slowly.
  const drag=async (delay,sparse=false)=>{
    const start=Date.now()-delay-120;
    await send('touchStart',180,300,start);
    if(!sparse) await send('touchMove',210,300,start+60);
    const end=sparse ? 120 : 240;
    await send('touchMove',end,300,start+120);
    await send('touchEnd',end,300,start+120+delay);
  };
  const initial=await centre();
  await drag(120);
  await page.waitForTimeout(850);
  assert.equal(await centre(),initial-6);
  await drag(15);
  await page.waitForTimeout(850);
  const after=await centre();
  // A moderate swipe continues roughly another 100 px.
  assert.ok(after<initial-20 && after>initial-25);
  // One move event and a delayed release used to suppress inertia entirely.
  await drag(67,true);
  await page.waitForTimeout(850);
  const back=await centre();
  assert.ok(back-after>10 && back-after<16);
  await drag(15);
  await page.touchscreen.tap(155,310);
  await page.waitForTimeout(850);
  const stopped=await centre();
  assert.ok(back-stopped>=6 && back-stopped<11);

  // A fast one-handed zoom coasts by a factor of 1.5 to 1.8.
  await page.touchscreen.tap(180,300);
  const start=Date.now();
  await send('touchStart',180,300,start);
  await send('touchMove',180,350,start+30);
  await send('touchMove',180,415,start+60);
  await send('touchEnd',180,415,start+70);
  await page.waitForTimeout(520);
  const z=await readZoom(page);
  assert.ok(z>.68 && z<.76);
  assert.ok(await page.isHidden('#inspect'));

  // A pinch doubles the span around a midpoint 40 px left of centre.
  // The same physical point should stay under it throughout the glide.
  const before=await centre();
  const pinchStart=Date.now()-120;
  for(const [ms,r] of [[0,50],[50,75],[100,100]]) {
    await touch.send('Input.dispatchTouchEvent',{
      type:ms ? 'touchMove' : 'touchStart',timestamp:(pinchStart+ms)/1000,
      touchPoints:[{x:140-r,y:300,id:1},{x:140+r,y:300,id:2}]
    });
  }
  await send('touchEnd',0,0,pinchStart+120);
  await page.waitForTimeout(520);
  const final=await readZoom(page);
  assert.ok(10**(final-z)>3 && 10**(final-z)<3.6);
  assert.ok(Math.abs((await centre()-4*10**-final)-(before-4*10**-z))<.02);
});

// Optional integration checks. Run with node --test browser.test.cjs
// with playwright-core available and CHROME pointing at Chromium or Chrome.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
let chromium;
try { ({chromium}=require('playwright-core')); }
catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }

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
  const zoom=async z=>{await page.click('[data-z="'+z+'"]');await ready()};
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
  await zoom(1);
  assert.equal(await pick(),'Granum');
  await zoom(3);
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
  await zoom(5);
  await page.waitForTimeout(140);  // Let the high-resolution redraw replace the motion preview.
  const mg=await page.evaluate(()=>view.toDataURL());
  const z=await page.inputValue('#zoom');
  await zoom(3);
  await page.evaluate(z=>{
    const slider=document.querySelector('#zoom');
    slider.value=z;
    slider.dispatchEvent(new Event('input'));
  },z);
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
  await zoom(4);
  assert.ok(await page.isVisible('#find'));
  await page.click('#find');
  assert.match(await pick(),/N₂|O₂|Ar$/);
  await select('cloth');
  assert.equal(await page.inputValue('#zoom'),'0');
  assert.ok(await page.isHidden('#inspect'));
  await zoom(2);
  await page.mouse.click(600-.28*1200*100/384,400-.17*1200*100/384);
  assert.equal(await pick(),'Gap in the weave');
  await zoom(8);
  if(await page.isVisible('#find')) await page.click('#find');
  assert.match(await pick(),/N₂|O₂|Ar$/);
  await ready();
  assert.equal(await page.locator('#overview').count(),0);
  assert.ok(await page.evaluate(()=>!specimens.cloth.scene.image && !specimens.leaf.scene.image));
  const rgb=await page.evaluate(()=>Array.from(view.getContext('2d').getImageData(600,400,1,1).data));
  assert.notDeepEqual(rgb,[16,37,54,255]);
  await select('print');
  assert.equal(await page.inputValue('#zoom'),'3');
  await select('leaf');
  assert.equal(await page.inputValue('#zoom'),'0');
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
  const z=async()=>Number(await page.inputValue('#zoom'));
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

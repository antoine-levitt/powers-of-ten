// Optional integration checks. Run with node --test tests/browser.test.cjs
// with playwright-core available and CHROME pointing at Chromium or Chrome.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
// The site opens on Earth. Each test chooses its own initial view.
const atlasURL=(process.env.ATLAS_URL || pathToFileURL(__dirname+'/../atlas.html').href).split('#')[0];
let chromium;
try { ({chromium}=require('playwright-core')); }
catch(error) { if(error.code!=='MODULE_NOT_FOUND') throw error; }

async function inspectPoint(page) {
  await page.tap('#stage');
  await page.tap('#point');
}

// Measure the rendered scale independently of the gesture that set it.
const readZoom=page=>page.evaluate(()=>{
  const [length,unit]=document.querySelector('#ruler span').textContent.split(' ');
  const metres=length*{au:149597870700,km:1000,m:1,cm:.01,mm:.001,'µm':1e-6,nm:1e-9,'Å':1e-10,pm:1e-12,fm:1e-15}[unit];
  const pixels=parseFloat(document.querySelector('#ruler div').style.width);
  const scene=liveAtlas.scene;
  const camera=new Camera(scene);
  camera.resize(innerWidth,innerHeight);
  const base=camera.base;
  const z=Math.log10(base*pixels/metres);
  return Math.abs(z)<.00005 ? 0 : +z.toFixed(4);
});

test('leaf paths, anchored navigation and air in a pore',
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
  await page.goto(atlasURL+'#leaf');
  await ready();
  assert.equal((await page.innerText('#stage span')).trim(),'Leaf blade');
  await page.evaluate(()=>{location.hash='leaf/stoma'});
  await page.waitForFunction(()=>document.querySelector('#point').title==='Stomatal pore');
  await page.keyboard.press('Escape');
  const labels=await page.evaluate(()=>{
    const s=liveAtlas.scene;
    const {world,patch}=s.neighbourhood(s.centre);
    const at=(x,y,n=0)=>s.inspect(world(x,y),n).title;
    const central=list=>list.filter(o=>o.side && Math.hypot(o.x,o.y)<11);
    const p=central(patch.plastids)[2];
    const stack=d=>{
      const hit=s.inspect(world(p.x-d*p.sn,p.y+d*p.cs),4);
      return [hit.fluid || hit.title,hit.title];
    };
    return {
      chloroplasts:central(patch.plastids).map(o=>at(o.x,o.y)),
      nuclei:central(patch.nuclei).map(o=>at(o.x,o.y)),
      mitochondria:central(patch.mitochondria).map(o=>at(o.x,o.y)),
      detail:[stack(.004),stack(.007),stack(.0157)],
      paths:[at(0,0),s.inspect(s.views.wall().target,2).title,at(0,13,2),s.inspect(world(16920,-19510),0).title],
      point:[p.x,p.y]
    };
  });
  assert.ok(labels.chloroplasts.every(name=>name==='Chloroplast'));
  assert.ok(labels.nuclei.every(name=>name==='Nucleus'));
  assert.ok(labels.mitochondria.every(name=>name==='Mitochondrion'));
  assert.deepEqual(labels.detail,[['Thylakoid membrane','Thylakoid membrane'],
    ['Stromal gap','Water · H₂O'],['Thylakoid lumen','Water · H₂O']]);
  assert.deepEqual(labels.paths,['Stomatal pore','Middle lamella','Primary cell wall','Air around the leaf']);
  await page.mouse.click(600+labels.point[0]*800/45,400+labels.point[1]*800/45);
  assert.equal(await pick(),'Chloroplast');
  const pin=async()=>page.locator('#pin').boundingBox();
  await ready(); // the pin moves to the clicked point on the next paint
  const start=await pin();
  await closer(1);
  assert.equal(await pick(),'Granum');
  await closer(2);
  assert.equal(await pick(),'Water · H₂O');
  assert.deepEqual(await pin(),start);
  await page.keyboard.press('v');
  await page.waitForSelector('#compare .pair:not([hidden])');
  assert.match(await page.textContent('#metrics'),/difference [0-9.]+/);
  await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#todo'));
  for(const [key,name] of [['chlorophyll','Chlorophyll a · 610'],['magnesium','Magnesium · Mg']]) {
    await page.evaluate(k=>{location.hash='leaf/'+k},key);
    await page.waitForFunction(n=>document.querySelector('#material').textContent===n,name);
    assert.ok(await page.isHidden('#todo'));
    await ready();
  }
  await closer(1);
  assert.equal(await readZoom(page),await page.evaluate(()=>liveAtlas.scene.maxZoom));
  await page.waitForTimeout(140);  // Let the high-resolution redraw replace the motion preview.
  const mg=await page.evaluate(()=>view.toDataURL());
  for(const key of ['-','-','=','=']) await page.keyboard.press(key);
  await ready();
  await page.waitForTimeout(140);
  assert.equal(await pick(),'Magnesium · Mg');
  assert.ok(await page.evaluate(()=>view.toDataURL())===mg);
  const hits=await page.evaluate(()=>{
    const s=liveAtlas.scene;
    return [[0,0],[1,2],[-7,6]].flatMap(([i,j])=>{
      const {world,patch}=s.neighbourhood({x:s.centre.x+i*s.pavement.width*1e-6,y:s.centre.y+j*s.pavement.height*1e-6});
      return patch.plastids.filter(p=>Math.hypot(p.x,p.y)<20).map(p=>{
        s.prepare(p);
        const q=s.antenna.nearest(p,0,0),pos=p.world(q.x,q.y);
        const centre=world(p.x,p.y),target=world(pos.x,pos.y);
        return [s.inspect(target,5).title,Math.hypot(centre.x-target.x,centre.y-target.y)<20e-9];
      });
    });
  });
  assert.ok(hits.length>=30 && hits.every(([name,near])=>name==='Magnesium · Mg' && near));
  await page.click('#home');
  await page.mouse.click(600,400);
  assert.equal(await pick(),'Leaf blade');
  await closer(3);
  assert.equal(await pick(),'Stomatal pore');
  assert.ok(await page.isHidden('#todo'));
  await closer(4);
  assert.match(await pick(),/Air between molecules|N₂|O₂|Ar$|CO₂|H₂O/);
  assert.deepEqual(errors,[]);
});

test('the forest floor zooms continuously into the leaf and the acorn shell',
  {skip:!chromium && 'requires playwright-core',timeout:18000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/woodland');
  const title=name=>page.waitForFunction(n=>document.querySelector('#point').title===n,name);
  await title('Leaf blade');
  assert.equal(await page.textContent('#stage span'),'Forest floor');
  const wide=await readZoom(page);
  // The leaf stays at the centre for multiple zoom steps. Wait
  // for the final keypress to be painted before comparing the ruler.
  // Two consecutive powers of two can give the same CSS width.
  const ruler=await page.locator('#ruler').evaluate(el=>[el.textContent,el.querySelector('div').style.width]);
  const overview=async()=>{
    await title('Leaf blade');
    await page.waitForFunction(([text,w])=>document.querySelector('#ruler').textContent===text &&
      document.querySelector('#ruler div').style.width===w,ruler);
    assert.equal(await readZoom(page),wide);
  };
  assert.ok(wide<-.3);
  for(const name of ['Leaf','Acorn','Pine cone','Pebble'])
    await page.waitForSelector('#labels.visible text:text-is("'+name+'")');
  assert.ok(await page.isHidden('#coverage-key'));
  const scene=await page.evaluateHandle(()=>liveAtlas.scene);
  for(let i=0;i<9;i++) await page.keyboard.press('+');
  await title('Lower epidermis');
  assert.ok(await scene.evaluate(s=>s===liveAtlas.scene));
  for(let i=0;i<9;i++) await page.keyboard.press('-');
  await overview();
  await page.evaluate(()=>location.hash='leaf/locate-acorn');
  await page.waitForFunction(()=>document.querySelector('#material').textContent==='Acorn');
  assert.ok(await page.isVisible('#pin'));
  await inspectPoint(page);
  assert.ok(await page.isHidden('#todo'));
  await page.tap('#closer');
  await title('Acorn shell');
  await page.waitForFunction(()=>document.querySelector('#material').textContent==='Acorn shell');
  assert.ok(await page.isHidden('#coverage-key'));
  await inspectPoint(page);
  assert.ok(await page.isHidden('#todo'));
  await page.tap('#inspect .close');
  await page.tap('#home');
  await overview();
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>view.width===844);
  await page.waitForSelector('#labels.visible text:text-is("Pine cone")');
  await page.evaluate(()=>location.hash='leaf/magnesium');
  await page.waitForFunction(()=>document.querySelector('#material').textContent==='Magnesium · Mg');
  assert.ok(await page.isHidden('#coverage-key'));
  assert.ok(await scene.evaluate(s=>s===liveAtlas.scene));
  assert.deepEqual(errors,[]);
});

test('phone gestures keep the anchor fixed and a single map tap never opens details',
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
  async function releaseAtRest() {
    await page.waitForTimeout(200);
    await send('touchEnd');
  }
  const ready=async()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const z=()=>readZoom(page);
  const anchor={x:156,y:428,id:1};
  const tap=()=>page.touchscreen.tap(anchor.x,anchor.y);
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  await ready();
  assert.equal(await page.textContent('#stage span'),'Leaf blade');
  await tap();
  await ready();
  assert.ok(await page.isHidden('#inspect'));
  assert.ok(await page.isHidden('#pin'));
  assert.equal(await z(),0);
  assert.equal(await page.textContent('#stage span'),'Leaf blade');
  await inspectPoint(page);
  assert.equal(await page.textContent('#material'),'Leaf blade');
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
  await releaseAtRest();
  await ready();
  assert.equal(await z(),.5);
  assert.ok(await page.isHidden('#inspect'));
  // The centre marker tracks the material under it.
  assert.equal(await page.textContent('#stage span'),'Leaf blade');
  await tap();
  await ready();
  assert.ok(await page.isHidden('#pin'));
  await tap();
  await ready();
  assert.ok(Math.abs(await z()-(.5+Math.log10(3)))<.001);
  const a={x:125,y:300,id:1}, b={x:225,y:300,id:2};
  await send('touchStart',a,b);
  await send('touchMove',{...a,x:75},{...b,x:275});
  await releaseAtRest();
  await ready();
  assert.ok(Math.abs(await z()-(.5+Math.log10(6)))<.001);
  assert.ok(await page.isHidden('#inspect'));
  await page.tap('#home');
  await ready();
  await page.evaluate(()=>{location.hash='leaf/stoma'});
  await page.waitForFunction(()=>document.querySelector('#point').title==='Stomatal pore');
  assert.equal(await page.textContent('#stage span'),'Stoma');
  const [x,y]=await page.evaluate(()=>{
    const s=liveAtlas.scene, p=s.views.chloroplast().target;
    return [innerWidth/2+(p.x-s.centre.x)*innerWidth/45e-6,innerHeight/2+(p.y-s.centre.y)*innerWidth/45e-6];
  });
  // Pan the selected chloroplast to the centre without opening details.
  await send('touchStart',{x,y,id:1});
  await send('touchMove',{x:195,y:422,id:1});
  await releaseAtRest();
  await ready();
  assert.ok(await page.isHidden('#pin'));
  assert.equal(await page.getAttribute('#point','title'),'Chloroplast');
  assert.equal(await page.textContent('#stage span'),'Stoma');
  assert.equal(await page.locator('#aim').count(),0);
  assert.ok(await page.isHidden('#inspect'));
  for(const [key,name] of [['chlorophyll','Chlorophyll a · 610'],['magnesium','Magnesium · Mg'],['nucleus','Nucleus']]) {
    await page.evaluate(k=>{location.hash='leaf/'+k},key);
    await page.waitForFunction(title=>document.querySelector('#point').title===title,name);
    assert.ok(await page.isHidden('#inspect'));
    assert.ok(await page.isHidden('#point b'));
    await inspectPoint(page);
    assert.equal(await page.textContent('#material'),name);
    await page.tap('#inspect .close');
    await page.waitForSelector('#pin',{state:'hidden'});
    assert.equal(await page.getAttribute('#point','title'),name);
  }
  await inspectPoint(page);
  assert.match(await page.textContent('#description'),/DNA/);
  assert.deepEqual(errors,[]);
});

test('phone pans and zooms coast, while a pause or a new touch stops motion',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:360,height:600},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(4000);
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  await page.evaluate(()=>{location.hash='leaf/surface'});
  await page.waitForFunction(()=>document.querySelector('#ruler span').textContent==='200 µm');
  const baseZoom=await readZoom(page);
  const touch=await page.context().newCDPSession(page);
  const send=(type,x,y,time)=>touch.send('Input.dispatchTouchEvent',{
    type,timestamp:time/1000,touchPoints:type==='touchEnd' ? [] : [{x,y,id:1}]
  });
  const centre=async()=>{
    await inspectPoint(page);
    const x=parseFloat((await page.textContent('#position')).replace(/^x /,''));
    await page.tap('#inspect .close');
    return x*360/1.6;
  };
  // Compare travel in screen pixels. Keep event timestamps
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
  assert.ok(Math.abs(await centre()-initial+60)<.3);
  await drag(15);
  await page.waitForTimeout(850);
  const after=await centre();
  // A moderate swipe continues roughly another 100 px.
  assert.ok(after<initial-200 && after>initial-250);
  // One move event and a delayed release used to suppress inertia entirely.
  await drag(67,true);
  await page.waitForTimeout(850);
  const back=await centre();
  assert.ok(back-after>100 && back-after<160);
  await drag(15);
  await page.touchscreen.tap(155,310);
  await page.waitForTimeout(850);
  const stopped=await centre();
  assert.ok(back-stopped>59 && back-stopped<110);

  // A moderate one-handed slide keeps zooming after the thumb slows.
  await page.touchscreen.tap(180,300);
  const start=Date.now();
  await send('touchStart',180,300,start);
  await send('touchMove',180,332,start+100);
  await send('touchMove',180,345,start+170);
  await send('touchMove',180,346,start+220);
  await send('touchEnd',180,346,start+240);
  await page.waitForTimeout(1650);
  const z=await readZoom(page)-baseZoom;
  assert.ok(z>.55 && z<.62,z);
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
  await page.waitForTimeout(500);
  const mid=await readZoom(page)-baseZoom;
  await page.waitForTimeout(1150);
  const final=await readZoom(page)-baseZoom;
  assert.ok(10**(mid-z)>10 && final>mid+.2,JSON.stringify({mid,final,z}));
  assert.ok(10**(final-z)>50 && 10**(final-z)<75);
  assert.ok(Math.abs((await centre()-40*10**-final)-(before-40*10**-z))<.3);
});

test('local touch zoom and bookmarked views work without a destination menu',
  {skip:!chromium && 'requires playwright-core',timeout:24000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,
    deviceScaleFactor:2,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const title=async name=>{
    await page.waitForFunction(name=>document.querySelector('#point').title===name,name);
    assert.ok(await page.isHidden('#inspect'));
    assert.ok(await page.isHidden('dialog'));
  };
  await page.goto(atlasURL+'#leaf');
  await title('Leaf blade');
  for(let i=1;i<=3;i++) {
    await inspectPoint(page);
    await page.tap('#closer');
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
    assert.ok(await page.isHidden('#inspect'));
    assert.equal(await readZoom(page),i);
  }
  await page.tap('#help');
  // Help can open the atlas tree. It should not include a guided tour.
  assert.deepEqual(await page.locator('#guide a[href^="#"]').evaluateAll(links=>links.map(a=>a.hash)),['#map']);
  assert.equal(await page.locator('#find,#shortcuts,#edge-comparison').count(),0);
  await page.tap('dialog .close');
  await page.evaluate(()=>{ location.hash='leaf/wall' });
  await title('Middle lamella');
  // Check that the actual rendered seam lies under the pin, independently
  // of Canvas stroke picking at this scale.
  const [red,green,blue]=await page.evaluate(()=>Array.from(
    view.getContext('2d').getImageData(view.width/2,view.height/2,1,1).data));
  assert.ok(red>200 && green>120 && red>blue+75);
  await page.evaluate(()=>{ location.hash='leaf/stoma' });
  await title('Stomatal pore');
  await page.tap('#home');
  await title('Leaf blade');
  assert.deepEqual(errors,[]);
});

test('mitochondrial zoom stays local through the matrix, a fold and the envelope',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    deviceScaleFactor:2,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(atlasURL+'#leaf/mitochondrion');
  await page.waitForFunction(()=>document.querySelector('#point').title==='Mitochondrion');
  for(let i=0;i<4;i++) {
    await inspectPoint(page);
    await page.tap('#closer');
  }
  await page.waitForTimeout(140);
  assert.equal(await readZoom(page),await page.evaluate(()=>liveAtlas.scene.maxZoom));
  const atom=await page.getAttribute('#point','title');
  assert.match(await page.getAttribute('#point','title'),/Water|Oxygen|Hydrogen|ATP|Carbon|Phosphorus|Potassium|Chloride|Nitrogen/);
  await inspectPoint(page);
  assert.equal(await page.textContent('#material'),atom);
  await page.tap('#home');
  await page.waitForFunction(()=>document.querySelector('#point').title==='Leaf blade');
  assert.equal(await readZoom(page),0);

  // Count submitted geometry instead of timing a particular machine.
  // At maximum zoom even one guard-cell stroke spans millions of pixels.
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,camera=new Camera(scene);
    camera.resize(innerWidth,innerHeight);
    const {patch,world}=scene.neighbourhood(camera.home);
    const c=document.createElement('canvas');
    c.width=390;c.height=844;
    const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true});
    const stroke=ctx.stroke;
    let largest=0;
    ctx.stroke=function(...args) {
      const {a,b}=this.getTransform();
      largest=Math.max(largest,this.lineWidth*Math.hypot(a,b));
      stroke.apply(this,args);
    };
    const cases=[patch.mitochondria.find(o=>o.side),patch.mitochondria.find(o=>!o.side)];
    return cases.map(o=>{
      const at=(u,v)=>{
        const p=o.world(u,v),target=world(p.x,p.y);
        camera.place(target,camera.middle,camera.scene.maxZoom);
        largest=0;
        draw.drawTo(ctx,{...camera.viewport,hideCoverage:true},1);
        const rgb=Array.from(ctx.getImageData(195,422,1,1).data).slice(0,3);
        const hit=scene.inspect(target,5);
        const limit=largest;
        // The visibility test must work in the nm frame of these strokes.
        camera.place(target,camera.middle,Math.log10(camera.base/.8e-9));
        draw.drawTo(ctx,camera.viewport,1);
        const band=Array.from(ctx.getImageData(195,422,1,1).data).slice(0,3);
        return {name:hit.host || hit.title,rgb,band,largest:limit};
      };
      // Midpoint of the central quadratic fold, followed by the rim.
      return [at(0,0),at(-.03575,.035*o.b),at(0,.99*o.b)];
    });
  });
  for(const [fluid,fold,rim] of results) {
    assert.match(fluid.name,/Water|Oxygen|Hydrogen|ATP|Carbon|Phosphorus|Potassium|Chloride|Nitrogen/);
    assert.ok(fluid.largest<100);
    assert.equal(fold.name,'Crista');
    assert.ok(fold.band[0]>fold.band[1]*1.7,JSON.stringify(fold));
    assert.equal(rim.name,'Mitochondrial envelope');
    assert.ok(rim.band[0]>rim.band[1]*1.7,JSON.stringify(rim));
    assert.equal(fold.largest,0);
    assert.equal(rim.largest,0);
  }
  assert.deepEqual(errors,[]);
});

test('legacy links return to Earth and cloth search finds the current cotton example',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:320,height:680},reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(atlasURL+'#cloth');
  for(const name of ['cloth','print/locate-inkCyan']) {
    if(name!=='cloth') await page.evaluate(hash=>location.hash=hash,name);
    await page.waitForFunction(()=>location.hash==='#leaf/earth' && document.querySelector('#stage span').textContent==='Earth');
  }
  assert.equal(await page.locator('#specimen,#about,#aim,#label-toggle').count(),0);
  assert.ok(await page.evaluate(()=>document.querySelector('header').getBoundingClientRect().right <
    document.querySelector('aside').getBoundingClientRect().left));
  await page.click('#help');
  assert.match(await page.innerText('#guide'),/invented landscapes/);
  await page.keyboard.press('Escape');
  await page.click('#stage');
  assert.match(await page.innerText('#simplification'),/MODIS/);
  assert.equal(await page.locator('#sources a').count(),2);
  await page.keyboard.press('Escape');
  await page.click('#search');
  await page.fill('#query','Woven cloth');
  assert.deepEqual(await page.locator('#matches button').allTextContents(),['Woven fabric']);
  await page.click('#matches button');
  await page.waitForFunction(()=>location.hash==='#leaf/locate-fabric');
  await page.keyboard.press('Escape');
  await page.click('#search');
  await page.fill('#query','Cyan ink');
  assert.equal(await page.locator('#matches button').count(),0);
  assert.deepEqual(errors,[]);
});

test('local wall queries agree with full paths and deep views skip huge strokes',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(atlasURL+'#leaf');
  await page.waitForFunction(()=>liveAtlas.scene);
  const stats=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas;
    const {patch}=scene.neighbourhood(scene.centre);
    const matches=[];
    for(const width of [.034,.334,.35,2.9,2.912]) for(let i=0;i<36;i++) {
      const x=i*.035-.55,y=13;
      if(patch.onWall(x,y,width)!==patch.stroke(patch.walls,x,y,width)) matches.push({width,x,y});
    }
    const camera=new Camera(scene);
    camera.resize(390,844);
    const canvas=document.createElement('canvas');
    canvas.width=390;canvas.height=844;
    const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const stroke=g.stroke;
    let max=0;
    g.stroke=function(...args){
      const {a,b}=this.getTransform();
      max=Math.max(max,this.lineWidth*Math.hypot(a,b));
      stroke.apply(this,args);
    };
    for(const id of ['nucleus','wall']) {
      camera.place(scene.views[id]().target,camera.middle,camera.scene.maxZoom);
      draw.drawTo(g,camera.viewport,1);
      g.getImageData(195,422,1,1);
    }
    return {matches,max};
  });
  assert.deepEqual(stats.matches,[]);
  assert.ok(stats.max<100000,'Unexpected stroke width '+stats.max);
});

test('a gesture settling at the same physical scale preserves the leaf representation',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
  await page.goto(atlasURL+'#leaf');
  await page.waitForFunction(()=>liveAtlas.scene);
  const samples=await page.evaluate(async()=>{
    const {scene,draw}=liveAtlas,snapshots=[];
    // The comparison must exercise both renderer paths at the same scale.
    const drawTo=draw.drawTo,modes=[];
    draw.drawTo=(ctx,v,dpr,moving)=>{
      modes.push([dpr,moving]);
      return drawTo(ctx,v,dpr,moving);
    };
    for(const [name,scales] of [
      ['stoma',[.2,1,6,9,13]],['chloroplast',[30,50,80,120]],
      ['granum',[750,1250,2200,4000]],
      ['nucleosome',[270,490,850,1320,2500,3500,18000,79000]],
      ['cytoplasm',[290,850,1020,1500,2800,5000,15000,60000]],
      ['magnesium',[620,1400,2400,4000,6000,10000,22000,50000,205000,300000]]
    ]) for(const res of scales) {
      const [row]=await checkContinuity({...scene.views[name]().target,
        steps:0,pixel:1e-6/res,side:192,sameField:true});
      snapshots.push({name,res,...row});
    }
    // At a repeat corner Canvas used to lose a wide cytoplasmic band
    // at DPR 1 while the geometric coverage test retained it at DPR 2.
    const {world}=scene.neighbourhood(scene.centre);
    for(const res of [5000,10000,15000]) {
      const [row]=await checkContinuity({...world(312,264),
        steps:0,pixel:1e-6/res,side:96,sameField:true});
      snapshots.push({name:'repeat corner',res,...row});
    }
    draw.drawTo=drawTo;
    return {snapshots,modes};
  });
  assert.deepEqual(samples.modes,samples.snapshots.flatMap(()=>[[1,true],[2,false]]));
  // Some difference is expected from antialiasing thin paths and text.
  // A wholesale switch of membrane colour or detail used to reach 14.
  for(const row of samples.snapshots) {
    assert.ok(row.error<6,JSON.stringify(row));
    assert.ok(row.drift<4,JSON.stringify(row));
  }
});

test('phone labels point to distinct structures, avoid each other and ignore old visibility preferences',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,
    isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const settled=async (...expected)=>{
    await page.waitForFunction(names=>{
      const labels=[...document.querySelectorAll('#labels.visible text')].map(e=>e.textContent);
      return names.every(name=>labels.includes(name));
    },expected,{timeout:3500});
    const labels=await page.evaluate(()=>[...document.querySelectorAll('#labels g')].map(g=>{
      const {left,right,top,bottom}=g.querySelector('rect').getBoundingClientRect();
      return {name:g.querySelector('text').textContent,left,right,top,bottom};
    }));
    assert.equal(new Set(labels.map(l=>l.name)).size,labels.length);
    for(const a of labels) {
      assert.ok(a.left>=0 && a.right<=390 && a.top>50 && a.bottom<790,a.name);
      for(const b of labels) if(a!==b) {
        assert.ok(a.left>=b.right || b.left>=a.right || a.top>=b.bottom || b.top>=a.bottom,
          a.name+' overlaps '+b.name);
      }
    }
  };
  await page.goto(atlasURL+'#leaf');
  await settled('Midrib','Petiole');
  const label=await page.locator('#labels text:text-is("Midrib")').boundingBox();
  await page.touchscreen.tap(label.x+4,label.y+5);
  await page.waitForSelector('#inspect:not([hidden])');
  assert.match(await page.textContent('#material'),/Midrib/);
  assert.ok(await page.isVisible('#pin'));
  assert.equal(await page.locator('#labels').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await page.evaluate(()=>localStorage.setItem('atlas.labels','off'));
  await page.reload();
  await settled('Midrib');
  await page.keyboard.press('l');
  await settled('Midrib');
  await page.evaluate(()=>location.hash='leaf/stoma');
  await settled('Guard cell','Chloroplast','Stomatal pore');
  const mismatches=await page.evaluate(()=>{
    const scene=liveAtlas.scene, camera=new Camera(scene);
    camera.resize(innerWidth,innerHeight);
    const {target,span}=scene.views.stoma();
    camera.place(target,camera.middle,Math.log10(camera.base*Math.min(camera.w,camera.h)/span));
    return [...document.querySelectorAll('#labels g')].filter(g=>{
      const dot=g.querySelector('circle');
      const p=camera.world({x:+dot.getAttribute('cx'),y:+dot.getAttribute('cy')});
      return scene.labelAt(p,camera.pixel)!==g.querySelector('text').textContent;
    }).map(g=>g.textContent);
  });
  assert.deepEqual(mismatches,[]);
  await page.evaluate(()=>location.hash='leaf/chloroplast');
  await settled('Granum');
  assert.equal(await page.getAttribute('#point','title'),'Chloroplast');
  await page.evaluate(()=>location.hash='leaf/water');
  await settled('Hydrogen','Oxygen');
  await page.evaluate(()=>location.hash='leaf/cytoplasm');
  await settled('Cytosol','Ribosome');
  const targets=await page.evaluate(()=>{
    const s=liveAtlas.scene,{target}=s.views.cytoplasm();
    return [2,3,4].map(level=>{
      const hit=s.inspect(target,level);
      return [hit.title,!!hit.todo];
    });
  });
  assert.deepEqual(targets[0],['Ribosome',false]);
  assert.match(targets[1][0],/subunit/);
  assert.deepEqual(targets[2],[targets[1][0],false]);
});

test('gentle off-centre zoom keeps the same labelled examples and nearby captions',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  for(const [width,height] of [[390,844],[1100,740]]) {
    const page=await browser.newPage({viewport:{width,height},isMobile:width===390,hasTouch:width===390});
    await page.goto(atlasURL+'#leaf/woodland');
    await page.evaluate(()=>location.hash='leaf/stoma');
    await page.waitForSelector('#labels.visible text:text-is("Chloroplast")',{timeout:4000});
    const snapshot=()=>page.evaluate(()=>Object.fromEntries(
      [...document.querySelectorAll('#labels.visible g')].map(g=>{
        const dot=g.querySelector('circle').getBoundingClientRect();
        const {x,y}=g.querySelector('rect').getBoundingClientRect();
        return [g.textContent,{x,y,cx:dot.x+dot.width/2,cy:dot.y+dot.height/2}];
      })));
    const arrival=await page.evaluateHandle(()=>{
      const group=[...document.querySelectorAll('#labels g')].find(g=>g.textContent==='Chloroplast');
      return group.getAnimations().find(a=>a.animationName==='caption-arrival');
    });
    assert.ok(await arrival.evaluate(a=>a?.effect.getTiming().duration>0));
    let before=await snapshot();
    assert.ok(Object.keys(before).length>=6);
    const x=width*.38,y=height*.6;
    for(const deltaY of [6,6,-6,-6]) {
      await page.evaluate(async ({x,y,deltaY})=>{
        document.querySelector('#view').dispatchEvent(new WheelEvent('wheel',{clientX:x,clientY:y,deltaY}));
        await new Promise(requestAnimationFrame);
      },{x,y,deltaY});
      const preview=await snapshot();
      await page.waitForSelector('#labels.visible g:not([transform])',{timeout:2000});
      const settled=await snapshot();
      assert.ok(await arrival.evaluate(a=>a.effect.target.isConnected && a.effect.target.getAnimations().includes(a)),
        'a small adjustment restarted the fade');
      const scale=10**(-deltaY*.00145);
      for(const [name,a] of Object.entries(before)) {
        for(const b of [preview[name],settled[name]]) {
          assert.ok(b,name+' disappeared');
          assert.ok(Math.hypot(b.cx-x-(a.cx-x)*scale,b.cy-y-(a.cy-y)*scale)<.1,name+' changed target');
          assert.ok(Math.hypot(b.x-a.x,b.y-a.y)<12,name+' jumped');
        }
      }
      before=settled;
    }
    const opacity=await page.evaluate(async()=>{
      document.querySelector('#view').dispatchEvent(new WheelEvent('wheel',{
        clientX:innerWidth/2,clientY:innerHeight/2,deltaY:22
      }));
      await new Promise(requestAnimationFrame);
      return +document.querySelector('#labels').style.opacity;
    });
    assert.ok(opacity>0 && opacity<1,'captions should fade partway through a zoom');
  }
});

test('the gesture cache reuses a padded image and restores a sharp settled view',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/woodland');
  const draws=await page.evaluate(async ()=>{
    const c=document.createElement('canvas'),calls=[];
    c.width=640;c.height=480;
    const render=interactiveRenderer(c,(ctx,v,dpr)=>{
      calls.push([ctx.canvas===c,v.pixel,dpr]);
      ctx.fillStyle='#ff0000';
      ctx.fillRect((100-v.min.x)*dpr/v.pixel,0,20*dpr/v.pixel,ctx.canvas.height);
    },()=>true,{reuse:true});
    const frame=(x,pixel)=>({min:{x,y:0},max:{x:x+320*pixel,y:240*pixel},pixel});
    render(frame(0,1),2,true);
    render(frame(10,.9),2,true);
    const red=x=>c.getContext('2d').getImageData(x,30,1,1).data[0];
    if(red(220)<245 || red(191)>10) throw Error('preview drifted');
    // Same scale and origin, different projection. Reusing the first
    // frame would place objects under the wrong pointer.
    render({...frame(10,.9),frame:'section'},2,true);
    render(frame(500,.9),2,true);
    await new Promise(resolve=>setTimeout(resolve,130));
    return calls;
  });
  assert.equal(draws.length,4);
  assert.deepEqual(draws.map(d=>d[0]),[false,false,false,true]);
  assert.deepEqual(draws.at(-1),[true,.9,2]);
});

test('dense woodland and leaf views bound the number of submitted paths and patterns',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/woodland');
  await page.waitForFunction(()=>liveAtlas.draw);
  const costs=await page.evaluate(()=>{
    const {draw,scene}=liveAtlas,camera=new Camera(scene);
    const canvas=document.createElement('canvas'),costs=[];
    canvas.width=1280;canvas.height=800;
    camera.resize(canvas.width,canvas.height);
    const g=canvas.getContext('2d',{alpha:false});
    let paths,patterns;
    for(const key of ['stroke','fill','createPattern']) {
      const original=g[key];
      g[key]=function(...args) {
        if(key==='createPattern') patterns++;
        else paths++;
        return original.apply(this,args);
      };
    }
    for(const name of ['mossCell','film','alga','pore']) {
      const {target,pixel}=atlasIndex.find(e=>e.topic===name).view(scene);
      camera.place(target,camera.middle,Math.log10(camera.base/pixel));
      paths=patterns=0;
      draw.drawTo(g,camera.viewport,1);
      costs.push({name,paths,patterns});
    }
    // A wide repeat of soil grains only needs one background through
    // the gaps. Panning one full pixel must move both patterns together.
    const detail=scene.floor.detail,pixel=5.8e-6;
    let clips=0;
    const clip=g.clip;
    g.clip=function(...args) {clips++;return clip.apply(this,args);};
    function soil(dx) {
      g.fillStyle='#241c23';g.fillRect(0,0,canvas.width,canvas.height);
      detail.paint('clod',g,{min:{x:-.013+dx*pixel,y:.004},pixel},1);
      return g.getImageData(16-dx,20,256,180).data;
    }
    const a=soil(0),b=soil(1);
    let delta=0,light=0,dark=255;
    for(let i=0;i<a.length;i+=4) {
      delta+=Math.abs(a[i]-b[i]);light=Math.max(light,a[i]);dark=Math.min(dark,a[i]);
    }
    if(delta*4/a.length>1 || light-dark<14 || clips>5) throw Error(JSON.stringify({delta,light,dark,clips}));
    return costs;
  });
  // Compare geometry counts, independent of the browser's GPU backend.
  for(const cost of costs) {
    assert.ok(cost.paths<500 && cost.patterns<120,JSON.stringify(cost));
  }
});

test('a shared field view shows the soil features named by the inspector',
  {skip:!chromium && 'requires playwright-core',timeout:13000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.goto(atlasURL+'#view/1/0.012599615784032007,0.2594725280342939,-0.3551344133448842/farm,-4596751.127508874,9678334.964450842');
  await page.waitForSelector('#labels.visible text:text-is("Sand grain")',{timeout:5000});
  const means=await page.evaluate(()=>{
    const {scene}=liveAtlas;
    const c=atlasLocation.restore(scene,innerWidth,innerHeight,atlasLocation.parse(location.hash,scene));
    const g=document.querySelector('#view').getContext('2d');
    const data=g.getImageData(0,0,c.w,c.h).data;
    const samples={sand:[],aggregate:[],poreSpace:[]};
    // Compare material classes across the view. A flat patch with correct
    // labels passes a picking-only test, as does a shifted drawing.
    for(let y=8;y<c.h;y+=13) for(let x=8;x<c.w;x+=11) {
      const p=c.world({x:x+.5,y:y+.5});
      const {topic}=scene.inspect(p,scene.stage(c.pixel,p));
      samples[topic]?.push(data[(y*c.w+x)*4]);
    }
    return Object.fromEntries(Object.entries(samples).map(([k,a])=>[k,a.reduce((x,y)=>x+y,0)/a.length]));
  });
  assert.ok(means.sand>means.aggregate+15 && means.aggregate>means.poreSpace+15,JSON.stringify(means));
});

test('woodland landmarks stay connected to their hosts and soil pores only mask their interiors',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/woodland');
  await page.waitForFunction(()=>liveAtlas.scene);
  const result=await page.evaluate(()=>{
    const s=liveAtlas.scene,detail=s.floor.detail;
    const paths={mossCell:'moss',chitinSugar:'lichen',starchUnit:'acorn',lumenWood:'cone',
      pit:'twig',sunken:'needle',atomSi:'pebble',atomFe:'pebble',nucleoid:'soil'};
    const errors=[];
    for(const [name,root] of Object.entries(paths)) {
      const {target}=atlasIndex.find(a=>a.topic===name).view(s);
      for(let level=-4;level<=5;level++) {
        const hit=s.inspect(target,level);
        if(hit.origin!==s.floor.objects.find(o=>o.topic===root).title || hit.todo || !fieldGuide.has(hit.topic)) errors.push([name,level,hit.topic]);
      }
    }
    // A thick stroke around a small air pocket can collapse. The pocket
    // must not obscure the water or bacteria beyond its own outline.
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=390;canvas.height=844;
    // A leaf and its gaps must not trade places as cells resolve.
    // Probe the same world positions in the image and in the picking paths.
    const moss=atlasIndex.find(e=>e.topic==='mossCell').view(s);
    const stepMoss=1.1e-6;
    const corner={x:moss.target.x-stepMoss*195,y:moss.target.y-stepMoss*422};
    liveAtlas.draw.drawTo(g,{min:corner,pixel:stepMoss},1);
    const field=g.getImageData(0,0,390,844).data;
    let gaps=0,leaves=0;
    for(let i=8;i<390;i+=15) for(let j=8;j<844;j+=17) {
      const p={x:corner.x+(i+.5)*stepMoss,y:corner.y+(j+.5)*stepMoss};
      const gap=s.inspect(p,-3).topic==='outside';
      if(gap) {
        gaps++;
        if(s.inspect(p,2).topic!=='outside') errors.push(['moss gap',i,j]);
      } else leaves++;
      if(gap && field[(j*390+i)*4+1]>125 &&
         [-3,3].every(dx=>s.inspect({...p,x:p.x+dx*stepMoss},-3).topic==='outside'))
        errors.push(['moss tissue in air',i,j]);
    }
    if(!gaps || !leaves) errors.push({gaps,leaves});
    // Blue DNA strands must agree with picking in the rotated bacterium.
    const dna=atlasIndex.find(e=>e.topic==='nucleoid').view(s);
    const origin={x:dna.target.x-dna.pixel*195,y:dna.target.y-dna.pixel*422};
    liveAtlas.draw.drawTo(g,{min:origin,pixel:dna.pixel},1);
    const image=g.getImageData(0,0,390,844).data;
    let sites=0,matches=0;
    for(let i=8;i<390;i+=13) for(let j=8;j<844;j+=17) {
      const probe=dx=>s.inspect({x:origin.x+(i+.5+dx)*dna.pixel,y:origin.y+(j+.5)*dna.pixel},2).topic;
      if(probe(0)!=='nucleoid' || probe(2)!=='nucleoid' || probe(-2)!=='nucleoid') continue;
      sites++;
      const k=(j*390+i)*4;
      if(image[k+2]>image[k]) matches++;
    }
    if(sites<20 || matches<sites*.90) errors.push({sites,matches});
    // A broad outline stroke used to suppress the complete interior of
    // this bacterium for several frames while approaching its DNA.
    for(const span of [3.1e-6,2.7e-6,2.3e-6,1.9e-6]) {
      const px=span/390;
      liveAtlas.draw.drawTo(g,{min:{x:dna.target.x-px*195,y:dna.target.y-px*422},pixel:px},1);
      const region=g.getImageData(175,402,40,40).data;
      let blue=0;
      for(let k=0;k<region.length;k+=4) if(region[k+2]>region[k]) blue++;
      if(blue<5) errors.push({span,blue});
    }
    // The full strand drawing should run once, even as the surrounding
    // water starts to resolve. Replaying under every clip used to stall.
    const stroke=g.stroke;
    let strokes=0;
    g.stroke=function(...args) {strokes++;return stroke.apply(this,args);};
    const step=6e-10;
    liveAtlas.draw.drawTo(g,{min:{x:dna.target.x-step*195,y:dna.target.y-step*422},pixel:step},1);
    g.stroke=stroke;
    if(strokes>100) errors.push({strokes});
    const pixel=.044e-6,host={title:'Soil',topic:'soil'};
    const at=(x,y)=>detail.inspect('pores',{x,y},s.stage(pixel),host).topic;
    let checked=0,missing=0;
    for(let i=0;i<80;i++) {
      const x=(i*.618034%1)*84e-6,y=(i*.414214%1)*84e-6;
      if(at(x,y)!=='poreSpace') continue;
      const min={x:x-pixel*195,y:y-pixel*422};
      detail.paint('pores',g,{min,pixel},1,()=>{});
      const data=g.getImageData(0,0,390,844).data;
      for(let u=10;u<390;u+=13) for(let v=10;v<844;v+=13) {
        if(at(min.x+(u+.5)*pixel,min.y+(v+.5)*pixel)!=='bacterium') continue;
        const j=(v*390+u)*4;
        if(data[j]<=data[j+2]) missing++;
        checked++;
      }
    }
    // Visiting unrelated tiles should evict the early repeats. Rebuilding
    // them must give the same physical landmarks.
    const expected=Object.keys(paths).map(name=>atlasIndex.find(e=>e.topic===name).view(s).target);
    const topics=()=>expected.map(p=>s.inspect(p,2).topic);
    const first=topics();
    for(const field of Object.values(detail.fields)) field.get?.();
    return {checked,missing,errors,first,again:topics(),resident:detail.resident};
  });
  assert.equal(result.resident,12);
  assert.deepEqual(result.first,result.again);
  assert.deepEqual(result.errors,[]);
  assert.ok(result.checked>=60);
  assert.equal(result.missing,0);
});

test('leaf search anchors can reach atomic scale, including the two membrane bands',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/woodland');
  await page.waitForFunction(()=>liveAtlas.draw);
  const errors=await page.evaluate(()=>{
    const {draw,scene}=liveAtlas,camera=new Camera(scene);
    const canvas=document.createElement('canvas'),errors=[];
    canvas.width=180;canvas.height=240;
    camera.resize(canvas.width,canvas.height);
    const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    for(const a of atlasIndex) {
      const {target}=a.view(scene,camera);
      camera.place(target,camera.middle,camera.scene.maxZoom);
      const hit=scene.inspect(camera.centre,scene.stage(camera.pixel,camera.centre));
      if(!fieldGuide.has(hit.topic) || hit.todo)
        errors.push([a.topic,hit.topic]);
      g.fillStyle='#000';g.fillRect(0,0,180,240);
      draw.drawTo(g,camera.viewport,1);
      const [r,b,c]=g.getImageData(90,120,1,1).data;
      if(r+b+c===0) errors.push(a.topic+' missing pixels');
      if(['tonoplast','membrane'].includes(a.topic)) {
        camera.place(target,camera.middle,Math.log10(camera.base/.4e-9));
        draw.drawTo(g,camera.viewport,1);
        const [red,green]=g.getImageData(90,120,1,1).data;
        if(red>green*.8) errors.push([a.topic,red,green]);
      }
    }
    return errors;
  });
  assert.deepEqual(errors,[]);
});

test('the atlas can be retried after a failed image decode',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  page.setDefaultTimeout(4500);
  await page.addInitScript(()=>{
    // The standalone file uses Image.decode, the hosted page uses ImageBitmap.
    const host=location.protocol==='file:' ? HTMLImageElement.prototype : window;
    const method=location.protocol==='file:' ? 'decode' : 'createImageBitmap';
    const original=host[method];
    host[method]=()=>{
      host[method]=original;
      return Promise.reject(new Error('simulated decode failure'));
    };
  });
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#retry');
  assert.equal(await page.locator('#atlas').evaluate(el=>el.inert),true);
  await page.click('#retry');
  await page.waitForSelector('#loading',{state:'hidden'});
  await page.waitForSelector('#stage span:text-is("Leaf blade")');
  assert.equal(await page.locator('#atlas').evaluate(el=>el.inert),false);
});

test('labels, phone rotation and reset work together',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  await page.tap('#help');
  await page.tap('dialog .close');
  await page.evaluate(()=>{ location.hash='leaf/nucleus' });
  await page.waitForSelector('#labels.visible text:text-is("Nucleolus")');
  assert.ok(await page.isHidden('#coverage-key'));
  assert.equal(await page.textContent('#stage span'),'Nucleus');
  assert.ok(await page.locator('#labels text:text-is("Nucleolus")').isVisible());
  assert.equal(await page.textContent('#material'),'Nucleus');
  assert.equal(await page.locator('#labels g').first().evaluate(g=>g.getAnimations().length),0);
  // A wider screen can use a longer ruler. Compare the physical pitch.
  const nmPerPixel=()=>page.evaluate(()=>{
    const [n,unit]=document.querySelector('#ruler span').textContent.split(' ');
    return unit==='nm' ? n/parseFloat(document.querySelector('#ruler div').style.width) : NaN;
  });
  const pitch=await nmPerPixel();
  await inspectPoint(page);
  await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>view.width===innerWidth && innerWidth===844);
  const panel=await page.locator('#inspect').boundingBox();
  assert.ok(panel.x+panel.width<422 || panel.x>422);
  await page.tap('#inspect .close');
  assert.ok(Math.abs((await nmPerPixel())/pitch-1)<.0001);
  await page.tap('#help');
  await page.locator('dialog').evaluate(el=>el.scrollTop=el.scrollHeight);
  const close=await page.locator('dialog .close').boundingBox();
  assert.ok(close.y>0 && close.y+close.height<390);
  await page.tap('dialog .close');
  await page.tap('#home');
  assert.equal(new URL(page.url()).hash,'#leaf');
  await page.reload();
  await page.waitForSelector('#stage span:text-is("Leaf blade")');
  assert.equal(await readZoom(page),0);
});

test('mouse clicks on captions and dots inspect the labelled point, including thin veins',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1200,height:800},reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  await page.goto(atlasURL+'#leaf');
  async function pick(name,part) {
    const group=page.locator('#labels.visible g').filter({has:page.locator('text:text-is("'+name+'")')});
    const box=await group.locator(part).boundingBox();
    const dot=await group.locator('circle').boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);
    await page.waitForFunction(()=>getComputedStyle(view).cursor==='pointer');
    await page.mouse.click(x,y);
    await page.waitForSelector('#inspect');
    assert.equal((await page.textContent('#material')).split(' · ')[0],name);
    await page.waitForFunction(()=>document.querySelector('#point').title===
      document.querySelector('#material').textContent);
    await page.waitForTimeout(170);
    const after=await group.locator(part).boundingBox();
    assert.ok(after && Math.hypot(box.x-after.x,box.y-after.y)<.2,'clicked caption moved');
    const pin=await page.locator('#pin').boundingBox();
    assert.ok(Math.hypot(pin.x+pin.width/2-dot.x-dot.width/2,pin.y+pin.height/2-dot.y-dot.height/2)<1);
  }
  await pick('Vein','text');
  assert.equal(await page.textContent('#stage span'),'Leaf blade');
  await page.keyboard.press('Escape');
  await pick('Vein','circle');
  await page.click('#read-more');
  assert.match(await page.textContent('#simplification'),/epidermis/);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>location.hash='leaf/chloroplast');
  await pick('Granum','text');
});

test('reading and closing a description leaves the selection and zoom unchanged',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    deviceScaleFactor:2,reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(atlasURL+'#leaf/torn');
  await page.waitForSelector('#stage span:text-is("Leaf blade")');
  assert.equal(new URL(page.url()).hash,'#leaf');
  for(const [key,name,source] of [['chlorophyll','Chlorophyll a · 610','https://www.rcsb.org/structure/1RWT'],
                                ['mitochondrion','Mitochondrion','https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells'],
                                ['locate-mitoEnvelope','Mitochondrial envelope','https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells']]) {
    await page.evaluate(k=>{location.hash='leaf/'+k},key);
    await page.waitForFunction(n=>document.querySelector('#material').textContent===n,name);
    await inspectPoint(page);
    const before=[await readZoom(page),await page.textContent('#position')];
    const short=await page.textContent('#description');
    await page.tap('#read-more');
    assert.equal(await page.textContent('#reading-title'),name);
    assert.equal(await page.textContent('#intro'),short);
    assert.ok((await page.textContent('#explanation')).length>60);
    assert.ok((await page.textContent('#simplification')).length>20);
    const links=await page.locator('#sources a').evaluateAll(nodes=>nodes.map(a=>a.href));
    assert.deepEqual(links,source?[source]:[]);
    assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth));
    await page.tap('dialog .close');
    assert.deepEqual([await readZoom(page),await page.textContent('#position')],before);
    assert.equal(await page.textContent('#material'),name);
  }
  assert.deepEqual(errors,[]);
});

test('the field guide covers all specimen landmarks and sampled points at every level',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf');
  await page.waitForFunction(()=>liveAtlas.scene);
  const missing=await page.evaluate(async()=>{
    const missing=new Set();
    for(const [id,entry] of fieldGuide) {
      if(!entry.short || !entry.more || !entry.model || entry.short===entry.more) missing.add(id);
    }
    const {scene}=liveAtlas;
    const sites=[];
    const patch=scene.neighbourhood?.(scene.centre);
    for(let i=0;i<120;i++) {
      const u=(i*.618034)%1,v=(i*.414214)%1;
      sites.push({x:scene.width*u,y:scene.height*v});
      if(patch) sites.push(patch.world(24*u-12,24*v-12));
    }
    if(patch) {
      for(const view of Object.values(scene.views)) sites.push(view().target);
      for(const p of patch.patch.plastids) sites.push(patch.world(p.x,p.y));
    }
    for(const p of sites) for(let level=patch?-3:0;level<=5;level++) {
      const hit=scene.inspect(p,level);
      if(!fieldGuide.has(hit.topic)) missing.add(hit.title+' / '+hit.topic);
    }
    return [...missing];
  });
  assert.deepEqual(missing,[]);
});

test('each search result selects its own guide topic on small and large screens',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const mismatches=await page.evaluate(async()=>{
    const missing=new Set(fieldGuide.keys()),errors=[];
    const {scene}=liveAtlas;
    for(const item of atlasIndex) {
      if(!missing.delete(item.topic)) errors.push(item.topic);
      for(const [w,h] of [[320,680],[390,844],[1200,850],[2560,1440]]) {
        const c=new Camera(scene);
        c.resize(w,h);
        const {target,pixel}=item.view(scene,c);
        c.place(target,c.middle,Math.log10(c.base/pixel));
        const hit=scene.inspect(c.centre,scene.stage?.(c.pixel,c.centre) ?? 0);
        const context=scene.context(c,hit);
        if(!fieldGuide.has(context.topic)) errors.push([item.topic,context.title,w]);
        const topic=item.enclosing?context.topic:hit.topic;
        if(topic!==item.topic) errors.push([item.topic,topic,w]);
      }
    }
    return [...missing,...errors];
  });
  assert.deepEqual(mismatches,[]);
  await page.keyboard.press('/');
  await page.fill('#query','zzzzzz');
  assert.equal(await page.locator('#matches button').count(),0);
  assert.ok(await page.isVisible('#search-status'));
  await page.tap('dialog .close');
  assert.equal(await readZoom(page),0);
  for(const [query,title] of [['mitochondria','Mitochondrion'],['DNA','DNA backbone'],
                              ['H2O','Water · H₂O']]) {
    await page.tap('#search');
    await page.fill('#query',query);
    if(query==='DNA') await page.tap('#matches button:first-child');
    else await page.press('#query','Enter');
    await page.waitForFunction(title=>document.querySelector('#material').textContent===title,title);
    assert.ok(await page.isHidden('dialog'));
    assert.ok(await page.isVisible('#pin'));
    await inspectPoint(page);
    assert.equal(await page.innerText('#material'),title);
  }
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#material').textContent==='Water · H₂O');
  assert.deepEqual(errors,[]);
});

test('scene articles and point inspections stay independent through search and zoom',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  await page.goto(atlasURL+'#leaf/woodland');
  for(const [name,target] of [['Forest floor','Leaf blade'],['Stoma','Stomatal pore'],['Chlorophyll a','Magnesium · Mg']]) {
    if(name==='Stoma') {
      await page.tap('#search');
      await page.fill('#query','stoma');
      await page.press('#query','Enter');
    }
    if(name==='Chlorophyll a') await page.evaluate(()=>location.hash='leaf/magnesium');
    await page.waitForFunction(title=>document.querySelector('#stage span').textContent===title,name);
    await page.waitForSelector('#labels.visible',{state:'attached'});
    assert.equal(await page.isVisible('#pin'),name==='Chlorophyll a');
    assert.ok(!(await page.locator('#labels text').allTextContents()).includes(name));
    const zoom=await readZoom(page);
    await page.tap('#stage');
    assert.equal(await page.textContent('#reading-title'),name);
    await page.tap('dialog .close');
    assert.equal(await readZoom(page),zoom);
    await inspectPoint(page);
    assert.equal(await page.textContent('#material'),target);
    await page.tap('#inspect .close');
  }
});

test('leaf plates load by scale, survive failures and cancel obsolete work',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await page.goto(atlasURL+'#leaf/woodland');
  await page.waitForFunction(()=>liveAtlas.draw);
  const check=await page.evaluate(async()=>{
    const {maps}=liveAtlas.scene;
    const initial=images.bytes;
    const original=loadImage,calls=[];
    let aborted=false,refreshes=0;
    try {
      loadImage=(src,signal)=>{
        const id=src===maps.preview?'preview':src===maps.relief?'relief':'tissue';
        calls.push(id);
        if(id==='relief') return Promise.reject(new Error('simulated outage'));
        return new Promise(resolve=>signal.addEventListener('abort',()=>{
          aborted=true;
          resolve(maps.thumbnail);
        }));
      };
      const stream=leafPlates(maps,()=>refreshes++);
      stream.at(.01);stream.at(200);
      if(calls.length) throw Error('requested invisible detail');
      const width=stream.at(.5).relief(900).width;
      await Promise.resolve();
      const fallback=stream.at(.5).relief(900).width;
      stream.at(9);stream.at(10);
      stream.cancel();
      await Promise.resolve();
      return {initial,calls,aborted,refreshes,width,fallback};
    } finally {loadImage=original;}
  });
  assert.ok(check.initial<27*1024*1024);
  assert.deepEqual(check.calls,['preview','relief','tissue']);
  assert.ok(check.aborted && !check.refreshes && check.width===156 && check.fallback===156);
  await page.evaluate(()=>location.hash='leaf/stoma');
  await page.waitForFunction(()=>images.get(liveAtlas.scene.maps.tissue),null,{timeout:5500});
  assert.equal(await page.evaluate(()=>!!images.get(liveAtlas.scene.maps.relief)),false);
});

test('WebGL field matches Canvas and returns to Canvas after release',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome',
    args:['--enable-gpu','--use-gl=angle','--use-angle=gl']});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  const url=new URL(atlasURL);
  url.searchParams.set('renderer','webgl');
  url.hash='leaf/locate-film';
  await page.goto(url.href);
  await page.waitForFunction(()=>['disabled','ready'].includes(liveAtlas.scene?.floor.detail.composite.status),
    null,{timeout:6500});
  if(await page.evaluate(()=>liveAtlas.scene.floor.detail.composite.status==='disabled')) {
    if(await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))) assert.fail('WebGL setup failed');
    return t.skip('WebGL 2 unavailable');
  }
  const stats=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas, {composite}=scene.floor.detail;
    const {target}=atlasIndex.find(e=>e.topic==='film').view(scene);
    const canvas=document.createElement('canvas');
    canvas.width=760;canvas.height=452;
    const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    function render() {
      return [.4e-6,.5e-6,.95e-6].map(pixel=>{
        draw.drawTo(c,{pixel,min:{x:target.x-380*pixel,y:target.y-226*pixel}},1);
        return c.getImageData(0,0,760,452).data;
      });
    }
    const before=composite.frames,hardware=render();
    composite.release();
    const reference=render();
    const errors=hardware.map((image,i)=>{
      let sum=0;
      for(let j=0;j<image.length;j++) sum+=Math.abs(image[j]-reference[i][j]);
      return sum*4/(3*image.length);
    });
    return {errors,frames:composite.frames-before};
  });
  assert.equal(stats.frames,3);
  assert.ok(stats.errors.every(error=>error<5),JSON.stringify(stats));
});

test('Earth zooms through the woodland to magnesium and back without losing the centre',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5200);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(atlasURL);
  await page.waitForSelector('#stage span:text-is("Earth")');
  const start=await readZoom(page);
  const touch=await page.context().newCDPSession(page);
  const caption=page.locator('#labels.visible text:text-is("Africa")');
  const box=await caption.boundingBox();
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
  await page.waitForSelector('#inspect');
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await page.textContent('#material'),'Africa');
  assert.match(await page.textContent('#description'),/equator/);
  assert.equal(await page.textContent('#stage span'),'Earth');
  assert.ok(await caption.isVisible());
  await page.tap('#inspect .close');
  const frames=await page.evaluate(async()=>{
    const names=[],points=[];
    for(const key of ['+','-']) {
      for(let i=0;i<(key==='+'?75:150);i++) {
        window.dispatchEvent(new KeyboardEvent('keydown',{key}));
        await new Promise(requestAnimationFrame);
        names.push(document.querySelector('#stage span').textContent);
        points.push(document.querySelector('#point').title);
        if(names.at(-1)==='Observable universe') break;
      }
    }
    return {names,points};
  });
  for(const name of ['Europe','France','Forest','Forest canopy','Saplings','Young tree','Leafy shoot','Chlorophyll a','Magnesium-24 ion','Atomic nucleus'])
    assert.ok(frames.names.indexOf(name)>=0 && frames.names.indexOf(name)<75 && frames.names.lastIndexOf(name)>75,name+' missing on round trip');
  assert.ok(frames.points.includes('Magnesium · Mg'));
  assert.equal(frames.points[74],'Proton');
  assert.ok(frames.names.slice(75).includes('Earth'));
  assert.ok(frames.names.slice(75).includes('Earth and Moon'));
  for(const name of ['Solar System','Oort cloud','Nearby stars','Milky Way','Local Group','Cosmic web'])
    assert.ok(frames.names.slice(75).includes(name),name+' missing on the way out');
  assert.equal(frames.names.at(-1),'Observable universe');
  await page.tap('#home');
  await page.waitForSelector('#stage span:text-is("Earth")');
  assert.equal(await readZoom(page),start);
  assert.deepEqual(errors,[]);
});

test('arbitrary world positions keep their material, atomic precision and return location',
  {skip:!chromium && 'requires playwright-core',timeout:24000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(atlasURL+'#leaf/earth');
  await page.waitForSelector('#stage span:text-is("Earth")');
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene),g=scene.globe;
    const canvas=document.createElement('canvas');
    canvas.width=240;canvas.height=320;
    c.resize(canvas.width,canvas.height);
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const failures=[];
    for(const [lon,lat,kind,atom] of [
      [0,0,'sea','waterO'],[-146,-9,'sea','waterO'],[76,-14,'sea','waterO'],
      [122,-26,'wood','pigmentMg'],[12,23,'desert','atomSi'],[8.25,46.55,'outcrop','atomSi'],
      [139.7,35.6,'city','atomSi'],[-74,40.71,'city','pigmentMg'], // garden inside the urban mask
      [-60,-2,'wood','pigmentMg'],[12,61,'wood','pigmentMg']
    ]) {
      const centre=g.position(lon,lat);
      c.place(centre,c.middle,c.minZoom);
      const zoom=z=>c.place(c.world(c.middle),c.middle,z);
      for(let z=c.minZoom;z<c.scene.maxZoom;z+=.29) zoom(z);
      zoom(c.scene.maxZoom);
      const {x,y,site}=c.centre;
      const hit=scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
      if(lon===122 && site?.habitat!=='wild') failures.push(['lost meadow',site?.habitat]);
      if(site?.kind!==kind || hit.topic!==atom) failures.push([lon,lat,site?.kind,hit.topic]);
      draw.drawTo(ctx,c.viewport,1);
      const rgb=ctx.getImageData(120,160,1,1).data;
      if(rgb[0]+rgb[1]+rgb[2]===0) failures.push([lon,lat,'blank']);
      const pointer={x:141,y:113},p=c.world(pointer);
      c.place(p,pointer,c.z-.5);
      const q=c.screen(p);
      if(Math.hypot(q.x-pointer.x,q.y-pointer.y)>.001) failures.push([lon,lat,'anchor']);
      c.place({x,y,site},c.middle,c.scene.maxZoom);
      for(let z=c.scene.maxZoom;z>c.minZoom;z-=.29) zoom(z);
      zoom(c.minZoom);
      if(!c.centre.site?.space) failures.push([lon,lat,'no outer frame']);
      zoom(c.earthZoom);
      if(c.centre.site || Math.hypot(c.centre.x-centre.x,c.centre.y-centre.y)>.0001)
        failures.push([lon,lat,'drift']);
    }
    return failures;
  });
  assert.deepEqual(results,[]);
  for(const [topic,title,atom] of [['sea','Open sea','Oxygen · O'],['city','City','Silicon · Si'],
                                  ['desert','Desert','Silicon · Si'],['woodland','Forest','Magnesium · Mg']]) {
    await page.evaluate(key=>location.hash='leaf/locate-'+key,topic);
    await page.waitForFunction(title=>document.querySelector('#stage span').textContent===title,title);
    const edge=await page.evaluate(()=>liveAtlas.scene.maxZoom);
    const steps=Math.ceil((edge-await readZoom(page))/Math.log10(2));
    await page.evaluate(steps=>{
      for(let i=0;i<steps;i++) window.dispatchEvent(new KeyboardEvent('keydown',{key:'+'}));
    },steps);
    await page.waitForFunction(atom=>document.querySelector('#point').title===atom,atom);
    await inspectPoint(page);
    assert.equal(await page.textContent('#material'),atom);
    await page.tap('#closer');
    await page.waitForSelector(topic==='woodland' ? '#stage span:text-is("Magnesium-24 ion")' :
      '#stage span:text-matches(" atom$")');
    await page.evaluate(()=>{
      for(let i=0;i<20;i++) window.dispatchEvent(new KeyboardEvent('keydown',{key:'+'}));
    });
    await page.waitForSelector('#stage span:text-is("Atomic nucleus")');
    assert.match(await page.textContent('#ruler span'),/ fm$/);
    await page.tap('#home');
    await page.waitForSelector('#stage span:text-is("Earth")');
  }
  assert.deepEqual(errors,[]);
});

test('procedural desert measurements survive zoom and the grain projection agrees with picking',
  {skip:!chromium && 'requires playwright-core',timeout:24000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5200);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',req=>{if(req.url().includes('earth/desert.webp')) errors.push('Loaded photo sheet');});
  await page.goto(atlasURL+'#leaf/locate-ripple');
  const settled=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  for(const [key,title,unit] of [['ripple','Wind ripples','cm'],['dune','Sand dune','m'],['duneGrain','Quartz sand','µm']]) {
    await page.evaluate(key=>location.hash='leaf/locate-'+key,key);
    await page.waitForFunction(title=>document.querySelector('#stage span').textContent===title,title);
    await inspectPoint(page);
    await settled();
    const text=await page.textContent('#position');
    assert.ok(text.endsWith(' '+unit),text);
    const width=async()=>page.locator('#span-line').evaluate(el=>el.getTotalLength()-24);
    const before=await width();
    assert.ok(before>15);
    await page.keyboard.press(key==='dune'?'-':'+');
    await settled();
    const scale=key==='dune' ? .5 : 2;
    assert.ok(Math.abs((await width())/before-scale)<.001);
    assert.equal(await page.textContent('#position'),text);
    await page.tap('#inspect .close');
    await settled();
    assert.equal(await page.getAttribute('#span-line','d'),null);
  }
  const status=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,camera=new Camera(scene);
    const canvas=document.createElement('canvas'),n=canvas.width=canvas.height=192;
    camera.resize(n,n);
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const origin=scene.globe.position(4,24);
    const z=px=>Math.log10(camera.base/px);
    const photos=[];
    for(const px of [1.3,.001,.000009]) {
      camera.place(origin,camera.middle,z(px));
      draw.drawTo(ctx,camera.viewport,1);
      const data=ctx.getImageData(0,0,n,n).data;
      let min=255,max=0;
      for(let i=1;i<data.length;i+=4) {min=Math.min(min,data[i]);max=Math.max(max,data[i]);}
      photos.push(max-min);
    }
    // A wide view at first crystal detail can intersect adjacent grains.
    // Both the shoreline and the desert use the same clipping code here.
    const transition=document.createElement('canvas');
    transition.width=432;transition.height=600;
    for(const topic of ['duneGrain','contact']) {
      const c=new Camera(scene);
      c.resize(transition.width,transition.height);
      const {target}=atlasIndex.find(e=>e.topic===topic).view(scene,c);
      c.place(target,c.middle,Math.log10(c.base/.128e-6));
      draw.drawTo(transition.getContext('2d'),c.viewport,1);
    }
    const angles=[],atoms=new Set();
    let hits=0,mismatches=0;
    for(const x of [0,.00036,-.00084]) {
      camera.place(origin,camera.middle,z(.000009));
      const p={...camera.centre,x:camera.centre.x+x};
      camera.place(p,camera.middle,camera.scene.maxZoom);
      const q=scene.globe.dunes.crystalPoint(p);
      angles.push(q.sn);
      draw.drawTo(ctx,camera.viewport,1);
      const data=ctx.getImageData(0,0,n,n).data;
      for(let y=5;y<n;y+=4) for(let x=5;x<n;x+=4) {
        const point=camera.world({x:x+.5,y:y+.5});
        const hit=scene.inspect(point,scene.stage(camera.pixel,point));
        const i=(y*n+x)*4,red=data[i],blue=data[i+2];
        if(Math.abs(red-blue)<48 || (hit.topic!=='atomSi' && hit.topic!=='atomO')) continue;
        hits++;atoms.add(hit.topic);
        if((red>blue)!==(hit.topic==='atomO')) mismatches++;
      }
    }
    return {hits,mismatches,angles:new Set(angles).size,atoms:atoms.size,photos};
  });
  assert.equal(status.angles,3);
  assert.equal(status.atoms,2);
  assert.ok(status.hits>100 && status.mismatches/status.hits<.07,JSON.stringify(status));
  assert.ok(status.photos.every(span=>span>32),JSON.stringify(status));
  assert.deepEqual(errors,[]);
});

test('a waterline keeps liquid and crystal on screen with measurements in both materials',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',req=>{
    if(/earth\/(desert|sea)\.webp/.test(req.url())) errors.push('Loaded a photo sheet');
  });
  await page.goto(atlasURL+'#leaf/locate-shore');
  for(const [key,title] of [['shore','Sandy shore'],['waterline','Waterline'],['contact','Water and quartz']]) {
    await page.evaluate(key=>location.hash='leaf/locate-'+key,key);
    await page.waitForFunction(title=>document.querySelector('#stage span').textContent===title,title);
  }
  const status=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    const canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=390;c.resize(canvas.width,canvas.height);
    const v=atlasIndex.find(e=>e.topic==='contact').view(scene,c);
    c.place(v.target,c.middle,Math.log10(c.base/v.pixel));
    const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const hit=p=>scene.inspect(p,scene.stage(c.pixel,p));
    const errors=[],counts={waterO:0,waterH:0,atomO:0,atomSi:0};
    for(const delta of [0,-65,65]) {
      c.place(c.world({x:c.middle.x+delta,y:c.middle.y}),c.middle,c.z);
      draw.drawTo(g,c.viewport,1);
      const rgba=g.getImageData(0,0,c.w,c.h).data;
      for(let y=6;y<c.h;y+=10) for(let x=6;x<c.w;x+=10) {
        const p=c.world({x:x+.5,y:y+.5}),a=hit(p);
        if(!a.measure) continue;
        counts[a.topic]++;
        const fluid=a.topic.startsWith('water');
        const {axis,start,end,offset}=a.measure;
        const at=t=>hit({...p,x:p.x+t*axis.x-offset*axis.y,y:p.y+t*axis.y+offset*axis.x}).topic;
        if(at(start)!==(fluid?'waterO':a.topic) || at(end)!==(fluid?'waterH':a.topic)) errors.push(a.topic);
        const length=(end-start)*1e10;
        if(Math.abs(length-(fluid ? .9578 : 4.9137))>1e-6) errors.push(length);
        const i=(y*c.w+x)*4;
        if(!rgba[i] && !rgba[i+1] && !rgba[i+2]) errors.push('blank');
      }
    }
    return {counts,errors};
  });
  assert.deepEqual(errors,[]);
  assert.deepEqual(status.errors,[]);
  assert.ok(Object.values(status.counts).every(n=>n>20),JSON.stringify(status.counts));
});

test('a moss chloroplast west of the origin labels its proteins in the stroma',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:720},hasTouch:true,isMobile:true});
  await page.goto(atlasURL+'#view/1/5.04139599566583e-8,-1.3466922071700451,-0.1437607045218033/grove,-9193187.103800649,159021.27718806054');
  await page.waitForSelector('#labels text:text-is("Rubisco")',{timeout:6000});
  assert.equal(await page.textContent('#ancestry + span'),'Stroma');
  assert.match(await page.textContent('#ancestry'),/Moss leaf.*Chloroplast/);
  const names=await page.locator('#labels text').allTextContents();
  assert.ok(names.includes('ATP') && names.includes('Water · H₂O'));
  const label=await page.locator('#labels text:text-is("Rubisco")').boundingBox();
  await page.touchscreen.tap(label.x+4,label.y+5);
  await page.waitForSelector('#inspect:not([hidden])',{timeout:2000});
  assert.match(await page.textContent('#material'),/Rubisco/);
});

test('idle preparation stops on reversal and preserves the same forest, crops and meadow',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:712}});
  async function visit(warm,topic) {
    await page.goto(atlasURL+'?warm='+warm+topic+'#leaf');
    await page.waitForSelector('#loading',{state:'hidden'});
    return page.evaluate(([warm,topic])=>{
      const {scene,draw}=liveAtlas,c=new Camera(scene);c.resize(390,712);
      const {target}=atlasIndex.find(e=>e.topic===topic).view(scene,c);
      const place=px=>c.place(target,c.middle,Math.log10(c.base/px));
      if(warm) {
        let task,steps=0;
        window.requestIdleCallback=fn=>{task=fn;return 1;};
        window.cancelIdleCallback=()=>{task=null;};
        place(.3);draw(c.viewport,1,true);
        place(.09);draw(c.viewport,1,true);
        if(!task) throw Error('Missing preparation');
        place(.12);draw(c.viewport,1,true);
        if(task) throw Error('Still preparing after reversing');
        place(.08);draw(c.viewport,1,true);
        while(task && steps++<24) {
          const fn=task;task=null;
          fn({timeRemaining:()=>25});
        }
        if(task || steps<2) throw Error('Unexpected idle work '+steps);
      } else window.requestIdleCallback=undefined;
      const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
      canvas.width=c.w;canvas.height=c.h;
      return [.012,.003,.001,.0004].map(px=>{
        place(px);draw.drawTo(g,c.viewport,1);
        const data=g.getImageData(0,0,c.w,c.h).data;
        return Array.from(data.filter((_,i)=>i%1009===0));
      });
    },[warm,topic]);
  }
  for(const topic of ['needleleaf','farm','meadow'])
    assert.deepEqual(await visit(true,topic),await visit(false,topic),topic);
});

test('forest composition and microscopic plant samples survive restoring a ground address',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:712}});
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const results=await page.evaluate(()=>{
    const {scene}=liveAtlas,c=new Camera(scene);c.resize(390,712);
    const sample=(p,px)=>{
      c.place(p,c.middle,Math.log10(c.base/px));
      const saved=atlasLocation.parse(atlasLocation.link(c),scene);
      const other=atlasLocation.restore(scene,c.w,c.h,saved);
      return scene.inspect(other.centre,scene.stage(other.pixel,other.centre)).topic;
    };
    const routes=[];
    for(const [name,x] of [['needleleaf',1.11039],['evergreen',0],['meadow',.13886]]) {
      const {target}=atlasIndex.find(e=>e.topic===name).view(scene,c);
      sample(target,.002);
      const p={x,y:0,site:c.centre.site};
      routes.push([scene.globe.kind(p),sample(p,.00017),sample(p,1e-6),sample(p,5e-11)]);
    }
    const {target}=atlasIndex.find(e=>e.topic==='needleleaf').view(scene,c);
    sample(target,.105);
    const pine=[.00017,1e-6,5e-11,1e-12,1e-16].map(px=>sample(c.centre,px));
    return {routes,pine,isotope:c.centre.site.atom?.name};
  });
  assert.equal(results.isotope,'Carbon-12');
  assert.deepEqual(results.pine,['needle','needleCell','wax','atomicNucleus','proton']);
  assert.deepEqual(results.routes,[['conifer','needle','needleCell','wax'],
    ['evergreen','blade','lower','chlorophylla'],['meadow','grass','grassCell','water']]);
});

test('rotated tree leaves retain their length and cellular coordinates down to magnesium',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-shoot');
  await page.waitForFunction(()=>document.querySelector('#stage span').textContent==='Leafy shoot');
  await inspectPoint(page);
  await page.waitForSelector('#span-line[d]');
  assert.equal(await page.textContent('#position'),'Leaf length · 6.1 cm');
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    const canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=390;c.resize(canvas.width,canvas.height);
    const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const {models,tree:site}=scene.globe;
    const {pick}=models.tree,mg=scene.views.magnesium().target;
    const leaves=new Set([pick({x:0,y:0}).o]);
    // Pick exposed blades in different directions away from the named view.
    for(const sign of [-1,1]) {
      outer:for(let x=.35;x<.9;x+=.02) for(let y=-.85;y<.85;y+=.02) {
        const {o}=pick({x:sign*x,y});
        if(o?.field!=='blade' || o.fallen || sign*o.pose.sn<.4) continue;
        if(pick(o.pose.world(mg.x,mg.y)).o===o) {leaves.add(o);break outer;}
      }
    }
    const hit=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    const results=[];
    for(const o of leaves) {
      const p={...o.pose.world(mg.x,mg.y),site};
      c.place(p,c.middle,Math.log10(c.base/.005));
      c.place(c.centre,c.middle,Math.log10(c.base/.00035));
      const {measure}=hit(),{axis,start,end}=measure;
      const base=o.pose.world(.016,.061),tip=o.pose.world(.01976,.0004);
      const delta=Math.hypot(base.x+(end-start)*axis.x-tip.x,base.y+(end-start)*axis.y-tip.y);
      c.place(c.centre,c.middle,Math.log10(c.base/16e-9));
      const cell=hit().organelle;
      draw.drawTo(g,c.viewport,1);
      c.place(c.centre,c.middle,c.scene.maxZoom);
      draw.drawTo(g,c.viewport,1);
      const [r,,b]=g.getImageData(c.middle.x,c.middle.y+26,1,1).data;
      results.push({delta,cell,topic:hit().topic,gold:r-b});
    }
    return results;
  });
  assert.equal(results.length,3);
  for(const sample of results) {
    assert.ok(sample.delta<1e-12);
    assert.equal(sample.cell,'Chloroplast');
    assert.equal(sample.topic,'pigmentMg');
    assert.ok(sample.gold>50,JSON.stringify(sample));
  }
  await page.evaluate(()=>location.hash='leaf/locate-litter');
  await page.waitForFunction(()=>document.querySelector('#stage span').textContent==='Leaf litter');
  assert.equal(await page.getAttribute('#point','title'),'Acorn');
  const topics=await page.evaluate(()=>{
    const s=liveAtlas.scene,site=s.globe.tree;
    const p=s.globe.relative(s.globe.models.tree.target('litter'),site);
    const {o}=s.globe.models.tree.pick(p);
    const cup=o.pose.world(0,-6);
    return [p,{x:p.x+cup.x,y:cup.y,site},{...p,x:p.x-.071,y:-.033},{...p,x:p.x+.048,y:.053}]
      .map(q=>s.inspect(q,s.stage(.0004,q)).topic);
  });
  assert.deepEqual(topics,['acorn','cup','moss','pebble']);
  assert.deepEqual(errors,[]);
});

test('one landscape contains fields, forest and town with fixed positions through zoom',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-farm');
  await page.waitForSelector('#stage span:text-is("Farmland")');
  for(const name of ['Forest','City']) await page.waitForSelector('#labels.visible text:text-is("'+name+'")');
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene),globe=scene.globe;
    const canvas=document.createElement('canvas');
    canvas.width=390;canvas.height=420;c.resize(canvas.width,canvas.height);
    const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const v=atlasIndex.find(e=>e.topic==='farm').view(scene,c);
    const zoom=(target,px)=>c.place(target,c.middle,Math.log10(c.base/px));
    zoom(v.target,v.pixel);
    draw.drawTo(g,c.viewport,1);
    const rgba=g.getImageData(0,0,c.w,c.h).data;
    const examples={},counts={};
    for(let i=10;i<c.w;i+=12) for(let j=10;j<c.h;j+=12) {
      const p=c.world({x:i+.5,y:j+.5});
      const topic=scene.inspect(p,scene.stage(c.pixel,p)).topic;
      counts[topic]=(counts[topic]??0)+1;
      examples[topic]??={p,i,j};
    }
    const checks=[];
    for(const [topic,{p,i,j}] of Object.entries(examples)) {
      // The centre of an odd-sized crop must have the same colour as
      // the original sample, independently of camera position.
      canvas.width=canvas.height=101;c.resize(101,101);
      zoom(p,v.pixel);
      draw.drawTo(g,c.viewport,1);
      const colour=g.getImageData(50,50,1,1).data;
      const change=colour.some((x,n)=>Math.abs(x-rgba[4*(j*390+i)+n])>1);
      zoom(p,1);
      const close=scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).topic;
      checks.push({topic,close,change});
    }
    canvas.width=canvas.height=390;c.resize(390,390);
    const atoms=[];
    for(const key of ['farm','snow']) {
      const {target,pixel}=atlasIndex.find(e=>e.topic===key).view(scene,c);
      zoom(target,pixel);
      for(const px of [.3,.01,.001,.00001,1e-10,c.base*10**-scene.maxZoom]) {
        zoom(c.centre,px);
        draw.drawTo(g,c.viewport,1);
      }
      atoms.push(scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).topic);
      zoom(c.centre,pixel);
      if(Math.hypot(target.x-c.centre.x,target.y-c.centre.y)>1e-6) atoms.push('drift');
    }
    // A held gesture keeps using the original world anchor. Crossing
    // the local origin must not spawn another plant on every frame.
    for(const key of ['woodland','farm']) {
      const {target}=atlasIndex.find(e=>e.topic===key).view(scene,c);
      const pointer={x:142,y:224};
      let site;
      for(const px of [.04,.031,.018,.006,.0031,.0029,.0006,.009,.031,.04]) {
        c.place(target,pointer,Math.log10(c.base/px));
        const q=c.screen(target);
        if(Math.hypot(q.x-pointer.x,q.y-pointer.y)>1e-5) throw Error('anchor drift');
        if(px<.032) {
          site??=c.centre.site;
          if(!site?.habitat || c.centre.site!==site) throw Error('plant moved');
        }
      }
    }
    return {checks,counts,atoms};
  });
  for(const type of ['farm','city','woodland']) assert.ok(results.counts[type]>5,JSON.stringify(results));
  assert.ok(results.checks.every(r=>r.topic===r.close && !r.change),JSON.stringify(results));
  assert.deepEqual(results.atoms,['pigmentMg','waterO']);
  assert.deepEqual(errors,[]);
});

test('table grain resolves into the picked wood cells on either side of the old cutoff',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden',timeout:6000});
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);c.resize(390,720);
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    const site=scene.globe.models.block.frame(.00016);
    const target={x:-1.0674051667653166,y:.24324122566088016,site};
    const results=[];
    for(const dpr of [1,2]) for(const scale of [1.1,.51,.49,.3]) {
      canvas.width=c.w*dpr;canvas.height=c.h*dpr;
      c.place(target,c.middle,Math.log10(c.base/(scale*1e-6)));
      draw.drawTo(g,c.viewport,dpr);
      const data=g.getImageData(0,0,canvas.width,canvas.height).data;
      const tones={woodWall:[],tracheid:[]};
      for(let x=10;x<c.w;x+=11) for(let y=8;y<c.h;y+=13) {
        const p=c.world({x:x+.5/dpr,y:y+.5/dpr});
        const hit=scene.inspect(p,scene.stage(c.pixel,p));
        tones[hit.topic]?.push(data[4*dpr*(y*canvas.width+x)+1]);
      }
      if(!tones.woodWall.length || !tones.tracheid.length)
        throw Error('Missing wood cells at '+[dpr,scale,tones.woodWall.length,tones.tracheid.length]);
      const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
      results.push({dpr,scale,contrast:mean(tones.tracheid)-mean(tones.woodWall)});
    }
    return results;
  });
  for(const sample of results) assert.ok(sample.contrast>35,JSON.stringify(sample));
});

test('procedural cone retains its scales through zoom and opens into wood tissue',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-cone');
  await page.waitForSelector('#stage span:text-is("Pine cone")');
  const topics=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=canvas.height=215;c.resize(215,215);
    const {target}=atlasIndex.find(e=>e.topic==='cone').view(scene,c);
    function frame(px) {
      c.place(target,c.middle,Math.log10(c.base/px));
      draw.drawTo(g,c.viewport,1);
      const topic=scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).topic;
      return {topic,rgba:g.getImageData(0,0,215,215).data};
    }
    for(const boundary of [33e-6,26e-6,12e-6,6e-6,3.5e-6]) {
      const a=frame(boundary*1.0001),b=frame(boundary*.9999);
      let delta=0;
      for(let i=0;i<a.rgba.length;i++) delta+=Math.abs(a.rgba[i]-b.rgba[i]);
      if(delta/a.rgba.length>3) throw Error('discontinuity at '+boundary);
    }
    // A smooth crossfade can still reveal the wrong material.
    const detail=scene.floor.detail,paint=detail.paint;
    for(const px of [19e-6,10e-6,6e-6]) {
      const normal=frame(px).rgba;
      detail.paint=(key,...args)=>{if(key!=='soil') paint(key,...args);};
      const hidden=frame(px).rgba;
      detail.paint=paint;
      for(let y=70;y<145;y++) for(let x=70*4;x<145*4;x++) {
        const i=y*215*4+x;
        if(Math.abs(normal[i]-hidden[i])>1) throw Error('soil visible through wood at '+px);
      }
    }
    return [.00027,45e-6,4e-6,45e-6,.00027].map(px=>frame(px).topic);
  });
  assert.deepEqual(topics.slice(0,2),['cone','coneScale']);
  assert.ok(['woodFibre','sclereid'].includes(topics[2]),JSON.stringify(topics));
  assert.deepEqual(topics.slice(3),['coneScale','cone']);
  assert.deepEqual(errors,[]);
});

test('neighbouring plants survive pans, an overview detour and zooms into leaf tissue',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-farm');
  await page.waitForSelector('#stage span:text-is("Farmland")');
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene),g=scene.globe;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=canvas.height=215;c.resize(215,215);
    function at(p,px) {
      c.place(p,c.middle,Math.log10(c.base/px));
      draw.drawTo(ctx,c.viewport,1);
      return scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    }
    const results=[];
    for(const key of ['farm','woodland']) {
      const {target}=atlasIndex.find(e=>e.topic===key).view(scene,c);
      const overview=at(target,.009);
      const {site}=c.centre;
      if(key==='farm') {
        const {axis,start,end}=overview.measure;
        if(Math.abs(end-start-.4)>1e-8 || Math.abs(axis.x*site.rows.cs+axis.y*site.rows.sn)>1e-8)
          throw Error('row measurement');
      }
      // A tiny zoom either side of the cached crown must not change
      // lighting or expose the branches under overlapping blades.
      const boundary=key==='farm'?.00125:.002;
      at(target,boundary*1.00001);
      const far=ctx.getImageData(0,0,215,215).data;
      at(target,boundary*.99999);
      const near=ctx.getImageData(0,0,215,215).data;
      let jump=0;
      for(let i=0;i<far.length;i++) jump+=Math.abs(far[i]-near[i]);
      if(jump/far.length>1) throw Error('abrupt transition in '+key);
      // Find a blade far outside the original plant, then zoom into
      // its own chlorophyll. An offset detached from the plant fails here.
      const model=g.models[g.kind(c.centre)],mg=scene.views.magnesium().target;
      let point;
      for(let x=3.4;x<5.6 && !point;x+=.02) for(let y=-1;y<1;y+=.02) {
        const {o,p}=model.pick({x,y,site});
        if(o?.field!=='blade' || o.fallen) continue;
        const q=o.pose.world(mg.x,mg.y);
        const probe={x:x+(q.x-p.x),y:y+(q.y-p.y),site};
        if(model.pick(probe).o===o) {point=probe;break;}
      }
      if(!point) throw Error('no neighbouring leaf in '+key);
      const hit=at(point,.00018);
      const before=ctx.getImageData(0,0,215,215).data;
      if(key==='farm') {
        const cell=at(point,.85e-6),trail=sceneTrail(scene,scene.context(c,cell),cell);
        if(!trail.includes('Farmland') || trail.includes('Forest floor')) throw Error('lost crop origin '+trail);
      }
      const atom=at(point,c.base*10**-scene.maxZoom);
      const world=g.absolute(point);
      at(target,.06);
      at(world,.00018);
      const after=ctx.getImageData(0,0,215,215).data;
      let delta=0;
      for(let i=0;i<before.length;i++) delta+=Math.abs(before[i]-after[i]);
      if(delta/before.length>1) throw Error('changed plant in '+key);
      results.push([key,hit.topic,atom.topic]);
    }
    return results;
  });
  assert.deepEqual(results,[['farm','blade','pigmentMg'],['woodland','blade','pigmentMg']]);
  assert.deepEqual(errors,[]);
});

test('ocean and city preserve the chosen surface through the molecular view',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:432,height:768},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-bubble');
  await page.waitForSelector('#stage span:text-is("Air bubble")',{timeout:5000});
  const result=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=580;canvas.height=420;c.resize(580,420);
    const target=topic=>atlasIndex.find(e=>e.topic===topic).view(scene,c).target;
    const at=p=>scene.inspect(p,scene.stage(c.pixel,p));
    function zoom(p,px) {
      c.place(p,c.middle,Math.log10(c.base/px));
      draw.drawTo(g,c.viewport,1);
      return at(c.centre).topic;
    }
    zoom(target('bubble'),12e-6);
    const left=at(c.world({x:240,y:210})),right=at(c.world({x:340,y:210}));
    const diameter=left.measure.end-left.measure.start;
    const edge=zoom(c.centre,1e-7);
    const particle=at(c.world({x:450,y:390}));
    const moleculePixel=c.base*10**-scene.maxZoom;
    const oxygen=zoom(c.centre,moleculePixel);
    const gas=at(c.world({x:20,y:10}));
    const city=[zoom(target('city'),.008)];
    for(const px of [.00012,5e-6,moleculePixel]) city.push(zoom(c.centre,px));
    // A repeat boundary used to leave a strip of unresolved material.
    const row=g.getImageData(0,210,580,1).data;
    const margins=[0,480].map(x=>new Set(Array.from({length:100},(_,i)=>row[(x+i)*4])).size);
    return {sides:[left.topic,right.topic],diameter,edge,particle:particle.topic,oxygen,gas:gas.gasTopic,city,margins};
  });
  assert.deepEqual(result.sides,['bubble','sea']);
  assert.ok(Math.abs(result.diameter-.002)<1e-12);
  assert.equal(result.edge,'airWater');
  assert.equal(result.particle,'quartz');
  assert.equal(result.oxygen,'waterO');
  assert.equal(result.gas,'bubble');
  assert.deepEqual(result.city,['paving','concrete','quartz','atomSi']);
  assert.ok(result.margins.every(count=>count>4),JSON.stringify(result));
  assert.deepEqual(errors,[]);
});

test('chromatin returns to the same wide view after individual cores resolve',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/nucleus');
  await page.waitForFunction(()=>liveAtlas.scene);
  const result=await page.evaluate(()=>{
    const draw=chromatinRenderer(liveAtlas.scene.chromatin);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=192;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    function frame(res) {
      c.resetTransform();c.clearRect(0,0,192,192);
      c.setTransform(res,0,0,res,96,96);
      draw(c,0,0,140/res,res,1);
      return c.getImageData(0,0,192,192).data;
    }
    const before=frame(275);
    frame(850);frame(2300);
    const after=frame(275);
    return {visible:before.some(v=>v>0),stable:before.every((v,i)=>v===after[i])};
  });
  assert.deepEqual(result,{visible:true,stable:true});
});

test('atomic frames keep an off-centre anchor, resolve labels and return to the same material',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-atom');
  await page.waitForSelector('#stage span:text-is("Magnesium-24 ion")');
  const issues=await page.evaluate(()=>{
    const {scene}=liveAtlas,issues=[];
    for(const [topic,symbol] of Object.entries({pigmentMg:'Mg',celluloseC:'C',celluloseO:'O',waterH:'H',
      waterO:'O',atomFe:'Fe',atomSi:'Si',atomS:'S',atomP:'P',atomN:'N',gasAr:'Ar',chloride:'Cl',potassium:'K'})) {
      const c=new Camera(scene); c.resize(390,844);
      const target=atlasIndex.find(e=>e.topic===topic).view(scene,c).target;
      const pointer={x:170,y:471};
      c.place(target,pointer,scene.maxZoom);
      const sample=()=>scene.inspect(c.world(pointer),scene.stage(c.pixel,c.centre)).topic;
      const before=sample();
      c.place(c.world(pointer),pointer,scene.maxZoom+.2);
      const fixed=c.world(pointer);
      const nucleus=fixed.site?.atom && nearestAtom(fixed);
      if(nucleus?.atom.symbol!==symbol) {issues.push([topic,before,nucleus?.atom.symbol]);continue;}
      if(Math.hypot(nucleus.x-fixed.x,nucleus.y-fixed.y)>.001e-12) issues.push([topic,'bookmark']);
      c.place(fixed,pointer,c.maxZoom);
      const q=c.screen(fixed);
      if(Math.hypot(q.x-pointer.x,q.y-pointer.y)>.01) issues.push([topic,'drift']);
      if(!['proton','neutron'].includes(sample())) issues.push([topic,'core']);
      c.resize(844,390);
      c.place(fixed,pointer,scene.maxZoom);
      if(c.centre.site?.atom || sample()!==before) issues.push([topic,'return']);
    }
    return issues;
  });
  assert.deepEqual(issues,[]);
  await page.waitForSelector('#labels.visible text:text-is("Electron")');
  await page.evaluate(()=>location.hash='leaf/locate-atomicNucleus');
  await page.waitForSelector('#labels.visible text:text-is("Neutron")');
  await page.tap('#stage');
  assert.match(await page.textContent('#simplification'),/femtometre/);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>location.hash='leaf/locate-electron');
  await page.waitForSelector('#centre-nucleus');
  // Following an electron beyond the last visible ring must not
  // switch to a nucleus that is no longer in the viewport.
  for(let i=0;i<14;i++) await page.keyboard.press('+');
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  assert.equal(await page.textContent('#stage span'),'Magnesium-24 ion');
  assert.equal(await page.getAttribute('#point','title'),'Electron');
  for(let i=0;i<14;i++) await page.keyboard.press('-');
  await page.tap('#centre-nucleus');
  await page.waitForSelector('#centre-nucleus',{state:'hidden'});
  const shell=await readZoom(page);
  for(let i=0;i<8;i++) {
    await page.keyboard.press('+');
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    assert.equal(await page.textContent('#stage span'),'Magnesium-24 ion');
  }
  assert.ok(Math.abs(await readZoom(page)-shell-8*Math.log10(2))<.001);
  assert.doesNotMatch(await page.innerText('body'),/marker enlarged|Shell model|Nuclear diameter/);
  for(let i=0;i<6;i++) await page.keyboard.press('+');
  await page.waitForSelector('#stage span:text-is("Atomic nucleus")');
  assert.deepEqual(errors,[]);
});

test('a trailing finger preserves pinch momentum, a pause or fresh touch brakes it',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const touch=await page.context().newCDPSession(page);
  // Chrome's touchEnd lifts both fingers together. Start with real touches
  // for pointer capture, then replay the individual lifts at known times.
  await page.evaluate(()=>{
    window.ids=[];
    view.addEventListener('pointerdown',e=>ids.push(e.pointerId));
  });
  async function pinch(inward,pause,reverse=false,linger=false) {
    const start=Date.now()-500,r=inward?120:60;
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',timestamp:start/1000,
      touchPoints:[{x:195-r,y:360,id:1},{x:195+r,y:360,id:2}]});
    await page.evaluate(({r,pause,reverse,linger})=>{
      const [a,b]=ids.slice(-2);
      const now=performance.now()-500;
      function emit(type,pointerId,x,ms) {
        const e=new PointerEvent(type,{pointerType:'touch',pointerId,clientX:x,clientY:360});
        Object.defineProperty(e,'timeStamp',{value:now+ms});
        view.dispatchEvent(e);
      }
      const moves=reverse ? [[60,150],[80,140],[100,130],[120,120]] : [[60,90],[120,180-r]];
      for(const [ms,d] of moves) {
        emit('pointermove',a,195-d,ms);
        emit('pointermove',b,195+d,ms);
      }
      emit('pointerup',a,195-(180-r),120+pause);
      emit('pointermove',b,195+(180-r)+(r===60?18:-18),155+pause);
      if(!linger) emit('pointerup',b,195+(180-r),220+pause);
    },{r,pause,reverse,linger});
    if(linger) {
      // The second finger is still down well past the old 180 ms cutoff.
      await page.waitForTimeout(330);
      assert.ok(await readZoom(page)>1);
    }
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await pinch(false,190);
  await page.waitForTimeout(380);
  assert.ok(Math.abs(await readZoom(page)-Math.log10(2))<.001);
  await pinch(false,20,false,true);
  await page.waitForTimeout(40);
  await page.touchscreen.tap(195,360);
  await page.waitForTimeout(100);
  const stopped=await readZoom(page);
  assert.ok(stopped>1 && stopped<1.7,stopped);
  await page.waitForTimeout(350);
  assert.equal(await readZoom(page),stopped);
  await pinch(true,20);
  await page.waitForTimeout(500);
  assert.ok(await readZoom(page)<stopped-.9);
  await page.touchscreen.tap(195,360);
  // A reversal just before lifting must coast in the final direction.
  await page.waitForTimeout(100);
  const turned=await readZoom(page);
  await pinch(false,20,true);
  await page.waitForTimeout(500);
  assert.ok(await readZoom(page)<turned);
  await page.touchscreen.tap(195,360);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForTimeout(100);
  const base=await readZoom(page);
  // A twofold pinch still coasts when system animations are reduced.
  await pinch(false,20);
  await page.waitForTimeout(350);
  assert.ok(await readZoom(page)>base+.6);
  assert.deepEqual(errors,[]);
});

test('shells share molecular centres and neighbours survive a pan and a nuclear zoom',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  await page.goto(atlasURL+'#leaf/locate-waterO/shells');
  await page.waitForSelector('#stage span:text-is("Oxygen-16 atom")');
  await page.evaluate(()=>location.hash='leaf/locate-atomSi/shells');
  await page.waitForSelector('#stage span:text-is("Silicon-28 atom")');
  const issues=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,errors=[];
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    canvas.width=390;canvas.height=600;
    for(const topic of ['waterO','atomSi','pigmentMg','desert','woodland']) {
      const c=new Camera(scene);
      c.resize(canvas.width,canvas.height);
      const {target,pixel}=atlasIndex.find(e=>e.topic===topic).view(scene,c);
      c.place(target,c.middle,Math.log10(c.base/pixel));
      c.place(c.centre,c.middle,scene.maxZoom);
      const centre=c.centre;
      // Enter at an arbitrary point 21 pm away from the original centre.
      const offset={...centre,x:centre.x+21e-12};
      const z=Math.log10(c.base*c.w/420e-12);
      c.place(offset,c.middle,z);
      const site=c.centre.site;
      if(!site?.atom) {errors.push([topic,'missing field']);continue;}
      if(Math.hypot(site.focus.x+21e-12,site.focus.y)>.01e-12) errors.push([topic,'anchor became a nucleus']);
      const visible=site.points.filter(p=>Math.abs(p.x)<200e-12 && Math.abs(p.y)<300e-12);
      if(visible.length<3) errors.push([topic,'neighbours',visible.length]);
      draw.drawTo(g,c.viewport,1);
      const hits=[];
      for(const p of visible) {
        const point={x:p.x,y:p.y,site};
        const {x,y}=c.screen(point);
        const [red,green,blue]=g.getImageData(Math.round(x),Math.round(y),1,1).data;
        if(red<185 || blue>green) errors.push([topic,'marker',red,green,blue]);
        if(scene.inspect(point,scene.stage(c.pixel,point)).topic!=='atomicNucleus') errors.push([topic,'picking']);
        const q=scene.globe.relative(point,centre.site);
        const hit=scene.inspect(q,scene.stage(1e-12,q));
        if(atomSymbol(hit)!==p.atom.symbol || !hit.offsetAtom || Math.hypot(hit.offsetAtom.x,hit.offsetAtom.y)>.01e-12)
          errors.push([topic,'misaligned',p.atom.symbol,hit.topic]);
        hits.push(p);
      }
      if(topic==='waterO') {
        const hydrogens=hits.filter(p=>p.atom.symbol==='H' &&
          Math.abs(Math.hypot(p.x-site.focus.x,p.y-site.focus.y)-.09578e-9)<1e-15);
        if(hydrogens.length!==2) {errors.push(['water geometry',hydrogens.length]);continue;}
        const h={...hydrogens[0],site};
        c.place(h,c.middle,z);
        if(site.atom.symbol!=='H') errors.push('did not change focus');
        c.place(h,c.middle,c.maxZoom);
        if(scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).topic!=='proton') errors.push('lost proton');
        c.place(h,c.middle,scene.maxZoom);
        if(scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).topic!=='waterH') errors.push('lost hydrogen');
      }
    }
    return errors;
  });
  assert.deepEqual(issues,[]);
});

test('a broad pinch with a gentle release coasts across molecular and shell views',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const touch=await page.context().newCDPSession(page);
  await page.goto(atlasURL+'#leaf/magnesium');
  await page.waitForSelector('#stage span:text-is("Chlorophyll a")');
  const start=await readZoom(page);
  // Same total change as a fast flick, with almost no speed in the
  // final frames. Keep the midpoint on magnesium throughout.
  const time=Date.now()-350;
  for(let i=0;i<=12;i++) {
    const r=50+70*(1-(1-i/12)**2);
    await touch.send('Input.dispatchTouchEvent',{
      type:i?'touchMove':'touchStart',timestamp:(time+25*i)/1000,
      touchPoints:[{x:195-r,y:390,id:1},{x:195+r,y:390,id:2}]
    });
  }
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',timestamp:(time+328)/1000,touchPoints:[]});
  await page.waitForSelector('#stage span:text-is("Magnesium-24 ion")');
  await page.waitForTimeout(1550);
  const total=10**(await readZoom(page)-start);
  assert.ok(total>7 && total<16,total);
  assert.equal(await page.textContent('#stage span'),'Magnesium-24 ion');
  assert.deepEqual(errors,[]);
});

test('one-handed zoom always coasts both ways, even with a legacy off preference',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const url=new URL(atlasURL);
  url.hash='leaf/surface';
  await page.addInitScript(()=>localStorage.setItem('atlas.glide','off'));
  url.searchParams.set('traceZoom','1');
  await page.goto(url.href);
  await page.waitForSelector('#loading',{state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('#ruler div').style.width);
  const report=()=>page.innerText('#glide-report');
  assert.equal(await page.locator('#glide-mode').count(),0);
  const touch=await page.context().newCDPSession(page);
  async function slide(direction,pause) {
    // Hold the second tap, then flick. A pause *after* motion brakes it.
    const start=Date.now()-1150;
    for(const [type,ms,dy] of [['touchStart',0,0],['touchEnd',60,0],['touchStart',180,0],
      ['touchMove',820,60],['touchMove',910,115],['touchEnd',910+pause,115]]) {
      await touch.send('Input.dispatchTouchEvent',{type,timestamp:(start+ms)/1000,
        touchPoints:type==='touchEnd'?[]:[{x:195,y:390+direction*dy,id:1}]});
    }
    await page.waitForTimeout(pause>170?350:1650);
  }
  const base=await readZoom(page);
  await slide(1,210);
  assert.match(await report(),/Held for/);
  assert.ok(Math.abs(await readZoom(page)-base-.5)<.001);
  await slide(1,20);
  const near=await readZoom(page);
  assert.match(await report(),/After release .*× · [1-9]\d* frames/);
  assert.ok(near>base+1.85,near);
  await slide(-1,20);
  assert.match(await report(),/After release 0\./);
  assert.ok(await readZoom(page)<near-1.1);
});

test('terrain sharpens during a continuous zoom and releases the canvas on a scene change',
  {skip:!chromium && 'requires playwright-core',timeout:18000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:720},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const result=await page.evaluate(async()=>{
    const {draw,scene}=liveAtlas;
    const c=new Camera(scene); c.resize(innerWidth,innerHeight);
    const {target,pixel}=atlasIndex.find(e=>e.topic==='farm').view(scene,c);
    const ctx=view.getContext('2d'),original=ctx.drawImage,passes=[];
    let frames=0;
    ctx.drawImage=function(src,...args) {
      passes.push({frames,pixels:src.width*src.height});
      return original.call(ctx,src,...args);
    };
    const t0=performance.now();
    const frame=()=>new Promise(requestAnimationFrame);
    // Keep changing zoom every frame. A timer that starts only when
    // motion stops cannot produce either of the detail passes here.
    while(performance.now()-t0<6000) {
      await frame();
      const elapsed=performance.now()-t0;
      c.place(target,c.middle,Math.log10(c.base/pixel)+.06*(1-Math.exp(-elapsed/1000)));
      frames++;
      draw(c.viewport,devicePixelRatio,true);
      if(passes.at(-1).pixels>1000000) break;
    }
    const progress=passes.slice();
    c.place(scene.home??c.home,c.middle,0);
    draw(c.viewport,devicePixelRatio,false);
    const before=passes.length;
    await new Promise(resolve=>setTimeout(resolve,240));
    ctx.drawImage=original;
    return {frames,late:passes.length-before,sizes:[...new Set(progress.map(p=>p.pixels))]};
  });
  assert.ok(result.frames>2);
  assert.ok(result.sizes.some(n=>n>350000 && n<600000),JSON.stringify(result));
  assert.ok(result.sizes.some(n=>n>1000000),JSON.stringify(result));
  assert.equal(result.late,0);
  assert.deepEqual(errors,[]);
});

test('atlas tree covers the search index once and follows shared branches',
  {skip:!chromium && 'requires playwright-core',timeout:22000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:350,height:760},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#map');
  await page.waitForSelector('#map-title');
  await page.tap('.expand');
  const issues=await page.evaluate(()=>{
    const topics=new Set(atlasIndex.map(e=>e.topic)),errors=[];
    const root=document.querySelector('#atlas-map');
    const links=root.querySelectorAll('a[data-topic]');
    for(const a of links) {
      const key=a.dataset.topic;
      if(!topics.delete(key) || !a.offsetWidth || a.hash!=='#leaf/locate-'+key) errors.push(key);
    }
    for(const ref of root.querySelectorAll('.shared')) {
      if(!root.querySelector('[data-topic="'+ref.dataset.target+'"]')) errors.push(ref.textContent);
    }
    // Distinguish the specimen at a branch from a shared example elsewhere.
    for(const [parent,child] of [['sclereid','lumenWood'],['dna','pair'],['dna','atomP'],['histone','atomS']]) {
      const row=root.querySelector('[data-topic="'+parent+'"]').closest('li');
      if(!row.querySelector(':scope > ul > li > div > [data-topic="'+child+'"]')) errors.push([parent,child]);
    }
    for(const [topic,article] of fieldGuide) {
      if(!root.querySelector('[data-topic="'+topic+'"]')) errors.push(topic);
      for(const [label,url] of article.sources) {
        if(!label || !url.startsWith('https://')) errors.push([topic,url]);
      }
    }
    if(root.scrollWidth>root.clientWidth) errors.push('horizontal overflow');
    return [...errors,...topics];
  });
  assert.deepEqual(issues,[]);
  await page.tap('.expand');
  await page.tap('button[aria-label="Branches of Solar System"]');
  await page.tap('button[aria-label="Branches of Inner planets"]');
  await page.tap('button[aria-label="Branches of Earth and Moon"]');
  await page.tap('button[aria-label="Branches of Earth"]');
  await page.tap('button[aria-label="Branches of Snowfield"]');
  await page.tap('[data-target=iceCrystal]:visible');
  await page.tap('[data-target=water]:visible');
  await page.tap('[data-topic=water]');
  await page.waitForSelector('#atlas-map',{state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('#material').textContent.includes('Water'));
  // The article is synchronous, the ruler updates on the next paint.
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  const zoom=await readZoom(page);
  await page.tap('#search');
  await page.tap('#lookup .open-map');
  await page.waitForSelector('#map-title');
  await page.tap('dialog .close');
  await page.waitForFunction(()=>location.hash==='#leaf/locate-water');
  assert.equal(await readZoom(page),zoom);
  await page.tap('#help');
  await page.tap('#guide .open-map');
  await page.waitForSelector('#map-title');
  await page.setViewportSize({width:1200,height:850});
  await page.tap('.expand');
  await page.tap('[data-topic=precursor]');
  await page.waitForFunction(()=>document.querySelector('#material').textContent.includes('Ribosome precursor'));
  assert.deepEqual(errors,[]);
});

test('nuclear pores span the envelope and keep distinct gaps around the full perimeter',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/locate-nuclearPore');
  await page.waitForSelector('#loading',{state:'hidden'});
  const {topics,gaps}=await page.evaluate(()=>{
    const scene=liveAtlas.scene;
    const {patch,world}=scene.neighbourhood(scene.centre);
    const o=patch.nuclei.find(n=>n.side && Math.hypot(n.x,n.y)<11);
    const {pores}=scene.nuclearRim(o);
    const topics=new Set(),gaps=[];
    for(const [i,p] of pores.entries()) {
      const q=pores[(i+1)%pores.length];
      gaps.push(Math.hypot(p.x-q.x,p.y-q.y));
      for(const d of [-.035,0,.035]) {
        const point=o.world(p.x+d*Math.cos(p.angle),p.y+d*Math.sin(p.angle));
        topics.add(scene.inspect(world(point.x,point.y),3).topic);
      }
    }
    return {topics:[...topics],gaps};
  });
  assert.deepEqual(topics,['nuclearPore']);
  assert.ok(Math.min(...gaps)>.15);
  assert.ok(Math.max(...gaps)-Math.min(...gaps)>.07);
});

test('guard cell vesicles show molecular detail beside the walls and in rotated cells',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:712},deviceScaleFactor:2,isMobile:true});
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    const pixel=5.75e-12,results=[];
    // The vesicle repeats in an 800 nm tile. These copies sit at different
    // distances from the pore and the outer edge of the guard cell.
    for(const dpr of [1,2]) {
      canvas.width=390*dpr;canvas.height=712*dpr;
      for(const [dx,dy] of [[-7822,-3543],[978,-5143],[1778,2057],[3378,-1943],[8978,-2743],[-191822,154057],[178,-5143]]) {
        const x=scene.centre.x+dx*1e-9,y=scene.centre.y+dy*1e-9;
        const hit=scene.inspect({x,y},3);
        const min={x:x-195*pixel,y:y-356*pixel},max={x:x+195*pixel,y:y+356*pixel};
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.save();
        draw.drawTo(ctx,{min,max,pixel},dpr);
        ctx.restore();
        const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        // A visible water layer alone also gives a nonuniform image.
        // Sample the orange and red atoms at their picked centres.
        for(const [atom,u,v] of [['atomP',0,.24],['atomO',-.16,.28]]) {
          const point={x:x+u*1e-9,y:y+v*1e-9};
          const picked=scene.inspect(point,5);
          const i=Math.round((point.x-min.x+(picked.offsetAtom?.x ?? 0))*dpr/pixel);
          const j=Math.round((point.y-min.y+(picked.offsetAtom?.y ?? 0))*dpr/pixel);
          const k=4*(i+j*canvas.width);
          const [r,g,b]=data.subarray(k,k+3);
          const visible=r>180 && r>b+85 && (atom==='atomP'?g-b>50:g-b<50);
          if(hit.topic!=='vesicle' || hit.layers[0]?.name!=='Guard cell' || picked.topic!==atom || !visible)
            results.push({dx,dy,dpr,atom,topic:picked.topic,r,g,b});
        }
      }
    }
    return results;
  });
  assert.deepEqual(results,[]);
});

test('Earth streams only the local satellite window and keeps shallow banks blue',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:720,height:540}});
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden',timeout:6000});
  const result=await page.evaluate(async()=>{
    const {scene}=liveAtlas,c=new Camera(scene);c.resize(720,540);
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:false});
    canvas.width=c.w;canvas.height=c.h;
    const render=atlasRenderer(canvas,scene,()=>{});
    const pending=new Set(),load=loadImage,paths=[];
    loadImage=(src,signal)=>{
      paths.push(src.slice(0,80));
      const job=load(src,signal);
      pending.add(job);
      job.then(()=>pending.delete(job),()=>pending.delete(job));
      return job;
    };
    const results=[];
    try {
      for(const pixel of [16000,2500,710]) {
        c.place(scene.globe.position(-78,24),c.middle,Math.log10(c.base/pixel));
        render.drawTo(g,c.viewport,1);
        await Promise.all([...pending]);
        render.drawTo(g,c.viewport,1);
        results.push({regions:paths.filter(p=>p.includes('/regions/')).length,
          detail:paths.filter(p=>p.includes('/detail/')).length,
          water:Array.from(g.getImageData(360,270,1,1).data)});
      }
    } finally {loadImage=load;render.cancel();}
    return results;
  });
  assert.equal(result[0].regions+result[0].detail,0);
  assert.equal(result[1].detail,0);
  if(!atlasURL.startsWith('file:')) {
    assert.ok(result[1].regions>0 && result[1].regions<=4);
    assert.ok(result[2].detail>0 && result[2].detail<=4);
  }
  const [r,g,b]=result[2].water;
  assert.ok(b>g+18 && g>r+15,JSON.stringify(result));
});

test('a cold satellite view reveals adjacent tiles together',
  {skip:!chromium || atlasURL.startsWith('file:'),timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden',timeout:6000});
  const result=await page.evaluate(async()=>{
    const {scene}=liveAtlas,render=planetRenderer(scene,()=>{});
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
    canvas.width=480;canvas.height=300;
    const load=loadImage,tiles=[];
    let overview=false;
    loadImage=src=>new Promise(resolve=>{
      if(src.includes('/world.webp')) overview=true;
      if(src.includes('/detail/')) tiles.push(async()=>resolve(await load(src)));
    });
    function frame() {
      // The 15°E tile boundary runs through southern Italy.
      render.satellite(g,scene.globe.position(15,41),610,610);
      return canvas.toDataURL();
    }
    try {
      const preview=frame();
      if(tiles.length!==2) return {count:tiles.length};
      await tiles[0]();
      const partial=frame();
      await tiles[1]();
      return {coherent:partial===preview,sharp:frame()!==preview,overview};
    } finally {loadImage=load;render.cancel();}
  });
  assert.deepEqual(result,{coherent:true,sharp:true,overview:false});
});

test('late imagery updates a settled terrain blend without another gesture',
  {skip:!chromium || atlasURL.startsWith('file:'),timeout:14000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden',timeout:6000});
  const result=await page.evaluate(async()=>{
    const {scene}=liveAtlas,c=new Camera(scene);c.resize(390,540);
    c.place(scene.globe.position(15,41),c.middle,Math.log10(c.base/200));
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{alpha:false});
    canvas.width=c.w;canvas.height=c.h;
    const load=loadImage,finish=[];
    const tile=document.createElement('canvas'),ctx=tile.getContext('2d');
    ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,tile.width,tile.height);
    loadImage=src=>src.includes('/detail/')?new Promise(r=>finish.push(()=>r(tile))):load(src);
    const render=atlasRenderer(canvas,scene,()=>render(c.viewport,1,false));
    let settled=false;
    const draw=g.drawImage;
    g.drawImage=function(src,...args){
      if(src.width*src.height>=c.w*c.h) settled=true;
      return draw.call(this,src,...args);
    };
    const read=()=>g.getImageData(195,270,1,1).data;
    try {
      render(c.viewport,1,false);
      const start=performance.now();
      while(!settled && performance.now()-start<5000) await new Promise(r=>setTimeout(r,25));
      const before=read();
      for(const complete of finish) complete();
      await new Promise(r=>requestAnimationFrame(r));
      const after=read();
      return {settled,count:finish.length,change:(after[0]-after[1])-(before[0]-before[1])};
    } finally {loadImage=load;render.cancel();}
  });
  assert.ok(result.settled && result.count===2 && result.change>60,JSON.stringify(result));
});

test('regional terrain refines across the satellite blend without changing the map colours',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:712},deviceScaleFactor:2,isMobile:true});
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const results=await page.evaluate(async()=>{
    const {scene}=liveAtlas,camera=new Camera(scene);
    camera.resize(innerWidth,innerHeight);
    const output=document.createElement('canvas'),reference=document.createElement('canvas');
    output.width=reference.width=innerWidth*2;
    output.height=reference.height=innerHeight*2;
    const render=liveAtlas.renderer(output,scene);
    const ctx=output.getContext('2d'),blit=ctx.drawImage;
    let samples;
    ctx.drawImage=function(src,...args){
      samples=src.width*src.height;
      return blit.call(this,src,...args);
    };
    // Compare broad colour, independent of fine sampling near edges.
    const thumb=document.createElement('canvas');
    thumb.width=24;thumb.height=42;
    const g=thumb.getContext('2d',{willReadFrequently:true});
    function colours(image) {
      g.drawImage(image,0,0,24,42);
      return g.getImageData(0,0,24,42).data;
    }
    const results=[];
    // Exercise the same three points in the blend as source resolution changes.
    const [near,far]=earthScale.satellite;
    for(const t of [0,.28,.52]) {
      const pixel=near*(far/near)**t;
      camera.place(scene.globe.position(3.35,36.86),camera.middle,Math.log10(camera.base/pixel));
      samples=0;
      render(camera.viewport,2,true);
      const start=performance.now();
      while(samples<1000000 && performance.now()-start<4500)
        await new Promise(resolve=>setTimeout(resolve,30));
      render.drawTo(reference.getContext('2d'),camera.viewport,2);
      const a=colours(output),b=colours(reference);
      const error=a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length;
      results.push({pixel,samples,error});
    }
    render.cancel();
    return results;
  });
  for(const r of results) {
    assert.ok(r.samples>=1000000,JSON.stringify(r));
    assert.ok(r.error<5,JSON.stringify(r));
  }
});

test('location links round-trip named and panned views through local and atomic frames',
  {skip:!chromium && 'requires playwright-core',timeout:22000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:712}});
  await page.goto(atlasURL+'#leaf');
  await page.waitForSelector('#loading',{state:'hidden'});
  const issues=await page.evaluate(()=>{
    const {scene}=liveAtlas,errors=[];
    const pick=c=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).topic;
    function check(c,name) {
      const link=atlasLocation.link(c),saved=atlasLocation.parse(link,scene);
      const restored=saved && atlasLocation.restore(scene,c.w,c.h,saved);
      if(!restored || Math.abs(c.pixel/restored.pixel-1)>1e-8 ||
         c.centre.x!==restored.centre.x || c.centre.y!==restored.centre.y ||
         pick(c)!==pick(restored) || JSON.stringify(c.centre.site?.rows)!==JSON.stringify(restored.centre.site?.rows))
        errors.push([name,link,restored&&atlasLocation.path(restored)]);
    }
    for(const entry of atlasIndex) {
      const c=new Camera(scene);c.resize(390,712);
      const {target,pixel}=entry.view(scene,c);
      c.place(target,c.middle,Math.log10(c.base/pixel));
      check(c,entry.topic);
      if(['garden','shoot','cropRows','sea','proton','quartz','tree','electron','waterline','atomO'].includes(entry.topic)) {
        c.place(c.centre,{x:136,y:429},c.z+.01);
        check(c,entry.topic+' pan');
      }
    }
    // A public bookmark from before the scene-specific address codecs.
    const old='#view/1/0.195,-0.4545829727384947,-0.5483500806061941/tree,64.0204753340795,0.030719306631623405';
    const saved=atlasLocation.parse(old,scene);
    const tree=saved && atlasLocation.restore(scene,390,712,saved);
    if(!tree || scene.context(tree,scene.inspect(tree.centre,scene.stage(tree.pixel,tree.centre))).topic!=='shoot')
      errors.push(old);
    for(const link of ['#view/1/1e-300,0,0','#view/2/1,1,1','#view/1/-1,0,0','#view/1/1,NaN,0',
        '#view/1/1,0,0/farm,1e999,0','#view/1/1,0,0/atom,0,0','#view/1/1,0,0/fake,1,2'])
      if(atlasLocation.parse(link,scene)) errors.push(link);
    return errors;
  });
  assert.deepEqual(issues,[]);
});

test('copy a location, open it in search and on another screen, or copy manually',
  {skip:!chromium && 'requires playwright-core',timeout:22000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:712},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // Keep the system clipboard untouched. Exercise both browser outcomes.
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    async writeText(link){if(window.deny) throw Error('denied'); window.copied=link;}
  }}));
  await page.goto(atlasURL+'#leaf/locate-proton');
  await page.waitForSelector('#stage span:text-is("Atomic nucleus")');
  await page.keyboard.press('ArrowRight');
  await page.tap('#copy-location');
  const link=await page.evaluate(()=>window.copied);
  assert.match(link,/^https?:\/\/[^#]+#view\/1\/.*\/atom,/);
  assert.ok(await page.isVisible('#link-status'));
  await page.goto(atlasURL+'#leaf/earth');
  await page.waitForSelector('#stage span:text-is("Earth")');
  await page.tap('#search');
  await page.fill('#query','#view/1/bad');
  assert.equal(await page.locator('#matches button').count(),0);
  await page.fill('#query',link);
  await page.press('#query','Enter');
  await page.waitForSelector('#stage span:text-is("Atomic nucleus")');
  assert.equal(new URL(page.url()).hash,new URL(link).hash);
  await page.evaluate(()=>window.deny=true);
  await page.tap('#copy-location');
  const manual=await page.inputValue('#location-link');
  assert.equal(manual,link);
  await page.setViewportSize({width:1180,height:780});
  await page.reload();
  await page.waitForSelector('#stage span:text-is("Atomic nucleus")');
  await page.tap('#copy-location');
  const saved=await page.evaluate(()=>atlasLocation.parse(window.copied,liveAtlas.scene));
  const original=await page.evaluate(link=>atlasLocation.parse(link,liveAtlas.scene),link);
  assert.ok(Math.abs(saved.span/original.span-1)<1e-8);
  assert.deepEqual(saved.frames,original.frames);
  const oldURL=page.url();
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(url=>location.href!==url,oldURL);
  await page.tap('#copy-location');
  assert.equal(new URL(await page.evaluate(()=>window.copied)).hash,new URL(page.url()).hash);
  assert.deepEqual(errors,[]);
});

test('city boundaries, enclosure and a zoom-dependent roof agree across visits',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:432,height:768},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4800);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-house');
  await page.waitForSelector('#stage span:text-is("House")');
  assert.equal(await page.locator('#roof').count(),0);
  await page.keyboard.press('+');
  await page.waitForSelector('#stage span:text-is("Living room")');
  await page.keyboard.press('-');
  await page.waitForSelector('#stage span:text-is("House")');
  const results=await page.evaluate(()=>{
    const {scene}=liveAtlas;
    const c=new Camera(scene);c.resize(432,768);
    const get=topic=>atlasIndex.find(e=>e.topic===topic).view(scene,c);
    const at=(target,pixel)=>{
      c.place(target,c.middle,Math.log10(c.base/pixel));
      const hit=scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
      const where=scene.context(c,hit);
      return [hit.topic,where.topic,sceneTrail(scene,where,hit)];
    };
    const city=scene.globe.position(-74,40.71);
    const street=at({...city,x:city.x+74},.019);
    // Both renderers must agree on the kerb, including the garden's local origin.
    at({...city,x:city.x+71},.012);
    const image=document.createElement('canvas');
    image.width=c.w;image.height=c.h;
    const g=image.getContext('2d',{willReadFrequently:true});
    liveAtlas.draw.drawTo(g,c.viewport,1);
    const sample=x=>Array.from(g.getImageData(c.middle.x+x/c.pixel,c.middle.y,1,1).data);
    const [grass,asphalt]=[sample(0),sample(2)];
    if(!(grass[1]>grass[0]+5 && Math.abs(asphalt[1]-asphalt[0])<12 && asphalt[3]===255))
      throw Error('Incorrect garden and road pixels '+JSON.stringify([grass,asphalt]));
    const garden=at({...city,x:city.x+71},.019);
    const fromGarden=at(c.world({x:c.middle.x+3/.019,y:c.middle.y}),.019);
    // A crossing has stripes at the kerb, never through the middle.
    // The full junction used to be filled a second time by the map.
    const junction=atlasLocation.parse('#view/1/17.04887081950538,14.41432322972844,12.860051842960175/block,389425.4513275577,240872.86441530043',scene);
    const savedCrossing=atlasLocation.restore(scene,c.w,c.h,junction);
    at(savedCrossing.centre,savedCrossing.pixel);
    liveAtlas.draw.drawTo(g,c.viewport,1);
    const middle=g.getImageData(c.w/2-36,c.h/2-37,72,74).data;
    for(let i=0;i<middle.length;i+=4)
      if(middle[i]>135 || middle[i]<70) throw Error('Junction has stray road markings');
    const roofViews=[24,17,12,17,24].map(span=>{
      const view=at(get('house').target,span/c.w);
      liveAtlas.draw.drawTo(g,c.viewport,1);
      const colour=sample(-2);
      const restored=atlasLocation.restore(scene,1280,720,atlasLocation.parse(atlasLocation.link(c),scene));
      if(Math.abs((restored.centre.site.opening??0)-(c.centre.site.opening??0))>1e-8)
        throw Error('Roof did not reopen at the same opacity');
      return {topic:view[1],colour,opacity:c.centre.site.opening??0};
    });
    const block=scene.globe.models.block;
    for(const [x,y,title,material] of [
      [-2.62,.18,'Rug','fabric'],[-4,-.23,'Sofa','fabric'],[-.84,.77,'Seat cushion','fabric'],
      [1.81,-1.47,'Floorboards','wood'],[3,1.81,'Door','wood'],[-4.95,-1.56,'Books'],
      [-1.2,-3.85,'Window'],[-5.46,0,'Wall']
    ]) {
      const p={site:block.frame(1),x,y};
      at(p,.2/c.w);
      if(scene.context(c,scene.inspect(c.centre,scene.stage(c.pixel,c.centre))).title!==title)
        throw Error('Wrong fixture at '+[x,y,title]);
      c.move(p,c.middle,Math.log10(c.base*c.w/.003));
      if(scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).topic!==(material??'room'))
        throw Error('Wrong material for '+title);
      if(!material && c.pixel*c.w<.14) throw Error('Missing stop for '+title);
      if(material==='fabric' && at(p,.00006/c.w)[0]!=='cotton') throw Error('Missing yarn for '+title);
    }
    const route=[-.8,2,3.8,6,12,6,3.8,2,-.8].map(x=>
      at({site:scene.globe.models.block.frame(12),x,y:x===-.8?0:1.55},.005)[0]);
    const pot=get('pot').target;
    const leaf=at(pot,c.base*10**-scene.maxZoom);
    const link=atlasLocation.parse(atlasLocation.link(c),scene);
    const restored=atlasLocation.restore(scene,1240,880,link);
    const reopened=scene.inspect(restored.centre,scene.stage(restored.pixel,restored.centre));
    // Choose lots from the actual regional sampler, well away from
    // the search landmark. Reopening must keep both room and address.
    const {globe}=scene,urban=globe.models.city;
    const plans=new Set(),lanes=new Set();
    for(let i=-8;i<=8;i++) for(let j=-5;j<=5;j++) {
      const q=urban.lot({x:city.x+i*urban.width,y:city.y+j*urban.height});
      if(!q.occupied) continue;
      plans.add(q.style);lanes.add(q.lane);
      const site=globe.models.block.frame(24,q);
      for(const [x,y] of [[-6,0],[1,5],[0,6.5],[11,2],[13,1],[18,1]]) {
        const map=urban.landmark({x:q.x+x,y:q.y+y},.21).topic;
        const key=globe.models.block.surface({x,y,site});
        if(map!==(key==='extension'?'roof':key)) throw Error('Parcel mismatch at '+[x,y,q.style]);
      }
    }
    if(plans.size<4 || lanes.size!==2) throw Error('Missing house or street variation');
    for(const [lon,lat] of [[139.7,35.6],[2.35,48.86],[-74,40.71]]) {
      const p=globe.position(lon,lat);
      let count=0;
      for(let i=1;i<=12 && count<2;i++) {
        const q=urban.lot({x:p.x+i*urban.width,y:p.y+urban.height});
        if(!q.occupied || globe.kind(q)!=='city') continue;
        if(q.plan.hall) {
          if(at(q,12/c.w)[0]!=='roof' || globe.models.block.minSpan(c.centre)<.5)
            throw Error('A warehouse opened into a home');
          continue;
        }
        count++;
        if(urban.landmark(q,.21).topic!=='roof' || at(q,24/c.w)[0]!=='roof' ||
           at(c.centre,12/c.w)[1]!=='room') throw Error('Roof disagrees with room');
        const result=atlasLocation.restore(scene,1280,720,atlasLocation.parse(atlasLocation.link(c),scene));
        if(result.centre.site.x!==q.x || result.centre.site.y!==q.y ||
           at(result.centre,c.base*10**-scene.maxZoom)[0]!=='pigmentMg')
          throw Error('Lost the house or its plant at '+lon);
      }
      if(count<2) throw Error('No houses at '+lon);
    }
    const stoma=at(scene.views.magnesium().target,30e-6/432);
    const saved=atlasLocation.parse('#view/1/2.160000000000001e-8,-0.24998099986971326,-0.24995099937458548/city,-5651587.548672442,858424.8644153004',scene);
    const water=atlasLocation.restore(scene,432,768,saved);
    const inclusion=at(water.centre,water.pixel);
    const roof=[432,920].map(w=>{c.resize(w,1600);return at(get('roof').target,.35/w)[1];});
    return {street,garden,fromGarden,roofViews,route,leaf,reopened:reopened.topic,opening:restored.centre.site.opening,stoma,inclusion,roof};
  });
  assert.equal(results.garden[1],'garden');
  assert.equal(results.street[1],'street');
  assert.deepEqual(results.street,results.fromGarden);
  const frames=results.roofViews;
  assert.equal(frames[0].topic,'house');
  assert.equal(frames[2].topic,'room');
  assert.ok(frames[1].opacity>.25 && frames[1].opacity<.75);
  assert.notDeepEqual(frames[0].colour,frames[2].colour);
  assert.deepEqual(frames[0],frames[4]);
  assert.deepEqual(frames[1],frames[3]);
  assert.deepEqual(results.route,['table','room','room','paving','street','paving','room','room','table']);
  assert.equal(results.leaf[0],'pigmentMg');
  assert.equal(results.reopened,'pigmentMg');
  assert.equal(results.opening,1);
  assert.equal(results.stoma[1],'stoma');
  assert.doesNotMatch(results.stoma[2],/Chloroplast/);
  assert.equal(results.inclusion[1],'water',JSON.stringify(results.inclusion));
  assert.deepEqual(results.roof,['table','table']);
  assert.deepEqual(errors,[]);
});

test('Earth and Moon share one scale and preserve the facing hemisphere across a flight',
  {skip:!chromium && 'requires playwright-core',timeout:24000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(5200);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    async writeText(link){window.copied=link;}
  }}));
  await page.goto(atlasURL+'#leaf/locate-earthMoon');
  await page.waitForSelector('#labels.visible text:text-is("Moon")');
  const results=await page.evaluate(()=>{
    const {scene}=liveAtlas,c=new Camera(scene);c.resize(390,780);
    const target=scene.globe.position(137,-32);
    c.place(target,c.middle,c.earthZoom);
    const facing=scene.space.view('moon',c).target.site.facing;
    if(Math.hypot(facing.x-target.x,facing.y-target.y)>1e-6) throw Error('Lunar search rotated Earth');
    c.place(c.world(c.middle),c.middle,c.earthZoom-1);
    const view=scene.space.view('earthMoon',c);
    c.place(view.target,c.middle,Math.log10(c.base/view.pixel));
    const a=scene.space.view('earth',c),b=scene.space.view('moon',c);
    const distance=Math.abs(c.screen(a.target).y-c.screen(b.target).y)*c.pixel;
    const pair=new Camera(scene);pair.resize(390,844);
    for(const [span,enlarged] of [[1.08e9,true],[300e6,false]]) {
      pair.place(b.target,pair.middle,Math.log10(pair.base*pair.w/span));
      const hit=scene.inspect(pair.centre,scene.stage(pair.pixel,pair.centre));
      if((scene.context(pair,hit).note==='Markers enlarged')!==enlarged)
        throw Error('Incorrect Moon marker warning at '+span);
    }
    const link=atlasLocation.parse(atlasLocation.link(c),scene);
    const other=atlasLocation.restore(scene,1280,720,link);
    const spanError=Math.abs(other.pixel*720-c.pixel*390);
    other.place(scene.space.view('earth',other).target,other.middle,other.earthZoom);
    return {distance,spanError,drift:Math.hypot(other.centre.x-target.x,other.centre.y-target.y)};
  });
  assert.ok(Math.abs(results.distance-384400000)<1e-5);
  assert.ok(results.spanError<1e-5 && results.drift<1e-6);
  await page.tap('[data-target=moon]');
  await page.waitForSelector('#stage span:text-is("Moon")');
  await page.waitForTimeout(600);
  await page.tap('#copy-location');
  const link=await page.evaluate(()=>window.copied);
  assert.match(link,/\/space,/);
  await page.tap('#space-nav [data-target=earth]');
  await page.waitForSelector('#space-nav',{state:'hidden'});
  await page.waitForSelector('#stage span:text-is("Earth")');
  await page.keyboard.press('-');
  await page.waitForSelector('#space-nav');
  await page.goto(atlasURL+'#'+link.split('#')[1]);
  await page.waitForSelector('#stage span:text-is("Moon")');
  await page.tap('#space-nav [data-target=earthMoon]');
  await page.waitForSelector('#labels.visible text:text-is("Earth")');
  await page.waitForSelector('#labels.visible text:text-is("Moon")');
  assert.deepEqual(errors,[]);
});

test('solar orbits, planet markers and the ring sample agree with the camera at every scale',
  {skip:!chromium && 'requires playwright-core',timeout:24000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-solar');
  await page.waitForSelector('#labels.visible text:text-is("Saturn")');
  assert.match(await page.textContent('#ruler span'),/ au$/);
  const issues=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas;
    const c=new Camera(scene);c.resize(390,780);
    const results=[];
    const canvas=document.createElement('canvas');
    canvas.width=c.w;canvas.height=c.h;
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    function render() {
      draw.drawTo(ctx,c.viewport,1);
      const {x,y}=c.middle;
      return Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3);
    }
    function visit(key) {
      const {target,pixel}=scene.space.view(key,c);
      c.place(target,c.middle,Math.log10(c.base/pixel));
      return target;
    }
    for(const body of solarBodies) {
      const p=visit(body.topic);
      render();
      // A single centre pixel can land in a shadow or on a star.
      const patch=ctx.getImageData(c.middle.x-10,c.middle.y-10,20,20).data;
      let lit=0;
      for(let i=0;i<patch.length;i+=4)
        if(Math.max(patch[i],patch[i+1],patch[i+2])>40) lit++;
      if(lit<300) results.push(['dark disc',body.topic,lit]);
      if(body.orbit) {
        const d=Math.hypot(p.x-body.host.x,p.y-body.host.y);
        const expected=body.au ? body.au*149597870700 : body.orbit;
        if(Math.abs(d-expected)>.01) results.push(['distance',body.topic,d]);
      }
    }
    for(const name of ['sun','mercury','venus','mars','jupiter','saturn','uranus','neptune']) {
      const body=worlds[name],p=visit(name);
      const surface=render();
      if(scene.inspect(c.centre,scene.stage(c.pixel,c.centre)).interior) results.push(['early',name]);
      c.move(p,c.middle,c.z+2);
      const inside=render(),hit=scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
      if(!hit.interior || inside.every((v,i)=>Math.abs(v-surface[i])<10)) results.push(['interior',name]);
      // A sliver of the surface remains visible to the left of the
      // moving chord. Only the exposed side may report interior layers.
      for(const sign of [-1,1]) {
        const point={...c.centre,x:c.centre.x+sign*.55*body.r};
        const exposed=scene.inspect(point,scene.stage(c.pixel,point)).interior;
        if(!!exposed!==(sign>0)) results.push(['cutaway',name,sign]);
      }
      const layerNames=new Set();
      for(const point of scene.labelPoints(c)) {
        const a={landmark:point.title,context:body.title};
        const label=scene.labelAt(point,c.pixel,null,a);
        if(!a.detail?.interior) continue;
        const picked=scene.inspect(point,scene.stage(c.pixel,point));
        if(picked.title!==label || !fieldArticle(picked).short) results.push(['layer',name,label]);
        layerNames.add(label);
      }
      if(layerNames.size!==(['mercury','venus','mars'].includes(name)?2:3)) results.push(['labels',name,...layerNames]);
      const q=atlasLocation.restore(scene,1400,768,atlasLocation.parse(atlasLocation.link(c),scene));
      if(scene.inspect(q.centre,scene.stage(q.pixel,q.centre)).title!==hit.title) results.push(['lost layer',name]);
    }
    for(const key of ['solar','inner','earthMoon','saturn','ringIce','jovian','europa']) {
      const p=visit(key);
      const link=atlasLocation.parse(atlasLocation.link(c),scene);
      const q=atlasLocation.restore(scene,1400,768,link);
      if(Math.hypot(p.x-q.centre.x,p.y-q.centre.y)>.001 || Math.abs(c.pixel*390/(q.pixel*768)-1)>1e-8)
        results.push(['reopened',key]);
    }
    const p=visit('rings');
    for(const span of [5e7,1e6,1e4,300,30,7,1.5,30,300,1e6,5e7]) {
      c.place(c.centre,c.middle,Math.log10(c.base*390/span));
      const rgb=render();
      if(Math.hypot(c.centre.x-p.x,c.centre.y-p.y)>.001 || Math.abs(c.pixel*390/span-1)>1e-8)
        results.push(['drift',span]);
      if((span<=30 || span>=1e4) && Math.max(...rgb)<50) results.push(['missing ring',span,rgb]);
    }
    const legacy=atlasLocation.parse('#view/1/12,-0.75,0.65/room,-5651614,858424',scene);
    const room=atlasLocation.restore(scene,390,780,legacy);
    if(!(room.centre.site.opening>.99)) results.push('legacy room');
    return results;
  });
  assert.deepEqual(issues,[]);
  // A single touch on a planet label does not navigate. A double tap
  // should approach that body even when its true disc is subpixel.
  const label=page.locator('#labels text:text-is("Saturn")');
  const box=await label.boundingBox();
  const tap=()=>page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await tap();
  assert.equal(await page.textContent('#stage span'),'Solar System');
  await tap();
  await page.waitForSelector('#stage span:text-is("Saturn")');
  await page.tap('#space-nav [data-target="rings"]');
  await page.waitForSelector('#stage span:text-is("Rings of Saturn")');
  await page.tap('#space-nav [data-target="solar"]');
  async function approach(name,title) {
    const b=await page.waitForSelector('#labels.visible text:text-is("'+name+'")');
    const {x,y,width,height}=await b.boundingBox();
    for(let i=0;i<2;i++) await page.touchscreen.tap(x+width/2,y+height/2);
    await page.waitForSelector('#stage span:text-is("'+title+'")');
  }
  await approach('Jupiter','Jupiter and its moons');
  await approach('Europa','Europa');
  await page.tap('#space-nav [data-target="jovian"]');
  await approach('Jupiter','Jupiter');
  await page.tap('#space-nav [data-target="solar"]');
  await page.tap('#space-nav [data-target="inner"]');
  await page.waitForSelector('#stage span:text-is("Inner planets")');
  await page.waitForSelector('#labels.visible text:text-is("Mars")');
  await page.tap('#space-nav [data-target="earth"]');
  await page.waitForSelector('#space-nav',{state:'hidden'});
  assert.equal(await page.textContent('#stage span'),'Earth');
  assert.deepEqual(errors,[]);
});

test('all five fingertips retain their sweat pore, water molecule and nucleus after zooming and sharing',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-person');
  await page.waitForSelector('#labels.visible text:text-is("Hand")');
  await page.goto(atlasURL+'#leaf/locate-hand');
  await page.waitForSelector('#labels.visible text:text-is("Fingertip")');
  await page.goto(atlasURL+'#leaf/locate-fingerprint');
  await page.waitForSelector('#labels.visible text:text-is("Sweat pore")');
  const results=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas;
    const c=new Camera(scene);c.resize(390,780);
    const canvas=document.createElement('canvas');
    canvas.width=c.w;canvas.height=c.h;
    const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const topic=q=>scene.context(q,scene.inspect(q.centre,scene.stage(q.pixel,q.centre))).topic;
    const step=(p,span)=>{
      c.place(p,c.middle,Math.log10(c.base*c.w/span));
      return topic(c);
    };
    const centre=()=>{
      draw.drawTo(g,c.viewport,1);
      return Array.from(g.getImageData(c.middle.x,c.middle.y,1,1).data).slice(0,3);
    };
    // Check illustrated materials at their actual gesture stops. An
    // untextured silhouette can have the correct label but no detail.
    for(const topic of ['hair','grass','denim','fabric','fingernail','handBack']) {
      const {target,pixel}=atlasIndex.find(e=>e.topic===topic).view(scene,c);
      c.place(target,c.middle,Math.log10(c.base/pixel));
      c.move(c.centre,c.middle,c.z+2);
      centre();
      const rgb=g.getImageData(115,305,160,170).data;
      const colours=new Set();
      for(let i=0;i<rgb.length;i+=28) colours.add(rgb[i]+rgb[i+1]*256+rgb[i+2]*65536);
      if(colours.size<5) throw Error('Missing close-up on '+topic);
    }
    const hair=atlasIndex.find(e=>e.topic==='hair').view(scene,c).target;
    const across=Array.from({length:81},(_,i)=>step({...hair,x:hair.x+i*1e-6},18e-6));
    if(!across.includes('outside') || !across.includes('cortex')) throw Error('Missing gaps between hairs');
    for(const id of ['skin','hand','handBack','corneocyte','fingernail','hair','keratin']) {
      const {target}=atlasIndex.find(e=>e.topic===id).view(scene,c);
      const route=[step(target,18e-6)];
      for(const span of [130e-9,13e-9,3e-9,450e-12,9e-15]) {
        route.push(step(c.centre,span));centre();
      }
      const cell=id==='hair'?'cortex':id==='fingernail'?'nailCell':'corneocyte';
      if(route.join('/')!==cell+'/filament/keratin/keratin/atom/atomicNucleus')
        throw Error('Keratin descent '+id+' '+route);
      const copy=atlasLocation.restore(scene,1280,720,atlasLocation.parse(atlasLocation.link(c),scene));
      if(!copy.centre.site.atom || step(copy.centre,18e-6)!==cell) throw Error('Keratin restore '+id);
    }
    const lawn=atlasIndex.find(e=>e.topic==='grass').view(scene,c).target;
    step(lawn,.09);
    for(const [span,expected] of [[.00016,'grassCell'],[8e-9,'water'],[5.7e-10,'waterO'],[10e-15,'proton']]) {
      c.move(c.centre,c.middle,Math.log10(c.base*c.w/span));
      const hit=scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
      if(hit.topic!==expected) throw Error('Grass at '+span+' m reached '+hit.topic);
      centre();
    }
    for(const id of ['fabric','denim','cotton']) {
      const {target}=atlasIndex.find(e=>e.topic===id).view(scene,c);
      const route=[step(target,90e-6)];
      for(const span of [200e-9,11e-9,2e-9,420e-12,11e-15]) {
        c.move(c.centre,c.middle,Math.log10(c.base*c.w/span));
        route.push(topic(c));centre();
      }
      if(route.join('/')!=='cotton/cellulose/glucan/glucan/atom/atomicNucleus')
        throw Error('Cloth descent '+id+' '+route);
      const copy=atlasLocation.restore(scene,1280,720,atlasLocation.parse(atlasLocation.link(c),scene));
      if(copy.centre.site.atom?.name!=='Carbon-12') throw Error('Missing cotton carbon');
    }
    const gap=onPicnic(-490,200.2);
    if(step({...gap,site:scene.globe.models.block.frame(.01)},4e-6)!=='outside')
      throw Error('Space between threads is not air');
    const tests=[];
    for(const {point} of fingerTips) {
      const topics=[step({...point,site:scene.globe.models.block.frame(.19)},.19)];
      for(const span of [.019,.0004]) topics.push(step(c.centre,span));
      const [red,green,blue]=centre();
      for(const span of [8e-6,9e-9,1e-12,3e-15]) topics.push(step(c.centre,span));
      const link=atlasLocation.parse(atlasLocation.link(c),scene);
      const other=atlasLocation.restore(scene,1280,720,link);
      const name=other.centre.site.atom?.name;
      const back=step(c.centre,.0004);
      tests.push({topics,name,back,wet:blue>red && green>red,drift:Math.hypot(c.centre.x-point.x,c.centre.y-point.y)});
    }
    return tests;
  });
  assert.equal(results.length,5);
  for(const test of results) {
    assert.deepEqual(test.topics,['hand','fingerprint','sweatPore','water','water','atom','atomicNucleus']);
    assert.ok(test.wet);
    assert.equal(test.name,'Oxygen-16');
    assert.equal(test.back,'sweatPore');
    assert.ok(test.drift<1e-12);
  }
  assert.deepEqual(errors,[]);
});

test('dragging across a local detail limit preserves scale, pinch direction and shared views',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/locate-jovian');
  await page.waitForSelector('#loading',{state:'hidden',timeout:5000});
  const result=await page.evaluate(()=>{
    const {scene}=liveAtlas;
    const cases=['solar','earthMoon','jovian','rings','europa','hand','fingerprint'];
    for(const topic of cases) for(const [w,h] of [[390,780],[1280,720]]) {
      const c=new Camera(scene);c.resize(w,h);
      const {target,pixel,span}=atlasIndex.find(e=>e.topic===topic).view(scene,c);
      const z=Math.log10(c.base/(pixel ?? span/Math.min(w,h)));
      c.place(target,c.middle,z);
      const detail=c.navigation.minSpan(c.centre);
      if(detail) {
        c.move(c.centre,c.middle,z+8);
        if(Math.abs(Math.min(w,h)*c.pixel-Math.min(detail,c.base*10**-z*Math.min(w,h)))>detail*1e-8)
          return ['detail limit',topic];
      }
      for(const x of [.1,.5,.9]) for(const y of [.23,.5,.84]) for(const delta of [0,.08,-.08]) {
        c.place(target,c.middle,z);
        const fixed=c.world({x:w*x,y:h*y}),point={x:w*x-35,y:h*y+15};
        c.move(fixed,point,z+delta);
        const pin=c.screen(fixed);
        if(c.z<z+Math.min(0,delta)-1e-8 || c.z>z+delta+1e-8 ||
           Math.hypot(point.x-pin.x,point.y-pin.y)>.01)
          return ['gesture',topic,x,y,delta,c.z-z,pin];
        const link=atlasLocation.parse(atlasLocation.link(c),scene);
        const d=atlasLocation.restore(scene,h,w,link);
        if(!d || Math.abs(d.z-Math.log10(d.base/c.pixel))>1e-8 ||
           Math.hypot(d.centre.x-c.centre.x,d.centre.y-c.centre.y)>c.pixel*.01)
          return ['restore',topic,x,y,delta];
      }
    }
    return [];
  });
  assert.deepEqual(result,[]);
});

test('an ice fragment keeps molecular offsets across astronomical and atomic frames',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:780},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-ringIce');
  await page.waitForSelector('#stage span:text-is("Ice fragment")');
  const results=await page.evaluate(()=>{
    const {scene}=liveAtlas;
    const c=new Camera(scene);c.resize(390,780);
    const {target,pixel}=scene.space.view('ringIce',c);
    const at=(p,span)=>c.move(p,c.middle,Math.log10(c.base*c.w/span));
    c.place(target,c.middle,Math.log10(c.base/pixel));
    const cameraTopic=q=>scene.inspect(q.centre,scene.stage(q.pixel,q.centre)).topic;
    const issues=[];
    // The middle of a large facet used to be blank between the last
    // visible pits and the first crystal grains. The new relief must
    // also stay put on the surface during a pan.
    const canvas=document.createElement('canvas');
    canvas.width=c.w;canvas.height=c.h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const sample=offset=>{
      liveAtlas.draw.drawTo(g,c.viewport,1);
      return g.getImageData(c.middle.x-60-offset,c.middle.y-60,120,120).data;
    };
    for(const span of [.3,.105,.046]) {
      at(c.centre,span);
      const start=c.centre,a=sample(0);
      at(c.world({x:c.middle.x+20,y:c.middle.y}),span);
      const b=sample(20);
      let light=0,square=0,delta=0;
      for(let i=1;i<a.length;i+=4) {
        light+=a[i];square+=a[i]*a[i];delta+=Math.abs(a[i]-b[i]);
      }
      const n=a.length/4;
      if(square/n-(light/n)**2<9 || delta/n>2) issues.push(['ice relief',span,delta/n]);
      at(start,span);
    }
    for(const span of [3,.82,.001,4e-7,1.3e-9,1.2e-10,1.3e-14]) {
      at(c.centre,span);
      const link=atlasLocation.parse(atlasLocation.link(c),scene);
      const other=link && atlasLocation.restore(scene,1280,720,link);
      if(Math.abs(c.pixel*c.w/span-1)>1e-7 || !other ||
         Math.abs(other.pixel*720/span-1)>1e-7 || cameraTopic(other)!==cameraTopic(c))
        issues.push(['round trip',span,c.pixel,other?.pixel]);
    }
    if(c.centre.site.atom?.name!=='Oxygen-16') issues.push(['oxygen',cameraTopic(c)]);
    const projected=c.screen(target);
    if(!(Math.hypot(projected.x-c.middle.x,projected.y-c.middle.y)<.01))
      issues.push(['lost orbital anchor',projected]);
    at(c.centre,1.1e-9);
    const h=iceWater.molecules[0].atoms[0];
    const point={x:h.x*1e-9,y:h.y*1e-9,site:c.centre.site};
    at(point,2e-10);
    if(c.centre.site.atom?.symbol!=='H') issues.push(['hydrogen',cameraTopic(c)]);
    at(c.centre,1e-14);
    const link=atlasLocation.link(c);
    const d=atlasLocation.restore(scene,390,780,atlasLocation.parse(link,scene));
    if(d.centre.site.atom?.symbol!=='H') issues.push('restored hydrogen');
    at(d.centre.site.source,1.1e-9);
    if(Math.hypot(c.centre.x-point.x,c.centre.y-point.y)>1e-17) issues.push('lost O–H offset');
    at(c.centre,7);
    if(c.centre.site.ring || Math.hypot(c.centre.x-target.x,c.centre.y-target.y)>.0005)
      issues.push('wrong fragment');
    return {link,issues};
  });
  assert.deepEqual(results.issues,[]);
  await page.goto(atlasURL+'#'+results.link.split('#')[1]);
  await page.waitForSelector('#ancestry:has-text("Hydrogen")');
  await page.tap('#home');
  await page.waitForSelector('#stage span:text-is("Earth")');
  assert.deepEqual(errors,[]);
});

test('the universe zoom preserves Earth and opens distant landmarks at the right scale',
  {skip:!chromium && 'requires playwright-core',timeout:24000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:780},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(5800);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(atlasURL+'#leaf/locate-universe');
  await page.waitForSelector('#stage span:text-is("Observable universe")');
  assert.match(await page.textContent('#ruler span'),/billion ly$/);
  await page.tap('#space-nav [data-target="milkyWay"]');
  await page.waitForSelector('#labels.visible text:text-is("Solar System")');
  await page.tap('#space-nav [data-target="solar"]');
  await page.waitForSelector('#stage span:text-is("Solar System")');
  const issues=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    c.resize(350,680);
    const canvas=document.createElement('canvas');
    canvas.width=c.w;canvas.height=c.h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const failures=[];
    for(const [key] of cosmos.topics) {
      const {target,pixel}=scene.space.view(key,c);
      c.place(target,c.middle,Math.log10(c.base/pixel));
      draw.drawTo(g,c.viewport,1);
      const data=g.getImageData(0,0,c.w,c.h).data;
      let lit=0;
      for(let i=0;i<data.length;i+=4) if(data[i]+data[i+1]+data[i+2]>220) lit++;
      if(lit<6) failures.push([key,lit]);
      const link=atlasLocation.parse(atlasLocation.link(c),scene);
      const q=atlasLocation.restore(scene,1050,615,link);
      const context=scene.context(q,scene.inspect(q.centre,scene.stage(q.pixel,q.centre)));
      if(context.topic!==key) failures.push([key,context.topic]);
    }
    // At interstellar distances the locator remains visible and pickable
    // after the Sun has faded. Its centre must not emit a star-like glow.
    const {target}=scene.space.view('solar',c);
    c.place(target,c.middle,Math.log10(c.base*c.w/(500*lightYear)));
    draw.drawTo(g,c.viewport,1);
    const patch=g.getImageData(c.middle.x-10,c.middle.y-10,20,20).data;
    let rim=0;
    for(let i=0;i<patch.length;i+=4) {
      const d=Math.hypot((i/4)%20-9.5,Math.floor(i/80)-9.5);
      const [r,g,b]=patch.subarray(i,i+3);
      if(d<3 && r>200 && g>160 && b<200) failures.push('false sunlight');
      if(d>6 && d<10 && g>150 && b>150 && g>r+40) rim++;
    }
    if(rim<16 || scene.space.closest(c.centre,10*c.pixel)?.topic!=='solar')
      failures.push('missing Solar System locator');
    const p=scene.globe.position(132,-22);
    c.place(p,c.middle,c.earthZoom);
    for(let z=c.earthZoom;z>c.minZoom;z-=.44) c.move(c.centre,c.middle,z);
    c.move(c.centre,c.middle,c.minZoom);
    if(Math.abs(c.pixel*c.w/9.4607304725808e15-114e9)>.1) failures.push('extent');
    for(let z=c.minZoom;z<c.earthZoom;z+=.44) c.move(c.centre,c.middle,z);
    c.move(c.centre,c.middle,c.earthZoom);
    if(c.centre.site || Math.hypot(c.centre.x-p.x,c.centre.y-p.y)>1e-4) failures.push('camera drift');
    return failures;
  });
  assert.deepEqual(issues,[]);
  assert.deepEqual(errors,[]);
});

test('chest cutaways, hands and both sides of the air–blood boundary follow the same person',
  {skip:!chromium && 'requires playwright-core',timeout:20000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:766},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4800);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(atlasURL+'#leaf/locate-heart');
  await page.waitForSelector('#stage span:text-is("Heart")');
  const label=await page.waitForSelector('#labels.visible text:text-is("Coronary artery")');
  const box=await label.boundingBox();
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await page.waitForFunction(()=>document.querySelector('#material').textContent==='Coronary artery');
  const routes=await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    const {city,block}=scene.globe.models;
    const canvas=document.createElement('canvas');
    canvas.width=390;canvas.height=766;c.resize(390,766);
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const start=key=>atlasIndex.find(e=>e.topic===key).view(scene,c).target;
    const zoom=span=>Math.log10(c.base*c.w/span);
    const current=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    const poses=new Set(),people=new Set(),styles=new Set();
    for(let i=-45;i<=45;i++) for(let j=-38;j<=38;j++) {
      const lot=city.lot({x:city.origin.x+30*i,y:city.origin.y+26*j});
      if(!lot.occupied || scene.globe.kind(lot)!=='city') continue;
      styles.add(lot.style);
      if(lot.plan.hall || poses.has(figureId(lot))) continue;
      const site=block.frame(.18,lot);
      poses.add(figureId(site));
      people.add(restingFigure(figureId(site)).woman);
      const hand=Array.from(block.labels({centre:{site},pixel:.0002}))
        [humanViews.findIndex(row=>row[0]==='fingernail')];
      const located=point=>({x:point.x+site.plan.dx,y:point.y+site.plan.dy,site});
      const topics=[hand,located(coronaryPoint),located(lungPoint)].map(p=>block.inspect(p,.0002).topic);
      if(topics.join('/')!=='fingernail/coronary/lung') throw Error('Pose '+figureId(site)+' '+topics);
    }
    const result={poses:poses.size,people:people.size,forms:[...styles].filter(i=>i>=8).length};
    for(const [key,atom] of [['heart','Iron-56'],['lung','Iron-56'],['alveolus','Oxygen-16']]) {
      c.place(start(key),c.middle,zoom(2.8));
      const names=[];
      for(const span of [.35,.2,.04,.001,.00055,.00013,.000022,1e-6,1e-7,13e-9,2.4e-9,1e-9,1e-11,1e-14]) {
        c.move(c.centre,c.middle,zoom(span));
        const hit=current();
        names.push(scene.context(c,hit).topic);
        if(span===1e-9 && atom==='Iron-56' && (hit.topic!=='atomFe' || !fieldArticle(hit).short.includes('haem')))
          throw Error('Wrong iron site '+hit.title);
        draw.drawTo(g,c.viewport,1);
        const [r,green,b,a]=g.getImageData(195,383,1,1).data;
        if(!a || r+green+b===0) throw Error('Blank '+key+' '+span);
        if(span===.00013 && atom==='Iron-56' && !(r>green+45 && r>b+45))
          throw Error('Missing red cell '+[key,r,green,b]);
      }
      const copy=atlasLocation.restore(scene,1280,720,atlasLocation.parse(atlasLocation.link(c),scene));
      if(copy.centre.site.atom?.name!==atom) throw Error('Lost '+atom+' on '+key+' '+names);
      c.move(c.centre,c.middle,zoom(.000022));
      result[key]=[...new Set(names),current().topic];
    }
    return result;
  });
  assert.equal(routes.poses,16);
  assert.equal(routes.people,2);
  assert.equal(routes.forms,6);
  assert.ok(routes.heart.includes('coronary'));
  assert.ok(routes.lung.includes('capillary'));
  for(const key of ['heart','lung']) {
    assert.ok(routes[key].includes('haemoglobin'));
    assert.equal(routes[key].at(-1),'redCell');
  }
  assert.equal(routes.alveolus.at(-1),'alveolus');
  assert.deepEqual(errors,[]);
});

test('street layouts, household anatomy and muscle samples agree across scales',
  {skip:!chromium && 'requires playwright-core',timeout:18000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:766},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4800);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.goto(atlasURL+'#leaf/locate-chest');
  await page.waitForSelector('#labels.visible text:text-is("Heart")');
  assert.equal(await page.locator('#labels text:text-is("Woven fabric")').count(),0);
  await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    const {city,block}=scene.globe.models;
    const canvas=document.createElement('canvas');
    canvas.width=390;canvas.height=766;c.resize(390,766);
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const homes=new Set(),sizes=new Set(),streets=new Set(),variants=new Set(),locations=new Set();
    const figures=picnicFigures();
    for(let i=-21;i<=21;i++) for(let j=-20;j<=20;j++) {
      const lot=city.lot({x:city.origin.x+30*i,y:city.origin.y+26*j});
      if(Math.abs(lot.diagonal)===2) {
        streets.add('diagonal');
        if(lot.occupied || city.landmark(lot,.21).topic!=='street') throw Error('Diagonal through house');
      }
      if(!lot.occupied || lot.plan.hall) continue;
      if(Math.abs(lot.court)===3) streets.add(lot.court);
      const site=block.frame(24,lot);
      for(const [x,y] of [[15,0],[12.25,-7],[17,6.3],[6,0],[-7.2,2],[0,6]]) {
        const far=city.landmark({x:lot.x+x,y:lot.y+y},.21).topic;
        const near=block.surface({x,y,site});
        if(far!==(near==='extension'?'roof':near)) throw Error('Street/lot disagreement '+[x,y,far,near]);
      }
      const {dx,dy,plantings}=lot.plan;
      locations.add(dx+','+dy);
      const left=picnic.x+dx-1.05,right=left+2.1+picnicWidth(site)*.001;
      const top=picnic.y+dy-1.41,bottom=top+2.82;
      for(const x of [left,right]) for(const y of [top,bottom]) {
        if(city.parcel(lot,x,y)!=='garden') throw Error('Picnic outside lawn '+[lot.style,x,y]);
      }
      for(const [x,y,r] of plantings) {
        if(Math.hypot(Math.max(left-x,x-right,0),Math.max(top-y,y-bottom,0))<r)
          throw Error('Tree over picnic '+[lot.style,x,y]);
      }
      variants.add(lot.plan.plantings.length);
      sizes.add((4-lot.plan.left)*(4+lot.plan.end));
      if(homes.has(groupIndex(site))) continue;
      homes.add(groupIndex(site));
      for(const body of figures(site).people) {
        const p=body.point(coronaryPoint);
        const point={...p,site:block.frame(.18*body.scale,site)};
        if(block.inspect(point,.0002).topic!=='coronary') throw Error('Off-centre coronary artery');
        for(const [distance,name] of [[0,'redCell'],[3.8e-6,'redCell'],[4e-6,'plasma']]) {
          const sample={x:p.x+distance,y:p.y,site:block.frame(22e-6,site)};
          if(block.inspect(sample,22e-6/c.w).topic!==name) throw Error('Blood sample '+[body.scale,distance,block.inspect(sample,22e-6/c.w).topic]);
        }
        const finger={...body.point(fingertip),site:block.frame(.00039,site)};
        if(block.inspect(finger,1e-6).topic!=='sweatPore') throw Error('Misplaced fingertip');
      }
    }
    if(locations.size<4) throw Error('Missing blanket positions');
    if(homes.size!==picnicGroups.length || streets.size<3 || variants.size<4 || sizes.size<5)
      throw Error('Missing layout variety '+[homes.size,streets.size,variants.size,sizes.size]);
    const start=key=>atlasIndex.find(e=>e.topic===key).view(scene,c).target;
    const zoom=span=>Math.log10(c.base*c.w/span);
    for(const key of [...chamberKeys,...vesselKeys,...valveKeys]) {
      const point=start(key);
      if(block.inspect(point,.0001).topic!==key) throw Error('Misplaced '+key);
      if(valveKeys.includes(key)) {
        if(key==='mitral') {
          const leaflet={...point,site:block.frame(.001,point.site)};
          if(block.inspect(leaflet,1e-6).topic!=='valveTissue') throw Error('Missing mitral leaflet');
        } else {
          const leaflet={...point,site:block.frame(8e-6,point.site)};
          if(block.minSpan(point) || block.inspect(leaflet,2e-8).topic!=='collagenFibril')
            throw Error('Missing valve collagen at '+key);
        }
      } else {
        const cell={...point,site:block.frame(.000022,point.site)};
        if(block.inspect(cell,5e-8).topic!=='redCell') throw Error('No blood at '+key);
      }
    }
    c.place(start('myocardium'),c.middle,zoom(2));
    for(const [span,key] of [[.026,'myocardium'],[.00017,'cardiomyocyte'],[11e-6,'myofibril'],
      [3.8e-6,'sarcomere'],[72e-9,'thinFilament'],[2e-9,'thinFilament'],[1e-14,'nucleus']]) {
      c.move(c.centre,c.middle,zoom(span));
      const hit=scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
      const view=scene.context(c,hit);
      if(key!=='nucleus' && view.topic!==key) throw Error('Expected '+key+', got '+view.title);
      if(span===2e-9 && (hit.topic!=='atomC' || hit.hostTopic!=='thinFilament')) throw Error('Missed actin');
      draw.drawTo(g,c.viewport,1);
      const [r,green,b,a]=g.getImageData(195,383,1,1).data;
      if(!a || r+green+b===0) throw Error('Blank '+key);
    }
    const restored=atlasLocation.restore(scene,1280,720,atlasLocation.parse(atlasLocation.link(c),scene));
    if(restored.centre.site.atom?.name!=='Carbon-12') throw Error('Lost actin carbon');
  });
  assert.deepEqual(errors,[]);
});

test('front view follows one sleeper and separates heart capillaries from muscle',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:766},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(4800);
  await page.goto(atlasURL+'#leaf/locate-anatomy');
  const label=await page.waitForSelector('#labels.visible text:text-is("Brain")');
  const box=await label.boundingBox();
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await page.waitForFunction(()=>document.querySelector('#material').textContent==='Brain');
  await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);
    const canvas=document.createElement('canvas');
    canvas.width=390;canvas.height=766;c.resize(390,766);
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const start=key=>atlasIndex.find(e=>e.topic===key).view(scene,c).target;
    const zoom=span=>Math.log10(c.base*c.w/span);
    const current=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    const {block}=scene.globe.models;
    const site=block.frame(1.1);
    const members=picnicFigures()(site).people;
    for(const member of members) {
      const centre=member.point(picnic);
      c.place({...centre,site},c.middle,zoom(1.12*member.scale));
      const frame=c.centre.site;
      if(frame.anatomy!==1) throw Error('Missing anatomy view');
      for(const [topic,,x,y] of anatomyViews.slice(1)) {
        const p={...member.point(onPicnic(x,y)),site:frame};
        const actual=block.inspect(p,c.pixel).topic;
        if(actual!==topic) throw Error('Anatomy label '+[topic,actual,member.scale]);
      }
    }
    // Inspect several people without changing the camera. Between
    // them the blanket must remain both visible and selectable.
    const centre=members[1].point(picnic);
    c.place({...centre,site},c.middle,zoom(2.2));
    const household=c.centre.site;
    for(const member of members) {
      const organ={...member.point(coronaryPoint),site:household};
      if(block.inspect(organ,c.pixel).topic!=='heart') throw Error('Only one diagram visible');
    }
    const gap={...members[1].point(onPicnic(-364,260)),site:household};
    if(block.inspect(gap,c.pixel).topic!=='blanket') throw Error('Blanket hidden by plate');
    draw.drawTo(g,c.viewport,1);
    const pos=c.screen(gap);
    const [red,green,blue]=g.getImageData(pos.x,pos.y,1,1).data;
    if(red<blue+20 || green<blue+10) throw Error('Blanket replaced by a backdrop');
    for(const [key,section] of [['brain','greyMatter'],['stomach','gastricPit'],['quadriceps','fascicle']]) {
      c.place(start(key),c.middle,zoom(.42));
      c.move(c.centre,c.middle,zoom(.004));
      if(scene.context(c,current()).topic!==section) throw Error('Missing organ detail '+key);
    }
    c.place(start('kidney'),c.middle,zoom(.152));
    for(const [span,topic] of [[.036,'renalCortex'],[390e-6,'glomerulus']]) {
      c.move(c.centre,c.middle,zoom(span));
      if(scene.context(c,current()).topic!==topic) throw Error('Wrong kidney section '+topic);
    }
    const tuft=current();
    if(Math.abs(tuft.measure.end-tuft.measure.start-188e-6)>1e-10) throw Error('Wrong glomerulus diameter');
    draw.drawTo(g,c.viewport,1);
    const [cr,cg,cb]=g.getImageData(195,489,1,1).data;
    if(cr<220 || cg<190 || cb>210) throw Error('Missing capsule around glomerulus');
    c.move(c.world({x:195,y:489}),c.middle,c.z);
    if(current().topic!=='bowmanCapsule') throw Error('Missed capsule');
    c.move(c.centre,c.middle,zoom(.152));
    if(scene.context(c,current()).topic!=='kidney') throw Error('Lost kidney on zoom out');
    c.place(start('femur'),c.middle,zoom(.42));
    for(const [span,topic] of [[.052,'compactBone'],[360e-6,'osteon'],[120e-6,'centralCanal']]) {
      c.move(c.centre,c.middle,zoom(span));
      if(scene.context(c,current()).topic!==topic) throw Error('Wrong femur section '+topic);
    }
    for(const dpr of [1,2]) {
      canvas.width=390*dpr;canvas.height=766*dpr;
      draw.drawTo(g,c.viewport,dpr);
      const [r,green,b]=g.getImageData(195*dpr,383*dpr,1,1).data;
      if(r<green+75 || r<b+75) throw Error('Missing vessel in bone');
    }
    canvas.width=390;canvas.height=766;
    c.move(c.centre,c.middle,zoom(360e-6));
    c.move(c.world({x:280,y:383}),c.middle,c.z);
    const ring=current();
    if(ring.topic!=='osteon' || Math.abs(ring.measure.end-ring.measure.start-220e-6)>1e-10)
      throw Error('Wrong osteon diameter');
    c.move(c.centre,c.middle,zoom(.42));
    if(current().topic!=='femur') throw Error('Lost shaft on zoom out');
    for(const [key,atom] of [['kidney','atomFe'],['femur','atomFe'],['bowmanCapsule','waterO'],['renalTubule','waterO'],['plasma','waterO']]) {
      const water=atom==='waterO';
      c.place(start(key),c.middle,zoom(.00042));
      for(const [span,topic] of [[22e-6,water?key:'redCell'],[13e-9,water?'water':'haemoglobin'],[1e-9,atom]]) {
        c.move(c.centre,c.middle,zoom(span));
        const hit=current(),actual=span===13e-9?scene.context(c,hit).topic:hit.topic;
        if(actual!==topic) throw Error('Wrong sample '+[key,span,actual,topic,c.pixel*c.w]);
        draw.drawTo(g,c.viewport,1);
        const [r,green,b,a]=g.getImageData(195,383,1,1).data;
        if(!a || r+green+b===0) throw Error('Missing sample '+[key,span]);
      }
    }
    for(const key of microKeys) {
      c.place(start(key),c.middle,zoom(.00012));
      const host=scene.context(c,current()).topic;
      if(host!==key) throw Error('Wrong vessel '+[key,host]);
      for(const [span,topic] of [[22e-6,'redCell'],[13e-9,'haemoglobin'],[1e-9,'atomFe']]) {
        c.move(c.centre,c.middle,zoom(span));
        const hit=current();
        if((topic==='haemoglobin'?scene.context(c,hit):hit).topic!==topic)
          throw Error('Wrong blood sample '+[key,span,hit.topic]);
        draw.drawTo(g,c.viewport,1);
        const [r,green,b,a]=g.getImageData(195,383,1,1).data;
        if(!a || r+green+b===0 || span===22e-6 && r<green+45) throw Error('Missing blood '+key);
      }
    }
    c.place(start('haemoglobin'),c.middle,zoom(13e-9));
    for(let i=-16;i<=16;i++) for(let j=-12;j<=12;j++) {
      const probe=c.world({x:c.middle.x+10*i,y:c.middle.y+3*j});
      const hit=scene.inspect(probe,scene.stage(c.pixel,c.centre));
      if(!['haem','haemoglobin','redCell'].includes(hit.topic))
        throw Error('Tissue leaking through blood at coronary join '+[i,j,hit.topic]);
    }
    // Count actual paints instead of depending on browser speed.
    const blood=bloodSample();
    canvas.width=1366;canvas.height=768;
    const drawImage=g.drawImage.bind(g);
    let count=0;
    g.drawImage=(...args)=>{count++;drawImage(...args);};
    blood.paint(g,{x:0,y:0},21e-9/768,1);
    if(!count || count>250) throw Error('Expected cached haemoglobin images, drew '+count);
  });
});

test('slow desktop zoom keeps fine detail in motion and fast zoom uses a draft',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1600,height:900}});
  await page.goto(atlasURL+'#leaf/locate-heart');
  await page.waitForSelector('#stage span:text-is("Heart")',{timeout:5000});
  const result=await page.evaluate(()=>{
    const {draw,scene}=liveAtlas,c=new Camera(scene);c.resize(innerWidth,innerHeight);
    const {target,pixel}=atlasIndex.find(e=>e.topic==='heart').view(scene,c);
    const ctx=view.getContext('2d'),original=ctx.drawImage,widths=[];
    const z=Math.log10(c.base/pixel);
    c.place(target,c.middle,z);
    draw(c.viewport,1,false);
    ctx.drawImage=function(src,...args) {
      if(args.length===8) widths.push(args[2]);
      return original.call(ctx,src,...args);
    };
    const pointer={x:590,y:380},fixed=c.world(pointer);
    for(let i=1;i<=48;i++) {
      c.move(fixed,pointer,z+i*.00145);
      draw(c.viewport,1,true);
    }
    const crops=widths.splice(0);
    c.move(fixed,pointer,z+.3);
    draw(c.viewport,1,true);
    // Each change of span rebuilds the block site. A second fast step
    // in the same lot should crop the first draft, not redraw the heart.
    c.move(fixed,pointer,z+.33);
    draw(c.viewport,1,true);
    ctx.drawImage=original;
    return {count:crops.length,smallest:Math.min(...crops),fast:widths[0],next:widths[1]};
  });
  assert.equal(result.count,48);
  assert.ok(result.smallest>1490,JSON.stringify(result));
  assert.ok(result.fast<800,JSON.stringify(result));
  assert.ok(result.next<result.fast*.95,JSON.stringify(result));
});

test('a saved off-centre kidney capillary stays visible through red-cell zoom',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1600,height:900},reducedMotion:'reduce'});
  const hash='#view/1/0.000010154026949416917,-1.9820013117348119,-6.32000157667071/block,-5651614.548672442,858424.8644153004';
  await page.goto(atlasURL+hash);
  await page.waitForSelector('#stage span:text-is("Red blood cell")',{timeout:4000});
  const colours=await page.evaluate(()=>{
    const g=view.getContext('2d');
    return [400,1100].map(x=>[...g.getImageData(x,590,1,1).data]);
  });
  const [[r,g,b],[red,green,blue]]=colours;
  assert.ok(r>210 && g>140 && b<160 && red>150 && green<g-40 && blue<b,JSON.stringify(colours));
  await page.mouse.move(800,450);
  for(let i=0;i<5;i++) await page.mouse.wheel(0,-240);
  await page.waitForSelector('#stage span:text-is("Haemoglobin")',{timeout:4000});
});

test('panning over hair keeps the cutaway and airway gas stays inside the lumen',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const hash='#view/1/0.24651301619905694,7.0938216636939115,5.1076024532062485/block,241075.45132755768,229484.86441530043';
  await page.goto(atlasURL+hash);
  await page.waitForSelector('#loading',{state:'hidden',timeout:5000});
  await page.evaluate(hash=>{
    const {scene,draw}=liveAtlas;
    const c=atlasLocation.restore(scene,1366,768,atlasLocation.parse(hash,scene));
    for(const dy of [0,.03,-.08]) {
      c.move({...c.centre,y:c.centre.y+dy},c.middle,c.z);
      if(c.centre.site.anatomy!==1) throw Error('Clothed figure over anatomy');
    }
    const block=scene.globe.models.block;
    const site=block.frame(.25);
    for(const point of [tracheaPoint,bronchusPoint]) {
      const hit=block.inspect({...point,site:block.frame(1e-9,site)},1e-12);
      if(hit.topic!=='gasO') throw Error('Lost oxygen '+hit.topic);
    }
    const wall=onPicnic(-29,-568);
    c.place({...wall,site},c.middle,Math.log10(c.base*c.w/2e-6));
    const canvas=document.createElement('canvas');canvas.width=c.w;canvas.height=c.h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    draw.drawTo(g,c.viewport,1);
    const red=x=>g.getImageData(x,c.middle.y,1,1).data[0];
    if(red(160)>100 || red(1200)<180) throw Error('Air crosses wall '+[red(160),red(1200)]);
    for(const key of ['bronchus','bronchiole','surfactant','airBarrier','airwayLining'])
      if(anatomySections.topics.has(key)) throw Error('Detached airway section '+key);
  },hash);
});

test('human sections keep their position through the molecular example and back',
  {skip:!chromium && 'requires playwright-core',timeout:22000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:766},reducedMotion:'reduce'});
  await page.goto(atlasURL+'#leaf/locate-anatomy');
  await page.waitForSelector('#loading',{state:'hidden',timeout:5000});
  await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);c.resize(390,766);
    const canvas=document.createElement('canvas');canvas.width=c.w;canvas.height=c.h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const zoom=span=>Math.log10(c.base*c.w/span);
    const current=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    const site=scene.globe.models.block.frame(.25);
    for(const {x,y,dx,dy,levels,material} of anatomySections.routes) {
      const centre={...onPicnic(x+dx/1000,y+dy/1000),site};
      c.place(centre,c.middle,zoom(.25));
      for(const {radius,key} of levels) {
        c.move(c.centre,c.middle,zoom(radius*2.6e-6));
        const host=scene.context(c,current());
        if(host.topic!==key) throw Error('Wrong section '+[x,y,key,host.topic]);
        draw.drawTo(g,c.viewport,1);
        const cols=new Set();
        const data=g.getImageData(52,245,286,276).data;
        for(let i=0;i<data.length;i+=156) cols.add(data[i]*65536+data[i+1]*256+data[i+2]);
        if(cols.size<3) throw Error('Flat section '+key);
      }
      c.move(c.centre,c.middle,zoom(1e-9));
      const hit=current(),el=atomSymbol(hit);
      if(!el || !fieldArticle(hit)?.short) throw Error('Missing atom '+[material,x,y,hit.topic]);
      if(material==='T44' && el!=='I') throw Error('Missed iodine');
      if(material==='apatite' && el!=='Ca') throw Error('Missed calcium');
      if((material==='lipid' || material==='dna') && el!=='P') throw Error('Missed phosphate');
      draw.drawTo(g,c.viewport,1);
      const rgba=g.getImageData(195,383,1,1).data;
      if(rgba[0]+rgba[1]+rgba[2]<160) throw Error('Blank atomic projection '+[material,x,y]);
      c.move(c.centre,c.middle,zoom(1e-13));
      if(c.centre.site.atom?.symbol!==el) throw Error('Wrong atom on approach '+[material,x,y]);
      const copy=atlasLocation.restore(scene,1050,760,atlasLocation.parse(atlasLocation.link(c),scene));
      if(copy?.centre.site.atom?.symbol!==el) throw Error('Wrong restored atom '+material);
      c.move(c.centre,c.middle,zoom(levels[0].radius*2.6e-6));
      if(scene.context(c,current()).topic!==levels[0].key) throw Error('Lost specimen '+material);
    }
  });
});

test('anatomy plan links marked Atoms reach an atom by centred zoom',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:766},reducedMotion:'reduce'});
  await page.goto(pathToFileURL(__dirname+'/../docs/anatomy.html').href);
  const routes=await page.locator('article:has(.atoms)').evaluateAll(rows=>
    rows.map(row=>row.querySelector('a').hash.split('locate-')[1]));
  assert.ok(routes.length);
  assert.equal(new Set(routes).size,routes.length);
  const search=page.getByRole('searchbox');
  await search.fill('thyroid iodine');
  assert.equal(await page.locator('article a').innerText(),'Thyroid');
  await search.fill('zzz');
  assert.equal(await page.locator('article').count(),0);
  await search.fill('');
  assert.equal(await page.locator('article').count(),routes.length);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(atlasURL+'#leaf/locate-anatomy');
  await page.waitForSelector('#loading',{state:'hidden',timeout:5000});
  await page.evaluate(keys=>{
    const {scene}=liveAtlas;
    for(const key of keys) {
      const c=new Camera(scene);c.resize(390,766);
      const entry=atlasIndex.find(e=>e.topic===key);
      if(!entry) throw Error('Missing anatomy link '+key);
      const {target,pixel}=entry.view(scene,c);
      c.place(target,c.middle,Math.log10(c.base/pixel));
      const approach=span=>c.move(c.centre,c.middle,Math.log10(c.base*c.w/span));
      for(let span=c.pixel*c.w;span>1e-9;span/=2) approach(span);
      approach(1e-9);
      const symbol=atomSymbol(scene.inspect(c.centre,scene.stage(c.pixel,c.centre)));
      approach(1e-13);
      if(!symbol || symbol!==c.centre.site.atom?.symbol) throw Error('Lost atom from '+key);
      const f=c.centre.site.focus;
      if(Math.abs(f.x-c.centre.x)>c.pixel*c.w/2 || Math.abs(f.y-c.centre.y)>c.pixel*c.h/2)
        throw Error('Nucleus outside view from '+key);
      if(['leftVentricle','redPulp','thyroidCapillary'].includes(key) && symbol!=='Fe')
        throw Error('Missed haem iron in '+key);
      if(key==='dentine' && symbol!=='O') throw Error('Missed water in dentine');
    }
  },routes);
});

test('off-centre marrow droplets, water and repeated membrane heads survive zoom and restore',
  {skip:!chromium && 'requires playwright-core',timeout:16000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto(atlasURL+'#leaf/locate-marrowFat');
  await page.waitForSelector('#loading',{state:'hidden',timeout:5000});
  await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,site=scene.globe.models.block.frame(.25);
    for(const [w,h,dpr] of [[390,766,2],[1100,720,1]]) {
      const c=new Camera(scene);c.resize(w,h);
      const canvas=document.createElement('canvas');canvas.width=w*dpr;canvas.height=h*dpr;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      const zoom=span=>Math.log10(c.base*Math.min(w,h)/span);
      const approach=span=>c.move(c.centre,c.middle,zoom(span));
      const hit=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
      const start=(x,y)=>c.place({...onPicnic(x,y),site},c.middle,zoom(.02));
      const oxygen=water.molecules[0];
      const membrane=anatomySections.topics.get('cellBilayer');
    const nucleusY=149+(31+((terrain.hash(0,0)>>6)&15)*.25)*.001;
    start(134,nucleusY);approach(5e-9);
    if(scene.context(c,hit()).topic!=='lymphChromatin') throw Error('Missed flattened marrow nucleus');
    approach(1e-9);
    const dna=atomSymbol(hit());
    approach(1e-13);
    if(!dna || c.centre.site.atom?.symbol!==dna) throw Error('Lost marrow DNA atom');
      // Five repeat tiles into the shaft, then 4000 molecular repeats
      // along the droplet. In the gap choose an exposed water oxygen.
      for(const [x,y,topic,el] of [
        [137.2114,149,'fatDrop','C'],[130.7886,149,'fatDrop','C'],
        [134+(675000*water.size+oxygen.x)*1e-6,149+oxygen.y*1e-6,'water','O'],
        [membrane.x-.000012,membrane.y,'cellBilayer','P'],
        // A phosphorus less than 0.2 nm inside the 21 nm window.
        [membrane.x+(20.8+.05*Math.sin(-4))*1e-6,membrane.y+.05*Math.sin(-4)*1e-6,'cellBilayer','P']
      ]) {
        start(x,y);
        for(let span=.01;span>1e-9;span/=4) approach(span);
        approach(1e-9);
        if(atomSymbol(hit())!==el) throw Error('Missing '+[x,y,el,hit().topic]);
        draw.drawTo(g,c.viewport,dpr);
        const rgba=g.getImageData(w*dpr/2,h*dpr/2,1,1).data;
        if(rgba[0]+rgba[1]+rgba[2]<160) throw Error('Blank '+topic);
        approach(1e-13);
        const copy=atlasLocation.restore(scene,h,w,atlasLocation.parse(atlasLocation.link(c),scene));
        if(copy?.centre.site.atom?.symbol!==el) throw Error('Lost '+el);
        approach(topic==='fatDrop'?55e-6:5e-9);
        if(scene.context(c,hit()).topic!==topic) throw Error('Lost '+[topic,hit().topic]);
      }
    }
  });
});


test('off-centre tissue in every section and anatomy route resolves nearby atoms',
  {skip:!chromium && 'requires playwright-core',timeout:30000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto(pathToFileURL(__dirname+'/../docs/anatomy.html').href);
  const routes=await page.locator('article:has(.atoms)').evaluateAll(rows=>
    rows.map(row=>row.querySelector('a').hash.split('locate-')[1]));
  assert.ok(routes.length);
  await page.goto(atlasURL+'#leaf/locate-anatomy');
  await page.waitForSelector('#loading',{state:'hidden',timeout:5000});
  await page.evaluate(keys=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);c.resize(320,480);
    const canvas=document.createElement('canvas');canvas.width=c.w;canvas.height=c.h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const block=scene.globe.models.block,site=block.frame(.25);
    const zoom=s=>Math.log10(c.base*c.w/s);
    const hit=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    function check(name,point,span) {
      c.place(point,c.middle,zoom(span));
      for(let w=span/7;w>5e-9;w/=7) c.move(c.centre,c.middle,zoom(w));
      c.move(c.centre,c.middle,zoom(5e-9));
      if(c.pixel*c.w>5.01e-9) throw Error('Stopped early at '+name);
      draw.drawTo(g,c.viewport,1);
      const bytes=g.getImageData(0,0,c.w,c.h).data;
      let min=255,max=0;
      for(let i=0;i<bytes.length;i+=516) {min=Math.min(min,bytes[i]);max=Math.max(max,bytes[i]);}
      if(max-min<15) throw Error('Blank molecular field at '+name);
      // The exact centre may be between molecules. Look within 1.56 nm
      // for an exposed atom, then follow that atom without snapping.
      for(let n=0;n<800;n++) {
        const angle=n*2.4,r=Math.sqrt(n)*.055e-9;
        const q={...c.centre,x:c.centre.x+r*Math.cos(angle),y:c.centre.y+r*Math.sin(angle)};
        const d=block.inspect(q,1e-12).offsetAtom;
        if(!d) continue;
        c.move({...q,x:q.x+d.x,y:q.y+d.y},c.middle,zoom(1e-9));
        const el=atomSymbol(hit());
        c.move(c.centre,c.middle,zoom(1e-13));
        if(!el || c.centre.site.atom?.symbol!==el) throw Error('Lost atom at '+name);
        return;
      }
      throw Error('No atom near '+name+' in '+hit().topic);
    }
    for(const x of [-235,-226,248,254]) {
      const q=onPicnic(x,-387);
      const lumen=block.inspect({...q,site:block.frame(22e-6,site)},60e-9);
      if(!['redCell','plasma'].includes(lumen.topic)) throw Error('Missed arm blood '+[x,lumen.topic]);
    }
    // The same thyroid section continues past the 380 µm window.
    // Probe the bookmarked follicle and one full repeat away.
    for(const x of [0,8*186]) for(const [dx,expected] of [
      [55,'thyroxine'],[65.5,'cellBilayer'],[72,'lymphChromatin'],[77,'water'],[90,'collagenFibril']
    ]) {
      const q=onPicnic(-11+(x+dx)/1000,-628);
      const hit=block.inspect({...q,site:block.frame(4e-9,site)},12e-12);
      if(hit.topic!==expected) throw Error('Wrong follicle material '+[x,dx,expected,hit.topic]);
      if(x) check('thyroid/'+dx,{...q,site},240e-6);
    }
    // An opening, its rim, and the surrounding tissue are different
    // targets. Offsets are in µm from each named channel centre.
    for(const [name,x,y,expected] of [
      ['dentine',0,0,'water'],['dentine',1,0,'apatite'],
      ['redPulp',0,0,'haem'],['redPulp',25,0,'lymphChromatin'],
      ['thyroidCapillary',0,0,'haem'],['thyroidCapillary',6.6,0,'lymphChromatin'],
      ['thyroidCapillary',11,0,'collagenFibril']
    ]) {
      const t=anatomySections.topics.get(name);
      const p=onPicnic(t.x+x/1000,t.y+y/1000);
      const hit=block.inspect({...p,site:block.frame(4e-9,site)},12e-12);
      if(hit.topic!==expected) throw Error('Wrong channel material '+[name,x,y,expected,hit.topic]);
    }
    // Points in the original drawing units. Check both sides of
    // boundaries independently of the molecular density test.
    for(const [name,x,y,expected] of [
      ['veinValve',0,1,'collagenFibril'],['veinValve',0,60,'haemoglobin'],
      ['rodLayer',0,15,'rhodopsin'],['colloid',83.6,0,'lymphChromatin'],
      ['toothSection',0,6,'apatite'],['toothSection',0,50,'water'],
      ['bile',30,0,'cholesterol'],['whitePulp',53,-26,'haemoglobin'],
      ['greyMatter',-3,6,'water'],['greyMatter',-1,6,'microtubule'],
      ['greyMatter',4,6.2,'cellBilayer'],['greyMatter',0,6.6,'lymphChromatin'],
      ['neuron',-17,37,'lymphChromatin'],['neuron',11,-24,'microtubule'],
      ['synapse',10,-1,'cellBilayer'],['synapse',0,27,'water'],
      ['rodDiscs',10,7.6,'cellBilayer'],['rodDiscs',10,7.98,'water'],
      ['stereocilium',3.74,30,'stereocilium'],['stereocilium',1.87,30,'water'],
      ['intestinalVillus',5.4,32,'water'],['intestinalVillus',-32,-51,'water'],
      ['intestinalVillus',10.7,5,'lymphChromatin'],['gastricPit',2.3,-24,'water'],
      ['colonLining',15,30,'water'],['colonLining',19.8,12,'lymphChromatin'],
      ['parietalCell',4,15,'water'],['parietalCell',1.25,9,'gastricPump'],
      ['islet',44,0,'water'],['islet',52,0,'lymphChromatin'],
      ['betaCell',32,2,'lymphChromatin'],['betaCell',64.8,0,'cellBilayer'],
      ['nerveFibre',-40,0,'water'],['nerveFibre',-40,43,'cellBilayer'],
      ['collectingDuct',29,0,'urea'],['collectingDuct',39,0,'lymphChromatin'],
      ['aquaporin2',6,0,'water'],['aquaporin2',18,0,'cellBilayer'],
      ['myosinHead',0,0,'myosinHead'],['myosinHead',45,0,'myosin'],
      ['hairCell',46,57,'lymphChromatin'],['hairCell',46,0,'smoothActin']
    ]) {
      const t=anatomySections.topics.get(name);
      const at=onPicnic(t.x+x*t.radius/1e5,t.y+y*t.radius/1e5);
      const hit=block.inspect({...at,site:block.frame(4e-9,site)},12e-12);
      if(hit.topic!==expected) throw Error('Wrong material '+[name,x,y,expected,hit.topic]);
    }
    for(const {root,x,y,dx,dy,levels} of anatomySections.routes) for(const {key,radius} of levels) {
      const point=onPicnic(x+(dx+.55*radius)/1000,y+(dy-.28*radius)/1000);
      check(root+'/'+key,{...point,site},radius*2.6e-6);
    }
    for(const key of keys) {
      const {target,pixel}=atlasIndex.find(e=>e.topic===key).view(scene,c);
      c.place(target,c.middle,Math.log10(c.base/pixel));
      check(key,c.world({x:c.w*.57,y:c.h*.46}),c.pixel*c.w);
    }
  },routes);
});

test('off-centre renal loops, filtrate and neighbouring bone canals keep their material',
  {skip:!chromium && 'requires playwright-core',timeout:15000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({reducedMotion:'reduce'});
  await page.goto(atlasURL+'#leaf/locate-kidney');
  await page.waitForSelector('#loading',{state:'hidden',timeout:5000});
  await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene);c.resize(320,480);
    const canvas=document.createElement('canvas');canvas.width=c.w;canvas.height=c.h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const site=scene.globe.models.block.frame(.25),zoom=s=>Math.log10(c.base*c.w/s);
    const hit=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    const at=(x,y)=>({...onPicnic(x,y),site});
    function check(point,fluid) {
      c.place(point,c.middle,zoom(390e-6));
      c.move(c.centre,c.middle,zoom(22e-6));
      const topic=hit().topic;
      if(fluid==='blood' ? !['redCell','plasma'].includes(topic) : topic!==fluid)
        throw Error('Wrong lumen '+[point.x,point.y,fluid,topic]);
      draw.drawTo(g,c.viewport,1);
      const [red,green]=g.getImageData(c.w/2,c.h/2,1,1).data;
      if(fluid!=='blood' ? green<185 : topic==='redCell'?red<green+45:green<130)
        throw Error('Lumen colour '+[point.x,point.y,topic,red,green]);
      c.move(c.centre,c.middle,zoom(13e-9));
      const material=scene.context(c,hit()).topic;
      if(material!==(topic==='redCell'?'haemoglobin':'water'))
        throw Error('Lost material '+[point.x,point.y,topic,material]);
    }
    // The projected loops must leave the pale capsule visible between
    // blood and the adjacent tubules, even while the red cells resolve.
    c.place(at(118,-269.936),c.middle,zoom(100e-6));
    draw.drawTo(g,c.viewport,1);
    const [red,green]=g.getImageData(c.w/2,c.h/2+134,1,1).data;
    if(red<220 || green<210) throw Error('Blood outside the glomerulus');
    for(const [x,y] of [[-56,-45],[38,-34],[52,21],[-145,16],[10,64],[-44,21]])
      check(at(118+x*.001,-270+y*.001),'blood');
    const shift=terrain.hash(1,0);
    check(at(118+.001*(680+shift%119+38),-270+.001*((shift>>8)%117-34)),'blood');
    check(at(-175-.038,-258-.034),'blood');
    check(at(118.142,-270),'renalTubule');
    check(at(118.157,-270),'renalTubule');
    check(at(118-.105,-270),'bowmanCapsule');
    for(const i of [-2,1,3]) {
      const h=terrain.hash(i,0);
      check(at(125+.001*(250*i+(h&31)-16),149+.001*(((h>>5)&31)-16)),'blood');
    }
  });
});

test('midrib transport and mesophyll sections keep the same material through nuclear zoom',
  {skip:!chromium && 'requires playwright-core',timeout:18000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(atlasURL+'#leaf/locate-vascularBundle');
  await page.waitForFunction(()=>liveAtlas.draw);
  await page.evaluate(()=>{
    const {scene,draw}=liveAtlas,c=new Camera(scene),canvas=document.createElement('canvas');
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const topic=()=>scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
    const at=(target,px)=>c.place(target,c.middle,Math.log10(c.base/px));
    const get=key=>atlasIndex.find(e=>e.topic===key).view(scene,c);
    for(const [w,h,dpr] of [[390,720,2],[960,720,1]]) {
      c.resize(w,h);canvas.width=w*dpr;canvas.height=h*dpr;
      for(const [key,atom] of [['midrib','O'],['vascularBundle','O'],['xylem','O'],['phloem','O'],
        ['sucrose','O'],['companionCell','O'],['mesophyll','Mg'],['leafAir','C']]) {
        const {target,pixel}=get(key);
        at(target,pixel);
        for(let px=pixel;px>2.6e-12;px/=5) c.move(c.centre,c.middle,Math.log10(c.base/px));
        c.move(c.centre,c.middle,Math.log10(c.base/2.6e-12));
        const hit=topic();
        if(atomSymbol(hit)!==atom || !hit.offsetAtom || Math.hypot(hit.offsetAtom.x,hit.offsetAtom.y)>1e-14)
          throw Error('Missed '+[key,atom,hit.topic]);
        if(key==='leafAir' && hit.topic!=='gasCO2') throw Error('Lost carbon dioxide');
        if(key==='phloem' && hit.hostTopic!=='sucrose') throw Error('Lost sucrose');
        draw.drawTo(g,c.viewport,dpr);
        c.move(c.centre,c.middle,Math.log10(c.base*Math.min(w,h)/1e-13));
        if(c.centre.site.atom?.symbol!==atom) throw Error('Wrong nucleus in '+key);
        c.move(c.centre,c.middle,Math.log10(c.base/pixel));
        const back=get(key);
        if(Math.hypot(c.centre.x-back.target.x,c.centre.y-back.target.y)>1e-12)
          throw Error('Moved on return from '+key);
      }
      const {target}=get('xylem');
      for(const [x,y,expected] of [[0,0,'xylem'],[24,0,'woodWall'],[0,52,'phloem'],
        [14.8,48,'companionCell'],[14.8,53.6,'nucleus'],[0,132,'elongated']]) {
        at({x:target.x+x*1e-6,y:target.y+y*1e-6},70e-9);
        if(topic().topic!==expected) throw Error('Incorrect midrib section '+[x,y,topic().topic]);
        draw.drawTo(g,c.viewport,dpr);
        const [r,green,b]=g.getImageData(w*dpr/2,h*dpr/2,1,1).data;
        if(expected==='xylem' && green<=r || expected==='phloem' && r<=b)
          throw Error('Transport tissues have swapped colours');
      }
    }
    const {models,tree:site}=scene.globe;
    const o=models.tree.pick({x:0,y:0}).o;
    for(const key of ['mesophyll','phloem']) {
      const {target}=get(key);
      const p={...o.pose.world(target.x,target.y),site};
      if(models.tree.pick(p).o!==o) throw Error('Covered leaf section '+key);
      at(p,2.6e-12);
      if(atomSymbol(topic())!==(key==='mesophyll'?'Mg':'O')) throw Error('Lost rotated '+key);
      draw.drawTo(g,c.viewport,1);
    }
  });
});

test('card zoom keeps the chosen atom, including a partially covered oxygen',
  {skip:!chromium && 'requires playwright-core',timeout:14000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  page.setDefaultTimeout(3000);
  await page.goto(atlasURL+'#leaf/locate-waterH');
  await page.waitForSelector('#loading',{state:'hidden'});
  // Select a hydrogen label away from the screen centre.
  await page.waitForSelector('#labels text:text-is("Hydrogen")');
  const box=await page.locator('#labels text:text-is("Hydrogen")').first().boundingBox();
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await page.click('#closer');
  await page.waitForSelector('#closer:has-text("Explore atom")');
  for(let i=0;i<3;i++) {
    await page.click('#closer');
    await page.waitForSelector('#stage span:text-is("Hydrogen-1 atom")');
    assert.equal(await page.textContent('#material'),'Atomic nucleus');
    assert.ok(await page.isHidden('#centre-nucleus'));
  }
  assert.match(await page.textContent('#description'),/single proton/);
  await page.evaluate(()=>{
    const s=liveAtlas.scene,c=new Camera(s);c.resize(1280,800);
    // In the pore, the exposed edge belongs to O₂ but its centre lies behind N₂.
    const q={x:s.centre.x+10.34538435e-9,y:s.centre.y+45.09890253e-9};
    c.place(q,c.middle,s.maxZoom);
    const at=p=>s.inspect(p,s.stage(c.pixel,p));
    const hit=at(c.centre),d=hit.offsetAtom;
    if(hit.element!=='O' || at({...q,x:q.x+d.x,y:q.y+d.y}).element!=='N') throw Error('Overlap moved');
    c.move(s.atomic.target(c.centre),c.middle,s.maxZoom+.4);
    if(c.centre.site.atom.symbol!=='O' || at(c.centre).topic!=='atomicNucleus') throw Error('Lost oxygen');
    const saved=atlasLocation.parse(atlasLocation.link(c),s);
    const restored=atlasLocation.restore(s,c.w,c.h,saved);
    if(restored.centre.site.atom.symbol!=='O') throw Error('Shared view lost oxygen');
  });
});

test('vein links reveal transport tissue and empty air views explain how to continue',
  {skip:!chromium && 'requires playwright-core',timeout:14000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:390,height:800},hasTouch:true,reducedMotion:'reduce'});
  page.setDefaultTimeout(3000);
  for(const key of ['vein','midrib']) {
    await page.goto(atlasURL+'#leaf/locate-'+key);
    await page.waitForFunction(k=>document.querySelector('#point').title.toLowerCase()===k,key);
    await inspectPoint(page);
    if(key==='midrib') await page.tap('#read-more');
    await page.tap((key==='midrib'?'#reading':'#inspect')+' .leaf-section');
    await page.waitForSelector('#stage span:text-is("Vascular bundle")');
    assert.ok(await page.isHidden('dialog'));
  }
  for(const [key,name,medium] of [['pore','Stomatal pore','Air'],['alveolus','Alveolus','Air'],['xylem','Xylem vessel','Water']]) {
    await page.goto(atlasURL+'#leaf/locate-'+key);
    await page.waitForFunction(n=>document.querySelector('#point').title===n,name);
    for(let i=0;i<2;i++) {
      await inspectPoint(page);
      await page.tap('#closer');
    }
    await page.waitForSelector('#zoom-hint');
    assert.ok((await page.textContent('#zoom-hint')).startsWith(medium));
    for(let i=0;i<3;i++) {
      await inspectPoint(page);
      await page.tap('#closer');
    }
    await page.waitForSelector('#zoom-hint',{state:'hidden'});
  }
});

test('the shared quadriceps view draws many myosin heads without a giant path',
  {skip:!chromium && 'requires playwright-core',timeout:12000},async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const hash='#view/1/0.0000025240793327191404,7.028406799307547,5.764869555198679/block,241075.45132755768,229484.86441530043';
  await page.goto(atlasURL+hash);
  await page.waitForSelector('#stage span:text-is("Sarcomere")',{timeout:5000});
  await page.evaluate(hash=>{
    const {scene,draw}=liveAtlas;
    const c=atlasLocation.restore(scene,innerWidth,innerHeight,atlasLocation.parse(hash,scene));
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
    const arc=Path2D.prototype.arc;
    let count=0;
    Path2D.prototype.arc=function(...args) {count++;return arc.apply(this,args);};
    try {
      for(const [dpr,pixel] of [[1,c.pixel],[2,7.9e-9],[1,3.94e-9]]) {
        canvas.width=dpr*c.w;canvas.height=dpr*c.h;
        c.move(c.centre,c.middle,Math.log10(c.base/pixel));
        count=0;
        draw.drawTo(g,c.viewport,dpr);
        if(count>1000) throw Error('Rebuilt '+count+' arcs for repeating myosin heads');
        const colors=new Set(g.getImageData(canvas.width/2,0,1,canvas.height).data);
        if(colors.size<5) throw Error('Flat muscle drawing');
      }
    } finally {Path2D.prototype.arc=arc;}
  },hash);
});

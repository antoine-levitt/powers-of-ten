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
  await page.click('#home');
  await page.mouse.click(600,400);
  assert.equal(await pick(),'Stomatal pore');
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
  const rgb=await page.evaluate(()=>Array.from(view.getContext('2d').getImageData(600,400,1,1).data));
  assert.notDeepEqual(rgb,[16,37,54,255]);
  await select('print');
  assert.equal(await page.inputValue('#zoom'),'3');
  await select('leaf');
  assert.equal(await page.inputValue('#zoom'),'0');
  assert.deepEqual(errors,[]);
});

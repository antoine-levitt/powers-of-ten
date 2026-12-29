// Capture reference frames outside the checkout. Supply a second directory
// to compare against a previous run with the same browser and assets.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const [out,base,...only]=process.argv.slice(2);
if(!out || base && path.resolve(out)===path.resolve(base))
  throw Error('Usage: node journeys.cjs OUTPUT [REFERENCE|-] [ROUTE ...]');
// Start at a topic or [longitude, latitude]. Subsequent entries are
// metres per CSS pixel or a pan by a fraction of the viewport.
// Reproducible off-centre paths catch gaps that a search landing misses.
function wander(topic,pixel,seed) {
  const steps=[topic,pixel];
  for(let i=0;i<8;i++) {
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    steps.push([((seed&255)-128)/700,((seed>>>8&255)-128)/900],pixel/=2.4);
  }
  return steps;
}
const routes={
  heartWalk:wander('myocardium',2e-6,256),
  lungWalk:wander('capillary',4e-7,313),
  kidneyWalk:wander('glomerulus',9e-7,804),
  skin:['handBack',.00021,.000013,1e-6,1.3e-7,1e-8,6e-10,7e-11,1e-11,1e-12],
  hair:['hair',2e-6,5e-7,1.3e-7,1e-8,6e-10,7e-11,1e-11,1e-12],
  nail:['fingernail',4e-5,1.6e-6,2.4e-7,1.5e-8,2e-10,3e-11,1e-12],
  weave:['fabric',.002,.00029,.000085,.000022,.000006,.000001,1.3e-7,1e-8,1e-10],
  stroma:['#view/1/5.04139599566583e-8,-1.3466922071700451,-0.1437607045218033/grove,-9193187.103800649,159021.27718806054',5e-8,3e-9,8e-10,1.3e-10,5e-11,1e-11],
  lawn:['grass',.00026,.000066,.000025,.000014,.000006,.000002,.0000004,8e-8,2e-8,2e-9,1e-10,1e-11,1e-16],
  mossTip:['#view/1/0.00019950876406910498,0.13506478838142008,-0.36563756241873924/grove,295400.5529883851,-70614.75137067793',7e-6,3e-6,1e-6,5.1156e-7,1e-7,3e-8],
  junction:['#view/1/17.04887081950538,14.41432322972844,12.860051842960175/block,389425.4513275577,240872.86441530043',.21,.11,.08,.04372,.02,.008,.001],
  meadow:['#view/1/2.2483177953033207,0.5601659799364808,-0.4929847000863205/meadow,223780.77428570655,431994.8314271616',.024,.015,.01,.005765,.004,.002,.001,.0005,.00015],
  nucleoid:['#view/1/6.416466329366818e-8,0.5852589233205068,-0.344268195723164/meadow,223780.77428570655,431994.8314271616',3e-9,1.3e-9,6e-10,3.3e-10,1.645e-10,8e-11,4e-11,1.9e-11,1e-11],
  acornWalk:wander('starch',2e-6,184),
  woodWalk:wander('pit',1e-6,407),
  mossWalk:wander('mossCell',4e-6,142),
  soilWalk:wander('film',4e-7,588),
  rockWalk:wander('quartz',2e-6,911),
  leafWalk:wander('chloroplast',6e-7,96),
  touch:['sweatPore',.0036,.00051,.000045,5e-6,9e-7,1.3e-7,2e-8,1.5e-9,1.2e-10,1e-12,1e-13,1e-17],
  crystal:['ringIce',.02,.004,.002,.00027,.00004,5e-6,9e-7,1.3e-7,2e-8,1.5e-9,1.2e-10,1e-11,1e-12,1e-13,1e-17],
  europa:['europa',2.55e10,8e7,1.1e7,3e6,1e6,7e4,1e4],
  orbits:['solar',2.7e10,6e9,1.4e9,3e8,5e7,4.7e6],
  rings:['rings',1e6,140000,8200,510,37,2,.48,.12,.026,.008],
  house:['house',.065,.047,.042,.034,.022,.005,.001,.00011,1e-6,1e-10,1e-12],
  magnesium:['pigmentMg',2.5e-12,6.8e-13,1.5e-13,2e-15,4e-17,1e-12],
  hydrogen:['waterH',2.5e-12,6.8e-13,1.5e-13,2e-15,8e-18,1e-12],
  coast:[[3.35,36.86],700,470,250,145,135,80,250],
  swell:[[-36,38],250,40,16,8,2,.4,.06],
  dunes:[[4,24],250,85,34,16,12,8,3,1],
  earth:['earth',35000,120,1,.002,.00015,1e-6,1.4e-7,1.8e-9,1e-12],
  farm:['farm',39,.12,.0062,.0007,.00003,1e-7,1e-12],
  grove:['woodland',2,.009,.001,.012,[.8,-.05],.001,.00002,1e-8],
  rainforest:['evergreen',1.8,.11,.029,.008,.003,.0007,.00009,1e-5,1e-6,1e-7,1e-9,1e-12],
  pine:['needleleaf',.105,.013,.005,.002,.00065,.00012,.000018,1e-6,1e-8,5e-11,9e-12,1e-12,1e-17],
  meadowGrass:['#view/1/0.004,0.37230000004305086,0.37699999974299286/meadow,8809532.427214818,8276238.420873813',.00021,.000044,.000015,.000008,.000005,.000001,1e-7,1e-8,1e-10,1e-12,1e-16],
  cone:['cone',.00027,45e-6,19e-6,10e-6,4e-6,8e-9,6e-11],
  city:['city',1.1,.07,.008,.00064,.00012,5e-6,4e-10,1e-12],
  road:['road',16,6,2,.52,.13,.016,.0015,.00012,5e-6,4e-10,1e-12],
  desert:['desert',1.3,.04,.00095,3.7e-6,2e-7,2e-9,1e-12],
  alpine:['outcrop',37,3,.04,.002,2e-5,6e-6,1e-7,2e-9,1e-11,1e-13,1e-17],
  ocean:['sea',.11,.00015,12e-6,1e-7,1e-8,.019e-9,1e-12],
  shore:['shore',.083,.0003,5.2e-6,1e-7,1e-9,3.8e-12]
};

for(const name of only) if(!Object.hasOwn(routes,name))
  throw Error('Unknown route '+name+'. Available routes: '+Object.keys(routes).join(', '));

async function run(browser) {
  fs.mkdirSync(out,{recursive:true});
  const reference=base && base!=='-' && JSON.parse(fs.readFileSync(path.join(base,'frames.json')));
  const page=await browser.newPage({viewport:{width:390,height:720},reducedMotion:'reduce'});
  const errors=[],frames={},profile={};
  page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
  const url=pathToFileURL(path.join(__dirname,'../atlas.html')).href;
  await page.goto(url+'?renderer=canvas#leaf');
  await page.waitForSelector('#loading',{state:'hidden',timeout:8000});
  await page.evaluate(profile=>{
    // Wait for the decodes requested by this frame, including the first
    // use of an image plate. Never compare a preview to a settled frame.
    const pending=new Set(),load=loadImage;
    loadImage=(...args)=>{
      const job=load(...args);
      pending.add(job);
      job.then(()=>pending.delete(job),()=>pending.delete(job));
      return job;
    };
    const {scene,draw}=liveAtlas;
    const canvas=document.createElement('canvas');
    canvas.width=390;canvas.height=720;
    const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    let c;
    window.capture=async(topic,step,baseline)=>{
      if(topic) {
        c=new Camera(scene);c.resize(canvas.width,canvas.height);
        const target=Array.isArray(topic) ? scene.globe.position(...topic)
          : topic.startsWith('#view/') ? atlasLocation.restore(scene,c.w,c.h,atlasLocation.parse(topic,scene)).centre
          : atlasIndex.find(e=>e.topic===topic).view(scene,c).target;
        c.place(target,c.middle,Math.log10(c.base/step));
      } else if(Array.isArray(step)) {
        const p=c.world({x:c.middle.x+step[0]*c.w,y:c.middle.y+step[1]*c.h});
        c.place(p,c.middle,c.z);
      } else c.place(c.centre,c.middle,Math.log10(c.base/step));
      const start=performance.now();
      for(let attempt=0;;attempt++) {
        g.save();draw.drawTo(g,c.viewport,1);g.restore();
        if(!pending.size) break;
        if(attempt>=4) throw Error('Unsettled capture');
        await Promise.all(pending);
      }
      const hit=scene.inspect(c.centre,scene.stage(c.pixel,c.centre));
      const context=scene.context(c,hit);
      const info=[context.topic,hit.topic,sceneTrail(scene,context,hit)];
      // Keep encoding and browser automation outside the timing.
      // A one-pixel read forces a synchronous Canvas 2D finish. Settled
      // captures deliberately bypass the interactive preview scheduler.
      const timings=[];
      if(profile) {
        g.getImageData(0,0,1,1);
        timings.push(performance.now()-start);
        for(let i=0;i<3;i++) {
          const begin=performance.now();
          g.save();draw.drawTo(g,c.viewport,1);g.restore();
          g.getImageData(0,0,1,1);
          timings.push(performance.now()-begin);
        }
      }
      const png=canvas.toDataURL().split(',')[1];
      let delta=0;
      if(baseline) {
        const previous=new Image();
        previous.src='data:image/png;base64,'+baseline;
        await previous.decode();
        const get=()=>g.getImageData(0,0,c.w,c.h).data;
        const a=get();
        g.drawImage(previous,0,0);
        const b=get();
        for(let i=0;i<a.length;i++) delta+=Math.abs(a[i]-b[i]);
        delta/=a.length;
      }
      const detail=profile && {span:c.w*c.pixel,view:atlasLocation.link(c),
        first:timings[0],warm:timings.slice(1).sort((a,b)=>a-b)[1]};
      return {info,png,delta,detail};
    };
  },!!process.env.ATLAS_PROFILE);
  for(const name of only.length?only:Object.keys(routes)) {
    const [topic,...steps]=routes[name];
    let worst=0;
    for(const [i,step] of steps.entries()) {
      const key=name+'-'+i,file=key+'.png';
      const previous=reference && fs.readFileSync(path.join(base,file),'base64');
      const result=await page.evaluate(args=>window.capture(...args),[i?null:topic,step,previous]);
      fs.writeFileSync(path.join(out,file),Buffer.from(result.png,'base64'));
      frames[key]=result.info;
      if(result.detail) profile[key]=result.detail;
      worst=Math.max(worst,result.delta);
      if(reference && (result.delta>.5 || JSON.stringify(reference[key])!==JSON.stringify(result.info)))
        errors.push({key,change:result.delta,before:reference[key],after:result.info});
    }
    console.log(name,steps.length,reference?'max mean channel change '+worst.toFixed(3):'captured');
  }
  fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify(frames,null,2));
  if(process.env.ATLAS_PROFILE) fs.writeFileSync(path.join(out,'profile.json'),JSON.stringify(profile,null,2));
  if(errors.length) throw Error(JSON.stringify(errors));
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/google-chrome'});
  try {await run(browser);} finally {await browser.close();}
})().catch(error=>{console.error(error.message.slice(0,1800));process.exitCode=1;});

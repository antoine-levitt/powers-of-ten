// Run with node --test tests/atlas.test.cjs. Only the models are needed here.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = ['src/engine/camera.js','src/engine/detail.js','src/molecular/air.js','src/molecular/water.js','src/engine/regions.js','assets/molecules/lhcii-data.js','src/molecular/antenna.js'].map(file=>fs.readFileSync(__dirname+'/../'+file,'utf8')).join('\n');
const {Camera,air,water,iceWater,placement,modelCoverage,antennaField} = vm.runInNewContext(source+'\n;({Camera,air,water,iceWater,placement,modelCoverage,antennaField})');
test('cached detail never enlarges a reduction when a sharper source is available',()=>{
  const canvas=()=>({getContext:()=>({drawImage(){}})});
  const sample=vm.runInNewContext(source+'\n;filteredImage',{document:{createElement:canvas}})({width:511,height:703});
  for(const width of [127.7,210,270,500,67,4.1,129,431]) {
    const image=sample(width);
    assert.ok(image.width>=width && image.width<2*width+1);
  }
  assert.equal(sample(800).width,511);
  assert.equal(sample(120),sample(123));
});

test('picking is lazy and returning from a close view reuses the same overview',()=>{
  const canvas=()=>({getContext:()=>({drawImage(){}})});
  const make=vm.runInNewContext(source+'\n;sampledDrawing',{document:{createElement:canvas}});
  const draws=[];
  const sample=make(1024,(_,n)=>draws.push(n),256,1.5);
  assert.deepEqual(draws,[]);
  const image=sample(100);
  assert.equal(image.height,192);
  assert.deepEqual(draws,[256]);
  assert.equal(sample(480).width,512);
  assert.equal(sample(100),image);
  assert.deepEqual(draws,[256,1024]);
});

test('pinching about a moving midpoint preserves the selected world point',()=>{
  const camera = new Camera({width:.04,height:.08,focus:.02,maxZoom:8});
  camera.resize(390,844);
  const anchor = camera.world({x:155,y:350});
  const pointer = {x:170,y:360};
  const initial = camera.pixel;
  for(const z of [.301,1.3,3,1.3,.301]) {
    camera.place(anchor,pointer,z);
    const point = camera.screen(anchor);
    assert.ok(Math.hypot(point.x-pointer.x,point.y-pointer.y)<1e-8);
    assert.ok(Math.abs(camera.pixel*10**z/initial-1)<1e-12);
  }
});

test('air is dilute, fixed in world coordinates and pickable across tile boundaries',()=>{
  const counts=air.gases.map(gas=>air.molecules.filter(m=>m.gas===gas).length);
  assert.ok(Math.abs(air.molecules.length/(air.size**2*air.depth)-.025)<.0001);
  assert.ok(counts.every((n,i)=>Math.abs(n/air.molecules.length-[.77,.21,.01,.00043,.011][i])<.015));
  for (const gas of air.gases) {
    const {atoms}=air.molecules.find(m=>m.gas===gas);
    assert.equal(atoms.length,gas.atoms ?? (gas.bond?2:1));
    for(const n of [0,1000000,-2000]) {
      const pt={x:(atoms[0].x+air.size*n)*1e-9,y:atoms[0].y*1e-9};
      assert.equal(air.inspect(pt,5,'Air').title,gas.name);
    }
  }
});

test('coverage marks only the requested region and levels',()=>{
  const coverage=modelCoverage({wall:[3,'Wall','Missing cellulose']});
  assert.equal(coverage.at('wall',2),undefined);
  assert.equal(coverage.at('wall',3).id,'wall');
  assert.equal(coverage.at('wall',4),coverage.todos[0]);
  assert.equal(coverage.at(null,4),undefined);
  assert.throws(()=>coverage.at('unknown',3),/Unknown model TODO/);
});

test('nested placements preserve nanometre coordinates in both directions',()=>{
  const p=placement(40,29,-.81), a=placement(.102,-.007,Math.PI,.001);
  const local=a.world(.2164,-1.0347);
  const q=p.world(local.x,local.y);
  const back=p.local(q.x,q.y);
  const atom=a.local(back.u,back.v);
  assert.ok(Math.hypot(atom.u-.2164,atom.v+1.0347)<1e-10);
});

test('PDB pigments retain their Mg coordination and repeat in the same lanes when cropped',()=>{
  const field=antennaField({repeat:.0157,sac:.0125,membrane:.004});
  const stack={x:.01,y:.015,w:.4,n:9};
  assert.equal(field.model.residues.length,218);
  assert.equal(field.model.pigments.length,4);
  for(const p of field.model.pigments) {
    const bonds=p.links.filter(([a])=>a===p.mg);
    assert.equal(bonds.length,4);
    for(const [a,b] of bonds) {
      assert.equal(b.el,'N');
      const d=Math.hypot(a.x-b.x,a.y-b.y,a.depth-b.depth);
      assert.ok(d>.18 && d<.24);
    }
    assert.equal(field.model.pick(p.mg.x,p.mg.y).atom,p.mg);
  }
  let n=0;
  field.visit(stack,0,0,.4,.4,pose=>{
    const {mg}=field.model.featured;
    const q=pose.world(mg.x,mg.y);
    const result=field.hit(stack,q.x,q.y);
    assert.equal(result.atom,mg);
    assert.ok(Math.abs(result.pose.x-pose.x)<1e-12);
    n++;
  });
  assert.ok(n>400);
});

test('water geometry, periodicity and atom picking use the same coordinates',()=>{
  const fluid={title:'Vacuole',layers:[]};
  const at=(x,y)=>water.inspect({x:x*1e-9,y:y*1e-9},5,fluid).title;
  assert.ok(water.molecules.length>150);
  for(const {x,y,atoms} of water.molecules) {
    const [a,b]=atoms;
    assert.ok(Math.abs(Math.hypot(a.x,a.y)-.09578)<1e-10);
    const angle=Math.acos((a.x*b.x+a.y*b.y)/.09578**2)*180/Math.PI;
    assert.ok(Math.abs(angle-104.4776)<1e-8);
    assert.equal(at(x,y),'Oxygen · O');
    assert.equal(at(x+a.x+water.size,y+a.y-water.size),'Hydrogen · H');
  }
});

test('the projected ice layer has hexagonal coordination across both repeat seams',()=>{
  const {size,height,molecules}=iceWater;
  const near=(d,w)=>d-w*Math.round(d/w);
  for(const p of molecules) {
    const neighbours=molecules.filter(q=>{
      const d=Math.hypot(near(p.x-q.x,size),near(p.y-q.y,height));
      return Math.abs(d-.26)<1e-10;
    });
    assert.equal(neighbours.length,3);
    for(const q of neighbours) {
      const along=(a,b)=>a.atoms.filter(h=>h.symbol==='H' &&
        Math.hypot(near(b.x-a.x,size)-h.x,near(b.y-a.y,height)-h.y)<.18).length;
      assert.equal(along(p,q)+along(q,p),1);
    }
    for(const a of p.atoms) {
      const point={x:(p.x+a.x-size)*1e-9,y:(p.y+a.y+height)*1e-9};
      const hit=iceWater.inspect(point,5,{title:'Ice',layers:[]});
      assert.equal(hit.topic,'water'+a.symbol);
      assert.ok(Math.hypot(hit.offsetAtom.x,hit.offsetAtom.y)<1e-21);
    }
  }
});

test('the whole leaf fits both phone and laptop before a point is magnified',()=>{
  const leaf={width:.04096,height:.06144,fit:true,focus:.02048,maxZoom:8.1};
  for(const [w,h] of [[320,600],[1366,820]]) {
    const c=new Camera(leaf);
    c.resize(w,h);
    assert.ok(leaf.width/c.pixel<w && leaf.height/c.pixel<h);
    const finger={x:w*.58,y:h*.56}, point=c.world(finger);
    for(const z of [1,3.8,6.6,8.1,3.1,0]) {
      c.place(point,finger,z);
      const q=c.screen(point);
      assert.ok(Math.hypot(q.x-finger.x,q.y-finger.y)<.0001);
    }
  }
});

test('decoded pixels use a byte budget and eviction follows last use',()=>{
  const cache=vm.runInNewContext(source+'\n;pixelCache(64)');
  const a={naturalWidth:2,naturalHeight:3}, b={width:3,height:3};
  cache.put('a',a);
  cache.put('b',b);
  assert.equal(cache.bytes,60);
  assert.equal(cache.get('a'),a);
  cache.put('c',b);
  assert.equal(cache.get('b'),undefined);
  assert.equal(cache.get('a'),a);
  cache.put('d',{width:10,height:10});
  assert.equal(cache.get('d'),undefined);
  cache.put('a',{width:1,height:1});
  assert.equal(cache.bytes,40);
});

test('refinement is continuous in log magnification with fixed endpoints',()=>{
  const fade=vm.runInNewContext(source+'\n;refinement');
  assert.equal(fade(.9,1,100),0);
  assert.equal(fade(10,1,100),.5);
  assert.equal(fade(110,1,100),1);
  for(const s of [.01,1,10,250,1e9]) {
    const t=fade(2*s,s,10*s);
    assert.ok(Math.abs(t+fade(5*s,s,10*s)-1)<1e-12);
    assert.ok(t>0 && t<.5);
  }
});

const drawing=['src/engine/camera.js','src/engine/interactive.js','src/engine/detail.js'].map(file=>fs.readFileSync(__dirname+'/../'+file,'utf8')).join('\n');
const landscapes=['src/earth/terrain.js','src/earth/roads.js','src/earth/landscape.js','src/earth/desert.js','src/earth/shore.js','src/forest/meadow.js','src/forest/tree.js','src/earth/city.js','src/human/figure.js','src/human/fingerprint.js','src/human/cotton.js','src/human/materials.js','src/human/keratin.js','src/human/blood.js','src/human/lung.js','src/human/heart.js','src/human/muscle.js','src/human/kidney.js','src/human/anatomy.js','src/human/sections.js','src/human/chest.js','src/human/person.js','src/earth/house.js'].map(file=>fs.readFileSync(__dirname+'/../'+file,'utf8')).join('\n');
const makeEarth=vm.runInNewContext(source+'\n'+landscapes+'\n'+fs.readFileSync(__dirname+'/../src/earth/earth.js','utf8')+
  '\n;({onEarth,landscapeViews,water})',{atob,fieldGuide:new Map(),
  coverRuns:vm.runInNewContext(fs.readFileSync(__dirname+'/../assets/earth/cover.js','utf8')+'\n;coverRuns')});

test('a rotated scene projects gestures and both measurement ends in its own frame',()=>{
  const scene={width:10,height:10,focus:5,navigation:()=>({
    world:(c,dx,dy)=>({x:c.x+dy,y:c.y-dx}),
    offset:(c,p)=>({x:c.y-p.y,y:p.x-c.x}),
    place:(c,p,dx,dy)=>({x:p.x-dy,y:p.y+dx}),
    viewport:c=>({pixel:c.pixel,frame:'vertical'})
  })};
  const c=new Camera(scene);
  c.resize(400,400);
  const p=c.world({x:260,y:310}),pointer={x:156,y:275};
  c.place(p,pointer,1);
  assert.ok(Math.hypot(c.screen(p).x-pointer.x,c.screen(p).y-pointer.y)<1e-10);
  const m=c.measure(p,{axis:{x:1,y:0},start:-.1,end:.2,offset:.05});
  assert.ok(Math.abs(m.length-120)<1e-9);
  assert.ok(Math.hypot(m.x-136,m.y-235)<1e-9);
  assert.equal(m.angle,90);
  assert.equal(c.viewport.frame,'vertical');
});

test('globe projection keeps a drag anchored across the dateline and into a distant sample',()=>{
  const {onEarth}=makeEarth;
  const origin={x:.023,y:.031};
  const scene=onEarth({width:.04,height:.06,fit:true,focus:.02,maxZoom:8.1,
    views:{magnesium:()=>({target:origin})}});
  const camera=new Camera(scene);
  camera.resize(390,844);
  const {globe}=scene;
  for(const centre of [origin,globe.position(179,5),globe.position(-178,-22)]) {
    camera.place(centre,camera.middle,camera.minZoom);
    const target=camera.world({x:243,y:407});
    const pointer={x:212,y:456};
    camera.place(target,pointer,camera.z+.08);
    const q=camera.screen(target);
    assert.ok(Math.hypot(q.x-pointer.x,q.y-pointer.y)<1e-8);
  }
  for(const latitude of [-62,0,72]) {
    const target=globe.position(-40,latitude),pointer={x:315,y:256};
    let before;
    for(const pixel of [340,330,285,180.01,179.99,90,35,24.01,24,17]) {
      camera.place(target,pointer,Math.log10(camera.base/pixel));
      const q=camera.screen(target);
      assert.ok(Math.hypot(q.x-pointer.x,q.y-pointer.y)<1e-6);
      const p=camera.world(pointer);
      assert.ok(Math.hypot(p.x-target.x,p.y-target.y)<1e-5);
      if(pixel===180.01) before=camera.centre;
      if(pixel===179.99) assert.ok(Math.hypot(before.x-camera.centre.x,before.y-camera.centre.y)<50);
    }
  }
  const z=Math.log10(camera.base/8);
  camera.place(origin,camera.middle,z);
  for(const x of [5800,5900,6100,6300,5800,5400]) {
    camera.place(origin,{x:camera.middle.x-x/8,y:camera.middle.y},z);
    assert.equal(camera.z,z);
    assert.ok(Math.abs(globe.distance(camera.centre)-x)<1e-6);
  }
  const pointer={x:225,y:330};
  camera.place(origin,camera.middle,camera.maxZoom);
  const atom=camera.world(pointer);
  for(let z=camera.maxZoom;z>camera.minZoom;z-=.12) camera.place(origin,camera.middle,z);
  camera.place(origin,camera.middle,camera.maxZoom);
  const projected=camera.screen(atom);
  assert.ok(Math.hypot(projected.x-pointer.x,projected.y-pointer.y)<.00001);
});

test('wind measurements end on two crests and a grain width spans its own cell',()=>{
  const sea=vm.runInNewContext(landscapes+
    '\n;sandSea({x:0,y:0},p=>p)',{fieldGuide:new Map()});
  for(const p of [{x:0,y:0},{x:8.29,y:-.04},{x:4827090.451,y:-1882924.004}]) {
    for(const scale of [100,.1]) {
      const m=sea.spacingAt(p,scale);
      const phases=[m.start,m.end].map(d=>sea.coords({x:p.x+d*m.axis.x,y:p.y+d*m.axis.y},scale).t);
      assert.ok(m.start<=0 && m.end>=0);
      assert.ok(Math.abs(phases[0]-Math.round(phases[0]))<1e-5);
      assert.ok(Math.abs(phases[1]-phases[0]-1)<1e-5);
      assert.ok(m.value>.5*scale && m.value<2*scale);
    }
    const a=sea.inspect(p,7e-6).measure,b=sea.inspect(p,2e-6).measure;
    assert.deepEqual(a,b);
    const id=sea.grain(p.x,p.y,{}).id;
    const at=d=>sea.grain(p.x+d,p.y+a.offset,{}).id;
    assert.equal(at(a.start+1e-7),id);
    assert.equal(at(a.end-1e-7),id);
    assert.notEqual(at(a.start-1e-7),id);
    assert.notEqual(at(a.end+1e-7),id);
  }
});


test('one shore supports cross-boundary pans and reproducible zooms down to atoms',()=>{
  const {onEarth,landscapeViews,water}=makeEarth;
  const scene=onEarth({width:.04,height:.06,fit:true,focus:.02,maxZoom:8.1,
    views:{magnesium:()=>({target:{x:.02,y:.03}})},stage:()=>5,
    floor:{detail:{inspect:(key,p,level,parent)=>({...parent,topic:'lattice',p})}}});
  const c=new Camera(scene),{globe}=scene,shore=globe.models.shore;
  const [,,lon,lat]=landscapeViews.find(([topic])=>topic==='shore');
  const centre=globe.position(lon,lat);
  const hit=p=>scene.inspect(p,scene.stage(c.pixel,p));
  for(const [w,h] of [[320,680],[1200,850]]) {
    c.resize(w,h);
    const at=(p,px)=>c.place(p,c.middle,Math.log10(c.base/px));
    for(const [name,,,,px] of landscapeViews.filter(a=>['shore','waterline','contact'].includes(a[0]))) {
      at(centre,px);
      assert.equal(scene.context(c,hit(c.centre)).topic,name);
      for(const p of scene.labelPoints(c)) assert.ok(Number.isFinite(c.screen(p).x));
    }
    const p=c.centre;
    assert.equal(p.x,0);assert.equal(p.y,0);
    const oxygen=water.molecules[0];
    const left={...p,x:(oxygen.x-water.size)*1e-9,y:oxygen.y*1e-9};
    const right={...p,x:.45e-9};
    assert.equal(hit(left).topic,'waterO');
    const before=hit(right);
    assert.equal(before.topic,'lattice');
    for(const side of [-1,1]) {
      at({...centre,x:centre.x+side*.4},.02);
      at({...centre,x:centre.x+side*.4},.0003);
      assert.equal(c.centre.site,p.site);
      at(centre,.003e-9);
      assert.deepEqual(hit(right),before);
      assert.equal(hit(left).topic,'waterO');
      const pointer={x:w*.6,y:h*.37},q=c.world(pointer);
      c.place(q,pointer,c.z-.45);
      assert.ok(Math.hypot(c.screen(q).x-pointer.x,c.screen(q).y-pointer.y)<1e-7);
    }
    at(centre,.083);
    const surf=hit({...centre,x:centre.x-6});
    assert.equal(surf.measure.value,9);
    const farther=hit({...centre,x:centre.x-15}).measure;
    assert.ok(farther.value>surf.measure.value);
    assert.ok(Math.abs(farther.end-9-surf.measure.start)<1e-10);
    assert.ok(Math.abs(surf.measure.start+6)<1e-10 && Math.abs(surf.measure.end-3)<1e-10);
    at({...centre,x:centre.x+8.5},.015);
    assert.equal(scene.context(c,hit(c.centre)).topic,'pool');
    const m=hit(c.centre).measure;
    assert.ok(Math.abs(m.end-m.start-3.72)<1e-9);
    for(const direction of [-1,1]) {
      const bank=8.5+(direction>0?m.end:m.start);
      at({...p,x:bank},.003e-9);
      assert.equal(scene.context(c,hit(c.centre)).topic,'contact');
      assert.equal(hit({...p,x:bank+direction*1e-11}).topic,'lattice');
      assert.ok(hit({...p,x:bank-direction*1e-11}).topic.startsWith('water'));
    }
    for(const y of [0,.00134,-.00038,2.38,-17.35]) {
      const x=shore.edge(y);
      at({...p,x,y},.003e-9);
      const land=hit({...p,x:x+1e-11,y}),sea=hit({...p,x:x-1e-11,y});
      assert.equal(land.topic,'lattice');
      assert.ok(sea.topic.startsWith('water'));
    }
  }
});

test('a later gesture cancels pending terrain rows without publishing a partial view',()=>{
  const timers=new Map(),painted=[];
  let time=0,tick=0;
  function advance() {
    const [id,fn]=timers.entries().next().value;
    timers.delete(id);
    fn();
  }
  function canvas() {
    const target={width:240,height:200};
    const c={canvas:target,resetTransform(){},save(){},restore(){},
      createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
      putImageData(frame){target.frame=frame;},
      drawImage(src){target.frame=src.frame;if(target===output) painted.push(src.frame);}};
    target.getContext=()=>c;
    return target;
  }
  const output=canvas();
  const {interactiveRenderer,raster}=vm.runInNewContext(drawing+'\n'+landscapes+'\n;({interactiveRenderer,raster:terrain.raster()})',{
    document:{createElement:canvas},performance:{now:()=>time++},
    setTimeout(fn){timers.set(++tick,fn);return tick;},clearTimeout:id=>timers.delete(id)
  });
  const render=interactiveRenderer(output,(c,v,dpr,moving)=>{
    raster(c,v,dpr,v.min,1,moving,({w})=>(data,j)=>{
      data.fill(v.min.x+j%2,4*j*w,4*(j+1)*w);
    });
  },()=>true,{reuse:true,budget:20000});
  const view=x=>({min:{x,y:0},max:{x:x+2.4,y:2},pixel:.01});
  render(view(10),1,false);
  assert.equal(painted.length,1);
  assert.ok(painted[0].width<output.width);
  advance();
  render(view(25),1,true);
  advance();
  advance();
  assert.equal(painted.length,2);
  // A diagnostic render must neither cancel nor overwrite the pending view.
  const comparison=canvas();
  render.drawTo(comparison.getContext(),view(150),1);
  assert.equal(comparison.frame.data[0],150);
  for(let n=0;timers.size && n<100;n++) advance();
  assert.equal(painted.length,3);
  assert.equal(output.frame.width,output.width);
  assert.equal(output.frame.data[0],25);
  assert.equal(output.frame.data.at(-1),26);
  render(view(40),1,false);
  render.cancel();
  assert.equal(timers.size,0);
});

test('a zoom can accept a sharper crop while moving and rejects late landscapes',()=>{
  const jobs=[],frames=[];
  function canvas() {
    const target={width:400,height:300};
    const c={canvas:target,resetTransform(){},putImageData(image){target.id=image.id;},
      drawImage(src,...args){frames.push({id:src.id,args});}};
    target.getContext=()=>c;
    return target;
  }
  const {interactiveRenderer}=vm.runInNewContext(drawing+'\n;({interactiveRenderer})',{
    document:{createElement:canvas},setTimeout,clearTimeout
  });
  const refine={accepts:v=>v.pixel>.01,start(v,w,h,show){
    const job={v,show};
    jobs.push(job);
    return ()=>{job.cancelled=true;};
  },stop(){}};
  let draws=0;
  const render=interactiveRenderer(canvas(),()=>draws++,()=>false,{reuse:true,refine});
  const view=(x,pixel)=>({min:{x,y:0},max:{x:x+400*pixel,y:300*pixel},pixel});
  render(view(0,1),1,true);
  render(view(20,.9),1,true);
  assert.equal(jobs.length,1);
  jobs[0].show({width:1008,height:756,id:1});
  assert.equal(frames.at(-1).id,1);
  assert.deepEqual(frames.at(-1).args,[144,78,720,540,0,0,400,300]);
  render(view(100,.65),1,true);
  assert.equal(draws,1,'an existing sharp crop should skip the synchronous preview');
  assert.equal(frames.at(-1).id,1);
  assert.equal(jobs[0].cancelled,true);
  render(view(500,.65),1,true);
  assert.equal(draws,2,'a pan beyond the old image needs a new preview');
  const count=frames.length;
  jobs[1].show({width:504,height:378,id:2});
  assert.equal(frames.length,count);
  jobs[2].show({width:504,height:378,id:3});
  assert.equal(frames.at(-1).id,3);
  render(view(0,.001),1,false);
  assert.equal(jobs[2].cancelled,true);
  render.cancel();
});

test('terrain previews resolve dunes and keep the waterline in the same position as picking',()=>{
  let frame;
  const ctx={
    createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData:image=>{frame=image;}
  };
  const display={canvas:{width:48,height:36},save(){},restore(){},resetTransform(){},drawImage(){}};
  const {sandSea,sandyShore}=vm.runInNewContext(drawing+'\n'+landscapes+'\n;({sandSea,sandyShore})',{
    Math,document:{createElement:()=>({getContext:()=>ctx})},fieldGuide:new Map()
  });
  const site={focus:{x:0,y:0}},p={...site.focus,site};
  const sand=sandSea(site.focus,p=>p);
  const shore=sandyShore(site,p=>p);
  for(const [model,pixel] of [[sand,2.1],[sand,.002],[sand,.000012],[shore,.23],[shore,.000013]]) {
    model.paint(display,{pixel},1,p,1,false);
    const {data,width,height}=frame;
    let min=255,max=0;
    for(let i=1;i<data.length;i+=4) {min=Math.min(min,data[i]);max=Math.max(max,data[i]);}
    assert.ok(max-min>35);
    const buffer=data.slice();
    model.paint(display,{pixel},1,p,1,true);
    assert.ok(buffer.every((v,i)=>v===frame.data[i]));
    if(model!==shore) continue;
    // Translate the camera along the shore. A land probe must find
    // warm sand and an offshore probe blue water, even off centre.
    for(const delta of [-.35,.35]) {
      const centre={...p,x:delta*pixel*width};
      model.paint(display,{pixel},1,centre,1,false);
      for(const row of [4,18,32]) {
        const y=(row+.5-height/2)*pixel;
        for(const sign of [-1,1]) {
          const i=Math.round((model.edge(y)-centre.x)/pixel+width/2+sign*10);
          if(i<0 || i>=width) continue;
          const x=centre.x+(i+.5-width/2)*pixel,k=(row*width+i)*4;
          assert.equal(model.inspect({x,y,site},pixel).topic==='duneGrain',sign>0);
          assert.ok(sign*(frame.data[k]-frame.data[k+2])>0);
        }
      }
    }
  }
});

test('the material mask skips empty and covering spans and closes disjoint outlines',()=>{
  class Path2D {
    shapes=[];
    moveTo(x,y){this.shapes.push([[x,y]]);}
    lineTo(x,y){this.shapes.at(-1).push([x,y]);}
    closePath(){this.shapes.at(-1).push(this.shapes.at(-1)[0]);}
  }
  const {mask}=vm.runInNewContext(landscapes+'\n;terrain',{Path2D});
  const ocean=y=>({left:-Infinity,right:y});
  const pool=y=>y>=2 && y<=6 ? {left:15-y/2,right:16+y/2} : null;
  const draw=x=>mask([ocean,pool],{x,y:0},1,20,8);
  assert.equal(draw(-21),true);
  assert.equal(draw(21),false);
  const {shapes}=draw(0);
  assert.equal(shapes.length,2);
  assert.deepEqual(shapes[1][0],[14,2]);
  assert.deepEqual(shapes[1][4],[12,6]);
  assert.deepEqual(shapes[1][5],[19,6]);
  for(const shape of shapes) assert.equal(shape.at(-1),shape[0]);
});

test('the ion model changes electron count without changing the isotope',()=>{
  const models=fs.readFileSync(__dirname+'/../src/molecular/atoms.js','utf8');
  const {referenceAtom,ionicSites}=vm.runInNewContext(models+'\n;({referenceAtom,ionicSites})');
  for(const [key,symbol,Z,count] of [['atomCa','Ca',20,18],['potassium','K',19,18],['chloride','Cl',17,18],['pigmentMg','Mg',12,10]]) {
    const atom=referenceAtom(symbol,Infinity,ionicSites[key]);
    assert.equal(atom.electrons.length,count);
    assert.equal(atom.nucleons.filter(q=>q.topic==='proton').length,Z);
    assert.deepEqual(atom.nucleons,referenceAtom(symbol).nucleons);
  }
});

test('neutral atoms preserve shell populations, charge and nucleon counts',()=>{
  const models=fs.readFileSync(__dirname+'/../src/molecular/atoms.js','utf8');
  const {referenceAtom,isotopes}=vm.runInNewContext(models+'\n;({referenceAtom,isotopes})');
  for(const [symbol,Z] of Object.entries({H:1,C:6,N:7,O:8,Mg:12,Si:14,P:15,S:16,Cl:17,Ar:18,K:19,Ca:20,Fe:26,I:53})) {
    const atom=referenceAtom(symbol);
    assert.equal(atom.Z,Z);
    assert.equal(atom.electrons.length,Z);
    assert.equal(atom.nucleons.length,isotopes[symbol][1]);
    assert.equal(atom.nucleons.filter(q=>q.topic==='proton').length,Z);
    for(const n of atom.nucleons) {
      assert.ok(Math.hypot(n.x,n.y)+atom.size<=atom.radius*1.00001);
      assert.equal(atom.nucleons.findLast(q=>Math.hypot(q.x-n.x,q.y-n.y)<atom.size),n);
    }
    const rings=new Map();
    for(const e of atom.electrons) {
      assert.ok(Math.abs(Math.hypot(e.x,e.y)-e.r)<1e-22);
      rings.set(e.r,(rings.get(e.r)??0)+1);
    }
    assert.deepEqual([...rings.values()],[...isotopes[symbol][2]]);
  }
});

test('open water stays uniform until the swell resolves and both terrain previews agree',()=>{
  const {globe}=makeEarth.onEarth({width:.04,height:.06,fit:true,focus:.02,maxZoom:8.1,
    views:{magnesium:()=>({target:{x:.023,y:.031}})}});
  const centre=globe.position(-36,38);
  const w=64,h=8;
  function sample(pixel,quick) {
    const bounds={pixel,w,h,x0:centre.x-w*pixel/2,y0:centre.y-h*pixel/2,dx:pixel,dy:pixel};
    const row=globe.land.prepare(bounds,centre,quick);
    const data=new Uint8ClampedArray(w*h*4);
    for(let j=0;j<h;j++) row(data,j,bounds.y0+(j+.5)*pixel);
    return new Uint32Array(data.buffer);
  }
  for(const pixel of [600,250,141,139,32,16,5,1,.1]) {
    const data=sample(pixel,false);
    assert.deepEqual(sample(pixel,true),data);
    const colors=new Set(data);
    if(pixel>=16) assert.equal(colors.size,1);
    else assert.ok(colors.size>4);
  }
});

test('after a small zoom the final worker frame uses the requested physical scale',()=>{
  let timer;
  const jobs=[],shown=[];
  const surface=()=>{
    const element={width:400,height:300};
    const ctx={resetTransform(){},putImageData(image){element.label=image.label;},
      drawImage(source){shown.push(source.label);}};
    element.getContext=()=>ctx;
    return element;
  };
  const make=vm.runInNewContext(drawing+'\n;interactiveRenderer',{
    document:{createElement:surface},
    setTimeout(fn){timer=fn;return 1;},clearTimeout(){timer=null;}
  });
  const refine={accepts:()=>true,start(v,w,h,show){
    const job={pixel:v.pixel,send:(label,final)=>show({width:800,height:600,label},null,final)};
    jobs.push(job);
    return ()=>job.cancelled=true;
  },stop(){}};
  const render=make(surface(),()=>{},()=>true,{reuse:true,refine});
  const zoom=pixel=>render({pixel,min:{x:-200*pixel,y:-150*pixel},max:{x:200*pixel,y:150*pixel}},1,true);
  zoom(1);
  jobs[0].send('initial',true);
  zoom(1.02);
  zoom(1.04);
  assert.equal(jobs.length,1);
  assert.equal(shown.at(-1),'initial');
  timer();
  assert.equal(jobs[0].cancelled,true);
  assert.equal(jobs[1].pixel,1.04);
  // Zooming out means the previous frame has more samples per metre.
  // Its scale is still wrong, so the new final pass must replace it.
  jobs[1].send('preview',false);
  assert.equal(shown.at(-1),'initial');
  jobs[1].send('settled',true);
  jobs[0].send('obsolete',true);
  assert.equal(shown.at(-1),'settled');
  assert.equal(timer,null);
  render.cancel();
});

test('map passes increase in resolution and cover exactly the same world rectangle',()=>{
  const {quality,bounds}=vm.runInNewContext(landscapes+'\n;({quality:mapQuality,bounds:terrain.bounds})');
  for(const [w,h] of [[120,180],[390,712],[780,1424],[1920,1080],[3200,1800]]) {
    for(const pixel of [250,20,.1,.005]) {
      const centre={x:13456,y:-3638},sx=pixel*w,sy=pixel*h;
      let previous=0;
      for(const {limit} of quality.passes(pixel,w,h)) {
        const area=bounds(centre,pixel,w,h,sx,sy,limit);
        assert.ok(area.w*area.h>previous);
        previous=area.w*area.h;
        assert.ok(Math.abs(area.x0+area.dx*area.w/2-centre.x)<1e-8);
        assert.ok(Math.abs(area.y0+area.dy*area.h/2-centre.y)<1e-8);
        assert.ok(Math.abs(area.dx*area.w-sx)<1e-8);
        assert.ok(Math.abs(area.dy*area.h-sy)<1e-8);
      }
      assert.ok(previous>=Math.min(w*h,quality.full));
    }
  }
});

function sampleLeaf() {
  const detail={silicon:{x:0,y:0},outcrop:{x:0,y:0},needle:{x:1.13,y:.005}};
  return {width:.04,height:.06,fit:true,focus:.02,maxZoom:8.1,
    views:{magnesium:()=>({target:{x:.02,y:.03}})},floor:{detail}};
}

test('the forest opens through gaps in the crowns at fixed ground positions',()=>{
  const {globe}=makeEarth.onEarth(sampleLeaf());
  const p=globe.position(-122,47),w=128,h=64,pixel=.025;
  function mask(depth,shift=0) {
    const bounds={w,h,pixel,x0:p.x+(shift-w/2)*pixel,y0:p.y-h*pixel/2,dx:pixel,dy:pixel};
    const row=globe.land.prepare(bounds,p,false,depth),data=new Uint8ClampedArray(w*h*4);
    for(let j=0;j<h;j++) row(data,j,bounds.y0+(j+.5)*pixel);
    return data.filter((_,i)=>i%4===3);
  }
  const opaque=mask(0),part=mask(.5),pan=mask(.5,1),closer=mask(.7),clear=mask(1);
  assert.ok(Math.max(...part)-Math.min(...part)>100);
  for(let i=0;i<part.length;i++) {
    assert.equal(opaque[i],255);
    assert.ok(part[i]>=closer[i]);
    assert.equal(clear[i],0);
    if(i%w) assert.equal(part[i],pan[i-1]);
  }
});

test('the Sahara coast stays on the terrain map until the material frame takes over',()=>{
  const scene=makeEarth.onEarth(sampleLeaf()),{globe}=scene;
  const centre={x:1197194.2689800235,y:2015502.008083836};
  const span=1757.610637003653;
  for(const width of [390,840,1800]) {
    const pixel=span/width,plan=globe.plan(centre,pixel);
    assert.ok(plan.worker && plan.region===1);
    // Take the centre vertical strip of the shared view. Even when
    // centred on sand, the north of the view must still contain water.
    const w=17,h=17,dx=span/w,x0=centre.x-span/2,y0=centre.y-span/2;
    const area={w,h,x0,y0,dx,dy:dx,pixel};
    for(const quick of [true,false]) {
      const row=globe.land.prepare(area,centre,quick);
      const data=new Uint8ClampedArray(w*h*4);
      for(let j=0;j<h;j++) {
        const y=y0+(j+.5)*dx;
        row(data,j,y);
        if(quick && Math.abs(j-8)<3) continue;
        const i=8,k=4*(w*j+i);
        const water=globe.kind({x:centre.x,y},pixel)==='sea';
        assert.equal(data[k+2]>data[k],water,'coast row '+j+' at '+pixel);
        if(j===0 || j===16) assert.equal(water,j===0);
      }
    }
  }
  assert.equal(globe.plan(centre,463).mix,0);
  assert.equal(globe.plan(centre,70).mix,1);
});

test('each landscape has a drawing at every scale and only complete maps go to the worker',()=>{
  const {onEarth,landscapeViews}=makeEarth;
  const scene=onEarth(sampleLeaf());
  const {globe}=scene,visited=new Set();
  const anchors=landscapeViews.map(([name,,lon,lat,,,east=0])=>{
    const p=globe.position(lon,lat);
    return [name,{x:p.x+east,y:p.y}];
  });
  anchors.push(['reference',globe.origin],['fixed tree',{x:globe.tree.x,y:globe.tree.y}]);
  for(const [name,target] of anchors) {
    const c=new Camera(scene);c.resize(390,712);
    for(let n=0;n<=110;n++) {
      const px=10**(4-n*.145);
      c.place(target,c.middle,Math.log10(c.base/px));
      const {mix,region,model,reference,worker,raster,frame}=globe.plan(c.centre,c.pixel);
      const note=name+' at '+px;
      for(const opacity of [mix,region,reference]) assert.ok(opacity>=0 && opacity<=1,note);
      assert.ok(frame,note);
      if(worker) assert.ok(!c.centre.site && !reference && raster && region===1 && mix>0,note);
      if(mix && reference<1) {
        assert.ok(model,note);
        visited.add(model);
        if(region<1) assert.equal(typeof model.paint,'function',note);
      }
      if(c.pixel>=100 && mix) assert.equal(region,1,note);
      if(c.centre.site) {
        const frames=scene.address.encode(c.centre);
        const restore=scene.address.decode(c.pixel*390,frames);
        const other=new Camera(scene);other.resize(390,712);
        assert.ok(restore(other,c.z),note);
        assert.deepEqual(scene.address.encode(other.centre),frames,note);
      }
    }
  }
  for(const [type,model] of Object.entries(globe.models))
    assert.ok(visited.has(model),'Add an example for '+type);
});

test('survey separates built areas and fields from nearby forest and barren ground',()=>{
  const {globe}=makeEarth.onEarth(sampleLeaf());
  const kind=(lon,lat)=>globe.land.kind(globe.position(lon,lat));
  for(const [lon,lat,k] of [[2.61,48.43,'wood'],[2.35,48.86,'city'],[12.48,41.9,'city'],
       [9.19,45.46,'city'],[4,24,'desert'],[8.25,46.55,'outcrop'],[-68,-24,'desert'],
       [-59.702,-38.609,'farm'],[122,-26,'wild']])
    assert.equal(kind(lon,lat),k,lon+', '+lat);
  function fraction(west,south,width,height,match) {
    let count=0;
    for(let i=0;i<40;i++) for(let j=0;j<20;j++)
      count+=kind(west+i*width/40,south+j*height/20)===match;
    return count/800;
  }
  assert.ok(fraction(1.25,46.6,2.4,2,'desert')<.005);
  assert.equal(fraction(6,45,6,2,'desert'),0);
  assert.ok(fraction(6,45,6,2,'outcrop')>0);
  assert.ok(fraction(9,44,3.8,2,'city')<.2);
});

test('a country road joins a town street and shares the same position in both map passes',()=>{
  const scene=makeEarth.onEarth(sampleLeaf());
  const {globe}=scene;
  const [,,lon,lat]=makeEarth.landscapeViews.find(([topic])=>topic==='road');
  const centre=globe.position(lon,lat);
  const at=p=>scene.inspect(p,scene.stage(.18,p)).topic;
  assert.equal(at(centre),'road');
  assert.notEqual(at({...centre,y:centre.y+8}),'road');
  const bounds={pixel:.18,w:41,h:1,x0:centre.x-20.5*.18,y0:centre.y-.09,dx:.18,dy:.18};
  function scan(quick) {
    const data=new Uint8ClampedArray(4*bounds.w);
    globe.land.prepare(bounds,centre,quick)(data,0,centre.y);
    return data;
  }
  const pixels=scan(false);
  assert.ok(pixels[20*4+3]===255 && pixels[20*4+2]>pixels[20*4]);
  const entrance=globe.position(2.45065625,48.65918461);
  const crossing=new Set();
  for(let i=-20;i<=60;i++) crossing.add(at({...entrance,x:entrance.x+i}));
  assert.deepEqual([...crossing],['street','road']);
  // Drop the regional cache and regenerate it from a different view.
  at(globe.position(-93.5,42));
  assert.deepEqual(scan(true),pixels);
});

const fieldSource=['src/engine/detail.js','src/earth/terrain.js','src/human/neural-fields.js',
  'src/human/gland-fields.js','src/human/tissue-fields.js']
  .map(file=>fs.readFileSync(__dirname+'/../'+file,'utf8')).join('\n');
const {tissueFields,tissueAt}=vm.runInNewContext(fieldSource+'\n;({tissueFields,tissueAt})');

test('tissue landmarks resolve the foreground material and local blood origin',()=>{
  const {follicles,gut,bone}=tissueFields;
  assert.equal(tissueAt(follicles,0,0).material,'T44');
  assert.equal(tissueAt(follicles,72,0).material,'dna');
  assert.equal(tissueAt(gut,4,-12.3).material,'actin');
  assert.equal(tissueAt(bone,.025,.016).material,'apatite');
  const {material,u,v}=tissueAt(follicles,94,46);
  assert.equal(material,'blood');
  assert.equal(u,-1);
  assert.equal(v,2);
});

test('each tissue tile repeats the same materials across negative and positive seams',()=>{
  for(const [name,field] of Object.entries(tissueFields)) {
    const {width,height}=field;
    if(!width) continue;
    for(let i=1;i<=32;i++) {
      const x=width*((i*.618034)%1-.5),y=height*((i*.414214)%1-.5);
      const here=tissueAt(field,x,y);
      const copy=tissueAt(field,x-width,y+height);
      assert.equal(here.material,copy.material,name);
      if(here.material==='blood') assert.ok(Math.hypot(copy.u-here.u,copy.v-here.v)<1e-9);
    }
  }
});

test('grid queries include every centre at negative coordinates and on row boundaries',()=>{
  const visitGrid=vm.runInNewContext(source+'\n;visitGrid');
  for(const stagger of [0,.5]) for(const x of [-9,-3,0,9]) for(const y of [-7,0,7]) {
    const grid={x,y,rx:9,ry:7,dx:6,dy:7,stagger},got=[],expected=[];
    visitGrid(grid,(...point)=>got.push(point.map(n=>n||0)));
    for(let j=-3;j<=3;j++) for(let i=-5;i<=5;i++) {
      const u=i*6+(j&1)*stagger*6,v=j*7;
      if(Math.abs(x-u)<=9 && Math.abs(y-v)<=7) expected.push([u,v,i,j]);
    }
    assert.deepEqual(got,expected);
  }
});

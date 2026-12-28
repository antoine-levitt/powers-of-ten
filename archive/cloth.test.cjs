// Run with node --test archive/cloth.test.cjs. Only the models are needed here.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = ['src/engine/camera.js','src/engine/detail.js','src/molecular/air.js','src/molecular/water.js','archive/polymer.js','archive/cloth.js','src/engine/regions.js'].map(file=>fs.readFileSync(__dirname+'/../'+file,'utf8')).join('\n');
const {Camera,cloth,air,water,placement,modelCoverage} = vm.runInNewContext(source+'\n;({Camera,air,water,cloth:makeCloth(),placement,modelCoverage})');
const at = (u,v) => cloth.inspect({
  x:(cloth.origin.x+u)*cloth.width/cloth.columns,
  y:(cloth.origin.y+v)*cloth.height/cloth.rows
});

test('one warp alternates over and under, with room between yarns',()=>{
  const front = at(14,32);
  assert.equal(front.layers[0].name,'Warp 15');
  assert.equal(at(14,33).layers[1].name,'Warp 15');
  assert.equal(at(14,34).layers[0].name,'Warp 15');
  assert.equal(at(14,32.5).layers.length,1);
  assert.equal(at(14.5,32.5).layers.length,0);
  assert.equal(at(-1,32).title,'Beyond the cloth');
});

test('the same fibre emerges after an occluded crossing',()=>{
  // Follow the centre of one helical stripe on the front half of the yarn.
  const ids = new Set();
  for(let i=0;i<=200;i++) {
    const v = 32+i/100;
    const angle = 2*Math.PI*(-3.5+cloth.winding(v)-cloth.winding(32))/48;
    const u = 14+cloth.radius*Math.sin(angle);
    const warp = at(u,v).layers.find(l=>l.vertical);
    ids.add(warp.fibre);
  }
  assert.equal(ids.size,1);
});

test('3D geometry and axial repeat of the polyethylene chain',()=>{
  const {group,c,distance}=cloth.polymer;
  for (const j of [-3,0,1,7]) {
    const [carbon,h1,h2] = group(j);
    assert.ok(Math.abs(distance(carbon,group(j+1)[0])-.15233)<1e-5);
    for(const hydrogen of [h1,h2]) assert.ok(Math.abs(distance(carbon,hydrogen)-.109)<.001);
    assert.ok(Math.abs(group(j+2)[0].v-carbon.v-c)<1e-12);
    assert.equal(carbon.u,group(j+2)[0].u);
  }
});

test('picking agrees with every atomic site and both backbone bonds across repeat boundaries',()=>{
  const {b,c,group,pick}=cloth.polymer;
  for (const chain of [-10000000,0,20000000]) for(const j of [-3,0,1,8]) {
    const [carbon,h1,h2] = group(j);
    const site=(u,v)=>pick(u+chain*b,v+50000000*c);
    for (const atom of [carbon,h1,h2]) {
      const hit = site(atom.u,atom.v);
      assert.equal(hit.atom.element,atom.element);
      assert.equal(hit.chain,chain);
    }
    for (const atom of [h1,h2,group(j+1)[0]]) {
      const t=atom.element==='C'?.5:.63;
      const hit = site(carbon.u+(atom.u-carbon.u)*t,carbon.v+(atom.v-carbon.v)*t);
      assert.equal(hit.bond,'C–'+atom.element);
    }
  }
});

test('zooming eight decades into a gap stays in the gap',()=>{
  const camera = new Camera(cloth);
  camera.resize(1366,850);
  const point={x:(cloth.origin.x+50.5)*.0004,y:(cloth.origin.y+80.5)*.0004};
  const pointer = camera.screen(point);
  for(let z=0;z<=8;z++) {
    camera.place(point,pointer,z);
    const sample=cloth.inspect(camera.world(pointer),cloth.stage(camera.pixel));
    assert.ok(!sample.trace && !sample.layers.some(layer=>layer.fibre));
    if(z<6) assert.equal(sample.title,'Gap in the weave');
    assert.ok(Math.abs(camera.screen(point).x-pointer.x)<.0001);
  }
  assert.equal(camera.z,8);
});

test('a cloth gap resolves air particles up to its edge',()=>{
  const inner=(cloth.origin.x+50+cloth.radius)*.0004;
  const y=(cloth.origin.y+80.5)*.0004;
  const point={x:inner+1e-12,y};
  assert.equal(cloth.stage(.2e-9,point),4);
  assert.equal(cloth.stage(.2e-9,{x:inner-1e-12,y}),3);
  let count=0;
  air.visit(inner*1e9,y*1e9,6,6,(_,u,v)=>{
    if(u<=0) return;
    const sample=cloth.inspect({x:inner+u*1e-9,y:y+v*1e-9},4);
    assert.ok(air.gases.some(gas=>gas.name===sample.title));
    count++;
  });
  assert.ok(count>0);
});

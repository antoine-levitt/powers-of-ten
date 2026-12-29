// A frozen projection of a 20 nm slice of humid air. Distances here are in nm.
// Reuse each sample for drawing and inspection, including across tile edges.
function makeAir(alveolar=false) {
  const size=96, depth=20;
  const density=101325/(1.380649e-23*(alveolar?310.15:293.15))*1e-27;
  const gases=[
    {name:'Nitrogen · N₂',symbol:'N',bond:.10977,r:.064,colors:['#efffff','#5dbdf3','#2652a3','#102554']},
    {name:'Oxygen · O₂',symbol:'O',bond:.12075,r:.061,colors:['#fff3cf','#ff7052','#c0292a','#70182e']},
    {name:'Argon · Ar',symbol:'Ar',bond:0,r:.092,colors:['#fff5ff','#c6a9ff','#824ace','#3b2864']}
  ];
  let seed=127;
  const rand=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const count=Math.round(size*size*depth*density);
  const molecules=Array.from({length:count},()=>{
    const p=rand(), gas=gases[p<(alveolar?.84:.78)?0:p<.99?1:2];
    const x=rand()*size,y=rand()*size,theta=2*Math.PI*rand();
    const length=.5*gas.bond*Math.sqrt(1-(2*rand()-1)**2);
    const dx=Math.cos(theta)*length, dy=Math.sin(theta)*length;
    const atoms=gas.bond ? [{x:x-dx,y:y-dy},{x:x+dx,y:y+dy}] : [{x,y}];
    return {gas,atoms};
  });
  // Keep the existing sample positions. Two CO₂ molecules in this
  // repeat correspond to roughly 430 ppm. About 1% is water vapour.
  const carbon={symbol:'C',r:.062,colors:['#efffff','#8199a7','#344853','#0d1925']};
  const hydrogen={symbol:'H',r:.035,colors:['#ffffff','#fffbe7','#bdc8d1','#546978']};
  const co2={name:'Carbon dioxide · CO₂',symbol:'CO2',atoms:3};
  const vapour={name:'Water vapour · H₂O',symbol:'H2O',atoms:3};
  // An alveolar sample contains more water vapour and carbon dioxide.
  // Replace roughly 11.5% of the starting nitrogen/oxygen mixture.
  for(let i=37;i<count;i+=alveolar?8.7:91) {
    const m=molecules[Math.floor(i)],{x,y}=m.atoms[0];
    const theta=rand()*Math.PI*2;
    const site=(a,r,style)=>({x:x+r*Math.cos(a),y:y+r*Math.sin(a),style});
    if(alveolar ? rand()<.46 : i===37 || i===37+91*24) {
      m.gas=co2;
      m.atoms=[site(theta,.116,gases[1]),site(theta+Math.PI,.116,gases[1]),{x,y,style:carbon}];
    } else {
      m.gas=vapour;
      const half=104.48*Math.PI/360;
      m.atoms=[site(theta+half,.0958,hydrogen),site(theta-half,.0958,hydrogen),{x,y,style:gases[1]}];
    }
  }
  gases.push(co2,vapour);
  function visit(x,y,w,h,paint) {
    for(let i=Math.floor((x-.27)/size);i<=(x+w+.27)/size;i++)
      for(let j=Math.floor((y-.27)/size);j<=(y+h+.27)/size;j++) {
        const left=x-i*size, top=y-j*size;
        for(const {gas,atoms} of molecules) for(const a of atoms) {
          const u=a.x-left, v=a.y-top, r=(a.style ?? gas).r;
          if(u>=-r && v>=-r && u<=w+r && v<=h+r) paint(gas,u,v,a.style ?? gas);
        }
      }
  }
  function inspect(point,level,location,topic) {
    const layers=[];
    if(level<4) return {title:location,topic,layers};
    let hit;
    visit(point.x*1e9,point.y*1e9,0,0,(gas,u,v,atom)=>{
      if(u*u+v*v<=atom.r**2) hit={gas,atom,u,v};
    });
    if(!hit) return {title:'Air between molecules',topic:'betweenGas',gas:location,gasTopic:topic,layers};
    return {offsetAtom:atomOffset(hit.u,hit.v,hit.atom.r),element:hit.atom.symbol,gas:location,gasTopic:topic,layers:[{name:location,color:hit.atom.colors[1]}],title:hit.gas.name,topic:'gas'+hit.gas.symbol,
      observation:hit.gas.bond ? 'The centres of the two atoms are '+(1000*hit.gas.bond).toFixed(2)+' picometres apart.' : null};
  }
  // The gaps between gas molecules are much larger than the atoms.
  // Take a few anchors directly from the visible particles in one pass.
  function labelPoints(camera,accept) {
    if(camera.pixel>.03e-9) return [];
    if(!accept) {
      const {title}=camera.scene.inspect(camera.centre,4);
      if(title!=='Air between molecules' && !gases.some(g=>g.name===title)) return [];
    }
    const {min,max}=camera.viewport;
    const points=[],counts=new Map();
    visit(min.x*1e9,min.y*1e9,(max.x-min.x)*1e9,(max.y-min.y)*1e9,(gas,u,v)=>{
      const n=counts.get(gas) || 0;
      if(n>=6) return;
      const p={x:min.x+u*1e-9,y:min.y+v*1e-9};
      if(accept && !accept(p)) return;
      points.push(p);
      counts.set(gas,n+1);
    });
    return points;
  }
  return {size,depth,density,gases,molecules,inspect,visit,labelPoints,pickPixel:.25e-9};
}
const air=makeAir();

function airRenderer(airSample=air) {
  const sprites=new Map();
  function sprite(gas) {
    if(sprites.has(gas)) return sprites.get(gas);
    const image=document.createElement('canvas');
    image.width=image.height=256;
    const g=image.getContext('2d');
    const shade=g.createRadialGradient(87,78,2,128,128,128);
    [0,.28,.8,1].forEach((t,i)=>shade.addColorStop(t,gas.colors[i]));
    g.fillStyle=shade;
    g.beginPath();
    g.arc(128,128,128,0,2*Math.PI);
    g.fill();
    sprites.set(gas,image);
    return image;
  }
  function particles(g,x,y,w,h,k,labels) {
    airSample.visit(x,y,w,h,(_,u,v,gas)=>{
      const r=gas.r*k;
      g.drawImage(sprite(gas),u*k-r,v*k-r,r*2,r*2);
      if(labels>0) {
        g.globalAlpha=labels;
        g.fillStyle='#fffcf0';
        g.font='600 '+Math.round(.7*r)+'px system-ui';
        g.textAlign='center';
        g.textBaseline='middle';
        elementText(g,gas.symbol,u*k,v*k);
        g.globalAlpha=1;
      }
    });
  }
  let sample;
  return (ctx,{min,pixel},dpr,alpha=1)=>{
    const res=1e-9/pixel;
    if(res<.002) return;
    ctx.save();
    ctx.resetTransform();
    const {width:w,height:h}=ctx.canvas;
    const x=min.x*1e9, y=min.y*1e9, k=res*dpr;
    ctx.fillStyle='#102536';
    ctx.globalAlpha=alpha*Math.min(1,Math.log10(res/.002)/2);
    ctx.fillRect(0,0,w,h);
    if(res>.65) {
      if(k<20) {
        if(!sample) {
          const tile=document.createElement('canvas');
          tile.width=tile.height=airSample.size*16;
          particles(tile.getContext('2d'),0,0,airSample.size,airSample.size,16,0);
          sample=filteredImage(tile);
        }
        const img=sample(airSample.size*k);
        const pattern=ctx.createPattern(img,'repeat');
        const ratio=airSample.size*k/img.width;
        pattern.setTransform(new DOMMatrix([ratio,0,0,ratio,-(x%airSample.size)*k,-(y%airSample.size)*k]));
        ctx.globalAlpha=alpha*refinement(res,.65,2.4);
        ctx.fillStyle=pattern;
        ctx.fillRect(0,0,w,h);
      } else {
        particles(ctx,x,y,w/k,h/k,k,Math.max(0,Math.min(1,(res-220)/175)));
      }
    }
    ctx.restore();
  };
}
const drawAir=airRenderer();

// A frozen projection of a 20 nm slice of dry air. Distances here are in nm.
// Reuse each sample for drawing and inspection, including across tile edges.
function makeAir() {
  const size=96, depth=20;
  const density=101325/(1.380649e-23*293.15)*1e-27;
  const gases=[
    {name:'Nitrogen · N₂',symbol:'N',bond:.10977,r:.064,colors:['#efffff','#5dbdf3','#2652a3','#102554']},
    {name:'Oxygen · O₂',symbol:'O',bond:.12075,r:.061,colors:['#fff3cf','#ff7052','#c0292a','#70182e']},
    {name:'Argon · Ar',symbol:'Ar',bond:0,r:.092,colors:['#fff5ff','#c6a9ff','#824ace','#3b2864']}
  ];
  let seed=127;
  const rand=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const count=Math.round(size*size*depth*density);
  const molecules=Array.from({length:count},()=>{
    const p=rand(), gas=gases[p<.78?0:p<.99?1:2];
    const x=rand()*size,y=rand()*size,theta=2*Math.PI*rand();
    const length=.5*gas.bond*Math.sqrt(1-(2*rand()-1)**2);
    const dx=Math.cos(theta)*length, dy=Math.sin(theta)*length;
    const atoms=gas.bond ? [{x:x-dx,y:y-dy},{x:x+dx,y:y+dy}] : [{x,y}];
    return {gas,atoms};
  });
  function visit(x,y,w,h,paint) {
    for(let i=Math.floor((x-.14)/size);i<=(x+w+.14)/size;i++)
      for(let j=Math.floor((y-.14)/size);j<=(y+h+.14)/size;j++) {
        const left=x-i*size, top=y-j*size;
        for(const {gas,atoms} of molecules) for(const a of atoms) {
          const u=a.x-left, v=a.y-top, r=gas.r;
          if(u>=-r && v>=-r && u<=w+r && v<=h+r) paint(gas,u,v);
        }
      }
  }
  function nearest(point,allowed) {
    // Limit this explicit navigation action to the same patch of gas.
    const r=6;
    let best=null, distance=r*r;
    visit(point.x*1e9-r,point.y*1e9-r,2*r,2*r,(_,u,v)=>{
      const d=(u-r)**2+(v-r)**2;
      if(d>=distance) return;
      const target={x:point.x+(u-r)*1e-9,y:point.y+(v-r)*1e-9};
      if(!allowed(target)) return;
      distance=d;
      best=target;
    });
    return best;
  }
  function inspect(point,level,location,description) {
    const layers=[];
    const find=level>=2 ? {label:'Find a molecule',span:1.6e-9,
      target:scene=>nearest(point,q=>scene.inspect(q,0).title===location)} : undefined;
    if(level<4) return {title:location,description,layers,find};
    let hit;
    visit(point.x*1e9,point.y*1e9,0,0,(gas,u,v)=>{
      if(u*u+v*v<=gas.r**2) hit=gas;
    });
    if(!hit) return {title:'Air between molecules',gas:location,layers,
      find,
      description:'This point falls between the particles in a thin slice of air. Look around for blue nitrogen pairs, red oxygen pairs and single violet argon atoms.'};
    const detail=hit.bond ? 'The nuclei are '+(10*hit.bond).toFixed(4)+' Å apart. A pair seen end-on looks like a single sphere.' :
      'Argon is a noble gas. It travels through the air as individual atoms.';
    return {gas:location,layers:[{name:location,color:hit.colors[1]}],title:hit.name,description:detail};
  }
  // The gaps between gas molecules are much larger than the atoms.
  // Take a few anchors directly from the visible particles in one pass.
  function labelPoints(camera) {
    if(camera.pixel>.03e-9) return [];
    const {title}=camera.scene.inspect(camera.centre,4);
    if(title!=='Air between molecules' && !gases.some(g=>g.name===title)) return [];
    const {min,max}=camera.viewport;
    const points=[],counts=new Map();
    visit(min.x*1e9,min.y*1e9,(max.x-min.x)*1e9,(max.y-min.y)*1e9,(gas,u,v)=>{
      const n=counts.get(gas) || 0;
      if(n>=6) return;
      points.push({x:min.x+u*1e-9,y:min.y+v*1e-9});
      counts.set(gas,n+1);
    });
    return points;
  }
  return {size,depth,density,gases,molecules,inspect,visit,nearest,labelPoints,pickPixel:.25e-9};
}
const air=makeAir();

function airRenderer() {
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
    air.visit(x,y,w,h,(gas,u,v)=>{
      const r=gas.r*k;
      g.drawImage(sprite(gas),u*k-r,v*k-r,r*2,r*2);
      if(labels>0) {
        g.globalAlpha=labels;
        g.fillStyle='#fffcf0';
        g.font='600 '+Math.round(.7*r)+'px system-ui';
        g.textAlign='center';
        g.textBaseline='middle';
        g.fillText(gas.symbol,u*k,v*k);
        g.globalAlpha=1;
      }
    });
  }
  let sample;
  return (ctx,{min,pixel},dpr)=>{
    const res=1e-9/pixel;
    if(res<.002) return;
    ctx.save();
    ctx.resetTransform();
    const {width:w,height:h}=ctx.canvas;
    const x=min.x*1e9, y=min.y*1e9, k=res*dpr;
    ctx.fillStyle='#102536';
    ctx.globalAlpha=Math.min(1,Math.log10(res/.002)/2);
    ctx.fillRect(0,0,w,h);
    if(res>1) {
      if(k<20) {
        if(!sample) {
          const tile=document.createElement('canvas');
          tile.width=tile.height=air.size*16;
          particles(tile.getContext('2d'),0,0,air.size,air.size,16,0);
          sample=filteredImage(tile);
        }
        const img=sample(air.size*k);
        const pattern=ctx.createPattern(img,'repeat');
        const ratio=air.size*k/img.width;
        pattern.setTransform(new DOMMatrix([ratio,0,0,ratio,-(x%air.size)*k,-(y%air.size)*k]));
        ctx.globalAlpha=Math.min(1,(res-1)/5);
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

// Projected molecular centres in nm. Drawing and picking share the same sites.
function waterLayer(frozen=false) {
  const pitch=.26,row=Math.sqrt(3)*pitch;
  const size=frozen?18*pitch:4.8,height=frozen?10*row:size;
  const distance=.09578,half=104.4776*Math.PI/360;
  const oxygen={symbol:'O',name:'Oxygen',r:.074,colors:['#ffe6b7','#f35430','#811533']};
  const hydrogen={symbol:'H',name:'Hydrogen',r:.041,colors:['#ffffff','#edf4ed','#598aa1']};
  const molecules=[];
  let seed=880;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  function molecule(x,y,angles) {
    const r=frozen?distance*Math.sqrt(8/9):distance;
    const arms=angles.map(a=>({x:r*Math.cos(a),y:r*Math.sin(a),...hydrogen}));
    molecules.push({x,y,atoms:[...arms,{x:0,y:0,...oxygen}]});
  }
  if(frozen) {
    // One puckered layer of ice Ih viewed along the hexagonal axis.
    // The projected O–O spacing is about .275 * sqrt(8/9) nm.
    // One possible repeating assignment. A donates along both diagonals,
    // B along the horizontal edge and away from the viewer. Its second
    // hydrogen projects behind O. Each in-layer edge has exactly one H.
    for(let i=0;i<6;i++) for(let j=0;j<10;j++) for(const shift of [0,.5]) {
      const x=3*pitch*(i+shift),y=row*(j+shift);
      molecule(x,y,[-2*Math.PI/3,2*Math.PI/3]);
      molecule(x+pitch,y,[Math.PI]);
    }
  } else {
    const gap=d=>Math.min(Math.abs(d),size-Math.abs(d));
    for(let i=0;i<4600 && molecules.length<202;i++) {
      const x=rand()*size,y=rand()*size,angle=rand()*2*Math.PI;
      if(molecules.some(m=>gap(m.x-x)**2+gap(m.y-y)**2<.266**2)) continue;
      molecule(x,y,[angle-half,angle+half]);
    }
  }
  function visit(x,y,w,h,fn) {
    for(let i=Math.floor((x-.15)/size);i<=(x+w+.15)/size;i++)
      for(let j=Math.floor((y-.15)/height);j<=(y+h+.15)/height;j++) {
        const dx=i*size-x,dy=j*height-y;
        for(const m of molecules) {
          const u=m.x+dx,v=m.y+dy;
          if(u>=-.15 && v>=-.15 && u<=w+.15 && v<=h+.15) fn(m,u,v);
        }
      }
  }
  function inspect(point,level,fluid,accept) {
    if(level<4) return fluid;
    let hit,bond,offsetAtom;
    visit(point.x*1e9-.5,point.y*1e9-.5,1,1,(m,u,v)=>{
      if(accept && !accept((u-.5)*1e-9+point.x,(v-.5)*1e-9+point.y)) return;
      for(const a of m.atoms) {
        if((u-.5+a.x)**2+(v-.5+a.y)**2>a.r*a.r) continue;
        hit=a;
        offsetAtom=atomOffset(u-.5+a.x,v-.5+a.y,a.r);
        if(frozen || level!==5 || !fluid.illustration) continue;
        // The pin can be anywhere on either atom. Resolve its offset
        // along and perpendicular to the actual bond in this molecule.
        const arm=a.symbol==='H' ? a : m.atoms[0];
        const axis={x:arm.x/distance,y:arm.y/distance};
        const x=(u-.5)*1e-9,y=(v-.5)*1e-9;
        const start=x*axis.x+y*axis.y;
        bond={measure:{axis,start,end:start+distance*1e-9,offset:y*axis.x-x*axis.y},
          observation:'O–H bond · '+(distance*10).toFixed(3)+' Å'};
      }
    });
    const layers=[...fluid.layers.slice(-1),{name:fluid.title,color:'#4899ac'}];
    const atom=level===5 && hit;
    return {offsetAtom,title:atom ? atom.name+' · '+atom.symbol : 'Water · H₂O',
      topic:atom ? 'water'+atom.symbol : 'water', layers,fluid:fluid.title,fluidTopic:fluid.topic,...bond};
  }
  return {size,height,molecules,visit,inspect,pickPixel:6e-12,edgePixel:1e-9/32};
}
const water=waterLayer(),iceWater=waterLayer(true);

function waterRenderer(water,background) {
  let sample;
  function paint(ctx,x,y,w,h,k,res,accept) {
    water.visit(x,y,w,h,(m,u,v)=>{
      if(accept && !accept((u+x)*1e-9,(v+y)*1e-9)) return;
      ctx.beginPath();
      for(const a of m.atoms.slice(0,-1)) {
        ctx.moveTo(u*k,v*k);ctx.lineTo((u+a.x)*k,(v+a.y)*k);
      }
      ctx.lineWidth=.043*k;ctx.strokeStyle='#e7e1bd';ctx.stroke();
      for(const a of m.atoms) {
        const x=(u+a.x)*k,y=(v+a.y)*k,r=a.r*k;
        const shade=ctx.createRadialGradient(x-.32*r,y-.38*r,.02*r,x,y,r);
        shade.addColorStop(0,a.colors[0]);shade.addColorStop(.52,a.colors[1]);shade.addColorStop(1,a.colors[2]);
        ctx.fillStyle=shade;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
        const labels=refinement(res*a.r,12,20);
        if(labels) {
          ctx.globalAlpha=labels;
          ctx.fillStyle=a.symbol==='H'?'#16495d':'#fff9dd';
          ctx.font='600 '+Math.round(r*.8)+'px system-ui';
          ctx.textAlign='center';ctx.textBaseline='middle';
          elementText(ctx,a.symbol,x,y);
          ctx.globalAlpha=1;
        }
      }
    });
  }
  function prepare() {
    if(sample) return;
    const tile=document.createElement('canvas');
    tile.width=1152;tile.height=Math.round(tile.width*water.height/water.size);
    paint(tile.getContext('2d'),0,0,water.size,water.height,tile.width/water.size,0);
    sample=filteredImage(tile);
  }
  return (ctx,viewport,dpr)=>{
    const res=1e-9/viewport.pixel;
    if(res<1) {
      if(!sample && res>1/3) viewport.ahead?.(prepare);
      return;
    }
    const k=res*dpr,x=viewport.min.x*1e9,y=viewport.min.y*1e9;
    const w=ctx.canvas.width,h=ctx.canvas.height;
    const opacity=refinement(res,1,16);
    ctx.save();ctx.resetTransform();
    ctx.fillStyle=background;ctx.globalAlpha=opacity;ctx.fillRect(0,0,w,h);
    // Repeat the cached tile in bulk water. Near a phase boundary,
    // place whole molecules as soon as the oxygen discs are visible.
    if(k<320 && res<160 && !viewport.acceptWater) {
      prepare();
      const tile=sample(water.size*k);
      const pattern=ctx.createPattern(tile,'repeat'),s=water.size*k/tile.width;
      pattern.setTransform(new DOMMatrix([s,0,0,water.height*k/tile.height,-(x%water.size)*k,-(y%water.height)*k]));
      ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);
    } else paint(ctx,x,y,w/k,h/k,k,res,viewport.acceptWater);
    ctx.restore();
  };
}
const drawWater=waterRenderer(water,'#135469');
const drawIceMolecules=waterRenderer(iceWater,'#284668');

// A representative growing face of ice Ih. Micrometres in the plane.
// A step is far thinner than its width on screen. The rim emphasises
// the edge between successive layers, like contrast microscopy.
const iceSurface=(()=>{
  const pitch=72;
  const islands=[
    [-4,1,[23,18,14.2,11,8.35,6.6,5.1,4,2.4,.75]],
    [22,-20,[11,8,4,3]],[-16,29,[6,3]],[24,18,[9,8,5.5,2]],
    [-29,-23,[8,5,3.8,1.3]],[22,-4,[2.8,1.7]],[-2,-28,[4.3,1.9]]
  ];
  const steps=[];
  for(const [x,y,radii] of islands) for(const [i,r] of radii.entries()) {
    const radius=a=>r*(1+.028*Math.cos(6*a)+.019*Math.sin(3*a+i)+.046*Math.sin(2*a+y));
    steps.push({x,y,r,radius});
  }
  // Put one step edge through the reference molecule.
  const bias=steps[7].radius(0);
  for(const step of steps) {step.x+=4-bias;step.y-=1;}
  function outline(step) {
    if(step.path) return step.path;
    const path=new Path2D();
    for(let i=0;i<256;i++) {
      const t=i*Math.PI/128,r=step.radius(t);
      path.lineTo(r*Math.cos(t),r*Math.sin(t));
    }
    path.closePath();
    return step.path=path;
  }
  function inspect(p,px,crystal) {
    if(px<.2e-9) return iceWater.inspect(p,px<iceWater.pickPixel?5:4,crystal);
    if(px>1.8e-7) return crystal;
    for(const step of steps) {
      const x=p.x*1e6-step.x,y=p.y*1e6-step.y;
      const u=x-pitch*Math.round(x/pitch),v=y-pitch*Math.round(y/pitch);
      if(Math.abs(Math.hypot(u,v)-step.radius(Math.atan2(v,u)))<px*4e6)
        return {...crystal,topic:'iceStep',title:'Growth step',observation:'Illustrative ice surface'};
    }
    return crystal;
  }
  function paint(c,v,dpr) {
    const px=v.pixel;
    if(px>4e-7) return;
    if(px>.2e-9) {
      const alpha=refinement(1/px,1/4e-7,1/1e-7)*refinement(px,.2e-9,1e-9);
      const k=1e-6*dpr/px,w=c.canvas.width/k,h=c.canvas.height/k;
      const x=v.min.x*1e6,y=v.min.y*1e6;
      c.save();c.resetTransform();c.globalAlpha=alpha;
      c.fillStyle='#7798b6';c.fillRect(0,0,c.canvas.width,c.canvas.height);
      c.scale(k,k);
      for(const step of steps) {
        const r=step.r*1.12;
        const u=step.x-x,a=u+pitch*Math.ceil((-u-r)/pitch);
        const t=step.y-y,b=t+pitch*Math.ceil((-t-r)/pitch);
        for(let i=a;i<w+r;i+=pitch) for(let j=b;j<h+r;j+=pitch) {
          const path=outline(step);
          c.save();c.translate(i,j);
          c.fillStyle='#edffff25';c.fill(path);
          c.lineWidth=2.2*px*1e6;
          c.strokeStyle='#3d6c9077';c.stroke(path);
          c.translate(-px*1e6,-px*1e6);
          c.lineWidth=1.1*px*1e6;c.strokeStyle='#f0fcffd9';c.stroke(path);
          c.restore();
        }
      }
      c.restore();
    }
    drawIceMolecules(c,v,dpr);
  }
  return {paint,inspect};
})();

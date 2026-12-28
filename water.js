// A single illustrative layer of H₂O in nm. The O–H geometry is fixed.
// The positions are a hard-core random pattern, not a liquid simulation.
function waterLayer() {
  const size=4.8, distance=.09578, half=104.4776*Math.PI/360;
  const oxygen={symbol:'O',name:'Oxygen',r:.074,colors:['#ffe6b7','#f35430','#811533']};
  const hydrogen={symbol:'H',name:'Hydrogen',r:.041,colors:['#ffffff','#edf4ed','#598aa1']};
  const molecules=[];
  let seed=880;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const gap=d=>Math.min(Math.abs(d),size-Math.abs(d));
  for(let i=0;i<4600 && molecules.length<202;i++) {
    const x=rand()*size,y=rand()*size,angle=rand()*2*Math.PI;
    if(molecules.some(m=>gap(m.x-x)**2+gap(m.y-y)**2<.266**2)) continue;
    const arms=[angle-half,angle+half].map(a=>({x:distance*Math.cos(a),y:distance*Math.sin(a),...hydrogen}));
    molecules.push({x,y,atoms:[...arms,{x:0,y:0,...oxygen}]});
  }
  function visit(x,y,w,h,fn) {
    for(let i=Math.floor((x-.15)/size);i<=(x+w+.15)/size;i++)
      for(let j=Math.floor((y-.15)/size);j<=(y+h+.15)/size;j++) {
        const dx=i*size-x,dy=j*size-y;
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
        if(level!==5 || !fluid.illustration) continue;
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
  return {size,molecules,visit,inspect,pickPixel:6e-12};
}
const water=waterLayer();

function waterRenderer() {
  let sample;
  function paint(ctx,x,y,w,h,k,res,accept) {
    water.visit(x,y,w,h,(m,u,v)=>{
      if(accept && !accept((u+x)*1e-9,(v+y)*1e-9)) return;
      ctx.beginPath();
      for(const a of m.atoms.slice(0,2)) {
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
  return (ctx,viewport,dpr)=>{
    const res=1e-9/viewport.pixel;
    if(res<1) return;
    const k=res*dpr,x=viewport.min.x*1e9,y=viewport.min.y*1e9;
    const w=ctx.canvas.width,h=ctx.canvas.height;
    const opacity=refinement(res,1,16);
    ctx.save();ctx.resetTransform();
    ctx.fillStyle='#135469';ctx.globalAlpha=opacity;ctx.fillRect(0,0,w,h);
    if(k<320 && res<160) {
      if(!sample) {
        const tile=document.createElement('canvas');
        tile.width=tile.height=1152;
        paint(tile.getContext('2d'),0,0,water.size,water.size,tile.width/water.size,0);
        sample=filteredImage(tile);
      }
      const tile=sample(water.size*k);
      const pattern=ctx.createPattern(tile,'repeat'),s=water.size*k/tile.width;
      pattern.setTransform(new DOMMatrix([s,0,0,s,-(x%water.size)*k,-(y%water.size)*k]));
      ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);
    } else paint(ctx,x,y,w/k,h/k,k,res,viewport.acceptWater);
    ctx.restore();
  };
}
const drawWater=waterRenderer();

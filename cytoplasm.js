// An illustrative plane of cytoplasm in nm. The small repeat is shared by
// both sections. Register it to the specimen, even across a tissue repeat.
function cytoplasmLayer() {
  const size=800, tau=Math.PI*2;
  const beads=[], pairs=[];
  let seed=396;
  const random=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const wrap=d=>d-size*Math.round(d/size);
  // Project a helix of actin subunits spaced about 2.7 nm apart onto
  // smooth periodic curves. A whole number of turns closes each repeat.
  for(const [offset,slope,bend,phase,count] of [[162,0,85,.8,325],[465,0,69,2.4,312],[92,1,39,0,429]]) {
    const strand=[];
    for(let i=0;i<count;i++) {
      const t=i*tau/count, a=6*i*tau/13;
      const x=size*i/count, y=offset+slope*x+bend*Math.sin(t+phase)+1.15*Math.sin(a);
      strand.push({x,y:y%size,depth:Math.cos(a)});
    }
    beads.push(...strand.sort((a,b)=>a.depth-b.depth));
  }
  // Each subunit is one ellipse. Leave clearance across the tile edges.
  for(let i=0;i<960 && pairs.length<152;i++) {
    const x=random()*size,y=random()*size,angle=random()*tau;
    const distance=p=>wrap(p.x-x)**2+wrap(p.y-y)**2;
    if(beads.some(p=>distance(p)<18**2) || pairs.some(p=>distance(p)<33**2)) continue;
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const lobe=(offset,a,b,small)=>({x:x-offset*sn,y:y+offset*cs,angle,cs,sn,a,b,small});
    pairs.push({x,y,parts:[lobe(4,11.8,8.7,false),lobe(-5.4,9.3,5.6,true)]});
  }
  function visit(x,y,w,h,paint) {
    // At close range the field crosses at most a few tile boundaries.
    for(let i=Math.floor((x-14)/size);i<=(x+w+14)/size;i++)
      for(let j=Math.floor((y-14)/size);j<=(y+h+14)/size;j++) {
        const dx=i*size-x,dy=j*size-y;
        for(const p of beads) {
          const u=p.x+dx,v=p.y+dy;
          if(u>=-2.4 && v>=-2.4 && u<=w+2.4 && v<=h+2.4) paint(p,u,v);
        }
        for(const pair of pairs) {
          const u=pair.x+dx,v=pair.y+dy;
          if(u>=-14 && v>=-14 && u<=w+14 && v<=h+14)
            for(const p of pair.parts) paint(p,p.x+dx,p.y+dy);
        }
      }
  }
  function nearest(point,inspect) {
    const candidates=pairs.map(p=>({
      dx:wrap(p.x-point.x*1e9),dy:wrap(p.y-point.y*1e9)
    })).sort((a,b)=>a.dx*a.dx+a.dy*a.dy-b.dx*b.dx-b.dy*b.dy);
    for(const {dx,dy} of candidates) {
      const q={x:point.x+dx*1e-9,y:point.y+dy*1e-9};
      if(inspect(q,2).ribosome) return q;
    }
  }
  function inspect(point,level,layers,coverage) {
    let hit;
    visit(point.x*1e9,point.y*1e9,0,0,(p,u,v)=>{
      if(p.angle===undefined ? u*u+v*v<=2.4**2 :
        ((p.cs*u+p.sn*v)/p.a)**2+((p.cs*v-p.sn*u)/p.b)**2<=1) hit=p;
    });
    if(!hit) {
      const fluid={title:'Cytosol',layers,cytoplasm:true,
        description:'This fluid surrounds the ribosomes and actin filaments. Zoom in to see the water. Dissolved ions and other proteins are omitted.'};
      if(level<4) fluid.find={label:'Find a ribosome',span:85e-9,target:scene=>nearest(point,scene.inspect)};
      return water.inspect(point,level,fluid);
    }
    const todo=coverage.at('cytoplasm',level);
    if(hit.angle===undefined) return {title:'Actin filament',layers,todo,cytoplasm:true,
      description:'Each blue bead represents one actin protein. They twist together to form a filament about 7 nm wide. Motor proteins travel along these filaments carrying cargo through the cell.'};
    const title=level===2?'Ribosome':hit.small?'Small subunit · 40S':'Large subunit · 60S';
    const description=level===2?'A ribosome reads messenger RNA and builds a protein. Zoom in to see its two subunits.' :
      hit.small?'The purple small subunit of the ribosome reads messenger RNA.' :
        'The gold large subunit of the ribosome joins amino acids into a growing protein.';
    const find=level===2 ? {label:'See the subunits',span:85e-9,target:()=>point} : undefined;
    return {title,description,layers,todo,find,cytoplasm:true,ribosome:true};
  }
  return {size,visit,inspect,nearest};
}
const cytoplasm=cytoplasmLayer();

function cytoplasmRenderer() {
  const {size,visit}=cytoplasm;
  let sample,field;
  function paint(c,x,y,k,checks) {
    visit(x,y,c.canvas.width/k,c.canvas.height/k,(p,u,v)=>{
      const bead=p.angle===undefined;
      const colors=!bead ? p.small ? ['#efbbde','#a75b9e','#472451'] : ['#fff8a4','#ed9c39','#9b392b'] :
        p.depth>0 ? ['#b2f6f7','#318eac','#123357'] : ['#54aecb','#235188','#171d46'];
      c.setTransform(k,0,0,k,k*u,k*v);
      if(!bead) c.rotate(p.angle);
      c.scale(p.a ?? 2.4,p.b ?? 2.4);
      const shade=c.createRadialGradient(-.26,-.34,.04,0,0,1.05);
      shade.addColorStop(0,colors[0]);shade.addColorStop(.58,colors[1]);shade.addColorStop(1,colors[2]);
      c.fillStyle=shade;
      c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();
      if(checks) {
        c.resetTransform();
        c.fillStyle=checks;c.fill();
      }
    });
    c.resetTransform();
  }
  // Small-scale views use a filtered tile. At high magnification draw only
  // visible subunits over water, with one scratch surface per renderer.
  return (ctx,viewport,dpr,unfinished)=>{
    const x=viewport.min.x*1e9,y=viewport.min.y*1e9,k=dpr*1e-9/viewport.pixel;
    if(viewport.pixel>=1e-9) {
      if(!sample) {
        const tile=document.createElement('canvas');
        tile.width=tile.height=size*1.5;
        const c=tile.getContext('2d');
        c.fillStyle='#92c789';c.fillRect(0,0,tile.width,tile.height);
        paint(c,0,0,tile.width/size);
        sample=filteredImage(tile);
      }
      const tile=sample(size*k);
      return {pattern:ctx.createPattern(tile,'repeat'),
        matrix:new DOMMatrix().translate(-(x%size)*k,-(y%size)*k).scale(size*k/tile.width)};
    }
    field ??=document.createElement('canvas');
    const {width,height}=ctx.canvas;
    if(field.width!==width || field.height!==height) {
      field.width=width;field.height=height;
    }
    const c=field.getContext('2d');
    c.fillStyle='#92c789';c.fillRect(0,0,width,height);
    drawWater(c,viewport,dpr);
    const checks=unfinished && c.createPattern(unfinished,'repeat');
    if(checks) checks.setTransform(new DOMMatrix().scale(dpr));
    paint(c,x,y,k,checks);
    return {pattern:ctx.createPattern(field,'no-repeat'),matrix:new DOMMatrix()};
  };
}

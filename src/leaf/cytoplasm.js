// An illustrative plane of cytoplasm in nm. The small repeat is anchored
// to the specimen, even across a tissue repeat.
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
  // Continuous tubules and a Golgi stack in the plane behind the free
  // ribosomes. Paths are in nm. Duplicate the joins across tile edges.
  const pen=document.createElement('canvas').getContext('2d');
  pen.lineCap='round';
  const network=[];
  function add(topic,title,d,width,color,light) {
    const path=new Path2D(d);
    network.push({topic,title,path,width,color,light});
  }
  add('er','Endoplasmic reticulum',
    'M-60 153 Q0 120 60 87 C270 -20 202 292 383 169 S620 219 740 153 Q800 120 860 87 '+
    'M146 68 C128 239 4 269 86 441 S-3 637 79 741 Q126 800 144 859 '+
    'M79 -59 Q126 0 144 59 L146 68 M55 316 C299 327 238 54 484 131 '+
    'M752 144 C704 262 797 406 692 499 S749 713 622 830 M647 -30 L622 30 Q540 125 682 163',
    46,'#255d78','#7bc8c9');
  for(let i=0;i<5;i++) {
    const x=202+Math.abs(2-i)*20,y=422+i*56;
    add('golgi','Golgi apparatus','M'+x+' '+y+' Q408 '+(y-111)+' '+(808-x)+' '+y,
      43,'#984751',i<2?'#fda665':'#ffce87');
  }
  for(const [x,y] of [[151,457],[186,590],[293,704],[592,695],[645,533],[633,402],[548,313]]) {
    // A round cap on a near-zero segment can lose its pattern at high
    // magnification. Use the same filled discs for painting and picking.
    network.push({topic:'vesicle',title:'Transport vesicle',centre:{x,y},width:57,
      color:'#923d61',light:'#eda994'});
  }
  function inspect(point,level,layers) {
    let hit;
    visit(point.x*1e9,point.y*1e9,0,0,(p,u,v)=>{
      if(p.angle===undefined ? u*u+v*v<=2.4**2 :
        ((p.cs*u+p.sn*v)/p.a)**2+((p.cs*v-p.sn*u)/p.b)**2<=1) hit=p;
    });
    if(!hit) {
      const x=repeatOffset(point.x*1e9,size),y=repeatOffset(point.y*1e9,size);
      for(let i=network.length-1;i>=0;i--) {
        const {topic,title,path,width,centre}=network[i];
        const contains=d=>{
          if(centre) return (x-centre.x)**2+(y-centre.y)**2<=(d/2)**2;
          pen.lineWidth=d;
          return pen.isPointInStroke(path,x,y);
        };
        if(!contains(width)) continue;
        const host={topic,title,cytoplasm:true,layers};
        if(level<4) return host;
        return contains(width-9) ? water.inspect(point,level,host) :
          materials.inspect('lipid',point,level,host);
      }
      const fluid={title:'Cytosol',topic:'cytosol',layers,cytoplasm:true};
      return water.inspect(point,level,fluid);
    }
    if(hit.angle===undefined) return materials.inspect('actin',point,level,
      {title:'Actin filament',topic:'actin',layers,cytoplasm:true});
    const title=level===2?'Ribosome':hit.small?'Small subunit · 40S':'Large subunit · 60S';
    const topic=level===2?'ribosome':hit.small?'smallSubunit':'largeSubunit';
    return materials.inspect('rna',point,level,{title,topic,layers,cytoplasm:true,ribosome:true});
  }
  return {size,network,visit,inspect,nearest};
}
const cytoplasm=cytoplasmLayer();

function cytoplasmRenderer() {
  const {size,network,visit}=cytoplasm;
  let sample,field;
  const lobes=new Map();
  function sprite(colors) {
    const key=colors[0];
    if(lobes.has(key)) return lobes.get(key);
    const tile=document.createElement('canvas');
    tile.width=tile.height=96;
    const c=tile.getContext('2d');
    c.setTransform(48,0,0,48,48,48);
    shade(c,colors);
    lobes.set(key,tile);
    return tile;
  }
  function shade(c,colors) {
    const g=c.createRadialGradient(-.26,-.34,.04,0,0,1.05);
    g.addColorStop(0,colors[0]);g.addColorStop(.58,colors[1]);g.addColorStop(1,colors[2]);
    c.fillStyle=g;
    c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();
  }
  function paint(c,x,y,k,viewport,dpr) {
    const w=c.canvas.width/k,h=c.canvas.height/k;
    const waterPattern=viewport?.pixel<.25e-9 && c.createPattern(c.canvas,'no-repeat');
    c.lineCap='round';
    for(let i=Math.floor(x/size);i<=(x+w)/size;i++)
      for(let j=Math.floor(y/size);j<=(y+h)/size;j++) {
        c.save();
        c.setTransform(k,0,0,k,k*(i*size-x),k*(j*size-y));
        c.beginPath();c.rect(0,0,size,size);c.clip();
        for(const {path,width,color,light,centre} of network) {
          const layer=(color,d)=>{
            if(centre) {
              c.beginPath();c.arc(centre.x,centre.y,d/2,0,Math.PI*2);
              c.fillStyle=color;c.fill();
            } else {
              c.strokeStyle=color;c.lineWidth=d;c.stroke(path);
            }
          };
          // Overlaps stay legible through the lumen at cell scale. As
          // individual lipids resolve the membrane replaces this shading.
          layer(color+'bb',width);
          if(viewport) materials.field('lipid').paint(c,viewport,dpr,p=>layer(p,width));
          layer(light+'c9',width-9);
          layer('#fff7cb39',width*.55);
          layer('#fffbcc27',width*.26);
          if(waterPattern) {
            // Reuse the water already painted in the surrounding cytosol.
            waterPattern.setTransform(c.getTransform().inverse());
            layer(waterPattern,width-9);
          }
        }
        c.restore();
      }
    visit(x,y,c.canvas.width/k,c.canvas.height/k,(p,u,v)=>{
      const bead=p.angle===undefined;
      const colors=!bead ? p.small ? ['#efbbde','#a75b9e','#472451'] : ['#fff8a4','#ed9c39','#9b392b'] :
        p.depth>0 ? ['#b2f6f7','#318eac','#123357'] : ['#54aecb','#235188','#171d46'];
      c.setTransform(k,0,0,k,k*u,k*v);
      if(!bead) c.rotate(p.angle);
      c.scale(p.a ?? 2.4,p.b ?? 2.4);
      // Hundreds of subunits share four appearances in the wide view.
      if(k<4) c.drawImage(sprite(colors),-1,-1,2,2);
      else shade(c,colors);
      if(viewport && viewport.pixel<1e-9/58) {
        c.resetTransform();
        materials.field(bead?'actin':'rna').paint(c,viewport,dpr,p=>{c.fillStyle=p;c.fill()});
      }
    });
    c.resetTransform();
  }
  // Small-scale views use a filtered tile. At high magnification draw only
  // visible subunits over water, with one scratch surface per renderer.
  return (ctx,viewport,dpr)=>{
    const x=viewport.min.x*1e9,y=viewport.min.y*1e9,k=dpr*1e-9/viewport.pixel;
    if(viewport.pixel>=1e-9) {
      if(!sample) {
        const tile=document.createElement('canvas');
        tile.width=tile.height=size;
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
    surfaceAngle.set(c,surfaceAngle.get(ctx));
    c.fillStyle='#92c789';c.fillRect(0,0,width,height);
    drawWater(c,viewport,dpr);
    paint(c,x,y,k,viewport,dpr);
    return {pattern:ctx.createPattern(field,'no-repeat'),matrix:new DOMMatrix()};
  };
}

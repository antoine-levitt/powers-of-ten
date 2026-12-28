// Atomic projections and small molecules, in nanometres. Atom symbols,
// shading and picking are shared between the different compartments.
const chemistry=(()=>{
  const palette={
    C:['Carbon','#748d99','#142639'],N:['Nitrogen','#5298eb','#1e3171'],
    O:['Oxygen','#f15b42','#821728'],P:['Phosphorus','#ff933d','#922c00'],
    S:['Sulfur','#ffdb52','#956b13'],K:['Potassium ion','#c492f9','#65349c'],
    Si:['Silicon','#6ea8e4','#223765'],Fe:['Iron','#efaa49','#873e27'],
    Cl:['Chloride ion','#a0e869','#256549']
  };
  const sprites=new Map();
  function sphere(c,x,y,r,color,dark,label,res) {
    if(!sprites.has(color)) {
      const tile=document.createElement('canvas');
      tile.width=tile.height=192;
      const g=tile.getContext('2d');
      const shade=g.createRadialGradient(65,57,1,96,96,96);
      shade.addColorStop(0,'#fff9db');shade.addColorStop(.52,color);shade.addColorStop(1,dark);
      g.fillStyle=shade;g.beginPath();g.arc(96,96,96,0,Math.PI*2);g.fill();
      sprites.set(color,tile);
    }
    c.drawImage(sprites.get(color),x-r,y-r,2*r,2*r);
    if(label && r*res>13) {
      c.textBaseline='middle';c.textAlign='center';c.fillStyle='#fffcf4';
      c.font='600 '+(.76*r)+'px system-ui';elementText(c,label,x,y);
    }
  }
  function atom(c,x,y,el,res,r=.069) {
    const [,color,dark]=palette[el];
    sphere(c,x,y,r,color,dark,el,res);
  }
  function identify(el,parent,offsetAtom) {
    return {...parent,offsetAtom,title:palette[el][0]+' · '+el,topic:'atom'+el,
      layers:[...parent.layers.slice(-1),{name:parent.title,color:'#527575'}],
      host:parent.title,hostTopic:parent.topic,todo:undefined};
  }
  const small={};
  for(const name of ['GLC','ATP','ADA']) {
    const {sites,bonds}=atomicSites[name];
    small[name]={sites:sites.map(([el,x,y])=>({el,x:x/1000,y:y/1000})),bonds};
  }
  function molecule(c,name,x,y,res) {
    const {sites,bonds}=small[name];
    c.beginPath();
    for(const [a,b] of bonds) {
      c.moveTo(x+sites[a].x,y+sites[a].y);
      c.lineTo(x+sites[b].x,y+sites[b].y);
    }
    c.lineWidth=.031;c.strokeStyle='#c9d6c1';c.stroke();
    for(const s of sites) atom(c,x+s.x,y+s.y,s.el,res,.055);
  }
  function pick(name,u,v,parent) {
    const {sites}=small[name];
    for(let i=sites.length-1;i>=0;i--) {
      const {x,y,el}=sites[i];
      if((x-u)**2+(y-v)**2<=.055**2) return identify(el,parent,atomOffset(x-u,y-v,.055));
    }
    return parent;
  }

  // Split measured projections into 1 nm bins. Sort the visible set in
  // the original depth order so a pan cannot reorder overlapping atoms.
  function projection(key) {
    let bins;
    function near(x,y,r) {
      if(!bins) {
        const bytes=Uint8Array.from(atob(atomicSites[key]),ch=>ch.charCodeAt(0));
        const data=new DataView(bytes.buffer);
        bins=new Map();
        for(let i=0;i<bytes.length;i+=5) {
          const x=data.getInt16(i,true)*.001,y=data.getInt16(i+2,true)*.001;
          const k=Math.floor(x)+32*Math.floor(y);
          if(!bins.has(k)) bins.set(k,[]);
          bins.get(k).push({x,y,el:String.fromCharCode(bytes[i+4]),i});
        }
      }
      const result=[];
      for(let j=Math.floor(y-r);j<=y+r;j++) for(let i=Math.floor(x-r);i<=x+r;i++) {
        const list=bins.get(i+32*j);
        if(list) for(const a of list) if(Math.abs(x-a.x)<=r && Math.abs(y-a.y)<=r) result.push(a);
      }
      return result;
    }
    function hit(x,y) {
      let best;
      for(const a of near(x,y,.069))
        if((x-a.x)**2+(y-a.y)**2<=.069**2 && (!best || a.i>best.i)) best=a;
      return best && {el:best.el,offsetAtom:atomOffset(best.x-x,best.y-y)};
    }
    function paint(c,res) {
      const alpha=refinement(res,95,215);
      if(!alpha) return;
      const inv=c.getTransform().inverse(),w=c.canvas.width,h=c.canvas.height;
      const {x,y}=inv.transformPoint({x:w/2,y:h/2});
      const r=Math.hypot(w,h)*Math.hypot(inv.a,inv.b)/2+.07;
      if(Math.abs(x)>7+r || Math.abs(y)>7+r) return;
      c.save();c.globalAlpha=alpha;
      for(const a of near(x,y,r).sort((a,b)=>a.i-b.i)) atom(c,a.x,a.y,a.el,0);
      c.restore();
    }
    return {hit,paint};
  }
  return {sphere,atom,identify,molecule,pick,antenna:projection('antenna'),core:projection('nucleosome')};
})();

// Distinct fluids share water and a few representative solutes. Concentrations
// and projected positions are illustrative. Distances are in nm throughout.
function cellFluid(kind) {
  const size=kind==='stroma'?56:kind==='nucleolus'?88:16;
  const particles=[];
  let seed=kind.charCodeAt(0)*749+54;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  function add(topic,title,r,count,color,dark,symbol) {
    for(let i=0;i<count*40 && count>0;i++) {
      const x=r+.1+rand()*(size-2*r-.2),y=r+.1+rand()*(size-2*r-.2);
      if(particles.some(p=>(x-p.x)**2+(y-p.y)**2<(r+p.r+.14)**2)) continue;
      particles.push({x,y,r,topic,title,color,dark,symbol});
      count--;
    }
  }
  if(kind==='stroma') add('rubisco','Rubisco',5.7,11,'#8bd497','#165951');
  if(kind==='nucleolus') {
    add('precursor','Ribosome precursor',10,10,'#dc9be1','#593979');
    add('rRNA','Ribosomal RNA',3.3,25,'#57dce0','#18468d');
  }
  if(kind==='vacuole') add('glucose','Glucose',.43,7,'#ffb438','#964627','GLC');
  if(kind==='matrix' || kind==='stroma') add('atp','ATP',.88,kind==='matrix'?3:13,'#ec9338','#92372d','ATP');
  if(kind==='vacuole' || kind==='matrix') {
    add('potassium','Potassium ion · K⁺',.145,9,'#c492f9','#65349c','K⁺');
    add('chloride','Chloride ion · Cl⁻',.18,9,'#a0e869','#256549','Cl⁻');
  }
  function inspect(point,level,host) {
    if(level<3) return host;
    const x=point.x*1e9%size,y=point.y*1e9%size;
    for(const p of particles) {
      if(level===3 && p.r<1 || (x-p.x)**2+(y-p.y)**2>p.r**2) continue;
      const hit={...host,title:p.title,topic:p.topic,host:host.title,hostTopic:host.topic,
        layers:[...host.layers.slice(-1),{name:host.title,color:p.dark}]};
      if(p.topic==='potassium' || p.topic==='chloride') hit.offsetAtom=atomOffset(p.x-x,p.y-y,p.r);
      if(p.r>=1) return materials.inspect(p.topic==='rubisco'?'rubisco':'rna',point,level,hit);
      return level===5 && (p.symbol==='GLC'||p.symbol==='ATP') ?
        chemistry.pick(p.symbol,x-p.x,y-p.y,hit) : hit;
    }
    return water.inspect(point,level,host);
  }
  function draw(c,p,x,y,res,viewport,dpr) {
    const {sphere}=chemistry;
    if(p.r>=1) {
      sphere(c,x,y,p.r,p.color,p.dark);
      // The lobes suggest the symmetry of the enzyme. The precursor
      // and the RNA coil have a less regular contour.
      const enzyme=p.topic==='rubisco';
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        const d=p.r*(enzyme ? .59:.5+.13*Math.cos(i*7.8));
        sphere(c,x+d*Math.cos(a),y+d*Math.sin(a),p.r*(i%2 ? .31:.4),
          i%2?p.color:enzyme?'#bce681':'#80c9dd',p.dark);
      }
      if(res>58) materials.field(enzyme?'rubisco':'rna').paint(c,viewport,dpr,pattern=>{
        c.fillStyle=pattern;c.beginPath();c.arc(x,y,p.r,0,2*Math.PI);c.fill();
      });
      return;
    }
    const molecular=p.symbol==='GLC' || p.symbol==='ATP';
    const detail=molecular?refinement(res,12,48):0;
    c.save();
    c.globalAlpha=1-.39*detail;
    sphere(c,x,y,p.r,p.color,p.dark,molecular?null:p.symbol,res);
    if(detail) {
      c.globalAlpha=detail;
      chemistry.molecule(c,p.symbol,x,y,res);
    }
    c.restore();
  }
  let sample;
  function paint(c,viewport,dpr) {
    const res=1e-9/viewport.pixel,k=res*dpr;
    if(res<.22) return;
    drawWater(c,viewport,dpr);
    const x=viewport.min.x*1e9%size,y=viewport.min.y*1e9%size;
    c.save();c.resetTransform();
    const w=c.canvas.width,h=c.canvas.height;
    const opacity=refinement(res,size===16?1.6:.25,size===16?6:1.6);
    if(opacity && res<11) {
      if(!sample) {
        const tile=document.createElement('canvas');
        tile.width=tile.height=size*10;
        const g=tile.getContext('2d');
        g.scale(10,10);
        for(const p of particles) draw(g,p,p.x,p.y,10);
        sample=filteredImage(tile);
      }
      const tile=sample(size*k),scale=size*k/tile.width;
      const pat=c.createPattern(tile,'repeat');
      pat.setTransform(new DOMMatrix([scale,0,0,scale,-x*k,-y*k]));
      c.globalAlpha=opacity;c.fillStyle=pat;c.fillRect(0,0,w,h);
    } else if(opacity) {
      c.scale(k,k);
      for(let i=-1;i*size<=x+w/k;i++) for(let j=-1;j*size<=y+h/k;j++)
        for(const p of particles) {
          const u=p.x+i*size-x,v=p.y+j*size-y;
          if(u>=-p.r && v>=-p.r && u<=w/k+p.r && v<=h/k+p.r) draw(c,p,u,v,res,viewport,dpr);
        }
    }
    c.restore();
  }
  return {inspect,paint,particles,size};
}

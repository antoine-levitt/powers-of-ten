// Atomic projections and small molecules, in nanometres. Atom symbols,
// shading and picking are shared between the different compartments.
const chemistry=(()=>{
  const palette={
    I:['Iodine','#b28ad6','#47284e'],
    H:['Hydrogen','#edf4ed','#598aa1'],
    Ca:['Calcium ion','#a284de','#50326e'],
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
  // PubChem CID 5988, 3D conformer. Project (x, y cos t + z sin t)
  // at t=0.299 radians, in pm relative to O3. Omit hydrogen.
  const sucrose={sites:[["O",-240,-22],["O",-153,-99],["O",0,0],["O",-400,-194],["O",-555,45],["O",29,59],["O",268,-184],["O",222,172],["O",-289,-285],["O",-231,247],["O",291,-91],["C",-242,-129],["C",-386,-129],["C",-416,19],["C",-348,69],["C",-18,-97],["C",72,-64],["C",219,-53],["C",236,36],["C",133,8],["C",-202,-260],["C",-293,210],["C",166,-113]],
    bonds:[[0,11],[0,14],[1,11],[1,15],[2,15],[2,19],[3,12],[4,13],[5,16],[6,17],[7,18],[8,20],[9,21],[10,22],[11,12],[11,20],[12,13],[13,14],[14,21],[15,16],[16,17],[17,18],[18,19],[19,22]]};
  const small={};
  for(const name of ['GLC','ATP','ADA','sucrose']) {
    const {sites,bonds}=name==='sucrose'?sucrose:atomicSites[name];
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
  if(kind==='nucleolus') return nucleolarField();
  const size=kind==='stroma'?56:16;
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
  if(kind==='phloem') {
    particles.push({x:8,y:8,r:.68,topic:'sucrose',title:'Sucrose',color:'#ffbb55',dark:'#924b26',symbol:'sucrose'});
    add('sucrose','Sucrose',.68,16,'#ffbb55','#924b26','sucrose');
  }
  if(kind==='vacuole') add('glucose','Glucose',.43,7,'#ffb438','#964627','GLC');
  if(kind==='matrix' || kind==='stroma') add('atp','ATP',.88,kind==='matrix'?3:13,'#ec9338','#92372d','ATP');
  if(kind==='vacuole' || kind==='matrix') {
    add('potassium','Potassium ion · K⁺',.145,9,'#c492f9','#65349c','K⁺');
    add('chloride','Chloride ion · Cl⁻',.18,9,'#a0e869','#256549','Cl⁻');
  }
  function inspect(point,level,host) {
    if(level<3) return host;
    const x=repeatOffset(point.x*1e9,size),y=repeatOffset(point.y*1e9,size);
    for(const p of particles) {
      if(level===3 && p.r<1 || (x-p.x)**2+(y-p.y)**2>p.r**2) continue;
      const hit={...host,title:p.title,topic:p.topic,host:host.title,hostTopic:host.topic,
        layers:[...host.layers.slice(-1),{name:host.title,color:p.dark}]};
      if(p.topic==='potassium' || p.topic==='chloride') hit.offsetAtom=atomOffset(p.x-x,p.y-y,p.r);
      if(p.r>=1) return materials.inspect('rubisco',point,level,hit);
      return level===5 && (p.symbol==='GLC'||p.symbol==='ATP'||p.symbol==='sucrose') ?
        chemistry.pick(p.symbol,x-p.x,y-p.y,hit) : hit;
    }
    return water.inspect(point,level,host);
  }
  function draw(c,p,x,y,res,viewport,dpr) {
    const {sphere}=chemistry;
    if(p.r>=1) {
      sphere(c,x,y,p.r,p.color,p.dark);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        const d=p.r*.59;
        sphere(c,x+d*Math.cos(a),y+d*Math.sin(a),p.r*(i%2 ? .31:.4),
          i%2?p.color:'#bce681',p.dark);
      }
      if(res>58) materials.field('rubisco').paint(c,viewport,dpr,pattern=>{
        c.fillStyle=pattern;c.beginPath();c.arc(x,y,p.r,0,2*Math.PI);c.fill();
      });
      return;
    }
    const molecular=p.symbol==='GLC' || p.symbol==='ATP' || p.symbol==='sucrose';
    const detail=molecular?refinement(res,12,48):0;
    c.save();
    if(p.symbol==='sucrose' && detail) {
      // The molecular picker reserves this whole disk for the sugar.
      // Cover the underlying water completely once the atoms resolve.
      c.globalAlpha=detail;c.fillStyle='#135469';
      c.beginPath();c.arc(x,y,p.r,0,2*Math.PI);c.fill();
    }
    c.globalAlpha=1-(p.symbol==='sucrose'?1:.39)*detail;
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

// A nucleolus has clusters of ribosome precursors and shorter folded
// stretches of RNA. This is a schematic distribution, in nanometres.
function nucleolarField() {
  const size=1152,step=36,n=size/step;
  const bins=Array.from({length:n*n},()=>[]);
  const wrap=i=>(i%n+n)%n;
  const bucket=(i,j)=>bins[wrap(i)+n*wrap(j)];
  let seed=49832,sample,probe;
  const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  function visit(x,y,w,h,reach,fn) {
    for(let i=Math.floor((x-reach)/step);i<=Math.floor((x+w+reach)/step);i++)
      for(let j=Math.floor((y-reach)/step);j<=Math.floor((y+h+reach)/step);j++) {
        const dx=(i-wrap(i))*step-x,dy=(j-wrap(j))*step-y;
        for(const p of bucket(i,j)) {
          const u=p.x+dx,v=p.y+dy;
          if(u>=-reach && v>=-reach && u<=w+reach && v<=h+reach && fn(p,u,v)) return p;
        }
      }
  }
  function shape(large) {
    const path=new Path2D(),fold=new Path2D(),tau=2*Math.PI;
    const phase=rand()*tau,arms=large?4+(rand()*3|0):3;
    const depth=large?.15:.21;
    const points=[];
    for(let i=0;i<48;i++) {
      const t=i*tau/48,a=t+phase;
      const r=.77+depth*Math.sin(t*arms)+.06*Math.sin(3*t+phase);
      const x=r*Math.cos(a),y=r*Math.sin(a);
      path.lineTo(x,y);
      if(i%4===0) points.push([x*.68,y*.68]);
    }
    path.closePath();
    // A continuous fold winds through each irregular outline.
    fold.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i];
      fold.quadraticCurveTo(i%2?-y*.72:x*1.35,i%2?x*.72:y*1.35,x,y);
    }
    const tile=document.createElement('canvas'),g=tile.getContext('2d');
    tile.width=tile.height=large?160:72;
    const k=tile.width/2;
    g.setTransform(k,0,0,k,k,k);
    const light=g.createLinearGradient(-.6,-.7,.45,.8);
    light.addColorStop(0,large?'#f0b5de':'#92ebe0');
    light.addColorStop(1,large?'#70498a':'#24678b');
    g.fillStyle=light;g.fill(path);g.clip(path);
    g.strokeStyle=large?'#703c71':'#194a76';g.lineWidth=.19;g.stroke(fold);
    g.strokeStyle=large?'#9ae3de':'#abfff1';g.lineWidth=.082;g.stroke(fold);
    if(large) {
      const count=3+(rand()*4|0);
      for(let i=0;i<count;i++) {
        const [x,y]=points[Math.floor((i+rand())*points.length/count)];
        const d=.54+.55*rand();
        chemistry.sphere(g,x*d,y*d,.14+.14*rand(),'#da89c5','#643763');
      }
    }
    return {path,tile};
  }
  function populate() {
    if(probe) return;
    probe=document.createElement('canvas').getContext('2d');
    for(const large of [true,false]) {
      const styles=Array.from({length:12},()=>shape(large));
      const topic=large?'precursor':'rRNA',title=large?'Ribosome precursor':'Ribosomal RNA';
      const count=large?4800:9400;
      for(let i=0;i<count;i++) {
        const x=size*rand(),y=size*rand(),r=large?8+rand()*4:2.6+rand()*1.7;
        // A smooth periodic density bias leaves open pockets between
        // clusters. Neighbour tests span the seam in both directions.
        const a=x*2*Math.PI/size,b=y*2*Math.PI/size;
        const band=Math.sin(6*a+2*Math.cos(4*b))+Math.cos(5*b-3*a)+.5*Math.sin(13*b+9*a);
        if(rand()>.53+.38*band) continue;
        if(visit(x,y,0,0,r+13,(q,u,v)=>u*u+v*v<(r+q.r+.5)**2)) continue;
        bucket(Math.floor(x/step),Math.floor(y/step)).push({x,y,r,topic,title,...styles[i%styles.length]});
      }
    }
  }
  function target(topic,centre) {
    populate();
    let closest=Infinity,result;
    visit(centre.x*1e9,centre.y*1e9,0,0,160,(p,u,v)=>{
      if(p.topic===topic && u*u+v*v<closest) {
        closest=u*u+v*v;
        result={x:centre.x+u*1e-9,y:centre.y+v*1e-9};
      }
    });
    return result;
  }
  function inspect(point,level,host) {
    if(level<3) return host;
    populate();
    const p=visit(point.x*1e9,point.y*1e9,0,0,12,(q,u,v)=>
      u*u+v*v<=q.r*q.r && probe.isPointInPath(q.path,-u/q.r,-v/q.r));
    if(!p) return water.inspect(point,level,host);
    return materials.inspect('rna',point,level,{...host,title:p.title,topic:p.topic,host:host.title,
      hostTopic:host.topic,layers:[...host.layers.slice(-1),{name:host.title,color:'#593979'}]});
  }
  function paint(c,viewport,dpr) {
    const res=1e-9/viewport.pixel,k=res*dpr;
    if(res<.22) return;
    populate();
    drawWater(c,viewport,dpr);
    const x=viewport.min.x*1e9%size,y=viewport.min.y*1e9%size;
    const w=c.canvas.width,h=c.canvas.height;
    c.save();c.resetTransform();
    c.globalAlpha=refinement(res,.22,1.35);
    function particle(g,p,u,v) {
      g.drawImage(p.tile,u-p.r,v-p.r,2*p.r,2*p.r);
    }
    if(k<1.6) {
      if(!sample) {
        const tile=document.createElement('canvas');
        tile.width=tile.height=size;
        const g=tile.getContext('2d');
        visit(0,0,size,size,12,(p,u,v)=>particle(g,p,u,v));
        sample=filteredImage(tile);
      }
      const tile=sample(size*k),scale=size*k/tile.width,pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([scale,0,0,scale,-x*k,-y*k]));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    } else {
      c.scale(k,k);
      visit(x,y,w/k,h/k,12,(p,u,v)=>{
        particle(c,p,u,v);
        if(res>58) {
          c.save();c.translate(u,v);c.scale(p.r,p.r);
          materials.field('rna').paint(c,viewport,dpr,pattern=>{c.fillStyle=pattern;c.fill(p.path);});
          c.restore();
        }
      });
    }
    c.restore();
  }
  return {inspect,paint,target};
}

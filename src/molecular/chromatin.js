// Nanometres in the local frame of each nucleus. The core comes from
// 9K42. The paths of the chromatin fibres between cores are illustrative.
function chromatinLayer(sites) {
  const size=864, step=24, cells=size/step;
  const buckets=Array.from({length:cells*cells},()=>[]);
  const wrap=i=>(i%cells+cells)%cells;
  const bin=(i,j)=>buckets[wrap(i)+cells*wrap(j)];
  const radius=7;
  const chains=sites.map(chain=>chain.map(([x,y,z])=>({
    x:(2*y-x)/Math.sqrt(5)/100,y:z/100,z:(2*x+y)/Math.sqrt(5)/100
  })));
  const [a,b]=chains.slice(8);
  const mid=(p,q)=>({x:(p.x+q.x)/2,y:(p.y+q.y)/2});
  const right=mid(a[0],b[0]), left=mid(a.at(-1),b.at(-1));
  const cores=[];
  // A segment with identical ends is an amino acid. The same ordered
  // primitives serve the painter, the inspector and the coverage mask.
  function segment(p,q,r,kind,index) {
    return {p,q,r,kind,index,z:((p.z||0)+(q.z||0))/2};
  }
  for(const [i,chain] of chains.slice(0,8).entries()) {
    for(const p of chain) cores.push(segment(p,p,.365,'histone',i%4));
  }
  function helix(list,a,b) {
    for(let i=0;i<a.length;i++) {
      list.push(segment(a[i],b[i],.105,'pair'));
      if(i) {
        list.push(segment(a[i-1],a[i],.22,'dna',0));
        list.push(segment(b[i-1],b[i],.22,'dna',1));
      }
    }
  }
  helix(cores,a,b);
  cores.sort((p,q)=>p.z-q.z);
  // A linker follows a straight axis with two winding strands. Its ends
  // meet the two projected sugars on each neighbouring core.
  function linker(from,to) {
    const p=from.world(right.x,right.y),q=to.world(left.x,left.y);
    const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),n=Math.max(2,Math.round(d/.34));
    const strand=(chain,sign)=>Array.from({length:n+1},(_,i)=>{
      if(!i) return from.world(chain[0].x,chain[0].y);
      if(i===n) return to.world(chain.at(-1).x,chain.at(-1).y);
      const t=i/n, angle=i*2*Math.PI/10.5, offset=sign*.78*Math.cos(angle)/d;
      return {x:p.x+t*dx-dy*offset,y:p.y+t*dy+dx*offset,z:sign*Math.sin(angle)};
    });
    const parts=[];
    helix(parts,strand(a,1),strand(b,-1));
    return parts.sort((p,q)=>p.z-q.z);
  }
  // The field wraps in both directions. Each object is indexed once.
  // Querying an edge bucket from the next copy shifts its local origin.
  function visit(x,y,w,h,paint,reach=24) {
    for(let j=Math.floor((y-reach)/step);j<=Math.floor((y+h+reach)/step);j++)
      for(let i=Math.floor((x-reach)/step);i<=Math.floor((x+w+reach)/step);i++) {
        const dx=(i-wrap(i))*step,dy=(j-wrap(j))*step;
        for(const p of bin(i,j)) {
          const u=p.x+dx,v=p.y+dy;
          if(u>=x-reach && u<=x+w+reach && v>=y-reach && v<=y+h+reach) paint(p,u,v);
        }
      }
  }
  let seed=976;
  const random=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
  const mod=x=>x-size*Math.floor(x/size);
  // Grow short runs of adjacent cores. Reject collisions even where a
  // run crosses a repeat boundary. Generate fine linkers only on demand.
  for(let run=0;run<260;run++) {
    let x=run?random()*size:0,y=run?random()*size:0,angle=random()*Math.PI*2;
    let previous;
    for(let i=0;i<34;i++) {
      let crowded=false;
      visit(x,y,0,0,(_,u,v)=>{if((x-u)**2+(y-v)**2<14**2) crowded=true},14);
      if(crowded) break;
      const p=placement(mod(x),mod(y),angle);
      bin(Math.floor(p.x/step),Math.floor(p.y/step)).push(p);
      if(previous) {
        const next=placement(x-previous.x,y-previous.y,angle);
        const start=placement(0,0,previous.phi);
        const link={p:start.world(right.x,right.y),q:next.world(left.x,left.y),
          get parts(){return this.cached ??=linker(start,next)}};
        previous.link=link;
      }
      previous=p;
      const distance=16+random()*5,turn=(random()-.5)*1.95;
      x=p.x+distance*Math.cos(angle+turn*.5);
      y=p.y+distance*Math.sin(angle+turn*.5);
      angle+=turn;
    }
  }
  function contains({p,q,r},x,y) {
    const dx=q.x-p.x,dy=q.y-p.y;
    const t=p===q?0:Math.min(1,Math.max(0,((x-p.x)*dx+(y-p.y)*dy)/(dx*dx+dy*dy || 1)));
    return (x-p.x-t*dx)**2+(y-p.y-t*dy)**2<=r*r;
  }
  function hit(x,y,level) {
    let core,link;
    visit(x,y,0,0,(p,u,v)=>{
      const dx=x-u,dy=y-v;
      if(p.link && contains({...p.link,r:1.2},dx,dy)) {
        if(level===3 || p.link.parts.some(piece=>contains(piece,dx,dy))) link={kind:'linker'};
      }
      if(dx*dx+dy*dy>radius*radius) return;
      const a=p.cs*dx+p.sn*dy,b=p.cs*dy-p.sn*dx;
      if(level===5) {
        const atom=chemistry.core.hit(a,b);
        if(atom) {core=rotateHit(atom,p);return;}
      }
      for(let i=cores.length-1;i>=0;i--) {
        if(contains(cores[i],a,b)) {
          core=level===3?{kind:'nucleosome'}:cores[i];
          break;
        }
      }
    });
    return core || link;
  }
  let renderer;
  const layer={size,visit,hit,cores,radius,
    paint(...args){(renderer??=chromatinRenderer(layer))(...args);}
  };
  return layer;
}

function chromatinRenderer(layer) {
  const {size,visit,cores,radius}=layer;
  const histones=[
    ['#fff8bc','#f9b245','#a53d1e'],['#ffefbd','#e87d58','#802443'],
    ['#fff8cf','#f4be69','#a85532'],['#ffdcac','#e68a40','#902843']
  ];
  const ink=['#254daf','#087e8f'],shine=['#86c2ff','#64f1df'];
  function path(piece,shape) {
    const {p,q,r}=piece;
    if(p===q) {
      shape.moveTo(p.x+r,p.y);
      shape.arc(p.x,p.y,r,0,Math.PI*2);
    } else {
      shape.moveTo(p.x,p.y);
      shape.lineTo(q.x,q.y);
    }
  }
  function paint(ctx,parts) {
    ctx.lineCap='round';
    for(const piece of parts) {
      const {p,q,r,kind,index}=piece;
      const line=p!==q;
      ctx.beginPath();
      path(piece,ctx);
      if(line) {
        ctx.lineWidth=r*2;
        const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy) || 1;
        const x=r*dy/len,y=-r*dx/len;
        const shade=ctx.createLinearGradient(p.x-x,p.y-y,p.x+x,p.y+y);
        const edge=kind==='pair'?'#523858':ink[index];
        shade.addColorStop(0,edge);
        shade.addColorStop(.55,kind==='pair'?'#fff0c9':shine[index]);
        shade.addColorStop(1,edge);
        ctx.strokeStyle=shade;
        ctx.stroke();
      } else {
        const shade=ctx.createRadialGradient(p.x-r*.34,p.y-r*.4,0,p.x,p.y,r);
        histones[index].forEach((color,i)=>shade.addColorStop(i*.5,color));
        ctx.fillStyle=shade;
        ctx.fill();
      }
    }
  }
  // A peripheral nucleus can first enter the view at 0.11 px/nm.
  // Bake its wide view directly, without allocating the high-resolution
  // core or reducing a 1728-square image on that gesture frame.
  // Use the same sample on the way out as on the way in.
  const sprites=new Map(),fields=new Map();
  function sampleCore(density) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=radius*2*density;
    const c=tile.getContext('2d');
    c.scale(density,density);c.translate(radius,radius);
    paint(c,cores);
    return filteredImage(tile);
  }
  function draw(ctx,x,y,w,h,res,dpr) {
    const k=res*dpr;
    const density=k<=.5 ? 4 : 48;
    let image;
    if(k<=75) {
      if(!sprites.has(density)) sprites.set(density,sampleCore(density));
      image=sprites.get(density)(2*radius*k);
    }
    const drawCore=(p,u,v)=>{
      ctx.save();
      ctx.translate(u,v);
      ctx.rotate(p.phi);
      if(k>75) paint(ctx,cores);
      else ctx.drawImage(image,-radius,-radius,2*radius,2*radius);
      if(res>95) chemistry.core.paint(ctx,res);
      ctx.restore();
    };
    ctx.lineCap='round';
    visit(x,y,w,h,(p,u,v)=>{
      if(!p.link) return;
      ctx.save();ctx.translate(u,v);
      if(res<3) {
        ctx.beginPath();ctx.moveTo(p.link.p.x,p.link.p.y);ctx.lineTo(p.link.q.x,p.link.q.y);
        ctx.strokeStyle='#306d97';ctx.lineWidth=1.35;ctx.stroke();
      } else paint(ctx,p.link.parts);
      ctx.restore();
    });
    visit(x,y,w,h,drawCore,radius);
  }
  return (ctx,u,v,r,res,dpr)=>{
    ctx.save();
    ctx.scale(.001,.001);
    const x=u*1000,y=v*1000,d=r*1000,k=res*.001;
    if(k<1.25) {
      const density=k*dpr<=.5 ? .5 : 2;
      if(!fields.has(density)) {
        const tile=document.createElement('canvas');
        tile.width=tile.height=size*density;
        const c=tile.getContext('2d');
        c.scale(density,density);
        draw(c,0,0,size,size,density,1);
        fields.set(density,filteredImage(tile));
      }
      const tile=fields.get(density)(size*k*dpr);
      const pattern=ctx.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix().scale(size/tile.width));
      ctx.fillStyle=pattern;
      ctx.fillRect(x-d,y-d,2*d,2*d);
    } else draw(ctx,x-d,y-d,2*d,2*d,k,dpr);
    ctx.restore();
  };
}

// Both tissues use the same positions, atom projection and sprite cache.
let nuclearField;
function nuclearChromatin() {
  return nuclearField??=chromatinLayer(nucleosomeSites);
}

function chromatinLabel(hit) {
  if(hit.kind==='nucleosome' || hit.el) return ['Nucleosome','nucleosome'];
  if(hit.kind==='linker') return ['Linker DNA','linker'];
  if(hit.kind==='histone') return ['Histone · '+['H3','H4','H2A','H2B'][hit.index],'histone'];
  return hit.kind==='pair'?['Base pair','pair']:['DNA backbone','dna'];
}

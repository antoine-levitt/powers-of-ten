// Orthographic cutaway of one LHCII monomer from spinach. The drawing is
// in nm. Project the PDB x,z plane and bring four pigments to the front.
function lightHarvester(data) {
  const project=(x,y,z)=>({x:x/10,y:(106-z)/10,depth:y/10});
  const residues=data.residues.map(coords=>project(...coords)).sort((a,b)=>a.depth-b.depth);
  const elements={
    Mg:{name:'Magnesium',r:.094,colors:['#fffdd5','#ffc344','#c8670b']},
    N:{name:'Nitrogen',r:.060,colors:['#d6f6ff','#4e9cfa','#21317e']},
    C:{name:'Carbon',r:.053,colors:['#9cbeb9','#395562','#122f41']},
    O:{name:'Oxygen',r:.056,colors:['#ffe6c1','#ff7042','#9d2631']}
  };
  const pigments=data.pigments.map(({site,kind,atoms,bonds})=>{
    const sites=atoms.map(([el,...xyz])=>({...project(...xyz),el,...elements[el]}));
    const links=bonds.map(([a,b])=>[sites[a],sites[b]]);
    // Give Mg and the four coordinating nitrogens priority in projection.
    const rank=a=>a.el==='Mg'?20:a.el==='N'?10:a.depth;
    return {site,kind,mg:sites[0],links,sites:sites.sort((a,b)=>rank(a)-rank(b))};
  });
  const featured=pigments.find(p=>p.site===610);
  const contains=(a,u,v,r)=>(a.x-u)**2+(a.y-v)**2<=r*r;
  function pick(u,v) {
    // Same painter's order and radii as in the illustration.
    for(let i=pigments.length-1;i>=0;i--) {
      const pigment=pigments[i];
      for(let j=pigment.sites.length-1;j>=0;j--) {
        const a=pigment.sites[j];
        if(contains(a,u,v,a.r)) return {pigment,atom:a};
      }
      if(pigment.sites.some(a=>contains(a,u,v,.113))) return {pigment};
    }
    if(residues.some(a=>contains(a,u,v,.335))) return {};
  }
  return {residues,pigments,featured,pick};
}

// Each straight membrane carries a row of instances. Enumerate only those
// intersecting a local rectangle, with stable spacing and phase per lane.
function antennaField({repeat,sac,membrane}) {
  const model=lightHarvester(lhciiData);
  const radius=.0032;
  function visit(stack,u,v,du,dv,fn) {
    const {x,y,n,w}=stack;
    if(Math.abs(x-u)>du+w/2 || Math.abs(y-v)>dv+n*repeat/2) return;
    for(let i=0;i<n;i++) for(const side of [-1,1]) {
      const cy=y+(i-(n-1)/2)*repeat+side*(sac-membrane)/2;
      if(Math.abs(cy-v)>dv+radius) continue;
      const pitch=.011+.002*Math.cos(21*x+i*2.7+side);
      const origin=x+pitch*(.5+.13*Math.sin(i*3.1+y*7+side));
      const length=w/2-sac/2-radius;
      const first=Math.ceil((Math.max(u-du-radius,x-length)-origin)/pitch);
      const last=Math.floor((Math.min(u+du+radius,x+length)-origin)/pitch);
      for(let j=first;j<=last;j++) {
        const pose=placement(origin+j*pitch,cy,side<0?0:Math.PI,.001);
        fn(pose);
      }
    }
  }
  function hit(stack,u,v) {
    let result;
    visit(stack,u,v,0,0,pose=>{
      const q=pose.local(u,v);
      const picked=model.pick(q.u,q.v);
      if(picked) result={pose,...picked};
    });
    return result;
  }
  function nearest(p,u,v) {
    let best,dist=Infinity;
    for(const row of p.rows) for(const stack of row) {
      // Only the nearest few repeats of each stack can be candidates.
      const half=stack.w/2-sac/2-radius;
      const x=Math.min(stack.x+half,Math.max(stack.x-half,u));
      if(Math.abs(x-u)>.003+dist) continue;
      visit(stack,x,stack.y,.016,stack.n*repeat,pose=>{
        const {x,y}=pose.world(model.featured.mg.x,model.featured.mg.y);
        const d=Math.hypot(u-x,v-y);
        if(d<dist) { best={x,y}; dist=d; }
      });
    }
    return best;
  }
  return {model,visit,hit,nearest};
}

function antennaRenderer({model,visit}) {
  const {residues,pigments}=model;
  const extent=6.4;
  const beads=new Path2D();
  for(const a of residues) {
    beads.moveTo(a.x+.335,a.y);
    beads.arc(a.x,a.y,.335,0,2*Math.PI);
  }
  function paint(c,atoms,clip=false,markIncomplete) {
    const m=c.getTransform(),scale=Math.hypot(m.a,m.b);
    function ball(a,r,colors) {
      if(clip) {
        const x=m.a*a.x+m.c*a.y+m.e,y=m.b*a.x+m.d*a.y+m.f;
        if(x<-r*scale || y<-r*scale || x>c.canvas.width+r*scale || y>c.canvas.height+r*scale) return;
      }
      const g=c.createRadialGradient(a.x-.3*r,a.y-.4*r,0,a.x,a.y,r);
      [0,.49,1].forEach((t,i)=>g.addColorStop(t,colors[i]));
      c.fillStyle=g;
      c.beginPath();c.arc(a.x,a.y,r,0,2*Math.PI);c.fill();
    }
    for(const a of residues) ball(a,.335,a.depth<1.6 ?
      ['#cea581','#a06245','#593637'] : ['#ffe2a5','#dc9261','#874134']);
    if(markIncomplete) markIncomplete('protein',beads);
    c.lineCap='round';
    for(const {sites,kind,links} of pigments) {
      const colors=kind==='a'?['#bafb96','#32ad72','#075344']:['#fff891','#accb37','#3a7428'];
      c.beginPath();
      for(const a of sites) { c.moveTo(a.x+.113,a.y); c.arc(a.x,a.y,.113,0,2*Math.PI); }
      c.fillStyle=kind==='a'?'#075549':'#446a24';c.fill();
      if(!atoms) {
        for(const a of sites) ball(a,.094,a.el==='Mg'?a.colors:colors);
        continue;
      }
      c.beginPath();
      for(const [a,b] of links) { c.moveTo(a.x,a.y);c.lineTo(b.x,b.y); }
      c.strokeStyle='#032735';c.lineWidth=.043;c.stroke();
      c.strokeStyle='#c1e6bf';c.lineWidth=.026;c.stroke();
      for(const a of sites) ball(a,a.r,a.colors);
    }
  }
  function sprite(n,atoms) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=n;
    const c=tile.getContext('2d');
    c.translate(n/2,n/2);
    c.scale(n/extent,n/extent);
    paint(c,atoms);
    return tile;
  }
  // The subpixel pigments and the final atomic view use the same
  // projected sites. Filter both so a tiny antenna keeps its average tint.
  const coarse=filteredImage(sprite(160,false));
  let fine;
  function labels(c,alpha,dpr) {
    const m=c.getTransform(),scale=Math.hypot(m.a,m.b);
    c.save();
    c.resetTransform();
    c.globalAlpha=alpha;
    c.textAlign='center';c.textBaseline='middle';
    const occupied=[];
    // Suppress labels on hidden atoms and where the projection is crowded.
    for(const {sites} of pigments.slice().reverse()) for(let i=sites.length-1;i>=0;i--) {
      const a=sites[i];
      const x=m.a*a.x+m.c*a.y+m.e, y=m.b*a.x+m.d*a.y+m.f;
      const r=scale*a.r;
      if(x<-r||y<-r||x>c.canvas.width+r||y>c.canvas.height+r) continue;
      if(a.el==='C' && r/dpr<12) continue;
      if(occupied.some(o=>(x-o.x)**2+(y-o.y)**2<(.64*(r+o.r))**2)) continue;
      if(model.pick(a.x,a.y)?.atom!==a) continue;
      occupied.push({x,y,r});
      c.font='600 '+Math.round(r*.77)+'px system-ui';
      c.fillStyle=a.el==='Mg'?'#60390e':'#fffcf0';
      c.fillText(a.el,x,y);
    }
    c.restore();
  }
  return (ctx,p,stack,viewport,res,dpr,markIncomplete)=>{
    const alpha=refinement(res,550,2000);
    if(!alpha) return;
    const {x,y,w,h}=viewport;
    const {u,v}=p.local(x+w/2,y+h/2);
    const du=(Math.abs(p.cs*w)+Math.abs(p.sn*h))/2;
    const dv=(Math.abs(p.sn*w)+Math.abs(p.cs*h))/2;
    const detail=refinement(res,13000,72000);
    const labelAlpha=refinement(res,155000,345000);
    const width=extent*.001*res*dpr;
    const pigment=detail<1 && coarse(width);
    const vectors=detail===1 && (markIncomplete || width>1650);
    if(detail>0 && !vectors && !fine) fine=filteredImage(sprite(1024,true));
    const atoms=detail>0 && !vectors && fine(width);
    visit(stack,u,v,du,dv,pose=>{
      ctx.save();
      pose.apply(ctx);
      function stamp(image,opacity) {
        ctx.globalAlpha=opacity;
        ctx.drawImage(image,-extent/2,-extent/2,extent,extent);
      }
      if(pigment) stamp(pigment,alpha);
      if(detail>0) {
        if(vectors) paint(ctx,true,true,markIncomplete);
        else stamp(atoms,detail);
        if(labelAlpha) labels(ctx,labelAlpha,dpr);
      }
      ctx.restore();
    });
  };
}

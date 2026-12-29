// Reference specimens. One projection supplies both the ink and the
// selected atom. Coordinates are nm, relative to a visible atom.
function anatomyMatter() {
  const cache=new Map(),a=.941844,h=a*Math.sqrt(3)/2;
  function apatite() {
    // Look down the hexagonal c axis. In the half repeat around z=1/4
    // the two O3 positions of each phosphate coincide in projection.
    const sites=[];
    function add(el,u,v) {
      const x=a*(u-v/2),y=h*v;
      sites.push([el,x,y-h*2/3]);
    }
    // Two staggered rows make one rectangular repeat.
    for(const j of [0,1]) {
      add('O',0,j);
      add('Ca',1/3,j+2/3);add('Ca',2/3,j+1/3);
      for(const [el,u,v] of [['O',.3275,.4841],['O',.5869,.4649],['O',.3436,.258],
                              ['P',.398,.368],['Ca',.246,.9923]]) {
        add(el,u,j+v);add(el,-v,j+u-v);add(el,v-u,j-u);
      }
    }
    return sites;
  }
  function projectionSites(key) {
    let sites;
    if(key==='apatite') sites=apatite();
    else if(key==='lipid') {
      sites=[];
      for(let i=-7;i<=7;i++) for(let j=-7;j<=7;j++) {
        const x=i*.8+.05*Math.sin(i+j),y=j*.8+.05*Math.sin(i-j);
        for(let l=0;l<4;l++) {
          const a=l*Math.PI/2+3*i+j;
          sites.push(['O',x+.14*Math.cos(a),y+.14*Math.sin(a)]);
        }
        sites.push(['P',x,y]);
      }
    } else {
      const raw=anatomySites[key]??atomicSites[key];
      const data=raw.sites??raw;
      // Use the exposed site nearest the centre of the fragment.
      const bounds=n=>.5*(Math.min(...data.map(p=>p[n]))+Math.max(...data.map(p=>p[n])));
      const cx=bounds(1),cy=bounds(2);
      let best=Infinity,anchor;
      for(const [i,p] of data.entries()) {
        if(key==='T44' && p[0]!=='I') continue;
        const d=Math.hypot(p[1]-cx,p[2]-cy);
        if(d>=best || data.some((b,j)=>j>i && Math.hypot(b[1]-p[1],b[2]-p[2])<70)) continue;
        best=d;anchor=p;
      }
      sites=data.map(([el,x,y])=>[el,(x-anchor[1])*.001,(y-anchor[2])*.001]);
    }
    return sites;
  }

  // Each dense projection is a small periodic reference sample. Retain
  // its depth order, even where an atom crosses a tile edge. The pitches
  // of the fragments illustrate scale, not intermolecular distances.
  const pitches={apatite:[a,2*h],lipid:[12,12],TGL:[2.85,1.7],
    collagen:[2.1,.85],insulin:[1.5,1.2],retinal:[1.55,1],ATP:[2,1.5]};
  const dissolved=new Set(['URE','GLU','GLC','T44','CLR']);
  function model(key) {
    if(cache.has(key)) return cache.get(key);
    const solution=dissolved.has(key);
    const [sx,sy]=solution ? [water.size,water.height] : pitches[key]??[2,2];
    let sites=projectionSites(key);
    if(key==='TGL') sites=[0,1.34,.42,1.95].flatMap((offset,j)=>
      sites.map(([el,x,y])=>[el,x+offset,y+j*sy/4]));
    if(solution) {
      // Remove whole waters around the solute, including across seams.
      const wrap=(t,s)=>t-s*Math.round(t/s);
      const solute=sites.slice();
      for(const m of water.molecules) {
        if(solute.some(([,x,y])=>Math.hypot(wrap(x-m.x,sx),wrap(y-m.y,sy))<.25)) continue;
        for(const atom of m.atoms) sites.push([atom.symbol,m.x+atom.x,m.y+atom.y,atom.r,true]);
      }
    }
    const radius=key==='apatite'?.053:.069;
    const points=sites.map(([el,x,y,r=radius,solvent])=>
      ({el,x:repeatOffset(x,sx),y:repeatOffset(y,sy),r,solvent}));
    function visit(x,y,w,h,draw) {
      for(let j=Math.floor((y-h-.08)/sy);j<=(y+h+.08)/sy;j++)
        for(let i=Math.floor((x-w-.08)/sx);i<=(x+w+.08)/sx;i++) {
          const u=i*sx-x,v=j*sy-y;
          for(const p of points) {
            const dx=u+p.x,dy=v+p.y;
            if(Math.abs(dx)<=w+p.r && Math.abs(dy)<=h+p.r) draw(p,dx,dy);
          }
        }
    }
    function projection(c,x,y,k,res) {
      const {width:w,height:h}=c.canvas;
      c.setTransform(k,0,0,k,w/2,h/2);
      visit(x,y,w/(2*k),h/(2*k),({el,r},u,v)=>chemistry.atom(c,u,v,el,res,r));
    }
    const n=Math.round(sx*120);
    const tile=sampledDrawing(n,g=>{
      const kx=n/sx,ky=g.canvas.height/sy;
      g.scale(kx,ky);
      visit(sx/2,sy/2,sx/2,sy/2,({el,r},u,v)=>chemistry.atom(g,u+sx/2,v+sy/2,el,0,r));
    },n,sy/sx);
    const data={sx,sy,visit,projection,tile};
    cache.set(key,data);
    return data;
  }
  function inspect(key,q,host) {
    let hit;
    model(key).visit(q.x*1e9,q.y*1e9,0,0,({el,r,solvent},dx,dy)=>{
      if(dx*dx+dy*dy>r*r) return;
      hit=chemistry.identify(el,host,atomOffset(dx,dy,r));
      if(solvent) {
        delete hit.article;
        Object.assign(hit,{topic:'water'+el,hostTopic:'water',host:'Water'});
      } else if(host.article) hit.article={...host.article,short:hit.title.split(' · ')[0]+' in the '+host.title.split(' · ')[0].toLowerCase()+' sample.'};
      if(el==='I') hit.article={...fieldGuide.get(host.topic),short:'One of four iodine atoms in thyroxine. Its nucleus contains 53 protons.'};
      if(el==='Ca') hit.article={...fieldGuide.get(host.topic),short:'A calcium ion in the mineral carries two positive charges. Its nucleus contains 20 protons.'};
    });
    return hit??host;
  }
  function paint(c,key,q,px,dpr,alpha=refinement(1e-9/px,1,16)) {
    const {width:w,height:h}=c.canvas,res=1e-9/px,k=res*dpr;
    const x=q.x*1e9,y=q.y*1e9;
    const sample=model(key);
    c.save();c.resetTransform();
    c.globalAlpha=alpha;
    c.fillStyle='#192e42';c.fillRect(0,0,w,h);
    if(k<120 && res<160) {
      const {sx,sy}=sample,tile=sample.tile(sx*k),pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([sx*k/tile.width,0,0,sy*k/tile.height,w/2-(x%sx)*k,h/2-(y%sy)*k]));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    } else sample.projection(c,x,y,k,res);
    c.restore();
  }
  return {inspect,paint};
}

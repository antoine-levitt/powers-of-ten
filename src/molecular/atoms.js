// A local coordinate frame for a reference atom. Positions stay in metres.
// The molecular drawing need never handle a femtometre-sized pixel.
const isotopes={
  I:['Iodine',127,[2,8,18,18,7]], Ca:['Calcium',40,[2,8,8,2]],
  H:['Hydrogen',1,[1]], C:['Carbon',12,[2,4]], N:['Nitrogen',14,[2,5]],
  O:['Oxygen',16,[2,6]], Mg:['Magnesium',24,[2,8,2]], Si:['Silicon',28,[2,8,4]],
  P:['Phosphorus',31,[2,8,5]], S:['Sulfur',32,[2,8,6]], Cl:['Chlorine',35,[2,8,7]],
  Ar:['Argon',40,[2,8,8]], K:['Potassium',39,[2,8,8,1]], Fe:['Iron',56,[2,8,14,2]]
};
function atomSymbol(hit) {
  return hit.element ?? ({potassium:'K',chloride:'Cl'})[hit.topic] ??
    /^(?:atom|pigment|water|cellulose)([A-Z][a-z]?)$/.exec(hit.topic)?.[1];
}
// Only sites with an explicit ionic interpretation depart from the
// isolated neutral reference. Charge changes the shells, never the nucleus.
const ionicSites={
  atomCa:{label:'Ca²⁺',shells:[2,8,8]},
  potassium:{label:'K⁺',shells:[2,8,8]},
  chloride:{label:'Cl⁻',shells:[2,8,8]},
  pigmentMg:{label:'Mg²⁺',shells:[2,8]}
};
function referenceAtom(symbol,space=Infinity,ion) {
  const [name,A,neutral]=isotopes[symbol],Z=neutral.reduce((a,b)=>a+b);
  const shells=ion?.shells??neutral;
  const radius=(A===1?.84:1.2*Math.cbrt(A))*1e-15;
  const electrons=[],nucleons=[];
  shells.forEach((count,i)=>{
    const n=i+1,r=n*Math.min(44e-12,106e-12/shells.length,.81*space/shells.length);
    for(let j=0;j<count;j++) {
      const t=.7+2.32*i+2*Math.PI*j/count;
      electrons.push({x:r*Math.cos(t),y:r*Math.sin(t),r,topic:'electron'});
    }
  });
  // Pack a flat counting diagram from the centre out. Keep the centre
  // of every marker pickable, including in the largest isotope.
  const cells=[];
  const rings=Math.ceil(Math.sqrt(A/2));
  for(let j=-rings;j<=rings;j++) for(let i=-rings;i<=rings;i++) {
    const x=i+.5*j,y=j*Math.sqrt(.75);
    cells.push({x,y,r:Math.hypot(x,y),angle:Math.atan2(y,x)});
  }
  cells.sort((a,b)=>a.r-b.r || a.angle-b.angle);
  const spacing=radius/(cells[A-1].r+.52),size=.52*spacing;
  for(let i=0;i<A;i++) {
    const {x,y}=cells[i],proton=Math.round((i+1)*Z/A)>Math.round(i*Z/A);
    nucleons.push({x:x*spacing,y:y*spacing,topic:proton?'proton':'neutron'});
  }
  return {symbol,ion:ion?.label,name:name+'-'+A,Z,A,radius,size,electrons,nucleons};
}
const shellSpan=420e-12;
function atomicPhase(c) {
  const {x,y,site}=c.centre,r=site.atom.radius,px=c.pixel;
  // A deep zoom can follow an electron with the nucleus far offscreen.
  const visible=Math.abs(x-site.focus.x)<c.w*px/2+r && Math.abs(y-site.focus.y)<c.h*px/2+r;
  return visible && r/px>22?'atomicNucleus':'atom';
}
// The marker grows gently while the real nucleus is too small to see.
// Once it reaches 10 pixels, draw the nucleus at its physical scale.
function nucleusMarker(radius) {
  return Math.max(5,10*(radius/10)**.1,radius);
}
const atomViews=[
  ['atom','Atom','magnesium mg rutherford bohr shells',shellSpan],
  ['electron','Electron','shell negative',shellSpan],
  ['atomicNucleus','Atomic nucleus','nuclei isotope',16e-15],
  ['proton','Proton','positive nucleon',16e-15],
  ['neutron','Neutron','neutral nucleon',16e-15]
];
function sameAtom(a,b) {
  return a.atom.symbol===b.atom.symbol && Math.hypot(a.x-b.x,a.y-b.y)<.05e-12;
}
function nearestAtom(p) {
  let nearest=p.site.focus,distance=Infinity;
  for(const a of p.site.points) {
    const d=(a.x-p.x)**2+(a.y-p.y)**2;
    if(d<distance) { nearest=a; distance=d; }
  }
  return nearest;
}
function withAtoms(parent) {
  function source(p) {
    if(!p.site?.atom) return p;
    const q=p.site.source;
    return {x:q.x+p.x,y:q.y+p.y,site:q.site};
  }
  function relative(p,site) {
    if(site===p.site) return p;
    if(!site?.atom) return parent.globe.relative(source(p),site);
    const q=site.source,t=parent.globe.relative(source(p),q.site);
    return {x:t.x-q.x,y:t.y-q.y,site};
  }
  // Probe the same depth-ordered pickers as the molecular view. The grid
  // finds candidates only. Their positions always come from model geometry.
  // Cache nearby tiles so a pan need only resolve the newly exposed strip.
  function neighbourhood(q) {
    const tiles=new Map(),step=50e-12,pitch=4*step;
    const models=new Map();
    function probe(x,y) {
      const p={x:q.x+x,y:q.y+y,site:q.site};
      const hit=parent.inspect(p,parent.stage(1e-12,p)),d=hit.offsetAtom;
      const symbol=atomSymbol(hit);
      if(!d || !Object.hasOwn(isotopes,symbol)) return;
      const ion=ionicSites[hit.topic];
      const key=(ion?.label??symbol)+':'+d.r;
      if(!models.has(key)) models.set(key,referenceAtom(symbol,d.r,ion));
      return {x:x+d.x,y:y+d.y,r:d.r,atom:models.get(key)};
    }
    // A pointer can land between atoms. Open the field if a nearby
    // centre is visible, without placing an invented nucleus at the pin.
    const picked=probe(0,0);
    let original=picked;
    if(!original) {
      for(let i=0;i<12 && !original;i++) {
        const r=i<4?50e-12:115e-12,t=i*Math.PI/(i<4?2:4);
        original=probe(r*Math.cos(t),r*Math.sin(t));
      }
      if(!original) return;
    }
    function tile(i,j) {
      const key=i+','+j;
      if(tiles.has(key)) return tiles.get(key);
      const points=[];
      for(let u=0;u<4;u++) for(let v=0;v<4;v++) {
        const p=probe(i*pitch+u*step,j*pitch+v*step);
        if(!p || points.some(b=>sameAtom(p,b))) continue;
        // A partly visible sphere can have its centre behind a closer
        // atom in a protein projection. Only draw exposed centres.
        const check=probe(p.x,p.y);
        if(check && sameAtom(p,check)) points.push(p);
      }
      if(tiles.size>=192) tiles.delete(tiles.keys().next().value);
      tiles.set(key,points);
      return points;
    }
    const site={source:q,atom:original.atom,focus:original,points:[]};
    site.update=(centre,w,h)=>{
      const margin=105e-12;
      const a=Math.floor((centre.x-w/2-margin)/pitch),b=Math.floor((centre.x+w/2+margin)/pitch);
      const c=Math.floor((centre.y-h/2-margin)/pitch),d=Math.floor((centre.y+h/2+margin)/pitch);
      const key=[a,b,c,d].join();
      if(site.key!==key) {
        // A visible rim is enough to select an atom even if another
        // hides its centre. Keep that site when restoring a shared view.
        const points=picked && picked.x>=a*pitch && picked.x<(b+1)*pitch &&
          picked.y>=c*pitch && picked.y<(d+1)*pitch ? [picked] : [];
        for(let i=a;i<=b;i++) for(let j=c;j<=d;j++)
          for(const p of tile(i,j)) if(!points.some(other=>sameAtom(other,p))) points.push(p);
        site.points=points;
        site.key=key;
      }
      site.focus=nearestAtom(centre);
      site.atom=site.focus.atom;
    };
    return site;
  }
  function target(q) {
    const site=neighbourhood(q);
    if(site) return {x:site.focus.x,y:site.focus.y,site};
  }
  function navigation(c) {
    const nav=parent.navigation(c);
    const entry=()=>c.base*10**-parent.maxZoom;
    function frame(centre) {
      const {site}=centre;
      site.short=Math.min(c.w,c.h);
      site.entry=entry();
      site.update(centre,c.w*c.pixel,c.h*c.pixel);
    }
    let pending,pendingFocus;
    function limit(anchor,z) {
      pending=null;
      z=nav.limit(source(anchor),z);
      if(z<=parent.maxZoom) return z;
      // A held gesture can keep its molecular anchor for the entire
      // zoom. A new search can also arrive from outside the local frame.
      const current=c.centre.site,held=current?.entryAnchor;
      if(anchor.site?.atom) pending=anchor.site;
      else if(held && held.site===anchor.site && held.x===anchor.x && held.y===anchor.y) pending=current;
      else {
        pending=neighbourhood(nav.place(source(c.centre),anchor,0,0,entry()));
        if(pending) pending.entryAnchor=anchor;
      }
      if(!pending) return parent.maxZoom;
      pendingFocus=nearestAtom(anchor.site===pending?anchor:{x:0,y:0,site:pending});
      return z;
    }
    function maximum(atom) {
      return Math.log10(c.base*Math.min(c.w,c.h)/(atom?atom.radius*3.2:2e-15));
    }
    function place(centre,p,dx,dy,px) {
      if(c.z<=parent.maxZoom) return nav.place(source(centre),source(p),dx,dy,px);
      const site=pending;
      pending=pendingFocus=null;
      const q=p.site===site?p:{x:0,y:0};
      const next={site,x:q.x-dx,y:q.y-dy};
      frame(next);
      return next;
    }
    function offset(centre,p,px) {
      if(!centre.site?.atom) return nav.offset(centre,source(p),px);
      const q=relative(p,centre.site);
      return {x:q.x-centre.x,y:q.y-centre.y};
    }
    // Explicit zoom pauses at the molecule and shell diagram. Resolve the
    // selected atom only on activation, since this can build a neighbourhood.
    function approach(point,hit) {
      const epsilon=.001;
      const enterAtom=Math.abs(c.z-parent.maxZoom)<epsilon;
      if(enterAtom && !Object.hasOwn(isotopes,atomSymbol(hit??{}))) return;
      const molecular=c.z<parent.maxZoom-epsilon;
      const shell=Math.log10(c.base*Math.min(c.w,c.h)/shellSpan);
      const stop=molecular ? Math.min(parent.maxZoom,c.zoomLimit(point)) :
        c.z<shell-epsilon ? shell : c.maxZoom;
      if(stop-c.z<=epsilon) return;
      return {
        enterAtom,distance:Math.min(1,stop-c.z),
        focus() {
          if(molecular) return;
          if(!point.site?.atom) return target(point);
          if(hit?.focus) return {...hit.focus,site:point.site};
        }
      };
    }
    return {...nav,offset,limit,place,approach,
      resize(centre) {
        if(!centre.site?.atom) return;
        if(c.z<=parent.maxZoom) c.centre=source(centre);
        else frame(centre);
      },
      maxZoom:()=>maximum(pending?pendingFocus.atom:c.centre?.site?.atom)};
  }
  function view(topic,span,c) {
    const site=neighbourhood(parent.views.magnesium().target);
    const {atom,x,y}=site.focus;
    const p=topic==='electron'?atom.electrons.at(-1):atom.nucleons.find(t=>t.topic===topic);
    return {target:{x:x+(p?.x??0),y:y+(p?.y??0),site},pixel:span/Math.min(c.w,c.h)};
  }
  const stage=(px,p)=>p?.site?.atom?px:parent.stage(px,p);
  function inspect(p,level) {
    if(!p.site?.atom) return parent.inspect(p,level);
    const centre=nearestAtom(p),a=centre.atom,px=level;
    const x=p.x-centre.x,y=p.y-centre.y,d=Math.hypot(x,y);
    const near=(q,r)=>Math.hypot(q.x-x,q.y-y)<=r;
    const electron=a.electrons.find(q=>near(q,10*px));
    let topic=electron?'electron':'atom';
    if(d<=Math.max(7,nucleusMarker(a.radius/px))*px) topic='atomicNucleus';
    if(a.radius/px>22) topic=a.nucleons.findLast(q=>near(q,a.size))?.topic??topic;
    const title=atomViews.find(row=>row[0]===topic)[1];
    const pinRadius=topic==='proton' || topic==='neutron' ? a.size :
      topic==='electron' || topic==='atomicNucleus' ? 8*px : undefined;
    const focus=topic==='electron'?{x:centre.x+electron.x,y:centre.y+electron.y}:
      topic==='atom' || topic==='atomicNucleus'?{x:centre.x,y:centre.y}:undefined;
    return {topic,title,pinRadius,focus,hydrogen:a.symbol==='H',layers:[],observation:a.name+' · '+(a.ion??'neutral atom · bonds omitted')};
  }
  function context(c,hit,p=c.centre) {
    if(!p.site?.atom) return parent.context(c,hit,p);
    const a=nearestAtom(p).atom;
    const topic=atomicPhase(c);
    const title=a.name+(a.ion?' ion':' atom');
    const model=a.ion??'Isolated atom';
    const cue=a.radius/c.pixel<10?'Nucleus enlarged':'Shell model';
    return {atomic:true,topic,title:topic==='atom'?title:'Atomic nucleus',
      trail:topic==='atom'?[model,cue]:[a.name],layers:[]};
  }
  function* labelPoints(c) {
    const site=c.centre.site;
    if(!site?.atom) return yield* parent.labelPoints(c);
    const phase=atomicPhase(c);
    for(const centre of [site.focus,...site.points.filter(p=>p!==site.focus)]) {
      const {atom:a,x,y}=centre;
      yield {x,y,site};
      const particles=phase==='atom'?a.electrons:a.nucleons;
      for(const q of particles)
        yield {x:x+q.x,y:y+q.y,site};
    }
  }
  function labelAt(p,px,gaps,anchor) {
    if(!p.site?.atom) return parent.labelAt(p,px,gaps,anchor);
    const hit=inspect(p,stage(px,p));
    if(hit.topic==='atom') return;
    anchor.detail=hit;
    return hit.title;
  }
  // Keep the offset from the original molecular probe separate, even
  // after panning to another nucleus. Rebuild neighbours via navigation.
  const address={
    encode(p) {
      const frames=parent.address.encode(p.site?.atom ? p.site.source : p);
      if(p.site?.atom) frames.push({type:'atom',x:p.x,y:p.y});
      return frames;
    },
    decode(span,frames) {
      if(span<1e-15) return;
      const offset=frames.at(-1)?.type==='atom' ? frames.at(-1) : null;
      if(offset && (span>1e-8 || Math.max(Math.abs(offset.x),Math.abs(offset.y))>.0001)) return;
      const place=parent.address.decode(span,offset ? frames.slice(0,-1) : frames);
      if(!place) return;
      return (camera,z)=>{
        if(!offset) return place(camera,Math.min(parent.maxZoom,z));
        const zoom=Math.max(parent.maxZoom+1e-8,z);
        if(!place(camera,zoom) || !camera.centre.site?.atom) return false;
        camera.place({x:offset.x,y:offset.y,site:camera.centre.site},camera.middle,zoom);
        return true;
      };
    }
  };
  return {...parent,address,globe:{...parent.globe,relative,absolute:p=>parent.globe.absolute(source(p))},
    navigation,stage,inspect,context,labelPoints,labelAt,atomic:{view,paint:paintAtom}};
}

function paintAtom(g,v,dpr,moving,draw) {
  const {source:q,entry,points}=v.site,{pixel:px,min}=v;
  const w=g.canvas.width/dpr,h=g.canvas.height/dpr;
  const blend=(value,lo,hi)=>{
    const t=Math.max(0,Math.min(1,(value-lo)/(hi-lo)));
    return t*t*(3-2*t);
  };
  const alpha=blend(entry/px,1,1.38);
  const backdrop=blend(entry/px,1,1.22);
  if(backdrop<1) {
    // Keep every molecular centre aligned throughout the fade.
    const left=q.x+min.x,top=q.y+min.y;
    const parentView={site:q.site,pixel:px,min:{x:left,y:top},max:{x:left+w*px,y:top+h*px}};
    withSymbolOpacity(1-backdrop,()=>draw(g,parentView,dpr,moving));
  }
  g.save();
  g.setTransform(dpr,0,0,dpr,0,0);
  g.globalAlpha=backdrop;
  g.fillStyle='#061322'; g.fillRect(0,0,w,h);
  const halfDiagonal=Math.hypot(w,h)/2;
  for(const node of points) {
    const x=(node.x-min.x)/px,y=(node.y-min.y)/px;
    const pad=Math.max(node.r/px,node.atom.radius/px)+24;
    if(x < -pad || y < -pad || x>w+pad || y>h+pad) continue;
    g.save();
    g.translate(x,y);
    drawSite(node,node===v.site.focus,Math.hypot(x-w/2,y-h/2));
    g.restore();
  }
  g.restore();
  function disc(x,y,r,fill) {
    g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fillStyle=fill; g.fill();
  }
  function orb(x,y,r,light,base,edge) {
    const grad=g.createRadialGradient(x-.32*r,y-.38*r,0,x,y,r);
    grad.addColorStop(0,light); grad.addColorStop(.64,base); grad.addColorStop(1,edge);
    disc(x,y,r,grad);
  }
  function drawSite({atom:a,r:space},focus,distance) {
    const R=a.radius/px,core=blend(R,10,24);
    const ink=alpha*(focus?1:.76);
    // Keep the rings at their original radii as they leave the screen.
    // Avoid tracing enormous arcs when zoomed into the nucleus.
    const reach=halfDiagonal+24;
    let last;
    for(const e of a.electrons) {
      if(Math.abs(distance-e.r/px)>reach) continue;
      if(last!==e.r) {
        g.globalAlpha=ink*(focus?.75:.55);
        g.beginPath(); g.arc(0,0,e.r/px,0,Math.PI*2);
        g.strokeStyle=focus?'#c3fcff':'#91dfe4'; g.lineWidth=focus?1.5:1.1; g.stroke();
        last=e.r;
      }
      const u=e.x/px,b=e.y/px,r=Math.min(10,space*.105/px,Math.min(w,h)*.022);
      g.globalAlpha=ink;
      g.shadowColor='#36defb'; g.shadowBlur=(focus?10:4)*dpr;
      orb(u,b,r,'#ffffff','#77edff','#2b9dbe');
      g.shadowBlur=0;
      g.fillStyle='#093551';
      if(r>3) g.fillRect(u-r*.5,b-1,r,2);
    }
    if(distance>reach+R) return;
    const marker=nucleusMarker(R);
    g.globalAlpha=alpha*(1-core);
    g.shadowColor='#ffad50'; g.shadowBlur=16*dpr;
    orb(0,0,marker,'#fffada','#ffb957','#d45523');
    g.shadowBlur=0;
    if(core) {
      const r=a.size/px;
      g.globalAlpha=core;
      g.textAlign='center'; g.textBaseline='middle';
      g.font='600 '+Math.min(28,r*.83)+'px system-ui';
      for(const n of a.nucleons) {
        const u=n.x/px,b=n.y/px,p=n.topic==='proton';
        if(p) orb(u,b,r,'#ffe9b0','#ff9055','#ad372a');
        else orb(u,b,r,'#efffff','#9dc6de','#42638d');
        if(r>10) {
          g.fillStyle=p?'#651c10':'#183953';
          g.fillText(p?'p⁺':'n',u,b);
        }
      }
    }
  }
}

function atomGuide(add) {
  const shells=['NIST · Atomic states and electron configurations','https://physics.nist.gov/Pubs/AtSpec/node03.html'];
  const hydrogen=['OpenStax · The hydrogen atom','https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom'];
  const protonSize=['NIST · Proton charge radius','https://physics.nist.gov/cuu/pdf/JPCRD2018CODATA.pdf#page=28'];
  const nuclei=['OpenStax · Properties of nuclei','https://openstax.org/books/university-physics-volume-3/pages/10-1-properties-of-nuclei'];
  add('atom','An atom has a small, positively charged nucleus surrounded by electrons. The number of protons in the nucleus determines the element.',
    'Rutherford inferred that most of the mass of an atom occupies a tiny volume. A few of the particles fired at thin gold foil bounced almost straight back. That required a very strong electric force concentrated near the centre.',
    'Each diagram uses the centre of an atom in the molecular drawing. Atoms hidden behind others can be omitted. The diagrams use common isotopes. Potassium and chloride in solution, magnesium in chlorophyll and calcium in apatite retain their ionic charges. At other sites we draw each atom as if it were neutral and alone. Overlapping rings belong to separate diagrams. They do not show chemical bonds. The rings group electrons into shells and are sized to fit the drawing. The nucleus is enlarged until it becomes visible at scale.',shells,nuclei);
  add('electron','Electrons carry negative charge. A neutral atom contains one electron for each proton.',
    'Electrons occupy quantum states with particular energies. Those in the outermost occupied shell largely determine how atoms interact in chemical reactions.',
    'The dots count electrons. Their sizes and positions are illustrative. An electron in an atom has no definite track around the nucleus.',shells,hydrogen);
  add('atomicNucleus','The nucleus contains nearly all the mass of an atom. Protons and neutrons are bound together by the nuclear force.',
    'Isotopes of an element have the same number of protons and different numbers of neutrons. The number after the element name counts both kinds of particle. Ordinary hydrogen has a single proton and no neutron.',
    'One femtometre (fm) is one thousandth of a picometre (pm). For nuclei with several particles we estimate the radius in fm as 1.2 times the cube root of their number. For a lone proton we use a different measure, its root mean square charge radius of about 0.84 fm. The flat diagram keeps every particle visible. Positions and individual sizes are schematic.',nuclei,protonSize);
  add('proton','Each proton carries a positive charge equal in magnitude to the negative charge of one electron.',
    'The number of protons is the atomic number. Changing that number changes the element. A proton contains two up quarks and one down quark as well as gluons and short-lived quark–antiquark pairs.',
    'Colour and the p⁺ symbol identify protons. The spheres mark particle counts and have no sharp physical boundary.',nuclei);
  add('neutron','A neutron has no net electric charge and is slightly heavier than a proton.',
    'Neutrons contribute to the attraction between particles in a nucleus without adding electric repulsion. The balance between protons and neutrons affects whether an isotope is stable.',
    'The n symbol identifies a neutron. Protons and neutrons share a three-dimensional volume and have no fixed positions in the nucleus.',nuclei);
}

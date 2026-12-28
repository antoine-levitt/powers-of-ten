// A local coordinate frame for a reference atom. Positions stay in metres.
// The molecular drawing need never handle a femtometre-sized pixel.
const isotopes={
  H:['Hydrogen',1,[1]], C:['Carbon',12,[2,4]], N:['Nitrogen',14,[2,5]],
  O:['Oxygen',16,[2,6]], Mg:['Magnesium',24,[2,8,2]], Si:['Silicon',28,[2,8,4]],
  P:['Phosphorus',31,[2,8,5]], S:['Sulfur',32,[2,8,6]], Cl:['Chlorine',35,[2,8,7]],
  Ar:['Argon',40,[2,8,8]], K:['Potassium',39,[2,8,8,1]], Fe:['Iron',56,[2,8,14,2]]
};
function atomSymbol(hit) {
  return hit.element ?? ({potassium:'K',chloride:'Cl'})[hit.topic] ??
    /^(?:atom|pigment|water|cellulose)([A-Z][a-z]?)$/.exec(hit.topic)?.[1];
}
function referenceAtom(symbol) {
  const [name,A,shells]=isotopes[symbol],Z=shells.reduce((a,b)=>a+b);
  const radius=(A===1?.84:1.2*Math.cbrt(A))*1e-15;
  const electrons=[],nucleons=[],terms=[];
  let inner=0;
  shells.forEach((count,i)=>{
    const n=i+1,r=(i+1)*Math.min(44,106/shells.length)*1e-12;
    for(let j=0;j<count;j++) {
      const t=.7+2.32*i+2*Math.PI*j/count;
      electrons.push({x:r*Math.cos(t),y:r*Math.sin(t),r,topic:'electron'});
    }
    // Normalised spherical Slater-type density, distances in pm.
    // One effective charge per principal shell, including for iron.
    const charge=Z-inner+.15*(shells[i-1]??0)-(count-1)*(i?.35:.3);
    const k=2*charge/(52.9177*n);
    let factor=count*k**(2*n+1)/(4*Math.PI);
    for(let j=2;j<=2*n;j++) factor/=j;
    terms.push({factor,k,power:2*i});
    inner+=count;
  });
  const density=r=>terms.reduce((sum,t)=>sum+t.factor*r**t.power*Math.exp(-t.k*r),0);
  // Pack a flat counting diagram from the centre out. Keep the centre
  // of every marker pickable, including in the largest isotope.
  const cells=[];
  for(let j=-5;j<=5;j++) for(let i=-5;i<=5;i++) {
    const x=i+.5*j,y=j*Math.sqrt(.75);
    cells.push({x,y,r:Math.hypot(x,y),angle:Math.atan2(y,x)});
  }
  cells.sort((a,b)=>a.r-b.r || a.angle-b.angle);
  const spacing=radius/(cells[A-1].r+.52),size=.52*spacing;
  for(let i=0;i<A;i++) {
    const {x,y}=cells[i],proton=Math.round((i+1)*Z/A)>Math.round(i*Z/A);
    nucleons.push({x:x*spacing,y:y*spacing,topic:proton?'proton':'neutron'});
  }
  return {symbol,name:name+'-'+A,Z,A,radius,size,electrons,nucleons,density};
}
const shellSpan=265e-12;
function atomicPhase(site,px) {
  if(site.atom.radius/px>22) return 'atomicNucleus';
  return px*site.short>140e-12?'atom':'electronDensity';
}
const atomViews=[
  ['atom','Atom','magnesium mg rutherford bohr shells',shellSpan],
  ['electron','Electron','shell negative',shellSpan],
  ['electronDensity','Electron density','cloud probability orbital',64e-12],
  ['atomicNucleus','Atomic nucleus','nuclei isotope',16e-15],
  ['proton','Proton','positive nucleon',16e-15],
  ['neutron','Neutron','neutral nucleon',16e-15]
];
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
  function navigation(c) {
    const nav=parent.navigation();
    const entry=()=>c.base*10**-parent.maxZoom;
    function frame(site) {
      site.short=Math.min(c.w,c.h);
      site.entry=entry();
    }
    let pending;
    function limit(anchor,z) {
      pending=null;
      if(z<=parent.maxZoom) return z;
      pending=anchor.site?.atom?anchor.site:c.centre.site?.atom?c.centre.site:null;
      if(pending) return z;
      const q=nav.place(c.centre,anchor,0,0,entry());
      const symbol=atomSymbol(parent.inspect(q,parent.stage(entry(),q)));
      if(!Object.hasOwn(isotopes,symbol)) return parent.maxZoom;
      pending={source:q,atom:referenceAtom(symbol)};
      return z;
    }
    function place(centre,p,dx,dy,px) {
      if(c.z<=parent.maxZoom) return nav.place(source(centre),source(p),dx,dy,px);
      const site=p.site?.atom?p.site:pending??centre.site;
      pending=null;
      // A gesture begun in the molecule retains its original anchor.
      frame(site);
      const q=p.site===site?p:{x:0,y:0};
      return {site,x:q.x-dx,y:q.y-dy};
    }
    function offset(centre,p,px) {
      if(!centre.site?.atom) return nav.offset(centre,source(p),px);
      const q=relative(p,centre.site);
      return {x:q.x-centre.x,y:q.y-centre.y};
    }
    return {world:nav.world,offset,limit,place,
      resize(centre) {
        if(!centre.site?.atom) return;
        if(c.z<=parent.maxZoom) c.centre=source(centre);
        else frame(centre.site);
      },
      maxZoom() {
        const atom=(pending??c.centre?.site)?.atom;
        return Math.log10(c.base*Math.min(c.w,c.h)/(atom?atom.radius*3.2:2e-15));
      }};
  }
  function view(topic,span,c) {
    const atom=referenceAtom('Mg'),site={atom,source:parent.views.magnesium().target};
    const p=topic==='electron'?atom.electrons.at(-1):atom.nucleons.find(t=>t.topic===topic);
    return {target:{x:p?.x??0,y:p?.y??0,site},pixel:span/Math.min(c.w,c.h)};
  }
  // The site identifies the model, so retain the pixel size directly.
  const stage=(px,p)=>p?.site?.atom?px:parent.stage(px,p);
  function inspect(p,level) {
    if(!p.site?.atom) return parent.inspect(p,level);
    const a=p.site.atom,px=level,d=Math.hypot(p.x,p.y),phase=atomicPhase(p.site,px);
    const near=(q,r)=>Math.hypot(q.x-p.x,q.y-p.y)<=r;
    let topic='electronDensity';
    if(phase==='atom') topic=a.electrons.some(q=>near(q,10*px))?'electron':'atom';
    if(d<=Math.max(7*px,a.radius)) topic='atomicNucleus';
    if(phase==='atomicNucleus') topic=a.nucleons.findLast(q=>near(q,a.size))?.topic??topic;
    const title=atomViews.find(row=>row[0]===topic)[1];
    const pinRadius=topic==='proton' || topic==='neutron' ? a.size :
      topic==='electron' || topic==='atomicNucleus' ? 8*px : undefined;
    return {topic,title,pinRadius,layers:[],observation:a.name+' · neutral atom'};
  }
  function context(c,hit,p=c.centre) {
    if(!p.site?.atom) return parent.context(c,hit,p);
    const a=p.site.atom;
    const topic=atomicPhase(p.site,c.pixel);
    return {atomic:true,topic,title:topic==='atom'?a.name+' atom':topic==='atomicNucleus'?'Atomic nucleus':'Electron density',
      trail:topic==='atom'?['Neutral atom']:[a.name],layers:[]};
  }
  function* labelPoints(c) {
    const site=c.centre.site;
    if(!site?.atom) return yield* parent.labelPoints(c);
    const a=site.atom;
    yield {x:0,y:0,site};
    const phase=atomicPhase(site,c.pixel);
    for(const q of phase==='atom'?a.electrons:phase==='atomicNucleus'?a.nucleons:[])
      yield {x:q.x,y:q.y,site};
  }
  function labelAt(p,px,gaps,anchor) {
    if(!p.site?.atom) return parent.labelAt(p,px,gaps,anchor);
    const hit=inspect(p,stage(px,p));
    if(hit.topic==='atom' || hit.topic==='electronDensity') return;
    anchor.detail=hit;
    return hit.title;
  }
  return {...parent,globe:{...parent.globe,relative,absolute:p=>parent.globe.absolute(source(p))},
    navigation,stage,inspect,context,labelPoints,labelAt,atomic:{view,paint:paintAtom}};
}

function paintAtom(g,v,dpr,moving,draw) {
  const {atom:a,source:q,entry}=v.site,{pixel:px,min}=v;
  const w=g.canvas.width/dpr,h=g.canvas.height/dpr,span=Math.min(w,h)*px;
  const x=-min.x/px,y=-min.y/px,R=a.radius/px;
  const blend=(value,lo,hi)=>{
    const t=Math.max(0,Math.min(1,(value-lo)/(hi-lo)));
    return t*t*(3-2*t);
  };
  const alpha=blend(entry/px,1,1.32);
  if(alpha<1) {
    // Scale a safe molecular frame. Never send nuclear coordinates into
    // the parent renderer, even for the first frame of the transition.
    const left=q.x-x*entry,top=q.y-y*entry;
    draw(g,{site:q.site,pixel:entry,min:{x:left,y:top},max:{x:left+w*entry,y:top+h*entry}},dpr,null,moving);
  }
  g.save();
  g.setTransform(dpr,0,0,dpr,x*dpr,y*dpr);
  function disc(x,y,r,fill) {
    g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fillStyle=fill; g.fill();
  }
  function orb(x,y,r,light,base,edge) {
    const grad=g.createRadialGradient(x-.32*r,y-.38*r,0,x,y,r);
    grad.addColorStop(0,light); grad.addColorStop(.64,base); grad.addColorStop(1,edge);
    disc(x,y,r,grad);
  }
  const shells=blend(span,70e-12,180e-12),core=blend(R,7,24);
  g.globalAlpha=alpha;
  g.fillStyle='#061322'; g.fillRect(-x,-y,w,h);
  // Contrast follows the field of view. A logarithmic transfer function
  // resolves outer shells. Close to the nucleus the density is nearly flat.
  const extent=1.1*Math.min(w,h),edge=a.density(extent*px*1e12),peak=a.density(0);
  const cloud=g.createRadialGradient(0,0,0,0,0,extent);
  for(let i=0;i<=96;i++) {
    const f=(i/96)**2,rho=a.density(f*extent*px*1e12);
    const value=Math.max(0,(rho-edge)/(peak-edge));
    const t=Math.log1p(32*value)/Math.log(33)*(1-blend(f,.38,1));
    cloud.addColorStop(f,'rgb('+(6+13*t+90*t**8)+' '+(19+163*t)+' '+(34+165*t)+')');
  }
  g.globalAlpha=alpha*(1-.83*shells)*(1-.92*core);
  disc(0,0,extent,cloud);
  if(shells) {
    let last;
    for(const e of a.electrons) {
      if(last!==e.r) {
        g.globalAlpha=alpha*shells*.48;
        g.beginPath(); g.arc(0,0,e.r/px,0,Math.PI*2);
        g.strokeStyle='#91dfe4'; g.lineWidth=1.1; g.stroke();
        last=e.r;
      }
      const u=e.x/px,b=e.y/px,r=Math.min(11,14e-12/px,Math.min(w,h)*.022);
      g.globalAlpha=alpha*shells;
      g.shadowColor='#36defb'; g.shadowBlur=10*dpr;
      orb(u,b,r,'#ffffff','#77edff','#2b9dbe');
      g.shadowBlur=0;
      g.fillStyle='#093551';g.fillRect(u-r*.5,b-1,r,2);
    }
  }
  const marker=Math.max(5,R);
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
  g.restore();
}

function atomGuide(add) {
  const shells=['NIST · Atomic states and electron configurations','https://physics.nist.gov/Pubs/AtSpec/node03.html'];
  const hydrogen=['OpenStax · The hydrogen atom','https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom'];
  const protonSize=['NIST · Proton charge radius','https://physics.nist.gov/cuu/pdf/JPCRD2018CODATA.pdf#page=28'];
  const nuclei=['OpenStax · Properties of nuclei','https://openstax.org/books/university-physics-volume-3/pages/10-1-properties-of-nuclei'];
  add('atom','An atom has a small, positively charged nucleus surrounded by electrons. The number of protons in the nucleus determines the element.',
    'Rutherford inferred that most of the mass of an atom occupies a tiny volume. A few of the particles fired at thin gold foil bounced almost straight back. That required a very strong electric force concentrated near the centre.',
    'We centre the diagram on the selected point within the molecular drawing and use a common isotope of an isolated neutral atom. This omits bonding and charge transfer. The nuclear model comes from Rutherford. The rings are a later convention for counting electrons in shells. Their spacing is schematic and the central dot is enlarged until the nucleus becomes visible at scale.',shells,nuclei);
  add('electron','Electrons carry negative charge. A neutral atom contains one electron for each proton.',
    'Electrons occupy quantum states with particular energies. Those in the outermost occupied shell largely determine how atoms interact in chemical reactions.',
    'The dots count electrons. Their sizes and positions are illustrative. An electron in an atom has no definite track around the nucleus.',shells,hydrogen);
  add('electronDensity','Electron density describes how electrons are distributed in space. A brighter region has a higher expected number of electrons per unit volume.',
    'For a single electron, integrating its density over a region gives the probability of detecting it there. In hydrogen the ground-state density is greatest at the nucleus, yet most detections occur farther away because there is much more volume there.',
    'This is a central plane through a spherical model. Hydrogen uses the ground-state profile. For other elements we approximate screening with one effective charge per shell. Brightness uses logarithmic contrast adjusted to the view, so small variations near the centre are exaggerated.',hydrogen,shells);
  add('atomicNucleus','The nucleus contains nearly all the mass of an atom. Protons and neutrons are bound together by the nuclear force.',
    'Isotopes of an element have the same number of protons and different numbers of neutrons. The number after the element name counts both kinds of particle. Ordinary hydrogen has a single proton and no neutron.',
    'One femtometre (fm) is one thousandth of a picometre (pm). We estimate nuclear radii in fm as 1.2 times the cube root of the particle count, using the charge radius of about 0.84 fm for a lone proton. The flat diagram keeps every particle visible. Positions and individual sizes are schematic.',nuclei,protonSize);
  add('proton','Each proton carries a positive charge equal in magnitude to the negative charge of one electron.',
    'The number of protons is the atomic number. Changing that number changes the element. A proton contains two up quarks and one down quark as well as gluons and short-lived quark–antiquark pairs.',
    'Colour and the p⁺ symbol identify protons. The spheres mark particle counts and have no sharp physical boundary.',nuclei);
  add('neutron','A neutron has no net electric charge and is slightly heavier than a proton.',
    'Neutrons contribute to the attraction between particles in a nucleus without adding electric repulsion. The balance between protons and neutrons affects whether an isotope is stable.',
    'The n symbol identifies a neutron. Protons and neutrons share a three-dimensional volume and have no fixed positions in the nucleus.',nuclei);
}

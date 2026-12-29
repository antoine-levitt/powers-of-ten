const tissueGrain=(()=>{
  // A fixed stipple gives the eye a reference for motion through
  // otherwise uniform material. Fade it as molecules become visible.
  const grain=sampledDrawing(512,(g,n)=>{
    const rand=sampleRandom(74);
    for(let i=0;i<1800;i++) {
      const x=rand()*n,y=rand()*n;
      g.fillStyle=i%2?'#fffbd8':'#743223';
      g.beginPath();g.ellipse(x,y,1+rand()*3,1+rand(),rand()*Math.PI,0,2*Math.PI);g.fill();
    }
  },512);
  function stipple(c,x,y,k,w,h,alpha=1) {
    c.save();c.resetTransform();
    for(const pitch of [320,36,4,.45,.05]) {
      const size=pitch*k;
      if(size<80 || size>5000) continue;
      const tile=grain(size),s=size/tile.width,pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([s,0,0,s,w/2-x%pitch*k,h/2-y%pitch*k]));
      c.globalAlpha=alpha*.22*refinement(size,80,420)*(1-refinement(size,1100,5000));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    }
    c.restore();
  }
  return stipple;
})();

// Each tissue fills its host in the frontal view. A point without a
// mapped tissue stays at organ scale. Drawing and picking use the same
// field, with distances in µm and a fixed origin for each organ.
function tissueSamples(scenes,matter,muscle,blood) {
  // Register each host with its material and local origin together.
  // The host scales with the body. The finer structure stays in metres.
  const origins=new Map(),routes=new Map();
  for(const [key,,x,y] of [...anatomyViews,...renalViews]) origins.set(key,{x,y});
  for(const [key,,point] of chestViews) if(valveKeys.includes(key))
    origins.set(key,{x:(point.x-picnic.x)*1000,y:(point.y-picnic.y)*1000});
  function use(material,keys) {
    if(material!=='muscle' && !tissueFields[material]) throw Error('Unknown tissue '+material);
    for(const key of keys.split(' ')) {
      if(!scenes[key] || !origins.has(key) || routes.has(key)) throw Error('Invalid tissue host '+key);
      routes.set(key,{host:scenes[key],origin:origins.get(key),material});
    }
  }
  use('nerve','spinalCord peripheralNerve');
  use('duct','renalPyramid');
  use('cortex','brain');
  use('hepatic','liver');
  use('acini','pancreas');
  use('gut','smallIntestine');
  use('gastric','stomach');
  use('crypt','colon');
  use('follicles','thyroid');
  use('CLR','gallbladder');
  use('redPulp','spleen');
  use('muscle','biceps shinMuscle quadriceps diaphragm');
  use('smooth','armArtery ureter oesophagus bladder');
  use('bone','hip clavicle humerus ulna radiusBone femur tibia fibula footBones');
  use('fibres','knee dermis armVein mitral tricuspid pulmonaryValve aorticValve');
  use('apatite','incisor');
  use('URE','renalPelvis');
  const descriptions={
    CLR:['Cholesterol in bile','We isolate one molecule in water and omit the other components of bile.'],
    T44:['Thyroxine','This molecular example shows the hormone after release from its storage protein.'],
    water:['Water','Water fills much of the space in and around cells. We leave out the other substances dissolved in it.'],
    dna:['Nuclear DNA','DNA wraps around histone proteins to form nucleosomes. Blue strands connect adjacent nucleosomes.'],
    protonPump:['Gastric proton pump','This protein helps make the liquid in the stomach acidic.'],
    GLC:['Glucose','We use a free glucose molecule to show the atoms in a sugar unit of glycogen.'],
    lipid:['Membrane lipids','Here we look down on a patch of the lipid heads in a membrane. The outlines in the wider view are thickened so you can see them.'],
    collagen:['Collagen','Collagen helps tissue resist a pull. The close view follows a short piece of a triple helix.'],
    actin:['Actin','These protein filaments help cells change shape and exert force.'],
    tubulin:['Tubulin','Tubulin forms tiny tubes that support cilia and provide tracks for cargo along nerve fibres.'],
    apatite:['Apatite','Calcium ions and phosphate groups form the repeating structure of this idealised mineral.'],
    URE:['Urea in water','Water carries dissolved urea out of the body in urine.']
  };
  const names={redPulp:'Red pulp',follicles:'Thyroid follicles',cortex:'Nervous tissue',hepatic:'Liver cells',acini:'Pancreatic acini',
    gut:'Intestinal lining',gastric:'Gastric glands',crypt:'Colonic crypts',nerve:'Nerve fibres',duct:'Ducts',smooth:'Smooth muscle',bone:'Mineralised fibres',
    fibres:'Collagen fibres',muscle:'Skeletal muscle'};
  const refs={redPulp:'redPulp',follicles:'thyroidFollicles',T44:'thyroxine',
    apatite:'apatite',dna:'lymphChromatin',water:'water'};
  const generic='The positions of the cells and molecules are illustrative. Fine speckles help you follow a point as you zoom. The atomic view repeats a small sample.';
  // Source identifiers follow the extraction scripts in tools/.
  const fragments={
    actin:['3J8A','The same fragment of rabbit actin illustrates filaments in human and plant cells.'],
    collagen:['1CAG','A short collagen-like peptide stands in for different types of collagen.'],
    tubulin:['1TUB','The close view repeats a fragment of tubulin along the fibre.'],
    protonPump:['5YLV','The close view shows a fragment of the pump.']
  };
  function sample(host,key) {
    const [title,short]=descriptions[key]??[names[key],key==='cortex'?'Trace a branch to its microtubules or zoom into a purple nucleus to see DNA. The smaller blue nuclei belong to supporting cells.':'Zoom in on different parts of the drawing to compare their materials.'];
    const topic=refs[key]??host.topic;
    const source=fieldGuide.get(topic);
    const fragment=fragments[key];
    const model=fragment ? fragment[1]+' '+generic : source?.model && refs[key] ? source.model : generic;
    const sources=fragment ? [['PDB '+fragment[0],'https://www.rcsb.org/structure/'+fragment[0]]] : source?.sources??[];
    return {...terrain.scene(topic,title+' · sample',host.trail.at(-1),host.title),
      article:{short,more:source?.more??'',model,sources}};
  }
  const onset=.0015;
  function patch(p,part) {
    const route=routes.get(part?.topic);
    if(!route || p.site.span>=onset) return;
    const {host,origin,material}=route;
    const q={x:(p.xMM-origin.x)*p.body.scale*.001,y:(p.yMM-origin.y)*p.body.scale*.001};
    return {host,q,material:part.blood?'blood':material,alpha:1-refinement(p.site.span,.0005,onset)};
  }
  // The blood renderer uses metres relative to the centre of a vessel.
  const bloodPoint=(u,v)=>({x:-u*1e-6,y:-v*1e-6});
  function inspect({host,q,material:k},px,context,span) {
    if(k==='blood') return context ? blood.context(q,span,host) : blood.inspect(q,px,host);
    if(k==='muscle') return span>40e-6 ? sample(host,k) : muscle.skeletal(q,span,px,context);
    const {material:key,u,v}=tissueAt(tissueFields[k],q.x*1e6,q.y*1e6);
    if(key==='blood' && context && span>30e-6 && (k==='follicles' || k==='redPulp'))
      return k==='follicles'?terrain.scene('thyroidCapillary','Thyroid capillary','Thyroid gland'):sample(host,k);
    if(key==='blood') {
      const local=bloodPoint(u,v);
      return context ? blood.context(local,span,host) : blood.inspect(local,px,host);
    }
    const scene=sample(host,context && (px>1e-8 || span>250e-6) ? k : key);
    if(key==='dna' && !context) return matter.inspect(key,q,scene,px);
    if(context || px>9e-12) return scene;
    if(key==='water') return water.inspect(q,px<water.pickPixel?5:4,scene);
    return matter.inspect(key,q,scene);
  }
  const tiles=new Map();
  function paint(c,{q,material:k,alpha=1},px,dpr) {
    const {width:w,height:h}=c.canvas,z=dpr*1e-6/px,x=q.x*1e6,y=q.y*1e6;
    if(k==='blood') {
      c.save();c.resetTransform();c.fillStyle='#87203d';c.fillRect(0,0,w,h);
      blood.paint(c,q,px,dpr);c.restore();return;
    }
    if(k==='muscle') {
      if(z/dpr<21) {
        c.save();c.resetTransform();c.globalAlpha=alpha;c.fillStyle='#f9b881';c.fillRect(0,0,w,h);
        for(let j=Math.floor((y-h/(2*z))/40);j<=(y+h/(2*z))/40;j++) {
          c.fillStyle=j%2?'#cd534a':'#d56b56';
          c.fillRect(0,h/2+(40*j-y)*z,w,38*z);
        }
        c.restore();
      }
      return muscle.paintSkeletal(c,q,px,dpr);
    }
    const field=tissueFields[k];
    function draw(g,x,y,w,h,z,atomic) {
      const hw=w/(2*z),hh=h/(2*z);
      g.setTransform(z,0,0,z,w/2,h/2);
      field.visit(x,y,hw,hh,(key,col,u,v,a,b,rect,t=0)=>{
        const base=u===undefined;
        if(!base) {
          const r=t?Math.hypot(a,b):0;
          if(Math.abs(u)>hw+(r||a) || Math.abs(v)>hh+(r||b)) return;
          g.beginPath();
          if(rect && t) {
            g.save();g.translate(u,v);g.rotate(t);g.rect(-a,-b,a*2,b*2);g.restore();
          } else if(rect) g.rect(u-a,v-b,2*a,2*b);
          else g.ellipse(u,v,a,b,t,0,2*Math.PI);
        }
        g.fillStyle=col;
        if(base) g.fillRect(-hw,-hh,2*hw,2*hh);
        else g.fill();
        if(key==='blood') {
          if(z>=.5) {
            g.save();g.clip();blood.paint(g,bloodPoint(u,v),dpr*1e-6/z,dpr);g.restore();
          }
          return;
        }
        if(!atomic && (key!=='dna' || px>=9e-9)) return;
        g.save();
        if(!base) g.clip();
        if(key==='water') drawWater(g,{pixel:px,min:{x:q.x-w*px/(2*dpr),y:q.y-h*px/(2*dpr)}},dpr);
        else matter.paint(g,key,q,px,dpr);
        g.restore();
      });
    }
    c.save();c.resetTransform();c.globalAlpha=alpha;
    // Tile only the cellular overview. A more detailed rendering walks
    // the same field over the visible rectangle, using the same origin.
    const {width,height}=field;
    if(width && z*height<(k==='cortex'?640:480) && px>=1e-9) {
      if(!tiles.has(k)) tiles.set(k,sampledDrawing(1024,(g,n)=>
        draw(g,width/2,height/2,n,g.canvas.height,n/width,false),1024,height/width));
      const tile=tiles.get(k)(width*z),pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([width*z/tile.width,0,0,height*z/tile.height,
        w/2-x%width*z,h/2-y%height*z]));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    } else draw(c,x,y,w,h,z,px<1e-9);
    if(px>1e-9/16) tissueGrain(c,x,y,z,w,h,alpha*refinement(px,1e-9/16,1e-9));
    c.restore();
  }
  return {paint,inspect,patch,onset,has:host=>routes.has(host.topic)};
}

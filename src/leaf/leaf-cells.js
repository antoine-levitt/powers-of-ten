function leafCells() {
  const coverage=modelCoverage({
    // Add level, region and explanation here when a new branch has a gap.
  });
  // An oblong central granum always crosses the plastid centre. Stagger
  // its neighbours and taper the stacks towards the envelope.
  const repeat=.0157, sac=.0125, membrane=.004;
  function prepare(p) {
    if(p.rows) return;
    const id=Math.round(p.cs*81+p.sn*17);

    p.rows=[];
    for(let j=-4;j<=4;j++) {
      const row=[];
      for(let i=-3;i<=3;i++) {
        // Let a whole row drift, then offset stacks within it. Keep
        // the central specimen fixed for the chlorophyll landmark.
        const wave=Math.sin(1.37*j+.47*id);
        const x=i*.595+Math.sign(j)*.25*wave+.05*Math.sin(13*j+7*i+id)*Math.sign(i);
        const y=j*.31+.044*Math.sin(i*3.8+j+id)*Math.sign(i)
          +.043*Math.sin(i*1.1+j*2.7+.3*id)*Math.sign(j);
        const w=.41+.06*Math.cos(17*i+5*j+id);
        const n=i||j?6+Math.round(2*Math.sin(i*23+j*7+id)):9;
        if(((Math.abs(x)+w/2)/(p.a-.05))**2+((Math.abs(y)+n*.008)/(p.b-.05))**2<1)
          row.push({x,y,w,n});
      }
      if(row.length) p.rows.push(row);
    }
  }
  const lipids=thylakoidLipids(repeat,sac,membrane);
  // Pore centres lie just inside the nuclear perimeter. Use the same
  // ellipse parameter for painting and for a constant-time nearest query.
  function nuclearPore(o,i) {
    const count=Math.round(o.a*27);
    // Periodic, bounded jitter keeps the nearest-index test valid
    // even at the seam and for negative angles.
    const a=2*Math.PI*(i+.18*Math.sin(2*Math.PI*37*i/count))/count;
    return {x:(o.a-.026)*Math.cos(a),y:(o.b-.026)*Math.sin(a),count};
  }
  const antenna=antennaField({repeat,sac,membrane});
  // Use nm for both drawing and stroke picking so the same folds mask
  // the matrix water. Share geometry between equal sizes.
  const shapes=new Map();
  const hit=document.createElement('canvas').getContext('2d');
  hit.lineCap='round';
  function mitochondrialShape({a,b}) {
    const key=a+','+b;
    if(shapes.has(key)) return shapes.get(key);
    const rim=new Path2D(),folds=new Path2D(),heads=[];
    rim.ellipse(0,0,a*1000,b*1000,0,0,2*Math.PI);
    for(let i=-3;i<=3;i++) {
      const fraction=i/4+.027*Math.sin(i*4.3);
      const x=1000*a*fraction, v=1000*b*Math.sqrt(1-fraction**2)*(i%2?1:-1);
      const bow=-80+44*Math.sin(i*8.6),tip=17+24*Math.sin(i*2.1);
      const depth=.54+.16*Math.sin(i*4.9);
      // The protein positions and membrane use the same quadratic.
      const ax=tip-2*bow,ay=v*(1.6-depth);
      folds.moveTo(x,v);
      folds.quadraticCurveTo(x+bow,-v*.3,x+tip,-v*depth);
      // Space pairs of ATP synthase heads along the crest by arc length.
      let spacing=0;
      for(let j=12;j<96;j++) {
        const t=j/100,dx=2*(ax*t+bow),dy=2*ay*t-2.6*v;
        const speed=Math.hypot(dx,dy);
        spacing+=speed/100;
        if(spacing<18) continue;
        spacing-=18;
        for(const offset of [-6,6]) heads.push({
          x:x+2*bow*t+ax*t*t+offset*dy/speed,
          y:v*(1-2.6*t)+ay*t*t-offset*dx/speed
        });
      }
    }
    function band(path,width) {
      return {path,width,contains(u,v,padding=0) {
        const thickness=width+2*padding;
        if(thickness<=0) return false;
        hit.lineWidth=thickness;
        return hit.isPointInStroke(path,u*1000,v*1000);
      }};
    }
    const shape={heads,rim:band(rim,36),folds:band(folds,26)};
    shapes.set(key,shape);
    return shape;
  }
  const stage=pixel=>pixel>8e-6?-3:pixel>1.3e-6?-2:pixel>.22e-6?-1:pixel>45e-9?0:pixel>9e-9?1:pixel>1.3e-9?2:pixel>air.pickPixel?3:pixel>water.pickPixel?4:5;
  const fluids=Object.fromEntries(['stroma','vacuole','matrix','nucleolus'].map(name=>[name,cellFluid(name)]));
  const wall=celluloseModel();
  const chromatin=chromatinLayer(nucleosomeSites);
  const nuclearOrigin=-.26;
  // The nucleolus has no membrane. Give its boundary a few gentle
  // undulations and use the exact same contour for clipping and picking.
  const spots=new WeakMap();
  function nucleolus(o) {
    if(spots.has(o)) return spots.get(o);
    const {a,b}=o,x=a*.26,y=b*.18,rx=b*.39,ry=b*.36;
    const path=new Path2D();
    for(let i=0;i<128;i++) {
      const t=2*Math.PI*i/128;
      const r=1+.046*Math.sin(3*t+a)+.028*Math.cos(5*t+b)+.018*Math.cos(8*t);
      path.lineTo(x+rx*r*Math.cos(t),y+ry*r*Math.sin(t));
    }
    path.closePath();
    const spot={x,y,rx,ry,path,contains:(u,v)=>hit.isPointInPath(path,u,v)};
    spots.set(o,spot);
    return spot;
  }
  function inspectOrganelles(patch,x,y,inside,point,level,layers) {
    const {mitochondria,nuclei,plastids}=patch;
    let pinRadius,organelle,part,pigmentName;
    const info=(title,topic)=>({title,topic,layers,pinRadius,organelle,part,pigmentName});
    const band=(title,topic)=>materials.inspect('lipid',point,level,info(title,topic));
    for(const list of [mitochondria,nuclei,plastids]) for(const o of list) {
      if(!!o.side!==inside) continue;
      const {u,v}=o.local(x,y);
      const r=Math.hypot(u/o.a,v/o.b);
      if(list===mitochondria) {
        const {rim,folds,heads}=mitochondrialShape(o);
        if(r>1 && (r>1+rim.width*.0005/o.b || !rim.contains(u,v))) continue;
        organelle='Mitochondrion';
        if(level<3) return info('Mitochondrion','mitochondrion');
        if(folds.contains(u,v)) {
          if(heads.some(h=>(u*1000-h.x)**2+(v*1000-h.y)**2<5.5**2))
            return materials.inspect('synthase',point,level,info('ATP synthase','synthase'));
          return band('Crista','crista');
        }
        if(rim.contains(u,v))
          return band('Mitochondrial envelope','mitoEnvelope');
        const fluid=info('Mitochondrial matrix','matrix');
        return fluids.matrix.inspect(point,level,fluid);
      }
      if(r>1) continue;
      organelle=list===nuclei ? 'Nucleus' : 'Chloroplast';
      if(list===nuclei) {
        if(level>=1 && nucleolus(o).contains(u,v))
          return fluids.nucleolus.inspect(point,level,info('Nucleolus','nucleolus'));
        if(level<2) return info('Nucleus','nucleus');
        layers.push({name:'Nucleus',color:'#47677b'});
        const nx=(u-nuclearOrigin)*1000,ny=v*1000;
        if((1-r)*o.b<.09) {
          const angle=Math.atan2(v/(o.b-.026),u/(o.a-.026));
          const pore=nuclearPore(o,Math.round(angle*nuclearPore(o,0).count/(2*Math.PI)));
          const d=Math.hypot(u-pore.x,v-pore.y);
          if(d<.05) {
            const host=info('Nuclear pore','nuclearPore');
            return d<.021 ? water.inspect(point,level,host) : materials.inspect('actin',point,level,host);
          }
        }
        if(level===2) {
          if((1-r)*o.b>.0315 && chromatin.hit(nx,ny,3)) return info('Chromatin','chromatin');
          layers.pop();
          return info('Nucleus','nucleus');
        }
        if((1-r)*o.b<.0315) return band('Nuclear envelope','nuclearEnvelope');
        const hit=chromatin.hit(nx,ny,level);
        if(!hit) return water.inspect(point,level,info('Nucleoplasm','nucleoplasm'));
        const molecule=(title,topic)=>({...info(title,topic),core:hit.kind!=='linker'});
        if(hit.kind==='nucleosome') return molecule('Nucleosome','nucleosome');
        if(hit.kind==='linker') return molecule('Linker DNA','linker');
        layers.shift();
        layers.push({name:'Nucleosome',color:'#c76e32'});
        if(hit.el) return rotateHit(chemistry.identify(hit.el,molecule('Nucleosome','nucleosome'),hit.offsetAtom),o);
        if(hit.kind==='histone') return molecule('Histone · '+['H3','H4','H2A','H2B'][hit.index],'histone');
        return hit.kind==='pair'?molecule('Base pair','pair'):molecule('DNA backbone','dna');
      }
      if(level<2) return info('Chloroplast','chloroplast');
      prepare(o);
      layers.push({name:'Chloroplast',color:'#18794e'});
      if((1-r)*o.b<.026) return band('Double envelope','plastidEnvelope');
      for(const row of o.rows) for(const stack of row) {
        const dy=v-stack.y, idx=Math.round(dy/repeat+(stack.n-1)/2);
        if(idx<0 || idx>=stack.n || Math.abs(u-stack.x)>stack.w/2) continue;
        const end=Math.max(0,Math.abs(u-stack.x)-(stack.w-sac)/2);
        const d=Math.hypot(end,dy-(idx-(stack.n-1)/2)*repeat);
        part='Granum';
        const observation='This stack has '+stack.n+' sacs, spaced 15.7 nm apart from centre to centre.';
        if(level===2) return {...info('Granum','granum'),observation};
        const hit=antenna.hit(stack,u,v,level);
        if(hit) {
          const {pose,pigment,atom}=hit;
          part='LHCII protein';
          layers.shift();
          layers.push({name:'LHCII',color:'#c07142'});
          if(!pigment) {
            const protein=info('Light-harvesting protein','antenna');
            return hit.element ? rotateHit(rotateHit(chemistry.identify(hit.element,protein,hit.offsetAtom),pose),o) : protein;
          }
          pigmentName='Chlorophyll '+pigment.kind;
          const name=pigmentName+' · '+pigment.site;
          if(level>=5 && atom) {
            const q=pose.local(u,v);
            if(Math.hypot(q.u-atom.x,q.v-atom.y)<atom.r*.05) pinRadius=atom.r*1e-9;
            layers.splice(0,1,{name,color:'#268654'});
            const result=info(atom.name+' · '+atom.el,'pigment'+atom.el);
            result.offsetAtom=atomOffset(atom.x-q.u,atom.y-q.v,atom.r);
            return rotateHit(rotateHit(result,pose),o);
          }
          return info(name,'chlorophyll'+pigment.kind);
        }
        if(d>sac/2) return water.inspect(point,level,{...info('Stromal gap','stromalGap'),observation});
        if(d<sac/2-membrane) return water.inspect(point,level,info('Thylakoid lumen','lumen'));
        return rotateHit(lipids.inspect(stack,u,v,level,{...info('Thylakoid membrane','thylakoid'),observation}),o);
      }
      for(const row of o.rows) for(let j=1;j<row.length;j++) {
        const a=row[j-1],b=row[j];
        if(u<a.x || u>b.x) continue;
        const t=(u-a.x)/(b.x-a.x);
        if(Math.abs(v-(a.y+t*(b.y-a.y)))<.008)
          return band('Stroma lamella','bridge');
      }
      return fluids.stroma.inspect(point,level,info('Stroma','stroma'));
    }
  }
  // The inspector can identify features too small to label. Only name
  // structures at scales where the drawing has actually resolved them.
  function cellLabel(inspect,point,pixel,level,visibleGaps,anchor) {
    const sample=inspect(point,level);
    if(sample.todo) visibleGaps?.add(sample.todo);
    // A visible substructure can resolve before the next inspection level.
    function resolve(depth) {
      const detail=inspect(point,depth);
      if(anchor) anchor.detail=detail;
      return detail.title;
    }
    let {title}=sample;
    if(['Glucose','ATP','Chloride ion · Cl⁻','Potassium ion · K⁺'].includes(title) && pixel>.075e-9) return;
    if(title==='Chromatin' && pixel>4e-9) return;
    if(title==='Base pair' && pixel>.06e-9) return;
    if(sample.topic==='pectin' && pixel>.43e-9) return;
    if(sample.topic==='glucan' && pixel>.087e-9) return 'Cellulose microfibril';
    if(sample.ribosome && level>2 && pixel>.55e-9) title=resolve(2);
    if(title==='Mitochondrion' && pixel<10e-9) title=resolve(3);
    if(title==='Chloroplast' && pixel<25e-9) {
      const detail=inspect(point,2);
      if(detail.title==='Granum') {
        if(anchor) anchor.detail=detail;
        return detail.title;
      }
    }
    if(title==='Water · H₂O' && pixel<.012e-9) {
      if(level===5) return; // between atoms
      title=resolve(5);
      if(title==='Water · H₂O') return;
    }
    if(title==='Air between molecules' || title==='Air around the leaf') return;
    if(title==='Mitochondrion' && pixel>155e-9) return;
    if((title==='Chloroplast' || title==='Nucleus') && pixel>350e-9) return;
    if((title==='Guard cell wall' || title==='Pore wall' ||
        title==='Two adjoining walls') && pixel>170e-9) return;
    if(title==='Cytoplasm' && pixel>220e-9 || title==='Actin filament' && pixel>2.5e-9 ||
       title==='Ribosome' && pixel>5e-9) return;
    if(title==='Light-harvesting protein') return pixel<.5e-9 ? 'LHCII protein' : undefined;
    if(title==='Two adjoining walls') return 'Cell wall';
    if(title.startsWith('Chlorophyll') && pixel>.18e-9) return;
    return title.split(' · ')[0];
  }
  // The field of view chooses the enclosing structure. A detailed hit
  // (e.g. a nitrogen atom) still belongs to the point inspector.
  function context(camera,sample) {
    const span=camera.pixel*Math.min(camera.w,camera.h);
    const {title,layers,organelle,part,pigmentName,fluid,gas}=sample;
    const tissue=layers[0]?.name;
    const scene=(title,topic)=>({title,topic});
    if(span>4e-3) return scene('Leaf blade','blade');
    if(span>650e-6) return scene('Leaf surface','surface');
    if(sample.topic==='outside') return scene(title,sample.topic);
    if(span>60e-6) return scene('Lower epidermis','lower');
    if(span>10e-6 && (tissue==='Guard cell' || title==='Stomatal pore' || title==='Pore wall'))
      return scene('Stoma','stoma');
    if(span>24e-6) return scene('Lower epidermis','lower');
    if(sample.host) return scene(sample.host,sample.hostTopic);
    if(sample.wall) {
      if(span<3e-9 && sample.topic!=='pectin') return scene('Cellulose chain','glucan');
      if(span<24e-9 && sample.topic!=='pectin') return scene('Cellulose microfibril','cellulose');
      return scene(sample.wall,sample.wallTopic);
    }
    if(sample.cytoplasm || fluid==='Cytosol') {
      if(sample.ribosome && span<110e-9) return scene('Ribosome','ribosome');
      return fluid ? scene(fluid,sample.fluidTopic) : scene('Cytoplasm','cytoplasm');
    }
    if(gas) return scene(gas,sample.gasTopic);
    if(fluid) return scene(fluid,sample.fluidTopic);
    if(span<=10e-6 && organelle) {
      if(sample.core && span<=19e-9) return scene('Nucleosome','nucleosome');
      if(sample.core!==undefined && span<450e-9) return scene('Chromatin','chromatin');
      if(title==='Nucleolus' && span<1.1e-6) return scene(title,'nucleolus');
      if(pigmentName && span<=3e-9) return scene(pigmentName,'chlorophyll'+pigmentName.slice(-1));
      if(part==='LHCII protein' && span<=16e-9) return scene(part,'antenna');
      if(part && span<=1.5e-6) return scene('Granum','granum');
      return scene(organelle,organelle.toLowerCase());
    }
    if(span<3e-6 && ['Middle lamella','Primary cell wall','Plasma membrane','Two adjoining walls'].includes(title))
      return scene('Cell wall','adjoining');
    if(span<3e-6 && sample.todo) return scene(title,sample.topic);
    const cell={'Guard cell':'guard','Pavement cell':'pavement','Elongated epidermal cell':'elongated'}[tissue];
    return cell ? scene(tissue,cell) : scene(title,sample.topic);
  }
  return {coverage,lipids,nuclearPore,fluids,wall,chromatin,nuclearOrigin,nucleolus,antenna,stage,prepare,repeat,sac,membrane,inspectOrganelles,mitochondrialShape,cellLabel,context};
}

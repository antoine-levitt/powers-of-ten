function leafCells() {
  const coverage=modelCoverage({
    nucleolus:[2,'Nucleolus','The RNA and proteins that assemble here are missing.'],
    nuclearEnvelope:[3,'Nuclear envelope','Individual pores and the molecules in each membrane are omitted.'],
    chromatin:[5,'DNA and histones','DNA and histones are resolved down to individual nucleotides and amino acids. Their atoms are omitted.'],
    mitochondrion:[3,'Mitochondrion','The folds are simplified. Most proteins and dissolved substances are omitted.'],
    cytoplasm:[4,'Ribosomes and actin','The model stops at the shape of each ribosome or actin protein.'],
    vacuole:[2,'Vacuole','The model omits dissolved substances and their transport across the membrane.'],
    pectin:[5,'Pectin','The model resolves individual sugar units in pectin but omits their atoms.'],
    membrane:[3,'Cell membranes','The molecules that form this membrane are missing.'],
    stroma:[3,'Stroma','The model omits dissolved proteins and other substances.'],
    lipid:[5,'Thylakoid lipids','The model omits individual atoms in the lipid heads and tails.'],
    protein:[5,'LHCII protein','Each amino acid is represented as a single unit.']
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
        const x=i*.595+(j%2)*.24, y=j*.31+.034*Math.sin(i*3.8+j+id)*Math.sign(i);
        const w=.41+.06*Math.cos(17*i+5*j+id);
        const n=i||j?6+Math.round(2*Math.sin(i*23+j*7+id)):9;
        if(((Math.abs(x)+w/2)/(p.a-.05))**2+((Math.abs(y)+n*.008)/(p.b-.05))**2<1)
          row.push({x,y,w,n});
      }
      if(row.length) p.rows.push(row);
    }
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
    const rim=new Path2D(),folds=new Path2D();
    rim.ellipse(0,0,a*1000,b*1000,0,0,2*Math.PI);
    for(let i=-3;i<=3;i++) {
      const x=1000*a*i/4, v=1000*b*Math.sqrt(1-(i/4)**2)*(i%2?1:-1);
      folds.moveTo(x,v);
      folds.quadraticCurveTo(x-80,-v*.3,x+17,-v*.54);
    }
    function band(path,width) {
      return {path,width,contains(u,v,padding=0) {
        const thickness=width+2*padding;
        if(thickness<=0) return false;
        hit.lineWidth=thickness;
        return hit.isPointInStroke(path,u*1000,v*1000);
      }};
    }
    const shape={rim:band(rim,36),folds:band(folds,26)};
    shapes.set(key,shape);
    return shape;
  }
  const stage=pixel=>pixel>8e-6?-3:pixel>1.3e-6?-2:pixel>.22e-6?-1:pixel>45e-9?0:pixel>9e-9?1:pixel>1.3e-9?2:pixel>air.pickPixel?3:pixel>.004e-9?4:5;
  const wall=celluloseModel();
  const chromatin=chromatinLayer(nucleosomeSites);
  const nuclearOrigin=-.26;
  const nucleolus=({a,b})=>({x:a*.26,y:b*.18,rx:b*.39,ry:b*.36});
  function inspectOrganelles(patch,x,y,inside,point,level,layers) {
    const {mitochondria,nuclei,plastids}=patch;
    let pinRadius,organelle,part,pigmentName;
    const info=(title,topic,id)=>({title,topic,layers,pinRadius,organelle,part,pigmentName,todo:coverage.at(id,level)});
    for(const list of [mitochondria,nuclei,plastids]) for(const o of list) {
      if(!!o.side!==inside) continue;
      const {u,v}=o.local(x,y);
      const r=Math.hypot(u/o.a,v/o.b);
      if(list===mitochondria) {
        const {rim,folds}=mitochondrialShape(o);
        if(r>1 && (r>1+rim.width*.0005/o.b || !rim.contains(u,v))) continue;
        organelle='Mitochondrion';
        if(level<3) return info('Mitochondrion','mitochondrion');
        if(folds.contains(u,v))
          return info('Crista','crista','mitochondrion');
        if(rim.contains(u,v))
          return info('Mitochondrial envelope','mitoEnvelope','mitochondrion');
        const fluid=info('Mitochondrial matrix','matrix','mitochondrion');
        return {...water.inspect(point,level,fluid),todo:fluid.todo};
      }
      if(r>1) continue;
      organelle=list===nuclei ? 'Nucleus' : 'Chloroplast';
      if(list===nuclei) {
        const {x,y,rx,ry}=nucleolus(o);
        if(level>=1 && Math.hypot((u-x)/rx,(v-y)/ry)<=1)
          return info('Nucleolus','nucleolus','nucleolus');
        if(level<2) return info('Nucleus','nucleus');
        layers.push({name:'Nucleus',color:'#47677b'});
        const nx=(u-nuclearOrigin)*1000,ny=v*1000;
        if(level===2) {
          if((1-r)*o.b>.0315 && chromatin.hit(nx,ny,3)) return info('Chromatin','chromatin');
          layers.pop();
          return info('Nucleus','nucleus');
        }
        if((1-r)*o.b<.0315) return info('Nuclear envelope','nuclearEnvelope','nuclearEnvelope');
        const hit=chromatin.hit(nx,ny,level);
        if(!hit) return water.inspect(point,level,info('Nucleoplasm','nucleoplasm'));
        const molecule=(title,topic)=>({...info(title,topic,'chromatin'),core:hit.kind!=='linker'});
        if(hit.kind==='nucleosome') return molecule('Nucleosome','nucleosome');
        if(hit.kind==='linker') return molecule('Linker DNA','linker');
        layers.shift();
        layers.push({name:'Nucleosome',color:'#c76e32'});
        if(hit.kind==='histone') return molecule('Histone · '+['H3','H4','H2A','H2B'][hit.index],'histone');
        return hit.kind==='pair'?molecule('Base pair','pair'):molecule('DNA backbone','dna');
      }
      prepare(o);
      if(level<2) return info('Chloroplast','chloroplast');
      layers.push({name:'Chloroplast',color:'#18794e'});
      if((1-r)*o.b<.026) return info('Double envelope','plastidEnvelope','membrane');
      for(const row of o.rows) for(const stack of row) {
        const dy=v-stack.y, idx=Math.round(dy/repeat+(stack.n-1)/2);
        if(idx<0 || idx>=stack.n || Math.abs(u-stack.x)>stack.w/2) continue;
        const end=Math.max(0,Math.abs(u-stack.x)-(stack.w-sac)/2);
        const d=Math.hypot(end,dy-(idx-(stack.n-1)/2)*repeat);
        part='Granum';
        const observation='This stack has '+stack.n+' sacs, spaced 15.7 nm apart from centre to centre.';
        if(level===2) return {...info('Granum','granum'),observation};
        const hit=antenna.hit(stack,u,v);
        if(hit) {
          const {pose,pigment,atom}=hit;
          part='LHCII protein';
          layers.shift();
          layers.push({name:'LHCII',color:'#c07142'});
          if(!pigment) return info('Light-harvesting protein','antenna','protein');
          pigmentName='Chlorophyll '+pigment.kind;
          const name=pigmentName+' · '+pigment.site;
          if(level>=5 && atom) {
            const q=pose.local(u,v);
            if(Math.hypot(q.u-atom.x,q.v-atom.y)<atom.r*.05) pinRadius=atom.r*1e-9;
            layers.splice(0,1,{name,color:'#268654'});
            return info(atom.name+' · '+atom.el,'pigment'+atom.el);
          }
          return info(name,'chlorophyll'+pigment.kind);
        }
        if(d>sac/2) return {...info('Stromal gap','stromalGap','stroma'),observation};
        if(d<sac/2-membrane) return water.inspect(point,level,info('Thylakoid lumen','lumen'));
        return {...info('Thylakoid membrane','thylakoid','lipid'),observation};
      }
      for(const row of o.rows) for(let j=1;j<row.length;j++) {
        const a=row[j-1],b=row[j];
        if(u<a.x || u>b.x) continue;
        const t=(u-a.x)/(b.x-a.x);
        if(Math.abs(v-(a.y+t*(b.y-a.y)))<.008)
          return info('Stroma lamella','bridge','membrane');
      }
      return info('Stroma','stroma','stroma');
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
    if(span>4e-3) return 'Leaf blade';
    if(span>650e-6) return 'Leaf surface';
    if(span>60e-6) return 'Lower epidermis';
    if(span>10e-6 && (tissue==='Guard cell' || title==='Stomatal pore' || title==='Pore wall'))
      return 'Stoma';
    if(span>24e-6) return 'Lower epidermis';
    if(sample.wall) {
      if(span<3e-9 && sample.topic!=='pectin') return 'Cellulose chain';
      if(span<24e-9 && sample.topic!=='pectin') return 'Cellulose microfibril';
      return sample.wall;
    }
    if(sample.cytoplasm || fluid==='Cytosol') {
      if(sample.ribosome && span<110e-9) return 'Ribosome';
      return fluid || 'Cytoplasm';
    }
    if(gas || fluid) return gas || fluid;
    if(span<=10e-6 && organelle) {
      if(sample.core && span<=19e-9) return 'Nucleosome';
      if(sample.core!==undefined && span<450e-9) return 'Chromatin';
      if(title==='Nucleolus' && span<1.1e-6) return title;
      if(pigmentName && span<=3e-9) return pigmentName;
      if(part==='LHCII protein' && span<=16e-9) return part;
      if(part && span<=1.5e-6) return 'Granum';
      return organelle;
    }
    if(span<3e-6 && ['Middle lamella','Primary cell wall','Plasma membrane','Two adjoining walls'].includes(title))
      return 'Cell wall';
    if(span<3e-6 && sample.todo) return title;
    return tissue || title;
  }
  return {coverage,wall,chromatin,nuclearOrigin,nucleolus,antenna,stage,prepare,repeat,sac,membrane,inspectOrganelles,mitochondrialShape,cellLabel,context};
}

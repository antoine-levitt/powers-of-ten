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

// Away from a named cut the plate cannot identify an individual cell.
// Show a labelled, representative field. Lengths in the field are µm.
// The same shape list drives the overview, molecular masks and picker.
function tissueSamples(matter,muscle,blood,marrow) {
  const gas=makeAir(true),drawGas=airRenderer(gas);
  const kinds=new Map();
  function use(kind,keys) {
    for(const key of keys.split(' ')) kinds.set(key,kind);
  }
  use('nerve','spinalCord peripheralNerve cordSection nerveBundle skinNerve');
  use('duct','renalPyramid kidney');
  use('cortex','brain greyMatter');
  use('hepatic','liver lobule');
  use('acini','pancreas islet');
  use('gut','smallIntestine intestinalVillus');
  use('gastric','stomach gastricPit');
  use('crypt','colon colonLining');
  use('follicles','thyroid thyroidFollicles colloid');
  use('CLR','gallbladder bile');
  use('redPulp','spleen splenicPulp');
  use('water','whitePulp splenicCell');
  use('muscle','biceps shinMuscle quadriceps diaphragm oesophagus fascicle');
  use('smooth','armArtery arteryWall ureter ureterWall');
  use('bone','hip clavicle humerus ulna radiusBone clavicleWall humerusWall ulnaWall radiusWall femur tibia fibula footBones fibulaWall metatarsal compactBone osteon tibiaWall boneLamella');
  use('fibres','centralCanal knee cartilage cartilageMatrix valveTissue dermis skinSection armVein veinValve quadricepsTendon mitral tricuspid pulmonaryValve aorticValve');
  use('collagen','collagenBundle');
  use('apatite','incisor toothSection enamel enamelCrystal bonePlatelet');
  use('lipid','myelin airBarrier filterBarrier platelet osteocyte');
  use('dna','lymphNucleus chromatinThread');
  use('GLU','synapse');
  use('URE','urine renalPelvis');
  use('actin','smoothCell');
  use('marrow','hipTrabeculae spongyBone');
  use('tubulin','motileCilium');
  use('water','rodDiscs ductCell lymphocyte neuron parietalCell betaCell hepatocyte gutMicrobe rodLayer enterocyte kidneyBrush hairCell airwayLining collectingDuct sweatGland nerveFibre whiteMatter');
  const descriptions={
    CLR:['Cholesterol in bile','We isolate one molecule in water and omit the other components of bile.'],
    T44:['Thyroxine','This molecular example shows the hormone after release from its storage protein.'],
    water:['Water','Water fills much of the space in and around cells. We leave out the other substances dissolved in it.'],
    dna:['Nuclear DNA','We follow a fragment of DNA from the chromosomes inside the nucleus.'],
    protonPump:['Gastric proton pump','This protein helps make the liquid in the stomach acidic.'],
    bacterialRna:['Ribosomal RNA','Part of the ribosome that helps a bacterium make proteins.'],
    GLC:['Glucose','We use a free glucose molecule to show the atoms in a sugar unit of glycogen.'],
    myosin:['Myosin','A myosin head binds ATP in a pocket. The surrounding atoms belong to the protein.'],
    insulin:['Insulin','Inside a storage granule we follow part of the hormone insulin.'],
    aquaporin:['Water channel','This membrane protein lets water into the cell.'],
    retinal:['Retinal','Retinal absorbs light inside the protein rhodopsin.'],
    gas:['Air space','These gas molecules illustrate the mixture inside an air sac.'],
    lipid:['Membrane lipids','Here we look down on a patch of the lipid heads in a membrane. The outlines in the wider view are thickened so you can see them.'],
    collagen:['Collagen','Collagen helps tissue resist a pull. The close view follows a short piece of a triple helix.'],
    actin:['Actin','These protein filaments help cells change shape and exert force.'],
    tubulin:['Tubulin','Tubulin forms tiny tubes that support cilia and provide tracks for cargo along nerve fibres.'],
    apatite:['Apatite','Calcium ions and phosphate groups form the repeating structure of this idealised mineral.'],
    URE:['Urea in water','Water carries dissolved urea out of the body in urine.'],
    GLU:['Glutamate in water','A nerve ending can release glutamate into the gap between cells.']
  };
  const names={redPulp:'Red pulp',dentine:'Dentine tubules',follicles:'Thyroid follicles',cortex:'Nervous tissue',hepatic:'Liver cells',acini:'Pancreatic acini',
    gut:'Intestinal lining',gastric:'Gastric glands',crypt:'Colonic crypts',nerve:'Nerve fibres',duct:'Ducts',smooth:'Smooth muscle',bone:'Mineralised fibres',
    fibres:'Collagen fibres',cells:'Tissue cells',muscle:'Skeletal muscle'};
  const refs={redPulp:'redPulp',dentine:'dentine',follicles:'thyroidFollicles',T44:'thyroxine',CLR:'cholesterol',protonPump:'gastricPump',bacterialRna:'gutRibosome',myosin:'myosin',GLC:'glycogen',insulin:'insulinGranule',retinal:'rhodopsin',aquaporin:'aquaporin2',gas:'alveolus',collagen:'collagenFibril',actin:'smoothActin',tubulin:'microtubule',apatite:'apatite',
    lipid:'cellBilayer',dna:'lymphChromatin',URE:'urea',GLU:'synapse',water:'water'};
  const generic='The positions of the cells and molecules are illustrative. Fine speckles help you follow a point as you zoom. The atomic view repeats a small sample.';
  function sample(host,key) {
    const [title,short]=descriptions[key]??[names[key],key==='cortex'?'Trace a branch to its microtubules or zoom into a purple nucleus to see DNA. The smaller blue nuclei belong to supporting cells.':'Zoom in on different parts of the drawing to compare their materials.'];
    const topic=refs[key]??host.topic;
    const source=fieldGuide.get(topic);
    return {...terrain.scene(topic,title+' · sample',host.trail.at(-1),host.title),
      article:{short,more:source?.more??'',model:generic,sources:source?.sources??[]}};
  }
  // Prefer a small-scale material over introducing an entire cell
  // inside a window that already fits inside one cell.
  function kind(host,radius=Infinity) {
    const k=kinds.get(host.topic)??'cells';
    if(radius>=50 || descriptions[k]) return k;
    return ({nerve:'lipid',bone:'apatite',fibres:'collagen',smooth:'actin'})[k]??'water';
  }
  function shapes(k,x,y,w,h,add) {
    if(k==='cortex') return neuralShapes(k,x,y,w,h,add);
    if(glandPitch[k]) return glandShapes(k,x,y,w,h,add);
    if(descriptions[k]) return add(k,'#cc8e70');
    if(k==='bone' || k==='fibres') {
      const mineral=k==='bone',step=mineral?.085:1.6;
      add('collagen','#ad6454');
      for(let j=Math.floor((y-h)/step);j<=(y+h)/step;j++) {
        const v=j*step-y;
        add('collagen',j&1?'#e79c6d':'#f6c887',0,v+step*.48,w+.01,step*.41,true);
        if(!mineral) continue;
        const shift=(j&1)*.025;
        for(let i=Math.floor((x-w-shift)/.056);i<=(x+w-shift)/.056;i++) {
          const u=i*.056+shift-x;
          for(let l=0;l<3;l++) add('apatite',l===1?'#609f9d':'#99ceba',u+.025,v+.016+l*.023,.023,.008,true);
        }
      }
      return;
    }
    const nerve=k==='nerve',duct=k==='duct',smooth=k==='smooth';
    const sx=nerve?9:duct?46:smooth?66:19,sy=smooth?7:sx*.875;
    add('water',nerve?'#bfdac4':duct?'#b9666c':'#8c454f');
    for(let j=Math.ceil((y-h)/sy-.6);j<=(y+h)/sy+.6;j++) {
      const shift=(j&1)*.5;
      for(let i=Math.ceil((x-w)/sx-shift-.5);i<=(x+w)/sx-shift+.5;i++) {
        const seed=terrain.hash(i&7,j&7),u=(i+shift)*sx-x,v=j*sy-y;
        const a=sx*(.4+(seed&15)*.004),b=sy*(.41+((seed>>4)&15)*.004);
        const oval=(key,col,r)=>add(key,col,u,v,a*r,b*r);
        oval('lipid',nerve?'#23465c':'#833e54',1);
        if(nerve) {
          oval('lipid','#438c89',.92);oval('lipid','#98c6ab',.79);
          oval('lipid','#345061',.68);oval('water','#ffdfa0',.59);
          add('tubulin','#dda450',u-a*.12,v,.19*a,.2*b);
        } else if(duct) {
          oval('water','#eead86',.96);
          for(let n=0;n<12;n++) {
            const t=n*Math.PI/6;
            add('dna','#894864',u+a*.74*Math.cos(t),v+b*.74*Math.sin(t),a*.106,b*.13);
          }
          oval('lipid','#a76457',.53);oval('water','#ffedc4',.48);
        } else {
          const body=smooth?'actin':'water';
          oval(body,smooth?'#de6a62':seed&256?'#f0a478':'#e68572',.952);
          // A few sections through mitochondria. A dark rim leads
          // to membrane lipid, the enclosed portion to water.
          if(!smooth) for(let n=0;n<6;n++) {
            const t=n*Math.PI/3+seed%23;
            const dx=u+a*.71*Math.cos(t),dy=v+b*.69*Math.sin(t);
            const size=.68+.12*((seed>>n)&3);
            add('lipid','#a8474f',dx,dy,size,.42);
            add('water','#ffcd88',dx,dy,size-.16,.28);
          }
          const cx=u+a*((seed>>9&15)-7)*.036;
          add('dna','#643757',cx,v,a*(smooth?.19:.4),b*.44);
          add('dna','#a45a77',cx,v-b*.035,a*(smooth?.16:.34),b*.35);
          add('dna','#522f4e',cx+a*.075,v-b*.1,a*.083,b*.13);
        }
      }
    }
  }
  // Local origins keep the red cell or water oxygen centred in each
  // channel, even when the channel lies far from the named specimen.
  function atCentre(x,y,key) {
    const o=key==='tubuleFluid'?water.molecules[0]:{x:0,y:0};
    return {x:o.x*1e-9-x*1e-6,y:o.y*1e-9-y*1e-6};
  }
  function inspect(host,q,px,context,radius,span,k=kind(host,radius)) {
    if(k==='marrow') return marrow.inspect(marrow.locate(q,span*1e6,context),px,context);
    if(k==='blood') return context ? blood.context(q,span,host) : blood.inspect(q,px,host);
    if(k==='gas' && !context && px<gas.pickPixel) return gas.inspect(q,4,'Air space','alveolus');
    if(k==='muscle') return span>40e-6 ? sample(host,k) : muscle.skeletal(q,span,px,context);
    let key,local;
    shapes(k,q.x*1e6,q.y*1e6,0,0,(name,col,x,y,a,b,rect,t)=>{
      if(t) {
        const cs=Math.cos(t),sn=Math.sin(t);
        [x,y]=[x*cs+y*sn,y*cs-x*sn];
      }
      if(x===undefined || (rect ? Math.abs(x)<=a && Math.abs(y)<=b : (x/a)**2+(y/b)**2<=1)) {
        key=name;
        if(name==='blood' || name==='tubuleFluid') local=atCentre(x,y,name);
      }
    });
    if(key==='blood') return context ? blood.context(local,span,host) : blood.inspect(local,px,host);
    if(key==='tubuleFluid') {key='water';q=local;}
    if(key==='bone' && px<2e-9) return inspect(host,q,px,context,radius,span,'bone');
    if(key==='bone') key='collagen';
    const scene=sample(host,context && px>1e-8 ? k : key);
    if(context || px>9e-12 || key==='gas') return scene;
    if(key==='water') return water.inspect(q,px<water.pickPixel?5:4,scene);
    return matter.inspect(key,q,scene);
  }
  const colours={T44:'#e4a494',CLR:'#9fa548',water:'#76adae',lipid:'#457b82',dna:'#7c486e',insulin:'#398d8a',actin:'#b3474c',
    apatite:'#5c969f',GLC:'#d08d62',URE:'#edb851',GLU:'#97bda2',gas:'#29304c',tubulin:'#528a86'};
  const tiles=new Map();
  function paint(c,host,q,px,dpr,alpha,radius,k=kind(host,radius)) {
    const {width:w,height:h}=c.canvas,z=dpr*1e-6/px,x=q.x*1e6,y=q.y*1e6;
    if(k==='marrow') {
      c.save();c.globalAlpha=alpha;marrow.paint(c,q,px,dpr);c.restore();return;
    }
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
    function draw(g,x,y,w,h,z,atomic) {
      const hw=w/(2*z),hh=h/(2*z);
      g.setTransform(z,0,0,z,w/2,h/2);
      shapes(k,x,y,hw,hh,(key,col,u,v,a,b,rect,t=0)=>{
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
        g.fillStyle=base && descriptions[k] ? (colours[key]??'#c48066') : col;
        if(base) g.fillRect(-hw,-hh,2*hw,2*hh);
        else g.fill();
        if(key==='blood') {
          if(z>=.5) {
            g.save();g.clip();blood.paint(g,atCentre(u,v,key),dpr*1e-6/z,dpr);g.restore();
          }
          return;
        }
        if(key==='bone') {
          if(px<2e-9) paint(g,host,q,px,dpr,alpha,radius,'bone');
          return;
        }
        if(!atomic || key==='gas') return;
        g.save();
        if(!base) g.clip();
        if(key==='water' || key==='tubuleFluid') {
          const p=key==='water'?q:atCentre(u,v,key);
          drawWater(g,{pixel:px,min:{x:p.x-w*px/(2*dpr),y:p.y-h*px/(2*dpr)}},dpr);
        }
        else matter.paint(g,key,q,px,dpr);
        g.restore();
      });
    }
    c.save();c.resetTransform();c.globalAlpha=alpha;
    const sx=glandPitch[k]??({cortex:20,nerve:9,duct:46,smooth:66,cells:19,bone:.056,fibres:1.6})[k];
    const sy=k==='cortex'?20:k==='smooth'?7:k==='bone'?.085:k==='fibres'?sx:sx*.875;
    if(sx && z*sy<(k==='cortex'?80:60) && px>=1e-9) {
      const width=sx*8,height=sy*8;
      if(!tiles.has(k)) tiles.set(k,sampledDrawing(1024,(g,n)=>
        draw(g,width/2,height/2,n,g.canvas.height,n/width,false),1024,height/width));
      const tile=tiles.get(k)(width*z),pattern=c.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix([width*z/tile.width,0,0,height*z/tile.height,
        w/2-x%width*z,h/2-y%height*z]));
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    } else draw(c,x,y,w,h,z,px<1e-9);
    if(px>1e-9/16) tissueGrain(c,x,y,z,w,h,alpha*refinement(px,1e-9/16,1e-9));
    if(k==='gas') {
      c.resetTransform();
      drawGas(c,{pixel:px,min:{x:q.x-w*px/(2*dpr),y:q.y-h*px/(2*dpr)}},dpr);
    }
    c.restore();
  }
  return {paint,inspect};
}

// Each search topic has one home. A repeated topic points to that branch
// instead of expanding a second copy of the same model. Branches describe
// related close-ups, including jumps between representative specimens.
const atlasBranches=[
  {
    title:'Universe, Solar System & Earth',colour:'#245d82',
    roots:'universe solar',
    limits:'The map invents local detail. Streets lead to concrete. Houses share a floor plan and their roofs fade on approach. Ice shows one layer of the crystal.',
    children:{
      universe:'web',web:'localGroup virgo',localGroup:'milkyWay andromeda',
      milkyWay:'nearby pleiades orion',nearby:'@solar proxima barnard',
      solar:'sun inner jovian saturn uranus neptune kuiper heliosphere oort',jovian:'jupiter io europa ganymede callisto',inner:'mercury venus earthMoon mars',
      saturn:'rings',rings:'ringIce',ringIce:'iceCrystal',iceCrystal:'iceStep @water',
      earthMoon:'earth moon',earth:'europe woodland wild farm city road desert outcrop shore sea snow',europe:'france',
      woodland:'canopy needleleaf evergreen',evergreen:'@saplings @litter',needleleaf:'@cone @needle @saplings',wild:'meadow',meadow:'@grass ladybird @blade @soil',canopy:'saplings @litter',saplings:'@tree',
      farm:'cropRows',road:'@concrete',cropRows:'@blade',
      city:'street paving garden house',house:'roof room',room:'table @wood @fabric',table:'pot @wood',pot:'@blade @soil',street:'@concrete',paving:'@concrete',garden:'@person @blanket grass @saplings',
      grass:'grassCell',grassCell:'@primaryWall @chloroplast @nucleus @mitochondrion @cytoplasm',
      desert:'dune',dune:'ripple',ripple:'duneGrain',duneGrain:'@quartz',
      outcrop:'@quartz @hematite @rockCrack',
      shore:'waterline pool',waterline:'contact',contact:'@water @quartz',pool:'@water',
      sea:'bubble @water @quartz',bubble:'airWater',airWater:'@water @outside',snow:'@iceCrystal'
    }
  },
  {
    title:'Human body & textiles',colour:'#963d4b',
    roots:'person blanket',
    limits:'The front view combines several depths. Circular sections show examples at different depths. The atomic views use representative structures.',
    children:{
      blanket:'fabric',fabric:'cotton @outside',denim:'@cotton',cotton:'@cellulose',
      person:'anatomy hand handBack hair skin denim @fabric',
      anatomy:'brain eye ear incisor thyroid spleen gallbladder peripheralNerve dermis pancreas spinalCord clavicle humerus radiusBone ulna biceps hip chest oesophagus diaphragm armArtery armVein liver stomach kidney smallIntestine colon bladder quadriceps shinMuscle femur knee tibia fibula footBones',
      apatite:'atomCa',atomCa:'@atom',thyroxine:'atomI',atomI:'@atom',
      kidney:'renalCortex renalPyramid renalPelvis',renalCortex:'glomerulus renalTubule',
      glomerulus:'bowmanCapsule @redCell',bowmanCapsule:'@renalTubule @water',renalTubule:'@water',renalPelvis:'ureter',ureter:'@bladder',
      femur:'compactBone marrow',compactBone:'osteon',osteon:'centralCanal',centralCanal:'@redCell',
      chest:'heart lung trachea',
      heart:'rightAtrium rightVentricle leftAtrium leftVentricle myocardium coronary',
      myocardium:'cardiomyocyte arteriole cardiacCapillary venule',
      arteriole:'@cardiacCapillary @redCell',cardiacCapillary:'@venule @redCell @plasma',venule:'@redCell',
      cardiomyocyte:'myofibril',myofibril:'sarcomere',
      sarcomere:'myosin thinFilament',thinFilament:'@atom',
      rightAtrium:'venaCava tricuspid',rightVentricle:'pulmonaryValve pulmonaryArtery',
      leftAtrium:'pulmonaryVein mitral',leftVentricle:'aorticValve aorta',
      pulmonaryArtery:'@capillary',pulmonaryVein:'@capillary',aorta:'@coronary',
      coronary:'redCell plasma',plasma:'@water',lung:'alveolus',trachea:'mainBronchus @gasO',mainBronchus:'@lung @gasO',
      alveolus:'capillary @gasO @gasCO2',capillary:'@redCell @plasma',
      redCell:'haemoglobin',haemoglobin:'haem',haem:'@atom @gasO',
      handBack:'fingernail @skin',hand:'fingerprint @skin',
      fingerprint:'sweatPore @corneocyte',sweatPore:'@water',skin:'corneocyte',corneocyte:'filament',
      fingernail:'nailCell',nailCell:'@filament',hair:'cortex',cortex:'@filament',filament:'keratin',keratin:'@atom'
    }
  },
  {
    title:'Trees & forest floor',colour:'#4e692b',
    roots:'tree forest',
    limits:'The forest reuses a few temperate plants. Cone scales have no seeds, and the trees have no roots.',
    children:{
      tree:'shoot litter',shoot:'@blade',litter:'@forest',forest:'cone needle acorn twig moss @lichen @soil @pebble @blade',
      cone:'coneScale',coneScale:'woodFibre sclereid',woodFibre:'@woodWall @pit',sclereid:'lumenWood @woodWall',lumenWood:'@outside',
      needle:'needleCell sunken wax',needleCell:'@wax',sunken:'@wax @stoma',acorn:'cup shell cotyledon',cotyledon:'reserveCell',
      reserveCell:'starch',starch:'amylopectin',amylopectin:'starchUnit',starchUnit:'@glucose @atom',
      twig:'wood cork',wood:'tracheid',tracheid:'pit woodWall @outside',pit:'@cellulose',woodWall:'lignin @cellulose',
      cork:'corkCell',corkCell:'suberin @outside',moss:'mossLeaf @outside',mossLeaf:'costa mossCell',
      mossCell:'@primaryWall @chloroplast @cytoplasm @vacuole'
    }
  },
  {
    title:'Soil, organisms & rock',colour:'#915322',
    roots:'lichen soil pebble concrete',
    limits:'Soil shows a few organisms. The rock sample uses quartz and hematite. Concrete omits the chemistry of the cement paste.',
    children:{
      lichen:'lobe',lobe:'alga hypha',alga:'@chloroplast',hypha:'fungalWall @nucleus @mitochondrion @vacuole',fungalWall:'chitin',chitin:'chitinSugar',chitinSugar:'@atom',
      soil:'aggregate poreSpace sand film',poreSpace:'@outside @water',sand:'@quartz',film:'bacterium @water',
      bacterium:'bacterialWall bacterialRNA nucleoid',bacterialRNA:'@rRNA',nucleoid:'@dna',
      pebble:'rockCrack quartz hematite',rockCrack:'@outside',concrete:'@quartz',
      quartz:'inclusion etchPit steps silica',inclusion:'@water',silica:'atomSi',atomSi:'@atom',
      hematite:'ironOxide',ironOxide:'atomFe',atomFe:'@atom'
    }
  },
  {
    title:'Leaf & plant cell',colour:'#116856',
    roots:'blade primaryWall cytoplasm vacuole',
    limits:'Two circular sections expose the spongy mesophyll and a cut across the midrib. Elsewhere we follow the lower epidermis.',
    children:{
      blade:'midrib vein petiole surface mesophyll @outside @grassCell',midrib:'vascularBundle @elongated',
      vascularBundle:'xylem phloem',xylem:'@water @woodWall',phloem:'companionCell sucrose @water',
      companionCell:'@nucleus @cytoplasm',sucrose:'@atom',mesophyll:'leafAir @chloroplast @vacuole @primaryWall @nucleus',leafAir:'@outside',petiole:'@elongated',
      surface:'cuticle lower',lower:'elongated pavement stoma adjoining',elongated:'@primaryWall',
      stoma:'pore guard',pore:'poreWall @outside',guard:'guardWall @membrane @cytoplasm @nucleus @vacuole @chloroplast',
      guardWall:'@primaryWall',poreWall:'@guardWall',
      pavement:'@primaryWall membrane @cytoplasm @vacuole @nucleus',adjoining:'middle @primaryWall',
      primaryWall:'cellulose pectin',cellulose:'glucan',glucan:'celluloseC celluloseO',pectin:'@atom',celluloseC:'@atom',celluloseO:'@atom',middle:'@pectin',
      cytoplasm:'cytosol actin er golgi vesicle ribosome @mitochondrion',cytosol:'@water',actin:'@atom',
      ribosome:'largeSubunit smallSubunit @rRNA',
      vacuole:'tonoplast glucose potassium chloride @water',glucose:'@atom',potassium:'@atom',chloride:'@atom'
    }
  },
  {
    title:'Inside organelles',colour:'#745085',
    roots:'nucleus mitochondrion chloroplast',
    limits:'The internal layouts are schematic. Selected molecules use measured coordinates. The model omits motion and reactions.',
    children:{
      nucleus:'nuclearEnvelope nucleoplasm nucleolus chromatin',nuclearEnvelope:'nuclearPore',nucleoplasm:'@water',
      nucleolus:'precursor rRNA',precursor:'@rRNA',rRNA:'@atom',chromatin:'linker nucleosome',linker:'@dna',
      nucleosome:'histone dna',histone:'atomS @atomC @atomN @atomO',dna:'pair atomP atomC atomN atomO',
      atomC:'@atom',atomN:'@atom',atomO:'@atom',atomP:'@atom',atomS:'@atom',
      mitochondrion:'mitoEnvelope crista matrix',crista:'synthase',synthase:'@atp @atom',matrix:'atp @water',atp:'@atom',
      chloroplast:'plastidEnvelope stroma bridge granum',stroma:'rubisco @atp @water',rubisco:'@atom',
      granum:'stromalGap lumen thylakoid',stromalGap:'@stroma',lumen:'@water',thylakoid:'antenna',
      antenna:'chlorophylla chlorophyllb',chlorophylla:'pigmentMg pigmentC pigmentN pigmentO',
      chlorophyllb:'@pigmentMg @pigmentC @pigmentN @pigmentO',
      pigmentMg:'@atom',pigmentC:'@atom',pigmentN:'@atom',pigmentO:'@atom'
    }
  },
  {
    title:'Air, water & atoms',colour:'#176980',
    roots:'outside water atom',
    limits:'The rings show electron counts. They omit the electronic density and chemical bonding. The view ends at protons and neutrons.',
    children:{
      outside:'gasN gasO gasAr gasCO2 gasH2O betweenGas',
      gasN:'@atom',gasO:'@atom',gasAr:'@atom',gasCO2:'@atom',gasH2O:'@water',water:'waterH waterO',
      waterH:'@atom',waterO:'@atom',atom:'electron atomicNucleus',atomicNucleus:'proton neutron'
    }
  }
];

// Place each specimen once. Other routes to the same material are links.
{
  const tree=atlasBranches.find(b=>b.roots==='person blanket').children;
  function child(parent,key) {
    const list=tree[parent]?.split(' ')??[];
    if(!list.includes(key)) tree[parent]=[...list,key].join(' ');
  }
  for(const s of anatomySections.topics.values()) child(s.parent,s.key);
  for(const {root,levels,material} of anatomySections.routes) {
    for(let i=0;i<levels.length;i++) {
      const current=levels[i].key,last=i?levels[i-1].key:root;
      if(anatomySections.topics.get(current).parent!==last) child(last,'@'+current);
    }
    child(levels.at(-1).key,material==='dna'?'@nucleosome':material==='striated'?'@myofibril':material==='blood'?'@redCell':material==='water'?'@water':'@atom');
  }
}
// @ marks a cross-reference. The target lives elsewhere in the diagram.
function buildAtlasMap(panel) {
  const entries=new Map(atlasIndex.map(item=>[item.topic,item]));
  const links=new Map();
  const root=panel.querySelector('.branches');
  function make(parent,tag,content) {
    const obj=document.createElement(tag);
    if(content) obj.textContent=content;
    parent.append(obj);
    return obj;
  }
  function expand(row,show) {
    row.toggle.setAttribute('aria-expanded',String(show));
    row.list.hidden=!show;
  }
  function jump(key) {
    const node=links.get(key);
    for(let n=node.parent;n;n=n.parent) expand(n,true);
    if(node.toggle) expand(node,true);
    node.link.focus({preventScroll:true});
    node.link.scrollIntoView({block:'center'});
  }
  function branch(target,keys,children,parent) {
    const list=make(target,'ul');
    for(const token of keys.split(' ')) {
      const shared=token.startsWith('@'),key=shared?token.slice(1):token;
      const entry=entries.get(key);
      const li=make(list,'li'),line=make(li,'div');
      if(shared) {
        const ref=make(line,'button','↗ '+entry.name);
        ref.className='shared';
        ref.title='Go to this branch';
        ref.onclick=()=>jump(key);
        ref.dataset.target=key;
        continue;
      }
      const node={parent};
      links.set(key,node);
      if(children[key]) {
        const toggle=node.toggle=make(line,'button');
        toggle.className='fork';
        toggle.setAttribute('aria-label','Branches of '+entry.name);
        toggle.onclick=()=>expand(node,node.list.hidden);
      }
      const link=node.link=make(line,'a',entry.name);
      link.dataset.topic=key;
      link.href='#'+atlasLocation.topicPath(key);
      if(node.toggle) {
        node.list=branch(li,children[key],children,node);
        expand(node,!parent && (key==='solar' || key==='forest' || key==='atom'));
      }
    }
    return list;
  }
  const picker=panel.querySelector('select');
  for(const group of atlasBranches) {
    const section=make(root,'section');
    section.style.setProperty('--tone',group.colour);
    const heading=make(section,'h3',group.title);
    picker.add(new Option(group.title,group.roots.split(' ')[0]));
    const count=links.size;
    branch(section,group.roots,group.children,null);
    make(heading,'small',links.size-count);
    make(section,'p',group.limits);
  }
  picker.onchange=()=>{
    if(!picker.value) return;
    jump(picker.value);
    picker.selectedIndex=0;
  };
  panel.querySelector('.total').textContent=links.size+' topics';
  const all=panel.querySelector('.expand');
  all.onclick=()=>{
    const show=!!root.querySelector('[aria-expanded=false]');
    panel.closest('dialog').scrollTop=0;
    for(const row of links.values()) if(row.toggle) expand(row,show);
  };
  panel.addEventListener('click',sync);
  picker.addEventListener('change',sync);
  function sync() {
    all.textContent=root.querySelector('[aria-expanded=false]')?'Expand all':'Collapse all';
  }
}

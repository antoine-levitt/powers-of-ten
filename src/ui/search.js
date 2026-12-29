// Every result provides a target and metres per CSS pixel. The group
// helper takes offsets and pixel sizes in nm relative to a named view.
const atlasIndex=(()=>{
  const entries=[];
  function group(origin,rows) {
    for(const [topic,name,pixel,x,y,terms=''] of rows) {
      entries.push({topic,name,terms,view(scene){
        const p=origin ? scene.views[origin]().target : {x:scene.width/2,y:scene.height/2};
        return {target:{x:p.x+x*1e-9,y:p.y+y*1e-9},pixel:pixel*1e-9};
      }});
    }
  }
  // Enclosing scenes frame an area without selecting a point.
  for(const [topic,name,span,pixel] of [
    ['forest','Forest floor'],['surface','Leaf surface',.0016],
    ['stoma','Stoma',45e-6]
  ]) entries.push({topic,name,terms:'',enclosing:true,overview:topic==='forest',
    view(scene,camera) {
      const target=scene.centre ?? {x:scene.width/2,y:scene.height/2};
      const {w,h}=camera;
      return {target,pixel:pixel ?? (span ? span/Math.min(w,h) : scene.woodland(w,h))};
    }});
  for(const [topic,name,terms] of [...cosmos.topics,...solarTopics]) entries.push({
      topic,name,terms,enclosing:topic!=='iceStep',planet:true,
      view:(scene,camera)=>scene.space.view(topic,camera)
    });
  for(const [topic,name,span] of earthViews) entries.push({
    topic,name,terms:topic==='earth'?'world globe planet':'',enclosing:true,planet:true,
    view(scene,camera) {
      const {w,h}=camera;
      return {target:scene.globe.start,pixel:span ? span/Math.min(w,h) : scene.overview(w,h)};
    }
  });
  for(const [topic,name,span,terms] of treeViews) entries.push({
    topic,name,terms,enclosing:true,planet:true,
    view(scene,{w,h}) {
      return {target:scene.globe.models.tree.target(topic),pixel:span/Math.min(w,h)};
    }
  });
  for(const [topic,name,lon,lat,pixel,terms,east=0] of landscapeViews) entries.push({
    topic,name,terms,enclosing:true,planet:true,
    view(scene,camera) {
      const target=scene.globe.position(lon,lat);
      target.x+=east;
      const span=cityViews.some(row=>row[0]===topic) && pixel*432;
      return {target,pixel:span && camera ? span/Math.min(camera.w,camera.h) : pixel};
    }
  });
  for(const [topic,name,point,span,terms] of [
    ['meadow','Grass and low plants',{x:0,y:0},1.42,'meadow wild grassland rosette'],
    ['ladybird','Ladybird',beetlePoint,.017,'ladybug beetle animal insect']
  ]) entries.push({topic,name,terms,enclosing:true,planet:true,
    view(scene,{w,h}) {
      return {target:{...point,site:scene.globe.models.meadow.site()},pixel:span/Math.min(w,h)};
    }
  });
  for(const [topic,name,point,span,terms] of humanViews) entries.push({
    topic,name,terms,enclosing:topic!=='grassCell',planet:true,
    view(scene,camera) {
      const site=scene.globe.models.block.frame(span);
      if(topic==='anatomy') {
        const pixel=Math.max(span/camera.w,2.18/camera.h);
        // Keep the entire household in frame when the screen allows.
        const extra=picnicWidth(site)*.001;
        const x=point.x+(camera.w*pixel>=extra+1.3 ? extra/2 : 0);
        return {target:{...point,x,site},pixel};
      }
      if(topic==='person') {
        const extra=picnicWidth(site)*.001;
        return {target:{...point,x:point.x+extra/2,site},pixel:Math.max((1.58+extra)/camera.w,2.95/camera.h)};
      }
      const pixel=span/Math.min(camera.w,camera.h);
      return {target:{...point,site},pixel};
    }
  });
  for(const [topic,name,span,x,y,terms] of [
    ['roof','Roof',24,-.8,0,'building tile'],
    ['house','House',24,0,0,'home city block building roof cutaway'],
    ['room','Living room',12,-.75,.65,'house interior cutaway doorway'],
    ['table','Wooden table',3,-.38,0,'furniture dining room wood'],
    ['pot','Potted plant',.46,0,0,'houseplant flowerpot potting soil']
  ]) entries.push({topic,name,terms,enclosing:topic!=='roof',planet:true,
    view(scene,camera) {
      const site=scene.globe.models.block.frame(span);
      return {target:{x,y,site},pixel:span/Math.min(camera.w,camera.h)};
    }
  });
  const terms={cone:'conifer pinecone',needle:'pine needles',pebble:'rock stone',twig:'wood branch',
    acorn:'oak seed',lichen:'fungus',soil:'earth humus dirt',moss:'bryophyte'};
  for(const [topic,name] of woodlandObjects) {
    if(topic==='cone') {
      entries.push({topic,name,terms:terms[topic],enclosing:true,planet:true,view(scene,{w,h}){
        return {target:scene.globe.models.tree.target(topic),pixel:.104/Math.min(w,h)};
      }});
      continue;
    }
    entries.push({topic,name,terms:terms[topic],overview:true,view(scene){
      return {target:scene.floor.anchors.get(topic),pixel:topic==='lichen'?53e-6:115e-6};
    }});
  }
  // Woodland offsets are in µm from each object's anchor. Choose an
  // instance away from boundaries so rounding cannot change the result.
  const woodlandSpots=[
    ['moss','mossLeaf',10,401.3156,-291.6724],
    ['moss','costa',9,316.9404,1307.0484,'costa'],
    // The cell sap here borders a chloroplast, keeping its edge visible.
    ['moss','mossCell',0.23,-17.2084,-15.5251],
    ['acorn','shell',11,-633.4368,788.2272],
    ['acorn','cup',13,2101.0052,-1526.9908,'cupule'],
    ['acorn','cotyledon',2.4,96.78788,-70.34452,'cotyledon oak'],
    ['acorn','reserveCell',0.36,-144.2276,186.5204],
    ['acorn','starch',0.092,-13.93444,38.82824,'acorn starch'],
    ['acorn','amylopectin',0.00032,-13.462304,38.485096],
    ['acorn','starchUnit',1.2e-05,-13.45286128,38.47823312,'alpha glucose'],
    ['cone','coneScale',13,519.3496,-377.4584],
    ['cone','woodFibre',2,339.93792,-247.06368],
    ['cone','sclereid',0.45,136.91944,-99.51176,'sclereid'],
    ['cone','lumenWood',0.084,160.81896,-108.18184],
    ['twig','wood',12,1601.4636,2442.4356],
    ['twig','cork',12,731.8108,-531.8732],
    ['twig','corkCell',0.64,823.42056,-538.34824],
    ['twig','suberin',0.00027,795.54916,-578.19764],
    ['twig','tracheid',0.63,1885.79768,2323.21128],
    ['twig','pit',0.12,1739.59668,2687.24028],
    ['twig','woodWall',0.034,1517.00536,2547.53256],
    ['twig','lignin',0.00018,1516.477496,2548.189416],
    ['needle','needleCell',3,-104.2572,239.6988],
    ['needle','sunken',2.4,435.38656,-182.56224,'stomata needle'],
    ['needle','wax',0.047,450.73098,-193.71442],
    ['lichen','lobe',9,103.86992,-75.49168,'lichen thallus'],
    ['lichen','alga',0.109,33.04952,-24.02008,'algae photobiont'],
    ['lichen','hypha',0.062,137.7236,78.8956,'hyphae mycelium fungi'],
    ['lichen','fungalWall',0.018,-56.24684,-52.91364],
    ['lichen','chitin',0.00027,-56.010772,-53.085212],
    ['lichen','chitinSugar',1.2e-05,-56.0048703,-53.0895013,'chitin NAG'],
    ['pebble','quartz',2,167.60828,-121.81612],
    ['pebble','hematite',1.8,-92.97552,-588.92592],
    ['pebble','rockCrack',0.016,140.784392,-136.153768],
    ['pebble','inclusion',0.15,98.55292,-105.89868],
    ['pebble','steps',0.009,181.300224,-131.767296,'terrace'],
    ['pebble','etchPit',0.004,149.879088,-104.103152],
    ['pebble','silica',9e-06,182.716632,-132.796728,'silica SiO2'],
    ['pebble','ironOxide',9e-06,-88.962364,-591.842644,'Fe2O3 hematite'],
    ['pebble','atomSi',2e-06,182.71504841,-132.79475743,'silicon Si'],
    ['pebble','atomFe',2e-06,-88.96512719,-591.84414503,'iron Fe'],
    ['soil','aggregate',11,1040.54556,-1199.97324],
    ['soil','sand',9,1177.63644,488.29524],
    ['soil','poreSpace',10,-825.08932,824.33428],
    ['soil','film',0.5,-740.91856,777.39024],
    ['soil','bacterium',0.013,-730.68574,777.19446,'bacteria'],
    ['soil','bacterialWall',0.01,-713.06706,759.39674],
    ['soil','bacterialRNA',0.00136,-730.706656,776.728224],
    ['soil','nucleoid',0.00136,-730.73343544,777.32567576,'bacterial DNA'],
  ];
  for(const [root,topic,pixel,x,y,terms=''] of woodlandSpots) {
    entries.push({topic,name:forestNames[topic],terms,overview:true,view(scene){
      const p=scene.floor.anchors.get(root);
      return {target:{x:p.x+x*1e-6,y:p.y+y*1e-6},pixel:pixel*1e-6};
    }});
  }
  entries.push({topic:'vein',name:'Vein',terms:'veins',
    view:scene=>({target:scene.blade.veinPoints[16],pixel:18e-6})});
  for(const [topic,name,cut,x,y,span,terms] of [
    ['vascularBundle','Vascular bundle',0,0,0,345,'leaf cross section midrib veins'],
    ['xylem','Xylem vessel',0,0,0,94,'vein water lignin'],
    ['phloem','Phloem sieve tube',0,0,52,54,'sugar transport leaf sap'],
    ['companionCell','Companion cell',0,14.8,48,17,'phloem sieve tube'],
    ['sucrose','Sucrose',0,0,52,.003,'sugar phloem glucose fructose'],
    ['mesophyll','Spongy mesophyll',1,0,0,320,'photosynthesis chloroplasts leaf'],
    ['leafAir','Air space in a leaf',1,0,0,26,'intercellular mesophyll carbon dioxide']
  ]) entries.push({topic,name,terms,enclosing:topic==='vascularBundle'||topic==='mesophyll'||topic==='sucrose',
    view(scene,camera) {
      const centre=scene.sections.cuts[cut];
      const target=topic==='mesophyll'?scene.sections.pigment():topic==='leafAir'?scene.sections.carbon():
        {x:centre.x+x*1e-6,y:centre.y+y*1e-6};
      if(topic==='companionCell') {
        const d=scene.sections.inspect(target,5).offsetAtom;
        if(d) {target.x+=d.x;target.y+=d.y;}
      }
      return {target,pixel:span*1e-6/Math.min(camera.w,camera.h)};
    }
  });
  group('stoma',[
    ['glucose','Glucose',.008,-8315.7524,-9294.1004,'sugar'],
    ['potassium','Potassium ion · K⁺',.007,-8306.2705,-9307.0555],
    ['chloride','Chloride ion · Cl⁻',.007,-8319.3444,-9303.5324],
    ['blade','Leaf blade',70000,4721000,-3431000,'leaf'],
    ['midrib','Midrib',18000,-6596000,11530000],
    ['petiole','Petiole',18000,-4480000,28880000,'stalk'],
    ['outside','Air around the leaf',18000,16920000,-19510000],
    ['cuticle','Cuticle',625,-8311,-9304,'wax cutin'],
    ['elongated','Elongated epidermal cell',85,-4486000,28880000,'stalk petiole midrib'],
    ['lower','Lower epidermis',500,0,0,'skin epidermal cells'],
    ['pore','Stomatal pore',65,0,0,'stoma stomata'],
    ['guard','Guard cell',65,7758,1465,'guard cells'],
    ['pavement','Pavement cell',65,-8311,-9304,'pavement cells epidermal'],
    ['cytoplasm','Cytoplasm',65,-11970,-6504],
    ['guardWall','Guard cell wall',65,-9418,1017,'guard cell wall'],
    ['poreWall','Pore wall',65,3069,-2230],
    ['adjoining','Adjoining cell walls',65,10840,-5048,'cell wall'],
    ['vacuole','Vacuole',5,-8311,-9304],
    ['gasCO2','Carbon dioxide · CO₂',.005,69.841,3.656,'gas air'],
    ['gasH2O','Water vapour · H₂O',.005,81.259,94.090,'gas air vapor'],
    ['gasN','Nitrogen · N₂',.007,-4.911,3.888,'nitrogen gas air'],
    ['gasAr','Argon · Ar',.007,17.995,41.894,'air'],
    ['gasO','Oxygen · O₂',.007,10.63,7.272,'oxygen gas air'],
    ['betweenGas','Air between molecules',.007,0,0]
  ]);
  group('wall',[
    ['cellulose','Cellulose microfibril',.31,-82.74,0,'cellulose fibre fiber'],
    ['glucan','Cellulose chain',.023,-82.74,0,'glucose glucan'],
    ['celluloseC','Carbon in cellulose',.0023,-82.74,0],
    ['celluloseO','Oxygen in cellulose',.0023,-88.07,0],
    ['pectin','Pectin',.046,-5.9,0,'galacturonic acid'],
    ['primaryWall','Primary cell wall',2.4,-245.9,-257.4],
    ['membrane','Plasma membrane',1.6,287.2,119.1,'cell membrane'],
    ['tonoplast','Vacuole membrane',.56,545.27,-1410.5,'tonoplast'],
    ['middle','Middle lamella',1.6,0,0]
  ]);
  group('cytoplasm',[
    ['er','Endoplasmic reticulum',1.65,279.74,-203.31,'ER rough smooth'],
    ['golgi','Golgi apparatus',1.85,-137.27,315.6,'golgi body stack'],
    ['vesicle','Transport vesicle',1.4,-82.854,133.56],
    ['cytosol','Cytosol',1.6,-60.7,75.54],
    ['actin','Actin filament',1.6,7.565,-67.12,'filament cytoskeleton'],
    ['ribosome','Ribosome',1.6,0,0,'ribosomes'],
    ['largeSubunit','Large subunit · 60S',.45,-5.508,-6.883,'ribosomal subunit'],
    ['smallSubunit','Small subunit · 40S',.45,1.495,5.47,'ribosomal subunit']
  ]);
  group('mitochondrion',[
    ['synthase','ATP synthase',.29,106.63,-44.709,'enzyme'],
    ['atp','ATP',.012,-43.347,194.4695,'adenosine triphosphate'],
    ['matrix','Mitochondrial matrix',.45,-33.44,188.2],
    ['crista','Crista',.45,-5.587,-35.73,'cristae'],
    ['mitoEnvelope','Mitochondrial envelope',.45,7.894,-550],
    ['mitochondrion','Mitochondrion',3.7,0,0,'mitochondria respiration']
  ]);
  for(const [topic,name,pixel] of [['precursor','Ribosome precursor',.37],['rRNA','Ribosomal RNA',.27]])
    entries.push({topic,name,terms:topic,view(scene){
      const p=scene.views.nucleus().target;
      const centre={x:p.x+716.1e-9,y:p.y+135.2e-9};
      return {target:scene.fluids.nucleolus.target(topic,centre),pixel:pixel*1e-9};
    }});
  group('nuclearPore',[['nuclearPore','Nuclear pore',.58,0,0,'pore complex']]);
  group('nuclearEnvelope',[['nuclearEnvelope','Nuclear envelope',.58,0,0]]);
  group('nucleus',[
    ['atomC','Carbon in a nucleosome',.0025,1.1095,-.80639],
    ['atomN','Nitrogen in a nucleosome',.0025,3.3286,-2.4192],
    ['atomO','Oxygen in a nucleosome',.0025,2.017745,-.189603],
    ['atomP','Phosphorus · P',.0025,2.809945,-2.220281,'phosphate'],
    ['atomS','Sulfur · S',.0025,1.022,-1.3662,'sulphur'],
    ['chromatin','Chromatin',2.2,0.5,0.2,'chromosomes'],
    ['nucleoplasm','Nucleoplasm',.45,1688,-707.9],
    ['nucleus','Nucleus',12,-633.4,788.2,'nuclei'],
    ['nucleolus','Nucleolus',1.8,716.1,135.2],
    ['nucleosome','Nucleosome',.29,0.5,0.2,'histone core'],
    ['histone','Histone',.036,0.7384,-1.324,'histones'],
    ['dna','DNA backbone',.012,-3.511,1.764,'double helix'],
    ['linker','Linker DNA',.29,-4.131,-5.162,'double helix'],
    ['pair','Base pair',.012,2.835,2.953,'base pairs']
  ]);
  group('chloroplast',[
    ['rubisco','Rubisco',.28,-213.752,-547.1,'enzyme'],
    ['chloroplast','Chloroplast',12,0,0,'chloroplasts photosynthesis'],
    ['plastidEnvelope','Chloroplast envelope',3.7,1235,-1350],
    ['granum','Granum',3.7,0,0,'grana thylakoids'],
    ['stroma','Stroma',3.7,-169.1,-497.6],
    ['bridge','Stroma lamella',3.7,-450,28,'thylakoid']
  ]);
  group('granum',[
    ['thylakoid','Thylakoid membrane',.29,-31.67,39.41],
    ['lumen','Thylakoid lumen',.29,0,0],
    ['stromalGap','Stromal gap',.29,53.31,-22.35]
  ]);
  group('magnesium',[
    ['antenna','Light-harvesting protein',.012,1.456,2.22,'lhcii photosynthesis antenna'],
    ['chlorophylla','Chlorophyll a',.012,-0.1672,0.9411,'pigment 612'],
    ['chlorophyllb','Chlorophyll b',.012,1.704,0.7905,'pigment 607'],
    ['pigmentMg','Magnesium · Mg',.0025,0,0],
    ['pigmentN','Nitrogen in chlorophyll',.0025,0.02084,1.131],
    ['pigmentC','Carbon in chlorophyll',.0025,-0.6293,1.014],
    ['pigmentO','Oxygen in chlorophyll',.0025,-0.137,0.1314]
  ]);
  group('water',[
    ['water','Water · H₂O',.007,0,0],
    ['waterH','Hydrogen in water',.0025,0.2198,-0.608],
    ['waterO','Oxygen in water',.0025,-0.5704,0.05384]
  ]);
  for(const [topic,name,terms,span] of atomViews) entries.push({
    topic,name,terms,enclosing:['atom','atomicNucleus'].includes(topic),
    view:(scene,camera)=>scene.atomic.view(topic,span,camera)
  });
  for(const [topic,name,parent] of [['atomCa','Calcium ion in apatite','apatite'],['atomI','Iodine in thyroxine','thyroxine']]) {
    const specimen=entries.find(e=>e.topic===parent);
    entries.push({topic,name,terms:parent,planet:true,view(scene,camera) {
      const {target}=specimen.view(scene,camera);
      return {target:{...target,site:scene.globe.models.block.frame(1e-9)},pixel:2.5e-12};
    }});
  }
  // Some bookmarks were sampled on the flank of a sphere. Place
  // atomic bookmarks at its measured centre, including in rotated hosts.
  for(const item of entries) {
    if(!/^(?:atom[A-Z]|water[HO]|cellulose[CO]|pigment|gas[A-Z]|potassium|chloride)/.test(item.topic)) continue;
    const locate=item.view;
    item.view=(scene,camera,detail)=>{
      const result=locate(scene,camera),p=result.target;
      const hit=scene.inspect(p,scene.stage(1e-12,p));
      if(hit.topic!==item.topic || !hit.offsetAtom) return result;
      const {x,y}=hit.offsetAtom;
      const pixel=detail==='shells'?shellSpan/Math.min(camera.w,camera.h):result.pixel;
      return {...result,pixel,target:{...p,x:p.x+x,y:p.y+y}};
    };
  }
  return entries.sort((a,b)=>a.name.localeCompare(b.name,'en'));
})();

// Keep navigation separate from inspection. A blank query has no preferred
// destinations. Normalise subscripts so a keyboard can enter H2O or O2.
function setupSearch(open,go,parseLink) {
  const box=$('#query'), list=$('#matches'), feedback=$('#search-status');
  const normal=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,' ').trim();
  const index=atlasIndex.map(item=>({...item,key:normal(item.name),aliases:normal(item.terms??'').split(' '),
    text:normal([item.name,item.terms].join(' '))}));
  function update() {
    const text=box.value.trim();
    const location=parseLink(text);
    if(location || /^(?:https?:|#?view\/)/i.test(text)) {
      list.replaceChildren();
      feedback.textContent=location ? '' : 'This location link is invalid or from a different version.';
      if(location) {
        const button=document.createElement('button');
        button.textContent='Open saved view';
        button.className='location';
        button.onclick=()=>go(location.key);
        list.append(button);
      }
      return;
    }
    const query=normal(text);
    const words=query.split(' ');
    const plural={leaves:'leaf',nuclei:'nucleus',fungi:'fungus',stomata:'stoma',cities:'city'};
    const rank=item=>item.key===query ? 0 : item.key.split(' ')[0]===query ? 1 : item.key.split(' ').includes(query) ? 2 :
      item.aliases.includes(query)?3:item.key.startsWith(query)?4:item.key.includes(query)?5:6;
    const matches=query ? index.filter(item=>words.every(w=>item.text.includes(w) ||
      plural[w] && item.text.includes(plural[w]) ||
      w.length>3 && w.endsWith('s') && item.text.includes(w.slice(0,-1))))
      .sort((a,b)=>rank(a)-rank(b)) : [];
    feedback.textContent=!query?'':matches.length?'':'No matching structures in the atlas.';
    list.replaceChildren(...matches.map(item=>{
      const button=document.createElement('button');
      button.textContent=item.name;
      if(item.enclosing) button.className='scene';
      button.onclick=()=>go(atlasLocation.topicPath(item.topic));
      return button;
    }));
    list.scrollTop=0;
  }
  box.oninput=update;
  box.onkeydown=e=>{
    if(e.isComposing) return;
    if(e.key==='ArrowDown' || e.key==='ArrowUp' || e.key==='Enter') {
      e.preventDefault();
      if(e.key==='Enter') list.firstElementChild?.click();
      else (e.key==='ArrowUp'?list.lastElementChild:list.firstElementChild)?.focus();
    }
  };
  list.onkeydown=e=>{
    if(e.key==='ArrowDown') (e.target.nextElementSibling || box).focus();
    else if(e.key==='ArrowUp') (e.target.previousElementSibling || box).focus();
    else return;
    e.preventDefault();
  };
  $('#search').onclick=()=>{
    box.value='';
    update();
    open();
    box.focus();
  };
}

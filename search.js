// A search result is a reproducible point in a specimen. Offsets and
// pixel sizes are in nm. Use a nearby named view as the origin so edits
// to the layout can move a whole group of examples together.
const atlasIndex=(()=>{
  const entries=[];
  function group(id,origin,rows) {
    for(const [topic,name,pixel,x,y,terms=''] of rows) {
      entries.push({id,topic,name,terms,view(scene){
        const p=origin ? scene.views[origin]().target : {x:scene.width/2,y:scene.height/2};
        return {target:{x:p.x+x*1e-9,y:p.y+y*1e-9},pixel:pixel*1e-9};
      }});
    }
  }
  group('leaf','stoma',[
    ['blade','Leaf blade',70000,4721000,-3431000,'leaf'],
    ['midrib','Midrib',18000,-6596000,11530000],
    ['vein','Vein',18000,-109400,19280000,'veins'],
    ['petiole','Petiole',18000,-4480000,28880000,'stalk'],
    ['outside','Air around the leaf',18000,16920000,-19510000],
    ['lower','Lower epidermis',500,0,0,'skin epidermal cells'],
    ['pore','Stomatal pore',65,0,0,'stoma stomata'],
    ['guard','Guard cell',65,7758,1465,'guard cells'],
    ['pavement','Pavement cell',65,-8311,-9304,'pavement cells epidermal'],
    ['cytoplasm','Cytoplasm',65,-11970,-6504],
    ['guardWall','Guard cell wall',65,-9418,1017,'guard cell wall'],
    ['poreWall','Pore wall',65,3069,-2230],
    ['adjoining','Adjoining cell walls',65,10840,-5048,'cell wall'],
    ['vacuole','Vacuole',5,-8311,-9304],
    ['gasN','Nitrogen · N₂',.007,-4.911,3.888,'nitrogen gas air'],
    ['gasAr','Argon · Ar',.007,17.995,41.894,'air'],
    ['gasO','Oxygen · O₂',.007,10.63,7.272,'oxygen gas air'],
    ['betweenGas','Air between molecules',.007,0,0]
  ]);
  group('leaf','wall',[
    ['cellulose','Cellulose microfibril',.31,-82.74,0,'cellulose fibre fiber'],
    ['glucan','Cellulose chain',.023,-82.74,0,'glucose glucan'],
    ['celluloseC','Carbon in cellulose',.0023,-82.74,0],
    ['celluloseO','Oxygen in cellulose',.0023,-88.07,0],
    ['pectin','Pectin',.046,-5.9,0,'galacturonic acid'],
    ['primaryWall','Primary cell wall',2.4,-245.9,-257.4],
    ['membrane','Plasma membrane',1.6,287.2,119.1,'cell membrane'],
    ['middle','Middle lamella',1.6,0,0]
  ]);
  group('leaf','cytoplasm',[
    ['cytosol','Cytosol',1.6,-60.7,75.54],
    ['actin','Actin filament',1.6,7.565,-67.12,'filament cytoskeleton'],
    ['ribosome','Ribosome',1.6,0,0,'ribosomes'],
    ['largeSubunit','Large subunit · 60S',.45,-5.508,-6.883,'ribosomal subunit'],
    ['smallSubunit','Small subunit · 40S',.45,1.495,5.47,'ribosomal subunit']
  ]);
  group('leaf','mitochondrion',[
    ['matrix','Mitochondrial matrix',.45,-33.44,188.2],
    ['crista','Crista',.45,-5.587,-35.73,'cristae'],
    ['mitoEnvelope','Mitochondrial envelope',.45,7.894,-550],
    ['mitochondrion','Mitochondrion',3.7,0,0,'mitochondria respiration atp']
  ]);
  group('leaf','nucleus',[
    ['nuclearEnvelope','Nuclear envelope',.45,-1531,-197.7],
    ['chromatin','Chromatin',2.2,0.5,0.2,'chromosomes'],
    ['nucleoplasm','Nucleoplasm',.45,1688,-707.9],
    ['nucleus','Nucleus',12,-633.4,788.2,'nuclei'],
    ['nucleolus','Nucleolus',12,716.1,135.2],
    ['nucleosome','Nucleosome',.29,0.5,0.2,'histone core'],
    ['histone','Histone',.036,0.7384,-1.324,'histones'],
    ['dna','DNA backbone',.012,-3.511,1.764,'double helix'],
    ['linker','Linker DNA',.29,-4.131,-5.162,'double helix'],
    ['pair','Base pair',.012,2.835,2.953,'base pairs']
  ]);
  group('leaf','chloroplast',[
    ['chloroplast','Chloroplast',12,0,0,'chloroplasts photosynthesis'],
    ['plastidEnvelope','Chloroplast envelope',3.7,1235,-1350],
    ['granum','Granum',3.7,0,0,'grana thylakoids'],
    ['stroma','Stroma',3.7,-169.1,-497.6],
    ['bridge','Stroma lamella',3.7,-608.4,159.3,'thylakoid']
  ]);
  group('leaf','granum',[
    ['thylakoid','Thylakoid membrane',.29,-31.67,39.41],
    ['lumen','Thylakoid lumen',.29,0,0],
    ['stromalGap','Stromal gap',.29,53.31,-22.35]
  ]);
  group('leaf','magnesium',[
    ['antenna','Light-harvesting protein',.012,1.456,2.22,'lhcii photosynthesis antenna'],
    ['chlorophylla','Chlorophyll a',.012,-0.1672,0.9411,'pigment 612'],
    ['chlorophyllb','Chlorophyll b',.012,1.704,0.7905,'pigment 607'],
    ['pigmentMg','Magnesium · Mg',.0025,0,0],
    ['pigmentN','Nitrogen in chlorophyll',.0025,0.02084,1.131],
    ['pigmentC','Carbon in chlorophyll',.0025,-0.6293,1.014],
    ['pigmentO','Oxygen in chlorophyll',.0025,-0.137,0.1314]
  ]);
  group('leaf','water',[
    ['water','Water · H₂O',.007,0,0],
    ['waterH','Hydrogen in water',.0025,0.2198,-0.608],
    ['waterO','Oxygen in water',.0025,-0.5704,0.05384]
  ]);
  group('cloth',null,[
    ['clothEdge','Cloth edge',4800,76800000,0],
    ['warp','Warp thread',3600,20890,732000],
    ['weft','Weft thread',3600,-513400,48460],
    ['crossing','Thread crossing',3600,799700,-335300],
    ['weaveGap','Gap in the weave',850,-500900,726900],
    ['polyFibre','Polyethylene fibre',45,0,0,'fiber filament'],
    ['bundle','Fibril bundle',5,0,0],
    ['microfibril','Microfibril',.33,0,0],
    ['chain','Polyethylene chain',.021,0,0,'polymer'],
    ['chainC','Carbon in polyethylene',.003,2.214,0.6856],
    ['chainH','Hydrogen in polyethylene',.003,-4.242,-3.535],
    ['bondCC','C–C bond',.003,-1.343,-3.507,'carbon carbon'],
    ['bondCH','C–H bond',.003,-1.262,-1.324,'carbon hydrogen'],
    ['betweenAtoms','Between atoms',.003,-0.8359,4.706]
  ]);
  group('print',null,[
    ['overlap','Overlapping inks',1800,-25410000,-26590000],
    ['inkCyan','Cyan ink',1800,-1728000,9725000],
    ['inkYellow','Yellow ink',1800,26230000,-30240000],
    ['inkMagenta','Magenta ink',1800,-27230000,3183000],
    ['inkBlack','Black ink',1800,-5183000,29180000],
    ['paperFibre','Paper fibre',650,-17680000,1669000,'fiber'],
    ['paper','Paper',1800,2039000,-18090000]
  ]);
  return entries.sort((a,b)=>a.name.localeCompare(b.name,'en'));
})();

// Keep navigation separate from inspection. A blank query has no preferred
// destinations. Normalise subscripts so a keyboard can enter H2O or O2.
function setupSearch(open,go) {
  const box=$('#query'), list=$('#matches'), feedback=$('#search-status');
  const labels={leaf:'Leaf',cloth:'Woven cloth',print:'Ink on paper'};
  const normal=s=>s.toLowerCase().replace(/₂/g,'2').replace(/[^a-z0-9]+/g,' ').trim();
  const index=atlasIndex.map(item=>({...item,key:normal(item.name),
    text:normal([item.name,item.terms,labels[item.id]].join(' '))}));
  function update() {
    const query=normal(box.value);
    const words=query.split(' ');
    const rank=item=>item.key===query ? 0 : item.terms.split(' ').includes(query) ? 1 :
      item.key.startsWith(query)?2:item.key.includes(query)?3:4;
    const matches=query ? index.filter(item=>words.every(w=>item.text.includes(w) ||
      w.length>3 && w.endsWith('s') && item.text.includes(w.slice(0,-1))))
      .sort((a,b)=>rank(a)-rank(b)) : [];
    feedback.textContent=!query?'':matches.length?'':'No matching structures in the atlas.';
    list.replaceChildren(...matches.map(item=>{
      const button=document.createElement('button'), specimen=document.createElement('span');
      button.textContent=item.name;
      specimen.textContent=labels[item.id];
      button.append(specimen);
      button.onclick=()=>go(item.id+'/locate-'+item.topic);
      return button;
    }));
    list.scrollTop=0;
  }
  box.oninput=update;
  box.onkeydown=e=>{
    if(e.isComposing) return;
    if(e.key==='ArrowDown' || e.key==='Enter') {
      e.preventDefault();
      if(e.key==='Enter') list.firstElementChild?.click();
      else list.firstElementChild?.focus();
    }
  };
  list.onkeydown=e=>{
    if(e.key==='ArrowDown') e.target.nextElementSibling?.focus();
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

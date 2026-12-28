// The origin is a point in a leaf, not the centre of the planet. Store
// longitude and latitude as offsets in metres from the woodland, so the
// innermost camera never subtracts two Earth-sized numbers to find an atom.
function earthProjection(origin) {
  const R=6371000,rad=Math.PI/180,lon0=2.6*rad,lat0=48.43*rad,K=R*Math.cos(lat0);
  const position=(lon,lat)=>({x:origin.x+(lon*rad-lon0)*K,y:origin.y+(lat0-lat*rad)*R});
  const angles=p=>({lon:lon0+(p.x-origin.x)/K,lat:lat0-(p.y-origin.y)/R});
  const wrap=x=>Math.abs(x)<=Math.PI ? x : x-2*Math.PI*Math.round(x/(2*Math.PI));
  const latitude=y=>Math.max(-Math.PI/2,Math.min(Math.PI/2,y));
  // Flatten the projection by increasing the radius of a virtual
  // sphere. Stretch its longitude parameter towards the local metre
  // grid at the same time. Picking and drawing use the same inverse.
  const curvature=px=>refinement(px,24,330);
  function screen(c,p,t=1) {
    if(!t) return {x:p.x-c.x,y:p.y-c.y};
    const centre=angles(c),q=angles(p),lat=centre.lat*t;
    const k=R+(K-R)*t;
    const a=wrap(q.lon-centre.lon)*t*K/k,b=q.lat*t;
    const x=Math.cos(b)*Math.cos(a),y=Math.sin(b);
    if(x*Math.cos(lat)+y*Math.sin(lat)<0) return {x:-1e8,y:-1e8};
    return {x:R/t*Math.cos(b)*Math.sin(a),y:R/t*(x*Math.sin(lat)-y*Math.cos(lat))};
  }
  function offset(p,dx,dy,inverse=false,t=1) {
    if(!dx && !dy) return {...p};
    if(!t) return {x:p.x+(inverse?-dx:dx),y:p.y+(inverse?-dy:dy)};
    const centre=angles(p),lat=centre.lat*t,k=Math.max(R/t,Math.hypot(dx,dy)*1.000001);
    const x=dx/k,y=-dy/k,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const asin=v=>Math.asin(Math.max(-1,Math.min(1,v)));
    let a,b;
    if(inverse) {
      b=latitude(asin(Math.sin(lat)/Math.hypot(z,y))-Math.atan2(y,z));
      a=-Math.atan2(x,z*Math.cos(b)-y*Math.sin(b));
    } else {
      b=asin(y*Math.cos(lat)+z*Math.sin(lat));
      a=Math.atan2(x,z*Math.cos(lat)-y*Math.sin(lat));
    }
    const lon=centre.lon+a*(R+(K-R)*t)/(K*t);
    return {x:origin.x+wrap(lon-lon0)*K,y:origin.y+(lat0-latitude(b/t))*R};
  }
  return {R,origin,angles,position,screen,offset,curvature,
    overview:(w,h)=>2*R/Math.min(w*.88,h*.76)};
}

// Natural Earth land outline at 25° S. Only the location is mapped.
const namib=[14.829387155831853,-25];
const earthPlaces=[
  // Longitude, latitude, largest and smallest useful metres per CSS pixel.
  ['Europe',13,50,1e6,3100],['Africa',19,14,1e6,4200],['Asia',68,49,1e6,6400],
  ['North America',-102,47,1e6,5000],['South America',-58,-13,1e6,4100],
  ['Australia',134,-25,1e6,2800],['Antarctica',29,-80,1e6,3500],
  ['North Atlantic',-36,38,1e6,3500],['Pacific Ocean',-146,-9,1e6,3600],
  ['Indian Ocean',76,-14,1e6,4300],['Greenland',-43,72,1e6,2800],
  ['Namib coast',...namib,3900,110],
  ['Sahara',4,24,20000,1300],['Mediterranean Sea',16,35,13500,890],
  ['Iberian Peninsula',-4,40,7100,1500],['British Isles',-4,55,7600,1700],
  ['France',2.2,46.6,5200,550],['Spain',-3,40,2600,420],['Italy',12.6,43,3600,650],
  ['Germany',10,51,3800,760],['Ireland',-8,53,3000,620],['Alps',8,46.4,2600,300],
  ['Pyrenees',.5,42.7,2100,280],['English Channel',-1,50.2,2300,420],
  ['Paris',2.35,48.86,2000,22],['London',-.12,51.51,1700,530],
  ['Lyon',4.84,45.76,1600,370],['Orléans',1.91,47.9,620,66],
  ['Seine',2.779,48.476,220,4],['Melun',2.66,48.54,200,9],
  ['Fontainebleau',2.701,48.404,145,5],['Barbizon',2.605,48.445,34,4]
];

const earthViews=[
  ['earth','Earth',null],['europe','Europe',4900000],['france','France',1100000],
  ['basin','Paris Basin',164000],['fontainebleau','Forest of Fontainebleau',15500],
  ['canopy','Forest canopy',54],['clearing','Woodland clearing',3.5]
];

// Expand the run lengths once. Four two-bit samples fit in each byte.
// Local interpolation needs four neighbouring samples for every pixel.
function decodeCover(encoded) {
  const data=atob(encoded),grid=new Uint8Array(5400*2700/4);
  let index=0,shift=0,n=0;
  for(let i=0;i<data.length;i++) {
    const byte=data.charCodeAt(i);
    n|=(byte&127)<<shift;
    if(byte&128) {shift+=7;continue;}
    const end=index+(n>>>2),value=n&3;
    while(index<end) {
      grid[index>>2]|=value<<((index&3)*2);
      index++;
    }
    n=shift=0;
  }
  if(index!==5400*2700) throw Error('Incomplete land cover map');
  return (x,y)=>{
    const i=Math.min(2699,Math.max(0,y))*5400+((x%5400+5400)%5400);
    return (grid[i>>2]>>((i&3)*2))&3;
  };
}
let terrainAt;
const treeViews=[
  ['tree','Young tree',2.52,'sapling tree crown branches'],
  ['shoot','Leafy shoot',.195,'leaf stem leaves branch'],
  ['litter','Leaf litter',.285,'procedural forest floor fallen leaves acorn moss']
];
const fieldSite=[-93.5,42],forestSite=[-60,-2];
const landscapeViews=[
  ['shore','Sandy shore',...namib,.083,'Namib coast Namibia beach waves surf sea foam'],
  ['pool','Tide pool',...namib,.015,'beach pool tidepool tides salt evaporation',8.5],
  ['waterline','Waterline',...namib,.0000052,'wet sand swash water line grains'],
  ['contact','Water and quartz',...namib,.0038e-9,'interface liquid solid H2O SiO2 contact'],
  ['sea','Open sea',-36,38,.11,'ocean waves Atlantic'],
  ['bubble','Air bubble',-36,38,.000012,'ocean foam air diameter'],
  ['airWater','Air–water interface',-36,38,.019e-9,'surface gas liquid molecules'],
  ['desert','Desert',4,24,1.3,'Sahara'],
  ['dune','Sand dune',4,24,.36,'dunes slip face windward'],
  ['ripple','Wind ripples',4,24,.00095,'ripple crest trough'],
  ['duneGrain','Quartz sand',4,24,.0000037,'grain sand grains'],
  ['farm','Farmland',...fieldSite,39,'agriculture agricultural fields crops Iowa'],
  ['cropRows','Crop rows',...fieldSite,.0062,'plants planting row spacing field agriculture'],
  ['snow','Snowfield',-43,72,8,'snow Greenland ice sheet frozen'],
  ['city','City',2.35,48.86,1.1,'Paris urban buildings'],
  ['street','Street',2.35,48.86,.03,'road crossing',-38],
  ['roof','Roof',2.35,48.86,.024,'building tile',14],
  ['garden','Garden',-74,40.71,.016,'green space trees'],
  ['paving','Concrete paving',2.35,48.86,.008,'pavers street sidewalk paving slabs'],
  ['concrete','Concrete',2.35,48.86,.00012,'roof aggregate cement'],
  ['woodland','Forest',...forestSite,2,'woodland trees Amazon'],
  ['saplings','Saplings',...forestSite,.0066,'grove forest young trees']
];

function onEarth(leaf,sheet,procedural=true) {
  const origin=leaf.views.magnesium().target;
  const globe=earthProjection(origin);
  const points=earthPlaces.map(([title,lon,lat,max,min])=>({
    ...globe.position(lon,lat),title,max,min
  }));
  const regions=earthViews.map(([topic,title])=>({topic,title,layers:[]}));
  terrainAt??=decodeCover(coverRuns);
  const crop=youngTree(null,relative,leaf,true);
  const land=landscapes(globe,terrainAt,landTones,globe.position(...fieldSite),crop.stalk);
  const distance=p=>Math.hypot(p.x-origin.x,p.y-origin.y);
  const absolute=p=>p.site ? {x:p.site.x+(p.x-p.site.focus.x),y:p.site.y+(p.y-p.site.focus.y)} : p;
  function relative(p,site) {
    if(site===p.site) return p;
    const q=absolute(p);
    return site ? {x:site.focus.x+(q.x-site.x),y:site.focus.y+(q.y-site.y),site} : q;
  }
  // A fixed sample has its own persistent coordinate origin. Returning
  // from a different direction gives the same grains *and* atom positions.
  const shore={...globe.position(...namib),kind:'shore',focus:{x:0,y:0}};
  const tree={x:origin.x+64,y:origin.y,kind:'tree',focus:{x:0,y:0}};
  function kind(p) {
    if(p.site?.habitat) return p.site.habitat==='farm'?'crop':'tree';
    if(p.site) return p.site.kind;
    if(Math.abs(p.x-tree.x)<11 && Math.abs(p.y-tree.y)<11) return tree.kind;
    const dy=p.y-shore.y;
    if(Math.abs(dy)<13500 && Math.abs(p.x-shore.x-.35*dy)<7200) return shore.kind;
    return distance(p)<1000 ? 'wood' : land.kind(p);
  }
  // Rebase once at ground level. Deep pans, the pin, and all geometry
  // then use centimetre-sized coordinates independent of longitude.
  function habitatAt(p) {
    const region=kind(p);
    return region==='city' && land.urban(p)==='garden' ? 'garden' : region;
  }
  function place(anchor,dx,dy,px,current) {
    // Anchor a specimen while it is still invisible. Its branches can
    // then resolve in the same position throughout a zoom or a reversal.
    // A continuous pinch can still carry its original world-space
    // anchor after the camera has crossed into specimen coordinates.
    if(px<.032 && current?.habitat && !anchor.site &&
       Math.hypot(anchor.x-current.x,anchor.y-current.y)<100 && habitatAt(anchor)===current.habitat)
      anchor=relative(anchor,current);
    if(px<.032 && anchor.site?.habitat)
      return {x:anchor.x-dx,y:anchor.y-dy,site:anchor.site};
    if(px<.032 && !anchor.site && distance(anchor)>1000) {
      const habitat=habitatAt(anchor);
      if(habitat==='wood' || habitat==='farm' || habitat==='garden') {
        const site={x:anchor.x,y:anchor.y,kind:habitat==='garden'?'city':'wood',habitat,focus:{x:0,y:0}};
        if(habitat==='farm') {
          site.rows=land.planting(anchor);
          site.x=site.rows.x;site.y=site.rows.y;
        }
        return {x:anchor.x-site.x-dx,y:anchor.y-site.y-dy,site};
      }
    }
    if(px>=.003) {
      const q=absolute(anchor);
      return {x:q.x-dx,y:q.y-dy};
    }
    if(!anchor.site && current && !current.habitat && kind(anchor)===current.kind && Math.hypot(anchor.x-current.x,anchor.y-current.y)<100)
      anchor=relative(anchor,current);
    const p={x:anchor.x-dx,y:anchor.y-dy,site:anchor.site};
    if(p.site || distance(p)<.18) return p;
    const region=kind(p);
    const type=region==='farm'?'wood':region;
    if(type===shore.kind || type===tree.kind) {
      const site=type===tree.kind ? tree : shore;
      const q=relative(anchor,site);
      return {x:q.x-dx,y:q.y-dy,site};
    }
    let focus=origin;
    if(type==='sea' || type==='snow') {
      const oxygen=water.molecules[0];
      focus={x:oxygen.x*1e-9,y:oxygen.y*1e-9};
    } else if(type!=='wood') focus=leaf.floor.detail.silicon;
    return {...focus,site:{x:p.x,y:p.y,kind:type,focus}};
  }
  // The IGN route keeps its finer imagery. In other regions bring in
  // the generated landscape while the globe still has visible detail.
  function blend(p,px) {
    if(px>=1700) return 0;
    const r=distance(absolute(p));
    if(r<100 && kind(p)==='tree') return 1-refinement(px,.009,.052);
    if(r<680) return 0;
    const start=2+10*refinement(r,5800,9000)+38*refinement(r,21000,31000)
      +140*refinement(r,69000,104000)+1510*refinement(r,470000,850000);
    return (1-refinement(px,start/12,start))*refinement(r,680,950);
  }
  // Fade down to a single close-up only once its features are large.
  const closeScale={farm:.0006,city:.00021,wood:.0006,sea:.55,shore:5,desert:1.6};
  function regional(type,px) {
    if(type==='tree' || type==='crop') return 0;
    if(type==='snow') return 1;
    const low=closeScale[type];
    return refinement(px,low,low*7);
  }
  const ocean=openWater(leaf.floor?.detail,leaf.stage);
  const dunes=sandSea(globe.position(4,24),absolute,leaf.floor?.detail);
  const models={shore:sandyShore(shore,relative,leaf.floor?.detail),tree:youngTree(tree,relative,leaf),crop};
  if(procedural) models.desert=dunes;
  const local=(p,px)=>px<.00076 && kind(p)==='wood';
  const illustration=terrain.scene;
  const farm=illustration('farm','Farmland','Earth');
  const cropRows=illustration('cropRows','Crop rows','Earth','Farmland');
  const saplings=illustration('saplings','Saplings','Earth','Forest');
  const snow=illustration('snow','Snowfield','Earth');
  const sea=illustration('sea','Open sea','Earth');
  const city=illustration('city','City','Earth');
  const concrete=illustration('concrete','Concrete','Earth','City');
  const surfaces={
    paving:illustration('paving','Concrete paving','Earth','City'),
    street:illustration('street','Street','Earth','City'),
    garden:illustration('garden','Garden','Earth','City'),
    roof:illustration('roof','Roof','Earth','City')
  };
  function citySurface(p) {return surfaces[land.urban(absolute(p))];}
  const wood=illustration('woodland','Forest','Earth');
  function landscape(p,px,span=640*px,sample) {
    const type=kind(p);
    if(type==='farm') return farm;
    if(type==='snow') return px<.013e-9 ? illustration('water','Water · H₂O','Earth','Snowfield') : snow;
    if(type==='crop' && (px>.005 || span>.14)) return cropRows;
    if(p.site?.habitat==='garden') {
      if(px>.014) return surfaces.garden;
      const view=px>.005?saplings:models.tree.context(px,p,span,sample);
      if(view===saplings) return {...view,trail:['City','Garden']};
      return view.trail ? {...view,trail:view.trail.map(name=>name==='Forest'?'Garden':name)} : view;
    }
    if(p.site?.habitat && px>.005) return px<.014?saplings:illustration('canopy','Forest canopy','Earth','Forest');
    if(models[type]) return models[type].context(px,p,span,sample);
    if(type==='sea') return px<.000045 && p.site ? ocean.context(px,p,span) : sea;
    if(type==='wood') {
      if(px<.02) return illustration('clearing','Woodland clearing','Forest','Forest canopy');
      if(px<.32) return illustration('canopy','Forest canopy','Earth','Forest');
      return wood;
    }
    if(type==='desert') {
      // The old photographs do not share the generated crest or grain geometry.
      if(px<.14e-9) return illustration('silica','Silicon–oxygen network','Desert','Quartz');
      if(px<.000002) return illustration('quartz','Quartz','Earth','Desert');
      return illustration('desert','Desert','Earth');
    }
    if(px<.14e-9) return illustration('silica','Silicon–oxygen network','Concrete','Quartz');
    if(px<.000002) return illustration('quartz','Quartz','City','Concrete');
    if(px<.00054) return concrete;
    return px<.035?citySurface(p):city;
  }
  function region(p,span) {
    const r=distance(p);
    // Restrict regional names to the part of the imagery we can identify.
    // In particular London and Brussels must not inherit the France trail.
    const {lon,lat}=globe.angles(p);
    const x=lon*180/Math.PI,y=lat*180/Math.PI;
    if(span>8e6 || r>2600000 || y<36 || x< -11) return 0;
    if(span>1800000 || r>630000 || y>49.9 || y<43.6 || x< -1.6 || x>6) return 1;
    if(span>330000 || r>110000) return 2;
    if(span>39000 || r>8500) return 3;
    if(span>370 || r>48) return 4;
    if(span>14 || r>2.9) return 5;
    return 6;
  }
  const stage=(px,p=origin)=>local(p,px) ? leaf.stage(px,p) : -5-px;
  function inspect(p,level=0) {
    if(level>-5) return leaf.inspect(p,level);
    const px=-level-5;
    if(blend(p,px)<.5) return regions[region(absolute(p),px*640)];
    const type=kind(p);
    if(type==='crop' && px>.005) {
      const {sn,cs,spacing}=p.site.rows;
      const axis={x:-sn,y:cs};
      const d=(p.x-crop.stalk.x)*axis.x+(p.y-crop.stalk.y)*axis.y;
      const start=Math.floor(d/spacing)*spacing-d;
      return {...cropRows,observation:'Row spacing · '+Math.round(spacing*100)+' cm',
        measure:{axis,start,end:start+spacing}};
    }
    if(p.site?.habitat && px>.005) return landscape(p,px);
    if(type==='sea' && p.site && px<.000045) return ocean.inspect(p,px);
    if(models[type]) return models[type].inspect(p,px,leaf.stage(px));
    if(type==='city') {
      if(px>.00054) return px<1?citySurface(p):city;
      if(px>85e-6) return concrete;
      return {...leaf.floor.detail.inspect('concrete',p,leaf.stage(px),concrete),illustration:true};
    }
    const parent=landscape(p,px);
    if(type==='wood' || type==='farm' || px>1e-7) return parent;
    if(type==='sea' || type==='snow') return {...water.inspect(p,px<.004e-9 ? 5 : px<.2e-9 ? 4 : 3,type==='snow'?snow:sea),illustration:true};
    return {...leaf.floor.detail.inspect('silicaSteps',p,leaf.stage(px),parent),illustration:true};
  }
  function context(c,sample,p=c.centre) {
    if(local(p,c.pixel)) return leaf.context(c,sample);
    const span=c.pixel*Math.min(c.w,c.h);
    if(blend(p,c.pixel)>=.5) return landscape(p,c.pixel,span,sample);
    return regions[region(absolute(p),span)];
  }
  function* labelPoints(c) {
    if(local(c.centre,c.pixel)) return yield* leaf.labelPoints(c);
    if(blend(c.centre,c.pixel)>=.5) {
      if(c.centre.site?.kind==='sea' && c.pixel<.000045) yield* ocean.labels(c);
      const model=models[kind(c.centre)];
      if(model) yield* model.labels(c);
      return;
    }
    for(const p of points) if(c.pixel<=p.max && c.pixel>=p.min) {
      // Avoid pointing at the nearly invisible sliver beyond the limb.
      const offset=globe.screen(c.centre,p);
      if(Math.hypot(offset.x,offset.y)<.96*globe.R) yield p;
    }
    if(c.pixel>.024 && c.pixel<.32) yield {x:tree.x,y:tree.y,title:'Young tree'};
    if(c.pixel>.001 && c.pixel<1.6) {
      for(const [title,x,y,min,max] of [
        ['Clearing',-1,1,.014,.33],['Tree crown',19,-18,.03,.35],
        ['Fern',1.62,-1.38,.001,.008],['Fallen log',-1.6,-1.85,.001,.008],
        ['Moss',-1.28,.6,.001,.008],['Sandstone',1.62,1.52,.001,.008]
      ]) if(c.pixel>=min && c.pixel<max) yield {x:origin.x+x,y:origin.y+y,title};
    }
  }
  function labelAt(p,px,gaps,anchor) {
    if(local(p,px)) return leaf.labelAt(p,px,gaps,anchor);

    if(blend(p,px)>=.5) {
      const type=kind(p);
      if(p.site?.habitat && px>.005) return;
      if(type==='city' && px<.72 && px>.00054) {
        const hit=citySurface(p);
        if(anchor) anchor.detail=hit;
        return hit.title;
      }
      if(px>.08 && regional(type,px)>.5 && type!=='shore') {
        const hit=landscape(p,Math.max(px,1));
        if(anchor) anchor.detail=hit;
        return hit.title;
      }
      if(type==='wood' || px>(type==='sea'?.000045:type==='city'?.000085:models[type]?.maxLabelPixel ?? 1e-7)) return;
      if(models[type]?.labelAt) return models[type].labelAt(p,px,gaps,anchor);
      const hit=inspect(p,stage(px,p));
      if(hit.todo) gaps?.add(hit.todo);
      if(hit.title===(anchor?.context ?? landscape(p,px).title)) return;
      if(type==='sea' && (hit.topic==='betweenGas' || hit.topic==='water' && px<.012e-9)) return;
      if(anchor) anchor.detail=hit;
      return hit.title;
    }
    const title=anchor?.landmark;
    if(!title) return;
    const topic=earthTopics[title] ?? (px<1 ? 'clearing' : px<220 ? 'basin' : 'earth');
    const article=earthNotes[title] && {...fieldGuide.get(topic),short:earthNotes[title]};
    anchor.detail={title,topic,article,layers:[]};
    return title;
  }
  const extent={min:globe.position(-177.4,90),max:globe.position(182.6,-90)};
  return {...leaf,globe:{...globe,sheet,dunes,tree,models,land,ocean,regional,kind,blend,place,absolute,relative,local,region,distance},extent,
    woodland:leaf.overview,overview:globe.overview,inspect,stage,context,labelPoints,labelAt};
}

const earthTopics={'Young tree':'tree','Namib coast':'shore',Europe:'europe',France:'france',Clearing:'clearing',Moss:'moss'};
// Named points share the context and source notes of the relevant map.
const earthNotes={
  'Namib coast':'The Namib Desert reaches the Atlantic coast of southern Africa. Wind carries sand inland from the shore.',
  Africa:'The equator crosses Africa between the Sahara to the north and the Kalahari to the south.',
  Asia:'Asia stretches from the Arctic Ocean to the tropics and forms a continuous landmass with Europe.',
  'North America':'The Rocky Mountains run along western North America. Much of the interior drains into the Mississippi River.',
  'South America':'The Andes run along the Pacific coast of South America. East of the mountains, the Amazon flows towards the Atlantic.',
  Australia:'The interior of Australia is largely dry. A chain of highlands near the east coast separates coastal rivers from those flowing inland.',
  Antarctica:'Antarctica is a continent buried under an ice sheet. The sea ice around it expands in winter and retreats in summer.',
  'North Atlantic':'The North Atlantic separates North America from Europe and northern Africa. Its currents carry warm water northwards.',
  'Pacific Ocean':'The Pacific is the largest ocean on Earth. It lies between the Americas to the east and Asia and Australia to the west.',
  'Indian Ocean':'The Indian Ocean lies between Africa, Asia and Australia. In its northern part the prevailing winds reverse with the monsoon.',
  Greenland:'An ice sheet covers most of Greenland. Glaciers carry ice from the interior towards the coast.',
  Sahara:'The Sahara crosses northern Africa from the Atlantic to the Red Sea. Much of its surface is bare rock or gravel.',
  'Mediterranean Sea':'The Mediterranean lies between Europe, Africa and Asia. The narrow Strait of Gibraltar connects it to the Atlantic.',
  'Iberian Peninsula':'Spain and Portugal occupy most of the Iberian Peninsula. The Pyrenees separate it from the rest of continental Europe.',
  'British Isles':'Great Britain and Ireland are the two largest islands in this group off the coast of northwestern Europe.',
  Spain:'Spain occupies most of the Iberian Peninsula. A high plateau covers much of the interior.',
  Italy:'Italy extends into the Mediterranean. The Apennine mountains run along the peninsula.',
  Germany:'Germany extends from the North Sea and the Baltic Sea in the north to the Alps in the south.',
  Ireland:'Ireland lies west of Great Britain. The Atlantic helps keep its climate mild and wet.',
  Alps:'The Alps rose as the African and Eurasian plates moved towards each other. Glaciers later carved deep valleys into the mountains.',
  Pyrenees:'The Pyrenees stretch from the Bay of Biscay to the Mediterranean along the border between France and Spain.',
  'English Channel':'The English Channel separates southern England from northern France and connects the Atlantic to the North Sea.',
  Paris:'Paris lies on the Seine, downstream from the forest of Fontainebleau. Its suburbs spread across the valley and surrounding plateaus.',
  London:'London lies on the Thames, upstream from its estuary on the North Sea. The tide reaches well into the city.',
  Lyon:'Lyon lies where the Saône joins the Rhône. From there the Rhône flows south to the Mediterranean.',
  Orléans:'At Orléans the Loire turns west towards the Atlantic after flowing north from the Massif Central.',
  Seine:'The Seine flows past Fontainebleau and through Paris before reaching the English Channel.',
  Melun:'Melun lies on a bend in the Seine, between Fontainebleau and Paris.',
  Fontainebleau:'The town of Fontainebleau occupies a large opening in the forest of the same name.',
  Barbizon:'Barbizon is a village on the western edge of the forest of Fontainebleau.',
  'Tree crown':'The crown of a tree consists of its branches and leaves. Its shape depends partly on how much light reaches it from each side.',
  Fern:'Ferns are plants with roots, stems and leaves called fronds. They reproduce by spores.',
  'Fallen log':'A fallen trunk stores carbon and water. Fungi and other organisms gradually break down the wood.',
  Sandstone:'Sandstone is a rock made of sand grains cemented together. In Fontainebleau, both the grains and the cement are mostly silica.'
};

function earthGuide(add) {
  const naturalEarth=['Land, water and urban areas · Natural Earth','https://www.naturalearthdata.com/'];
  const aerial=['Aerial photography · IGN','https://www.data.gouv.fr/datasets/bd-ortho-r'];
  const marble=['Blue Marble · NASA','https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/'];
  const woodland=['Fontainebleau and the Gâtinais · UNESCO','https://www.unesco.org/en/mab/fontainebleau-et-du-gatinais'];
  const map='The globe uses a spherical projection. The ruler measures distances near the centre. The edges of the globe appear compressed.';
  const mosaic='The aerial images come from IGN (© IGN, BD ORTHO®, December 2026, Licence Ouverte 2.0). They were taken at different times. Colours and seasons can change between images.';
  const model='The same illustrated woodland represents forests worldwide. Its individual trees, rocks and leaves are invented.';
  const example='The map guides the choice of landscape. Individual features and materials are invented.';
  add('tree','The crown of a tree consists of its branches and leaves. Each fork spreads the leaves over a wider area.',
    'Wood carries water from the roots towards the leaves. A separate tissue just beneath the outer bark carries sugars from the leaves to growing and storage tissues.',
    'This invented young tree has a deliberately open crown. Branches spread in a plane, with fewer overlapping leaves than on many trees. The silhouette and branching pattern are illustrative.');
  add('shoot','A shoot consists of a stem and the leaves and buds it bears. A leaf joins the stem at a point called a node.',
    'A bud at the tip can extend the shoot. Buds at the nodes can grow into side branches. The arrangement of leaves around the stem affects how much light they receive.',
    'The leaves alternate along each shoot. Their undersides face the viewer so that the pores are accessible from above. Each uses the same leaf anatomy. The measurement runs from the base of the stalk to the tip.');
  add('litter','Leaf litter is the layer of fallen leaves, twigs and other plant remains on the forest floor.',
    'Fungi and bacteria break down this material. Some carbon returns to the air as carbon dioxide. Other compounds become part of the soil, where roots can absorb released nutrients.',
    'Objects repeat in small patches. Fallen leaves retain the same internal structure as fresh leaves. Their colours suggest autumn, but the model omits changes in the cells during ageing and decomposition.');
  add('shore','Waves slow down as they enter shallow water. Their crests can become so steep that they topple forward and break.',
    'Breaking waves stir air into the water. Substances released by organisms help the bubbles last longer, so foam can linger after a wave has passed.',
    'The location comes from a map of the Namibian coast. The waves and beach are invented. The line measures the horizontal distance between two model crests. It can differ from the shortest distance between them.',
    ['How sea foam forms · NOAA','https://oceanservice.noaa.gov/facts/seafoam.html']);
  add('pool','When the tide goes out, a hollow on the beach can retain a small pool of seawater.',
    'A shallow pool can warm quickly in sunlight. As water evaporates, the salt left behind becomes more concentrated. Rain has the opposite effect. The next high tide can mix the pool with the ocean again.',
    'The outline is invented. The line measures the width of the water through the selected point. We omit seepage, changes in temperature, dissolved salts and living organisms.',
    ['Tide pools · NOAA','https://oceanservice.noaa.gov/facts/tide-pool.html']);
  add('waterline','The waterline moves up and down the beach with each wave. A thin film of water can remain between the grains as the wave retreats.',
    'Water is attracted to many mineral surfaces. In the narrow gaps between grains, this attraction and the surface tension of water can draw liquid up against gravity.',
    'The model freezes one instant. The water extends farther between grains than over their centres. The bubbles fade to reveal the liquid underneath. All the grains here are quartz.');
  add('contact','Oxygen occurs on both sides of this boundary. In liquid water it belongs to separate H₂O molecules. In quartz it links silicon atoms into a crystal.',
    'Each silicon atom inside quartz has four oxygen neighbours. Each oxygen is shared by two silicon atoms, giving the formula SiO₂. The formula describes a ratio in the crystal. There are no separate SiO₂ molecules in it.',
    'The O–H bond length and the spacing of the quartz crystal come from experimental measurements. Both drawings use the same length scale. The quartz is projected onto a plane and the water is a single layer. We omit salt, the chemistry of the surface and the way nearby water molecules rearrange. The boundary only separates the two drawings.');
  add('sea','The ocean surface moves as winds transfer energy to the water.',
    'A wave can travel a long distance while individual water molecules move only a little with each passing crest. Salt dissolves in seawater as electrically charged particles called ions.',
    example+' The molecular view shows pure water. A cluster of bubbles and suspended quartz fragments has been arranged to show a range of sizes. Their spacing and abundance are invented. Dissolved salt is omitted.');
  add('bubble','A bubble is a pocket of gas surrounded by liquid. Breaking waves trap air in seawater.',
    'A bubble can rise because the water it displaces weighs more than the gas inside it. Gas can also dissolve into the surrounding liquid.',
    'The model shows round bubbles of several sizes near a breaking wave. The bright rim represents reflected light. The measurement spans the full diameter.');
  add('airWater','The surface of a bubble separates two fluids. Molecules are much closer together in liquid water than in the gas inside the bubble.',
    'Water molecules can leave the liquid and enter the bubble as vapour. Molecules of oxygen and nitrogen can move in the other direction and dissolve in the water.',
    'The interface is fixed. The model omits dissolved salts and the motion of the molecules. Colours distinguish the two sides.');
  add('desert','A desert is a region that receives very little precipitation. Only some deserts have large expanses of sand.',
    'The sand in a dune can come from far away. In the Namib, for example, the Orange River carried sediment to the Atlantic coast. Wind later blew quartz sand inland.',
    'The map uses colour to estimate dry ground. Every desert opens into an invented sand sea. Its dimensions draw on measurements from several different places.',
    ['Sandscapes of the Namib Desert · NASA','https://science.nasa.gov/earth/earth-observatory/sandscapes-of-the-namib-desert-146138/']);
  add('dune','Wind carries sand up a dune. Some of it falls over the crest and slides down the steeper side.',
    'Sand lost on the windward side accumulates on the sheltered side. A dune can move this way even though each grain travels only a short distance at a time.',
    'Wind blows from the upper left. The line measures the distance between crests along the wind. We use about 100 m. Measurements along different lines in the Nogahabara dunes in Alaska gave averages of 66 to 132 m. The slopes and lighting are illustrative.',
    ['Dune spacing in Alaska · USGS','https://www.usgs.gov/publications/remotely-sensing-morphometrics-and-dynamics-a-cold-region-dune-field-using-historical']);
  add('ripple','Wind ripples are small ridges on the surface of the sand. A single dune can carry thousands of them.',
    'Grains hopping in the wind knock other grains a short distance along the surface. The exposed side of a ripple receives more impacts than the sheltered side. This uneven transport helps the ripples grow and migrate.',
    'The line measures the distance between crests along the wind. We use a typical spacing of 10 cm, as measured on a dune in Egypt. The curves are generated from a fixed pattern of variation. We do not simulate moving air or grains.',
    ['Measurements of wind ripples in Egypt','https://www.sciencedirect.com/science/article/abs/pii/S1875963711000073']);
  add('duneGrain','Sand is a size class. A sand grain can be a mineral crystal, a rock fragment or even a piece of shell.',
    'Quartz is common in dune sand. It resists chemical weathering and can survive long journeys. Impacts during transport gradually wear down sharp corners.',
    'The grains here are all quartz, with a typical width near 0.25 mm. We divide the surface into adjoining shapes and rotate the same quartz lattice within each one. The width is measured horizontally through the point used to generate each shape. The model omits gaps and buried grains.',
    ['Grain sizes in dune sand · Smithsonian','https://repository.si.edu/bitstream/handle/10088/20559/NASM_197937.pdf?isAllowed=y&sequence=1#page=6']);
  add('farm','Farmers divide land into fields to grow crops. Neighbouring fields can differ in colour because of the crop, the season or the time of harvest.',
    'Long rows let a tractor make fewer turns. Strips of grass, hedges and trees along field boundaries can slow runoff and provide shelter for wildlife.',
    'We use the brightness of satellite imagery and latitude to suggest where fields might occur. Grassland can look similar. The boundaries of individual fields and the crops within them are invented.');
  add('cropRows','Row spacing affects how much light reaches each plant and how quickly leaves cover the soil.',
    'Two distances determine how many plants fit in a field. In this example the rows are 40 cm apart and plants in each row are about 16 cm apart. That gives about 16 plants per square metre.',
    'The measurement runs between the centre lines of adjacent rows. Each plant uses copies of the same leaf. The spacing illustrates one planting pattern and varies in real fields.');
  add('saplings','Saplings are young trees. In a forest they often grow in the shade of taller trees.',
    'A gap left by a fallen tree can give several saplings enough light to grow rapidly. As their crowns spread, some overtop their neighbours and shade them again.',
    'The model shows the young trees from above and leaves out the taller trees. Three branching patterns repeat, with small variations in the distance between trunks. The plants are examples from a temperate woodland.');
  add('snow','A snowfield is a continuous expanse of snow. Wind moves loose snow across the surface and builds long ridges.',
    'Fresh snow contains many small ice crystals separated by air. Light scatters repeatedly at their surfaces, which makes the snow appear white. Under the weight of later snowfalls, the spaces between grains can shrink and the snow can turn to ice.',
    'Bright regions in the satellite image suggest snow or ice. The ridges, shadows and rounded grains are invented. The molecular view illustrates H₂O and omits the crystal structure of ice.');
  add('city','Buildings and paved surfaces cover much of the ground in a city.',
    'Rain flows quickly across roofs and pavement. Trees and open ground slow that flow and allow some water to soak into the soil.',
    example+' The urban areas come from a coarse map that can miss small towns. The blocks, streets and roofs are generated. Built surfaces use a representative concrete sample. Green spaces lead to a stand of young trees.',naturalEarth);
  add('garden','Plants cool a city by shading surfaces and releasing water vapour through their leaves.',
    'Rain can soak into garden soil. Some of that water enters roots and travels up the stems to the leaves.',
    'The green spaces are invented. The close view uses the same small trees and ground cover as the woodland.');
  add('street','A street carries people and vehicles and also channels rainwater.',
    'Water runs off a paved surface towards drains. A slight slope helps keep puddles from forming.',
    'The streets are generated. We use concrete as an example of a paving material and omit paint and the layers below the surface.');
  add('roof','A roof keeps rain out of a building and carries water towards its edges or drains.',
    'Overlapping tiles let water run downhill from one tile to the next. Tiles can be made from clay, concrete or stone.',
    'The roof shapes and colours are invented. The close view uses concrete as a sample roofing material.');
  add('paving','Paving slabs distribute the weight of people and vehicles over the ground beneath them.',
    'Joints separate neighbouring slabs. This lets a damaged slab be replaced without removing a whole path.',
    'The model uses rectangular concrete slabs about 60 cm long and 40 cm wide. It omits the layers underneath and shows a worn surface with exposed grains.');
  add('concrete','Concrete contains grains of sand and larger pieces of stone held together by hardened cement paste.',
    'When water reacts with cement, new minerals grow around the grains. These products bind the mixture into a solid. The sand and stone make up its aggregate.',
    'The model follows quartz in coarse fragments and in fine sand. The finest view uses a quartz sample throughout. It omits the chemistry of the surrounding cement paste.');
  add('woodland','A forest is a community of trees and the organisms that live among them.',
    'The canopy intercepts light and rain. Fallen leaves and wood supply nutrients to fungi and other organisms on the ground.',
    example+' The darker parts of the satellite image tend to become forest. The tree crowns are invented. At close range we use the same temperate woodland plants in every climate.');
  add('earth','Earth is a rocky planet with oceans of liquid water and a thin atmosphere.',
    'Most of the light that reaches us from Earth is sunlight reflected by clouds, land and water. Clouds can hide large areas of the surface. Satellite images taken on different days can be combined to fill the gaps.',
    map+' NASA’s Blue Marble and cloud images are separate composites. The clouds fade on approach. Natural Earth maps approximate coasts, lakes and cities. Brightness and colour suggest areas of forest, farmland, snow and desert. Local details are invented.',marble,naturalEarth);
  add('europe','Europe occupies the western part of the Eurasian landmass, between the Arctic Ocean and the Mediterranean.',
    'Ocean currents carry heat from the tropics into the North Atlantic. Winds from the Atlantic tend to make winters milder in western Europe than inland at similar latitudes.',map,marble);
  add('france','Metropolitan France extends from the English Channel to the Mediterranean, with the Atlantic to the west.',
    'The Alps and the Pyrenees form two high mountain belts. Farther north, the Seine crosses a low basin on its way from Burgundy to the English Channel.',
    'The regional view uses imagery from NASA GIBS. Shading represents the relief of the land. No political boundaries are drawn.',marble);
  add('basin','The Paris Basin is a broad region of layered sedimentary rock across northern France.',
    'At different times, shallow seas covered this region. Sand, mud and shells accumulated in layers. Some of the sand later became the sandstone exposed in the forest of Fontainebleau.',mosaic,aerial);
  add('fontainebleau','The forest of Fontainebleau lies south of Paris, near the Seine. Oak, beech and Scots pine grow here.',
    'The forest includes areas of exposed sandstone, dry heath and sandy soils. Changes in soil depth and water availability support different plant communities.',
    mosaic+' The view changes to an invented woodland as individual trees come into view.',woodland,aerial);
  add('canopy','The canopy is the layer formed by the crowns of neighbouring trees.',
    'Leaves near the top intercept much of the sunlight. When a tree falls, a small opening can change the light and temperature on the forest floor for years.',model);
  add('clearing','A gap in the canopy lets more sunlight reach the forest floor.',
    'A fallen tree can leave both an opening above and a large supply of dead wood below. As fungi break down the wood, it softens and can hold more water.',model);
}

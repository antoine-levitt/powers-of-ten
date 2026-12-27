// The origin is a point in a leaf, not the centre of the planet. Store
// longitude and latitude as offsets in metres from the woodland, so the
// innermost camera never subtracts two Earth-sized numbers to find an atom.
function earthProjection(origin) {
  const R=6371000,rad=Math.PI/180,lon0=2.6*rad,lat0=48.43*rad,K=R*Math.cos(lat0);
  const position=(lon,lat)=>({x:origin.x+(lon*rad-lon0)*K,y:origin.y+(lat0-lat*rad)*R});
  const angles=p=>({lon:lon0+(p.x-origin.x)/K,lat:lat0-(p.y-origin.y)/R});
  const wrap=x=>Math.abs(x)<=Math.PI ? x : x-2*Math.PI*Math.round(x/(2*Math.PI));
  const latitude=y=>Math.max(-Math.PI/2,Math.min(Math.PI/2,y));
  function screen(c,p) {
    const {lon,lat}=angles(c),q=angles(p);
    const x=Math.cos(q.lat)*Math.cos(q.lon-lon),y=Math.sin(q.lat);
    if(x*Math.cos(lat)+y*Math.sin(lat)<0) return {x:-1e8,y:-1e8};
    return {x:R*Math.cos(q.lat)*Math.sin(q.lon-lon),y:R*(x*Math.sin(lat)-y*Math.cos(lat))};
  }
  // With inverse=true solve for a new view centre given a fixed point
  // under the pointer. The opposite operation maps a pixel to the globe.
  function offset(p,dx,dy,inverse=false) {
    if(!dx && !dy) return {...p};
    const {lon,lat}=angles(p),d=Math.hypot(dx,dy),k=Math.max(R,d*1.000001);
    const x=dx/k,y=-dy/k,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const asin=v=>Math.asin(Math.max(-1,Math.min(1,v)));
    let a,b;
    if(inverse) {
      b=latitude(asin(Math.sin(lat)/Math.hypot(z,y))-Math.atan2(y,z));
      a=lon-Math.atan2(x,z*Math.cos(b)-y*Math.sin(b));
    } else {
      b=asin(y*Math.cos(lat)+z*Math.sin(lat));
      a=lon+Math.atan2(x,z*Math.cos(lat)-y*Math.sin(lat));
    }
    return {x:origin.x+wrap(a-lon0)*K,y:origin.y+(lat0-b)*R};
  }
  return {R,origin,angles,position,screen,offset,
    overview:(w,h)=>2*R/Math.min(w*.88,h*.76)};
}

const earthPlaces=[
  // Longitude, latitude, largest and smallest useful metres per CSS pixel.
  ['Europe',13,50,1e6,3100],['Africa',19,14,1e6,4200],['Asia',68,49,1e6,6400],
  ['North America',-102,47,1e6,5000],['South America',-58,-13,1e6,4100],
  ['Australia',134,-25,1e6,2800],['Antarctica',29,-80,1e6,3500],
  ['North Atlantic',-36,38,1e6,3500],['Pacific Ocean',-146,-9,1e6,3600],
  ['Indian Ocean',76,-14,1e6,4300],['Greenland',-43,72,1e6,2800],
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

function onEarth(leaf,sheet) {
  const origin=leaf.views.magnesium().target;
  const globe=earthProjection(origin);
  const points=earthPlaces.map(([title,lon,lat,max,min])=>({
    ...globe.position(lon,lat),title,max,min
  }));
  const regions=earthViews.map(([topic,title])=>({topic,title,layers:[]}));
  const coverage=modelCoverage({limit:[0,'Earth','This part of the prototype ends here. More detail is available in the forest of Fontainebleau.']});
  const distance=p=>Math.hypot(p.x-origin.x,p.y-origin.y);
  const local=(p,px)=>px<.00076 && distance(p)<.29;
  // Limit magnification outside the detailed area, leaving room to pan
  // back into it. These are resolutions of the images, not scene changes.
  const rings=[[.155,0],[2.3,.001],[37,.018],[820,.55],[5950,3],
    [22800,14],[83000,44],[675000,275],[Infinity,2600]];
  function limit(p) {
    const r=distance(p);
    return rings.find(([radius])=>r<radius)[1];
  }
  // At high magnification, panning to the edge of a detailed area
  // should stop there instead of instantly zooming out several levels.
  function constrain(p,px) {
    const r=distance(p);
    const radius=rings.findLast(([,min])=>min<=px*1.000001)[0];
    if(r<radius) return p;
    const k=radius*(1-1e-12)/r;
    return {x:origin.x+(p.x-origin.x)*k,y:origin.y+(p.y-origin.y)*k};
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
    const hit=regions[region(p,px*640)];
    return px<=limit(p)*1.02 ? {...hit,todo:coverage.at('limit',0)} : hit;
  }
  function context(c,sample) {
    if(local(c.centre,c.pixel)) return leaf.context(c,sample);
    return regions[region(c.centre,c.pixel*Math.min(c.w,c.h))];
  }
  function* labelPoints(c) {
    if(local(c.centre,c.pixel)) return yield* leaf.labelPoints(c);
    for(const p of points) if(c.pixel<=p.max && c.pixel>=p.min) {
      // Avoid pointing at the nearly invisible sliver beyond the limb.
      const offset=globe.screen(c.centre,p);
      if(Math.hypot(offset.x,offset.y)<.96*globe.R) yield p;
    }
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

    const title=anchor?.landmark;
    if(!title) return;
    const topic=earthTopics[title] ?? (px<1 ? 'clearing' : px<220 ? 'basin' : 'earth');
    const article=earthNotes[title] && {...fieldGuide.get(topic),short:earthNotes[title]};
    anchor.detail={title,topic,article,layers:[]};
    return title;
  }
  const extent={min:globe.position(-177.4,90),max:globe.position(182.6,-90)};
  return {...leaf,globe:{...globe,sheet,limit,constrain,local,region,distance},extent,coverage,
    woodland:leaf.overview,overview:globe.overview,inspect,stage,context,labelPoints,labelAt};
}

const earthTopics={Europe:'europe',France:'france',Clearing:'clearing',Moss:'moss'};
// Named points share the context and source notes of the relevant map.
const earthNotes={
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
  const marble=['Blue Marble · NASA','https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/'];
  const woodland=['Fontainebleau and the Gâtinais · UNESCO','https://www.unesco.org/en/mab/fontainebleau-et-du-gatinais'];
  const map='The globe uses a spherical projection. The ruler measures distances near the centre. The edges of the globe appear compressed.';
  const mosaic='The aerial images come from IGN. They were taken at different times. Colours and seasons can change between images.';
  const model='The woodland is an illustration placed in the forest of Fontainebleau. Its individual trees, rocks and leaves are invented.';
  add('earth','Earth is a rocky planet with oceans of liquid water and a thin atmosphere.',
    'Most of the light that reaches us from Earth is sunlight reflected by clouds, land and water. Clouds can hide large areas of the surface. Satellite images taken on different days can be combined to fill the gaps.',
    map+' NASA’s land and cloud images are separate composites. The clouds fade on approach. This prototype has one detailed region, south of Paris.',marble);
  add('europe','Europe occupies the western part of the Eurasian landmass, between the Arctic Ocean and the Mediterranean.',
    'Ocean currents carry heat from the tropics into the North Atlantic. Winds from the Atlantic tend to make winters milder in western Europe than inland at similar latitudes.',map,marble);
  add('france','Metropolitan France extends from the English Channel to the Mediterranean, with the Atlantic to the west.',
    'The Alps and the Pyrenees form two high mountain belts. Farther north, the Seine crosses a low basin on its way from Burgundy to the English Channel.',
    'Shading represents the relief of the land. No political boundaries are drawn.',marble);
  add('basin','The Paris Basin is a broad region of layered sedimentary rock across northern France.',
    'At different times, shallow seas covered this region. Sand, mud and shells accumulated in layers. Some of the sand later became the sandstone exposed in the forest of Fontainebleau.',mosaic);
  add('fontainebleau','The forest of Fontainebleau lies south of Paris, near the Seine. Oak, beech and Scots pine grow here.',
    'The forest includes areas of exposed sandstone, dry heath and sandy soils. Changes in soil depth and water availability support different plant communities.',
    mosaic+' The view changes to an invented woodland as individual trees come into view.',woodland);
  add('canopy','The canopy is the layer formed by the crowns of neighbouring trees.',
    'Leaves near the top intercept much of the sunlight. When a tree falls, a small opening can change the light and temperature on the forest floor for years.',model);
  add('clearing','A gap in the canopy lets more sunlight reach the forest floor.',
    'A fallen tree can leave both an opening above and a large supply of dead wood below. As fungi break down the wood, it softens and can hold more water.',model);
}

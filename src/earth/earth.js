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
  // Camera, terrain and imagery share the same virtual sphere for t>0.
  function projection(p,t,step=1) {
    const {lon,lat}=angles(p);
    return {lon,lat:lat*t,k:step*t/R,east:(R+(K-R)*t)/(K*t),north:1/t};
  }
  // Hoist the latitude and radius out of the per-pixel loop.
  function unproject(p,t) {
    const {lon,lat,k,east,north}=projection(p,t);
    const sn=Math.sin(lat),cs=Math.cos(lat);
    return (dx,dy,out)=>{
      let x=dx*k,y=-dy*k,r=x*x+y*y;
      if(r>=1) {
        const scale=.999999/Math.sqrt(r);
        x*=scale;y*=scale;r=x*x+y*y;
      }
      const z=Math.sqrt(1-r);
      const a=Math.atan2(x,z*cs-y*sn);
      const b=Math.asin(Math.max(-1,Math.min(1,y*cs+z*sn)));
      out.x=origin.x+wrap(lon-lon0+a*east)*K;
      out.y=origin.y+(lat0-latitude(b*north))*R;
      return out;
    };
  }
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
    if(!inverse) return unproject(p,t)(dx,dy,{});
    const centre=angles(p),lat=centre.lat*t,k=Math.max(R/t,Math.hypot(dx,dy)*1.000001);
    const x=dx/k,y=-dy/k,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const asin=v=>Math.asin(Math.max(-1,Math.min(1,v)));
    const b=latitude(asin(Math.sin(lat)/Math.hypot(z,y))-Math.atan2(y,z));
    const a=-Math.atan2(x,z*Math.cos(b)-y*Math.sin(b));
    const lon=centre.lon+a*(R+(K-R)*t)/(K*t);
    return {x:origin.x+wrap(lon-lon0)*K,y:origin.y+(lat0-latitude(b/t))*R};
  }
  return {R,origin,angles,position,screen,offset,curvature,projection,unproject,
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
  ['London',-.12,51.51,1700,530],
  ['Lyon',4.84,45.76,1600,370],['Orléans',1.91,47.9,620,66],
];

const earthViews=[
  ['earth','Earth',null],['europe','Europe',4900000],['france','France',1100000],
  ['canopy','Forest canopy',54]
];

// One byte per 0.1° cell. Bits 0–2 store broad cover, 3–6 locate
// towns at twice the resolution and bit 7 distinguishes subtypes.
function decodeCover(encoded) {
  const width=3600,height=1800;
  const data=atob(encoded),grid=new Uint8Array(width*height);
  let index=0,shift=0,n=0;
  for(let i=0;i<data.length;i++) {
    const byte=data.charCodeAt(i);
    n|=(byte&127)<<shift;
    if(byte&128) {shift+=7;continue;}
    const end=index+(n>>>3),code=n&7;
    grid.fill(code===3 ? data.charCodeAt(++i) : code,index,end);
    index=end;
    n=shift=0;
  }
  if(index!==grid.length) throw Error('Incomplete land cover map');
  return (x,y)=>{
    if(x<0 || x>=width*2) x=(x%(width*2)+width*2)%(width*2);
    y=Math.min(height*2-1,Math.max(0,y));
    const cell=grid[(y>>1)*width+(x>>1)];
    if(cell & (8<<((x&1)+2*(y&1)))) return 3;
    return cell&128 ? ((cell&7)===2 ? 8 : 9) : cell&7;
  };
}
let terrainAt;
const treeViews=[
  ['tree','Young tree',2.52,'sapling tree crown branches'],
  ['shoot','Leafy shoot',.195,'leaf stem leaves branch'],
  ['litter','Leaf litter',.285,'procedural forest floor fallen leaves acorn moss']
];
const meadowSite=[122,-26],fieldSite=[-93.5,42],forestSite=[-60,-2];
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
  ['outcrop','Exposed rock',8.25,46.55,3,'Alps alpine mountains outcrop bare rock'],
  ...cityViews,
  ['road','Road',2.48530009,48.64299011,.13,'country road town lanes transport',1.8],
  ['wild','Open vegetation',...meadowSite,110,'shrub dry grassland steppe scrub savanna'],
  ['woodland','Forest',...forestSite,2,'woodland trees Amazon'],
  ['evergreen','Evergreen broadleaf forest',...forestSite,.105,'tropical rainforest Amazon evergreen trees'],
  ['needleleaf','Needleleaf forest',-122,47,.105,'conifers pine fir spruce Washington'],
  ['saplings','Saplings',...forestSite,.0066,'grove forest young trees']
];

function rockOutcrop(leaf,land,absolute) {
  const rock=terrain.scene('outcrop','Exposed rock','Earth');
  const detail=leaf.floor?.detail;
  const pitch=16e-6;
  const raster=px=>detailOpacity(pitch,px)<1;
  function inspect(p,px,level) {
    if(px>pitch) return rock;
    return {...detail.inspect('pebble',p,level,rock),illustration:true};
  }
  function context(px,p,span,hit) {
    if(!hit?.ground || span>=.001) return rock;
    const parent=leaf.context({pixel:px,w:span/px,h:span/px,z:0},hit);
    return {...parent,groundParent:'Earth',illustration:true};
  }
  function paint(c,v,dpr,p,alpha,moving) {
    const minerals=()=>detail.paint('pebble',c,v,dpr);
    if(raster(v.pixel)) land.paint(c,v,dpr,absolute(p),1,moving,minerals);
    else minerals();
  }
  return {paint,context,inspect,raster,maxLabelPixel:pitch,mapAbove:2*pitch,anticipate:px=>detail.anticipate('pebble',px)};
}

function snowfield(land,absolute) {
  const snow=terrain.scene('snow','Snowfield','Earth');
  const ice=terrain.scene('iceCrystal','Ice crystal','Earth','Snowfield');
  function context(px) {return px<3e-7 ? ice : snow;}
  function inspect(p,px) {
    if(px>3e-7) return snow;
    return {...iceSurface.inspect(p,px,ice),illustration:true};
  }
  function paint(c,v,dpr,p,alpha,moving) {
    c.globalAlpha=1;
    if(v.pixel>1e-7) land.paint(c,{...v,defer:null},dpr,absolute(p),1,moving);
    else {c.fillStyle='#cee3ef';c.fillRect(0,0,c.canvas.width,c.canvas.height);}
    iceSurface.paint(c,v,dpr);
  }
  return {paint,context,inspect,maxLabelPixel:1e-7,regionalOnly:true,mapAbove:4e-7};
}

// Metres per CSS pixel. These are transitions between coordinate
// systems and layers. Each local model owns its finer levels of detail.
const earthScale={
  // The regional layer is fully opaque when native tiles begin
  // blending over it. Only two image levels ever mix at once.
  overview:4600,regional:1700,native:470,
  // Native imagery resolves about 463 m at the equator. Keep it
  // intact to roughly one screen pixel per sample.
  satellite:[72,440],
  reference:[.0008,.003],
  stand:.032
};

function onEarth(leaf,sheet) {
  const origin=leaf.views.magnesium().target;
  const globe=earthProjection(origin);
  // Start in ordinary generated woodland, away from the small reference
  // specimens used by direct leaf and forest-floor bookmarks.
  globe.start=globe.position(2.61,48.43);
  const points=earthPlaces.map(([title,lon,lat,max,min])=>({
    ...globe.position(lon,lat),title,max,min
  }));
  const regions=earthViews.map(([topic,title])=>({topic,title,layers:[]}));
  terrainAt??=decodeCover(coverRuns);
  const crop=youngTree(null,relative,leaf,'crop');
  const distance=p=>Math.hypot(p.x-origin.x,p.y-origin.y);
  const inClearing=p=>distance(p)<.18;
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
  function kind(p,px=0) {
    if(p.site?.forestType) return p.site.forestType;
    if(p.site?.habitat==='wild') return 'meadow';
    if(p.site?.habitat) return p.site.habitat==='farm'?'crop':'tree';
    if(p.site) return p.site.kind;
    if(px<earthScale.stand && Math.abs(p.x-tree.x)<11 && Math.abs(p.y-tree.y)<11) return tree.kind;
    const dy=p.y-shore.y;
    if(Math.abs(dy)<13500 && Math.abs(p.x-shore.x-.35*dy)<7200) return shore.kind;
    return inClearing(p) ? 'wood' : land.kind(p,px);
  }
  // Bookmarks rebuild the same local origin as a gesture. A field
  // needs the original landing point to choose the correct row direction
  // before snapping to a stalk, particularly along parcel boundaries.
  function standSite(habitat,p) {
    const rows=habitat==='farm' ? land.planting(p) : null;
    const {x,y}=rows ?? p;
    const forestType=habitat==='wood' && land.forestType(p);
    // Keep the original local coordinates for saved views. Enter a pine
    // stand over a living needle, on a carbon in its surface wax.
    const focus=forestType==='conifer'?leaf.floor.detail.needle:{x:0,y:0};
    return {x,y,kind:habitat==='garden'?'city':'wood',habitat,focus,
      rows,forestType,landing:{x:p.x,y:p.y}};
  }
  function materialSite(kind,p) {
    let focus=origin;
    if(kind==='sea' || kind==='snow') {
      const oxygen=(kind==='snow'?iceWater:water).molecules[0];
      focus={x:oxygen.x*1e-9,y:oxygen.y*1e-9};
    } else if(kind==='outcrop') focus=leaf.floor.detail.outcrop;
    else if(kind!=='wood') focus=leaf.floor.detail.silicon;
    return {x:p.x,y:p.y,kind,focus};
  }
  // Gestures and links use the same constructors. A new illustrated
  // surface can reuse an existing frame (e.g. a garden in a city).
  const stands={wood:'grove',wild:'meadow',farm:'farm',garden:'garden'};
  const sites={
    tree:()=>tree,shore:()=>shore,road:p=>materialSite('road',p),
    // Older links used a separate room frame for a manually lifted roof.
    block:p=>block.frame(24,p),room:p=>block.frame(12,p),
    wood:p=>materialSite('wood',p),city:p=>materialSite('city',p),outcrop:p=>materialSite('outcrop',p),
    desert:p=>materialSite('desert',p),sea:p=>materialSite('sea',p),snow:p=>materialSite('snow',p)
  };
  for(const [habitat,type] of Object.entries(stands)) sites[type]=p=>standSite(habitat,p);
  const address={
    encode({x,y,site}) {
      const frames=[{x,y}];
      if(site) {
        const {x,y}=site.landing ?? site;
        const type=stands[site.habitat] ?? site.kind;
        frames.push({type,x,y});
      }
      return frames;
    },
    decode(span,frames) {
      if(!frames.length || frames.length>2 || span>2e7) return;
      const [{x,y},base]=frames;
      if(Math.max(Math.abs(x),Math.abs(y))>(base?1e5:5e7)) return;
      if(base && (!Object.hasOwn(sites,base.type) || Math.max(Math.abs(base.x),Math.abs(base.y))>5e7)) return;
      return (camera,z)=>{
        camera.place({x,y,site:base && sites[base.type](base)},camera.middle,z);
        return true;
      };
    }
  };
  // Rebase once at ground level. Deep pans, the pin, and all geometry
  // then use centimetre-sized coordinates independent of longitude.
  function habitatAt(p) {
    const region=kind(p);
    return models[region].habitat?.(p) ?? region;
  }
  function place(anchor,dx,dy,px,current,span) {
    if(px<.24) {
      const close=px<earthScale.reference[1];
      if(!close && anchor.site?.kind==='city' && !anchor.site.habitat) anchor=absolute(anchor);
      const q=block.local(anchor,dx,dy,span);
      if(q) {
        const surface=close && block.surface(q);
        if(close && (!surface || surface==='street' || surface==='paving')) {
          const site=materialSite('city',absolute(q));
          return {...site.focus,site};
        }
        return q;
      }
    }
    if(anchor.site?.kind==='block') anchor=absolute(anchor);
    // Anchor a specimen while it is still invisible. Its branches can
    // then resolve in the same position throughout a zoom or a reversal.
    // A continuous pinch can still carry its original world-space
    // anchor after the camera has crossed into specimen coordinates.
    if(px<earthScale.stand && current?.habitat && !anchor.site &&
       Math.hypot(anchor.x-current.x,anchor.y-current.y)<100 && habitatAt(anchor)===current.habitat)
      anchor=relative(anchor,current);
    if(px<earthScale.stand && anchor.site?.habitat)
      return {x:anchor.x-dx,y:anchor.y-dy,site:anchor.site};
    if(px<earthScale.stand && !anchor.site && !inClearing(anchor)) {
      const habitat=habitatAt(anchor);
      if(Object.hasOwn(stands,habitat)) {
        const site=sites[stands[habitat]](anchor);
        const q=relative(anchor,site);
        return {x:q.x-dx,y:q.y-dy,site};
      }
    }
    if(px>=earthScale.reference[1]) {
      const q=absolute(anchor);
      return {x:q.x-dx,y:q.y-dy};
    }
    if(!anchor.site && current && !current.habitat && kind(anchor)===current.kind && Math.hypot(anchor.x-current.x,anchor.y-current.y)<100)
      anchor=relative(anchor,current);
    const p={x:anchor.x-dx,y:anchor.y-dy,site:anchor.site};
    if(p.site || inClearing(p)) return p;
    const region=kind(p);
    const type=region==='farm'?'wood':region;
    const site=sites[type](p);
    if(site===shore || site===tree) {
      const q=relative(anchor,site);
      return {x:q.x-dx,y:q.y-dy,site};
    }
    return {...site.focus,site};
  }
  // Offsets are signed metres in the tangent plane. Keep local points
  // local even when a screen point is only a fraction of a nanometre away.
  function navigation(camera) {
    let lastPlot;
    function world(centre,dx,dy,px) {
      const t=globe.curvature(px);
      return t ? globe.offset(centre,dx,dy,false,t) :
        {site:centre.site,x:centre.x+dx,y:centre.y+dy};
    }
    function offset(centre,point,px) {
      const q=relative(point,centre.site);
      return globe.screen(centre,q,globe.curvature(px));
    }
    function anchor(centre,point,dx,dy,px) {
      const t=globe.curvature(px);
      const next=t ? globe.offset(absolute(point),dx,dy,true,t) :
        place(point,dx,dy,px,centre.site ?? lastPlot,px*Math.min(camera.w,camera.h));
      // Retain one stand through a short excursion above the canopy.
      if(next.site?.habitat || next.site?.kind==='block') lastPlot=next.site;
      else if(lastPlot) {
        const p=absolute(next);
        if(t || Math.hypot(p.x-lastPlot.x,p.y-lastPlot.y)>100) lastPlot=null;
      }
      return next;
    }
    const minSpan=p=>p.site?.habitat==='wild'?models.meadow.minSpan(p):models.block.minSpan(p);
    return {world,offset,place:anchor,minSpan};
  }
  // The same land-cover transition applies at every longitude.
  const terrainOpacity=px=>1-refinement(px,...earthScale.satellite);
  function referenceOpacity(p,px) {
    if(px>=earthScale.reference[1]) return 0;
    const visible=p.site ? p.site.kind==='wood' && !p.site.habitat : inClearing(p);
    return visible ? 1-refinement(px,...earthScale.reference) : 0;
  }
  // The regional drawing sits over the close-up. The same factor
  // determines when to offer a regional label instead of local detail.
  const {scene:illustration}=terrain;
  const detail=leaf.floor?.detail;
  const dunes=sandSea(duneField.reference(globe),absolute,detail);
  const wood=illustration('woodland','Forest','Earth');
  const canopy=illustration('canopy','Forest canopy','Earth','Forest');
  const needleleaf=illustration('needleleaf','Needleleaf forest','Earth','Forest');
  const evergreen=illustration('evergreen','Evergreen broadleaf forest','Earth','Forest');
  const wild=illustration('wild','Open vegetation','Earth');
  const farm=illustration('farm','Farmland','Earth');
  const road=illustration('road','Road','Earth');
  const roadMaterial=hit=>hit.trail?.includes('City') ?
    {...hit,trail:hit.trail.map(title=>title==='City'?road.title:title)} : hit;
  const city=cityScene(globe,absolute,detail);
  const land=landscapes(globe,terrainAt,globe.position(...fieldSite),crop.stalk,city);
  const approachingStand=px=>px<.21 && px>=earthScale.stand;
  const models={
    wood:{mapOnly:true,
      anticipate:(px,p)=>approachingStand(px) && models[land.forestType(p)].warm,
      context:(px,p)=>{
        if(px>=.32) return wood;
        const type=p && land.forestType(absolute(p));
        return type==='conifer'?needleleaf:type==='evergreen'?evergreen:canopy;
      }
    },
    wild:{mapOnly:true,context:()=>wild,anticipate:px=>approachingStand(px) && models.meadow.warm},
    meadow:stand(youngTree(null,relative,leaf,'meadow'),land,absolute,{wild}),
    farm:{mapOnly:true,context:()=>farm,anticipate:px=>approachingStand(px) && models.crop.warm},
    city,
    road:{
      closePixel:city.closePixel,maxLabelPixel:city.maxLabelPixel,paint:city.paint,
      context:(px,p,span,hit)=>span>=.2 ? road : roadMaterial(city.context(px,p,span,hit)),
      inspect:(p,px,level)=>px>city.surfacePixel ? road : roadMaterial(city.inspect(p,px,level))
    },
    snow:snowfield(land,absolute),
    outcrop:rockOutcrop(leaf,land,absolute),
    sea:openWater(detail,leaf.stage),
    desert:{...dunes,mapAbove:earthScale.reference[1]},
    shore:sandyShore(shore,relative,detail),
    conifer:stand(youngTree(null,relative,leaf,'conifer'),land,absolute,{canopy:needleleaf}),
    evergreen:stand(youngTree(null,relative,leaf,'evergreen'),land,absolute,{canopy:evergreen}),
    tree:stand(youngTree(tree,relative,leaf),land,absolute,{canopy,garden:city.garden}),
    crop:stand(crop,land,absolute,{crop:true})
  };
  models.meadow.site=()=>standSite('wild',globe.position(...meadowSite));
  const block=models.block=neighbourhoodBlock(land,city,models.tree,crop,leaf,absolute);
  city.anticipate=block.anticipate;
  function regional(model,px) {
    if(model.mapOnly || px>=model.mapAbove) return 1;
    const low=model.closePixel;
    return low ? refinement(px,low,low*7) : 0;
  }
  // Resolve the visible layers once per view. A sampler can replace
  // the whole frame only when nothing local must be drawn on top.
  function plan(p,px) {
    const reference=referenceOpacity(p,px);
    const mix=terrainOpacity(px);
    const model=mix && reference<1 ? models[kind(p,px)] : null;
    const region=model ? regional(model,px) : 0;
    const raster=region>0 || !!model?.raster?.(px,p);
    const worker=!p.site && !reference && region===1 && mix>=.25;
    // Do not crop a previous map into a different local illustration.
    const frame=reference===1 ? leaf : reference ? 'clearing' :
      !mix ? globe : region===1 ? land : model;
    const previewBudget=reference===1 ? leaf.previewBudget : model?.previewBudget;
    return {reference,mix,model,region,raster,worker,frame,previewBudget};
  }
  const local=(p,px)=>referenceOpacity(p,px)===1;
  function landscape(p,px,span=640*px,sample) {
    return models[kind(p,px)].context(px,p,span,sample);
  }
  function region(p,span) {
    const r=distance(p);
    // Restrict regional names to the part of the imagery we can identify.
    // In particular London and Brussels must not inherit the France trail.
    const {lon,lat}=globe.angles(p);
    const x=lon*180/Math.PI,y=lat*180/Math.PI;
    if(span>8e6 || r>2600000 || y<36 || x< -11) return 0;
    if(span>1800000 || r>630000 || y>49.9 || y<43.6 || x< -1.6 || x>6) return 1;
    return 2;
  }
  const stage=(px,p=origin)=>local(p,px) ? leaf.stage(px,p) : {pixel:px};
  function inspect(p,level=0) {
    if(typeof level==='number') return leaf.inspect(p,level);
    const px=level.pixel;
    if(terrainOpacity(px)<.5) return regions[region(absolute(p),px*640)];
    const model=models[kind(p,px)];
    return model.inspect ? model.inspect(p,px,leaf.stage?.(px)) : model.context(px,p);
  }
  function context(c,sample,p=c.centre) {
    if(local(p,c.pixel)) return leaf.context(c,sample);
    const span=c.pixel*Math.min(c.w,c.h);
    if(terrainOpacity(c.pixel)>=.5) {
      const current=landscape(p,c.pixel,span,sample);
      if(!p.site && c.pixel>=earthScale.stand) return {...current,note:'Illustrated terrain'};
      return current;
    }
    return regions[region(absolute(p),span)];
  }
  function* labelPoints(c) {
    if(local(c.centre,c.pixel)) return yield* leaf.labelPoints(c);
    if(terrainOpacity(c.pixel)>=.5) {
      const model=models[kind(c.centre,c.pixel)];
      if(model.labels) yield* model.labels(c);
      return;
    }
    for(const p of points) if(c.pixel<=p.max && c.pixel>=p.min) {
      // Avoid pointing at the nearly invisible sliver beyond the limb.
      const offset=globe.screen(c.centre,p);
      if(Math.hypot(offset.x,offset.y)<.96*globe.R) yield p;
    }
  }
  function labelAt(p,px,gaps,anchor) {
    if(local(p,px)) return leaf.labelAt(p,px,gaps,anchor);

    if(terrainOpacity(px)>=.5) {
      const model=models[kind(p,px)];
      const landmark=model.landmark?.(p,px);
      if(landmark || (px>.08 && (model.regionalOnly || regional(model,px)>.5) && (!model.localLabels || px>model.maxLabelPixel))) {
        const hit=landmark ?? landscape(p,Math.max(px,1));
        if(anchor) anchor.detail=hit;
        return hit.title;
      }
      if(!model.maxLabelPixel || px>model.maxLabelPixel) return;
      if(model.labelAt) return model.labelAt(p,px,gaps,anchor);
      const hit=inspect(p,stage(px,p));
      if(hit.todo) gaps?.add(hit.todo);
      if(hit.title===(anchor?.context ?? landscape(p,px).title)) return;
      if(model.hideLabel?.(hit,px)) return;
      if(anchor) anchor.detail=hit;
      return hit.title;
    }
    const title=anchor?.landmark;
    if(!title) return;
    const topic=earthTopics[title] ?? 'earth';
    const article=earthNotes[title] && {...fieldGuide.get(topic),short:earthNotes[title]};
    anchor.detail={title,topic,article,layers:[]};
    return title;
  }
  const extent={min:globe.position(-177.4,90),max:globe.position(182.6,-90)};
  return {...leaf,navigation,address,globe:{...globe,sheet,dunes,tree,models,land,plan,kind,absolute,relative,local,region,distance},extent,
    woodland:leaf.overview,overview:globe.overview,inspect,stage,context,labelPoints,labelAt};
}

const earthTopics={'Namib coast':'shore',Europe:'europe',France:'france'};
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
  London:'London lies on the Thames, upstream from its estuary on the North Sea. The tide reaches well into the city.',
  Lyon:'Lyon lies where the Saône joins the Rhône. From there the Rhône flows south to the Mediterranean.',
  Orléans:'At Orléans the Loire turns west towards the Atlantic after flowing north from the Massif Central.',
};

function earthGuide(add) {
  const modis=['Land cover · NASA MODIS','https://doi.org/10.5067/MODIS/MCD12Q1.061'];
  const marble=['Blue Marble · NASA','https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/'];
  const map='The globe uses a spherical projection. The ruler measures distances near the centre. The edges of the globe appear compressed.';
  const model='The same rules generate forests worldwide. Its individual trees, rocks and leaves are invented.';
  const example='The map guides the choice of landscape. Individual features and materials are invented.';
  add('tree','The crown of a tree consists of its branches and leaves. Each fork spreads the leaves over a wider area.',
    'The outer part of the wood, called sapwood, carries water from the roots towards the leaves. The phloem in the inner bark carries sugars to growing and storage tissues.',
    'This invented young tree has a deliberately open crown. Branches spread in a plane, with fewer overlapping leaves than on many trees. The silhouette and branching pattern are illustrative.',['Stem tissues · OpenStax','https://openstax.org/books/biology-2e/pages/30-2-stems']);
  add('shoot','A shoot consists of a stem and the leaves and buds it bears. A leaf joins the stem at a point called a node.',
    'A bud at the tip can extend the shoot. Buds at the nodes can grow into side branches. The arrangement of leaves around the stem affects how much light they receive.',
    'The leaves alternate along each shoot. Their undersides face the viewer so that the pores are accessible from above. Each uses the same leaf anatomy. The measurement runs from the base of the stalk to the tip.');
  add('litter','Leaf litter is the layer of fallen leaves, twigs and other plant remains on the forest floor.',
    'Fungi and bacteria break down this material. Some carbon returns to the air as carbon dioxide. Other compounds become part of the soil, where roots can absorb released nutrients.',
    'Objects repeat in small patches. Fallen leaves retain the same internal structure as fresh leaves. Their colours suggest autumn, but the model omits changes in the cells during ageing and decomposition.');
  add('road','Roads connect towns across fields and woodland. A two-lane road can be narrower than the crown of a tree.',
    'A road can divide a habitat. Animals that need to cross it to reach food or water may use tunnels under the road or bridges planted with vegetation.',
    'The model joins nearby built-up areas from a land-cover survey. The routes are invented. The close view uses the same concrete as the city streets and omits the paint and foundation.',modis);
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
    example+' The molecular view shows pure water. A cluster of bubbles and suspended quartz fragments has been arranged to show a range of sizes. Their spacing and abundance are invented. Dissolved salt is omitted.',['Anatomy of a wave · NOAA','https://www.noaa.gov/jetstream/ocean/waves/jetstream-max-anatomy-of-wave']);
  add('bubble','A bubble is a pocket of gas surrounded by liquid. Breaking waves trap air in seawater.',
    'A bubble can rise because the water it displaces weighs more than the gas inside it. Gas can also dissolve into the surrounding liquid.',
    'The model shows round bubbles of several sizes near a breaking wave. The bright rim represents reflected light. The measurement spans the full diameter.');
  add('airWater','The surface of a bubble separates two fluids. Molecules are much closer together in liquid water than in the gas inside the bubble.',
    'Water molecules can leave the liquid and enter the bubble as vapour. Molecules of oxygen and nitrogen can move in the other direction and dissolve in the water.',
    'The interface is fixed. The model omits dissolved salts and the motion of the molecules. Colours distinguish the two sides.');
  add('outcrop','Where little soil covers the ground, the underlying rock can be visible at the surface.',
    'Rock can contain several minerals. As water and ice widen cracks, pieces break off and collect on the slopes below.',
    'The satellite survey groups many kinds of bare ground together. We use exposed rock for isolated patches, for areas near permanent ice and at high latitudes. The ridges are invented. The close view uses a sample of quartz and hematite, regardless of the local geology.',modis);
  add('desert','A desert is a region that receives very little precipitation. Only some deserts have large expanses of sand.',
    'The sand in a dune can come from far away. In the Namib, for example, the Orange River carried sediment to the Atlantic coast. Wind later blew quartz sand inland.',
    'The map uses extensive patches of bare ground away from permanent ice to suggest deserts. This misses some dry regions. Each desert opens into an invented sand sea with dimensions drawn from several different places.',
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
    'The satellite survey groups some cropland with nearby natural vegetation. The boundaries of individual fields and the crops within them are invented.');
  add('cropRows','Row spacing affects how much light reaches each plant and how quickly leaves cover the soil.',
    'Two distances determine how many plants fit in a field. In this example the rows are 40 cm apart and plants in each row are about 16 cm apart. That gives about 16 plants per square metre.',
    'The measurement runs between the centre lines of adjacent rows. Each plant uses copies of the same leaf. The spacing illustrates one planting pattern and varies in real fields.');
  add('saplings','Saplings are young trees. In a forest they often grow in the shade of taller trees.',
    'A gap left by a fallen tree can give several saplings enough light to grow rapidly. As their crowns spread, some overtop their neighbours and shade them again.',
    'The taller trees fade away to expose the plants beneath them. A few branching patterns repeat in each stand.');
  add('snow','A snowfield is a continuous expanse of snow. Wind moves loose snow across the surface and builds long ridges.',
    'Fresh snow contains many small ice crystals separated by air. Light scatters repeatedly at their surfaces, which makes the snow appear white. Under the weight of later snowfalls, the spaces between grains can shrink and the snow can turn to ice.',
    'The satellite survey identifies permanent snow and ice. The ridges, shadows and rounded grains are invented. The molecular view shows a single layer of a hexagonal ice crystal.');
  cityGuide(add,example,modis);
  add('wild','In grasslands and shrublands, sunlight reaches much of the ground between scattered woody plants.',
    'Rainfall, grazing and fire all affect the balance between grasses and woody plants. In dry regions, many plants grow in short bursts after rain.',
    'The map groups several types of open vegetation together. The close view represents a grassy patch with low plants and exposed soil. Its species and layout are illustrative.',modis);
  add('meadow','Grass grows in clumps among small broad-leaved plants. The gaps leave patches of soil exposed to wind and rain.',
    'Leaves growing close to the ground can form a circle called a rosette. Its outer leaves can lie almost flat while young leaves grow near the centre.',
    'The broad leaves share a reference model with the other plants in the atlas. Grass blades are drawn separately, with a central vein. We omit the roots.');
  add('ladybird','A ladybird is a beetle. Its two hard wing covers protect a pair of thin wings that unfold for flight.',
    'Many ladybirds eat aphids. Their larvae also hunt small insects, although they look very different from the round adults.',
    'The markings and size follow a seven-spot ladybird. The insect is about 7 mm long. Its placement illustrates a habitat and does not indicate the local range of this species.',
    ['Seven-spotted lady beetle · NC State Extension','https://entomology.ces.ncsu.edu/biological-control-information-center/beneficial-predators/c-7-ladybeetle/']);
  add('needleleaf','Pines, firs and spruces have narrow leaves called needles. Their branches often form tiers around a single upright trunk.',
    'Many conifers retain their needles through winter. Different generations of needles grow along a twig, so a tree can shed some each year and still stay green. Larches lose their needles each autumn.',
    'The satellite survey identifies areas dominated by needleleaf trees. The illustration shows young pines, a broadleaf sapling and fallen cones. It uses the same pine needle model throughout.',modis);
  add('evergreen','In an evergreen broadleaf forest, trees replace their leaves gradually enough that the canopy stays green all year.',
    'Little sunlight reaches the ground beneath a dense canopy. A woody vine can use a tree for support as it climbs towards brighter light.',
    'The satellite survey identifies the dominant canopy type. The plants underneath are an example inspired by the Amazon. We show trailing stems and broad leaves, with the same leaf anatomy as in other forests.',modis);
  add('woodland','A forest is a community of trees and the organisms that live among them.',
    'The canopy intercepts light and rain. Fallen leaves and wood supply nutrients to fungi and other organisms on the ground.',
    example+' The satellite survey distinguishes needleleaf and evergreen broadleaf forests. For other woodland we show an example of a mixed forest. The individual trees and their locations are invented.');
  add('earth','Earth is a rocky planet with oceans of liquid water and a thin atmosphere.',
    'Most of the light that reaches us from Earth is sunlight reflected by clouds, land and water. Clouds can hide large areas of the surface. Satellite images taken on different days can be combined to fill the gaps.',
    map+' NASA’s September 2004 Blue Marble and the cloud layer are separate composites. The clouds fade on approach. The 2024 MODIS land-cover survey places forests, fields, cities and other regions. Each sample represents several kilometres. Bare ground opens into rock or sand. Local details are invented.',marble,modis);
  add('europe','Europe occupies the western part of the Eurasian landmass, between the Arctic Ocean and the Mediterranean.',
    'Ocean currents carry heat from the tropics into the North Atlantic. Winds from the Atlantic tend to make winters milder in western Europe than inland at similar latitudes.',map,marble);
  add('france','Metropolitan France extends from the English Channel to the Mediterranean, with the Atlantic to the west.',
    'The Alps and the Pyrenees form two high mountain belts. Farther north, the Seine crosses a low basin on its way from Burgundy to the English Channel.',
    'The regional view uses NASA’s Blue Marble composite for September 2004. Shading represents the relief of the land. No political boundaries are drawn.',marble);
  add('canopy','The canopy is the layer formed by the crowns of neighbouring trees.',
    'Leaves near the top intercept much of the sunlight. When a tree falls, a small opening can change the light and temperature on the forest floor for years.',model);

}

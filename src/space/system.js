// One Earth-centred plane, in metres. The longitude and latitude facing
// the viewer remain independent of the camera position in this plane.
const inSpace=p=>p?.site?.space;
const distanceFrom=(p,b)=>Math.hypot(p.x-b.x,p.y-b.y);
function solarSystem(parent) {
  const globe=parent.globe,R=globe.R,D=lunarDistance;
  const site=facing=>({space:true,facing});
  const solar=terrain.scene('solar','Solar System');
  const inner=terrain.scene('inner','Inner planets','Solar System');
  const pair=terrain.scene('earthMoon','Earth and Moon','Solar System');
  const jovian=terrain.scene('jovian','Jupiter and its moons','Solar System');
  const rings=terrain.scene('rings','Rings of Saturn','Solar System','Saturn');
  const ice=terrain.scene('ringIce','Ice fragment','Saturn','Rings of Saturn');
  const crystal=terrain.scene('iceCrystal','Ice crystal','Rings of Saturn','Ice fragment');
  const scenes=new Map();
  for(const b of solarBodies) {
    const group=b===worlds.earth || b.host===worlds.earth ? pair :
      b===worlds.jupiter || b.host===worlds.jupiter ? jovian : b.au && b.au<2 ? inner : solar;
    const scene=terrain.scene(b.topic,b.title,group.title);
    if(b.au) scene.observation=b.au+' au from the Sun';
    else if(b.host) scene.observation=(b.orbit/1000).toLocaleString('en')+' km from '+b.host.title;
    scenes.set(b,scene);
  }
  const short=c=>Math.min(c.w,c.h);
  const zoomFor=(c,span)=>Math.log10(c.base*short(c)/span);
  const fit=(c,width)=>width/Math.min(c.w*.89,Math.max(c.h*.51,c.h-285));
  function view(topic,c) {
    const from=c.centre?.site?.source ?? c.centre;
    const frame=site(inSpace(from)?from.site.facing:from?globe.absolute(from):globe.start);
    const distant=cosmos.objects[topic];
    if(distant) return {target:{x:distant.x,y:distant.y,site:frame},pixel:distant.span/short(c)};
    const b=worlds[topic];
    let point=b,pixel;
    if(topic==='earth') pixel=parent.overview(c.w,c.h);
    else if(topic==='earthMoon') {
      point={x:0,y:-D/2};
      pixel=D/Math.max(c.h*.54,c.h-330);
    } else if(topic==='jovian') {
      point=worlds.jupiter;
      pixel=fit(c,2.1*worlds.callisto.orbit);
    } else if(topic==='solar' || topic==='inner') {
      point=worlds.sun;
      pixel=fit(c,(topic==='solar'?61:3.14)*astronomicalUnit);
    } else if(topic==='iceCrystal' || topic==='iceStep') {
      frame.ring=saturnRings.focus;
      point={x:0,y:0};
      pixel=(topic==='iceStep'?27e-6:3.6e-9)/short(c);
    } else if(topic==='rings' || topic==='ringIce') {
      point=saturnRings.focus;
      pixel=(topic==='rings'?55e6:7)/short(c);
    } else if(b===worlds.saturn) pixel=fit(c,2*saturnRings.outer);
    else pixel=2*b.r/Math.min(c.w*.78,c.h*.53);
    return {target:{site:frame,x:point.x,y:point.y},pixel};
  }
  function project(p,frame) {
    if(inSpace(p)) {
      const a=p.site.ring ?? {x:0,y:0},b=frame.ring ?? {x:0,y:0};
      // Subtract origins first. Adding an absolute orbital position to
      // the local offset before subtraction would erase the offset.
      return {x:(a.x-b.x)+p.x,y:(a.y-b.y)+p.y,site:frame};
    }
    return {...globe.screen(frame.facing,globe.absolute(p)),site:frame};
  }
  function ground(p) {
    return inSpace(p)?globe.offset(p.site.facing,p.x,p.y):p;
  }
  function closest(p,range=Infinity,pixel=0) {
    if(p.site?.ring) return range===Infinity ? worlds.saturn : undefined;
    if(p.site?.span>=cosmos.start && range!==Infinity) return cosmos.closest(p,range);
    let found;
    for(const b of solarBodies) {
      const d=distanceFrom(p,b);
      if(d<range && (!pixel || bodyVisibility(b,pixel)>.5)) {range=d;found=b;}
    }
    return found;
  }
  function navigation(c) {
    const nav=parent.navigation(c);
    const plane=(p,z)=>z<c.earthZoom-1e-10 || inSpace(p) && (p.site.ring || distanceFrom(p,worlds.earth)>R);
    function minSpan(p) {
      if(!inSpace(p)) return nav.minSpan(p);
      if(p.site.ring) return saturnRings.particle(p)?0:1;
      if(p.site.span>=cosmos.start && distanceFrom(p,worlds.sun)>35*astronomicalUnit) return cosmos.minSpan(p);
      const b=closest(p);
      if(b===worlds.earth && distanceFrom(p,b)<=R) return 0;
      if(b===worlds.saturn && saturnRings.contains(p)) return saturnRings.particle(p)?0:1;
      // Preserve a nearby landmark when the user aims at empty sky.
      const gap=Math.max(0,distanceFrom(p,b)-b.r);
      return Math.max(2.2*gap,b===worlds.earth?2*R:interiors.has(b)?1.24*b.r:.75*b.r);
    }
    function limit(p,z) {
      if(!plane(p,z) || p.site?.ring || inSpace(p) && saturnRings.contains(p)) return z;
      return Math.min(z,zoomFor(c,1));
    }
    function place(centre,p,dx,dy,px) {
      if(!plane(p,c.z)) {
        const target=ground(p);
        return nav.place(inSpace(centre)?target:centre,target,dx,dy,px);
      }
      if(!inSpace(p) && !dx && !dy)
        return {x:0,y:0,site:{...site(globe.absolute(p)),span:px*short(c)}};
      let frame=inSpace(p)?p.site:inSpace(centre)?centre.site:site(globe.absolute(centre));
      if(px*short(c)<1.25 && (frame.ring || inSpace(p) && saturnRings.contains(p))) {
        if(!frame.ring) frame={...frame,ring:saturnRings.origin(p)};
        const q=project(p,frame);
        return {x:q.x-dx,y:q.y-dy,site:frame};
      }
      if(frame.ring) frame=site(frame.facing);
      const q=project(p,frame);
      const edge=cosmos.edge;
      const clamp=(a,b)=>Math.max(b-edge,Math.min(b+edge,a));
      return {x:clamp(q.x-dx,worlds.sun.x),y:clamp(q.y-dy,worlds.sun.y),site:{...frame,span:px*short(c)}};
    }
    function world(p,dx,dy,px) {
      return inSpace(p)?{x:p.x+dx,y:p.y+dy,site:p.site}:nav.world(p,dx,dy,px);
    }
    function offset(p,q,px) {
      if(!inSpace(p)) return nav.offset(p,ground(q),px);
      const pt=project(q,p.site);
      return {x:pt.x-p.x,y:pt.y-p.y};
    }
    return {...nav,world,offset,limit,place,minSpan,minZoom:()=>zoomFor(c,cosmos.extent)};
  }
  const address={
    encode(p) {
      if(!inSpace(p)) return parent.address.encode(p);
      const {x,y}=p.site.facing;
      const frames=[{x:p.x,y:p.y}];
      if(p.site.ring) frames.push({type:'ring',...p.site.ring});
      frames.push({type:'space',x,y});
      return frames;
    },
    decode(span,frames) {
      const p=frames[0],f=frames.at(-1),ring=frames[1]?.type==='ring'?frames[1]:null;
      if(f?.type!=='space') return parent.address.decode(span,frames);
      if(ring && (span>100 || !saturnRings.contains({x:ring.x+p.x,y:ring.y+p.y}) ||
          Math.max(Math.abs(p.x),Math.abs(p.y))>1e4)) return;
      if(frames.length!==(ring?3:2) || !ring && span<.999 || span>1.001*cosmos.extent ||
        Math.max(Math.abs(f.x),Math.abs(f.y))>5e7 ||
        Math.max(Math.abs(p.x),Math.abs(p.y))>cosmos.edge*1.001) return;
      return (c,z)=>{
        const frame=site({x:f.x,y:f.y});
        if(ring) frame.ring={x:ring.x,y:ring.y};
        c.place({...p,site:frame},c.middle,z);
        return true;
      };
    }
  };
  const stage=(px,p)=>inSpace(p)?{pixel:px}:parent.stage(px,p);
  function region(p,span) {
    if(span<3e9 && distanceFrom(p,worlds.earth)<D+span) return pair;
    if(span<13e9 && distanceFrom(p,worlds.jupiter)<worlds.callisto.orbit+span) return jovian;
    if(span<5*astronomicalUnit && distanceFrom(p,worlds.sun)<2*astronomicalUnit) return inner;
    return solar;
  }
  function neighbourhood(c) {
    const p=c.centre,span=c.pixel*short(c);
    if(p.site.ring) return 'saturn';
    if(span>=cosmos.start) return 'cosmos';
    const area=region(p,span);
    if(area===pair || area===jovian) return area.topic;
    if(span<4e9 && distanceFrom(p,worlds.saturn)<saturnRings.outer+span) return 'saturn';
    return 'solar';
  }
  // Approach a group first if its members cannot yet be picked apart.
  function approach(b,pixel) {
    if(b===worlds.sun && bodyVisibility(worlds.earth,pixel)<.5) return 'inner';
    if(b===worlds.jupiter && bodyVisibility(worlds.io,pixel)<.5) return 'jovian';
    return b.topic;
  }
  function inspect(p,level) {
    if(!inSpace(p)) return parent.inspect(p,level);
    const px=level.pixel,b=closest(p,Infinity,px);
    if(p.site.span>=cosmos.start) return cosmos.closest(p,px*10) ?? cosmos.context(p,p.site.span);
    if(p.site.ring) {
      if(!saturnRings.particle(p)) return rings;
      return px<.000012?iceSurface.inspect(p,px,crystal):ice;
    }
    if(b===worlds.saturn && saturnRings.contains(p))
      return px<.06 && saturnRings.particle(p)?ice:rings;
    if(distanceFrom(p,b)<=Math.max(b.r,px*7)) return interiors.at(b,p) ?? scenes.get(b);
    return region(p,px*500);
  }
  function context(c,hit,p=c.centre) {
    if(!inSpace(p)) return parent.context(c,hit,p);
    const span=c.pixel*short(c),b=closest(p);
    if(span>=cosmos.start) return cosmos.context(p,span);
    if(p.site.ring) return hit===rings?rings:c.pixel<.000012?crystal:ice;
    if(b===worlds.saturn && span<140e6 && saturnRings.contains(p))
      return span<12 && hit.topic==='ringIce'?ice:rings;
    if(span<b.r*(b===worlds.saturn?10:9) && distanceFrom(p,b)<b.r+span*.43)
      return interiors.opacity(b,span)>.05 ? {...scenes.get(b),note:'Interior model'} : scenes.get(b);
    const area=region(p,span);
    const marked=solarBodies.some(body=>bodyVisibility(body,c.pixel)*bodyMarker(body,c.pixel)>0 &&
      Math.abs(body.x-p.x)<(c.w/2+6)*c.pixel && Math.abs(body.y-p.y)<(c.h/2+6)*c.pixel);
    return marked ? {...area,note:'Markers enlarged'} : area;
  }
  function* labelPoints(c) {
    if(!inSpace(c.centre)) return yield* parent.labelPoints(c);
    const site=c.centre.site;
    if(site.ring) return;
    if(site.span>=cosmos.start) return yield* cosmos.labels(site);
    yield* interiors.labels(closest(c.centre),site);
    for(const {x,y,title} of solarBodies) yield {x,y,site,title};
    if(c.pixel<3e6) yield {...saturnRings.focus,site,title:rings.title};
  }
  function labelAt(p,px,gaps,anchor) {
    if(!inSpace(p)) return parent.labelAt(p,px,gaps,anchor);
    if(p.site.ring) {
      if(px>1.8e-7) return;
      const hit=inspect(p,{pixel:px});
      if(hit.offsetAtom || hit.topic==='iceStep') {anchor.detail=hit;return hit.title;}
      return;
    }
    if(!anchor?.landmark) return;
    if(p.site.span>=cosmos.start) return cosmos.labelAt(p,anchor);
    const b=closest(p),ring=anchor.landmark===rings.title;
    if(!ring && interiors.opacity(b,p.site.span)>=.5) {
      const layer=interiors.at(b,p);
      if(!layer || anchor.landmark!==layer.title || b===worlds.saturn && saturnRings.contains(p)) return;
      anchor.detail=layer;
      return layer.title;
    }
    const hit=ring?rings:scenes.get(b);
    if(anchor.context===hit.title || !ring && b.r/px>70) return;
    if(bodyVisibility(b,px)<.6 || ring && px<80) return;
    if(!ring) anchor.clearance=Math.max(7,b.r/px+5);
    anchor.detail=hit;
    return hit.title;
  }
  const absolute=p=>inSpace(p)?p.site.facing:globe.absolute(p);
  const relative=(p,frame)=>frame?.space ? project(p,frame) : globe.relative(ground(p),frame);
  return {...parent,globe:{...globe,absolute,relative},navigation,address,context,stage,inspect,
    labelPoints,labelAt,space:{view,closest,neighbourhood,approach}};
}
function spaceGuide(add) {
  cosmosGuide(add);
  solarGuide(add);
  const nasa=['Moon facts · NASA','https://science.nasa.gov/moon/facts/'];
  add('earthMoon','The Moon orbits Earth at an average distance of 384,400 km, measured between their centres.',
    'The gap between the two surfaces is wide enough to fit about 29 more Earths side by side. Light takes about 1.3 seconds to travel from Earth to the Moon.',
    'The two discs and their separation use the same scale. The Moon is placed above Earth for comparison. Their positions and illumination do not depict a particular date.',nasa);
  add('moon','The Moon is a rocky world about a quarter of the diameter of Earth.',
    'Impacts have left craters across its surface. Ancient lava flows filled some of the largest basins, forming dark plains called maria. The Moon rotates once per orbit, so roughly the same side faces Earth.',
    'The radius is rounded to 1,740 km. The plains and craters form an illustration. Their positions are invented. The view stops at the scale of large surface features.',nasa);
}

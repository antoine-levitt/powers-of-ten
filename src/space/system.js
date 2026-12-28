// Orthographic plane in metres, Earth at the origin. A separate pair of
// coordinates says which longitude and latitude face us. The same plane
// can be panned without rotating Earth or disturbing a lunar bookmark.
const lunarDistance=384400000,lunarRadius=1740000;
const inSpace=p=>p?.site?.space;
function earthMoon(parent) {
  const globe=parent.globe,R=globe.R,D=lunarDistance;
  const site=facing=>({space:true,facing});
  const earth=terrain.scene('earth','Earth','Earth and Moon');
  const moon=terrain.scene('moon','Moon','Earth and Moon');
  const pair=terrain.scene('earthMoon','Earth and Moon');
  const distanceToMoon=p=>Math.hypot(p.x,p.y+D);
  const distanceToEarth=p=>Math.hypot(p.x,p.y);
  const subject=p=>distanceToEarth(p)<=R?earth:distanceToMoon(p)<=lunarRadius?moon:pair;
  const zoomFor=(c,span)=>Math.log10(c.base*Math.min(c.w,c.h)/span);
  const fit=c=>D/Math.max(c.h*.54,c.h-330);
  function view(topic,c) {
    const frame=inSpace(c.centre)?c.centre.site:site(c.centre?globe.absolute(c.centre):globe.start);
    const target={site:frame,x:0,y:topic==='moon'?-D:topic==='earth'?0:-D/2};
    const pixel=topic==='moon' ? 2*lunarRadius/Math.min(c.w*.78,c.h*.53) :
      topic==='earth' ? parent.overview(c.w,c.h) : fit(c);
    return {target,pixel};
  }
  function project(p,frame) {
    if(inSpace(p)) return {...p,site:frame};
    return {...globe.screen(frame.facing,globe.absolute(p)),site:frame};
  }
  function ground(p) {
    return inSpace(p)?globe.offset(p.site.facing,p.x,p.y):p;
  }
  function navigation(c) {
    const nav=parent.navigation(c);
    const plane=(p,z)=>z<c.earthZoom-1e-10 || inSpace(p) && distanceToEarth(p)>R;
    function limit(p,z) {
      if(!plane(p,z)) return nav.limit(ground(p),z);
      if(!inSpace(p)) return z;
      // Keep at least one world within reach when zooming into the gap.
      const earthGap=distanceToEarth(p)-R,moonGap=distanceToMoon(p)-lunarRadius;
      const minimum=earthGap<moonGap ? Math.max(1.7*earthGap,2*R) : Math.max(1.7*moonGap,1.3e6);
      return Math.min(z,zoomFor(c,minimum));
    }
    function place(centre,p,dx,dy,px) {
      if(!plane(p,c.z)) {
        const target=ground(p);
        return nav.place(inSpace(centre)?target:centre,target,dx,dy,px);
      }
      if(!inSpace(p) && !dx && !dy)
        return {x:0,y:0,site:site(globe.absolute(p))};
      const frame=inSpace(p)?p.site:inSpace(centre)?centre.site:site(globe.absolute(centre));
      const q=project(p,frame);
      const margin=px*Math.min(c.w,c.h)*.42+Math.min(lunarRadius,px*Math.min(c.w,c.h));
      const x=Math.min(margin,Math.max(-margin,q.x-dx));
      const y=Math.min(margin,Math.max(-D-margin,q.y-dy));
      return {x,y,site:frame};
    }
    function world(p,dx,dy,px) {
      return inSpace(p)?{x:p.x+dx,y:p.y+dy,site:p.site}:nav.world(p,dx,dy,px);
    }
    function offset(p,q,px) {
      if(!inSpace(p)) return nav.offset(p,ground(q),px);
      const pt=project(q,p.site);
      return {x:pt.x-p.x,y:pt.y-p.y};
    }
    return {...nav,world,offset,limit,place,minZoom:()=>zoomFor(c,1.2e9)};
  }
  const address={
    encode(p) {
      if(!inSpace(p)) return parent.address.encode(p);
      const {x,y}=p.site.facing;
      return [{x:p.x,y:p.y},{type:'space',x,y}];
    },
    decode(span,frames) {
      const [p,f]=frames;
      if(f?.type!=='space') return parent.address.decode(span,frames);
      if(frames.length!==2 || span<1.29e6 || span>1.201e9 ||
        Math.max(Math.abs(f.x),Math.abs(f.y))>5e7 ||
        Math.abs(p.x)>6e8 || Math.abs(p.y)>1e9) return;
      return (c,z)=>{
        c.place({...p,site:site({x:f.x,y:f.y})},c.middle,z);
        return true;
      };
    }
  };
  const stage=(px,p)=>inSpace(p)?{pixel:px}:parent.stage(px,p);
  function inspect(p,level) {
    if(!inSpace(p)) return parent.inspect(p,level);
    const hit=subject(p);
    if(hit!==pair) return hit;
    return {...pair,observation:'Centre to centre · 384,400 km',
      measure:{axis:{x:0,y:1},start:-D-p.y,end:-p.y,offset:p.x}};
  }
  function context(c,hit,p=c.centre) {
    if(!inSpace(p)) return parent.context(c,hit,p);
    const span=c.pixel*Math.min(c.w,c.h);
    if(span<15e6 && distanceToMoon(p)<lunarRadius+span*.4) return moon;
    if(span<31e6 && distanceToEarth(p)<R+span*.4) return earth;
    return pair;
  }
  function* labelPoints(c) {
    if(!inSpace(c.centre)) return yield* parent.labelPoints(c);
    for(const [y,title] of [[0,'Earth'],[-D,'Moon']]) yield {x:0,y,site:c.centre.site,title};
  }
  function labelAt(p,px,gaps,anchor) {
    if(!inSpace(p)) return parent.labelAt(p,px,gaps,anchor);
    const hit=subject(p);
    if(hit===pair || !anchor?.landmark || anchor.context===hit.title) return;
    anchor.clearance=(hit===earth?R:lunarRadius)/px+5;
    if(anchor) anchor.detail=hit;
    return hit.title;
  }
  return {...parent,navigation,address,context,stage,inspect,labelPoints,labelAt,space:{view,project}};
}

function spaceGuide(add) {
  const nasa=['Moon facts · NASA','https://science.nasa.gov/moon/facts/'];
  add('earthMoon','The Moon orbits Earth at an average distance of 384,400 km, measured between their centres.',
    'The gap between the two surfaces is wide enough to fit about 29 more Earths side by side. Light takes about 1.3 seconds to travel from Earth to the Moon.',
    'The two discs and their separation use the same scale. The Moon is placed above Earth for comparison. Their positions and illumination do not depict a particular date.',nasa);
  add('moon','The Moon is a rocky world about a quarter of the diameter of Earth.',
    'Impacts have left craters across its surface. Ancient lava flows filled some of the largest basins, forming dark plains called maria. The Moon rotates once per orbit, so roughly the same side faces Earth.',
    'The radius is rounded to 1,740 km. The plains and craters form an illustration. Their positions are invented. The view stops at the scale of large surface features.',nasa);
}

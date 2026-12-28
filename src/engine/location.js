// A location is a camera, not an itinerary. Never add a molecular or
// nuclear offset to a planet-sized coordinate when forming a link.
const atlasLocation=(()=>{
  function path(c) {
    const [point,...frames]=c.scene.address.encode(c.centre);
    const span=c.pixel*Math.min(c.w,c.h);
    const parts=['view','1',[span,point.x,point.y].join(',')];
    for(const {type,x,y} of frames) parts.push([type,x,y].join(','));
    return parts.join('/');
  }
  function link(c) {
    // A file URL would expose a local pathname and fail on another device.
    const url=new URL(location.protocol==='file:' ?
      'https://antoine-levitt.github.io/powers-of-ten/' : location.href);
    url.search='';
    url.hash=path(c);
    return url.href;
  }
  function parse(text,scene) {
    // Accept a pasted URL or its fragment. Only consume numbers and known
    // scene names. Never navigate to an address from the search input.
    if(text.length>512) return;
    const key=text.trim().replace(/^(?:https?:\/\/[^#\s]*)?#/i,'');
    if(!key.startsWith('view/1/')) return;
    const parts=key.slice(7).split('/');
    function triple(s,label=false) {
      const fields=s.split(',');
      if(fields.length!==3) return [];
      return fields.map((v,i)=>label && !i ? v :
        /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(v) ? Number(v) : NaN);
    }
    const [span,x,y]=triple(parts.shift());
    if(!Number.isFinite(span) || span<=0) return;
    const frames=[{x,y}];
    for(const segment of parts) {
      const [type,x,y]=triple(segment,true);
      if(!/^[a-z][a-z0-9-]*$/.test(type)) return;
      frames.push({type,x,y});
    }
    if(!frames.every(p=>Number.isFinite(p.x) && Number.isFinite(p.y))) return;
    const place=scene.address.decode(span,frames);
    if(place) return {key,span,frames,place};
  }
  function restore(scene,w,h,saved) {
    // A fresh navigation has no retained local origins from earlier visits.
    const c=new Camera(scene);
    c.resize(w,h);
    const z=Math.log10(c.base*Math.min(w,h)/saved.span);
    if(saved.place(c,z)) return c;
  }
  // The original leaf prefix is part of every published topic URL.
  const topicPath=topic=>'leaf/locate-'+topic;
  return {path,link,parse,restore,topicPath};
})();

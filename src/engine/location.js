// A location is a camera, not an itinerary. Never add a molecular or
// nuclear offset to a planet-sized coordinate when forming a link.
const atlasLocation=(()=>{
  function path(c) {
    const centre=c.centre,atom=centre.site?.atom;
    const {x,y,site}=atom ? centre.site.source : centre;
    const span=c.pixel*Math.min(c.w,c.h);
    const parts=['view','1',[span,x,y].join(',')];
    if(site) {
      const type=site.habitat==='wood'?'grove':site.habitat ?? site.kind;
      const origin=site.landing ?? site;
      parts.push([type,origin.x,origin.y].join(','));
    }
    if(atom) parts.push(['atom',centre.x,centre.y].join(','));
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
  const sites=new Set(['tree','shore','grove','garden','farm','wood','sea','snow','desert','city']);
  function parse(text) {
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
    const valid=(x,y,bound)=>Math.abs(x)<=bound && Math.abs(y)<=bound;
    const [span,x,y]=triple(parts.shift());
    if(!(span>=1e-15 && span<=2e7) || !valid(x,y,5e7)) return;
    let site,offset;
    for(const segment of parts) {
      const [type,u,v]=triple(segment,true);
      if(offset) return;
      if(type==='atom') {
        if(span>1e-8 || !valid(u,v,.0001)) return;
        offset={x:u,y:v};
      } else {
        if(site || !sites.has(type) || !valid(u,v,5e7) || !valid(x,y,1e5)) return;
        site={type,x:u,y:v};
      }
    }
    return {key,span,x,y,site,offset};
  }
  function restore(scene,w,h,saved) {
    // A fresh navigation has no retained woodland plot from a previous
    // search. Let the usual camera limits and atomic picker rebuild it.
    const c=new Camera(scene);
    c.resize(w,h);
    const {span,x,y,site,offset}=saved;
    const origin=site && scene.globe.makeSite(site.type,site);
    const z=Math.log10(c.base*Math.min(w,h)/span);
    const zoom=offset ? Math.max(scene.maxZoom+1e-8,z) : Math.min(scene.maxZoom,z);
    c.place({x,y,site:origin},c.middle,zoom);
    if(offset) {
      if(!c.centre.site?.atom) return;
      c.place({...offset,site:c.centre.site},c.middle,zoom);
    }
    return c;
  }
  return {path,link,parse,restore};
})();
